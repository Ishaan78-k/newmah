import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MAHARASHTRA_DISTRICTS } from '../data/maharashtraMapData';
import { GraphicsQuality, Scene3DMode } from '../types/game';

export interface DistrictVisualState {
  colorHex: string;
  heightScale: number;
  isSelected: boolean;
}

export interface SceneVisualPayload {
  sceneMode: Scene3DMode;
  graphicsQuality: GraphicsQuality;
  isTitleScreen: boolean;
  selectedDistrictId: string | null;
  districtColors: Record<string, string>; // districtId -> hex
  assemblySeatColors: string[]; // up to 288 hex colors
  wardColors: string[]; // up to 227+ hex colors
  swearingInActive: boolean;
}

// Reusable scratch math objects (zero GC in loop)
const _tmpVec3 = new THREE.Vector3();
const _tmpTarget = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _dummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createWarRoomGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B111B';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle radial tactical vignette
  const grad = ctx.createRadialGradient(512, 512, 60, 512, 512, 520);
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
  grad.addColorStop(0.6, 'rgba(30, 58, 138, 0.05)');
  grad.addColorStop(1, 'rgba(5, 8, 14, 0.6)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Tactical lat/long grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Concentric command rings
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
  ctx.lineWidth = 1.5;
  [160, 300, 440].forEach((r) => {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createClockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 8;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // Clock hands
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 62);
  ctx.moveTo(128, 128);
  ctx.lineTo(176, 146);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export class Rajneeti3DScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  // Groups for the 4 environments
  private mapGroup = new THREE.Group();
  private assemblyGroup = new THREE.Group();
  private mantralayaGroup = new THREE.Group();
  private bmcGroup = new THREE.Group();

  // Interactive district meshes & beacons
  private districtMeshes: Map<string, THREE.Mesh> = new Map();
  private districtTargetY: Map<string, number> = new Map();
  private selectionRing!: THREE.Mesh;
  private seatBeacons!: THREE.InstancedMesh;

  // Assembly 288 instanced seats
  private assemblySeatsMesh!: THREE.InstancedMesh;

  // BMC 227+ instanced ward blocks
  private wardBlocksMesh!: THREE.InstancedMesh;
  private maxWardInstances = 250;

  // Mantralaya celebration petals
  private confettiMesh!: THREE.InstancedMesh;
  private confettiData: { x: number; y: number; z: number; speed: number; rot: number }[] = [];

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredDistrictId: string | null = null;

  // Camera transition targets
  private desiredCamPos = new THREE.Vector3(0, 19, 21);
  private desiredTarget = new THREE.Vector3(0, 0, 0);
  private transitioningCamera = false;

  // Current external state
  private payload: SceneVisualPayload = {
    sceneMode: 'map',
    graphicsQuality: 'medium',
    isTitleScreen: true,
    selectedDistrictId: null,
    districtColors: {},
    assemblySeatColors: [],
    wardColors: [],
    swearingInActive: false,
  };

  private onDistrictSelect: (districtId: string) => void;
  private onDistrictHover: (districtId: string | null) => void;

  constructor(
    container: HTMLElement,
    onDistrictSelect: (districtId: string) => void,
    onDistrictHover: (districtId: string | null) => void
  ) {
    this.container = container;
    this.onDistrictSelect = onDistrictSelect;
    this.onDistrictHover = onDistrictHover;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d14);
    this.scene.fog = new THREE.FogExp2(0x090d14, 0.015);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
    this.camera.position.copy(this.desiredCamPos);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-point warm/cool studio rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.75);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(-18, 14, -18);
    this.scene.add(rimLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 44;
    this.controls.addEventListener('start', () => {
      this.transitioningCamera = false;
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.buildMaharashtraMapScene(maxAniso);
    this.buildVidhanBhavanScene();
    this.buildMantralayaScene();
    this.buildBmcHqScene(maxAniso);

    this.scene.add(this.mapGroup);
    this.scene.add(this.assemblyGroup);
    this.scene.add(this.mantralayaGroup);
    this.scene.add(this.bmcGroup);

    this.applySceneVisibility('map');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private buildMaharashtraMapScene(maxAniso: number) {
    // War Room circular command base + Arabian Sea shelf
    const gridTex = createWarRoomGridTexture(maxAniso);
    const tablePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(21.5, 22.4, 0.8, 72),
      new THREE.MeshStandardMaterial({
        map: gridTex,
        roughness: 0.65,
        metalness: 0.25,
      })
    );
    tablePlinth.position.y = -0.45;
    tablePlinth.receiveShadow = true;
    this.mapGroup.add(tablePlinth);

    const brassRim = new THREE.Mesh(
      new THREE.TorusGeometry(21.5, 0.14, 16, 96),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.24 })
    );
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = -0.02;
    this.mapGroup.add(brassRim);

    // Arabian sea coastal shelf on western flank
    const seaGeo = new THREE.CircleGeometry(21.3, 64, Math.PI * 0.68, Math.PI * 0.62);
    const seaMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b2545,
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.position.y = -0.02;
    seaMesh.receiveShadow = true;
    this.mapGroup.add(seaMesh);

    // 36 Extruded Maharashtra Districts
    MAHARASHTRA_DISTRICTS.forEach((dist) => {
      const shape = new THREE.Shape();
      dist.polygon.forEach(([px, pz], idx) => {
        // Note: when extruded and rotated -PI/2 on X, shape Y maps to -Z, so negate pz
        if (idx === 0) shape.moveTo(px, -pz);
        else shape.lineTo(px, -pz);
      });
      shape.closePath();

      const depth = dist.elevation * 0.85;
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);

      const mat = new THREE.MeshStandardMaterial({
        color: 0x243044,
        roughness: 0.52,
        metalness: 0.18,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 0;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { districtId: dist.id };
      mesh.layers.enable(1);

      // Subtle glowing border outline
      const edges = new THREE.EdgesGeometry(geo, 24);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.35 })
      );
      mesh.add(line);

      this.mapGroup.add(mesh);
      this.districtMeshes.set(dist.id, mesh);
      this.districtTargetY.set(dist.id, 0);
    });

    // Instanced seat/constituency beacons on district centroids
    const beaconGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.0, 12);
    beaconGeo.translate(0, 0.5, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.65,
      emissive: 0x111111,
    });
    this.seatBeacons = new THREE.InstancedMesh(beaconGeo, beaconMat, MAHARASHTRA_DISTRICTS.length);
    MAHARASHTRA_DISTRICTS.forEach((dist, idx) => {
      const h = 0.25 + dist.assemblySeats * 0.055;
      _dummy.position.set(dist.centroid[0], dist.elevation * 0.85 + 0.08, dist.centroid[1]);
      _dummy.scale.set(1, h, 1);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      this.seatBeacons.setMatrixAt(idx, _dummy.matrix);
      _tmpColor.set(0xf59e0b);
      this.seatBeacons.setColorAt(idx, _tmpColor);
    });
    this.seatBeacons.instanceMatrix.needsUpdate = true;
    if (this.seatBeacons.instanceColor) this.seatBeacons.instanceColor.needsUpdate = true;
    this.seatBeacons.computeBoundingSphere();
    this.mapGroup.add(this.seatBeacons);

    // District selection ring
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.82, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.mapGroup.add(this.selectionRing);
  }

  private buildVidhanBhavanScene() {
    // Semicircular floor & tiered legislative chamber (288 MLAs)
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18.5, 0.6, 64),
      new THREE.MeshStandardMaterial({ color: 0x131b29, roughness: 0.6, metalness: 0.15 })
    );
    floor.position.y = -0.32;
    floor.receiveShadow = true;
    this.assemblyGroup.add(floor);

    // Crimson ceremonial carpet well
    const carpet = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 48, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88, metalness: 0.02 })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.rotation.z = Math.PI;
    carpet.position.set(0, 0.02, 2.5);
    this.assemblyGroup.add(carpet);

    // Composite Speaker's Dais (6 parts)
    const daisGroup = new THREE.Group();
    daisGroup.position.set(0, 0, -4.5);

    const daisBase = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.6, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.45, metalness: 0.15 })
    );
    daisBase.position.y = 0.3;
    daisBase.castShadow = true;
    daisGroup.add(daisBase);

    const speakerDesk = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.0, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.38, metalness: 0.22 })
    );
    speakerDesk.position.set(0, 1.1, 0.3);
    speakerDesk.castShadow = true;
    daisGroup.add(speakerDesk);

    const speakerChair = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.8, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55, metalness: 0.1 })
    );
    speakerChair.position.set(0, 1.5, -0.7);
    daisGroup.add(speakerChair);

    const backdropPanel = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 4.4, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x291509, roughness: 0.42, metalness: 0.25 })
    );
    backdropPanel.position.set(0, 2.4, -1.25);
    daisGroup.add(backdropPanel);

    const emblemDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.9 })
    );
    emblemDisc.rotation.x = Math.PI / 2;
    emblemDisc.position.set(0, 3.6, -1.03);
    daisGroup.add(emblemDisc);

    this.assemblyGroup.add(daisGroup);

    // Grand fluted colonnade arc behind Speaker & chamber
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI * 0.12 + (i / 7) * Math.PI * 0.76;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.38, 7.2, 16),
        new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.58, metalness: 0.08 })
      );
      col.position.set(Math.cos(angle) * 15.8, 3.6, Math.sin(angle) * 15.8 - 2);
      col.castShadow = true;
      this.assemblyGroup.add(col);
    }

    // 288 Instanced MLA seats in 6 semicircular stepped tiers
    const seatGeo = new THREE.BoxGeometry(0.56, 0.42, 0.56);
    seatGeo.translate(0, 0.21, 0);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.18 });
    this.assemblySeatsMesh = new THREE.InstancedMesh(seatGeo, seatMat, 288);

    const tierCounts = [32, 40, 48, 52, 56, 60]; // sums to 288!
    let idx = 0;
    tierCounts.forEach((count, tierIdx) => {
      const radius = 5.6 + tierIdx * 1.35;
      const yBase = 0.05 + tierIdx * 0.34;
      for (let s = 0; s < count; s++) {
        const theta = Math.PI * 0.08 + (s / Math.max(1, count - 1)) * Math.PI * 0.84;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius - 2.0;
        _dummy.position.set(x, yBase, z);
        _dummy.rotation.set(0, -theta + Math.PI / 2, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.assemblySeatsMesh.setMatrixAt(idx, _dummy.matrix);
        _tmpColor.set(0x334155);
        this.assemblySeatsMesh.setColorAt(idx, _tmpColor);
        idx++;
      }
    });
    this.assemblySeatsMesh.instanceMatrix.needsUpdate = true;
    if (this.assemblySeatsMesh.instanceColor) this.assemblySeatsMesh.instanceColor.needsUpdate = true;
    this.assemblySeatsMesh.computeBoundingSphere();
    this.assemblyGroup.add(this.assemblySeatsMesh);
  }

  private buildMantralayaScene() {
    // Marble floor & ceremonial Mantralaya stage
    const hallFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16.5, 0.6, 64),
      new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.32, metalness: 0.2 })
    );
    hallFloor.position.y = -0.32;
    hallFloor.receiveShadow = true;
    this.mantralayaGroup.add(hallFloor);

    // Stage plinth
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.45, metalness: 0.25 })
    );
    stage.position.set(0, 0.4, -2.5);
    stage.receiveShadow = true;
    stage.castShadow = true;
    this.mantralayaGroup.add(stage);

    // Red ceremonial carpet leading to stage
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.05, 11),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85, metalness: 0.02 })
    );
    runner.position.set(0, 0.03, 5.5);
    this.mantralayaGroup.add(runner);

    // Mantralaya backdrop arch & golden emblem
    const archWall = new THREE.Mesh(
      new THREE.BoxGeometry(12, 5.4, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 })
    );
    archWall.position.set(0, 3.5, -5.4);
    archWall.castShadow = true;
    this.mantralayaGroup.add(archWall);

    const goldCrest = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.14, 16, 48),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.92 })
    );
    goldCrest.position.set(0, 4.4, -5.05);
    this.mantralayaGroup.add(goldCrest);

    // Oath Podium (composite 3-part)
    const podiumBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.35, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.38, metalness: 0.2 })
    );
    podiumBody.position.set(0, 1.48, -0.5);
    podiumBody.castShadow = true;
    this.mantralayaGroup.add(podiumBody);

    // CM & Deputy CM chairs + Cabinet row (18 chairs)
    for (let i = -2; i <= 2; i++) {
      const isCenter = i === 0;
      const chair = new THREE.Mesh(
        new THREE.BoxGeometry(isCenter ? 0.95 : 0.78, isCenter ? 1.5 : 1.25, 0.7),
        new THREE.MeshStandardMaterial({
          color: isCenter ? 0xd97706 : 0x475569,
          roughness: 0.45,
          metalness: 0.35,
        })
      );
      chair.position.set(i * 1.65, isCenter ? 1.55 : 1.42, -3.2);
      chair.castShadow = true;
      this.mantralayaGroup.add(chair);
    }

    // Ceremonial Tri-color / Saffron Standards
    [-5.5, 5.5].forEach((xPos) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 4.6, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 })
      );
      pole.position.set(xPos, 3.1, -3.8);
      this.mantralayaGroup.add(pole);
    });

    // Celebratory saffron/gold/white petals InstancedMesh
    const petalGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.confettiMesh = new THREE.InstancedMesh(petalGeo, petalMat, 120);
    this.confettiMesh.frustumCulled = false;
    const palette = [0xff9933, 0xfbbf24, 0xffffff, 0x16a34a];
    for (let i = 0; i < 120; i++) {
      const item = {
        x: (Math.random() - 0.5) * 14,
        y: 1 + Math.random() * 8,
        z: (Math.random() - 0.5) * 10 - 1,
        speed: 1.2 + Math.random() * 1.8,
        rot: Math.random() * Math.PI * 2,
      };
      this.confettiData.push(item);
      _tmpColor.set(palette[i % palette.length]);
      this.confettiMesh.setColorAt(i, _tmpColor);
    }
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.confettiMesh.visible = false;
    this.mantralayaGroup.add(this.confettiMesh);
  }

  private buildBmcHqScene(maxAniso: number) {
    // Mumbai civic plinth
    const civicPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18.5, 0.6, 64),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.22 })
    );
    civicPlinth.position.y = -0.32;
    civicPlinth.receiveShadow = true;
    this.bmcGroup.add(civicPlinth);

    // Composite BMC Heritage Indo-Saracenic Building (8 parts) at z = -7
    const hq = new THREE.Group();
    hq.position.set(0, 0, -7.5);

    const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xb48a64, roughness: 0.68, metalness: 0.08 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.9 });

    const baseHall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.8, 3.6), sandstoneMat);
    baseHall.position.y = 1.4;
    baseHall.castShadow = true;
    hq.add(baseHall);

    const centralTower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.6, 3.2), sandstoneMat);
    centralTower.position.y = 2.8;
    centralTower.castShadow = true;
    hq.add(centralTower);

    // Central clock dial
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ map: createClockFaceTexture(maxAniso) })
    );
    clockFace.position.set(0, 4.4, 1.62);
    hq.add(clockFace);

    // Central Heritage Dome + Finial
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
      domeMat
    );
    dome.position.y = 5.5;
    hq.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 12), brassMat);
    spire.position.y = 7.4;
    hq.add(spire);

    // Twin side turrets
    [-4.6, 4.6].forEach((xOff) => {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 4.2, 12), sandstoneMat);
      turret.position.set(xOff, 2.1, 0.2);
      turret.castShadow = true;
      hq.add(turret);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.3, 12), domeMat);
      cap.position.set(xOff, 4.85, 0.2);
      hq.add(cap);
    });

    this.bmcGroup.add(hq);

    // 227+ Instanced Ward Grid representing Mumbai Island & Suburbs in front of BMC HQ
    const wardGeo = new THREE.BoxGeometry(0.55, 0.45, 0.55);
    wardGeo.translate(0, 0.225, 0);
    const wardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.2 });
    this.wardBlocksMesh = new THREE.InstancedMesh(wardGeo, wardMat, this.maxWardInstances);
    this.wardBlocksMesh.count = 227;
    this.layoutWardInstances(227);
    this.bmcGroup.add(this.wardBlocksMesh);
  }

  private layoutWardInstances(count: number) {
    const safeCount = Math.min(this.maxWardInstances, Math.max(1, count));
    this.wardBlocksMesh.count = safeCount;
    const cols = Math.ceil(Math.sqrt(safeCount * 1.6));
    for (let i = 0; i < safeCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = (col - (cols - 1) / 2) * 0.74;
      const z = -1.8 + row * 0.78;
      _dummy.position.set(x, 0.02, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 0.9 + ((i * 7) % 5) * 0.14, 1);
      _dummy.updateMatrix();
      this.wardBlocksMesh.setMatrixAt(i, _dummy.matrix);
      _tmpColor.set(0x334155);
      this.wardBlocksMesh.setColorAt(i, _tmpColor);
    }
    this.wardBlocksMesh.instanceMatrix.needsUpdate = true;
    if (this.wardBlocksMesh.instanceColor) this.wardBlocksMesh.instanceColor.needsUpdate = true;
    this.wardBlocksMesh.computeBoundingSphere();
  }

  private applySceneVisibility(mode: Scene3DMode) {
    this.mapGroup.visible = mode === 'map';
    this.assemblyGroup.visible = mode === 'assembly';
    this.mantralayaGroup.visible = mode === 'mantralaya';
    this.bmcGroup.visible = mode === 'bmc';
  }

  public updateVisualState(nextPayload: SceneVisualPayload) {
    const modeChanged = this.payload.sceneMode !== nextPayload.sceneMode;
    const titleChanged = this.payload.isTitleScreen !== nextPayload.isTitleScreen;
    const qualityChanged = this.payload.graphicsQuality !== nextPayload.graphicsQuality;
    const prevWardLen = this.payload.wardColors.length;
    this.payload = nextPayload;

    if (qualityChanged) {
      const q = nextPayload.graphicsQuality;
      const dpr = this.isSoftwareGl
        ? 1
        : q === 'low'
          ? 1
          : q === 'medium'
            ? Math.min(window.devicePixelRatio || 1, 1.5)
            : Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(dpr);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'low';
      this.scene.fog = q === 'low' ? null : new THREE.FogExp2(0x090d14, q === 'high' ? 0.014 : 0.017);
      this.onResize();
    }

    if (modeChanged || titleChanged) {
      this.applySceneVisibility(nextPayload.sceneMode);
      if (nextPayload.isTitleScreen) {
        this.desiredCamPos.set(4, 16, 20);
        this.desiredTarget.set(0, 0, 0);
      } else if (nextPayload.sceneMode === 'map') {
        this.desiredCamPos.set(0, 19, 19);
        this.desiredTarget.set(0, 0, 0);
      } else if (nextPayload.sceneMode === 'assembly') {
        this.desiredCamPos.set(0, 12, 16);
        this.desiredTarget.set(0, 1.2, 0);
      } else if (nextPayload.sceneMode === 'mantralaya') {
        this.desiredCamPos.set(0, 7.5, 13.5);
        this.desiredTarget.set(0, 2.2, -2);
      } else if (nextPayload.sceneMode === 'bmc') {
        this.desiredCamPos.set(0, 11.5, 16.5);
        this.desiredTarget.set(0, 1.8, -1.5);
      }
      this.transitioningCamera = true;
    }

    // Update Maharashtra 36 district colors & heights
    MAHARASHTRA_DISTRICTS.forEach((dist, idx) => {
      const mesh = this.districtMeshes.get(dist.id);
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const hex = nextPayload.districtColors[dist.id] || '#243044';
      mat.color.set(hex);

      const isSelected = nextPayload.selectedDistrictId === dist.id;
      const isHovered = this.hoveredDistrictId === dist.id;
      mat.emissive.set(isSelected ? hex : isHovered ? '#334155' : '#000000');
      mat.emissiveIntensity = isSelected ? 0.38 : isHovered ? 0.25 : 0;

      this.districtTargetY.set(dist.id, isSelected ? 0.45 : isHovered ? 0.16 : 0);

      _tmpColor.set(hex === '#243044' ? '#f59e0b' : hex);
      this.seatBeacons.setColorAt(idx, _tmpColor);
    });
    if (this.seatBeacons.instanceColor) this.seatBeacons.instanceColor.needsUpdate = true;

    // Selection ring position
    const selDist = MAHARASHTRA_DISTRICTS.find((d) => d.id === nextPayload.selectedDistrictId);
    if (selDist) {
      this.selectionRing.visible = true;
      this.selectionRing.position.set(selDist.centroid[0], selDist.elevation * 0.85 + 0.52, selDist.centroid[1]);
    } else {
      this.selectionRing.visible = false;
    }

    // Update 288 Assembly seat colors
    if (nextPayload.assemblySeatColors.length > 0) {
      for (let i = 0; i < 288; i++) {
        _tmpColor.set(nextPayload.assemblySeatColors[i] || '#334155');
        this.assemblySeatsMesh.setColorAt(i, _tmpColor);
      }
      if (this.assemblySeatsMesh.instanceColor) this.assemblySeatsMesh.instanceColor.needsUpdate = true;
    }

    // Update BMC/Municipal wards
    if (nextPayload.wardColors.length > 0) {
      if (nextPayload.wardColors.length !== prevWardLen) {
        this.layoutWardInstances(nextPayload.wardColors.length);
      }
      const count = Math.min(this.maxWardInstances, nextPayload.wardColors.length);
      for (let i = 0; i < count; i++) {
        _tmpColor.set(nextPayload.wardColors[i] || '#334155');
        this.wardBlocksMesh.setColorAt(i, _tmpColor);
      }
      if (this.wardBlocksMesh.instanceColor) this.wardBlocksMesh.instanceColor.needsUpdate = true;
    }

    this.confettiMesh.visible = nextPayload.swearingInActive && nextPayload.sceneMode === 'mantralaya';
  }

  public focusDistrictCamera(districtId: string) {
    const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === districtId);
    if (!dist) return;
    this.desiredTarget.set(dist.centroid[0], 0.5, dist.centroid[1]);
    this.desiredCamPos.set(dist.centroid[0] * 0.65, 13.5, dist.centroid[1] + 11.5);
    this.transitioningCamera = true;
  }

  public resetCameraPreset() {
    this.updateVisualState({ ...this.payload });
    if (this.payload.sceneMode === 'map') {
      this.desiredCamPos.set(0, 19, 19);
      this.desiredTarget.set(0, 0, 0);
      this.transitioningCamera = true;
    }
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Dragged camera, not clicked
    if (this.payload.sceneMode !== 'map' || this.payload.isTitleScreen) return;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = Array.from(this.districtMeshes.values());
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const dId = hits[0].object.userData?.districtId as string | undefined;
      if (dId) this.onDistrictSelect(dId);
    }
  };

  private lastHoverCheck = 0;
  private onPointerMove = (e: PointerEvent) => {
    if (this.payload.sceneMode !== 'map' || this.payload.isTitleScreen) {
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = Array.from(this.districtMeshes.values());
    const hits = this.raycaster.intersectObjects(targets, false);
    const hitId = hits.length > 0 ? (hits[0].object.userData?.districtId as string) : null;
    if (hitId !== this.hoveredDistrictId) {
      this.hoveredDistrictId = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      this.onDistrictHover(hitId);
      // Re-apply elevation hover highlights
      this.districtMeshes.forEach((mesh, id) => {
        const isSel = this.payload.selectedDistrictId === id;
        const isHov = hitId === id;
        this.districtTargetY.set(id, isSel ? 0.45 : isHov ? 0.16 : 0);
      });
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('resize', this.onResize);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Title screen slow cinematic camera orbit
    if (this.payload.isTitleScreen) {
      const angle = elapsed * 0.14;
      _tmpVec3.set(Math.sin(angle) * 20, 14.5 + Math.sin(elapsed * 0.3) * 1.2, Math.cos(angle) * 20);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _tmpVec3.x, 2.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _tmpVec3.y, 2.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _tmpVec3.z, 2.5, delta);
      this.controls.target.set(0, 0, 0);
    } else if (this.transitioningCamera) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, 5.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, 5.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, 5.5, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, 6, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, 6, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, 6, delta);

      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.08 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.08
      ) {
        this.transitioningCamera = false;
      }
    }

    // Smoothly damp district elevations
    if (this.payload.sceneMode === 'map') {
      this.districtMeshes.forEach((mesh, id) => {
        const targetY = this.districtTargetY.get(id) ?? 0;
        mesh.position.y = THREE.MathUtils.damp(mesh.position.y, targetY, 9, delta);
      });
      if (this.selectionRing.visible) {
        const s = 1 + Math.sin(elapsed * 3.5) * 0.08;
        this.selectionRing.scale.set(s, s, 1);
      }
    }

    // Swearing-in celebration petals
    if (this.confettiMesh.visible) {
      for (let i = 0; i < this.confettiData.length; i++) {
        const p = this.confettiData[i];
        p.y -= p.speed * delta;
        p.rot += delta * 2.4;
        if (p.y < 0.2) p.y = 8.5;
        _dummy.position.set(p.x + Math.sin(elapsed + i) * 0.2, p.y, p.z);
        _dummy.rotation.set(p.rot, p.rot * 0.7, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        this.confettiMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

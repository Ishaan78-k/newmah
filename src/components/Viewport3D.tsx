import React, { useEffect, useRef } from 'react';
import { Rajneeti3DScene, SceneVisualPayload } from '../engine/Rajneeti3DScene';

interface Viewport3DProps {
  visualPayload: SceneVisualPayload;
  focusDistrictTrigger: { districtId: string; seq: number } | null;
  resetCameraSeq: number;
  onSelectDistrict: (districtId: string) => void;
  onHoverDistrict: (districtId: string | null) => void;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  visualPayload,
  focusDistrictTrigger,
  resetCameraSeq,
  onSelectDistrict,
  onHoverDistrict,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Rajneeti3DScene | null>(null);
  const selectCbRef = useRef(onSelectDistrict);
  const hoverCbRef = useRef(onHoverDistrict);

  selectCbRef.current = onSelectDistrict;
  hoverCbRef.current = onHoverDistrict;

  // Mount WebGL canvas once so React UI state updates never recreate the renderer
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new Rajneeti3DScene(
      el,
      (id) => selectCbRef.current(id),
      (id) => hoverCbRef.current(id)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateVisualState(visualPayload);
  }, [visualPayload]);

  useEffect(() => {
    if (focusDistrictTrigger) {
      engineRef.current?.focusDistrictCamera(focusDistrictTrigger.districtId);
    }
  }, [focusDistrictTrigger]);

  useEffect(() => {
    if (resetCameraSeq > 0) {
      engineRef.current?.resetCameraPreset();
    }
  }, [resetCameraSeq]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full z-0 select-none"
      aria-label="Maharashtra 3D Political Map and Chambers Viewport"
    />
  );
};

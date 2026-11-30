import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flag,
  Handshake,
  Home,
  Landmark,
  Map as MapIcon,
  Megaphone,
  Newspaper,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  Vote,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { PartySymbol } from './components/PartySymbol';
import { TitleScreen } from './components/TitleScreen';
import { Viewport3D } from './components/Viewport3D';
import { AlliancePanel } from './components/panels/AlliancePanel';
import { BmcCivicPanel } from './components/panels/BmcCivicPanel';
import { CampaignPanel } from './components/panels/CampaignPanel';
import { CountingPanel } from './components/panels/CountingPanel';
import { MantralayaPanel } from './components/panels/MantralayaPanel';
import { NewsScenariosPanel } from './components/panels/NewsScenariosPanel';
import { PartyHqPanel } from './components/panels/PartyHqPanel';
import { PoliticiansPanel } from './components/panels/PoliticiansPanel';
import { VidhanBhavanPanel } from './components/panels/VidhanBhavanPanel';
import { WarRoomPanel } from './components/panels/WarRoomPanel';
import {
  MUNICIPAL_CORPORATIONS,
  generateAssemblyConstituencies,
  generateLokSabhaConstituencies,
  generateMunicipalWards,
} from './data/constituencies';
import { DIVISION_NAMES, MAHARASHTRA_DISTRICTS } from './data/maharashtraMapData';
import { SceneVisualPayload } from './engine/Rajneeti3DScene';
import {
  advanceCampaignWeek,
  advanceGovernanceQuarter,
  applyCampaignAction,
  autoAssignAllianceSeats,
  completeCountingImmediately,
  conductMunicipalMayorElection,
  createInitialGameState,
  formStateGovernment,
  startCountingSimulation,
  stepCountingRound,
  triggerNoConfidenceMotion,
} from './simulation/gameEngine';
import { autoSaveGame, loadAutoSavedGame } from './simulation/storage';
import {
  CampaignActionType,
  Difficulty,
  ElectionMode,
  GameState,
  PoliticalParty,
  Politician,
  Scene3DMode,
} from './types/game';

type StationTab =
  | 'war_room'
  | 'party_hq'
  | 'politicians'
  | 'alliances'
  | 'campaign'
  | 'counting'
  | 'vidhan_bhavan'
  | 'mantralaya'
  | 'bmc'
  | 'news';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const base = createInitialGameState('scen_new_party');
    return { ...base, phase: 'title' };
  });
  const [hasAutoSave, setHasAutoSave] = useState<boolean>(() => Boolean(loadAutoSavedGame()));
  const [activeStation, setActiveStation] = useState<StationTab | null>('war_room');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredDistrictId, setHoveredDistrictId] = useState<string | null>(null);
  const [focusDistrictTrigger, setFocusDistrictTrigger] = useState<{ districtId: string; seq: number } | null>(null);
  const [resetCameraSeq, setResetCameraSeq] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Persist active game automatically
  useEffect(() => {
    if (gameState.phase !== 'title') {
      autoSaveGame(gameState);
      setHasAutoSave(true);
    }
  }, [gameState]);

  // Keyboard shortcut H to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState.phase === 'title') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState.phase]);

  // Animated counting loop
  useEffect(() => {
    if (!gameState.isCountingActive || gameState.phase !== 'counting') return;
    const delay = gameState.countingSpeed === 'fast' ? 240 : 850;
    const timer = window.setTimeout(() => {
      setGameState((prev) => {
        const { state: next, newlyDeclared } = stepCountingRound(prev);
        if (newlyDeclared.length > 0) {
          soundEngine.seatDeclared(true);
        } else {
          soundEngine.countTick();
        }
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [gameState.isCountingActive, gameState.phase, gameState.countingRoundGlobal, gameState.countingSpeed]);

  const playerParty = useMemo(
    () => gameState.parties.find((p) => p.id === gameState.playerPartyId) || gameState.parties[0],
    [gameState.parties, gameState.playerPartyId]
  );

  // Build 3D visual payload for Maharashtra map, 288 Vidhan Bhavan seats, and 227+ BMC wards
  const visualPayload: SceneVisualPayload = useMemo(() => {
    const partyColorMap: Record<string, string> = {};
    gameState.parties.forEach((p) => {
      partyColorMap[p.id] = p.primaryColor;
    });

    const districtColors: Record<string, string> = {};
    MAHARASHTRA_DISTRICTS.forEach((dist) => {
      const distSeats = gameState.constituencies.filter((c) => c.districtId === dist.id);
      const counts: Record<string, number> = {};
      distSeats.forEach((seat) => {
        let pid = seat.winnerPartyId;
        if (!pid && seat.countedVotes > 0) {
          const top = [...seat.candidates].sort((a, b) => b.votes - a.votes)[0];
          pid = top?.partyId || null;
        }
        if (!pid && gameState.phase !== 'title') {
          const best = Object.entries(seat.partySupport).sort((a, b) => b[1] - a[1])[0]?.[0];
          pid = best || null;
        }
        if (pid) counts[pid] = (counts[pid] || 0) + 1;
      });
      const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
      districtColors[dist.id] = dominant ? partyColorMap[dominant] || '#334155' : '#243044';
    });

    const assemblySeatColors = gameState.constituencies.slice(0, 288).map((seat) => {
      if (seat.winnerPartyId) return partyColorMap[seat.winnerPartyId] || '#475569';
      if (seat.countedVotes > 0) {
        const top = [...seat.candidates].sort((a, b) => b.votes - a.votes)[0];
        if (top) return partyColorMap[top.partyId] || '#475569';
      }
      return '#334155';
    });

    const wardColors = gameState.municipalWards.map((w) => {
      if (w.winnerPartyId) return partyColorMap[w.winnerPartyId] || '#475569';
      if (w.countedVotes > 0) {
        const top = [...w.candidates].sort((a, b) => b.votes - a.votes)[0];
        if (top) return partyColorMap[top.partyId] || '#475569';
      }
      return '#334155';
    });

    return {
      sceneMode: gameState.scene3D,
      isTitleScreen: gameState.phase === 'title',
      selectedDistrictId: gameState.selectedDistrictId,
      districtColors,
      assemblySeatColors,
      wardColors,
      swearingInActive: gameState.phase === 'swearing_in' || gameState.stateGov.swornIn,
    };
  }, [gameState]);

  const handleStartScenario = useCallback((scenarioId: string, difficulty: Difficulty, customDate: string) => {
    soundEngine.allianceSeal();
    const fresh = createInitialGameState(scenarioId, difficulty, customDate);
    setGameState(fresh);
    setDockCollapsed(false);
    if (fresh.phase === 'setup') setActiveStation('party_hq');
    else if (fresh.phase === 'campaign') setActiveStation('campaign');
    else if (fresh.phase === 'government_formation') setActiveStation('vidhan_bhavan');
    else if (fresh.phase === 'governance') setActiveStation('mantralaya');
    else setActiveStation('war_room');
  }, []);

  const handleResumeSaved = useCallback(() => {
    const saved = loadAutoSavedGame();
    if (saved) {
      soundEngine.click();
      setGameState(saved);
      setActiveStation('war_room');
    }
  }, []);

  const handleSelectDistrict3D = useCallback((districtId: string) => {
    soundEngine.selectDistrict();
    setGameState((prev) => ({ ...prev, selectedDistrictId: districtId }));
    setFocusDistrictTrigger((prev) => ({ districtId, seq: (prev?.seq || 0) + 1 }));
  }, []);

  const handleSwitchScene3D = (mode: Scene3DMode) => {
    soundEngine.click();
    setGameState((prev) => ({ ...prev, scene3D: mode }));
  };

  const handleSwitchElectionMode = (mode: ElectionMode) => {
    soundEngine.click();
    setGameState((prev) => {
      if (mode === 'municipal') {
        return {
          ...prev,
          electionMode: 'municipal',
          scene3D: 'bmc',
          phase: prev.phase === 'title' ? 'campaign' : prev.phase,
        };
      }
      const nextSeats =
        mode === 'lok_sabha'
          ? generateLokSabhaConstituencies(prev.parties, prev.politicians)
          : generateAssemblyConstituencies(prev.parties, prev.politicians);
      return {
        ...prev,
        electionMode: mode,
        scene3D: 'map',
        constituencies: nextSeats,
        countingRoundGlobal: 0,
        isCountingActive: false,
      };
    });
    showToast(`Switched arena to ${mode.replace('_', ' ').toUpperCase()}.`);
  };

  const handleSwitchMunicipalCorp = (corpId: string, customWardCount?: number) => {
    const baseCfg = MUNICIPAL_CORPORATIONS.find((c) => c.id === corpId) || MUNICIPAL_CORPORATIONS[0];
    const totalWards = customWardCount || baseCfg.totalWards;
    const cfg = {
      ...baseCfg,
      totalWards,
      majorityMark: Math.floor(totalWards / 2) + 1,
    };
    setGameState((prev) => ({
      ...prev,
      municipalConfig: cfg,
      municipalWards: generateMunicipalWards(cfg, prev.parties, prev.politicians),
      countingRoundGlobal: 0,
      isCountingActive: false,
    }));
    showToast(`Configured ${cfg.name} with ${cfg.totalWards} wards (Majority ${cfg.majorityMark}).`);
  };

  const hoveredDistrict = MAHARASHTRA_DISTRICTS.find((d) => d.id === hoveredDistrictId);
  const selectedDistrict = MAHARASHTRA_DISTRICTS.find((d) => d.id === gameState.selectedDistrictId);

  const stations: { id: StationTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'war_room', label: 'War Room', icon: MapIcon },
    { id: 'party_hq', label: 'Party HQ', icon: Flag },
    { id: 'politicians', label: 'Leaders', icon: Users },
    { id: 'alliances', label: 'Alliances', icon: Handshake },
    { id: 'campaign', label: 'Campaign', icon: Megaphone },
    { id: 'counting', label: 'Counting', icon: Vote },
    { id: 'vidhan_bhavan', label: 'Assembly', icon: Award },
    { id: 'mantralaya', label: 'Mantralaya', icon: Briefcase },
    { id: 'bmc', label: 'BMC Civic', icon: Building2 },
    { id: 'news', label: 'News & Save', icon: Newspaper },
  ];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090D14]">
      {/* Isolated 3D WebGL Viewport */}
      <Viewport3D
        visualPayload={visualPayload}
        focusDistrictTrigger={focusDistrictTrigger}
        resetCameraSeq={resetCameraSeq}
        onSelectDistrict={handleSelectDistrict3D}
        onHoverDistrict={setHoveredDistrictId}
      />

      {/* Title Screen */}
      {gameState.phase === 'title' && (
        <TitleScreen
          hasAutoSave={hasAutoSave}
          onStartScenario={handleStartScenario}
          onContinueSaved={handleResumeSaved}
        />
      )}

      {/* Playing HUD & Collapsible Command Dock */}
      {gameState.phase !== 'title' && (
        <>
          {/* Top Bar: Minimalist Status & 3D Environment Switcher */}
          <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {/* Top-Left Party & Campaign Status */}
            <div className="pointer-events-auto flex items-center gap-3 bg-[#0D1117]/94 border border-slate-800 rounded-lg px-3.5 py-2 shadow-lg">
              <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
                <PartySymbol symbol={playerParty.symbol} color={playerParty.primaryColor} size={20} />
                <div>
                  <div className="text-xs font-bold text-slate-100 leading-tight">{playerParty.shortName}</div>
                  <div className="text-[10px] text-slate-400 leading-tight">{gameState.electionDateLabel}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-400">Funds </span>
                  <span className="text-emerald-400 font-semibold">₹{playerParty.fundsCr}Cr</span>
                </div>
                <div>
                  <span className="text-slate-400">Cap </span>
                  <span className="text-sky-400 font-semibold">{gameState.politicalCapital}</span>
                </div>
                <div className="hidden sm:block">
                  <span className="text-slate-400">Mode </span>
                  <span className="text-amber-400 font-semibold uppercase">
                    {gameState.electionMode === 'lok_sabha'
                      ? '48 LS'
                      : gameState.electionMode === 'municipal'
                        ? `${gameState.municipalConfig.totalWards} Wards`
                        : '288 MLA'}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-Right 3D Environment Switcher & Audio/Menu */}
            <div className="pointer-events-auto flex items-center gap-1.5 bg-[#0D1117]/94 border border-slate-800 rounded-lg p-1.5 shadow-lg">
              {(
                [
                  { id: 'map', label: '3D Map', icon: MapIcon },
                  { id: 'assembly', label: 'Vidhan Bhavan', icon: Landmark },
                  { id: 'mantralaya', label: 'Mantralaya', icon: Award },
                  { id: 'bmc', label: 'BMC HQ', icon: Building2 },
                ] as { id: Scene3DMode; label: string; icon: React.FC<{ className?: string }> }[]
              ).map((env) => {
                const Icon = env.icon;
                const active = gameState.scene3D === env.id;
                return (
                  <button
                    key={env.id}
                    onClick={() => handleSwitchScene3D(env.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{env.label}</span>
                  </button>
                );
              })}

              <button
                onClick={() => setResetCameraSeq((s) => s + 1)}
                className="p-1.5 text-slate-300 hover:text-amber-400 hover:bg-slate-800 rounded cursor-pointer"
                title="Reset 3D Camera"
              >
                <Compass className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundEngine.muted = !gameState.soundMuted;
                  setGameState((p) => ({ ...p, soundMuted: !p.soundMuted }));
                }}
                className="p-1.5 text-slate-300 hover:text-amber-400 hover:bg-slate-800 rounded cursor-pointer"
                title={gameState.soundMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {gameState.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setGameState((p) => ({ ...p, phase: 'title', isCountingActive: false }))}
                className="p-1.5 text-slate-300 hover:text-amber-400 hover:bg-slate-800 rounded cursor-pointer"
                title="Return to Title Screen"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Hover / Selected District Quick Pill (unobtrusive top-left below status) */}
          {(hoveredDistrict || (selectedDistrict && !activeStation && gameState.scene3D === 'map')) && (
            <div className="fixed top-16 left-3 z-10 pointer-events-none bg-[#0D1117]/92 border border-slate-800 rounded-lg px-3 py-2 text-xs">
              <div className="font-semibold text-amber-300">
                {(hoveredDistrict || selectedDistrict)!.name} District
              </div>
              <div className="text-slate-400 font-mono tabular-nums">
                {DIVISION_NAMES[(hoveredDistrict || selectedDistrict)!.division]} ·{' '}
                {(hoveredDistrict || selectedDistrict)!.assemblySeats} MLA ·{' '}
                {(hoveredDistrict || selectedDistrict)!.lokSabhaSeats} LS
              </div>
            </div>
          )}

          {/* Toast Notification */}
          {toastMsg && (
            <div className="fixed top-16 right-3 z-30 bg-[#0D1117] border border-amber-500/60 text-amber-200 px-3.5 py-2 rounded-lg text-xs shadow-lg">
              {toastMsg}
            </div>
          )}

          {/* Live Simulated News & Counting Ticker */}
          <div className="fixed bottom-0 left-0 right-0 z-10 bg-[#090D14]/95 border-t border-slate-800 h-7 flex items-center overflow-hidden pointer-events-none">
            <div className="px-3 bg-amber-500 text-slate-950 font-mono font-bold text-[10px] h-full flex items-center shrink-0">
              RAJNEETI 24x7 · SIMULATED
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="animate-ticker text-xs text-slate-300 whitespace-nowrap gap-10 px-4">
                {[...gameState.newsFeed.slice(0, 6), ...gameState.newsFeed.slice(0, 6)].map((n, idx) => (
                  <span key={`${n.id}_${idx}`} className="inline-flex items-center gap-2 mr-10">
                    <span className="text-amber-400 font-mono">[{n.timestampLabel}]</span>
                    <span>{n.headline}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Collapsible Bottom Command Dock + Drawer */}
          <div
            className={`fixed left-1/2 -translate-x-1/2 z-20 w-[min(1060px,96vw)] transition-transform duration-200 ${
              dockCollapsed ? 'bottom-8 translate-y-[calc(100%+12px)]' : 'bottom-9 translate-y-0'
            }`}
          >
            {/* Collapse / Expand Handle */}
            <div className="flex justify-center mb-1.5">
              <button
                onClick={() => setDockCollapsed((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0D1117]/95 hover:bg-slate-800 border border-slate-700 rounded-t-lg text-[11px] font-medium text-slate-300 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'Show Command Dock (H)' : 'Hide Controls (H)'}</span>
              </button>
            </div>

            {/* Active Station Strategy Drawer */}
            {activeStation && !dockCollapsed && (
              <div className="mb-2 bg-[#0D1117]/96 border border-slate-700/90 rounded-xl p-4 shadow-2xl max-h-[60vh] overflow-y-auto">
                <div className="flex justify-end mb-1">
                  <button
                    onClick={() => setActiveStation(null)}
                    className="text-[11px] text-slate-400 hover:text-amber-400 cursor-pointer"
                  >
                    Minimize Drawer (Inspect 3D)
                  </button>
                </div>

                {activeStation === 'war_room' && (
                  <WarRoomPanel
                    state={gameState}
                    onSelectDistrict={handleSelectDistrict3D}
                    onSwitchElectionMode={handleSwitchElectionMode}
                    onSwitchMunicipalCorp={handleSwitchMunicipalCorp}
                    onUpdateConstituency={(seatId, updates) => {
                      setGameState((prev) => ({
                        ...prev,
                        constituencies: prev.constituencies.map((c) =>
                          c.id === seatId ? { ...c, ...updates } : c
                        ),
                        municipalWards: prev.municipalWards.map((w) =>
                          w.id === seatId ? { ...w, ...updates } : w
                        ),
                      }));
                      showToast('Constituency parameters updated.');
                    }}
                  />
                )}

                {activeStation === 'party_hq' && (
                  <PartyHqPanel
                    state={gameState}
                    onSelectPlayerParty={(partyId) =>
                      setGameState((prev) => ({
                        ...prev,
                        playerPartyId: partyId,
                        parties: prev.parties.map((p) => ({ ...p, isPlayerParty: p.id === partyId })),
                      }))
                    }
                    onUpdateParty={(updated) =>
                      setGameState((prev) => ({
                        ...prev,
                        parties: prev.parties.map((p) => (p.id === updated.id ? updated : p)),
                      }))
                    }
                    onCreateParty={(newParty: PoliticalParty) => {
                      setGameState((prev) => ({
                        ...prev,
                        playerPartyId: newParty.id,
                        parties: [
                          newParty,
                          ...prev.parties.map((p) => ({ ...p, isPlayerParty: false })),
                        ],
                        constituencies: prev.constituencies.map((c) => ({
                          ...c,
                          partySupport: { ...c.partySupport, [newParty.id]: 34 },
                          candidates: [
                            ...c.candidates,
                            {
                              id: `cand_${c.id}_${newParty.id}`,
                              name: `${newParty.shortName} Nominee`,
                              partyId: newParty.id,
                              reputation: 60,
                              votes: 0,
                            },
                          ],
                        })),
                      }));
                    }}
                  />
                )}

                {activeStation === 'politicians' && (
                  <PoliticiansPanel
                    state={gameState}
                    onAddPolitician={(pol: Politician) => {
                      setGameState((prev) => ({ ...prev, politicians: [pol, ...prev.politicians] }));
                      showToast(`Added ${pol.name} to Maharashtra roster.`);
                    }}
                    onUpdatePolitician={(pol: Politician) => {
                      setGameState((prev) => ({
                        ...prev,
                        politicians: prev.politicians.map((p) => (p.id === pol.id ? pol : p)),
                      }));
                      showToast(`Updated ${pol.name}.`);
                    }}
                    onDeletePolitician={(polId: string) => {
                      setGameState((prev) => ({
                        ...prev,
                        politicians: prev.politicians.filter((p) => p.id !== polId),
                      }));
                      showToast('Politician removed from roster.');
                    }}
                  />
                )}

                {activeStation === 'alliances' && (
                  <AlliancePanel
                    state={gameState}
                    onFormOrUpdateAlliance={(
                      targetPartyId,
                      allianceName,
                      proposedSeatsForTarget,
                      proposedMinistriesForTarget,
                      cmFormula,
                      commonPromises
                    ) => {
                      soundEngine.allianceSeal();
                      setGameState((prev) => {
                        const existing = prev.alliances.find(
                          (a) => a.isActive && a.memberPartyIds.includes(prev.playerPartyId)
                        );
                        const totalSeats =
                          prev.electionMode === 'lok_sabha'
                            ? 48
                            : prev.electionMode === 'municipal'
                              ? prev.municipalConfig.totalWards
                              : 288;

                        if (existing) {
                          const members = Array.from(new Set([...existing.memberPartyIds, targetPartyId]));
                          const updatedAlliance = {
                            ...existing,
                            name: allianceName,
                            memberPartyIds: members,
                            seatAllocation: {
                              ...existing.seatAllocation,
                              [targetPartyId]: proposedSeatsForTarget,
                              [prev.playerPartyId]: Math.max(10, totalSeats - proposedSeatsForTarget),
                            },
                            ministrySharePromise: {
                              ...existing.ministrySharePromise,
                              [targetPartyId]: proposedMinistriesForTarget,
                            },
                            commonManifesto: commonPromises,
                          };
                          const updatedAlliances = prev.alliances.map((a) =>
                            a.id === existing.id ? updatedAlliance : a
                          );
                          return {
                            ...prev,
                            alliances: updatedAlliances,
                            constituencies: autoAssignAllianceSeats(prev.constituencies, updatedAlliance),
                          };
                        }

                        const newAlliance = {
                          id: `all_${Date.now()}`,
                          name: allianceName,
                          leadPartyId: prev.playerPartyId,
                          memberPartyIds: [prev.playerPartyId, targetPartyId],
                          seatAllocation: {
                            [prev.playerPartyId]: Math.max(10, totalSeats - proposedSeatsForTarget),
                            [targetPartyId]: proposedSeatsForTarget,
                          },
                          cmCandidatePartyId: cmFormula === 'player_party' ? prev.playerPartyId : null,
                          cmCandidateName:
                            cmFormula === 'player_party'
                              ? `${playerParty.shortName} Nominee`
                              : cmFormula === 'rotational'
                                ? '2.5-Yr Rotational CM'
                                : 'Largest Coalition Partner',
                          commonManifesto: commonPromises,
                          ministrySharePromise: {
                            [prev.playerPartyId]: 18 - proposedMinistriesForTarget,
                            [targetPartyId]: proposedMinistriesForTarget,
                          },
                          cohesion: 80,
                          isActive: true,
                        };
                        return {
                          ...prev,
                          alliances: [...prev.alliances, newAlliance],
                          constituencies: autoAssignAllianceSeats(prev.constituencies, newAlliance),
                        };
                      });
                      showToast(`Alliance pact signed with ${targetPartyId.toUpperCase()}!`);
                    }}
                    onBreakAlliance={(allianceId, targetPartyId) => {
                      soundEngine.alert();
                      setGameState((prev) => ({
                        ...prev,
                        parties: prev.parties.map((p) =>
                          p.id === prev.playerPartyId
                            ? { ...p, credibility: Math.max(20, p.credibility - 8) }
                            : p
                        ),
                        alliances: prev.alliances
                          .map((a) =>
                            a.id === allianceId
                              ? {
                                  ...a,
                                  memberPartyIds: a.memberPartyIds.filter((x) => x !== targetPartyId),
                                  cohesion: Math.max(30, a.cohesion - 20),
                                }
                              : a
                          )
                          .filter((a) => a.memberPartyIds.length > 1),
                      }));
                      showToast('Alliance broken (-8 Credibility penalty).');
                    }}
                    onAutoAssignSeats={(allianceId) => {
                      setGameState((prev) => {
                        const al = prev.alliances.find((a) => a.id === allianceId);
                        if (!al) return prev;
                        return {
                          ...prev,
                          constituencies: autoAssignAllianceSeats(prev.constituencies, al),
                          municipalWards: autoAssignAllianceSeats(prev.municipalWards, al),
                        };
                      });
                      showToast('Seats auto-distributed among alliance partners by local strength.');
                    }}
                    onAssignSingleSeat={(seatId, partyId) => {
                      setGameState((prev) => ({
                        ...prev,
                        constituencies: prev.constituencies.map((c) =>
                          c.id === seatId ? { ...c, assignedPartyId: partyId || null } : c
                        ),
                        municipalWards: prev.municipalWards.map((w) =>
                          w.id === seatId ? { ...w, assignedPartyId: partyId || null } : w
                        ),
                      }));
                    }}
                  />
                )}

                {activeStation === 'campaign' && (
                  <CampaignPanel
                    state={gameState}
                    onExecuteAction={(action: CampaignActionType, distId, seatId) => {
                      const res = applyCampaignAction(gameState, action, distId, seatId);
                      if (res.error) {
                        soundEngine.alert();
                        showToast(res.error);
                      } else {
                        soundEngine.click();
                        setGameState(res.state);
                        showToast(res.message);
                      }
                    }}
                    onAdvanceWeek={() => {
                      soundEngine.click();
                      setGameState((prev) => advanceCampaignWeek(prev));
                    }}
                    onStartCounting={() => {
                      soundEngine.oathFanfare();
                      setGameState((prev) => startCountingSimulation(prev));
                      setActiveStation('counting');
                    }}
                  />
                )}

                {activeStation === 'counting' && (
                  <CountingPanel
                    state={gameState}
                    onStartOrResumeCounting={() => {
                      soundEngine.click();
                      setGameState((prev) =>
                        prev.countingRoundGlobal === 0
                          ? startCountingSimulation(prev)
                          : { ...prev, phase: 'counting', isCountingActive: true }
                      );
                    }}
                    onPauseCounting={() =>
                      setGameState((prev) => ({ ...prev, isCountingActive: false }))
                    }
                    onFastForward={() => {
                      soundEngine.seatDeclared(true);
                      setGameState((prev) => completeCountingImmediately(prev));
                    }}
                    onProceedAfterCounting={() => {
                      if (gameState.electionMode === 'municipal') {
                        setGameState((prev) => ({
                          ...prev,
                          phase: 'municipal_mayor',
                          scene3D: 'bmc',
                        }));
                        setActiveStation('bmc');
                      } else {
                        setGameState((prev) => ({
                          ...prev,
                          phase: 'government_formation',
                          scene3D: 'assembly',
                        }));
                        setActiveStation('vidhan_bhavan');
                      }
                    }}
                  />
                )}

                {activeStation === 'vidhan_bhavan' && (
                  <VidhanBhavanPanel
                    state={gameState}
                    onFormGovernment={(cmId, deputyCmIds, coalitionPartyIds, indSupport) => {
                      const res = formStateGovernment(
                        gameState,
                        cmId,
                        deputyCmIds,
                        coalitionPartyIds,
                        indSupport
                      );
                      if (res.error) {
                        soundEngine.alert();
                        return res.error;
                      }
                      soundEngine.oathFanfare();
                      setGameState(res.state);
                      return null;
                    }}
                    onEnterGovernance={() => {
                      setGameState((prev) => ({
                        ...prev,
                        phase: 'governance',
                        scene3D: 'mantralaya',
                      }));
                      setActiveStation('mantralaya');
                    }}
                  />
                )}

                {activeStation === 'mantralaya' && (
                  <MantralayaPanel
                    state={gameState}
                    onAssignMinister={(ministryId, politicianId) => {
                      soundEngine.click();
                      setGameState((prev) => {
                        const pol = prev.politicians.find((p) => p.id === politicianId);
                        return {
                          ...prev,
                          stateGov: {
                            ...prev.stateGov,
                            ministries: prev.stateGov.ministries.map((m) =>
                              m.id === ministryId
                                ? { ...m, ministerId: politicianId, partyId: pol?.partyId || null }
                                : m
                            ),
                          },
                        };
                      });
                    }}
                    onAdjustMinistryBudget={(ministryId, budgetCr) => {
                      setGameState((prev) => ({
                        ...prev,
                        stateGov: {
                          ...prev.stateGov,
                          ministries: prev.stateGov.ministries.map((m) =>
                            m.id === ministryId ? { ...m, budgetCr } : m
                          ),
                        },
                      }));
                    }}
                    onToggleProjectStatus={(projectId) => {
                      soundEngine.click();
                      setGameState((prev) => ({
                        ...prev,
                        stateGov: {
                          ...prev.stateGov,
                          projects: prev.stateGov.projects.map((pr) =>
                            pr.id === projectId
                              ? { ...pr, status: pr.status === 'planned' ? 'active' : 'planned' }
                              : pr
                          ),
                        },
                      }));
                    }}
                    onAdvanceQuarter={() => {
                      soundEngine.click();
                      setGameState((prev) => advanceGovernanceQuarter(prev));
                    }}
                    onTriggerNoConfidence={() => {
                      const res = triggerNoConfidenceMotion(gameState);
                      if (res.passed) soundEngine.alert();
                      else soundEngine.allianceSeal();
                      setGameState(res.state);
                      return { passed: res.passed, summary: res.summary };
                    }}
                  />
                )}

                {activeStation === 'bmc' && (
                  <BmcCivicPanel
                    state={gameState}
                    onElectMayor={(mayorId, deputyId, rulingIds) => {
                      const res = conductMunicipalMayorElection(
                        gameState,
                        mayorId,
                        deputyId,
                        rulingIds
                      );
                      if (!res.elected) {
                        soundEngine.alert();
                        return res.message;
                      }
                      soundEngine.oathFanfare();
                      setGameState(res.state);
                      showToast(res.message);
                      return null;
                    }}
                    onUpdateCivicMetric={(deptId, partyId, budgetBoostCr) => {
                      soundEngine.click();
                      setGameState((prev) => ({
                        ...prev,
                        municipalGov: {
                          ...prev.municipalGov,
                          civicDepartments: prev.municipalGov.civicDepartments.map((d) =>
                            d.id === deptId
                              ? {
                                  ...d,
                                  partyId,
                                  budgetCr: d.budgetCr + budgetBoostCr,
                                  rating: Math.min(98, d.rating + (budgetBoostCr > 0 ? 3 : 0)),
                                }
                              : d
                          ),
                          civicMetrics: {
                            roads: Math.min(98, prev.municipalGov.civicMetrics.roads + (budgetBoostCr > 0 ? 2 : 0)),
                            waterSupply: Math.min(
                              98,
                              prev.municipalGov.civicMetrics.waterSupply + (budgetBoostCr > 0 ? 2 : 0)
                            ),
                            sanitation: Math.min(
                              98,
                              prev.municipalGov.civicMetrics.sanitation + (budgetBoostCr > 0 ? 2 : 0)
                            ),
                            transport: Math.min(
                              98,
                              prev.municipalGov.civicMetrics.transport + (budgetBoostCr > 0 ? 2 : 0)
                            ),
                            housing: Math.min(
                              98,
                              prev.municipalGov.civicMetrics.housing + (budgetBoostCr > 0 ? 2 : 0)
                            ),
                          },
                        },
                      }));
                    }}
                  />
                )}

                {activeStation === 'news' && (
                  <NewsScenariosPanel
                    state={gameState}
                    onLoadScenario={(scId, diff, customDate) => handleStartScenario(scId, diff, customDate)}
                    onLoadSavedState={(loaded) => {
                      setGameState(loaded);
                      showToast('Loaded saved Maharashtra campaign.');
                    }}
                    onUpdateSettings={(difficulty, electionDateLabel) =>
                      setGameState((prev) => ({ ...prev, difficulty, electionDateLabel }))
                    }
                  />
                )}
              </div>
            )}

            {/* Unified Horizontal Command Dock */}
            <div className="bg-[#0D1117]/95 border border-slate-700/90 rounded-xl p-1.5 shadow-2xl flex items-center gap-1 overflow-x-auto">
              {stations.map((st) => {
                const Icon = st.icon;
                const active = activeStation === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => {
                      soundEngine.click();
                      setActiveStation(active ? null : st.id);
                      if (st.id === 'vidhan_bhavan') handleSwitchScene3D('assembly');
                      else if (st.id === 'mantralaya') handleSwitchScene3D('mantralaya');
                      else if (st.id === 'bmc') handleSwitchScene3D('bmc');
                      else if (st.id === 'war_room' || st.id === 'campaign') {
                        handleSwitchScene3D(gameState.electionMode === 'municipal' ? 'bmc' : 'map');
                      }
                    }}
                    className={`flex-1 min-w-[82px] flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floating Expand Button when Dock is Collapsed */}
          {dockCollapsed && (
            <div className="fixed bottom-9 left-1/2 -translate-x-1/2 z-20">
              <button
                onClick={() => setDockCollapsed(false)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0D1117]/95 hover:bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-amber-300 shadow-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Show Command Dock (H)</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Flag,
  Handshake,
  Home,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  Megaphone,
  Monitor,
  Newspaper,
  RotateCcw,
  Scale,
  ScrollText,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Vote,
  Wallet,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { PartySymbol } from './components/PartySymbol';
import { TitleScreen } from './components/TitleScreen';
import { Viewport3D } from './components/Viewport3D';
import { AlliancePanel } from './components/panels/AlliancePanel';
import { BmcCivicPanel } from './components/panels/BmcCivicPanel';
import { CampaignFinancePanel } from './components/panels/CampaignFinancePanel';
import { CampaignPanel } from './components/panels/CampaignPanel';
import { CandidatesPanel } from './components/panels/CandidatesPanel';
import { CountingPanel } from './components/panels/CountingPanel';
import { DashboardPanel } from './components/panels/DashboardPanel';
import { EconomyPanel } from './components/panels/EconomyPanel';
import { LegislativePanel } from './components/panels/LegislativePanel';
import { MantralayaPanel } from './components/panels/MantralayaPanel';
import { NewsScenariosPanel } from './components/panels/NewsScenariosPanel';
import { PartyHqPanel } from './components/panels/PartyHqPanel';
import { PersonalFinancePanel } from './components/panels/PersonalFinancePanel';
import { PoliticiansPanel } from './components/panels/PoliticiansPanel';
import { RecruitmentPanel } from './components/panels/RecruitmentPanel';
import { VidhanBhavanPanel } from './components/panels/VidhanBhavanPanel';
import { WinnersDatabasePanel } from './components/panels/WinnersDatabasePanel';
import { WarRoomPanel } from './components/panels/WarRoomPanel';
import {
  MUNICIPAL_CORPORATIONS,
  MUNICIPAL_COUNCILS,
  generateMunicipalDataset,
} from './data/constituencies';
import { DIVISION_NAMES, MAHARASHTRA_DISTRICTS } from './data/maharashtraMapData';
import { SceneVisualPayload } from './engine/Rajneeti3DScene';
import {
  NewGameConfig,
  addCandidate,
  adjudicateAntiDefection,
  advanceCampaignWeek,
  advanceDelimitationProposal,
  advanceGovernanceQuarter,
  allocateBudgetToCandidate,
  applyForBankLoan,
  assignCabinetMinister,
  assignPartyCandidateToSeat,
  autoAssignAllianceSeats,
  buyPersonalAsset,
  completeCountingImmediately,
  computeDatasetTally,
  conductByElectionForSeat,
  conductMunicipalMayorElection,
  createInitialGameState,
  dismissOrResignMinister,
  editCandidate,
  evaluateRecruitmentApproach,
  executeCampaignSpending,
  executeCommissionerDirective,
  formStateGovernment,
  introduceLegislativeBill,
  missLoanPayment,
  payLoanEmi,
  precloseLoan,
  startCountingSimulation,
  stepCountingRound,
  transferPersonalToParty,
  triggerNoConfidenceMotion,
  withdrawCandidate,
} from './simulation/gameEngine';
import { autoSaveGame, loadAutoSavedGame } from './simulation/storage';
import {
  CampaignActionType,
  ElectionMode,
  GameState,
  GraphicsQuality,
  PoliticalParty,
  Politician,
  Scene3DMode,
} from './types/game';

type StationTab =
  | 'dashboard'
  | 'war_room'
  | 'party_hq'
  | 'candidates'
  | 'politicians'
  | 'alliances'
  | 'campaign'
  | 'finance'
  | 'counting'
  | 'winners'
  | 'vidhan_bhavan'
  | 'mantralaya'
  | 'recruitment'
  | 'banking'
  | 'legislative'
  | 'bmc'
  | 'economy'
  | 'news';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const base = createInitialGameState('scen_new_party');
    return { ...base, phase: 'title' };
  });
  const [hasAutoSave, setHasAutoSave] = useState<boolean>(() => Boolean(loadAutoSavedGame()));
  const [activeStation, setActiveStation] = useState<StationTab | null>('dashboard');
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
    const t = window.setTimeout(() => setToastMsg(null), 3600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Continuous autosave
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

  const activeDataset = gameState.elections[gameState.electionMode];

  // Animated counting loop bound to active election dataset
  useEffect(() => {
    if (!activeDataset.isCountingActive || gameState.phase !== 'counting') return;
    const delay = gameState.countingSpeed === 'fast' ? 240 : 850;
    const timer = window.setTimeout(() => {
      setGameState((prev) => {
        const { state: next, newlyDeclared } = stepCountingRound(prev);
        if (newlyDeclared.length > 0) soundEngine.seatDeclared(true);
        else soundEngine.countTick();
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [activeDataset.isCountingActive, activeDataset.countingRound, gameState.phase, gameState.countingSpeed]);

  const playerParty = useMemo(
    () => gameState.parties.find((p) => p.id === gameState.playerPartyId) || gameState.parties[0],
    [gameState.parties, gameState.playerPartyId]
  );

  // Build 3D visual payload across 5 isolated datasets
  const visualPayload: SceneVisualPayload = useMemo(() => {
    const partyColorMap: Record<string, string> = {};
    gameState.parties.forEach((p) => {
      partyColorMap[p.id] = p.primaryColor;
    });

    const mapDataset =
      gameState.electionMode === 'lok_sabha' ? gameState.elections.lok_sabha : gameState.elections.assembly;

    const mapCandLeaderBySeat = new Map<string, string>();
    for (const c of mapDataset.candidates) {
      if (c.status === 'withdrawn' || c.votes <= 0) continue;
      const existing = mapCandLeaderBySeat.get(c.constituencyId);
      if (!existing) {
        mapCandLeaderBySeat.set(c.constituencyId, c.partyId);
      }
    }

    const districtColors: Record<string, string> = {};
    MAHARASHTRA_DISTRICTS.forEach((dist) => {
      const distSeats = mapDataset.constituencies.filter((c) => c.districtId === dist.id);
      const counts: Record<string, number> = {};
      distSeats.forEach((seat) => {
        let pid = seat.winnerPartyId;
        if (!pid && seat.countedVotes > 0) {
          const top = mapDataset.candidates
            .filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn')
            .sort((a, b) => b.votes - a.votes)[0];
          pid = top?.partyId || null;
        }
        if (!pid && gameState.phase !== 'title') {
          pid = Object.entries(seat.partySupport).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
        }
        if (pid) counts[pid] = (counts[pid] || 0) + 1;
      });
      const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
      districtColors[dist.id] = dominant ? partyColorMap[dominant] || '#334155' : '#243044';
    });

    const assemblySeatColors = gameState.elections.assembly.constituencies.slice(0, 288).map((seat) => {
      if (seat.winnerPartyId) return partyColorMap[seat.winnerPartyId] || '#475569';
      if (seat.countedVotes > 0) {
        const top = gameState.elections.assembly.candidates
          .filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn')
          .sort((a, b) => b.votes - a.votes)[0];
        if (top) return partyColorMap[top.partyId] || '#475569';
      }
      return '#334155';
    });

    const localDataset =
      gameState.electionMode === 'municipal_corp' || gameState.electionMode === 'municipal_council'
        ? gameState.elections[gameState.electionMode]
        : gameState.elections.bmc;
    const wardColors = localDataset.constituencies.map((w) => {
      if (w.winnerPartyId) return partyColorMap[w.winnerPartyId] || '#475569';
      if (w.countedVotes > 0) {
        const top = localDataset.candidates
          .filter((c) => c.constituencyId === w.id && c.status !== 'withdrawn')
          .sort((a, b) => b.votes - a.votes)[0];
        if (top) return partyColorMap[top.partyId] || '#475569';
      }
      return '#334155';
    });

    return {
      sceneMode: gameState.scene3D,
      graphicsQuality: gameState.graphicsQuality,
      isTitleScreen: gameState.phase === 'title',
      selectedDistrictId: gameState.selectedDistrictId,
      districtColors,
      assemblySeatColors,
      wardColors,
      swearingInActive: gameState.phase === 'swearing_in' || gameState.stateGov.swornIn,
    };
  }, [gameState]);

  const handleStartScenario = useCallback((scenarioId: string, config: NewGameConfig) => {
    soundEngine.allianceSeal();
    const fresh = createInitialGameState(scenarioId, config);
    setGameState(fresh);
    setDockCollapsed(false);
    if (fresh.phase === 'setup') setActiveStation('party_hq');
    else if (fresh.phase === 'campaign') setActiveStation('campaign');
    else if (fresh.phase === 'government_formation') setActiveStation('vidhan_bhavan');
    else if (fresh.phase === 'governance') setActiveStation('mantralaya');
    else setActiveStation('dashboard');
  }, []);

  const handleResumeSaved = useCallback(() => {
    const saved = loadAutoSavedGame();
    if (saved) {
      soundEngine.click();
      setGameState(saved);
      setActiveStation('dashboard');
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
    const isLocal = mode === 'bmc' || mode === 'municipal_corp' || mode === 'municipal_council';
    setGameState((prev) => ({
      ...prev,
      electionMode: mode,
      scene3D: isLocal ? 'bmc' : 'map',
    }));
    showToast(`Switched active database to ${gameState.elections[mode].label}.`);
  };

  const handleSwitchMunicipalBody = (
    mode: 'bmc' | 'municipal_corp' | 'municipal_council',
    corpId: string,
    customWardCount?: number
  ) => {
    const list = mode === 'municipal_council' ? MUNICIPAL_COUNCILS : MUNICIPAL_CORPORATIONS;
    const baseCfg = list.find((c) => c.id === corpId) || list[0];
    const totalWards = customWardCount || baseCfg.totalWards;
    const cfg = {
      ...baseCfg,
      totalWards,
      majorityMark: Math.floor(totalWards / 2) + 1,
    };
    setGameState((prev) => {
      const nextDs = generateMunicipalDataset(mode, cfg, prev.parties, prev.politicians);
      return {
        ...prev,
        electionMode: mode,
        municipalConfig: cfg,
        elections: { ...prev.elections, [mode]: nextDs },
        municipalGov: {
          ...prev.municipalGov,
          corporationId: cfg.id,
          corporatorTally: computeDatasetTally(nextDs, prev.parties),
        },
      };
    });
    showToast(`Configured ${cfg.name} (${cfg.totalWards} wards, majority ${cfg.majorityMark}).`);
  };

  const cycleGraphicsQuality = () => {
    const order: GraphicsQuality[] = ['low', 'medium', 'high'];
    const next = order[(order.indexOf(gameState.graphicsQuality) + 1) % order.length];
    setGameState((p) => ({ ...p, graphicsQuality: next }));
    showToast(`3D Graphics Quality set to ${next.toUpperCase()}.`);
  };

  const hoveredDistrict = MAHARASHTRA_DISTRICTS.find((d) => d.id === hoveredDistrictId);
  const selectedDistrict = MAHARASHTRA_DISTRICTS.find((d) => d.id === gameState.selectedDistrictId);

  const stations: { id: StationTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'war_room', label: 'War Room', icon: MapIcon },
    { id: 'party_hq', label: 'Party HQ', icon: Flag },
    { id: 'candidates', label: 'Candidates', icon: UserCheck },
    { id: 'politicians', label: 'Leaders', icon: Users },
    { id: 'alliances', label: 'Alliances', icon: Handshake },
    { id: 'campaign', label: 'Campaign', icon: Megaphone },
    { id: 'finance', label: 'Camp. ₹', icon: Coins },
    { id: 'counting', label: 'Counting', icon: Vote },
    { id: 'winners', label: 'Winners DB', icon: Trophy },
    { id: 'vidhan_bhavan', label: 'Gov Form', icon: Award },
    { id: 'mantralaya', label: 'Cabinet', icon: Briefcase },
    { id: 'recruitment', label: '10th Sch.', icon: Scale },
    { id: 'banking', label: 'Bank/Loans', icon: Wallet },
    { id: 'legislative', label: '288 Bills', icon: ScrollText },
    { id: 'bmc', label: 'Civic/BMC', icon: Building2 },
    { id: 'economy', label: 'Economy', icon: TrendingUp },
    { id: 'news', label: 'Save/Tests', icon: Newspaper },
  ];

  const isLocalActive =
    gameState.electionMode === 'bmc' ||
    gameState.electionMode === 'municipal_corp' ||
    gameState.electionMode === 'municipal_council';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090D14]">
      <Viewport3D
        visualPayload={visualPayload}
        focusDistrictTrigger={focusDistrictTrigger}
        resetCameraSeq={resetCameraSeq}
        onSelectDistrict={handleSelectDistrict3D}
        onHoverDistrict={setHoveredDistrictId}
      />

      {gameState.phase === 'title' && (
        <TitleScreen
          hasAutoSave={hasAutoSave}
          onStartScenario={handleStartScenario}
          onContinueSaved={handleResumeSaved}
        />
      )}

      {gameState.phase !== 'title' && (
        <>
          {/* Top HUD Bar */}
          <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-3 bg-[#0D1117]/95 border border-slate-800 rounded-lg px-3.5 py-2 shadow-lg">
              <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
                <PartySymbol
                  symbol={playerParty.symbol}
                  color={playerParty.primaryColor}
                  logoDataUrl={playerParty.logoDataUrl}
                  size={20}
                />
                <div>
                  <div className="text-xs font-bold text-slate-100 leading-tight">{playerParty.shortName}</div>
                  <div className="text-[10px] text-slate-400 leading-tight">{gameState.electionDateLabel}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <button
                  onClick={() => setActiveStation('finance')}
                  className="cursor-pointer hover:underline"
                  title="Party Election Treasury"
                >
                  <span className="text-slate-400">Party </span>
                  <span className="text-emerald-400 font-semibold">
                    ₹{gameState.campaignFinance.totalPartyTreasuryCr.toFixed(1)}Cr
                  </span>
                </button>
                <button
                  onClick={() => setActiveStation('banking')}
                  className="hidden sm:inline cursor-pointer hover:underline"
                  title="Personal Liquid Balance"
                >
                  <span className="text-slate-400">Pers </span>
                  <span className="text-sky-400 font-semibold">
                    ₹{gameState.personalFinance.balanceCr.toFixed(1)}Cr
                  </span>
                </button>
                <div>
                  <span className="text-slate-400">Cap </span>
                  <span className="text-amber-300 font-semibold">{gameState.politicalCapital}</span>
                </div>
                <div className="hidden md:block">
                  <span className="text-slate-400">Mode </span>
                  <span className="text-amber-400 font-semibold uppercase">
                    {activeDataset.electionType} ({activeDataset.totalSeats})
                  </span>
                </div>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 bg-[#0D1117]/95 border border-slate-800 rounded-lg p-1.5 shadow-lg">
              {(
                [
                  { id: 'map', label: '3D Map', icon: MapIcon },
                  { id: 'assembly', label: 'Vidhan Bhavan', icon: Landmark },
                  { id: 'mantralaya', label: 'Mantralaya', icon: Award },
                  { id: 'bmc', label: 'Civic HQ', icon: Building2 },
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
                onClick={cycleGraphicsQuality}
                className="px-2 py-1.5 text-[11px] font-mono text-sky-300 hover:bg-slate-800 rounded cursor-pointer flex items-center gap-1"
                title="Cycle 3D Graphics Quality (Low/Medium/High)"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline uppercase">{gameState.graphicsQuality}</span>
              </button>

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
                onClick={() =>
                  setGameState((p) => ({
                    ...p,
                    phase: 'title',
                    elections: {
                      ...p.elections,
                      [p.electionMode]: { ...p.elections[p.electionMode], isCountingActive: false },
                    },
                  }))
                }
                className="p-1.5 text-slate-300 hover:text-amber-400 hover:bg-slate-800 rounded cursor-pointer"
                title="Return to Title Screen"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>
          </div>

          {(hoveredDistrict || (selectedDistrict && !activeStation && gameState.scene3D === 'map')) && (
            <div className="fixed top-16 left-3 z-10 pointer-events-none bg-[#0D1117]/92 border border-slate-800 rounded-lg px-3 py-2 text-xs">
              <div className="font-semibold text-amber-300">{(hoveredDistrict || selectedDistrict)!.name} District</div>
              <div className="text-slate-400 font-mono tabular-nums">
                {DIVISION_NAMES[(hoveredDistrict || selectedDistrict)!.division]} ·{' '}
                {(hoveredDistrict || selectedDistrict)!.assemblySeats} MLA ·{' '}
                {(hoveredDistrict || selectedDistrict)!.lokSabhaSeats} LS
              </div>
            </div>
          )}

          {toastMsg && (
            <div className="fixed top-16 right-3 z-30 bg-[#0D1117] border border-amber-500/60 text-amber-200 px-3.5 py-2 rounded-lg text-xs shadow-lg max-w-sm">
              {toastMsg}
            </div>
          )}

          {/* Simulated Ticker */}
          <div className="fixed bottom-0 left-0 right-0 z-10 bg-[#090D14]/95 border-t border-slate-800 h-7 flex items-center overflow-hidden pointer-events-none">
            <div className="px-3 bg-amber-500 text-slate-950 font-mono font-bold text-[10px] h-full flex items-center shrink-0">
              MAHARASHTRA RAJNITI · SIMULATED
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
            className={`fixed left-1/2 -translate-x-1/2 z-20 w-[min(1180px,97vw)] transition-transform duration-200 ${
              dockCollapsed ? 'bottom-8 translate-y-[calc(100%+12px)]' : 'bottom-9 translate-y-0'
            }`}
          >
            <div className="flex justify-center mb-1.5">
              <button
                onClick={() => setDockCollapsed((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0D1117]/95 hover:bg-slate-800 border border-slate-700 rounded-t-lg text-[11px] font-medium text-slate-300 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'Show Command Dock (H)' : 'Hide Controls (H)'}</span>
              </button>
            </div>

            {activeStation && !dockCollapsed && (
              <div className="mb-2 bg-[#0D1117]/96 border border-slate-700/90 rounded-xl p-4 shadow-2xl max-h-[62vh] overflow-y-auto">
                <div className="flex justify-end mb-1">
                  <button
                    onClick={() => setActiveStation(null)}
                    className="text-[11px] text-slate-400 hover:text-amber-400 cursor-pointer"
                  >
                    Minimize Drawer (Inspect 3D)
                  </button>
                </div>

                {activeStation === 'dashboard' && (
                  <DashboardPanel
                    state={gameState}
                    onNavigateStation={(st) => setActiveStation(st as StationTab)}
                    onSwitchElectionMode={handleSwitchElectionMode}
                  />
                )}

                {activeStation === 'war_room' && (
                  <WarRoomPanel
                    state={gameState}
                    onSelectDistrict={handleSelectDistrict3D}
                    onSwitchElectionMode={handleSwitchElectionMode}
                    onSwitchMunicipalBody={handleSwitchMunicipalBody}
                    onUpdateConstituency={(electionType, seatId, updates) => {
                      setGameState((prev) => ({
                        ...prev,
                        elections: {
                          ...prev.elections,
                          [electionType]: {
                            ...prev.elections[electionType],
                            constituencies: prev.elections[electionType].constituencies.map((c) =>
                              c.id === seatId ? { ...c, ...updates } : c
                            ),
                          },
                        },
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
                      setGameState((prev) => {
                        const updatedParties = [
                          newParty,
                          ...prev.parties.map((p) => ({ ...p, isPlayerParty: false })),
                        ];
                        const nextElections = { ...prev.elections };
                        (Object.keys(nextElections) as ElectionMode[]).forEach((m) => {
                          const ds = nextElections[m];
                          nextElections[m] = {
                            ...ds,
                            constituencies: ds.constituencies.map((c) => ({
                              ...c,
                              partySupport: { ...c.partySupport, [newParty.id]: 34 },
                            })),
                            candidates: [
                              ...ds.candidates,
                              ...ds.constituencies.map((c) => ({
                                id: `cand_${ds.electionId}_${c.id}_${newParty.id}`,
                                name: `${newParty.shortName} Nominee`,
                                avatarInitials: newParty.shortName.slice(0, 2),
                                partyId: newParty.id,
                                electionId: ds.electionId,
                                electionType: m,
                                constituencyId: c.id,
                                constituencyName: c.name,
                                districtId: c.districtId,
                                gender: 'Male' as const,
                                reservationCategory: c.reservationCategory,
                                experienceYears: 6,
                                popularity: 60,
                                publicReputation: 60,
                                loyalty: 82,
                                allocatedBudgetCr: 0,
                                spentCr: 0,
                                visibilityBoost: 0,
                                votes: 0,
                                votePct: 0,
                                status: 'nominated' as const,
                              })),
                            ],
                          };
                        });
                        return {
                          ...prev,
                          playerPartyId: newParty.id,
                          parties: updatedParties,
                          elections: nextElections,
                        };
                      });
                      showToast(`Created ${newParty.shortName} across all 5 election systems!`);
                    }}
                  />
                )}

                {activeStation === 'candidates' && (
                  <CandidatesPanel
                    state={gameState}
                    onSwitchElectionMode={handleSwitchElectionMode}
                    onAddCandidate={(electionType, input) => {
                      const res = addCandidate(gameState, electionType, input);
                      if (res.error) {
                        soundEngine.alert();
                        return res.error;
                      }
                      soundEngine.click();
                      setGameState(res.state);
                      showToast(`Nominated ${res.candidate?.name} in ${electionType}.`);
                      return null;
                    }}
                    onEditCandidate={(electionType, candidateId, updates) => {
                      setGameState((prev) => editCandidate(prev, electionType, candidateId, updates));
                      showToast('Candidate details updated.');
                    }}
                    onWithdrawCandidate={(electionType, candidateId) => {
                      setGameState((prev) => withdrawCandidate(prev, electionType, candidateId));
                      showToast('Candidate withdrawn from race.');
                    }}
                    onAssignPoliticianToSeat={(electionType, constituencyId, partyId, politicianId) => {
                      setGameState((prev) =>
                        assignPartyCandidateToSeat(prev, electionType, constituencyId, partyId, politicianId)
                      );
                      showToast('Politician assigned to seat ticket.');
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
                        const ds = prev.elections[prev.electionMode];
                        const existing = prev.alliances.find(
                          (a) => a.isActive && a.memberPartyIds.includes(prev.playerPartyId)
                        );
                        const promisedCmPartyId =
                          cmFormula === 'player_party'
                            ? prev.playerPartyId
                            : cmFormula === 'target_party'
                              ? targetPartyId
                              : null;

                        if (existing) {
                          const members = Array.from(new Set([...existing.memberPartyIds, targetPartyId]));
                          const updatedAlliance = {
                            ...existing,
                            name: allianceName,
                            memberPartyIds: members,
                            promisedCmPartyId: promisedCmPartyId ?? existing.promisedCmPartyId,
                            seatAllocation: {
                              ...existing.seatAllocation,
                              [targetPartyId]: proposedSeatsForTarget,
                              [prev.playerPartyId]: Math.max(4, ds.totalSeats - proposedSeatsForTarget),
                            },
                            ministrySharePromise: {
                              ...existing.ministrySharePromise,
                              [targetPartyId]: proposedMinistriesForTarget,
                            },
                            partyTrust: { ...existing.partyTrust, [targetPartyId]: 82 },
                            partnerSatisfaction: { ...existing.partnerSatisfaction, [targetPartyId]: 82 },
                            commonManifesto: commonPromises,
                          };
                          return {
                            ...prev,
                            alliances: prev.alliances.map((a) => (a.id === existing.id ? updatedAlliance : a)),
                            elections: {
                              ...prev.elections,
                              [prev.electionMode]: autoAssignAllianceSeats(ds, updatedAlliance),
                            },
                          };
                        }

                        const newAlliance = {
                          id: `all_${Date.now()}`,
                          name: allianceName,
                          leadPartyId: prev.playerPartyId,
                          memberPartyIds: [prev.playerPartyId, targetPartyId],
                          seatAllocation: {
                            [prev.playerPartyId]: Math.max(4, ds.totalSeats - proposedSeatsForTarget),
                            [targetPartyId]: proposedSeatsForTarget,
                          },
                          promisedCmPartyId,
                          promisedDeputyCmParties: [targetPartyId],
                          cmCandidateName:
                            cmFormula === 'player_party'
                              ? `${playerParty.shortName} Nominee`
                              : cmFormula === 'target_party'
                                ? `${targetPartyId.toUpperCase()} Nominee`
                                : cmFormula === 'rotational'
                                  ? '2.5-Yr Rotational CM'
                                  : 'Largest Coalition Partner',
                          commonManifesto: commonPromises,
                          ministrySharePromise: {
                            [prev.playerPartyId]: Math.max(2, 18 - proposedMinistriesForTarget),
                            [targetPartyId]: proposedMinistriesForTarget,
                          },
                          cabinetSizeLimit: 18,
                          partyTrust: { [prev.playerPartyId]: 85, [targetPartyId]: 80 },
                          partnerSatisfaction: { [prev.playerPartyId]: 85, [targetPartyId]: 80 },
                          cohesion: 80,
                          agreementBroken: false,
                          isActive: true,
                        };
                        return {
                          ...prev,
                          alliances: [...prev.alliances, newAlliance],
                          elections: {
                            ...prev.elections,
                            [prev.electionMode]: autoAssignAllianceSeats(ds, newAlliance),
                          },
                        };
                      });
                      showToast(`Alliance pact signed with ${targetPartyId.toUpperCase()}!`);
                    }}
                    onBreakAlliance={(allianceId, targetPartyId) => {
                      soundEngine.alert();
                      setGameState((prev) => ({
                        ...prev,
                        parties: prev.parties.map((p) =>
                          p.id === prev.playerPartyId ? { ...p, credibility: Math.max(20, p.credibility - 8) } : p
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
                          elections: {
                            ...prev.elections,
                            [prev.electionMode]: autoAssignAllianceSeats(prev.elections[prev.electionMode], al),
                          },
                        };
                      });
                      showToast('Seats auto-distributed among coalition partners.');
                    }}
                    onAssignSingleSeat={(seatId, partyId) => {
                      setGameState((prev) => ({
                        ...prev,
                        elections: {
                          ...prev.elections,
                          [prev.electionMode]: {
                            ...prev.elections[prev.electionMode],
                            constituencies: prev.elections[prev.electionMode].constituencies.map((c) =>
                              c.id === seatId ? { ...c, assignedPartyId: partyId || null } : c
                            ),
                          },
                        },
                      }));
                    }}
                  />
                )}

                {activeStation === 'campaign' && (
                  <CampaignPanel
                    state={gameState}
                    onExecuteAction={(action: CampaignActionType, distId, seatId, candId) => {
                      const res = executeCampaignSpending(gameState, gameState.electionMode, action, distId, seatId, candId);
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

                {activeStation === 'finance' && (
                  <CampaignFinancePanel
                    state={gameState}
                    onAllocateCandidateBudget={(electionType, candidateId, amountCr) => {
                      const res = allocateBudgetToCandidate(gameState, electionType, candidateId, amountCr);
                      if (res.error) {
                        soundEngine.alert();
                        return { error: res.error };
                      }
                      soundEngine.click();
                      setGameState(res.state);
                      return { message: res.message };
                    }}
                    onApplyAutoPlanState={(nextState, msg) => {
                      soundEngine.allianceSeal();
                      setGameState(nextState);
                      showToast(msg);
                    }}
                  />
                )}

                {activeStation === 'counting' && (
                  <CountingPanel
                    state={gameState}
                    onStartOrResumeCounting={() => {
                      soundEngine.click();
                      setGameState((prev) => {
                        const ds = prev.elections[prev.electionMode];
                        if (ds.countingRound === 0) return startCountingSimulation(prev);
                        return {
                          ...prev,
                          phase: 'counting',
                          elections: { ...prev.elections, [prev.electionMode]: { ...ds, isCountingActive: true } },
                        };
                      });
                    }}
                    onPauseCounting={() =>
                      setGameState((prev) => ({
                        ...prev,
                        elections: {
                          ...prev.elections,
                          [prev.electionMode]: { ...prev.elections[prev.electionMode], isCountingActive: false },
                        },
                      }))
                    }
                    onFastForward={() => {
                      soundEngine.seatDeclared(true);
                      setGameState((prev) => completeCountingImmediately(prev));
                    }}
                    onProceedAfterCounting={() => {
                      if (isLocalActive) {
                        setGameState((prev) => ({ ...prev, phase: 'municipal_mayor', scene3D: 'bmc' }));
                        setActiveStation('bmc');
                      } else {
                        setGameState((prev) => ({ ...prev, phase: 'government_formation', scene3D: 'assembly' }));
                        setActiveStation('vidhan_bhavan');
                      }
                    }}
                  />
                )}

                {activeStation === 'winners' && (
                  <WinnersDatabasePanel
                    state={gameState}
                    onConductByElection={(electionType, constituencyId) => {
                      const res = conductByElectionForSeat(gameState, electionType, constituencyId);
                      soundEngine.seatDeclared(true);
                      setGameState(res.state);
                      showToast(res.message);
                    }}
                  />
                )}

                {activeStation === 'vidhan_bhavan' && (
                  <VidhanBhavanPanel
                    state={gameState}
                    onFormGovernment={(cmId, deputyCmIds, coalitionPartyIds, indSupport, options) => {
                      const res = formStateGovernment(
                        gameState,
                        cmId,
                        deputyCmIds,
                        coalitionPartyIds,
                        indSupport,
                        options
                      );
                      if (res.error) {
                        soundEngine.alert();
                        if (res.agreementBroken) setGameState(res.state);
                        return { error: res.error, agreementBroken: res.agreementBroken };
                      }
                      soundEngine.oathFanfare();
                      setGameState(res.state);
                      return { error: null };
                    }}
                    onEnterGovernance={() => {
                      setGameState((prev) => ({ ...prev, phase: 'governance', scene3D: 'mantralaya' }));
                      setActiveStation('mantralaya');
                    }}
                  />
                )}

                {activeStation === 'mantralaya' && (
                  <MantralayaPanel
                    state={gameState}
                    onAssignMinister={(ministryId, politicianId) => {
                      const res = assignCabinetMinister(gameState, ministryId, politicianId);
                      if (res.error) {
                        soundEngine.alert();
                        return { error: res.error };
                      }
                      soundEngine.click();
                      setGameState(res.state);
                      return { warning: res.warning };
                    }}
                    onDismissOrResignMinister={(ministryId, kind) => {
                      soundEngine.alert();
                      setGameState((prev) => dismissOrResignMinister(prev, ministryId, kind));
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

                {activeStation === 'recruitment' && (
                  <RecruitmentPanel
                    state={gameState}
                    onApproachPolitician={(politicianId, electionType, constituencyId, offer) => {
                      const res = evaluateRecruitmentApproach(gameState, politicianId, electionType, constituencyId, offer);
                      if (res.error) soundEngine.alert();
                      else soundEngine.allianceSeal();
                      setGameState(res.state);
                      return { error: res.error, summary: res.record.aiReason };
                    }}
                    onAdjudicateAntiDefection={(caseId, ruling) => {
                      const res = adjudicateAntiDefection(gameState, caseId, ruling);
                      soundEngine.click();
                      setGameState(res.state);
                      showToast(res.message);
                    }}
                    onConductByElection={(electionType, constituencyId) => {
                      const res = conductByElectionForSeat(gameState, electionType, constituencyId);
                      soundEngine.seatDeclared(true);
                      setGameState(res.state);
                      showToast(res.message);
                    }}
                  />
                )}

                {activeStation === 'banking' && (
                  <PersonalFinancePanel
                    state={gameState}
                    onApplyLoan={(loanType, principalCr, rate, months) => {
                      const res = applyForBankLoan(gameState, loanType, principalCr, rate, months);
                      if (res.error) {
                        soundEngine.alert();
                        return { error: res.error };
                      }
                      soundEngine.click();
                      setGameState(res.state);
                      return { message: `Loan disbursed: +₹${principalCr.toFixed(2)} Cr to Personal Balance.` };
                    }}
                    onPayLoanEmi={(loanId) => {
                      const res = payLoanEmi(gameState, loanId);
                      if (res.error) return { error: res.error };
                      soundEngine.click();
                      setGameState(res.state);
                      return { message: res.message };
                    }}
                    onMissLoanPayment={(loanId) => {
                      const res = missLoanPayment(gameState, loanId);
                      soundEngine.alert();
                      setGameState(res.state);
                      return res.message;
                    }}
                    onPrecloseLoan={(loanId) => {
                      const res = precloseLoan(gameState, loanId);
                      if (res.error) return { error: res.error };
                      soundEngine.allianceSeal();
                      setGameState(res.state);
                      return { message: res.message };
                    }}
                    onTransferToParty={(amountCr) => {
                      const res = transferPersonalToParty(gameState, amountCr);
                      if (res.error) return { error: res.error };
                      soundEngine.click();
                      setGameState(res.state);
                      return { message: res.message };
                    }}
                    onBuyAsset={(asset) => {
                      const res = buyPersonalAsset(gameState, asset);
                      if (res.error) return { error: res.error };
                      soundEngine.click();
                      setGameState(res.state);
                      return { message: res.message };
                    }}
                  />
                )}

                {activeStation === 'legislative' && (
                  <LegislativePanel
                    state={gameState}
                    onIntroduceBill={(title, category, summary, threshold, whipIssued) => {
                      const res = introduceLegislativeBill(gameState, title, category, summary, threshold, whipIssued);
                      if (res.bill.passed) soundEngine.allianceSeal();
                      else soundEngine.alert();
                      setGameState(res.state);
                      showToast(`Bill ${res.bill.passed ? 'PASSED' : 'DEFEATED'} (${res.bill.votesYes}-${res.bill.votesNo}).`);
                      return res.bill;
                    }}
                    onAdvanceDelimitation={(proposalId, action) => {
                      const res = advanceDelimitationProposal(gameState, proposalId, action);
                      soundEngine.click();
                      setGameState(res.state);
                      showToast(res.message);
                    }}
                  />
                )}

                {activeStation === 'bmc' && (
                  <BmcCivicPanel
                    state={gameState}
                    onElectMayor={(mayorId, deputyId, rulingIds) => {
                      const res = conductMunicipalMayorElection(gameState, mayorId, deputyId, rulingIds);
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
                            ...prev.municipalGov.civicMetrics,
                            roads: Math.min(98, prev.municipalGov.civicMetrics.roads + (budgetBoostCr > 0 ? 2 : 0)),
                            waterSupply: Math.min(98, prev.municipalGov.civicMetrics.waterSupply + (budgetBoostCr > 0 ? 2 : 0)),
                            drainage: Math.min(98, prev.municipalGov.civicMetrics.drainage + (budgetBoostCr > 0 ? 2 : 0)),
                          },
                        },
                      }));
                    }}
                    onExecuteCommissionerDirective={(area, budgetAllocCr) => {
                      const res = executeCommissionerDirective(gameState, area, budgetAllocCr);
                      soundEngine.click();
                      setGameState(res.state);
                      showToast(res.message);
                    }}
                  />
                )}

                {activeStation === 'economy' && (
                  <EconomyPanel
                    state={gameState}
                    onAdvanceQuarter={() => {
                      soundEngine.click();
                      setGameState((prev) => advanceGovernanceQuarter(prev));
                    }}
                  />
                )}

                {activeStation === 'news' && (
                  <NewsScenariosPanel
                    state={gameState}
                    onLoadScenario={handleStartScenario}
                    onLoadSavedState={(loaded) => {
                      setGameState(loaded);
                      showToast('Loaded saved Maharashtra campaign.');
                    }}
                    onUpdateSettings={(difficulty, electionDateLabel, graphicsQuality) =>
                      setGameState((prev) => ({ ...prev, difficulty, electionDateLabel, graphicsQuality }))
                    }
                  />
                )}
              </div>
            )}

            {/* Scrollable Responsive Command Dock (Desktop & Mobile) */}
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
                      if (st.id === 'vidhan_bhavan' || st.id === 'legislative') handleSwitchScene3D('assembly');
                      else if (st.id === 'mantralaya' || st.id === 'economy') handleSwitchScene3D('mantralaya');
                      else if (st.id === 'bmc') handleSwitchScene3D('bmc');
                      else if (st.id === 'war_room' || st.id === 'campaign') {
                        handleSwitchScene3D(isLocalActive ? 'bmc' : 'map');
                      }
                    }}
                    className={`min-w-[74px] flex flex-col items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

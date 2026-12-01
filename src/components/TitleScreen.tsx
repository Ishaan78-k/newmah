import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, Shield, Building2, Landmark, Vote, Settings2 } from 'lucide-react';
import { GAME_SCENARIOS } from '../data/constituencies';
import { Difficulty, GraphicsQuality } from '../types/game';
import { NewGameConfig } from '../simulation/gameEngine';

interface TitleScreenProps {
  hasAutoSave: boolean;
  onStartScenario: (scenarioId: string, config: NewGameConfig) => void;
  onContinueSaved: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasAutoSave,
  onStartScenario,
  onContinueSaved,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState(GAME_SCENARIOS[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>('realistic');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('medium');
  const [customDate, setCustomDate] = useState('November 2026 General Polls');
  const [startingPersonalFundCr, setStartingPersonalFundCr] = useState(12.5);
  const [startingNegotiationFundCr, setStartingNegotiationFundCr] = useState(45);
  const [showScenarios, setShowScenarios] = useState(false);

  const selectedScenario = GAME_SCENARIOS.find((s) => s.id === selectedScenarioId) || GAME_SCENARIOS[0];

  const launch = () => {
    onStartScenario(selectedScenarioId, {
      difficulty,
      customElectionDate: customDate,
      graphicsQuality,
      startingPersonalFundCr,
      startingNegotiationFundCr,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;
        e.preventDefault();
        launch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 md:p-10 pointer-events-none overflow-y-auto">
      <div className="max-w-2xl pointer-events-auto">
        <div className="mb-3">
          <svg
            viewBox="0 0 600 120"
            className="w-full max-w-[500px] h-auto drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label="Maharashtra Rajniti 3D"
          >
            <defs>
              <linearGradient id="saffronGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="55%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <rect x="0" y="14" width="6" height="84" rx="2" fill="url(#saffronGold)" />
            <text
              x="20"
              y="58"
              fill="#F8FAFC"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="38"
              letterSpacing="1.5"
            >
              MAHARASHTRA RAJNITI 3D
            </text>
            <text
              x="22"
              y="92"
              fill="url(#saffronGold)"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="14.5"
              letterSpacing="3.8"
            >
              COMPLETE POLITICAL STRATEGY &amp; GOVERNANCE SIMULATOR
            </text>
          </svg>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed bg-[#090D14]/82 px-4 py-3 rounded-lg border border-slate-800/80">
          Lead Maharashtra across 36 districts, 5 isolated election systems (288 Assembly, 48 Lok Sabha, 227 BMC,
          Corporations &amp; Councils), ₹250 Cr Party Campaign Treasury, Personal Banking &amp; Loans, 10th Schedule
          Tribunals, and 288-MLA Mantralaya governance.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            onClick={launch}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg shadow-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Simulation</span>
          </button>

          {hasAutoSave && (
            <button
              onClick={onContinueSaved}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111827] hover:bg-slate-800 text-slate-100 border border-slate-700 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span>Resume Saved Game</span>
            </button>
          )}

          <button
            onClick={() => setShowScenarios((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D1117]/95 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4 text-amber-400" />
            <span>{showScenarios ? 'Hide Scenarios & Setup' : 'Scenarios (7) & Starting Funds'}</span>
          </button>
        </div>

        {!showScenarios && (
          <div className="mt-3.5 bg-[#0D1117]/92 border border-slate-800 rounded-lg p-3.5 max-w-lg">
            <div className="flex items-center justify-between gap-4 text-xs text-amber-400 font-medium mb-1">
              <span>{selectedScenario.subtitle}</span>
              <span className="text-slate-400 font-mono">
                ₹250 Cr Party · ₹{startingPersonalFundCr} Cr Personal
              </span>
            </div>
            <div className="text-sm font-semibold text-slate-100">{selectedScenario.title}</div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{selectedScenario.description}</p>
          </div>
        )}

        {showScenarios && (
          <div className="mt-3.5 bg-[#0D1117]/96 border border-slate-700/90 rounded-xl p-4 max-w-2xl max-h-[56vh] overflow-y-auto space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-3 border-b border-slate-800">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Difficulty</label>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                  {(['realistic', 'hardball', 'sandbox'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                        difficulty === d ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">3D Graphics Quality</label>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => setGraphicsQuality(q)}
                      className={`flex-1 py-1 text-[11px] font-medium rounded capitalize cursor-pointer ${
                        graphicsQuality === q ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Election Cycle Label</label>
                <input
                  type="text"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Starting Personal Fund (₹ Cr)</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={0.5}
                  value={startingPersonalFundCr}
                  onChange={(e) => setStartingPersonalFundCr(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Negotiation Fund (₹ Cr)</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  step={5}
                  value={startingNegotiationFundCr}
                  onChange={(e) => setStartingNegotiationFundCr(Math.max(5, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-100"
                />
              </div>

              <div className="flex items-end">
                <div className="w-full px-2.5 py-1.5 bg-emerald-950/50 border border-emerald-800/70 rounded-lg text-[11px] text-emerald-300 font-mono">
                  Party Treasury: ₹250.00 Cr
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {GAME_SCENARIOS.map((sc) => {
                const active = sc.id === selectedScenarioId;
                return (
                  <button
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold">{sc.title}</span>
                      <span className="text-[11px] font-mono text-amber-400">{sc.electionMode.toUpperCase()}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{sc.subtitle}</div>
                    <p className="text-[11px] text-slate-400 mt-1">{sc.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 pointer-events-auto mt-4">
        <div className="bg-[#090D14]/88 border border-slate-800 px-3 py-2 rounded-lg flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Vote className="w-3.5 h-3.5 text-amber-400" />
            <span>5 Election Systems (288 MLA · 48 MP · BMC · Corps · Councils)</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-amber-400" />
            <span>₹250 Cr Treasury &amp; Banking</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-amber-400" />
            <span>288-MLA Assembly</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Simulated Politics Only</span>
          </span>
        </div>

        <div className="bg-[#090D14]/88 border border-slate-800 px-3 py-2 rounded-lg font-mono text-slate-300">
          Drag Orbit · Pinch/Scroll Zoom · Click District · Enter Start
        </div>
      </div>
    </div>
  );
};

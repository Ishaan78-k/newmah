import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, Shield, Building2, Landmark, Vote } from 'lucide-react';
import { GAME_SCENARIOS } from '../data/constituencies';
import { Difficulty } from '../types/game';

interface TitleScreenProps {
  hasAutoSave: boolean;
  onStartScenario: (scenarioId: string, difficulty: Difficulty, customDate: string) => void;
  onContinueSaved: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasAutoSave,
  onStartScenario,
  onContinueSaved,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState(GAME_SCENARIOS[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>('realistic');
  const [customDate, setCustomDate] = useState('November 2026 General Polls');
  const [showScenarios, setShowScenarios] = useState(false);

  const selectedScenario = GAME_SCENARIOS.find((s) => s.id === selectedScenarioId) || GAME_SCENARIOS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;
        e.preventDefault();
        onStartScenario(selectedScenarioId, difficulty, customDate);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedScenarioId, difficulty, customDate, onStartScenario]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Left/Top Editorial Title Lockup over calm negative space */}
      <div className="max-w-xl pointer-events-auto">
        {/* Bespoke inline SVG Title Lockup */}
        <div className="mb-4">
          <svg
            viewBox="0 0 540 120"
            className="w-full max-w-[460px] h-auto drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label="Rajneeti 3D Maharashtra Power and Politics"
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
              x="22"
              y="62"
              fill="#F8FAFC"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="48"
              letterSpacing="2"
            >
              RAJNEETI 3D
            </text>
            <text
              x="24"
              y="94"
              fill="url(#saffronGold)"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="16"
              letterSpacing="4.5"
            >
              MAHARASHTRA · POWER &amp; POLITICS
            </text>
          </svg>
        </div>

        <p className="text-sm md:text-base text-slate-300 max-w-md leading-relaxed bg-[#090D14]/75 px-4 py-3 rounded-lg border border-slate-800/80">
          Command all 36 districts, 288 Assembly constituencies, 48 Lok Sabha seats, and 227 BMC municipal wards in an
          interconnected 3D political war room.
        </p>

        {/* Primary Launch Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => onStartScenario(selectedScenarioId, difficulty, customDate)}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg shadow-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Simulation</span>
          </button>

          {hasAutoSave && (
            <button
              onClick={onContinueSaved}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#111827] hover:bg-slate-800 text-slate-100 border border-slate-700 font-medium text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span>Resume Campaign</span>
            </button>
          )}

          <button
            onClick={() => setShowScenarios((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-3 bg-[#0D1117]/95 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{showScenarios ? 'Hide Scenarios' : 'Choose Scenario (7)'}</span>
          </button>
        </div>

        {/* Selected Scenario Summary Card */}
        {!showScenarios && (
          <div className="mt-4 bg-[#0D1117]/92 border border-slate-800 rounded-lg p-4 max-w-lg">
            <div className="flex items-center justify-between gap-4 text-xs text-amber-400 font-medium mb-1">
              <span>{selectedScenario.subtitle}</span>
              <span className="text-slate-400 font-mono">
                {selectedScenario.electionMode === 'municipal' ? '227 WARDS' : '288 MLAs · 48 MPs'}
              </span>
            </div>
            <div className="text-sm font-semibold text-slate-100">{selectedScenario.title}</div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{selectedScenario.description}</p>
          </div>
        )}

        {/* Expandable 7-Scenario & Settings Selector */}
        {showScenarios && (
          <div className="mt-4 bg-[#0D1117]/96 border border-slate-700/90 rounded-xl p-4 max-w-xl max-h-[52vh] overflow-y-auto space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2 border-b border-slate-800">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Simulation Difficulty</label>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                  {(['realistic', 'hardball', 'sandbox'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded capitalize cursor-pointer transition-colors ${
                        difficulty === d ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Custom Election Date Label</label>
                <input
                  type="text"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              {GAME_SCENARIOS.map((sc) => {
                const active = sc.id === selectedScenarioId;
                return (
                  <button
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{sc.title}</span>
                      <span className="text-xs font-mono text-amber-400">{sc.electionMode.toUpperCase()}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{sc.subtitle}</div>
                    <p className="text-xs text-slate-400 mt-1">{sc.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom single-line control hint & simulation disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 pointer-events-auto">
        <div className="bg-[#090D14]/85 border border-slate-800 px-3.5 py-2 rounded-lg flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Vote className="w-3.5 h-3.5 text-amber-400" />
            <span>288 Assembly · 48 Lok Sabha</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-amber-400" />
            <span>227 BMC Wards</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-amber-400" />
            <span>Mantralaya &amp; 18 Ministries</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Fictional Simulation</span>
          </span>
        </div>

        <div className="bg-[#090D14]/85 border border-slate-800 px-3.5 py-2 rounded-lg font-mono text-slate-300">
          Drag Orbit · Scroll Zoom · Click District · Enter Start
        </div>
      </div>
    </div>
  );
};

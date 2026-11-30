import React, { useEffect, useState } from 'react';
import { Newspaper, Save, FolderOpen, Trash2, History, Play } from 'lucide-react';
import { GAME_SCENARIOS } from '../../data/constituencies';
import {
  SaveSlotSummary,
  deleteSaveSlot,
  listSaveSlots,
  loadGameFromSlot,
  saveGameToSlot,
} from '../../simulation/storage';
import { Difficulty, GameState } from '../../types/game';

interface NewsScenariosPanelProps {
  state: GameState;
  onLoadScenario: (scenarioId: string, difficulty: Difficulty, customDate: string) => void;
  onLoadSavedState: (loaded: GameState) => void;
  onUpdateSettings: (difficulty: Difficulty, electionDateLabel: string) => void;
}

export const NewsScenariosPanel: React.FC<NewsScenariosPanelProps> = ({
  state,
  onLoadScenario,
  onLoadSavedState,
  onUpdateSettings,
}) => {
  const [saveLabel, setSaveLabel] = useState('Maharashtra Campaign');
  const [slots, setSlots] = useState<SaveSlotSummary[]>([]);
  const [customDate, setCustomDate] = useState(state.electionDateLabel);
  const [diff, setDiff] = useState<Difficulty>(state.difficulty);
  const [statusMsg, setStatusMsg] = useState('');

  const refreshSlots = () => setSlots(listSaveSlots());

  useEffect(() => {
    refreshSlots();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Rajneeti Newsroom, Scenarios &amp; Save Vault
          </h2>
          <p className="text-xs text-slate-400">
            Review simulated political coverage, past Maharashtra election records, save slots, and switch among 7 scenarios.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Simulated Political News Feed & History */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2">
              <Newspaper className="w-4 h-4 text-amber-400" />
              <span>Rajneeti 24x7 Simulated News Feed</span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {state.newsFeed.map((item) => (
                <div key={item.id} className="bg-slate-950/80 border border-slate-800 rounded p-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-amber-400 font-mono mb-0.5">
                    <span>{item.channel}</span>
                    <span className="text-slate-500">{item.timestampLabel}</span>
                  </div>
                  <div className="text-slate-200">{item.headline}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2">
              <History className="w-4 h-4 text-amber-400" />
              <span>Election History Archive</span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {state.electionHistory.map((h) => {
                const winner = state.parties.find((p) => p.id === h.winnerPartyId);
                return (
                  <div
                    key={h.id}
                    className="bg-slate-950/80 border border-slate-800 rounded px-3 py-1.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono text-amber-400">{h.year}</span> ·{' '}
                      <span className="text-slate-200">
                        {h.corporationName || h.mode.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <div className="text-slate-300 font-mono tabular-nums">
                      {winner?.shortName || h.winnerPartyId} ({h.cmOrMayorName})
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Save/Load Slots + Scenario Switcher & Settings */}
        <div className="lg:col-span-6 space-y-3">
          {/* Save & Load */}
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">Save / Load Progress (Local Storage)</div>
            <div className="flex gap-2">
              <input
                type="text"
                value={saveLabel}
                onChange={(e) => setSaveLabel(e.target.value)}
                placeholder="Save slot title..."
                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              />
              <button
                onClick={() => {
                  saveGameToSlot(`slot_${Date.now()}`, saveLabel || 'Maharashtra Save', state);
                  refreshSlots();
                  setStatusMsg('Campaign saved to browser storage.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
            {statusMsg && <div className="text-xs text-emerald-400">{statusMsg}</div>}

            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {slots.length === 0 ? (
                <div className="text-xs text-slate-500">No manual saves yet (auto-save runs continuously).</div>
              ) : (
                slots.map((s) => (
                  <div
                    key={s.slotId}
                    className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-100 truncate">{s.label}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {s.partyShortName} · {s.phase} · {new Date(s.savedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          const loaded = loadGameFromSlot(s.slotId);
                          if (loaded) {
                            onLoadSavedState(loaded);
                            setStatusMsg(`Loaded "${s.label}".`);
                          }
                        }}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded cursor-pointer"
                        title="Load save"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          deleteSaveSlot(s.slotId);
                          refreshSlots();
                        }}
                        className="p-1.5 bg-slate-800 hover:bg-rose-900/60 text-rose-400 rounded cursor-pointer"
                        title="Delete save"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Scenario Editor & Switcher */}
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">Scenario &amp; Difficulty Settings</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={diff}
                onChange={(e) => {
                  const nd = e.target.value as Difficulty;
                  setDiff(nd);
                  onUpdateSettings(nd, customDate);
                }}
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="realistic">Difficulty: Realistic</option>
                <option value="hardball">Difficulty: Hardball</option>
                <option value="sandbox">Difficulty: Sandbox (Unlimited Funds)</option>
              </select>
              <input
                type="text"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  onUpdateSettings(diff, e.target.value);
                }}
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                placeholder="Custom election date..."
              />
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {GAME_SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{sc.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{sc.subtitle}</div>
                  </div>
                  <button
                    onClick={() => onLoadScenario(sc.id, diff, customDate)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 rounded text-[11px] font-medium cursor-pointer shrink-0"
                  >
                    <Play className="w-3 h-3" />
                    <span>Launch</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

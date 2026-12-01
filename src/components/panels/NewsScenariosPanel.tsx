import React, { useEffect, useState } from 'react';
import {
  Newspaper,
  Save,
  FolderOpen,
  Trash2,
  History,
  Play,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Monitor,
} from 'lucide-react';
import { GAME_SCENARIOS } from '../../data/constituencies';
import { NewGameConfig } from '../../simulation/gameEngine';
import {
  SaveSlotSummary,
  deleteSaveSlot,
  exportSaveBackup,
  importSaveBackup,
  listSaveSlots,
  loadGameFromSlot,
  saveGameToSlot,
} from '../../simulation/storage';
import { ValidationTestResult, runAllValidationTests } from '../../simulation/validationSuite';
import { Difficulty, GameState, GraphicsQuality, NewsItem } from '../../types/game';

interface NewsScenariosPanelProps {
  state: GameState;
  onLoadScenario: (scenarioId: string, config: NewGameConfig) => void;
  onLoadSavedState: (loaded: GameState) => void;
  onUpdateSettings: (difficulty: Difficulty, electionDateLabel: string, graphicsQuality: GraphicsQuality) => void;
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
  const [quality, setQuality] = useState<GraphicsQuality>(state.graphicsQuality);
  const [newsCategory, setNewsCategory] = useState<'all' | NewsItem['category']>('all');
  const [statusMsg, setStatusMsg] = useState('');
  const [testResults, setTestResults] = useState<ValidationTestResult[] | null>(null);

  const refreshSlots = () => setSlots(listSaveSlots());

  useEffect(() => {
    refreshSlots();
  }, []);

  const filteredNews =
    newsCategory === 'all' ? state.newsFeed : state.newsFeed.filter((n) => n.category === newsCategory);

  const handleExportBackup = () => {
    const json = exportSaveBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maharashtra_rajniti_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported full JSON save backup.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = importSaveBackup(reader.result);
        if (res.state) {
          onLoadSavedState(res.state);
          setStatusMsg('Imported JSON save backup cleanly.');
        } else {
          setStatusMsg(res.error || 'Import failed.');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Newsroom, Scenarios, Save Vault &amp; System Validation
          </h2>
          <p className="text-xs text-slate-400">
            Simulated Maharashtra coverage, JSON backup import/export, 3D graphics scaling, and automated engine verification.
          </p>
        </div>
        <button
          onClick={() => setTestResults(runAllValidationTests())}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Run 12 System Validation Tests</span>
        </button>
      </div>

      {testResults && (
        <div className="bg-slate-900 border border-sky-500/40 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-sky-300">
              Automated Validation Suite: {testResults.filter((t) => t.passed).length} / {testResults.length} PASSED
            </span>
            <button onClick={() => setTestResults(null)} className="text-slate-400 hover:text-white cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto">
            {testResults.map((t) => (
              <div
                key={t.id}
                className={`p-2 rounded border text-[11px] flex items-start gap-1.5 ${
                  t.passed
                    ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-700/50 text-rose-200'
                }`}
              >
                {t.passed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">{t.id}: {t.name}</div>
                  <div className="text-[10px] opacity-85">{t.details}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Newspaper className="w-4 h-4 text-amber-400" />
                <span>Rajneeti 24x7 Simulated News Feed</span>
              </div>
              <select
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value as 'all' | NewsItem['category'])}
                className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-[11px] text-slate-100"
              >
                <option value="all">All Categories</option>
                <option value="election">Election</option>
                <option value="alliance">Alliance</option>
                <option value="governance">Governance</option>
                <option value="defection">10th Schedule</option>
                <option value="economy">Economy</option>
                <option value="bmc">Civic / BMC</option>
                <option value="opposition">Opposition</option>
              </select>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {filteredNews.map((item) => (
                <div key={item.id} className="bg-slate-950/80 border border-slate-800 rounded p-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-amber-400 font-mono mb-0.5">
                    <span>{item.channel} · {item.category.toUpperCase()}</span>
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

        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Save / Load &amp; JSON Backup</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] rounded cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Export JSON</span>
                </button>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] rounded cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Import JSON</span>
                  <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
                </label>
              </div>
            </div>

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
                        {s.partyShortName} · {s.electionMode} · v{s.schemaVersion}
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

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-amber-400" />
              <span>Scenario, Difficulty &amp; 3D Graphics Quality</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={diff}
                onChange={(e) => {
                  const nd = e.target.value as Difficulty;
                  setDiff(nd);
                  onUpdateSettings(nd, customDate, quality);
                }}
                className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="realistic">Realistic</option>
                <option value="hardball">Hardball</option>
                <option value="sandbox">Sandbox</option>
              </select>
              <select
                value={quality}
                onChange={(e) => {
                  const nq = e.target.value as GraphicsQuality;
                  setQuality(nq);
                  onUpdateSettings(diff, customDate, nq);
                }}
                className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="low">3D: Low (Battery)</option>
                <option value="medium">3D: Medium</option>
                <option value="high">3D: High</option>
              </select>
              <input
                type="text"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  onUpdateSettings(diff, e.target.value, quality);
                }}
                className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                placeholder="Election date..."
              />
            </div>

            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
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
                    onClick={() =>
                      onLoadScenario(sc.id, {
                        difficulty: diff,
                        customElectionDate: customDate,
                        graphicsQuality: quality,
                      })
                    }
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

import React, { useMemo, useState } from 'react';
import { Coins, Wand2, AlertCircle, CheckCircle2, BarChart3 } from 'lucide-react';
import {
  AllocationPreviewRow,
  AutoAllocationStrategy,
  applyAutoAllocationPlan,
  computeAutoAllocationPlan,
  computeElectionFinancialReport,
} from '../../simulation/financeEngine';
import { ElectionMode, GameState } from '../../types/game';

interface CampaignFinancePanelProps {
  state: GameState;
  onAllocateCandidateBudget: (
    electionType: ElectionMode,
    candidateId: string,
    amountCr: number
  ) => { error?: string; message?: string };
  onApplyAutoPlanState: (nextState: GameState, message: string) => void;
}

const STRATEGIES: { id: AutoAllocationStrategy; label: string; desc: string }[] = [
  { id: 'equal', label: 'Equal Distribution', desc: 'Uniform ₹ share per active party candidate.' },
  { id: 'popularity', label: 'Popularity Weighted', desc: 'Prioritize higher-popularity nominees.' },
  { id: 'winnability', label: 'Winnability / Strongholds', desc: 'Focus where baseline support + popularity lead.' },
  { id: 'strategic', label: 'Strategic Urban/Priority', desc: 'Target strategic swing & urban battlegrounds.' },
  { id: 'close_contests', label: 'Close Contests (Marginal)', desc: 'Concentrate on tight margin races.' },
  { id: 'custom_pct', label: 'Custom Region Split', desc: 'Distribute using custom district emphasis.' },
];

export const CampaignFinancePanel: React.FC<CampaignFinancePanelProps> = ({
  state,
  onAllocateCandidateBudget,
  onApplyAutoPlanState,
}) => {
  const [targetMode, setTargetMode] = useState<ElectionMode>(state.electionMode);
  const dataset = state.elections[targetMode];
  const playerCandidates = useMemo(
    () => dataset.candidates.filter((c) => c.partyId === state.playerPartyId && c.status !== 'withdrawn'),
    [dataset.candidates, state.playerPartyId]
  );

  const [selectedCandId, setSelectedCandId] = useState(playerCandidates[0]?.id || '');
  const [manualAmountCr, setManualAmountCr] = useState('0.25');
  const [strategy, setStrategy] = useState<AutoAllocationStrategy>('close_contests');
  const [poolCr, setPoolCr] = useState('25');
  const [previewPlan, setPreviewPlan] = useState<AllocationPreviewRow[] | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const roiReport = useMemo(() => computeElectionFinancialReport(state, targetMode), [state, targetMode]);

  const handleGeneratePreview = () => {
    const res = computeAutoAllocationPlan(state, targetMode, strategy, Number(poolCr) || 0);
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
      setPreviewPlan(null);
    } else {
      setPreviewPlan(res.plan);
      setFeedback({
        ok: true,
        text: `Preview generated: ₹${res.totalPlannedCr.toFixed(2)} Cr across ${res.plan.length} candidates (cap ₹${dataset.spendingCapPerCandidateCr} Cr respected).`,
      });
    }
  };

  const handleCommitPlan = () => {
    if (!previewPlan) return;
    const label = STRATEGIES.find((s) => s.id === strategy)?.label || strategy;
    const res = applyAutoAllocationPlan(state, targetMode, previewPlan, label);
    if (res.error) {
      setFeedback({ ok: false, text: res.error });
    } else {
      onApplyAutoPlanState(res.state, res.message || 'Auto-allocation applied.');
      setFeedback({ ok: true, text: res.message || 'Auto-allocation committed.' });
      setPreviewPlan(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Coins className="w-4 h-4 text-emerald-400" />
            <span>Campaign Finance &amp; Treasury Ledger</span>
          </h2>
          <p className="text-xs text-slate-400">
            Total Party Election Treasury (starts at ₹250.00 Cr across Maharashtra). Strictly isolated from Personal &amp; State funds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-xs font-mono text-emerald-300 tabular-nums">
            Party Treasury: ₹{state.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr
          </div>
          <select
            value={targetMode}
            onChange={(e) => {
              const m = e.target.value as ElectionMode;
              setTargetMode(m);
              const first = state.elections[m].candidates.find((c) => c.partyId === state.playerPartyId && c.status !== 'withdrawn');
              setSelectedCandId(first?.id || '');
              setPreviewPlan(null);
            }}
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-amber-300"
          >
            <option value="assembly">Assembly (Cap ₹0.40 Cr)</option>
            <option value="lok_sabha">Lok Sabha (Cap ₹0.95 Cr)</option>
            <option value="bmc">BMC (Cap ₹0.15 Cr)</option>
            <option value="municipal_corp">Municipal Corp (Cap ₹0.15 Cr)</option>
            <option value="municipal_council">Municipal Council (Cap ₹0.08 Cr)</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Manual Candidate Allocation & Auto Strategy */}
        <div className="lg:col-span-7 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">
              01. Manual Candidate Allocation (Cap: ₹{dataset.spendingCapPerCandidateCr.toFixed(2)} Cr)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={selectedCandId}
                onChange={(e) => setSelectedCandId(e.target.value)}
                className="sm:col-span-2 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {playerCandidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.constituencyName} (Alloc ₹{c.allocatedBudgetCr.toFixed(2)} Cr)
                  </option>
                ))}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step={0.05}
                  value={manualAmountCr}
                  onChange={(e) => setManualAmountCr(e.target.value)}
                  className="w-20 px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
                />
                <button
                  onClick={() => {
                    const res = onAllocateCandidateBudget(targetMode, selectedCandId, Number(manualAmountCr));
                    if (res.error) setFeedback({ ok: false, text: res.error });
                    else setFeedback({ ok: true, text: res.message || 'Budget allocated.' });
                  }}
                  className="flex-1 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded cursor-pointer"
                >
                  Allocate
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                <span>02. Automated Budget Distribution (Preview Before Commit)</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={strategy}
                onChange={(e) => {
                  setStrategy(e.target.value as AutoAllocationStrategy);
                  setPreviewPlan(null);
                }}
                className="sm:col-span-2 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {STRATEGIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — {s.desc}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                step={5}
                value={poolCr}
                onChange={(e) => setPoolCr(e.target.value)}
                placeholder="Total ₹ Cr"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleGeneratePreview}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium rounded cursor-pointer"
              >
                Generate Preview Plan
              </button>
              {previewPlan && previewPlan.length > 0 && (
                <button
                  onClick={handleCommitPlan}
                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded cursor-pointer"
                >
                  Confirm &amp; Commit Allocation
                </button>
              )}
            </div>

            {previewPlan && previewPlan.length > 0 && (
              <div className="max-h-32 overflow-y-auto border border-slate-800 rounded bg-slate-950 p-2 space-y-1 text-[11px] font-mono tabular-nums">
                {previewPlan.slice(0, 30).map((row) => (
                  <div key={row.candidateId} className="flex justify-between gap-2 text-slate-300">
                    <span className="font-sans truncate">{row.candidateName} ({row.constituencyName})</span>
                    <span className="text-emerald-400 shrink-0">
                      +₹{row.addCr.toFixed(2)}Cr → ₹{row.newTotalCr.toFixed(2)}Cr
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ROI Report & Ledger */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
              <span>Financial &amp; ROI Summary ({roiReport.electionLabel})</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="bg-slate-950 p-2 rounded border border-slate-800">
                <div className="text-[10px] font-sans text-slate-400">Allocated to Candidates</div>
                <div className="text-sm font-bold text-amber-300">₹{roiReport.totalAllocatedCr.toFixed(2)} Cr</div>
              </div>
              <div className="bg-slate-950 p-2 rounded border border-slate-800">
                <div className="text-[10px] font-sans text-slate-400">Actual Spent</div>
                <div className="text-sm font-bold text-emerald-400">₹{roiReport.totalSpentCr.toFixed(2)} Cr</div>
              </div>
              <div className="bg-slate-950 p-2 rounded border border-slate-800">
                <div className="text-[10px] font-sans text-slate-400">Seats Won</div>
                <div className="text-sm font-bold text-slate-100">{roiReport.seatsWon}</div>
              </div>
              <div className="bg-slate-950 p-2 rounded border border-slate-800">
                <div className="text-[10px] font-sans text-slate-400">Cost per Seat Won</div>
                <div className="text-sm font-bold text-sky-300">₹{roiReport.costPerSeatWonCr.toFixed(2)} Cr</div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-200 mb-2">Treasury Transaction Ledger</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {state.campaignFinance.transactions.slice(0, 20).map((tx) => (
                <div key={tx.id} className="bg-slate-950/80 border border-slate-800 rounded px-2.5 py-1.5 text-[11px]">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span className="text-amber-300">{tx.category}</span>
                    <span className={tx.type === 'transfer_in' ? 'text-emerald-400' : 'text-rose-300'}>
                      {tx.type === 'transfer_in' ? '+' : '-'}₹{tx.amountCr.toFixed(2)} Cr
                    </span>
                  </div>
                  <div className="text-slate-400 truncate">{tx.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

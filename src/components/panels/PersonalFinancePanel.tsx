import React, { useMemo, useState } from 'react';
import { Wallet, Landmark, ArrowRightLeft, Building, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { calculateMonthlyEmiCr } from '../../simulation/financeEngine';
import { BankLoan, GameState, PersonalAsset } from '../../types/game';

interface PersonalFinancePanelProps {
  state: GameState;
  onApplyLoan: (
    loanType: BankLoan['loanType'],
    principalCr: number,
    annualInterestRatePct: number,
    durationMonths: number
  ) => { error?: string; message?: string };
  onPayLoanEmi: (loanId: string) => { error?: string; message?: string };
  onMissLoanPayment: (loanId: string) => string;
  onPrecloseLoan: (loanId: string) => { error?: string; message?: string };
  onTransferToParty: (amountCr: number) => { error?: string; message?: string };
  onBuyAsset: (asset: Omit<PersonalAsset, 'id'>) => { error?: string; message?: string };
}

const ASSET_CATALOG: Omit<PersonalAsset, 'id'>[] = [
  { name: 'Mumbai Commercial Office Suite', category: 'Property', valueCr: 4.5, monthlyIncomeCr: 0.14 },
  { name: 'Nashik Cold-Storage & Agro Unit', category: 'Business', valueCr: 3.2, monthlyIncomeCr: 0.11 },
  { name: 'State Infrastructure PSU Bonds', category: 'Investment', valueCr: 2.0, monthlyIncomeCr: 0.06 },
  { name: 'Executive Campaign Tour Fleet', category: 'Vehicle', valueCr: 1.1, monthlyIncomeCr: 0.02 },
];

export const PersonalFinancePanel: React.FC<PersonalFinancePanelProps> = ({
  state,
  onApplyLoan,
  onPayLoanEmi,
  onMissLoanPayment,
  onPrecloseLoan,
  onTransferToParty,
  onBuyAsset,
}) => {
  const pf = state.personalFinance;
  const [loanType, setLoanType] = useState<BankLoan['loanType']>('Personal Loan');
  const [principalCr, setPrincipalCr] = useState('3.0');
  const [ratePct, setRatePct] = useState('10.5');
  const [tenureMonths, setTenureMonths] = useState('24');
  const [transferAmountCr, setTransferAmountCr] = useState('2.0');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const emiPreview = useMemo(() => {
    const p = Math.max(0.1, Number(principalCr) || 1);
    const r = Math.max(1, Number(ratePct) || 10);
    const m = Math.max(3, Math.min(240, Number(tenureMonths) || 12));
    return calculateMonthlyEmiCr(p, r, m);
  }, [principalCr, ratePct, tenureMonths]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-sky-400" />
            <span>Personal Finance, Assets &amp; Bank Loans (Simulated)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Strictly separated from Party Election Treasury (₹{state.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr) &amp; State Treasury. Simulated financial gameplay only.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs tabular-nums">
          <div className="px-3 py-1.5 rounded-lg bg-sky-950/60 border border-sky-700/60 text-sky-300">
            Personal Balance: ₹{pf.balanceCr.toFixed(2)} Cr
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300">
            Credit Score: {pf.creditScore}/900
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300">
            Net/mo: +₹{(pf.monthlyIncomeCr - pf.monthlyExpensesCr).toFixed(2)} Cr
          </div>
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
          {feedback.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Bank Loan Calculator + Voluntary Transfer + Assets */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-sky-400" />
              <span>Apply for Bank Loan (Credits Personal Balance Only)</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={loanType}
                onChange={(e) => setLoanType(e.target.value as BankLoan['loanType'])}
                className="col-span-2 sm:col-span-1 px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="Personal Loan">Personal Loan</option>
                <option value="Business Loan">Business Loan</option>
                <option value="Property Loan">Property Loan</option>
                <option value="Campaign Bridge Loan">Campaign Bridge Loan</option>
              </select>
              <div>
                <label className="block text-[10px] text-slate-400">Amount (₹ Cr)</label>
                <input
                  type="number"
                  step={0.5}
                  min={0.5}
                  value={principalCr}
                  onChange={(e) => setPrincipalCr(e.target.value)}
                  className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Rate (% p.a.)</label>
                <input
                  type="number"
                  step={0.5}
                  min={4}
                  max={24}
                  value={ratePct}
                  onChange={(e) => setRatePct(e.target.value)}
                  className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Tenure (Mo)</label>
                <input
                  type="number"
                  min={3}
                  max={240}
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(e.target.value)}
                  className="w-full px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
                />
              </div>
            </div>

            <div className="bg-slate-950/90 border border-slate-800 rounded p-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
              <span>Monthly EMI: <strong className="text-amber-300">₹{emiPreview.emiCr.toFixed(4)} Cr</strong></span>
              <span>Total Interest: <strong className="text-rose-300">₹{emiPreview.totalInterestCr.toFixed(3)} Cr</strong></span>
              <span>Total Repay: <strong className="text-slate-100">₹{emiPreview.totalRepaymentCr.toFixed(3)} Cr</strong></span>
            </div>

            <button
              onClick={() => {
                const res = onApplyLoan(
                  loanType,
                  Number(principalCr) || 0,
                  Number(ratePct) || 10,
                  Number(tenureMonths) || 12
                );
                if (res.error) setFeedback({ ok: false, text: res.error });
                else setFeedback({ ok: true, text: res.message || 'Loan disbursed to Personal Balance.' });
              }}
              className="w-full py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Sanction &amp; Disburse to Personal Account
            </button>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-400" />
              <span>Disclosed Voluntary Contribution: Personal → Party Treasury</span>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                step={0.5}
                min={0.1}
                value={transferAmountCr}
                onChange={(e) => setTransferAmountCr(e.target.value)}
                className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs font-mono text-slate-100"
              />
              <button
                onClick={() => {
                  const res = onTransferToParty(Number(transferAmountCr) || 0);
                  if (res.error) setFeedback({ ok: false, text: res.error });
                  else setFeedback({ ok: true, text: res.message || 'Transferred to Party Treasury.' });
                }}
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded cursor-pointer"
              >
                Transfer to Party
              </button>
            </div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-amber-400" />
              <span>Personal Assets ({pf.assets.length} Owned)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {ASSET_CATALOG.map((a) => (
                <button
                  key={a.name}
                  onClick={() => {
                    const res = onBuyAsset(a);
                    if (res.error) setFeedback({ ok: false, text: res.error });
                    else setFeedback({ ok: true, text: res.message || `Purchased ${a.name}.` });
                  }}
                  className="text-left bg-slate-950 hover:border-amber-500/60 border border-slate-800 rounded p-2 text-[11px] cursor-pointer"
                >
                  <div className="font-medium text-slate-100 truncate">{a.name}</div>
                  <div className="text-slate-400 font-mono tabular-nums">
                    Buy ₹{a.valueCr}Cr · +₹{a.monthlyIncomeCr}Cr/mo
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active Loans, Amortization History & Personal Ledger */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2">
            <div className="text-xs font-semibold text-slate-200">Active &amp; Closed Bank Loans ({pf.loans.length})</div>
            {pf.loans.length === 0 ? (
              <div className="text-xs text-slate-500 p-3 bg-slate-950/60 rounded border border-slate-800">
                No active bank loans. Apply on the left to test reducing-balance EMI amortization.
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {pf.loans.map((loan) => (
                  <div key={loan.id} className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        {loan.loanType} ({loan.annualInterestRatePct}% · {loan.monthsPaid}/{loan.durationMonths} mo)
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          loan.status === 'closed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : loan.status === 'default_warning'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {loan.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                      <span>Principal Left: ₹{loan.outstandingPrincipalCr.toFixed(3)} Cr</span>
                      <span>EMI: ₹{loan.monthlyEmiCr.toFixed(3)} Cr</span>
                    </div>
                    {loan.status !== 'closed' && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => {
                            const res = onPayLoanEmi(loan.id);
                            setFeedback({ ok: !res.error, text: res.error || res.message || 'EMI paid.' });
                          }}
                          className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-[11px] cursor-pointer"
                        >
                          Pay Next EMI
                        </button>
                        <button
                          onClick={() => {
                            const msg = onMissLoanPayment(loan.id);
                            setFeedback({ ok: false, text: msg });
                          }}
                          className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded text-[11px] cursor-pointer"
                        >
                          Simulate Missed EMI
                        </button>
                        <button
                          onClick={() => {
                            const res = onPrecloseLoan(loan.id);
                            setFeedback({ ok: !res.error, text: res.error || res.message || 'Loan closed.' });
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded text-[11px] cursor-pointer"
                        >
                          Pre-Close Loan
                        </button>
                      </div>
                    )}
                    {loan.repaymentHistory.length > 0 && (
                      <div className="border-t border-slate-800 pt-1.5 space-y-0.5 max-h-20 overflow-y-auto text-[10px] font-mono text-slate-400 tabular-nums">
                        {loan.repaymentHistory.slice(0, 6).map((h) => (
                          <div key={h.id} className="flex justify-between">
                            <span>{h.dateLabel}</span>
                            <span>
                              EMI ₹{h.emiPaidCr.toFixed(3)} (P ₹{h.principalComponentCr.toFixed(3)} + I ₹{h.interestComponentCr.toFixed(3)}) → Bal ₹{h.remainingPrincipalCr.toFixed(3)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-200 mb-1.5">Personal Statement Ledger</div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
              {pf.transactions.slice(0, 12).map((t) => (
                <div key={t.id} className="flex justify-between gap-2 text-[11px] bg-slate-950/70 px-2 py-1 rounded border border-slate-800">
                  <span className="text-slate-300 truncate">{t.description}</span>
                  <span className={`font-mono shrink-0 tabular-nums ${t.amountCr >= 0 ? 'text-emerald-400' : 'text-rose-300'}`}>
                    {t.amountCr >= 0 ? '+' : ''}₹{t.amountCr.toFixed(2)}Cr
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

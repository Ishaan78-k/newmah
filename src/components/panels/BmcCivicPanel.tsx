import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, ShieldAlert, Vote } from 'lucide-react';
import { computeSeatTally } from '../../simulation/gameEngine';
import { GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface BmcCivicPanelProps {
  state: GameState;
  onElectMayor: (mayorId: string, deputyMayorId: string, rulingPartyIds: string[]) => string | null;
  onUpdateCivicMetric: (deptId: string, partyId: string | null, budgetBoostCr: number) => void;
}

export const BmcCivicPanel: React.FC<BmcCivicPanelProps> = ({
  state,
  onElectMayor,
  onUpdateCivicMetric,
}) => {
  const tally = useMemo(
    () => computeSeatTally(state.municipalWards, state.parties, false),
    [state.municipalWards, state.parties]
  );
  const declaredWards = state.municipalWards.filter((w) => w.status === 'declared').length;
  const majority = state.municipalConfig.majorityMark;

  const [rulingIds, setRulingIds] = useState<string[]>(
    state.municipalGov.rulingCoalitionPartyIds.length > 0
      ? state.municipalGov.rulingCoalitionPartyIds
      : [state.playerPartyId]
  );
  const [mayorId, setMayorId] = useState<string>(
    state.municipalGov.mayorId ||
      state.politicians.find((p) => p.partyId === state.playerPartyId)?.id ||
      state.politicians[0]?.id ||
      ''
  );
  const [deputyId, setDeputyId] = useState<string>(
    state.municipalGov.deputyMayorId || state.politicians[1]?.id || ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rulingVotes = rulingIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0);
  const eligibleCorporators = state.politicians.filter((p) => rulingIds.includes(p.partyId));

  const toggleParty = (pid: string) => {
    setErrorMsg(null);
    setRulingIds((prev) =>
      prev.includes(pid) ? (prev.length > 1 ? prev.filter((x) => x !== pid) : prev) : [...prev, pid]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {state.municipalConfig.name} · Corporator House &amp; Mayor Election
          </h2>
          <p className="text-xs text-slate-400">
            Mayor is elected indirectly by the <span className="font-mono text-amber-400">{state.municipalConfig.totalWards}</span> elected corporators (Majority:{' '}
            <span className="font-mono text-amber-400">{majority}</span> · Annual Budget ₹{state.municipalConfig.annualBudgetCr.toLocaleString()} Cr)
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200">
          Wards Declared: {declaredWards} / {state.municipalConfig.totalWards}
        </div>
      </div>

      {declaredWards < state.municipalConfig.totalWards ? (
        <div className="p-4 bg-slate-900/80 border border-amber-500/40 rounded-lg text-xs text-amber-200">
          Ward results are not yet finalized ({declaredWards}/{state.municipalConfig.totalWards} wards declared). Switch to Civic mode in War Room and run Counting Day first!
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Indirect Mayor Election through Elected Corporators */}
          <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100 inline-flex items-center gap-2">
                <Vote className="w-4 h-4 text-amber-400" />
                <span>Indirect Mayor Ballot (Elected Corporators)</span>
              </span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  rulingVotes >= majority ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {rulingVotes} / {majority} Needed
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {state.parties.map((p) => {
                const active = rulingIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleParty(p.id)}
                    className={`p-2 rounded border text-left text-xs cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <PartySymbol symbol={p.symbol} color={p.primaryColor} size={12} />
                        {p.shortName}
                      </span>
                      <span className="font-mono font-bold tabular-nums">{tally[p.id] || 0}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Mayor Nominee (Corporator)</label>
                <select
                  value={mayorId}
                  onChange={(e) => setMayorId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                >
                  {(eligibleCorporators.length > 0 ? eligibleCorporators : state.politicians).map((pol) => (
                    <option key={pol.id} value={pol.id}>
                      {pol.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Deputy Mayor Nominee</label>
                <select
                  value={deputyId}
                  onChange={(e) => setDeputyId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                >
                  {(eligibleCorporators.length > 0 ? eligibleCorporators : state.politicians).map((pol) => (
                    <option key={pol.id} value={pol.id}>
                      {pol.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/40 rounded text-xs text-rose-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {state.municipalGov.mayorVoteSummary?.elected && (
              <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/40 rounded text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Mayor Elected ({state.municipalGov.mayorVoteSummary.rulingVotes}–
                  {state.municipalGov.mayorVoteSummary.oppositionVotes} corporator House ballot). Standing Committee active.
                </span>
              </div>
            )}

            <button
              onClick={() => {
                const err = onElectMayor(mayorId, deputyId, rulingIds);
                setErrorMsg(err);
              }}
              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Hold Corporator House Vote for Mayor &amp; Deputy Mayor
            </button>
          </div>

          {/* Municipal Departments & Civic Infrastructure */}
          <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100 inline-flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>Civic Infrastructure &amp; Standing Committee</span>
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center font-mono tabular-nums text-xs">
              {Object.entries(state.municipalGov.civicMetrics).map(([k, val]) => (
                <div key={k} className="bg-slate-950 border border-slate-800 rounded p-2">
                  <div className="text-[10px] font-sans text-slate-400 capitalize">{k}</div>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">{val}%</div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {state.municipalGov.civicDepartments.map((dept) => (
                <div
                  key={dept.id}
                  className="bg-slate-950/80 border border-slate-800 rounded px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{dept.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Budget ₹{dept.budgetCr.toLocaleString()} Cr · Rating {dept.rating}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={dept.partyId || ''}
                      onChange={(e) => onUpdateCivicMetric(dept.id, e.target.value || null, 0)}
                      className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-[11px] text-slate-100"
                    >
                      <option value="">Civic Chair</option>
                      {state.parties.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortName}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => onUpdateCivicMetric(dept.id, dept.partyId, 500)}
                      className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded text-[11px] cursor-pointer"
                    >
                      +₹500Cr
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

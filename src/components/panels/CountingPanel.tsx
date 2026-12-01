import React, { useMemo, useState } from 'react';
import { Play, FastForward, Pause, CheckCircle2, ArrowRight } from 'lucide-react';
import { computeDatasetTally } from '../../simulation/electionEngine';
import { GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface CountingPanelProps {
  state: GameState;
  onStartOrResumeCounting: () => void;
  onPauseCounting: () => void;
  onFastForward: () => void;
  onProceedAfterCounting: () => void;
}

export const CountingPanel: React.FC<CountingPanelProps> = ({
  state,
  onStartOrResumeCounting,
  onPauseCounting,
  onFastForward,
  onProceedAfterCounting,
}) => {
  const dataset = state.elections[state.electionMode];
  const seats = dataset.constituencies;
  const majority = dataset.majorityMark;
  const [inspectSeatId, setInspectSeatId] = useState(seats[0]?.id || '');

  const wonTally = useMemo(() => computeDatasetTally(dataset, state.parties, false), [dataset, state.parties]);
  const leadPlusWonTally = useMemo(() => computeDatasetTally(dataset, state.parties, true), [dataset, state.parties]);

  const declaredCount = seats.filter((s) => s.status === 'declared').length;
  const allDeclared = declaredCount === seats.length && seats.length > 0;
  const activeSeat = seats.find((s) => s.id === inspectSeatId) || seats[0];

  const sortedParties = useMemo(() => {
    return [...state.parties].sort((a, b) => (leadPlusWonTally[b.id] || 0) - (leadPlusWonTally[a.id] || 0));
  }, [state.parties, leadPlusWonTally]);

  const coalitionTotals = useMemo(() => {
    return state.alliances
      .filter((a) => a.isActive)
      .map((a) => ({
        alliance: a,
        total: a.memberPartyIds.reduce((sum, pid) => sum + (leadPlusWonTally[pid] || 0), 0),
      }));
  }, [state.alliances, leadPlusWonTally]);

  const activeSeatCandidates = useMemo(() => {
    if (!activeSeat) return [];
    return dataset.candidates
      .filter((c) => c.constituencyId === activeSeat.id && c.status !== 'withdrawn')
      .sort((a, b) => b.votes - a.votes);
  }, [dataset.candidates, activeSeat]);

  const remainingVotes = activeSeat ? Math.max(0, activeSeat.totalVotesCast - activeSeat.countedVotes) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Live FPTP Counting Studio ({dataset.label})
            </h2>
            <span className="text-[11px] font-mono text-amber-400">
              SIMULATED DATA · ROUND {dataset.countingRound}
            </span>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            Declared: {declaredCount} / {seats.length} · Majority Mark: {majority}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!allDeclared && (
            <>
              {dataset.isCountingActive ? (
                <button
                  onClick={onPauseCounting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  onClick={onStartOrResumeCounting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{dataset.countingRound > 0 ? 'Resume Live Count' : 'Start Live Counting'}</span>
                </button>
              )}

              <button
                onClick={onFastForward}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium rounded-lg cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Fast-Forward All Rounds</span>
              </button>
            </>
          )}

          {allDeclared && (
            <button
              onClick={onProceedAfterCounting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <span>
                {state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council'
                  ? 'Proceed to Mayor Election'
                  : 'Proceed to Government Formation'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-medium">House Tally vs Majority ({majority})</span>
          {coalitionTotals.length > 0 && (
            <div className="flex gap-3 font-mono text-amber-300 tabular-nums">
              {coalitionTotals.map((ct) => (
                <span key={ct.alliance.id}>
                  {ct.alliance.name}: {ct.total}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="w-full h-3.5 bg-slate-950 rounded-md overflow-hidden flex relative border border-slate-800">
          {sortedParties.map((p) => {
            const count = leadPlusWonTally[p.id] || 0;
            if (count === 0) return null;
            return (
              <div
                key={p.id}
                style={{ width: `${(count / seats.length) * 100}%`, backgroundColor: p.primaryColor }}
                title={`${p.shortName}: ${count}`}
                className="h-full transition-all duration-200"
              />
            );
          })}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white"
            style={{ left: `${(majority / seats.length) * 100}%` }}
            title={`Majority Mark (${majority})`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-3">
          <div className="text-xs font-semibold text-slate-200 mb-2">Party-Wise Tally (Won / Leading)</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-1.5 font-medium">Party</th>
                  <th className="py-1.5 font-medium text-right">Won</th>
                  <th className="py-1.5 font-medium text-right">Leading</th>
                  <th className="py-1.5 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {sortedParties.map((p) => {
                  const won = wonTally[p.id] || 0;
                  const total = leadPlusWonTally[p.id] || 0;
                  const leading = Math.max(0, total - won);
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="py-1.5 font-sans">
                        <div className="flex items-center gap-2">
                          <PartySymbol symbol={p.symbol} color={p.primaryColor} logoDataUrl={p.logoDataUrl} size={14} />
                          <span className="font-medium text-slate-100">{p.shortName}</span>
                        </div>
                      </td>
                      <td className="py-1.5 text-right text-emerald-400">{won}</td>
                      <td className="py-1.5 text-right text-amber-300">{leading}</td>
                      <td className="py-1.5 text-right font-bold text-white">{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-200">Constituency / Ward Round Inspector</span>
            <select
              value={activeSeat?.id || ''}
              onChange={(e) => setInspectSeatId(e.target.value)}
              className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 max-w-[220px]"
            >
              {seats.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.number} {s.name} ({s.status === 'declared' ? 'DECLARED' : `R${s.countingRound}`})
                </option>
              ))}
            </select>
          </div>

          {activeSeat && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-lg">
                <div>
                  <div className="font-semibold text-slate-100">{activeSeat.name}</div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    Round {activeSeat.countingRound}/{activeSeat.maxRounds} · Counted:{' '}
                    {activeSeat.countedVotes.toLocaleString()} · Remaining: {remainingVotes.toLocaleString()}
                  </div>
                </div>
                {activeSeat.status === 'declared' && (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Declared (+{activeSeat.margin.toLocaleString()})</span>
                  </span>
                )}
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {activeSeatCandidates.slice(0, 6).map((cand, idx) => {
                  const party = state.parties.find((p) => p.id === cand.partyId);
                  return (
                    <div
                      key={cand.id}
                      className="bg-slate-950/75 border border-slate-800 px-3 py-1.5 rounded flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-slate-500">{idx + 1}.</span>
                        {party && <PartySymbol symbol={party.symbol} color={party.primaryColor} logoDataUrl={party.logoDataUrl} size={13} />}
                        <span className="text-slate-100 font-medium truncate">{cand.name}</span>
                        <span className="text-[11px] text-slate-400 font-mono">({party?.shortName})</span>
                      </div>
                      <div className="font-mono tabular-nums text-right shrink-0">
                        <span className="text-slate-100 font-semibold">{cand.votes.toLocaleString()}</span>
                        <span className="text-amber-300 ml-2">{cand.votePct.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

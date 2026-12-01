import React, { useMemo, useState } from 'react';
import { Handshake, AlertTriangle, CheckCircle2, XCircle, Shuffle } from 'lucide-react';
import { evaluateAllianceProposal } from '../../simulation/gameEngine';
import { AllianceProposal, GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface AlliancePanelProps {
  state: GameState;
  onFormOrUpdateAlliance: (
    targetPartyId: string,
    allianceName: string,
    proposedSeatsForTarget: number,
    proposedMinistriesForTarget: number,
    cmFormula: AllianceProposal['cmFormula'],
    commonPromises: string[]
  ) => void;
  onBreakAlliance: (allianceId: string, targetPartyId: string) => void;
  onAutoAssignSeats: (allianceId: string) => void;
  onAssignSingleSeat: (seatId: string, partyId: string) => void;
}

const COMMON_PROMISE_POOL = [
  'Marathwada & Vidarbha Irrigation Grid',
  'Mumbai MMR & Pune Metro Fast-Track',
  'Crop Insurance & MSP Procurement Guarantee',
  '2.5 Lakh Youth Jobs & Industrial Corridors',
  'District Super-Specialty Hospitals & Schools',
];

export const AlliancePanel: React.FC<AlliancePanelProps> = ({
  state,
  onFormOrUpdateAlliance,
  onBreakAlliance,
  onAutoAssignSeats,
  onAssignSingleSeat,
}) => {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId) || state.parties[0];
  const otherParties = state.parties.filter((p) => p.id !== playerParty.id && p.id !== 'ind');
  const dataset = state.elections[state.electionMode];
  const totalSeats = dataset.totalSeats;
  const isLocalBody =
    state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council';

  const [targetPartyId, setTargetPartyId] = useState(otherParties[0]?.id || 'shs');
  const [allianceName, setAllianceName] = useState('Maharashtra Maha-Aghadi');
  const [proposedSeats, setProposedSeats] = useState(Math.round(totalSeats * 0.35));
  const [proposedMinistries, setProposedMinistries] = useState(6);
  const [cmFormula, setCmFormula] = useState<AllianceProposal['cmFormula']>('largest_partner');
  const [commonPromises, setCommonPromises] = useState<string[]>([
    COMMON_PROMISE_POOL[0],
    COMMON_PROMISE_POOL[2],
  ]);
  const [negotiationFeedback, setNegotiationFeedback] = useState<{
    accepted: boolean;
    reason: string;
    counterSeats: number;
    counterMinistries: number;
  } | null>(null);

  const [seatDistrictFilter, setSeatDistrictFilter] = useState<string>(state.selectedDistrictId || 'pune');

  const activePlayerAlliance = state.alliances.find(
    (a) => a.isActive && a.memberPartyIds.includes(playerParty.id)
  );

  const seatsList = dataset.constituencies;
  const filteredSeats = useMemo(() => {
    if (isLocalBody) return seatsList.slice(0, 60);
    return seatsList.filter((s) => s.districtId === seatDistrictFilter);
  }, [seatsList, isLocalBody, seatDistrictFilter]);

  const handlePropose = () => {
    const res = evaluateAllianceProposal(state, {
      targetPartyId,
      proposedSeatsForTarget: proposedSeats,
      proposedMinistriesForTarget: proposedMinistries,
      cmFormula,
      commonPromises,
    });
    setNegotiationFeedback(res);
    if (res.accepted) {
      onFormOrUpdateAlliance(
        targetPartyId,
        allianceName,
        proposedSeats,
        proposedMinistries,
        cmFormula,
        commonPromises
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Alliance &amp; Coalition Pact Studio ({dataset.label})
          </h2>
          <p className="text-xs text-slate-400">
            Negotiate seat-sharing, lock enforced CM formulas, and monitor partner trust across {totalSeats} seats.
          </p>
        </div>
        {activePlayerAlliance && (
          <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 px-3 py-1.5 rounded-lg text-xs text-emerald-300">
            <Handshake className="w-4 h-4" />
            <span>
              {activePlayerAlliance.name} ({activePlayerAlliance.memberPartyIds.length} parties) ·{' '}
              {activePlayerAlliance.agreementBroken ? 'Pact Breached!' : 'Agreement Active'}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="text-sm font-semibold text-slate-100">Negotiate Pre-Election / Coalition Pact</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Coalition Name</label>
              <input
                type="text"
                value={allianceName}
                onChange={(e) => setAllianceName(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Partner Party</label>
              <select
                value={targetPartyId}
                onChange={(e) => {
                  setTargetPartyId(e.target.value);
                  setNegotiationFeedback(null);
                }}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              >
                {otherParties.map((p) => {
                  const avg = Math.round(
                    Object.values(p.divisionStrength).reduce((a, b) => a + b, 0) / 6
                  );
                  return (
                    <option key={p.id} value={p.id}>
                      {p.shortName} — Base Strength {avg}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Seats Offered ({Math.min(proposedSeats, totalSeats)} / {totalSeats})
              </label>
              <input
                type="range"
                min={Math.max(2, Math.round(totalSeats * 0.08))}
                max={Math.max(3, Math.round(totalSeats * 0.72))}
                value={Math.min(proposedSeats, Math.round(totalSeats * 0.72))}
                onChange={(e) => setProposedSeats(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Cabinet Ministries Promised ({proposedMinistries} / 18)
              </label>
              <input
                type="range"
                min={1}
                max={12}
                value={proposedMinistries}
                onChange={(e) => setProposedMinistries(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Chief Minister Candidate Formula (Enforced)</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'player_party', label: `${playerParty.shortName} CM` },
                  { id: 'target_party', label: `${targetPartyId.toUpperCase()} CM` },
                  { id: 'largest_partner', label: 'Largest Partner' },
                  { id: 'rotational', label: '2.5-Yr Rotational' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setCmFormula(f.id)}
                  className={`py-1.5 px-2 text-[11px] rounded border cursor-pointer ${
                    cmFormula === f.id
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-medium'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Common Minimum Manifesto Commitments</label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_PROMISE_POOL.map((pr) => {
                const active = commonPromises.includes(pr);
                return (
                  <button
                    key={pr}
                    onClick={() =>
                      setCommonPromises(
                        active ? commonPromises.filter((x) => x !== pr) : [...commonPromises, pr]
                      )
                    }
                    className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {pr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1 flex items-center gap-3">
            <button
              onClick={handlePropose}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Handshake className="w-4 h-4" />
              <span>Send Alliance Proposal</span>
            </button>

            {negotiationFeedback && !negotiationFeedback.accepted && (
              <button
                onClick={() => {
                  setProposedSeats(negotiationFeedback.counterSeats);
                  setProposedMinistries(negotiationFeedback.counterMinistries);
                }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 rounded-lg cursor-pointer"
              >
                Match Counter ({negotiationFeedback.counterSeats} seats)
              </button>
            )}
          </div>

          {negotiationFeedback && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                negotiationFeedback.accepted
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
              }`}
            >
              {negotiationFeedback.accepted ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{negotiationFeedback.reason}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-100">Active Coalition Trust &amp; Seat Matrix</span>
            {activePlayerAlliance && (
              <button
                onClick={() => onAutoAssignSeats(activePlayerAlliance.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs rounded-lg cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Auto-Distribute Seats</span>
              </button>
            )}
          </div>

          {!activePlayerAlliance ? (
            <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-lg text-xs text-slate-400">
              {playerParty.shortName} is contesting independently in {dataset.label}. Propose a coalition pact to pool booth votes and lock cabinet &amp; CM commitments.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePlayerAlliance.memberPartyIds.map((pid) => {
                  const p = state.parties.find((x) => x.id === pid);
                  if (!p) return null;
                  const countAssigned = seatsList.filter((s) => s.assignedPartyId === pid).length;
                  const trust = activePlayerAlliance.partyTrust?.[pid] ?? 80;
                  const sat = activePlayerAlliance.partnerSatisfaction?.[pid] ?? 80;
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <PartySymbol symbol={p.symbol} color={p.primaryColor} logoDataUrl={p.logoDataUrl} size={14} />
                          <span className="font-semibold text-slate-100">{p.shortName}</span>
                          {activePlayerAlliance.promisedCmPartyId === pid && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                              CM Pact
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                          {countAssigned} seats · Trust {trust}% · Sat {sat}%
                        </div>
                      </div>
                      {pid !== playerParty.id && (
                        <button
                          onClick={() => onBreakAlliance(activePlayerAlliance.id, pid)}
                          className="text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
                          title="Break alliance (-credibility)"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                <span>
                  Cohesion: <strong className="font-mono text-slate-200">{activePlayerAlliance.cohesion}%</strong>
                </span>
                <span>
                  CM Formula: <strong className="text-amber-300">{activePlayerAlliance.cmCandidateName}</strong>
                </span>
                <span>
                  Promised CM Party:{' '}
                  <strong className="font-mono text-slate-200">
                    {activePlayerAlliance.promisedCmPartyId ? activePlayerAlliance.promisedCmPartyId.toUpperCase() : 'Open / Consensus'}
                  </strong>
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">Per-Constituency Contestant Party</span>
                  {!isLocalBody && (
                    <select
                      value={seatDistrictFilter}
                      onChange={(e) => setSeatDistrictFilter(e.target.value)}
                      className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                    >
                      {Array.from(new Set(seatsList.map((s) => s.districtId))).map((did) => (
                        <option key={did} value={did}>
                          {did.replace(/_/g, ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                  {filteredSeats.map((seat) => (
                    <div
                      key={seat.id}
                      className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 rounded text-xs"
                    >
                      <span className="text-slate-200 truncate">
                        #{seat.number} {seat.name}
                      </span>
                      <select
                        value={seat.assignedPartyId || ''}
                        onChange={(e) => onAssignSingleSeat(seat.id, e.target.value)}
                        className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-slate-100"
                      >
                        <option value="">Open Contest</option>
                        {activePlayerAlliance.memberPartyIds.map((pid) => {
                          const p = state.parties.find((x) => x.id === pid);
                          return (
                            <option key={pid} value={pid}>
                              {p?.shortName}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

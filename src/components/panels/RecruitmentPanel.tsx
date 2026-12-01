import React, { useMemo, useState } from 'react';
import { Scale, UserPlus, Gavel, RefreshCw } from 'lucide-react';
import { ElectionMode, GameState, RecruitmentOffer } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface RecruitmentPanelProps {
  state: GameState;
  onApproachPolitician: (
    politicianId: string,
    electionType: ElectionMode,
    constituencyId: string,
    offer: RecruitmentOffer
  ) => { error?: string; summary: string };
  onAdjudicateAntiDefection: (
    caseId: string,
    ruling: 'disqualified_by_election' | 'exempt_merger' | 'resigned_by_election'
  ) => void;
  onConductByElection: (electionType: ElectionMode, constituencyId: string) => void;
}

const OFFER_OPTIONS: { id: RecruitmentOffer['offerType']; label: string; desc: string }[] = [
  { id: 'cabinet_ministry', label: 'Cabinet Ministry Offer', desc: 'Promise a Mantralaya portfolio in coalition.' },
  { id: 'deputy_cm', label: 'Deputy Chief Minister Post', desc: 'High-ranking executive coalition berth.' },
  { id: 'party_leadership', label: 'Party Leadership Role', desc: 'State / Working President organizational stature.' },
  { id: 'future_ticket', label: 'Future Election Ticket', desc: 'Guaranteed party ticket in next Maharashtra cycle.' },
  { id: 'policy_commitment', label: 'Policy & Irrigation Commitment', desc: 'Regional manifesto assurance for home district.' },
  { id: 'development_grant', label: 'Constituency Dev Grant (₹5 Cr Neg. Fund)', desc: 'Approved development commitment.' },
  { id: 'outside_support', label: 'Outside Floor Support Pact', desc: 'Issue-based support without leaving parent party (safe from 10th Schedule).' },
];

export const RecruitmentPanel: React.FC<RecruitmentPanelProps> = ({
  state,
  onApproachPolitician,
  onAdjudicateAntiDefection,
  onConductByElection,
}) => {
  const nonPlayerPols = useMemo(
    () => state.politicians.filter((p) => p.partyId !== state.playerPartyId),
    [state.politicians, state.playerPartyId]
  );

  const [selectedPolId, setSelectedPolId] = useState(nonPlayerPols[0]?.id || '');
  const [targetMode, setTargetMode] = useState<ElectionMode>('assembly');
  const dataset = state.elections[targetMode];
  const [selectedSeatId, setSelectedSeatId] = useState(dataset.constituencies[0]?.id || '');
  const [offerType, setOfferType] = useState<RecruitmentOffer['offerType']>('cabinet_ministry');
  const [offerDetails, setOfferDetails] = useState('Offered structured portfolio & regional development package.');
  const [outcomeNote, setOutcomeNote] = useState<string | null>(null);

  const selectedPol = state.politicians.find((p) => p.id === selectedPolId) || nonPlayerPols[0];
  const selectedParty = state.parties.find((p) => p.id === selectedPol?.partyId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-400" />
            <span>Political Recruitment &amp; 10th Schedule Anti-Defection Tribunal</span>
          </h2>
          <p className="text-xs text-slate-400">
            Hold legitimate coalition/leadership negotiations. Party switches on declared seats trigger Hon. Speaker review without corrupting historical vote tallies.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-amber-950/50 border border-amber-700/50 text-xs font-mono text-amber-300 tabular-nums">
          Negotiation Fund: ₹{state.politicalNegotiationFundCr.toFixed(2)} Cr
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Political Offer Builder */}
        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-3">
          <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>Approach Politician / Winning Representative</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Target Leader</label>
              <select
                value={selectedPol?.id || ''}
                onChange={(e) => {
                  const pid = e.target.value;
                  setSelectedPolId(pid);
                  const pol = state.politicians.find((x) => x.id === pid);
                  if (pol) {
                    const matchedSeat = dataset.constituencies.find((c) => c.id === pol.constituencyId);
                    if (matchedSeat) setSelectedSeatId(matchedSeat.id);
                  }
                }}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {nonPlayerPols.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.partyId.toUpperCase()}) · Loy {p.loyalty}% · Amb {p.ambition}%
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Election Seat Context</label>
              <div className="flex gap-1.5">
                <select
                  value={targetMode}
                  onChange={(e) => {
                    const m = e.target.value as ElectionMode;
                    setTargetMode(m);
                    setSelectedSeatId(state.elections[m].constituencies[0]?.id || '');
                  }}
                  className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-amber-300"
                >
                  <option value="assembly">Assembly</option>
                  <option value="lok_sabha">Lok Sabha</option>
                  <option value="bmc">BMC</option>
                  <option value="municipal_corp">Corps</option>
                  <option value="municipal_council">Councils</option>
                </select>
                <select
                  value={selectedSeatId}
                  onChange={(e) => setSelectedSeatId(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                >
                  {dataset.constituencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.number} {c.name} {c.winnerPartyId ? `(${c.winnerPartyId.toUpperCase()})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {selectedPol && (
            <div className="bg-slate-950/80 border border-slate-800 rounded p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {selectedParty && (
                  <PartySymbol symbol={selectedParty.symbol} color={selectedParty.primaryColor} logoDataUrl={selectedParty.logoDataUrl} size={14} />
                )}
                <span className="font-semibold text-slate-100">{selectedPol.name}</span>
                <span className="text-slate-400">({selectedPol.ideology})</span>
              </div>
              <div className="font-mono text-[11px] text-slate-300 tabular-nums">
                Loyalty {selectedPol.loyalty} · Ambition {selectedPol.ambition} · Trust {selectedPol.trustInPlayer}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Political Offer Category (No Voter Bribery)</label>
            <select
              value={offerType}
              onChange={(e) => setOfferType(e.target.value as RecruitmentOffer['offerType'])}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            >
              {OFFER_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label} — {o.desc}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={offerDetails}
            onChange={(e) => setOfferDetails(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
          />

          <button
            onClick={() => {
              if (!selectedPol) return;
              const res = onApproachPolitician(selectedPol.id, targetMode, selectedSeatId, {
                offerType,
                details: offerDetails,
              });
              setOutcomeNote(res.error || res.summary);
            }}
            className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Submit Political Proposal
          </button>

          {outcomeNote && (
            <div className="p-2.5 bg-slate-950 border border-amber-500/40 rounded text-xs text-amber-200">
              {outcomeNote}
            </div>
          )}

          <div className="space-y-1 max-h-24 overflow-y-auto pt-1">
            {state.recruitmentHistory.slice(0, 6).map((r) => (
              <div key={r.id} className="text-[11px] bg-slate-950/70 border border-slate-800 rounded px-2.5 py-1">
                <span className="font-mono text-amber-400">[{r.outcome.replace(/_/g, ' ').toUpperCase()}]</span>{' '}
                <span className="text-slate-200">{r.politicianName}: {r.aiReason}</span>
                {r.counterDemand && <div className="text-sky-300">Counter: {r.counterDemand}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* Right: 10th Schedule Speaker Tribunal */}
        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-3">
          <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Gavel className="w-3.5 h-3.5 text-amber-400" />
            <span>Hon. Speaker&apos;s Tenth Schedule Tribunal ({state.antiDefectionCases.length} cases)</span>
          </div>

          {state.antiDefectionCases.length === 0 ? (
            <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-lg text-xs text-slate-400">
              No active anti-defection petitions. When an elected MLA/MP/Corporator voluntarily switches parties without a 2/3rd merger, a petition appears here for constitutional ruling.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {state.antiDefectionCases.map((c) => (
                <div key={c.id} className="bg-slate-950/90 border border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">
                      {c.politicianName} · {c.constituencyName} ({c.electionType.toUpperCase()})
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      {c.speakerStatus.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {c.fromPartyId.toUpperCase()} → {c.toPartyId.toUpperCase()} · {c.notes}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.speakerStatus === 'pending_speaker' ? (
                      <>
                        <button
                          onClick={() => onAdjudicateAntiDefection(c.id, 'disqualified_by_election')}
                          className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-200 rounded text-[11px] cursor-pointer"
                        >
                          Disqualify (Trigger By-Election)
                        </button>
                        <button
                          onClick={() => onAdjudicateAntiDefection(c.id, 'exempt_merger')}
                          className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-200 rounded text-[11px] cursor-pointer"
                        >
                          Verify 2/3rd Merger (Exempt)
                        </button>
                        <button
                          onClick={() => onAdjudicateAntiDefection(c.id, 'resigned_by_election')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] cursor-pointer"
                        >
                          Accept Resignation
                        </button>
                      </>
                    ) : (
                      (c.speakerStatus === 'disqualified_by_election' || c.speakerStatus === 'resigned_by_election') && (
                        <button
                          onClick={() => onConductByElection(c.electionType, c.constituencyId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded text-[11px] cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Conduct Fresh By-Election</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

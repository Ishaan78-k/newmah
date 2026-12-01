import React, { useMemo, useState } from 'react';
import { ScrollText, Landmark, CheckCircle2, XCircle, MapPin } from 'lucide-react';
import { BillCategory, GameState, LegislativeBill } from '../../types/game';

interface LegislativePanelProps {
  state: GameState;
  onIntroduceBill: (
    title: string,
    category: BillCategory,
    summary: string,
    threshold: LegislativeBill['requiredThresholdType'],
    whipIssued: boolean
  ) => LegislativeBill;
  onAdvanceDelimitation: (proposalId: string, action: 'advance' | 'reject') => void;
}

const BILL_CATEGORIES: BillCategory[] = [
  'State Budget',
  'Education',
  'Healthcare',
  'Agriculture',
  'Infrastructure',
  'Housing',
  'Employment',
  'Reservation & Caste Census',
  'Delimitation Proposal',
  'Social Welfare',
  'Industry & Investment',
  'Constitutional Resolution',
];

export const LegislativePanel: React.FC<LegislativePanelProps> = ({
  state,
  onIntroduceBill,
  onAdvanceDelimitation,
}) => {
  const [subTab, setSubTab] = useState<'bills' | 'delimitation'>('bills');
  const [title, setTitle] = useState('Maharashtra Drought-Free Irrigation & MSP Guarantee Bill');
  const [category, setCategory] = useState<BillCategory>('Agriculture');
  const [summary, setSummary] = useState('Expands canal grids across Marathwada and Vidarbha with guaranteed crop procurement.');
  const [threshold, setThreshold] = useState<LegislativeBill['requiredThresholdType']>('simple_present');
  const [whipIssued, setWhipIssued] = useState(true);
  const [selectedBillId, setSelectedBillId] = useState<string | null>(state.legislativeBills[0]?.id || null);
  const [voteFilter, setVoteFilter] = useState<'ALL' | 'YES' | 'NO' | 'ABSTAIN' | 'ABSENT'>('ALL');
  const [partyFilter, setPartyFilter] = useState<string>('ALL');

  const activeBill =
    state.legislativeBills.find((b) => b.id === selectedBillId) || state.legislativeBills[0] || null;

  const filteredMlaVotes = useMemo(() => {
    if (!activeBill) return [];
    return activeBill.mlaVotes.filter((v) => {
      if (voteFilter !== 'ALL' && v.vote !== voteFilter) return false;
      if (partyFilter !== 'ALL' && v.partyId !== partyFilter) return false;
      return true;
    });
  }, [activeBill, voteFilter, partyFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <ScrollText className="w-4 h-4 text-amber-400" />
            <span>Maharashtra Legislative Assembly (288 MLAs) &amp; Delimitation</span>
          </h2>
          <p className="text-xs text-slate-400">
            Every bill records individual YES / NO / ABSTAIN / ABSENT roll-call votes across all 288 constituencies with whip discipline.
          </p>
        </div>

        <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setSubTab('bills')}
            className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
              subTab === 'bills' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            288-MLA Legislation
          </button>
          <button
            onClick={() => setSubTab('delimitation')}
            className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
              subTab === 'delimitation' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            Delimitation Commission ({state.delimitationProposals.length})
          </button>
        </div>
      </div>

      {subTab === 'bills' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Introduce Bill */}
          <div className="lg:col-span-5 bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-amber-400" />
              <span>Introduce Bill in Vidhan Bhavan</span>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Bill title..."
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BillCategory)}
                className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {BILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={threshold}
                onChange={(e) => setThreshold(e.target.value as LegislativeBill['requiredThresholdType'])}
                className="px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="simple_present">Simple Majority (Present)</option>
                <option value="absolute_145">Absolute Majority (145+)</option>
                <option value="special_two_thirds">Special 2/3rd (192+)</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            />

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={whipIssued}
                onChange={(e) => setWhipIssued(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Issue Three-Line Party Whip (Reduces Cross-Voting)</span>
            </label>

            <button
              onClick={() => {
                if (!title.trim()) return;
                const bill = onIntroduceBill(title, category, summary, threshold, whipIssued);
                setSelectedBillId(bill.id);
              }}
              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Hold 288-MLA Division Vote
            </button>

            {state.legislativeBills.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1 max-h-28 overflow-y-auto">
                {state.legislativeBills.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBillId(b.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      activeBill?.id === b.id
                        ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{b.title}</span>
                    <span className={`font-mono text-[10px] shrink-0 ${b.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {b.votesYes}-{b.votesNo} {b.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 288 Individual MLA Votes Roll-Call */}
          <div className="lg:col-span-7 bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-3">
            {!activeBill ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Introduce a bill on the left to inspect all 288 individual constituency MLA roll-call votes.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <div className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      {activeBill.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400" />
                      )}
                      <span>{activeBill.title}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 tabular-nums mt-0.5">
                      YES {activeBill.votesYes} · NO {activeBill.votesNo} · ABSTAIN {activeBill.abstentions} · ABSENT{' '}
                      {activeBill.absences} (Total {activeBill.mlaVotes.length})
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <select
                      value={voteFilter}
                      onChange={(e) => setVoteFilter(e.target.value as typeof voteFilter)}
                      className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-[11px] text-slate-100"
                    >
                      <option value="ALL">All Votes (288)</option>
                      <option value="YES">YES ({activeBill.votesYes})</option>
                      <option value="NO">NO ({activeBill.votesNo})</option>
                      <option value="ABSTAIN">ABSTAIN ({activeBill.abstentions})</option>
                      <option value="ABSENT">ABSENT ({activeBill.absences})</option>
                    </select>
                    <select
                      value={partyFilter}
                      onChange={(e) => setPartyFilter(e.target.value)}
                      className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-[11px] text-slate-100"
                    >
                      <option value="ALL">All Parties</option>
                      {state.parties.map((p) => (
                        <option key={p.id} value={p.id}>{p.shortName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1 text-[11px]">
                  {filteredMlaVotes.map((v) => (
                    <div
                      key={v.constituencyId}
                      className="bg-slate-950/80 border border-slate-800 rounded px-2.5 py-1 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-100 font-medium truncate">{v.mlaName}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {v.constituencyName} ({v.partyId.toUpperCase()})
                          {v.rebelledWhip ? ' · Whip Rebel' : ''}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                          v.vote === 'YES'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : v.vote === 'NO'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {v.vote}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {state.delimitationProposals.map((prop) => (
            <div key={prop.id} className="bg-slate-900/75 border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{prop.title}</span>
                </span>
              </div>
              <div className="text-[11px] font-mono text-amber-300">
                Stage: {prop.stage.replace(/_/g, ' ').toUpperCase()} · {prop.affectedCount} Seats ({prop.districtId.toUpperCase()})
              </div>
              <p className="text-[11px] text-slate-400">{prop.populationShiftNote}</p>
              <div className="text-[11px] text-slate-300 bg-slate-950 p-2 rounded border border-slate-800">
                {prop.commissionRemarks}
              </div>
              {prop.stage !== 'approved_gazetted' && prop.stage !== 'rejected' && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onAdvanceDelimitation(prop.id, 'advance')}
                    className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded text-[11px] cursor-pointer"
                  >
                    Advance Stage
                  </button>
                  <button
                    onClick={() => onAdvanceDelimitation(prop.id, 'reject')}
                    className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded text-[11px] cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

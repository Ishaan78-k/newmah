import React, { useMemo, useState } from 'react';
import { Trophy, Search, RefreshCw } from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { ElectionMode, ElectionResultRecord, GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface WinnersDatabasePanelProps {
  state: GameState;
  onConductByElection: (electionType: ElectionMode, constituencyId: string) => void;
}

export const WinnersDatabasePanel: React.FC<WinnersDatabasePanelProps> = ({
  state,
  onConductByElection,
}) => {
  const [modeFilter, setModeFilter] = useState<'all' | ElectionMode>('all');
  const [partyFilter, setPartyFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ElectionResultRecord['status']>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return state.winnersDatabase.filter((w) => {
      if (modeFilter !== 'all' && w.electionType !== modeFilter) return false;
      if (partyFilter !== 'all' && w.partyId !== partyFilter) return false;
      if (districtFilter !== 'all' && w.districtId !== districtFilter) return false;
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          w.winningCandidateName.toLowerCase().includes(q) ||
          w.constituencyName.toLowerCase().includes(q) ||
          w.partyShortName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.winnersDatabase, modeFilter, partyFilter, districtFilter, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Permanent Election Winners Database</span>
          </h2>
          <p className="text-xs text-slate-400">
            Official declared results across Assembly, Lok Sabha, BMC, Corporations &amp; Councils ({state.winnersDatabase.length} records). Historical vote tallies are never overwritten by post-election defections.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search winner or seat..."
            className="w-full pl-8 pr-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
          />
        </div>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as 'all' | ElectionMode)}
          className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All 5 Elections</option>
          <option value="assembly">Assembly (MLAs)</option>
          <option value="lok_sabha">Lok Sabha (MPs)</option>
          <option value="bmc">BMC Corporators</option>
          <option value="municipal_corp">Other Corporations</option>
          <option value="municipal_council">Municipal Councils</option>
        </select>
        <select
          value={partyFilter}
          onChange={(e) => setPartyFilter(e.target.value)}
          className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Parties</option>
          {state.parties.map((p) => (
            <option key={p.id} value={p.id}>{p.shortName}</option>
          ))}
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All 36 Districts</option>
          {MAHARASHTRA_DISTRICTS.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ElectionResultRecord['status'])}
          className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Seat Statuses</option>
          <option value="declared">Declared / Active</option>
          <option value="disqualified">Disqualified (10th Sch.)</option>
          <option value="vacated_by_resignation">Vacated (By-Election)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6 bg-slate-900/75 border border-slate-800 rounded-lg text-center text-xs text-slate-400">
          No declared winners match your filter yet. Run Counting Day in any of the 5 election modes to populate permanent election results.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-72 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-900 sticky top-0 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-2 font-medium">Election</th>
                <th className="p-2 font-medium">Constituency / Ward</th>
                <th className="p-2 font-medium">Winner</th>
                <th className="p-2 font-medium">Party</th>
                <th className="p-2 font-medium text-right">Votes (%)</th>
                <th className="p-2 font-medium text-right">Margin</th>
                <th className="p-2 font-medium">Status</th>
                <th className="p-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 bg-slate-950/60">
              {filtered.slice(0, 120).map((w) => {
                const party = state.parties.find((p) => p.id === w.partyId);
                const needsByElection = w.status === 'disqualified' || w.status === 'vacated_by_resignation';
                return (
                  <tr key={w.id} className="hover:bg-slate-900/50">
                    <td className="p-2 font-mono text-[11px] text-amber-300 uppercase">{w.electionType}</td>
                    <td className="p-2 text-slate-200">{w.constituencyName}</td>
                    <td className="p-2 font-medium text-slate-100">{w.winningCandidateName}</td>
                    <td className="p-2">
                      <span className="inline-flex items-center gap-1.5">
                        {party && <PartySymbol symbol={party.symbol} color={party.primaryColor} logoDataUrl={party.logoDataUrl} size={12} />}
                        <span>{w.partyShortName}</span>
                      </span>
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums text-slate-200">
                      {w.votes.toLocaleString()} ({w.votePct}%)
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums text-emerald-400">
                      +{w.margin.toLocaleString()}
                    </td>
                    <td className="p-2">
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          w.status === 'declared'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {w.status.replace(/_/g, ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="p-2 text-right">
                      {needsByElection && (
                        <button
                          onClick={() => onConductByElection(w.electionType, w.constituencyId)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-semibold rounded cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>By-Election</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

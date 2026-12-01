import React, { useMemo, useState } from 'react';
import { MapPin, RefreshCw, Sliders, Edit3, Check } from 'lucide-react';
import { DIVISION_NAMES, MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { MUNICIPAL_CORPORATIONS, MUNICIPAL_COUNCILS } from '../../data/constituencies';
import { ElectionMode, GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';
import { computeDatasetTally } from '../../simulation/electionEngine';

interface WarRoomPanelProps {
  state: GameState;
  onSelectDistrict: (districtId: string) => void;
  onSwitchElectionMode: (mode: ElectionMode) => void;
  onSwitchMunicipalBody: (mode: 'bmc' | 'municipal_corp' | 'municipal_council', corpId: string, customWardCount?: number) => void;
  onUpdateConstituency: (
    electionType: ElectionMode,
    seatId: string,
    updates: { keyIssue?: string; turnoutPct?: number }
  ) => void;
}

const ELECTION_MODES: { id: ElectionMode; label: string }[] = [
  { id: 'assembly', label: 'Assembly (288)' },
  { id: 'lok_sabha', label: 'Lok Sabha (48)' },
  { id: 'bmc', label: 'BMC (227)' },
  { id: 'municipal_corp', label: 'Other Corps' },
  { id: 'municipal_council', label: 'Councils' },
];

export const WarRoomPanel: React.FC<WarRoomPanelProps> = ({
  state,
  onSelectDistrict,
  onSwitchElectionMode,
  onSwitchMunicipalBody,
  onUpdateConstituency,
}) => {
  const dataset = state.elections[state.electionMode];
  const seats = dataset.constituencies;
  const majority = dataset.majorityMark;

  const [editingSeatId, setEditingSeatId] = useState<string | null>(null);
  const [editIssue, setEditIssue] = useState('');
  const [editTurnout, setEditTurnout] = useState('62');
  const [customWardCount, setCustomWardCount] = useState(String(seats.length));

  const tally = useMemo(() => computeDatasetTally(dataset, state.parties, true), [dataset, state.parties]);

  const selectedDistrict =
    MAHARASHTRA_DISTRICTS.find((d) => d.id === state.selectedDistrictId) || MAHARASHTRA_DISTRICTS[0];

  const isLocalBody =
    state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council';

  const districtSeats = useMemo(() => {
    if (isLocalBody) return seats.slice(0, 60);
    return seats.filter((s) => s.districtId === selectedDistrict.id);
  }, [seats, isLocalBody, selectedDistrict.id]);

  const municipalList = state.electionMode === 'municipal_council' ? MUNICIPAL_COUNCILS : MUNICIPAL_CORPORATIONS;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Maharashtra Election Command Centre (5 Systems)</h2>
          <p className="text-xs text-slate-400">
            Active Database: <span className="text-amber-300 font-medium">{dataset.label}</span> · Majority Mark:{' '}
            <span className="font-mono text-amber-400 tabular-nums">{majority}</span> / {dataset.totalSeats}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {ELECTION_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                onSwitchElectionMode(m.id);
                setCustomWardCount(String(state.elections[m.id].totalSeats));
              }}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                state.electionMode === m.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {isLocalBody && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-slate-400 mb-1">
              {state.electionMode === 'municipal_council' ? 'Municipal Council' : 'Municipal Corporation'}
            </label>
            <select
              value={municipalList.find((c) => dataset.electionId.includes(c.id))?.id || municipalList[0].id}
              onChange={(e) => {
                const corp = municipalList.find((c) => c.id === e.target.value);
                if (corp && (state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council')) {
                  setCustomWardCount(String(corp.totalWards));
                  onSwitchMunicipalBody(state.electionMode, corp.id);
                }
              }}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
            >
              {municipalList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.totalWards} Wards)
                </option>
              ))}
            </select>
          </div>
          <div className="w-36">
            <label className="block text-xs text-slate-400 mb-1">Ward Count</label>
            <input
              type="number"
              min={15}
              max={250}
              value={customWardCount}
              onChange={(e) => setCustomWardCount(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100 font-mono tabular-nums"
            />
          </div>
          <button
            onClick={() => {
              if (state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council') {
                const corpId = municipalList.find((c) => dataset.electionId.includes(c.id))?.id || municipalList[0].id;
                onSwitchMunicipalBody(state.electionMode, corpId, Math.min(250, Math.max(15, Number(customWardCount) || 40)));
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Apply Wards</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-slate-900/75 border border-slate-800 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-200">36 Maharashtra Districts</span>
            <span className="text-xs text-slate-400 font-mono">288 MLA · 48 LS</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-60 overflow-y-auto pr-1">
            {MAHARASHTRA_DISTRICTS.map((dist) => {
              const active = dist.id === selectedDistrict.id;
              return (
                <button
                  key={dist.id}
                  onClick={() => onSelectDistrict(dist.id)}
                  className={`text-left px-2.5 py-1.5 rounded border text-xs transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-medium'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="truncate">{dist.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                    {dist.assemblySeats} MLA · {dist.lokSabhaSeats} LS
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <MapPin className="w-4 h-4 text-amber-400" />
                <span>{selectedDistrict.name} District</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {DIVISION_NAMES[selectedDistrict.division]} · HQ: {selectedDistrict.headquarters} ·{' '}
                {selectedDistrict.assemblySeats} Assembly / {selectedDistrict.lokSabhaSeats} LS
              </div>
            </div>
            <div className="text-xs text-slate-300 font-mono tabular-nums">
              Urban Share: {Math.round(selectedDistrict.urbanShare * 100)}%
            </div>
          </div>

          <div className="text-xs text-slate-300">
            <span className="text-slate-400">Voter Priorities: </span>
            {selectedDistrict.keyIssues.join(' · ')}
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {districtSeats.map((seat) => {
              const seatCands = dataset.candidates
                .filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn')
                .sort((a, b) => b.votes - a.votes);
              const leaderPartyId =
                seat.winnerPartyId ||
                (seat.countedVotes > 0
                  ? seatCands[0]?.partyId
                  : Object.entries(seat.partySupport).sort((a, b) => b[1] - a[1])[0]?.[0]);
              const leaderParty = state.parties.find((p) => p.id === leaderPartyId);
              const assignedParty = seat.assignedPartyId ? state.parties.find((p) => p.id === seat.assignedPartyId) : null;
              const isEditing = editingSeatId === seat.id;

              return (
                <div key={seat.id} className="bg-slate-950/80 border border-slate-800 rounded-md px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-slate-500 tabular-nums">#{seat.number}</span>
                      <span className="font-medium text-slate-100 truncate">{seat.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">[{seat.reservationCategory}]</span>
                      {assignedParty && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                          Ally: {assignedParty.shortName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {leaderParty && (
                        <span className="inline-flex items-center gap-1 font-mono text-slate-200">
                          <PartySymbol symbol={leaderParty.symbol} color={leaderParty.primaryColor} logoDataUrl={leaderParty.logoDataUrl} size={13} />
                          <span>{leaderParty.shortName}</span>
                        </span>
                      )}
                      <button
                        onClick={() => {
                          if (isEditing) setEditingSeatId(null);
                          else {
                            setEditingSeatId(seat.id);
                            setEditIssue(seat.keyIssue);
                            setEditTurnout(String(seat.turnoutPct));
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer"
                        title="Edit constituency"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                    <span>Issue: {seat.keyIssue} · {seatCands.length} candidates</span>
                    <span className="font-mono tabular-nums">
                      Turnout {seat.turnoutPct}% · Voters {(seat.electorateSize / 1000).toFixed(0)}k
                    </span>
                  </div>

                  {isEditing && (
                    <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editIssue}
                        onChange={(e) => setEditIssue(e.target.value)}
                        className="flex-1 min-w-[140px] px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-slate-100"
                      />
                      <input
                        type="number"
                        min={30}
                        max={92}
                        step={0.5}
                        value={editTurnout}
                        onChange={(e) => setEditTurnout(e.target.value)}
                        className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-slate-100 font-mono"
                      />
                      <button
                        onClick={() => {
                          onUpdateConstituency(state.electionMode, seat.id, {
                            keyIssue: editIssue,
                            turnoutPct: Math.min(92, Math.max(30, Number(editTurnout) || 60)),
                          });
                          setEditingSeatId(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500 text-slate-950 font-semibold rounded cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2">
          <Sliders className="w-3.5 h-3.5 text-amber-400" />
          <span>Current Seat Standing ({dataset.label})</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {state.parties.slice(0, 9).map((p) => (
            <div key={p.id} className="bg-slate-950/80 border border-slate-800 rounded px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200 truncate">
                <PartySymbol symbol={p.symbol} color={p.primaryColor} logoDataUrl={p.logoDataUrl} size={13} />
                <span className="truncate">{p.shortName}</span>
              </div>
              <div className="text-sm font-mono font-bold text-slate-100 tabular-nums mt-0.5">{tally[p.id] || 0}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

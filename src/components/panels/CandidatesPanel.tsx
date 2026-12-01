import React, { useMemo, useState } from 'react';
import { Plus, Search, UserX, Edit3, Check, Upload, UserCheck } from 'lucide-react';
import { CandidateRecord, ElectionMode, GameState, ReservationCategory } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface CandidatesPanelProps {
  state: GameState;
  onSwitchElectionMode: (mode: ElectionMode) => void;
  onAddCandidate: (
    electionType: ElectionMode,
    input: {
      name: string;
      partyId: string;
      constituencyId: string;
      gender: 'Male' | 'Female' | 'Other';
      reservationCategory: ReservationCategory;
      experienceYears: number;
      popularity: number;
      loyalty: number;
      photoDataUrl?: string | null;
    }
  ) => string | null;
  onEditCandidate: (
    electionType: ElectionMode,
    candidateId: string,
    updates: Partial<Pick<CandidateRecord, 'name' | 'partyId' | 'gender' | 'reservationCategory' | 'experienceYears' | 'popularity' | 'loyalty' | 'photoDataUrl'>>
  ) => void;
  onWithdrawCandidate: (electionType: ElectionMode, candidateId: string) => void;
  onAssignPoliticianToSeat: (electionType: ElectionMode, constituencyId: string, partyId: string, politicianId: string) => void;
}

export const CandidatesPanel: React.FC<CandidatesPanelProps> = ({
  state,
  onSwitchElectionMode,
  onAddCandidate,
  onEditCandidate,
  onWithdrawCandidate,
  onAssignPoliticianToSeat,
}) => {
  const dataset = state.elections[state.electionMode];
  const [search, setSearch] = useState('');
  const [partyFilter, setPartyFilter] = useState<string>('all');
  const [seatFilter, setSeatFilter] = useState<string>(dataset.constituencies[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<'all' | CandidateRecord['status']>('all');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPartyId, setNewPartyId] = useState(state.playerPartyId);
  const [newSeatId, setNewSeatId] = useState(dataset.constituencies[0]?.id || '');
  const [newGender, setNewGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [newCat, setNewCat] = useState<ReservationCategory>('GEN');
  const [newExp, setNewExp] = useState(8);
  const [newPop, setNewPop] = useState(65);
  const [newLoy, setNewLoy] = useState(78);
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingCand, setEditingCand] = useState<CandidateRecord | null>(null);
  const [assignPolId, setAssignPolId] = useState(state.politicians[0]?.id || '');

  const filtered = useMemo(() => {
    return dataset.candidates
      .filter((c) => {
        if (partyFilter !== 'all' && c.partyId !== partyFilter) return false;
        if (seatFilter !== 'all' && c.constituencyId !== seatFilter) return false;
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.constituencyName.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 80);
  }, [dataset.candidates, partyFilter, seatFilter, statusFilter, search]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, forEdit: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (forEdit && editingCand) setEditingCand({ ...editingCand, photoDataUrl: reader.result });
        else setNewPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Candidate Database ({dataset.label})
          </h2>
          <p className="text-xs text-slate-400">
            Strictly isolated roster for <span className="text-amber-300 font-medium">{dataset.electionId}</span> ·{' '}
            {dataset.candidates.length} entries · Spending Cap ₹{dataset.spendingCapPerCandidateCr} Cr/candidate
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={state.electionMode}
            onChange={(e) => {
              const m = e.target.value as ElectionMode;
              onSwitchElectionMode(m);
              const firstSeat = state.elections[m].constituencies[0]?.id || '';
              setSeatFilter(firstSeat);
              setNewSeatId(firstSeat);
            }}
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-amber-300 font-medium"
          >
            <option value="assembly">Assembly (288 MLAs)</option>
            <option value="lok_sabha">Lok Sabha (48 MPs)</option>
            <option value="bmc">BMC (227 Wards)</option>
            <option value="municipal_corp">Municipal Corporations</option>
            <option value="municipal_council">Municipal Councils</option>
          </select>

          <button
            onClick={() => {
              setShowAddForm((v) => !v);
              setFormError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Candidate</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate or seat..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
          />
        </div>
        <select
          value={seatFilter}
          onChange={(e) => setSeatFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Seats / Wards ({dataset.totalSeats})</option>
          {dataset.constituencies.map((c) => (
            <option key={c.id} value={c.id}>
              #{c.number} {c.name}
            </option>
          ))}
        </select>
        <select
          value={partyFilter}
          onChange={(e) => setPartyFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Parties</option>
          {state.parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.shortName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CandidateRecord['status'])}
          className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Statuses</option>
          <option value="nominated">Nominated</option>
          <option value="elected">Elected</option>
          <option value="defeated">Defeated</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </div>

      {/* Quick Assign Politician from Roster to Seat */}
      {seatFilter !== 'all' && (
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5 flex flex-wrap items-center gap-2 text-xs">
          <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-slate-300">Assign Politician Ticket in Selected Seat:</span>
          <select
            value={assignPolId}
            onChange={(e) => setAssignPolId(e.target.value)}
            className="flex-1 min-w-[180px] px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
          >
            {state.politicians.map((pol) => (
              <option key={pol.id} value={pol.id}>
                {pol.name} ({pol.partyId.toUpperCase()})
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              const pol = state.politicians.find((p) => p.id === assignPolId);
              if (pol) onAssignPoliticianToSeat(state.electionMode, seatFilter, state.playerPartyId, pol.id);
            }}
            className="px-3 py-1 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 rounded font-medium cursor-pointer"
          >
            Assign as {state.playerPartyId.toUpperCase()} Candidate
          </button>
        </div>
      )}

      {/* Add Candidate Form */}
      {showAddForm && (
        <div className="bg-slate-900 border border-amber-500/60 rounded-lg p-3 space-y-3">
          <div className="text-xs font-semibold text-amber-300">
            Nominate New Candidate into {dataset.label} (Does NOT affect other elections)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              placeholder="Candidate full name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            />
            <select
              value={newPartyId}
              onChange={(e) => setNewPartyId(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            >
              {state.parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName}
                </option>
              ))}
            </select>
            <select
              value={newSeatId}
              onChange={(e) => setNewSeatId(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            >
              {dataset.constituencies.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.number} {c.name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>{newPhoto ? 'Photo Ready' : 'Upload Photo'}</span>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, false)} className="hidden" />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <select
              value={newGender}
              onChange={(e) => setNewGender(e.target.value as 'Male' | 'Female' | 'Other')}
              className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as ReservationCategory)}
              className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            >
              {(['GEN', 'SC', 'ST', 'OBC', 'WOMEN'] as ReservationCategory[]).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              type="number"
              value={newExp}
              onChange={(e) => setNewExp(Number(e.target.value) || 0)}
              placeholder="Exp yrs"
              className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
            />
            <input
              type="number"
              value={newPop}
              onChange={(e) => setNewPop(Number(e.target.value) || 50)}
              placeholder="Pop 1-100"
              className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
            />
            <button
              onClick={() => {
                const err = onAddCandidate(state.electionMode, {
                  name: newName,
                  partyId: newPartyId,
                  constituencyId: newSeatId,
                  gender: newGender,
                  reservationCategory: newCat,
                  experienceYears: newExp,
                  popularity: newPop,
                  loyalty: newLoy,
                  photoDataUrl: newPhoto,
                });
                if (err) setFormError(err);
                else {
                  setFormError(null);
                  setNewName('');
                  setNewPhoto(null);
                  setShowAddForm(false);
                }
              }}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded text-xs cursor-pointer"
            >
              Nominate Candidate
            </button>
          </div>
          {formError && <div className="text-xs text-rose-400">{formError}</div>}
        </div>
      )}

      {/* Edit Candidate Inline Modal */}
      {editingCand && (
        <div className="bg-slate-900 border border-sky-500/60 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-sky-300">Editing {editingCand.name} ({editingCand.constituencyName})</span>
            <button onClick={() => setEditingCand(null)} className="text-slate-400 hover:text-white cursor-pointer">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input
              type="text"
              value={editingCand.name}
              onChange={(e) => setEditingCand({ ...editingCand, name: e.target.value })}
              className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={editingCand.popularity}
              onChange={(e) => setEditingCand({ ...editingCand, popularity: Number(e.target.value) || 50 })}
              className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={editingCand.loyalty}
              onChange={(e) => setEditingCand({ ...editingCand, loyalty: Number(e.target.value) || 50 })}
              className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
            />
            <label className="inline-flex items-center justify-center gap-1 px-2 py-1 bg-slate-800 rounded text-xs text-slate-200 cursor-pointer">
              <Upload className="w-3 h-3 text-amber-400" />
              <span>Photo</span>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, true)} className="hidden" />
            </label>
            <button
              onClick={() => {
                onEditCandidate(state.electionMode, editingCand.id, {
                  name: editingCand.name,
                  popularity: editingCand.popularity,
                  loyalty: editingCand.loyalty,
                  photoDataUrl: editingCand.photoDataUrl,
                });
                setEditingCand(null);
              }}
              className="inline-flex items-center justify-center gap-1 px-3 py-1 bg-amber-500 text-slate-950 font-semibold rounded text-xs cursor-pointer"
            >
              <Check className="w-3 h-3" />
              <span>Save</span>
            </button>
          </div>
        </div>
      )}

      {/* Candidate List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
        {filtered.map((c) => {
          const party = state.parties.find((p) => p.id === c.partyId);
          return (
            <div key={c.id} className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {c.photoDataUrl ? (
                  <img src={c.photoDataUrl} alt={c.name} className="w-8 h-8 rounded object-cover shrink-0" />
                ) : (
                  <div
                    className="w-8 h-8 rounded flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                    style={{ backgroundColor: party?.primaryColor || '#475569' }}
                  >
                    {c.avatarInitials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-slate-100 truncate">{c.name}</div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                    {party && <PartySymbol symbol={party.symbol} color={party.primaryColor} logoDataUrl={party.logoDataUrl} size={11} />}
                    <span>{party?.shortName}</span>
                    <span>· {c.constituencyName}</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                    Budget ₹{c.allocatedBudgetCr.toFixed(2)}Cr · Pop {c.popularity} ·{' '}
                    <span className={c.status === 'elected' ? 'text-emerald-400' : c.status === 'withdrawn' ? 'text-rose-400' : 'text-amber-300'}>
                      {c.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {c.status !== 'withdrawn' && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setEditingCand(c)}
                    className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer"
                    title="Edit candidate"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onWithdrawCandidate(state.electionMode, c.id)}
                    className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Withdraw candidate"
                  >
                    <UserX className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Edit3, Check } from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { GameState, Politician } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface PoliticiansPanelProps {
  state: GameState;
  onAddPolitician: (pol: Politician) => void;
  onUpdatePolitician: (pol: Politician) => void;
  onDeletePolitician: (polId: string) => void;
}

export const PoliticiansPanel: React.FC<PoliticiansPanelProps> = ({
  state,
  onAddPolitician,
  onUpdatePolitician,
  onDeletePolitician,
}) => {
  const [search, setSearch] = useState('');
  const [partyFilter, setPartyFilter] = useState<string>('all');
  const [editingPol, setEditingPol] = useState<Politician | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);

  const filtered = useMemo(() => {
    return state.politicians.filter((p) => {
      if (partyFilter !== 'all' && p.partyId !== partyFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.position.toLowerCase().includes(q) ||
          p.homeDistrictId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.politicians, partyFilter, search]);

  const startNewPolitician = () => {
    const newPol: Politician = {
      id: `pol_custom_${Date.now()}`,
      name: 'New Maharashtra Leader',
      partyId: state.playerPartyId,
      position: 'Constituency Candidate',
      constituencyId: state.constituencies[0]?.id || 'ac_pune',
      homeDistrictId: state.selectedDistrictId || 'pune',
      experienceYears: 10,
      popularity: 65,
      publicApproval: 64,
      leadershipRating: 66,
      avatarInitials: 'ML',
      avatarTone: '#F59E0B',
      isMlaElected: true,
      defectionRisk: 10,
      bio: 'Custom political leader added to the Maharashtra roster.',
    };
    setCreatingNew(true);
    setEditingPol(newPol);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Maharashtra Politician Database</h2>
          <p className="text-xs text-slate-400">
            Editable roster of {state.politicians.length} political personalities. Reassign parties, constituencies, or add new leaders.
          </p>
        </div>
        <button
          onClick={startNewPolitician}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Politician</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, position, or district..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={partyFilter}
          onChange={(e) => setPartyFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
        >
          <option value="all">All Parties ({state.politicians.length})</option>
          {state.parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.shortName} — {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Inline Editor Modal / Card */}
      {editingPol && (
        <div className="bg-slate-900 border border-amber-500/60 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-amber-300">
              {creatingNew ? 'Add New Politician' : `Editing: ${editingPol.name}`}
            </span>
            <button
              onClick={() => {
                setEditingPol(null);
                setCreatingNew(false);
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                value={editingPol.name}
                onChange={(e) => setEditingPol({ ...editingPol, name: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Party Affiliation</label>
              <select
                value={editingPol.partyId}
                onChange={(e) => setEditingPol({ ...editingPol, partyId: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {state.parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Political Position</label>
              <input
                type="text"
                value={editingPol.position}
                onChange={(e) => setEditingPol({ ...editingPol, position: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Home District</label>
              <select
                value={editingPol.homeDistrictId}
                onChange={(e) => setEditingPol({ ...editingPol, homeDistrictId: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Constituency</label>
              <select
                value={editingPol.constituencyId}
                onChange={(e) => setEditingPol({ ...editingPol, constituencyId: e.target.value })}
                className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {state.constituencies.slice(0, 120).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Experience (Yrs)</label>
              <input
                type="number"
                min={1}
                max={65}
                value={editingPol.experienceYears}
                onChange={(e) => setEditingPol({ ...editingPol, experienceYears: Number(e.target.value) || 1 })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Popularity (0-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={editingPol.popularity}
                onChange={(e) => setEditingPol({ ...editingPol, popularity: Number(e.target.value) || 50 })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Public Approval</label>
              <input
                type="number"
                min={1}
                max={100}
                value={editingPol.publicApproval}
                onChange={(e) => setEditingPol({ ...editingPol, publicApproval: Number(e.target.value) || 50 })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Leadership</label>
              <input
                type="number"
                min={1}
                max={100}
                value={editingPol.leadershipRating}
                onChange={(e) => setEditingPol({ ...editingPol, leadershipRating: Number(e.target.value) || 50 })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => {
                const initials = editingPol.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const finalPol = { ...editingPol, avatarInitials: initials || 'ML' };
                if (creatingNew) onAddPolitician(finalPol);
                else onUpdatePolitician(finalPol);
                setEditingPol(null);
                setCreatingNew(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{creatingNew ? 'Create Leader' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Politician Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
        {filtered.map((pol) => {
          const party = state.parties.find((p) => p.id === pol.partyId);
          const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === pol.homeDistrictId);
          return (
            <div
              key={pol.id}
              className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: party?.primaryColor || pol.avatarTone }}
                  >
                    {pol.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">{pol.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{pol.position}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setCreatingNew(false);
                      setEditingPol({ ...pol });
                    }}
                    className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer"
                    title="Edit politician"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeletePolitician(pol.id)}
                    className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Remove politician"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 font-medium">
                  {party && <PartySymbol symbol={party.symbol} color={party.primaryColor} size={12} />}
                  <span>{party?.shortName || 'IND'}</span>
                </span>
                <span className="text-slate-400 truncate">
                  {dist?.name || pol.homeDistrictId} · {pol.experienceYears}y exp
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800/80 text-[11px] font-mono tabular-nums">
                <div className="bg-slate-950/70 px-2 py-1 rounded">
                  <span className="text-slate-400">Pop </span>
                  <span className="text-amber-300">{pol.popularity}</span>
                </div>
                <div className="bg-slate-950/70 px-2 py-1 rounded">
                  <span className="text-slate-400">Appr </span>
                  <span className="text-emerald-300">{pol.publicApproval}</span>
                </div>
                <div className="bg-slate-950/70 px-2 py-1 rounded">
                  <span className="text-slate-400">Lead </span>
                  <span className="text-sky-300">{pol.leadershipRating}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

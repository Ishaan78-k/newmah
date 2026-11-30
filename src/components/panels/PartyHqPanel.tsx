import React, { useState } from 'react';
import { Plus, Save, Users, Flag } from 'lucide-react';
import { PARTY_SYMBOLS } from '../../data/parties';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { GameState, PartyIdeology, PoliticalParty, SymbolId } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface PartyHqPanelProps {
  state: GameState;
  onSelectPlayerParty: (partyId: string) => void;
  onUpdateParty: (party: PoliticalParty) => void;
  onCreateParty: (party: PoliticalParty) => void;
}

const IDEOLOGIES: PartyIdeology[] = [
  'Right-Wing Nationalist',
  'Regional Identity & Hindutva',
  'Regional Progressive',
  'Centre-Left Secular',
  'Centrist Agrarian',
  'Social Justice & Bahujan',
  'Urban Civic Reform',
  'Independent Coalition',
];

export const PartyHqPanel: React.FC<PartyHqPanelProps> = ({
  state,
  onSelectPlayerParty,
  onUpdateParty,
  onCreateParty,
}) => {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId) || state.parties[0];
  const [editingPartyId, setEditingPartyId] = useState(playerParty.id);
  const activeParty = state.parties.find((p) => p.id === editingPartyId) || playerParty;

  const [form, setForm] = useState<PoliticalParty>(activeParty);
  const [newManifestoPoint, setNewManifestoPoint] = useState('');
  const [selectedDistrictForPres, setSelectedDistrictForPres] = useState(MAHARASHTRA_DISTRICTS[0].id);
  const [savedMsg, setSavedMsg] = useState('');

  const syncTarget = (party: PoliticalParty) => {
    setEditingPartyId(party.id);
    setForm(JSON.parse(JSON.stringify(party)));
    setSavedMsg('');
  };

  const handleSave = () => {
    onUpdateParty(form);
    setSavedMsg(`Saved changes to ${form.shortName}.`);
  };

  const handleCreateNewParty = () => {
    const newId = `party_${Date.now()}`;
    const newParty: PoliticalParty = {
      id: newId,
      name: 'Nav Maharashtra Vikas Paksha',
      shortName: 'NMVP',
      symbol: 'sun',
      symbolLabel: 'Rising Sun',
      primaryColor: '#F59E0B',
      secondaryColor: '#1E293B',
      leaderId: state.politicians[0]?.id || 'pol_player',
      ideology: 'Regional Progressive',
      headquarters: 'Shivaji Park, Dadar, Mumbai',
      slogan: 'Progress for Every Taluka',
      manifesto: [
        'Water security for Marathwada & Vidarbha',
        'Clean rapid transit across Mumbai & Pune',
        'Skill-linked employment zones in all 36 districts',
      ],
      isPlayerParty: true,
      isPreset: false,
      fundsCr: 60,
      credibility: 56,
      organizationStrength: 50,
      divisionStrength: { konkan: 45, pune: 42, nashik: 38, marathwada: 36, amravati: 35, nagpur: 36 },
      orgRoles: {
        presidentId: null,
        workingPresidentId: null,
        statePresidentId: null,
        youthWingId: null,
        womenWingId: null,
        spokespersonIds: [],
        districtPresidents: {},
      },
    };
    onCreateParty(newParty);
    syncTarget(newParty);
    setSavedMsg('Created new custom political party and set as your active party.');
  };

  const partyPoliticians = state.politicians.filter((pol) => pol.partyId === form.id);
  const allCandidatesForSelect = partyPoliticians.length > 0 ? partyPoliticians : state.politicians;

  return (
    <div className="space-y-4">
      {/* Header + Party Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Party Creation &amp; Organization HQ</h2>
          <p className="text-xs text-slate-400">
            Customize your party identity, flag colors, symbol, manifesto, or edit any Maharashtra party preset.
          </p>
        </div>
        <button
          onClick={handleCreateNewParty}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Custom Party</span>
        </button>
      </div>

      {/* Party Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {state.parties.map((p) => {
          const isEditing = p.id === form.id;
          const isPlayer = p.id === state.playerPartyId;
          return (
            <button
              key={p.id}
              onClick={() => syncTarget(p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                isEditing
                  ? 'bg-slate-800 border-amber-500 text-white'
                  : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <PartySymbol symbol={p.symbol} color={p.primaryColor} size={14} />
              <span>{p.shortName}</span>
              {isPlayer && <span className="text-[10px] text-amber-400 font-mono">(YOU)</span>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Identity & Flag Form */}
        <div className="lg:col-span-7 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Flag className="w-4 h-4 text-amber-400" />
              <span>Party Identity &amp; Manifesto</span>
            </div>
            {form.id !== state.playerPartyId && (
              <button
                onClick={() => {
                  onSelectPlayerParty(form.id);
                  setSavedMsg(`Switched player command to ${form.shortName}.`);
                }}
                className="px-2.5 py-1 bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs rounded cursor-pointer hover:bg-emerald-500/30"
              >
                Lead This Party
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Party Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Abbreviation</label>
              <input
                type="text"
                maxLength={10}
                value={form.shortName}
                onChange={(e) => setForm({ ...form, shortName: e.target.value.toUpperCase() })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Party Symbol</label>
              <select
                value={form.symbol}
                onChange={(e) => {
                  const sym = e.target.value as SymbolId;
                  const meta = PARTY_SYMBOLS.find((s) => s.id === sym);
                  setForm({ ...form, symbol: sym, symbolLabel: meta?.label || sym });
                }}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              >
                {PARTY_SYMBOLS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Primary Flag Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="h-8 w-10 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-300">{form.primaryColor}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Secondary Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.secondaryColor}
                  onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                  className="h-8 w-10 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-300">{form.secondaryColor}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Ideology</label>
              <select
                value={form.ideology}
                onChange={(e) => setForm({ ...form, ideology: e.target.value as PartyIdeology })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              >
                {IDEOLOGIES.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Party Headquarters</label>
              <input
                type="text"
                value={form.headquarters}
                onChange={(e) => setForm({ ...form, headquarters: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Campaign Slogan</label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
            />
          </div>

          {/* Manifesto Editor */}
          <div>
            <label className="block text-xs text-slate-400 mb-1">Party Manifesto Planks</label>
            <div className="space-y-1.5 max-h-28 overflow-y-auto mb-2">
              {form.manifesto.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 bg-slate-950 px-2.5 py-1.5 rounded border border-slate-800 text-xs text-slate-200">
                  <span className="truncate">{idx + 1}. {item}</span>
                  <button
                    onClick={() =>
                      setForm({ ...form, manifesto: form.manifesto.filter((_, i) => i !== idx) })
                    }
                    className="text-rose-400 hover:text-rose-300 text-[11px] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newManifestoPoint}
                onChange={(e) => setNewManifestoPoint(e.target.value)}
                placeholder="Add new manifesto commitment..."
                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
              />
              <button
                onClick={() => {
                  if (!newManifestoPoint.trim()) return;
                  setForm({ ...form, manifesto: [...form.manifesto, newManifestoPoint.trim()] });
                  setNewManifestoPoint('');
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-slate-100 rounded-lg cursor-pointer"
              >
                Add Plank
              </button>
            </div>
          </div>
        </div>

        {/* Party Organization & Leadership Roles */}
        <div className="lg:col-span-5 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Users className="w-4 h-4 text-amber-400" />
              <span>Party Leadership &amp; Wings</span>
            </div>
            <div
              className="w-10 h-6 rounded border border-slate-700 flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${form.primaryColor} 55%, ${form.secondaryColor} 55%)` }}
              title="Party Flag Preview"
            >
              <PartySymbol symbol={form.symbol} color="#FFFFFF" size={14} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { key: 'presidentId', label: 'Party President' },
                { key: 'workingPresidentId', label: 'Working President' },
                { key: 'statePresidentId', label: 'Maharashtra State President' },
                { key: 'youthWingId', label: 'Youth Wing Head' },
                { key: 'womenWingId', label: "Women's Wing Head" },
              ] as const
            ).map((role) => (
              <div key={role.key}>
                <label className="block text-[11px] text-slate-400 mb-1">{role.label}</label>
                <select
                  value={form.orgRoles[role.key] || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      orgRoles: { ...form.orgRoles, [role.key]: e.target.value || null },
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                >
                  <option value="">-- Unassigned --</option>
                  {allCandidatesForSelect.map((pol) => (
                    <option key={pol.id} value={pol.id}>
                      {pol.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* District President Assignment */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <label className="block text-xs font-medium text-slate-300">District President Assignment</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={selectedDistrictForPres}
                onChange={(e) => setSelectedDistrictForPres(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={form.orgRoles.districtPresidents[selectedDistrictForPres] || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    orgRoles: {
                      ...form.orgRoles,
                      districtPresidents: {
                        ...form.orgRoles.districtPresidents,
                        [selectedDistrictForPres]: e.target.value,
                      },
                    },
                  })
                }
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
              >
                <option value="">-- Select Leader --</option>
                {allCandidatesForSelect.map((pol) => (
                  <option key={pol.id} value={pol.id}>
                    {pol.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Party Spokespersons & Candidate Cadre */}
          <div className="pt-2 border-t border-slate-800">
            <div className="text-xs text-slate-400 mb-1">
              Spokespersons &amp; Active Cadre ({partyPoliticians.length} Leaders)
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {partyPoliticians.map((pol) => {
                const isSpokes = form.orgRoles.spokespersonIds.includes(pol.id);
                return (
                  <button
                    key={pol.id}
                    onClick={() => {
                      const nextSpokes = isSpokes
                        ? form.orgRoles.spokespersonIds.filter((id) => id !== pol.id)
                        : [...form.orgRoles.spokespersonIds, pol.id];
                      setForm({ ...form, orgRoles: { ...form.orgRoles, spokespersonIds: nextSpokes } });
                    }}
                    className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                      isSpokes
                        ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {pol.name} {isSpokes ? '· Spokesperson' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-2">
            <span className="text-xs text-emerald-400">{savedMsg}</span>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Party Config</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

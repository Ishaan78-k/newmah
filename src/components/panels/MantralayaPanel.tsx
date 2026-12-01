import React, { useState } from 'react';
import { Briefcase, Calendar, ShieldAlert, TrendingUp, Gavel, CheckCircle2, UserMinus } from 'lucide-react';
import { GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface MantralayaPanelProps {
  state: GameState;
  onAssignMinister: (ministryId: string, politicianId: string | null) => { error?: string; warning?: string };
  onDismissOrResignMinister: (ministryId: string, kind: 'resignation' | 'dismissal') => void;
  onAdjustMinistryBudget: (ministryId: string, budgetCr: number) => void;
  onToggleProjectStatus: (projectId: string) => void;
  onAdvanceQuarter: () => void;
  onTriggerNoConfidence: () => { passed: boolean; summary: string };
}

export const MantralayaPanel: React.FC<MantralayaPanelProps> = ({
  state,
  onAssignMinister,
  onDismissOrResignMinister,
  onAdjustMinistryBudget,
  onToggleProjectStatus,
  onAdvanceQuarter,
  onTriggerNoConfidence,
}) => {
  const [subTab, setSubTab] = useState<'ministries' | 'projects' | 'assembly'>('ministries');
  const [motionNotice, setMotionNotice] = useState<string | null>(null);
  const [cabinetNotice, setCabinetNotice] = useState<string | null>(null);

  const gov = state.stateGov;
  const cmPol = state.politicians.find((p) => p.id === gov.cmId);
  const deputyNames = gov.deputyCmIds
    .map((id) => state.politicians.find((p) => p.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const eligibleMinisters = state.politicians.filter((p) =>
    gov.coalitionPartyIds.length > 0 ? gov.coalitionPartyIds.includes(p.partyId) : true
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Mantralaya · State Administration &amp; 18 Ministries
          </h2>
          <p className="text-xs text-slate-400">
            CM: <span className="text-amber-300 font-medium">{cmPol?.name || 'Unassigned'}</span>
            {deputyNames && (
              <>
                {' '}· DyCM: <span className="text-sky-300">{deputyNames}</span>
              </>
            )}{' '}
            · Yr <span className="font-mono text-slate-200">{gov.year}/5</span> Q{gov.quarter} · State Treasury:{' '}
            <span className="font-mono text-emerald-400">₹{gov.stateTreasuryCr.toLocaleString()} Cr</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
            {(
              [
                { id: 'ministries', label: '18 Ministries' },
                { id: 'projects', label: 'Infra & Budget' },
                { id: 'assembly', label: 'Floor Trust' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  subTab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={onAdvanceQuarter}
            disabled={!gov.isFormed || gov.year > 5}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Advance Quarter</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono tabular-nums">
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] font-sans text-slate-400">Majority Support</div>
          <div className="text-base font-bold text-slate-100">{gov.rulingSeats} / 288</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] font-sans text-slate-400">Coalition Stability</div>
          <div className="text-base font-bold text-amber-300">{gov.coalitionStability}%</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] font-sans text-slate-400">Public Satisfaction</div>
          <div className="text-base font-bold text-emerald-400">{gov.publicSatisfaction}%</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] font-sans text-slate-400">Development Index</div>
          <div className="text-base font-bold text-sky-400">{gov.developmentProgress}%</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] font-sans text-slate-400">Promises Fulfilled</div>
          <div className="text-base font-bold text-slate-100">
            {gov.promisesFulfilled} / {gov.totalPromises}
          </div>
        </div>
      </div>

      {cabinetNotice && (
        <div className="p-2.5 bg-amber-500/15 border border-amber-500/40 rounded-lg text-xs text-amber-200">
          {cabinetNotice}
        </div>
      )}

      {subTab === 'ministries' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {gov.ministries.map((m) => {
            const minister = state.politicians.find((p) => p.id === m.ministerId);
            const party = state.parties.find((p) => p.id === (minister?.partyId || m.partyId));
            return (
              <div
                key={m.id}
                className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-100 truncate">{m.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {party && <PartySymbol symbol={party.symbol} color={party.primaryColor} logoDataUrl={party.logoDataUrl} size={14} />}
                    {m.ministerId && (
                      <button
                        onClick={() => {
                          onDismissOrResignMinister(m.id, 'dismissal');
                          setCabinetNotice(`Dismissed minister from ${m.name}.`);
                        }}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Dismiss / Resign Minister"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <select
                  value={m.ministerId || ''}
                  onChange={(e) => {
                    const res = onAssignMinister(m.id, e.target.value || null);
                    if (res.error) setCabinetNotice(res.error);
                    else if (res.warning) setCabinetNotice(`Quota Notice: ${res.warning}`);
                    else setCabinetNotice(null);
                  }}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded text-xs text-slate-100"
                >
                  <option value="">-- CM Holds Portfolio --</option>
                  {eligibleMinisters.map((pol) => {
                    const p = state.parties.find((x) => x.id === pol.partyId);
                    return (
                      <option key={pol.id} value={pol.id}>
                        {pol.name} ({p?.shortName}) · Lead {pol.leadershipRating}
                      </option>
                    );
                  })}
                </select>

                <div className="text-[11px] text-slate-400 truncate">Project: {m.activeProject}</div>

                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums pt-1 border-t border-slate-800/80">
                  <span className="text-emerald-400">Perf {m.performance}%</span>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">₹</span>
                    <input
                      type="number"
                      step={500}
                      min={1000}
                      max={80000}
                      value={m.budgetCr}
                      onChange={(e) => onAdjustMinistryBudget(m.id, Number(e.target.value) || 5000)}
                      className="w-16 px-1.5 py-0.5 bg-slate-950 border border-slate-700 rounded text-right text-slate-100"
                    />
                    <span className="text-slate-400">Cr</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'projects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {gov.projects.map((proj) => (
            <div
              key={proj.id}
              className="bg-slate-900/80 border border-slate-800 rounded-lg p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">{proj.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {proj.sector} · {proj.region.toUpperCase()} · ₹{proj.costCr.toLocaleString()} Cr
                  </div>
                </div>
                <button
                  onClick={() => onToggleProjectStatus(proj.id)}
                  disabled={proj.status === 'completed'}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    proj.status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : proj.status === 'active'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {proj.status === 'completed'
                    ? 'Completed'
                    : proj.status === 'active'
                      ? 'Funding Active'
                      : 'Launch Project'}
                </button>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${proj.progress}%` }} />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                <span>Completion: {proj.progress}%</span>
                <span>+{proj.impactApproval}% Approval on completion</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'assembly' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Gavel className="w-4 h-4 text-amber-400" />
                <span>Vidhan Bhavan Floor Trust &amp; No-Confidence Watch</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Last Session: {gov.lastSessionOutcome}</p>
            </div>
            <button
              onClick={() => {
                const res = onTriggerNoConfidence();
                setMotionNotice(res.summary);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-200 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Test 288-MLA No-Confidence Floor Vote</span>
            </button>
          </div>

          {motionNotice && (
            <div className="p-3 bg-slate-950 border border-amber-500/50 rounded-lg text-xs text-amber-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{motionNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3">
              <div className="font-semibold text-slate-200 mb-1 inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                <span>Opposition Strength ({gov.oppositionStrength}%)</span>
              </div>
              <p className="text-slate-400">
                {gov.oppositionSeats} Opposition MLAs track ministry budgets, inflation, and 10th Schedule tribunal cases.
              </p>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3">
              <div className="font-semibold text-slate-200 mb-1">Coalition Quota Compliance</div>
              <p className="text-slate-400">
                Deputy CMs &amp; Cabinet berths are validated against active coalition agreements. Open Legislative tab for full 288-MLA bill votes.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

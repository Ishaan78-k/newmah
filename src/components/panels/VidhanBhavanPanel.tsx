import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, Sparkles, AlertTriangle } from 'lucide-react';
import { getEffectiveAssemblyTally } from '../../simulation/electionEngine';
import { GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface VidhanBhavanPanelProps {
  state: GameState;
  onFormGovernment: (
    cmId: string,
    deputyCmIds: string[],
    coalitionPartyIds: string[],
    independentSupport: number,
    options?: { forceOverrideCmAgreement?: boolean }
  ) => { error?: string | null; agreementBroken?: boolean };
  onEnterGovernance: () => void;
}

export const VidhanBhavanPanel: React.FC<VidhanBhavanPanelProps> = ({
  state,
  onFormGovernment,
  onEnterGovernance,
}) => {
  const { tally, vacantSeats } = useMemo(() => getEffectiveAssemblyTally(state), [state]);
  const playerAlliance = state.alliances.find(
    (a) => a.isActive && a.memberPartyIds.includes(state.playerPartyId)
  );

  const [coalitionIds, setCoalitionIds] = useState<string[]>(
    state.stateGov.coalitionPartyIds.length > 0
      ? state.stateGov.coalitionPartyIds
      : playerAlliance
        ? playerAlliance.memberPartyIds
        : [state.playerPartyId]
  );

  const maxIndependents = Math.max(0, tally['ind'] || 0);
  const [indSupport, setIndSupport] = useState<number>(Math.min(maxIndependents, state.stateGov.independentSupportCount || 0));

  const eligibleLeaders = useMemo(() => {
    return state.politicians.filter((p) => coalitionIds.includes(p.partyId));
  }, [state.politicians, coalitionIds]);

  const [selectedCmId, setSelectedCmId] = useState<string>(
    state.stateGov.cmId ||
      eligibleLeaders.find((p) => p.partyId === (playerAlliance?.promisedCmPartyId || state.playerPartyId))?.id ||
      eligibleLeaders[0]?.id ||
      ''
  );
  const [deputyIds, setDeputyIds] = useState<string[]>(state.stateGov.deputyCmIds || []);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBreachError, setIsBreachError] = useState(false);

  const outsideSeats = state.stateGov.outsideSupportPartyIds.reduce((s, pid) => s + (tally[pid] || 0), 0);
  const coalitionSeats =
    coalitionIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0) +
    outsideSeats +
    indSupport +
    state.stateGov.independentSupportCount;
  const hasMajority = coalitionSeats >= 145;

  const toggleCoalitionParty = (pid: string) => {
    setErrorMsg(null);
    setIsBreachError(false);
    if (coalitionIds.includes(pid)) {
      if (coalitionIds.length === 1) return;
      setCoalitionIds(coalitionIds.filter((x) => x !== pid));
    } else {
      setCoalitionIds([...coalitionIds, pid]);
    }
  };

  const toggleDeputy = (polId: string) => {
    if (polId === selectedCmId) return;
    setDeputyIds((prev) =>
      prev.includes(polId) ? prev.filter((id) => id !== polId) : [...prev, polId].slice(0, 2)
    );
  };

  const tryForm = (forceOverride = false) => {
    const res = onFormGovernment(selectedCmId, deputyIds, coalitionIds, indSupport, {
      forceOverrideCmAgreement: forceOverride,
    });
    setErrorMsg(res.error || null);
    setIsBreachError(Boolean(res.error && res.error.includes('Coalition Agreement Breach')));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Vidhan Bhavan · Government Formation &amp; CM Selection
          </h2>
          <p className="text-xs text-slate-400">
            Requires <span className="font-mono text-amber-400">145 / 288</span> valid MLAs (excluding {vacantSeats} vacant/disqualified seats) for Governor invitation &amp; oath.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {state.stateGov.governorInvited && (
            <span className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-medium">
              Governor Invitation Active
            </span>
          )}
          <div
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums ${
              hasMajority
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            Valid Floor Strength: {coalitionSeats} / 145
          </div>
        </div>
      </div>

      {playerAlliance?.promisedCmPartyId && (
        <div className="bg-slate-900/90 border border-amber-500/40 rounded-lg px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Active Coalition Pact Clause (<strong>{playerAlliance.name}</strong>): Chief Minister post is promised to{' '}
            <strong className="font-mono">{playerAlliance.promisedCmPartyId.toUpperCase()}</strong>. Violating this triggers partner pushback.
          </span>
        </div>
      )}

      {state.phase === 'swearing_in' && state.stateGov.isFormed && (
        <div className="bg-amber-500/15 border border-amber-500/50 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-amber-200">Mantralaya Swearing-In Ceremony Active</div>
              <div className="text-xs text-slate-300">{state.stateGov.lastSessionOutcome}</div>
            </div>
          </div>
          <button
            onClick={onEnterGovernance}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Enter 5-Year Mantralaya Governance
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="text-sm font-semibold text-slate-100">01. Assemble Legislative Majority (Valid MLAs)</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {state.parties
              .filter((p) => p.id !== 'ind')
              .map((p) => {
                const active = coalitionIds.includes(p.id);
                const seats = tally[p.id] || 0;
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleCoalitionParty(p.id)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-slate-100'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <PartySymbol symbol={p.symbol} color={p.primaryColor} logoDataUrl={p.logoDataUrl} size={13} />
                        {p.shortName}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums">{seats}</span>
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <label className="block text-xs text-slate-400">
              Independent MLAs Supporting Coalition ({indSupport} / {maxIndependents} elected)
            </label>
            <input
              type="range"
              min={0}
              max={maxIndependents}
              value={indSupport}
              onChange={(e) => setIndSupport(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
            {outsideSeats > 0 && (
              <div className="text-[11px] text-emerald-300 font-mono">
                +{outsideSeats} Outside Support MLAs included from Recruitment agreements
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-900/75 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="text-sm font-semibold text-slate-100">02. Nominate Chief Minister &amp; Deputy CM</div>
          <p className="text-xs text-slate-400">
            Select CM &amp; up to 2 Deputy CMs from ruling coalition parties. Coalition agreements are checked before swearing-in.
          </p>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Chief Minister Nominee</label>
            <select
              value={selectedCmId}
              onChange={(e) => {
                setSelectedCmId(e.target.value);
                setErrorMsg(null);
                setIsBreachError(false);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
            >
              {eligibleLeaders.map((pol) => {
                const p = state.parties.find((x) => x.id === pol.partyId);
                return (
                  <option key={pol.id} value={pol.id}>
                    {pol.name} ({p?.shortName}) — Lead {pol.leadershipRating} · Pop {pol.popularity}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Deputy Chief Ministers (up to 2)</label>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {eligibleLeaders
                .filter((p) => p.id !== selectedCmId)
                .map((pol) => {
                  const chosen = deputyIds.includes(pol.id);
                  const party = state.parties.find((x) => x.id === pol.partyId);
                  return (
                    <button
                      key={pol.id}
                      onClick={() => toggleDeputy(pol.id)}
                      className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer ${
                        chosen
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      {pol.name} ({party?.shortName})
                    </button>
                  );
                })}
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-rose-500/15 border border-rose-500/40 rounded-lg text-xs text-rose-200 space-y-2">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {isBreachError && (
                <button
                  onClick={() => tryForm(true)}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold rounded cursor-pointer"
                >
                  Override CM Pact Anyway (Partner May Withdraw!)
                </button>
              )}
            </div>
          )}

          <div className="pt-1 flex items-center justify-between">
            <span className="text-xs text-slate-400 inline-flex items-center gap-1">
              {hasMajority && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{hasMajority ? 'Ready for Governor Invitation' : 'Requires 145+ valid MLAs'}</span>
            </span>

            <button
              onClick={() => tryForm(false)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>Swear In at Mantralaya</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

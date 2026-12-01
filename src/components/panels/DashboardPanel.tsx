import React from 'react';
import {
  Wallet,
  Building2,
  Award,
  AlertTriangle,
  Landmark,
  Coins,
  Scale,
  ArrowUpRight,
} from 'lucide-react';
import { computeDatasetTally, getEffectiveAssemblyTally } from '../../simulation/electionEngine';
import { ElectionMode, GameState } from '../../types/game';
import { PartySymbol } from '../PartySymbol';

interface DashboardPanelProps {
  state: GameState;
  onNavigateStation: (stationId: string) => void;
  onSwitchElectionMode: (mode: ElectionMode) => void;
}

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  state,
  onNavigateStation,
  onSwitchElectionMode,
}) => {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId) || state.parties[0];
  const { tally: effectiveAssemblyTally, vacantSeats } = getEffectiveAssemblyTally(state);
  const pendingDefectionCases = state.antiDefectionCases.filter((c) => c.speakerStatus === 'pending_speaker').length;
  const activeLoans = state.personalFinance.loans.filter((l) => l.status !== 'closed');
  const warningLoans = activeLoans.filter((l) => l.status === 'default_warning').length;

  const electionModes: ElectionMode[] = ['assembly', 'lok_sabha', 'bmc', 'municipal_corp', 'municipal_council'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <PartySymbol symbol={playerParty.symbol} color={playerParty.primaryColor} logoDataUrl={playerParty.logoDataUrl} size={24} />
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              {playerParty.name} ({playerParty.shortName}) · Command Overview
            </h2>
            <p className="text-xs text-slate-400">
              {state.electionDateLabel} · Phase: <span className="text-amber-300 font-medium">{state.phase.replace('_', ' ')}</span> ·
              Credibility <span className="font-mono text-emerald-400">{playerParty.credibility}%</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'candidates', label: 'Candidates' },
            { id: 'finance', label: 'Campaign ₹' },
            { id: 'banking', label: 'Personal Bank' },
            { id: 'recruitment', label: '10th Schedule' },
            { id: 'legislative', label: '288-MLA Bills' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => onNavigateStation(btn.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-[11px] font-medium rounded-lg cursor-pointer transition-colors"
            >
              <span>{btn.label}</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          ))}
        </div>
      </div>

      {/* 5 Strictly Separated Financial Accounts */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          5 Strictly Isolated Financial Accounts
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 font-mono tabular-nums">
          <button
            onClick={() => onNavigateStation('banking')}
            className="text-left bg-slate-900/80 hover:border-sky-500/60 border border-slate-800 rounded-lg p-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>1. Personal Net Fund</span>
              <Wallet className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-base font-bold text-sky-300 mt-1">₹{state.personalFinance.balanceCr.toFixed(2)} Cr</div>
            <div className="text-[10px] font-sans text-slate-500">
              Credit {state.personalFinance.creditScore} · {activeLoans.length} active loan(s)
            </div>
          </button>

          <button
            onClick={() => onNavigateStation('finance')}
            className="text-left bg-slate-900/80 hover:border-emerald-500/60 border border-slate-800 rounded-lg p-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>2. Party Election Treasury</span>
              <Coins className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-base font-bold text-emerald-400 mt-1">
              ₹{state.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr
            </div>
            <div className="text-[10px] font-sans text-slate-500">Unallocated campaign corpus</div>
          </button>

          <button
            onClick={() => onNavigateStation('recruitment')}
            className="text-left bg-slate-900/80 hover:border-amber-500/60 border border-slate-800 rounded-lg p-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>3. Negotiation Fund</span>
              <Scale className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-base font-bold text-amber-300 mt-1">
              ₹{state.politicalNegotiationFundCr.toFixed(2)} Cr
            </div>
            <div className="text-[10px] font-sans text-slate-500">Constituency grants &amp; talks</div>
          </button>

          <button
            onClick={() => onNavigateStation('mantralaya')}
            className="text-left bg-slate-900/80 hover:border-amber-500/60 border border-slate-800 rounded-lg p-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>4. State Gov Treasury</span>
              <Landmark className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-base font-bold text-slate-100 mt-1">
              ₹{state.stateGov.stateTreasuryCr.toLocaleString()} Cr
            </div>
            <div className="text-[10px] font-sans text-slate-500">
              {state.stateGov.isFormed ? `Yr ${state.stateGov.year} Q${state.stateGov.quarter} Active` : 'Awaiting Government'}
            </div>
          </button>

          <button
            onClick={() => onNavigateStation('bmc')}
            className="text-left bg-slate-900/80 hover:border-amber-500/60 border border-slate-800 rounded-lg p-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>5. Municipal Budget</span>
              <Building2 className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-base font-bold text-slate-100 mt-1">
              ₹{state.municipalConfig.annualBudgetCr.toLocaleString()} Cr
            </div>
            <div className="text-[10px] font-sans text-slate-500">{state.municipalConfig.city} Civic Corp</div>
          </button>
        </div>
      </div>

      {/* 5 Isolated Election Standings */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          5 Isolated Election Systems &amp; Seat Standings
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          {electionModes.map((mode) => {
            const ds = state.elections[mode];
            const tally = mode === 'assembly' ? effectiveAssemblyTally : computeDatasetTally(ds, state.parties, false);
            const declared = ds.constituencies.filter((c) => c.status === 'declared').length;
            const mySeats = tally[playerParty.id] || 0;
            const active = state.electionMode === mode;
            return (
              <button
                key={mode}
                onClick={() => {
                  onSwitchElectionMode(mode);
                  onNavigateStation('war_room');
                }}
                className={`text-left rounded-lg border p-3 cursor-pointer transition-colors ${
                  active ? 'bg-amber-500/12 border-amber-500' : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-semibold text-slate-100 truncate">{ds.label}</div>
                <div className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                  Declared: {declared}/{ds.totalSeats} · Maj {ds.majorityMark}
                </div>
                <div className="text-xs font-mono text-amber-300 mt-1 tabular-nums">
                  {playerParty.shortName}: {mySeats} won · Cap ₹{ds.spendingCapPerCandidateCr}Cr
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Coalition, Floor & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-200">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Mantralaya &amp; Coalition Status</span>
          </div>
          <div className="text-slate-300">
            {state.stateGov.isFormed ? (
              <>
                Ruling Coalition controls <strong className="font-mono text-emerald-400">{state.stateGov.rulingSeats}</strong> / 288 valid MLAs (Stability{' '}
                <strong className="font-mono text-amber-300">{state.stateGov.coalitionStability}%</strong>). GSDP Growth{' '}
                <strong className="font-mono text-sky-300">{state.economy.gsdpGrowthPct}%</strong>.
              </>
            ) : (
              <>Government not yet sworn in. Assembly vacant seats: {vacantSeats}.</>
            )}
          </div>
        </div>

        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-200">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Pending Alerts &amp; Compliance</span>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
              Pending 10th Schedule Cases: <strong className="text-amber-300">{pendingDefectionCases}</strong>
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
              Winners DB Records: <strong className="text-emerald-300">{state.winnersDatabase.length}</strong>
            </span>
            {warningLoans > 0 && (
              <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-700 text-rose-200">
                {warningLoans} Bank Loan Default Warning!
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

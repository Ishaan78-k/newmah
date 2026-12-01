import React from 'react';
import { TrendingUp, Users, Factory, Calendar } from 'lucide-react';
import { GameState } from '../../types/game';

interface EconomyPanelProps {
  state: GameState;
  onAdvanceQuarter: () => void;
}

export const EconomyPanel: React.FC<EconomyPanelProps> = ({ state, onAdvanceQuarter }) => {
  const econ = state.economy;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Maharashtra Macro Economy &amp; Voter Demographic Segments</span>
          </h2>
          <p className="text-xs text-slate-400">
            Track GSDP growth, fiscal balance, sector indices, and multi-factor demographic satisfaction (no caste/religion determinism).
          </p>
        </div>

        <button
          onClick={onAdvanceQuarter}
          disabled={!state.stateGov.isFormed}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Advance Governance Quarter</span>
        </button>
      </div>

      {/* Macro Economic Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 font-mono tabular-nums text-xs">
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">GSDP Growth</div>
          <div className="text-base font-bold text-emerald-400">{econ.gsdpGrowthPct}%</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">State Revenue</div>
          <div className="text-sm font-bold text-slate-100">₹{econ.stateRevenueCr.toLocaleString()}Cr</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">Gov Expenditure</div>
          <div className="text-sm font-bold text-amber-300">₹{econ.govExpenditureCr.toLocaleString()}Cr</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">State Debt</div>
          <div className="text-sm font-bold text-rose-300">₹{econ.stateDebtCr.toLocaleString()}Cr</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">Inflation</div>
          <div className="text-base font-bold text-sky-300">{econ.inflationPct}%</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-sans text-slate-400">Employment Idx</div>
          <div className="text-base font-bold text-emerald-300">{econ.employmentIndex}/100</div>
        </div>
      </div>

      {/* Sectoral Indices */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-2.5">
          <Factory className="w-3.5 h-3.5 text-amber-400" />
          <span>Sectoral Development Indices</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-xs tabular-nums">
          {[
            { label: 'Industry & FDI', val: econ.industryIndex },
            { label: 'Infrastructure', val: econ.infrastructureIndex },
            { label: 'Education', val: econ.educationIndex },
            { label: 'Healthcare', val: econ.healthcareIndex },
            { label: 'Agriculture', val: econ.agricultureIndex },
          ].map((s) => (
            <div key={s.label} className="bg-slate-950 border border-slate-800 rounded p-2">
              <div className="text-[10px] font-sans text-slate-400">{s.label}</div>
              <div className="text-sm font-bold text-amber-300 mt-0.5">{s.val}%</div>
              <div className="w-full h-1.5 bg-slate-800 rounded mt-1 overflow-hidden">
                <div className="h-full bg-amber-500" style={{ width: `${s.val}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Voter Demographic Segments */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-2">
          <Users className="w-3.5 h-3.5 text-amber-400" />
          <span>Voter Demographic Segments (Economic, Age, Education &amp; Service Delivery)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {state.voterSegments.map((seg) => (
            <div key={seg.id} className="bg-slate-950/80 border border-slate-800 rounded p-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100 truncate">{seg.label}</span>
                <span className="font-mono text-emerald-400 font-bold tabular-nums">{seg.satisfaction}%</span>
              </div>
              <div className="text-[10px] text-slate-400">
                {seg.setting} · Age {seg.ageGroup} · {seg.incomeBracket}
              </div>
              <div className="text-[11px] text-amber-200 truncate">Priority: {seg.topPriority}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

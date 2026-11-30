import React, { useState } from 'react';
import { Megaphone, MapPin, Tv, Newspaper, FileText, Users, ArrowRight, Calendar } from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { CampaignActionType, GameState } from '../../types/game';

interface CampaignPanelProps {
  state: GameState;
  onExecuteAction: (action: CampaignActionType, districtId: string | null, constituencyId: string | null) => void;
  onAdvanceWeek: () => void;
  onStartCounting: () => void;
}

const CAMPAIGN_ACTIONS: {
  id: CampaignActionType;
  label: string;
  costCr: number;
  capCost: number;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'rally', label: 'Public Rally', costCr: 6, capCost: 5, desc: 'Boosts division & target district support across all seats.', icon: Megaphone },
  { id: 'constituency_visit', label: 'Constituency Visit', costCr: 2.5, capCost: 3, desc: 'High-impact local swing in the selected constituency.', icon: MapPin },
  { id: 'press_conference', label: 'Press Conference', costCr: 1.5, capCost: 2, desc: 'Raises statewide media visibility & credibility.', icon: Newspaper },
  { id: 'manifesto_push', label: 'Manifesto Rollout', costCr: 4, capCost: 4, desc: 'Distributes manifesto commitments to all districts.', icon: FileText },
  { id: 'media_ads', label: 'Statewide Media Ads', costCr: 10, capCost: 2, desc: 'Broadcasts TV & print campaigns across Maharashtra.', icon: Tv },
  { id: 'tv_debate', label: 'Televised Debate', costCr: 1, capCost: 4, desc: 'Sharpens leadership narrative against rival fronts.', icon: Tv },
  { id: 'public_outreach', label: 'Public Outreach', costCr: 3, capCost: 3, desc: 'Direct civic & agrarian dialogue in target district.', icon: Users },
  { id: 'development_promise', label: 'Development Charter', costCr: 5, capCost: 4, desc: 'Targeted infra/water pledge for key constituency.', icon: FileText },
];

export const CampaignPanel: React.FC<CampaignPanelProps> = ({
  state,
  onExecuteAction,
  onAdvanceWeek,
  onStartCounting,
}) => {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId) || state.parties[0];
  const [targetDistrictId, setTargetDistrictId] = useState(state.selectedDistrictId || 'pune');
  const seatsList = state.electionMode === 'municipal' ? state.municipalWards : state.constituencies;
  const districtSeats =
    state.electionMode === 'municipal'
      ? seatsList.slice(0, 40)
      : seatsList.filter((s) => s.districtId === targetDistrictId);
  const [targetConstituencyId, setTargetConstituencyId] = useState(districtSeats[0]?.id || '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Election Campaign Strategy Room</h2>
          <p className="text-xs text-slate-400">
            Week <span className="font-mono text-amber-400">{state.currentWeek}</span> / {state.totalCampaignWeeks} ·
            Treasury: <span className="font-mono text-emerald-400">₹{playerParty.fundsCr} Cr</span> ·
            Political Capital: <span className="font-mono text-sky-400">{state.politicalCapital}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onAdvanceWeek}
            disabled={state.currentWeek >= state.totalCampaignWeeks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Advance Week (+Funds &amp; Capital)</span>
          </button>

          <button
            onClick={onStartCounting}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <span>Proceed to Counting Day</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Target Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Target District</label>
          <select
            value={targetDistrictId}
            onChange={(e) => {
              const nid = e.target.value;
              setTargetDistrictId(nid);
              const first = seatsList.find((s) => s.districtId === nid);
              if (first) setTargetConstituencyId(first.id);
            }}
            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
          >
            {MAHARASHTRA_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.assemblySeats} MLA)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Target Constituency / Ward</label>
          <select
            value={targetConstituencyId}
            onChange={(e) => setTargetConstituencyId(e.target.value)}
            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
          >
            {districtSeats.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.number} {s.name} ({s.keyIssue})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Campaign Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {CAMPAIGN_ACTIONS.map((act) => {
          const Icon = act.icon;
          const canAfford =
            state.difficulty === 'sandbox' ||
            (playerParty.fundsCr >= act.costCr && state.politicalCapital >= act.capCost);
          return (
            <button
              key={act.id}
              onClick={() => onExecuteAction(act.id, targetDistrictId, targetConstituencyId)}
              disabled={!canAfford}
              className="text-left bg-slate-900/80 hover:bg-slate-800 disabled:opacity-45 border border-slate-800 hover:border-amber-500/60 rounded-lg p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{act.label}</span>
                  <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{act.desc}</p>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-slate-800/80">
                <span className="text-emerald-400">₹{act.costCr} Cr</span>
                <span className="text-sky-400">{act.capCost} Capital</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Campaign Activity Log */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div className="text-xs font-semibold text-slate-200 mb-2">Recent Campaign Operations</div>
        {state.campaignLogs.length === 0 ? (
          <div className="text-xs text-slate-500">No campaign actions executed yet. Launch a rally or visit a constituency above.</div>
        ) : (
          <div className="space-y-1 max-h-28 overflow-y-auto">
            {state.campaignLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="text-xs text-slate-300 flex items-center justify-between gap-2">
                <span className="truncate">
                  <span className="font-mono text-amber-400">W{log.week}</span> · {log.summary}
                </span>
                <span className="font-mono text-[11px] text-emerald-400 shrink-0">+{log.impactPct}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

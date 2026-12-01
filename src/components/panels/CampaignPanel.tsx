import React, { useState } from 'react';
import {
  Megaphone,
  MapPin,
  Tv,
  Newspaper,
  FileText,
  Users,
  ArrowRight,
  Calendar,
  Building,
  Truck,
  Share2,
  Signpost,
} from 'lucide-react';
import { MAHARASHTRA_DISTRICTS } from '../../data/maharashtraMapData';
import { CAMPAIGN_ACTION_CATALOG } from '../../simulation/financeEngine';
import { CampaignActionType, GameState } from '../../types/game';

interface CampaignPanelProps {
  state: GameState;
  onExecuteAction: (
    action: CampaignActionType,
    districtId: string | null,
    constituencyId: string | null,
    candidateId?: string | null
  ) => void;
  onAdvanceWeek: () => void;
  onStartCounting: () => void;
}

const ACTION_ICONS: Record<CampaignActionType, React.FC<{ className?: string }>> = {
  rally: Megaphone,
  roadshow: Truck,
  party_office: Building,
  advertising: Tv,
  posters_banners: Signpost,
  social_media: Share2,
  public_meeting: Users,
  campaign_vehicles: Truck,
  staff_volunteers: Newspaper,
  manifesto_promo: FileText,
};

export const CampaignPanel: React.FC<CampaignPanelProps> = ({
  state,
  onExecuteAction,
  onAdvanceWeek,
  onStartCounting,
}) => {
  const dataset = state.elections[state.electionMode];
  const seatsList = dataset.constituencies;
  const [targetDistrictId, setTargetDistrictId] = useState(state.selectedDistrictId || 'pune');
  const districtSeats =
    state.electionMode === 'bmc' || state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council'
      ? seatsList.slice(0, 60)
      : seatsList.filter((s) => s.districtId === targetDistrictId);
  const [targetConstituencyId, setTargetConstituencyId] = useState(districtSeats[0]?.id || '');
  const [useCandidateBudget, setUseCandidateBudget] = useState(false);

  const playerCandidate = dataset.candidates.find(
    (c) => c.constituencyId === targetConstituencyId && c.partyId === state.playerPartyId && c.status !== 'withdrawn'
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Campaign Operations ({dataset.label})
          </h2>
          <p className="text-xs text-slate-400">
            Week <span className="font-mono text-amber-400">{state.currentWeek}</span> / {state.totalCampaignWeeks} ·
            Party Treasury: <span className="font-mono text-emerald-400">₹{state.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr</span> ·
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
            <span>Advance Week (+Capital)</span>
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900/75 border border-slate-800 rounded-lg p-3">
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
          <label className="block text-xs text-slate-400 mb-1">Target Seat / Ward</label>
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
        <div className="flex flex-col justify-end">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5">
            <input
              type="checkbox"
              checked={useCandidateBudget && Boolean(playerCandidate)}
              onChange={(e) => setUseCandidateBudget(e.target.checked)}
              disabled={!playerCandidate}
              className="accent-amber-500"
            />
            <span className="truncate">
              Spend from Candidate Budget{' '}
              {playerCandidate ? `(₹${(playerCandidate.allocatedBudgetCr - playerCandidate.spentCr).toFixed(2)} Cr left)` : '(None)'}
            </span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {CAMPAIGN_ACTION_CATALOG.map((act) => {
          const Icon = ACTION_ICONS[act.id] || MapPin;
          const canAfford =
            state.difficulty === 'sandbox' ||
            (state.politicalCapital >= act.capitalCost &&
              (useCandidateBudget && playerCandidate
                ? playerCandidate.allocatedBudgetCr - playerCandidate.spentCr >= Math.min(act.costCr, dataset.spendingCapPerCandidateCr)
                : state.campaignFinance.totalPartyTreasuryCr >= act.costCr));
          return (
            <button
              key={act.id}
              onClick={() =>
                onExecuteAction(
                  act.id,
                  targetDistrictId,
                  targetConstituencyId,
                  useCandidateBudget && playerCandidate ? playerCandidate.id : null
                )
              }
              disabled={!canAfford}
              className="text-left bg-slate-900/80 hover:bg-slate-800 disabled:opacity-45 border border-slate-800 hover:border-amber-500/60 rounded-lg p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{act.label}</span>
                  <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{act.description}</p>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-slate-800/80">
                <span className="text-emerald-400">
                  ₹{(useCandidateBudget && playerCandidate ? Math.min(act.costCr, dataset.spendingCapPerCandidateCr) : act.costCr).toFixed(2)} Cr
                </span>
                <span className="text-sky-400">{act.capitalCost} Cap</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-slate-900/75 border border-slate-800 rounded-lg p-3">
        <div className="text-xs font-semibold text-slate-200 mb-2">Recent Campaign Expenditure &amp; Operations</div>
        {state.campaignLogs.length === 0 ? (
          <div className="text-xs text-slate-500">No campaign actions executed yet.</div>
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

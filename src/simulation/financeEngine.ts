import {
  BankLoan,
  CampaignActionType,
  CampaignFinanceState,
  ElectionMode,
  GameState,
  PersonalAsset,
  PersonalFinanceState,
} from '../types/game';
import { MAHARASHTRA_DISTRICTS } from '../data/maharashtraMapData';

function cloneDeep<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export type AutoAllocationStrategy =
  | 'equal'
  | 'popularity'
  | 'winnability'
  | 'strategic'
  | 'close_contests'
  | 'custom_pct';

export interface AllocationPreviewRow {
  candidateId: string;
  candidateName: string;
  constituencyId: string;
  constituencyName: string;
  currentBudgetCr: number;
  addCr: number;
  newTotalCr: number;
  capCr: number;
}

export const CAMPAIGN_ACTION_CATALOG: {
  id: CampaignActionType;
  label: string;
  costCr: number;
  capitalCost: number;
  momentumGain: number;
  scope: 'constituency' | 'district' | 'statewide';
  description: string;
}[] = [
  { id: 'rally', label: 'Mega Public Rally', costCr: 1.8, capitalCost: 4, momentumGain: 6.5, scope: 'district', description: 'High-turnout district stage address boosting regional vote share.' },
  { id: 'roadshow', label: 'City Roadshow', costCr: 0.9, capitalCost: 3, momentumGain: 5.2, scope: 'constituency', description: 'Open-top vehicle convoy through key urban and taluka wards.' },
  { id: 'party_office', label: 'Party Office Operations', costCr: 0.5, capitalCost: 2, momentumGain: 3.4, scope: 'constituency', description: 'Booth-level war room setup, voter list management, and helpline.' },
  { id: 'advertising', label: 'Print & TV Advertising', costCr: 3.2, capitalCost: 2, momentumGain: 4.8, scope: 'statewide', description: 'Broad Maharashtra television, radio, and regional newspaper ads.' },
  { id: 'posters_banners', label: 'Posters & Banners', costCr: 0.35, capitalCost: 1, momentumGain: 2.9, scope: 'constituency', description: 'Local hoarding visibility and candidate symbol recall.' },
  { id: 'social_media', label: 'Digital & Social Media', costCr: 1.1, capitalCost: 2, momentumGain: 4.5, scope: 'statewide', description: 'Targeted reels, youth outreach, and regional policy explainers.' },
  { id: 'public_meeting', label: 'Townhall & Public Meeting', costCr: 0.45, capitalCost: 2, momentumGain: 4.0, scope: 'constituency', description: 'Direct farmer, trader, and citizen Q&A interactions.' },
  { id: 'campaign_vehicles', label: 'Campaign Vehicles & Vans', costCr: 0.75, capitalCost: 2, momentumGain: 3.8, scope: 'district', description: 'LED manifesto vans touring rural gram panchayats and markets.' },
  { id: 'staff_volunteers', label: 'Staff & Booth Volunteers', costCr: 0.6, capitalCost: 2, momentumGain: 4.4, scope: 'constituency', description: 'Door-to-door volunteer mobilization across polling booths.' },
  { id: 'manifesto_promo', label: 'Manifesto Promotion', costCr: 1.4, capitalCost: 3, momentumGain: 4.6, scope: 'statewide', description: 'Doorstep manifesto booklets highlighting water, jobs, and governance.' },
];

export function createInitialCampaignFinance(): CampaignFinanceState {
  return {
    totalPartyTreasuryCr: 250.0, // Total party campaign funds across Maharashtra (NOT per candidate)
    accounts: {
      assembly: { electionType: 'assembly', allocatedBudgetCr: 0, spentCr: 0 },
      lok_sabha: { electionType: 'lok_sabha', allocatedBudgetCr: 0, spentCr: 0 },
      bmc: { electionType: 'bmc', allocatedBudgetCr: 0, spentCr: 0 },
      municipal_corp: { electionType: 'municipal_corp', allocatedBudgetCr: 0, spentCr: 0 },
      municipal_council: { electionType: 'municipal_council', allocatedBudgetCr: 0, spentCr: 0 },
    },
    transactions: [
      {
        id: 'tx_init_treasury',
        timestamp: 'Day 1',
        electionType: 'assembly',
        category: 'Opening Party Election Treasury',
        amountCr: 250.0,
        type: 'transfer_in',
        note: 'Initial total party campaign corpus (₹250.00 Cr) ready for manual or automated allocation.',
      },
    ],
  };
}

export function createInitialPersonalFinance(initialBalanceCr = 12.5): PersonalFinanceState {
  return {
    balanceCr: Number(initialBalanceCr.toFixed(2)),
    monthlyIncomeCr: 0.28,
    monthlyExpensesCr: 0.14,
    creditScore: 765,
    assets: [
      { id: 'asset_home', name: 'Pune Civic Residence', category: 'Property', valueCr: 4.2, monthlyIncomeCr: 0.04 },
      { id: 'asset_agro', name: 'Baramati Agro-Processing Share', category: 'Business', valueCr: 3.6, monthlyIncomeCr: 0.12 },
    ],
    loans: [],
    transactions: [
      {
        id: 'ptx_init',
        dateLabel: 'Term Start',
        description: 'Opening Personal Net Liquid Account (strictly separated from Party Treasury)',
        amountCr: Number(initialBalanceCr.toFixed(2)),
        kind: 'income',
      },
    ],
  };
}

export function allocateBudgetToCandidate(
  state: GameState,
  electionType: ElectionMode,
  candidateId: string,
  amountCr: number
): { state: GameState; error?: string; message?: string } {
  if (!Number.isFinite(amountCr) || amountCr <= 0) {
    return { state, error: 'Allocation amount must be greater than ₹0.' };
  }
  const treasury = state.campaignFinance.totalPartyTreasuryCr;
  if (amountCr > treasury + 0.0001) {
    return {
      state,
      error: `Insufficient Party Treasury balance: requested ₹${amountCr.toFixed(2)} Cr, available ₹${treasury.toFixed(2)} Cr.`,
    };
  }

  const dataset = state.elections[electionType];
  const cand = dataset.candidates.find((c) => c.id === candidateId && c.status !== 'withdrawn');
  if (!cand) return { state, error: 'Active candidate not found in this election.' };

  const newTotal = Number((cand.allocatedBudgetCr + amountCr).toFixed(3));
  if (newTotal > dataset.spendingCapPerCandidateCr + 0.0001) {
    return {
      state,
      error: `Allocation rejected: ₹${newTotal.toFixed(2)} Cr exceeds the ₹${dataset.spendingCapPerCandidateCr.toFixed(2)} Cr candidate spending limit for ${dataset.label}.`,
    };
  }

  const next = cloneDeep(state);
  next.campaignFinance.totalPartyTreasuryCr = Number((next.campaignFinance.totalPartyTreasuryCr - amountCr).toFixed(3));
  next.campaignFinance.accounts[electionType].allocatedBudgetCr = Number(
    (next.campaignFinance.accounts[electionType].allocatedBudgetCr + amountCr).toFixed(3)
  );

  const targetCand = next.elections[electionType].candidates.find((c) => c.id === candidateId)!;
  targetCand.allocatedBudgetCr = newTotal;
  targetCand.visibilityBoost = Number((targetCand.visibilityBoost + amountCr * 6).toFixed(2));

  next.campaignFinance.transactions.unshift({
    id: `ctx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    timestamp: `Week ${next.currentWeek}`,
    electionType,
    candidateId: targetCand.id,
    candidateName: targetCand.name,
    constituencyName: targetCand.constituencyName,
    category: 'Candidate Budget Allocation',
    amountCr: Number(amountCr.toFixed(3)),
    type: 'allocation',
    note: `Allocated ₹${amountCr.toFixed(2)} Cr to ${targetCand.name} (${targetCand.constituencyName}).`,
  });

  return {
    state: next,
    message: `Allocated ₹${amountCr.toFixed(2)} Cr to ${targetCand.name}. Treasury remaining: ₹${next.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr.`,
  };
}

export function computeAutoAllocationPlan(
  state: GameState,
  electionType: ElectionMode,
  strategy: AutoAllocationStrategy,
  totalPoolCr: number,
  customSplitWeights?: Record<string, number>
): { plan: AllocationPreviewRow[]; totalPlannedCr: number; error?: string } {
  if (!Number.isFinite(totalPoolCr) || totalPoolCr <= 0) {
    return { plan: [], totalPlannedCr: 0, error: 'Total allocation pool must be greater than ₹0.' };
  }
  if (totalPoolCr > state.campaignFinance.totalPartyTreasuryCr + 0.0001) {
    return {
      plan: [],
      totalPlannedCr: 0,
      error: `Pool ₹${totalPoolCr.toFixed(2)} Cr exceeds Party Treasury ₹${state.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr.`,
    };
  }

  const dataset = state.elections[electionType];
  const playerCands = dataset.candidates.filter(
    (c) => c.partyId === state.playerPartyId && c.status !== 'withdrawn'
  );
  if (playerCands.length === 0) {
    return { plan: [], totalPlannedCr: 0, error: 'No active player party candidates in this election.' };
  }

  const cap = dataset.spendingCapPerCandidateCr;
  const seatMap = new Map(dataset.constituencies.map((s) => [s.id, s]));

  const scored = playerCands.map((c) => {
    const seat = seatMap.get(c.constituencyId);
    const supportEntries = seat ? Object.entries(seat.partySupport).sort((a, b) => b[1] - a[1]) : [];
    const mySup = seat?.partySupport[state.playerPartyId] || 30;
    const topOther = supportEntries.find(([pid]) => pid !== state.playerPartyId)?.[1] || 35;
    const marginGap = Math.abs(mySup - topOther);

    let weight = 1;
    if (strategy === 'equal') {
      weight = 1;
    } else if (strategy === 'popularity') {
      weight = Math.max(10, c.popularity);
    } else if (strategy === 'winnability') {
      weight = Math.max(5, mySup + c.popularity * 0.35);
    } else if (strategy === 'strategic') {
      const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === c.districtId);
      weight = (dist?.urbanShare || 0.5) * 30 + (mySup >= topOther - 8 ? 45 : 15);
    } else if (strategy === 'close_contests') {
      weight = Math.max(5, 45 - marginGap * 2);
    } else if (strategy === 'custom_pct' && customSplitWeights) {
      weight = Math.max(0, customSplitWeights[c.districtId] ?? customSplitWeights[c.constituencyId] ?? 1);
    }
    return { cand: c, weight };
  });

  const totalWeight = scored.reduce((s, r) => s + r.weight, 0) || scored.length;
  const plan: AllocationPreviewRow[] = [];
  let totalPlannedCr = 0;

  for (const row of scored) {
    const remainingCap = Math.max(0, cap - row.cand.allocatedBudgetCr);
    const rawShare = (row.weight / totalWeight) * totalPoolCr;
    const addCr = Number(Math.min(remainingCap, rawShare).toFixed(3));
    if (addCr > 0) {
      totalPlannedCr += addCr;
      plan.push({
        candidateId: row.cand.id,
        candidateName: row.cand.name,
        constituencyId: row.cand.constituencyId,
        constituencyName: row.cand.constituencyName,
        currentBudgetCr: row.cand.allocatedBudgetCr,
        addCr,
        newTotalCr: Number((row.cand.allocatedBudgetCr + addCr).toFixed(3)),
        capCr: cap,
      });
    }
  }

  return { plan, totalPlannedCr: Number(totalPlannedCr.toFixed(3)) };
}

export function applyAutoAllocationPlan(
  state: GameState,
  electionType: ElectionMode,
  plan: AllocationPreviewRow[],
  strategyLabel: string
): { state: GameState; error?: string; message?: string } {
  const totalAdd = Number(plan.reduce((s, r) => s + r.addCr, 0).toFixed(3));
  if (totalAdd <= 0) return { state, error: 'Nothing to allocate in preview plan.' };
  if (totalAdd > state.campaignFinance.totalPartyTreasuryCr + 0.001) {
    return { state, error: 'Planned total exceeds available Party Treasury.' };
  }

  const next = cloneDeep(state);
  const addMap = new Map(plan.map((p) => [p.candidateId, p.addCr]));
  next.elections[electionType].candidates.forEach((c) => {
    const add = addMap.get(c.id);
    if (add && add > 0) {
      c.allocatedBudgetCr = Number((c.allocatedBudgetCr + add).toFixed(3));
      c.visibilityBoost = Number((c.visibilityBoost + add * 6).toFixed(2));
    }
  });

  next.campaignFinance.totalPartyTreasuryCr = Number(
    Math.max(0, next.campaignFinance.totalPartyTreasuryCr - totalAdd).toFixed(3)
  );
  next.campaignFinance.accounts[electionType].allocatedBudgetCr = Number(
    (next.campaignFinance.accounts[electionType].allocatedBudgetCr + totalAdd).toFixed(3)
  );

  next.campaignFinance.transactions.unshift({
    id: `ctx_auto_${Date.now()}`,
    timestamp: `Week ${next.currentWeek}`,
    electionType,
    category: `Auto Allocation (${strategyLabel})`,
    amountCr: totalAdd,
    type: 'allocation',
    note: `Distributed ₹${totalAdd.toFixed(2)} Cr across ${plan.length} candidates via ${strategyLabel}.`,
  });

  return {
    state: next,
    message: `Auto-allocated ₹${totalAdd.toFixed(2)} Cr across ${plan.length} ${electionType} candidates.`,
  };
}

export function executeCampaignSpending(
  state: GameState,
  electionType: ElectionMode,
  action: CampaignActionType,
  targetDistrictId: string | null,
  targetConstituencyId: string | null,
  candidateId?: string | null
): { state: GameState; error?: string; message: string } {
  const cfg = CAMPAIGN_ACTION_CATALOG.find((a) => a.id === action) || CAMPAIGN_ACTION_CATALOG[0];
  const dataset = state.elections[electionType];
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
  if (!playerParty) return { state, error: 'Active party not found.', message: 'Active party not found.' };

  if (state.politicalCapital < cfg.capitalCost && state.difficulty !== 'sandbox') {
    return {
      state,
      error: `Insufficient Political Capital (needs ${cfg.capitalCost}).`,
      message: `Insufficient Political Capital (needs ${cfg.capitalCost}).`,
    };
  }

  const next = cloneDeep(state);
  const nextDataset = next.elections[electionType];

  // If candidate specified, prefer spending from candidate allocated budget
  if (candidateId) {
    const cand = nextDataset.candidates.find((c) => c.id === candidateId && c.status !== 'withdrawn');
    if (!cand) return { state, error: 'Candidate not found.', message: 'Candidate not found.' };
    const effectiveCost = Math.min(cfg.costCr, nextDataset.spendingCapPerCandidateCr);
    const availableCandBudget = Number((cand.allocatedBudgetCr - cand.spentCr).toFixed(3));
    if (availableCandBudget < effectiveCost && next.difficulty !== 'sandbox') {
      return {
        state,
        error: `${cand.name} has ₹${availableCandBudget.toFixed(2)} Cr unspent budget (requires ₹${effectiveCost.toFixed(2)} Cr). Allocate more budget first.`,
        message: 'Insufficient candidate budget.',
      };
    }
    if (next.difficulty !== 'sandbox') {
      cand.spentCr = Number((cand.spentCr + effectiveCost).toFixed(3));
      next.campaignFinance.accounts[electionType].spentCr = Number(
        (next.campaignFinance.accounts[electionType].spentCr + effectiveCost).toFixed(3)
      );
      next.politicalCapital = Math.max(0, next.politicalCapital - cfg.capitalCost);
    }
    cand.visibilityBoost = Number((cand.visibilityBoost + cfg.momentumGain * 0.7).toFixed(2));
    const seat = nextDataset.constituencies.find((s) => s.id === cand.constituencyId);
    if (seat) {
      seat.partySupport[playerParty.id] = Math.min(95, (seat.partySupport[playerParty.id] || 20) + cfg.momentumGain);
    }
    const msg = `${cand.name} ran ${cfg.label} in ${cand.constituencyName} (+${cfg.momentumGain.toFixed(1)}% visibility).`;
    next.campaignFinance.transactions.unshift({
      id: `ctx_sp_${Date.now()}`,
      timestamp: `Week ${next.currentWeek}`,
      electionType,
      candidateId: cand.id,
      candidateName: cand.name,
      constituencyName: cand.constituencyName,
      category: cfg.label,
      amountCr: effectiveCost,
      type: 'expenditure',
      note: msg,
    });
    next.campaignLogs.unshift({
      id: `log_${Date.now()}`,
      week: next.currentWeek,
      action,
      targetName: cand.constituencyName,
      summary: msg,
      impactPct: cfg.momentumGain,
      costCr: effectiveCost,
    });
    return { state: next, message: msg };
  }

  // Otherwise spend from Party Election Treasury (district or statewide campaign)
  if (next.campaignFinance.totalPartyTreasuryCr < cfg.costCr && next.difficulty !== 'sandbox') {
    return {
      state,
      error: `Insufficient Party Treasury (requires ₹${cfg.costCr.toFixed(2)} Cr, remaining ₹${next.campaignFinance.totalPartyTreasuryCr.toFixed(2)} Cr).`,
      message: 'Insufficient Party Treasury.',
    };
  }

  if (next.difficulty !== 'sandbox') {
    next.campaignFinance.totalPartyTreasuryCr = Number(
      (next.campaignFinance.totalPartyTreasuryCr - cfg.costCr).toFixed(3)
    );
    next.campaignFinance.accounts[electionType].spentCr = Number(
      (next.campaignFinance.accounts[electionType].spentCr + cfg.costCr).toFixed(3)
    );
    next.politicalCapital = Math.max(0, next.politicalCapital - cfg.capitalCost);
  }

  const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === targetDistrictId);
  let targetName = 'Maharashtra Statewide';

  if (targetConstituencyId && cfg.scope === 'constituency') {
    const seat = nextDataset.constituencies.find((s) => s.id === targetConstituencyId);
    if (seat) {
      targetName = seat.name;
      seat.partySupport[playerParty.id] = Math.min(95, (seat.partySupport[playerParty.id] || 20) + cfg.momentumGain);
    }
  } else if (dist && cfg.scope !== 'statewide') {
    targetName = dist.name;
    const nextParty = next.parties.find((p) => p.id === next.playerPartyId)!;
    nextParty.divisionStrength[dist.division] = Math.min(
      95,
      nextParty.divisionStrength[dist.division] + cfg.momentumGain * 0.45
    );
    nextDataset.constituencies.forEach((s) => {
      if (s.districtId === dist.id) {
        s.partySupport[playerParty.id] = Math.min(95, (s.partySupport[playerParty.id] || 20) + cfg.momentumGain);
      }
    });
  } else {
    const nextParty = next.parties.find((p) => p.id === next.playerPartyId)!;
    nextParty.credibility = Math.min(98, nextParty.credibility + 2.2);
    nextDataset.constituencies.forEach((s) => {
      s.partySupport[playerParty.id] = Math.min(95, (s.partySupport[playerParty.id] || 20) + cfg.momentumGain * 0.45);
    });
  }

  const summary = `${playerParty.shortName} executed ${cfg.label} in ${targetName} (+${cfg.momentumGain.toFixed(1)}% reach).`;
  next.campaignFinance.transactions.unshift({
    id: `ctx_st_${Date.now()}`,
    timestamp: `Week ${next.currentWeek}`,
    electionType,
    category: cfg.label,
    amountCr: cfg.costCr,
    type: 'expenditure',
    note: summary,
  });
  next.campaignLogs.unshift({
    id: `log_${Date.now()}`,
    week: next.currentWeek,
    action,
    targetName,
    summary,
    impactPct: cfg.momentumGain,
    costCr: cfg.costCr,
  });
  next.newsFeed.unshift({
    id: `news_camp_${Date.now()}`,
    timestampLabel: `Week ${next.currentWeek}`,
    channel: 'Rajneeti 24x7',
    headline: summary,
    category: 'election',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return { state: next, message: summary };
}

export function computeElectionFinancialReport(state: GameState, electionType: ElectionMode) {
  const dataset = state.elections[electionType];
  const playerCands = dataset.candidates.filter(
    (c) => c.partyId === state.playerPartyId && c.status !== 'withdrawn'
  );
  const totalAllocatedCr = Number(playerCands.reduce((s, c) => s + c.allocatedBudgetCr, 0).toFixed(2));
  const totalSpentCr = Number(
    (state.campaignFinance.accounts[electionType].spentCr || playerCands.reduce((s, c) => s + c.spentCr, 0)).toFixed(2)
  );
  const unspentCr = Number(Math.max(0, totalAllocatedCr - playerCands.reduce((s, c) => s + c.spentCr, 0)).toFixed(2));
  const seatsWon = dataset.constituencies.filter((s) => s.winnerPartyId === state.playerPartyId).length;
  const costPerSeatWonCr = seatsWon > 0 ? Number((totalSpentCr / seatsWon).toFixed(2)) : 0;

  return {
    electionLabel: dataset.label,
    candidateCount: playerCands.length,
    totalAllocatedCr,
    totalSpentCr,
    unspentCr,
    seatsWon,
    costPerSeatWonCr,
  };
}

// ================= STRICTLY SEPARATE PERSONAL FINANCE & BANK LOANS =================

export function calculateMonthlyEmiCr(
  principalCr: number,
  annualInterestRatePct: number,
  durationMonths: number
): { emiCr: number; totalInterestCr: number; totalRepaymentCr: number } {
  const r = annualInterestRatePct / 12 / 100;
  if (r <= 0) {
    const emiCr = Number((principalCr / durationMonths).toFixed(4));
    return { emiCr, totalInterestCr: 0, totalRepaymentCr: principalCr };
  }
  const factor = Math.pow(1 + r, durationMonths);
  const emiRaw = (principalCr * r * factor) / (factor - 1);
  const totalRepaymentCr = Number((emiRaw * durationMonths).toFixed(4));
  const totalInterestCr = Number(Math.max(0, totalRepaymentCr - principalCr).toFixed(4));
  return {
    emiCr: Number(emiRaw.toFixed(4)),
    totalInterestCr,
    totalRepaymentCr,
  };
}

export function applyForBankLoan(
  state: GameState,
  loanType: BankLoan['loanType'],
  principalCr: number,
  annualInterestRatePct: number,
  durationMonths: number
): { state: GameState; loan?: BankLoan; error?: string } {
  if (!Number.isFinite(principalCr) || principalCr <= 0) {
    return { state, error: 'Loan amount must be greater than ₹0.' };
  }
  if (durationMonths < 3 || durationMonths > 240) {
    return { state, error: 'Loan tenure must be between 3 and 240 months.' };
  }
  if (state.personalFinance.creditScore < 550) {
    return { state, error: 'Credit score below 550 — bank declined new loan application.' };
  }

  const next = cloneDeep(state);
  const { emiCr, totalInterestCr, totalRepaymentCr } = calculateMonthlyEmiCr(
    principalCr,
    annualInterestRatePct,
    durationMonths
  );

  const loan: BankLoan = {
    id: `loan_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    loanType,
    principalCr: Number(principalCr.toFixed(3)),
    annualInterestRatePct,
    durationMonths,
    monthlyEmiCr: emiCr,
    totalInterestCr,
    totalRepaymentCr,
    outstandingPrincipalCr: Number(principalCr.toFixed(4)),
    monthsPaid: 0,
    missedPayments: 0,
    nextPaymentLabel: 'Month 1 Due',
    status: 'active',
    repaymentHistory: [],
  };

  // Disbursal credits ONLY Personal Balance (never mixes with Party Treasury!)
  next.personalFinance.loans.unshift(loan);
  next.personalFinance.balanceCr = Number((next.personalFinance.balanceCr + principalCr).toFixed(4));
  next.personalFinance.transactions.unshift({
    id: `ptx_loan_${Date.now()}`,
    dateLabel: `Wk ${next.currentWeek}`,
    description: `${loanType} disbursed (₹${principalCr.toFixed(2)} Cr @ ${annualInterestRatePct}% p.a., EMI ₹${emiCr.toFixed(3)} Cr/mo)`,
    amountCr: principalCr,
    kind: 'loan_disbursal',
  });

  return { state: next, loan };
}

export function payLoanEmi(state: GameState, loanId: string): { state: GameState; error?: string; message?: string } {
  const loan = state.personalFinance.loans.find((l) => l.id === loanId);
  if (!loan) return { state, error: 'Loan account not found.' };
  if (loan.status === 'closed') return { state, error: 'Loan is already closed.' };

  const monthlyRate = loan.annualInterestRatePct / 12 / 100;
  const interestComp = Number((loan.outstandingPrincipalCr * monthlyRate).toFixed(4));
  const emiAmount = Math.min(loan.monthlyEmiCr, Number((loan.outstandingPrincipalCr + interestComp).toFixed(4)));
  const principalComp = Number(Math.max(0, Math.min(loan.outstandingPrincipalCr, emiAmount - interestComp)).toFixed(4));

  if (state.personalFinance.balanceCr < emiAmount) {
    return {
      state,
      error: `Insufficient Personal Balance (₹${state.personalFinance.balanceCr.toFixed(3)} Cr) to pay EMI of ₹${emiAmount.toFixed(3)} Cr.`,
    };
  }

  const next = cloneDeep(state);
  const targetLoan = next.personalFinance.loans.find((l) => l.id === loanId)!;
  next.personalFinance.balanceCr = Number((next.personalFinance.balanceCr - emiAmount).toFixed(4));
  targetLoan.outstandingPrincipalCr = Number(Math.max(0, targetLoan.outstandingPrincipalCr - principalComp).toFixed(4));
  targetLoan.monthsPaid += 1;
  targetLoan.nextPaymentLabel = targetLoan.outstandingPrincipalCr <= 0.001 ? 'Paid Off' : `Month ${targetLoan.monthsPaid + 1} Due`;
  if (targetLoan.outstandingPrincipalCr <= 0.001 || targetLoan.monthsPaid >= targetLoan.durationMonths) {
    targetLoan.outstandingPrincipalCr = 0;
    targetLoan.status = 'closed';
  } else {
    targetLoan.status = 'active';
  }

  targetLoan.repaymentHistory.unshift({
    id: `emi_${Date.now()}`,
    dateLabel: `Installment #${targetLoan.monthsPaid}`,
    emiPaidCr: emiAmount,
    principalComponentCr: principalComp,
    interestComponentCr: interestComp,
    remainingPrincipalCr: targetLoan.outstandingPrincipalCr,
    lateFeeCr: 0,
  });

  next.personalFinance.creditScore = Math.min(900, next.personalFinance.creditScore + 4);
  next.personalFinance.transactions.unshift({
    id: `ptx_emi_${Date.now()}`,
    dateLabel: `Inst #${targetLoan.monthsPaid}`,
    description: `EMI paid on ${targetLoan.loanType}: ₹${emiAmount.toFixed(3)} Cr (Principal ₹${principalComp.toFixed(3)} Cr + Interest ₹${interestComp.toFixed(3)} Cr)`,
    amountCr: -emiAmount,
    kind: 'loan_emi',
  });

  return {
    state: next,
    message: `Paid EMI #${targetLoan.monthsPaid} (₹${emiAmount.toFixed(3)} Cr). Remaining principal: ₹${targetLoan.outstandingPrincipalCr.toFixed(3)} Cr.`,
  };
}

export function missLoanPayment(state: GameState, loanId: string): { state: GameState; message: string } {
  const next = cloneDeep(state);
  const loan = next.personalFinance.loans.find((l) => l.id === loanId);
  if (!loan || loan.status === 'closed') return { state, message: 'No active loan.' };

  const lateFee = Number((loan.monthlyEmiCr * 0.05).toFixed(4));
  loan.missedPayments += 1;
  loan.outstandingPrincipalCr = Number((loan.outstandingPrincipalCr + lateFee).toFixed(4));
  loan.status = loan.missedPayments >= 2 ? 'default_warning' : 'active';
  next.personalFinance.creditScore = Math.max(300, next.personalFinance.creditScore - 28);

  loan.repaymentHistory.unshift({
    id: `miss_${Date.now()}`,
    dateLabel: `Missed #${loan.missedPayments}`,
    emiPaidCr: 0,
    principalComponentCr: 0,
    interestComponentCr: 0,
    remainingPrincipalCr: loan.outstandingPrincipalCr,
    lateFeeCr: lateFee,
  });

  const playerParty = next.parties.find((p) => p.id === next.playerPartyId);
  if (playerParty && loan.missedPayments >= 2) {
    playerParty.credibility = Math.max(15, playerParty.credibility - 4);
  }

  return {
    state: next,
    message: `Missed EMI on ${loan.loanType}: +₹${lateFee.toFixed(4)} Cr penalty, Credit Score dropped to ${next.personalFinance.creditScore}.`,
  };
}

export function precloseLoan(state: GameState, loanId: string): { state: GameState; error?: string; message?: string } {
  const loan = state.personalFinance.loans.find((l) => l.id === loanId);
  if (!loan || loan.status === 'closed') return { state, error: 'Loan not eligible for closure.' };
  if (state.personalFinance.balanceCr < loan.outstandingPrincipalCr) {
    return {
      state,
      error: `Personal balance (₹${state.personalFinance.balanceCr.toFixed(2)} Cr) is below payoff ₹${loan.outstandingPrincipalCr.toFixed(2)} Cr.`,
    };
  }
  const next = cloneDeep(state);
  const payoff = loan.outstandingPrincipalCr;
  next.personalFinance.balanceCr = Number((next.personalFinance.balanceCr - payoff).toFixed(4));
  const target = next.personalFinance.loans.find((l) => l.id === loanId)!;
  target.outstandingPrincipalCr = 0;
  target.status = 'closed';
  target.nextPaymentLabel = 'Closed Early';
  next.personalFinance.creditScore = Math.min(900, next.personalFinance.creditScore + 12);
  next.personalFinance.transactions.unshift({
    id: `ptx_close_${Date.now()}`,
    dateLabel: `Wk ${next.currentWeek}`,
    description: `Early closure of ${target.loanType}: ₹${payoff.toFixed(3)} Cr settled.`,
    amountCr: -payoff,
    kind: 'loan_emi',
  });
  return { state: next, message: `Loan closed! Settled ₹${payoff.toFixed(3)} Cr principal.` };
}

export function transferPersonalToParty(
  state: GameState,
  amountCr: number
): { state: GameState; error?: string; message?: string } {
  if (!Number.isFinite(amountCr) || amountCr <= 0) {
    return { state, error: 'Transfer amount must be positive.' };
  }
  if (state.personalFinance.balanceCr < amountCr) {
    return {
      state,
      error: `Insufficient Personal Fund (₹${state.personalFinance.balanceCr.toFixed(2)} Cr).`,
    };
  }
  const next = cloneDeep(state);
  next.personalFinance.balanceCr = Number((next.personalFinance.balanceCr - amountCr).toFixed(3));
  next.campaignFinance.totalPartyTreasuryCr = Number((next.campaignFinance.totalPartyTreasuryCr + amountCr).toFixed(3));
  next.personalFinance.transactions.unshift({
    id: `ptx_party_${Date.now()}`,
    dateLabel: `Wk ${next.currentWeek}`,
    description: `Voluntary disclosed contribution to Party Election Treasury`,
    amountCr: -amountCr,
    kind: 'party_contribution',
  });
  next.campaignFinance.transactions.unshift({
    id: `ctx_personal_${Date.now()}`,
    timestamp: `Week ${next.currentWeek}`,
    electionType: next.electionMode,
    category: 'Personal Contribution Transfer',
    amountCr,
    type: 'transfer_in',
    note: `Approved transfer of ₹${amountCr.toFixed(2)} Cr from Personal Balance to Party Election Treasury.`,
  });
  return {
    state: next,
    message: `Transferred ₹${amountCr.toFixed(2)} Cr from Personal Fund to Party Treasury.`,
  };
}

export function buyPersonalAsset(
  state: GameState,
  asset: Omit<PersonalAsset, 'id'>
): { state: GameState; error?: string; message?: string } {
  if (state.personalFinance.balanceCr < asset.valueCr) {
    return { state, error: `Insufficient Personal Balance (needs ₹${asset.valueCr.toFixed(2)} Cr).` };
  }
  const next = cloneDeep(state);
  next.personalFinance.balanceCr = Number((next.personalFinance.balanceCr - asset.valueCr).toFixed(3));
  next.personalFinance.monthlyIncomeCr = Number((next.personalFinance.monthlyIncomeCr + asset.monthlyIncomeCr).toFixed(3));
  next.personalFinance.assets.push({ ...asset, id: `asset_${Date.now()}` });
  next.personalFinance.transactions.unshift({
    id: `ptx_asset_${Date.now()}`,
    dateLabel: `Wk ${next.currentWeek}`,
    description: `Acquired ${asset.name} (${asset.category})`,
    amountCr: -asset.valueCr,
    kind: 'asset_buy',
  });
  return { state: next, message: `Purchased ${asset.name} for ₹${asset.valueCr.toFixed(2)} Cr.` };
}

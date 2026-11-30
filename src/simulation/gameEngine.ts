import {
  AllianceAgreement,
  AllianceProposal,
  CampaignActionType,
  Constituency,
  Difficulty,
  ElectionMode,
  GameState,
  NewsItem,
  PoliticalParty,
  Politician,
} from '../types/game';
import {
  GAME_SCENARIOS,
  INITIAL_CIVIC_DEPARTMENTS,
  INITIAL_MINISTRIES,
  INITIAL_STATE_PROJECTS,
  MUNICIPAL_CORPORATIONS,
  generateAssemblyConstituencies,
  generateLokSabhaConstituencies,
  generateMunicipalWards,
} from '../data/constituencies';
import { MAHARASHTRA_DISTRICTS } from '../data/maharashtraMapData';
import { INITIAL_PARTIES, createCustomPartyTemplate } from '../data/parties';
import { INITIAL_POLITICIANS } from '../data/politicians';

function cloneDeep<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export function getMajorityMark(mode: ElectionMode, totalSeats: number): number {
  return Math.floor(totalSeats / 2) + 1;
}

export function getActiveSeatsList(state: GameState): Constituency[] {
  if (state.electionMode === 'municipal') return state.municipalWards;
  return state.constituencies;
}

export function computeSeatTally(
  seats: Constituency[],
  parties: PoliticalParty[],
  includeLeading = false
): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const p of parties) tally[p.id] = 0;

  for (const seat of seats) {
    if (seat.status === 'declared' && seat.winnerPartyId) {
      tally[seat.winnerPartyId] = (tally[seat.winnerPartyId] || 0) + 1;
    } else if (includeLeading && seat.countedVotes > 0) {
      const sorted = [...seat.candidates].sort((a, b) => b.votes - a.votes);
      if (sorted[0] && sorted[0].votes > 0) {
        tally[sorted[0].partyId] = (tally[sorted[0].partyId] || 0) + 1;
      }
    }
  }
  return tally;
}

function resolveImmediateResults(
  seats: Constituency[],
  parties: PoliticalParty[],
  targetCounts?: Record<string, number>
): Constituency[] {
  // Used for starting scenarios like Hung Assembly, CM mode, or Opposition mode
  const updated = cloneDeep(seats);
  if (targetCounts) {
    // Distribute winners according to targetCounts roughly matching regional strength
    const remaining = { ...targetCounts };
    const partyIds = Object.keys(remaining);
    for (let i = 0; i < updated.length; i++) {
      const seat = updated[i];
      // Pick party with highest affinity that still needs seats
      const available = partyIds.filter((pid) => (remaining[pid] || 0) > 0);
      available.sort((a, b) => (seat.partySupport[b] || 0) - (seat.partySupport[a] || 0));
      const winnerPid = available[0] || parties[0].id;
      if (remaining[winnerPid] > 0) remaining[winnerPid]--;

      const totalCast = Math.round(seat.electorateSize * (seat.turnoutPct / 100));
      seat.totalVotesCast = totalCast;
      seat.countedVotes = totalCast;
      seat.countingRound = seat.maxRounds;
      seat.status = 'declared';
      seat.winnerPartyId = winnerPid;

      // Allocate plausible votes
      let sumWeight = 0;
      const weights = seat.candidates.map((c) => {
        const w = c.partyId === winnerPid ? (seat.partySupport[c.partyId] || 30) * 1.9 : seat.partySupport[c.partyId] || 15;
        sumWeight += w;
        return w;
      });
      seat.candidates.forEach((c, idx) => {
        c.votes = Math.round((weights[idx] / sumWeight) * totalCast);
      });
      seat.candidates.sort((a, b) => b.votes - a.votes);
      seat.winnerCandidateName = seat.candidates[0]?.name || 'Elected Member';
      seat.margin = Math.max(420, (seat.candidates[0]?.votes || 0) - (seat.candidates[1]?.votes || 0));
    }
    return updated;
  }

  for (const seat of updated) {
    const totalCast = Math.round(seat.electorateSize * (seat.turnoutPct / 100));
    seat.totalVotesCast = totalCast;
    seat.countedVotes = totalCast;
    seat.countingRound = seat.maxRounds;
    seat.status = 'declared';
    let sumWeight = 0;
    const weights = seat.candidates.map((c) => {
      const w = (seat.partySupport[c.partyId] || 20) + c.reputation * 0.2;
      sumWeight += w;
      return w;
    });
    seat.candidates.forEach((c, idx) => {
      c.votes = Math.round((weights[idx] / sumWeight) * totalCast);
    });
    seat.candidates.sort((a, b) => b.votes - a.votes);
    seat.winnerPartyId = seat.candidates[0]?.partyId || null;
    seat.winnerCandidateName = seat.candidates[0]?.name || null;
    seat.margin = (seat.candidates[0]?.votes || 0) - (seat.candidates[1]?.votes || 0);
  }
  return updated;
}

export function createInitialGameState(
  scenarioId: string,
  overrideDifficulty?: Difficulty,
  customElectionDate?: string
): GameState {
  const scenario = GAME_SCENARIOS.find((s) => s.id === scenarioId) || GAME_SCENARIOS[0];
  let parties = cloneDeep(INITIAL_PARTIES);
  const politicians = cloneDeep(INITIAL_POLITICIANS);

  let playerPartyId = scenario.playerPartyPresetId;
  if (playerPartyId === 'custom') {
    const custom = createCustomPartyTemplate();
    parties = [custom, ...parties];
    playerPartyId = custom.id;
  } else {
    parties = parties.map((p) => ({
      ...p,
      isPlayerParty: p.id === playerPartyId,
    }));
  }

  const difficulty = overrideDifficulty || scenario.difficulty;
  const electionMode: ElectionMode = scenario.electionMode;
  const municipalConfig = cloneDeep(MUNICIPAL_CORPORATIONS[0]);

  let constituencies =
    electionMode === 'lok_sabha'
      ? generateLokSabhaConstituencies(parties, politicians)
      : generateAssemblyConstituencies(parties, politicians);

  const municipalWards = generateMunicipalWards(municipalConfig, parties, politicians);

  const alliances: AllianceAgreement[] = [];
  let phase = scenario.startingPhase;
  let currentWeek = 1;
  const totalCampaignWeeks = scenario.id === 'scen_pre_assembly' ? 4 : 10;

  let stateGov: GameState['stateGov'] = {
    isFormed: false,
    cmId: null,
    cmPartyId: null,
    deputyCmIds: [],
    coalitionPartyIds: [],
    independentSupportCount: 0,
    rulingSeats: 0,
    oppositionSeats: 0,
    coalitionStability: 75,
    swornIn: false,
    year: 1,
    quarter: 1,
    stateTreasuryCr: 48500,
    developmentProgress: 28,
    publicSatisfaction: 62,
    oppositionStrength: 58,
    promisesFulfilled: 0,
    totalPromises: 5,
    ministries: cloneDeep(INITIAL_MINISTRIES),
    projects: cloneDeep(INITIAL_STATE_PROJECTS),
    lastSessionOutcome: 'Assembly newly convened following state mandate.',
  };

  const newsFeed: NewsItem[] = [
    {
      id: 'news_init_1',
      timestampLabel: 'Bulletin 01',
      channel: 'Rajneeti 24x7',
      headline: `Maharashtra political war rooms activate ahead of ${customElectionDate || scenario.electionDateLabel}.`,
      category: 'election',
    },
    {
      id: 'news_init_2',
      timestampLabel: 'Bulletin 02',
      channel: 'Mantralaya Wire',
      headline: 'Analysts watch Western Maharashtra sugar belt, Mumbai MMR & Vidarbha swing seats closely.',
      category: 'alliance',
    },
  ];

  // Scenario-specific setups
  if (scenario.id === 'scen_pre_assembly') {
    currentWeek = 7;
    alliances.push({
      id: 'all_mva',
      name: 'Maha Vikas Front',
      leadPartyId: 'ubt',
      memberPartyIds: ['ubt', 'inc', 'ncpsp'],
      seatAllocation: { ubt: 102, inc: 98, ncpsp: 88 },
      cmCandidatePartyId: null,
      cmCandidateName: 'Post-Poll Consensus',
      commonManifesto: ['Farm Debt Relief', 'Keep Mega Projects in Maharashtra', 'Caste & Welfare Survey'],
      ministrySharePromise: { ubt: 7, inc: 6, ncpsp: 5 },
      cohesion: 74,
      isActive: true,
    });
    constituencies = autoAssignAllianceSeats(constituencies, alliances[0]);
  } else if (scenario.id === 'scen_hung_assembly') {
    constituencies = resolveImmediateResults(constituencies, parties, {
      bjp: 76,
      inc: 54,
      ubt: 44,
      ncpsp: 38,
      shs: 34,
      ncp: 24,
      vba: 8,
      mns: 4,
      ind: 6,
    });
    newsFeed.unshift({
      id: 'news_hung',
      timestampLabel: 'Breaking',
      channel: 'Rajneeti 24x7',
      headline: 'HUNG ASSEMBLY: No party crosses 145-seat mark in Maharashtra 288-seat verdict; Mantralaya race wide open!',
      category: 'election',
    });
  } else if (scenario.id === 'scen_chief_minister') {
    constituencies = resolveImmediateResults(constituencies, parties, {
      bjp: 122,
      shs: 38,
      ncp: 22,
      inc: 42,
      ubt: 32,
      ncpsp: 22,
      mns: 4,
      vba: 3,
      ind: 3,
    });
    alliances.push({
      id: 'all_mahayuti',
      name: 'Maharashtra Vikas Yuti',
      leadPartyId: 'bjp',
      memberPartyIds: ['bjp', 'shs', 'ncp'],
      seatAllocation: { bjp: 150, shs: 80, ncp: 58 },
      cmCandidatePartyId: 'bjp',
      cmCandidateName: 'Devendra Fadnavis',
      commonManifesto: ['Samruddhi & Metro Expansion', 'Water Grid', 'Industrial Jobs'],
      ministrySharePromise: { bjp: 10, shs: 5, ncp: 3 },
      cohesion: 82,
      isActive: true,
    });
    const ministries = cloneDeep(INITIAL_MINISTRIES).map((m, idx) => {
      const coalition = ['bjp', 'shs', 'ncp'];
      const pid = coalition[idx % coalition.length];
      const pol = politicians.find((p) => p.partyId === pid) || politicians[0];
      return { ...m, partyId: pid, ministerId: pol.id };
    });
    stateGov = {
      ...stateGov,
      isFormed: true,
      cmId: 'pol_fadnavis',
      cmPartyId: 'bjp',
      deputyCmIds: ['pol_shinde', 'pol_ajit'],
      coalitionPartyIds: ['bjp', 'shs', 'ncp'],
      independentSupportCount: 3,
      rulingSeats: 185,
      oppositionSeats: 103,
      coalitionStability: 82,
      swornIn: true,
      ministries,
    };
  } else if (scenario.id === 'scen_opposition') {
    constituencies = resolveImmediateResults(constituencies, parties, {
      bjp: 94,
      shs: 34,
      ncp: 23,
      inc: 58,
      ubt: 40,
      ncpsp: 28,
      vba: 5,
      mns: 3,
      ind: 3,
    });
    const ministries = cloneDeep(INITIAL_MINISTRIES).map((m, idx) => {
      const coalition = ['bjp', 'shs', 'ncp'];
      const pid = coalition[idx % coalition.length];
      const pol = politicians.find((p) => p.partyId === pid) || politicians[0];
      return { ...m, partyId: pid, ministerId: pol.id };
    });
    stateGov = {
      ...stateGov,
      isFormed: true,
      cmId: 'pol_fadnavis',
      cmPartyId: 'bjp',
      deputyCmIds: ['pol_shinde'],
      coalitionPartyIds: ['bjp', 'shs', 'ncp'],
      independentSupportCount: 0,
      rulingSeats: 151,
      oppositionSeats: 137,
      coalitionStability: 64,
      swornIn: true,
      oppositionStrength: 74,
      publicSatisfaction: 54,
      ministries,
      lastSessionOutcome: 'Slim 151-seat treasury bench faces aggressive Opposition scrutiny.',
    };
  }

  return {
    version: 1,
    scenarioId: scenario.id,
    difficulty,
    phase,
    electionMode,
    scene3D: electionMode === 'municipal' ? 'bmc' : phase === 'governance' ? 'mantralaya' : 'map',
    electionDateLabel: customElectionDate || scenario.electionDateLabel,
    currentWeek,
    totalCampaignWeeks,
    politicalCapital: difficulty === 'sandbox' ? 100 : difficulty === 'realistic' ? 60 : 40,
    selectedDistrictId: electionMode === 'municipal' ? 'mumbai_suburban' : 'pune',
    selectedConstituencyId: null,
    playerPartyId,
    parties,
    politicians,
    alliances,
    constituencies,
    municipalConfig,
    municipalWards,
    municipalGov: {
      corporationId: municipalConfig.id,
      mayorId: null,
      mayorPartyId: null,
      deputyMayorId: null,
      deputyMayorPartyId: null,
      standingCommitteeChairPartyId: null,
      rulingCoalitionPartyIds: [],
      corporatorTally: {},
      mayorVoteSummary: null,
      civicDepartments: cloneDeep(INITIAL_CIVIC_DEPARTMENTS),
      civicMetrics: {
        roads: 56,
        waterSupply: 64,
        sanitation: 60,
        transport: 66,
        housing: 52,
      },
    },
    stateGov,
    campaignLogs: [],
    newsFeed,
    electionHistory: [
      {
        id: 'hist_prev',
        year: 2019,
        mode: 'assembly',
        winnerPartyId: 'bjp',
        seatTally: { bjp: 105, shs: 56, ncp: 54, inc: 44, ind: 29 },
        totalSeats: 288,
        cmOrMayorName: 'Previous Legislative Assembly',
      },
    ],
    countingSpeed: 'live',
    isCountingActive: false,
    countingRoundGlobal: 0,
    soundMuted: false,
  };
}

export function evaluateAllianceProposal(
  state: GameState,
  proposal: AllianceProposal
): {
  accepted: boolean;
  reason: string;
  counterSeats: number;
  counterMinistries: number;
} {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
  const targetParty = state.parties.find((p) => p.id === proposal.targetPartyId);
  if (!playerParty || !targetParty) {
    return { accepted: false, reason: 'Party not found.', counterSeats: 0, counterMinistries: 0 };
  }

  const totalSeats = state.electionMode === 'lok_sabha' ? 48 : 288;
  const playerAvg =
    Object.values(playerParty.divisionStrength).reduce((a, b) => a + b, 0) / 6 +
    playerParty.credibility * 0.25;
  const targetAvg =
    Object.values(targetParty.divisionStrength).reduce((a, b) => a + b, 0) / 6 +
    targetParty.credibility * 0.25;

  const strengthRatio = targetAvg / Math.max(1, playerAvg + targetAvg);
  const fairSeats = Math.max(
    state.electionMode === 'lok_sabha' ? 4 : 24,
    Math.round(totalSeats * Math.min(0.68, Math.max(0.16, strengthRatio)))
  );
  const fairMinistries = Math.max(2, Math.round(18 * strengthRatio * 0.9));

  // Ideological friction check
  const ideologicalMismatch =
    (playerParty.ideology === 'Right-Wing Nationalist' && targetParty.ideology === 'Social Justice & Bahujan') ||
    (playerParty.ideology === 'Social Justice & Bahujan' && targetParty.ideology === 'Right-Wing Nationalist');

  const difficultyPenalty = state.difficulty === 'hardball' ? 1.08 : state.difficulty === 'sandbox' ? 0.75 : 1.0;
  const requiredSeats = Math.round(fairSeats * difficultyPenalty * (ideologicalMismatch ? 1.15 : 1.0));

  if (proposal.proposedSeatsForTarget < requiredSeats * 0.85) {
    return {
      accepted: false,
      reason: `${targetParty.shortName} rejected the proposal: their regional base in Maharashtra warrants at least ${requiredSeats} seats rather than ${proposal.proposedSeatsForTarget}.`,
      counterSeats: requiredSeats,
      counterMinistries: fairMinistries,
    };
  }

  if (
    proposal.cmFormula === 'player_party' &&
    targetAvg > playerAvg * 1.18 &&
    proposal.proposedMinistriesForTarget < fairMinistries + 2
  ) {
    return {
      accepted: false,
      reason: `${targetParty.shortName} declined locking the CM post for ${playerParty.shortName} unless offered at least ${fairMinistries + 2} cabinet berths or a post-poll CM formula.`,
      counterSeats: Math.max(proposal.proposedSeatsForTarget, requiredSeats),
      counterMinistries: fairMinistries + 2,
    };
  }

  if (ideologicalMismatch && proposal.commonPromises.length < 2) {
    return {
      accepted: false,
      reason: `${targetParty.shortName} requires at least 2 shared Common Minimum Programme commitments to bridge ideological differences.`,
      counterSeats: requiredSeats,
      counterMinistries: fairMinistries,
    };
  }

  return {
    accepted: true,
    reason: `${targetParty.shortName} leadership accepted the ${proposal.proposedSeatsForTarget}-seat alliance pact and common manifesto.`,
    counterSeats: proposal.proposedSeatsForTarget,
    counterMinistries: proposal.proposedMinistriesForTarget,
  };
}

export function autoAssignAllianceSeats(
  seats: Constituency[],
  alliance: AllianceAgreement
): Constituency[] {
  const members = alliance.memberPartyIds;
  const quotas: Record<string, number> = { ...alliance.seatAllocation };
  const remaining: Record<string, number> = {};
  for (const m of members) remaining[m] = quotas[m] || Math.floor(seats.length / members.length);

  return seats.map((seat) => {
    const sortedMembers = [...members].sort((a, b) => {
      const remA = remaining[a] > 0 ? 1 : 0;
      const remB = remaining[b] > 0 ? 1 : 0;
      if (remA !== remB) return remB - remA;
      return (seat.partySupport[b] || 0) - (seat.partySupport[a] || 0);
    });
    const chosen = sortedMembers[0] || members[0];
    if (remaining[chosen] > 0) remaining[chosen]--;
    return { ...seat, assignedPartyId: chosen };
  });
}

export function applyCampaignAction(
  state: GameState,
  action: CampaignActionType,
  targetDistrictId: string | null,
  targetConstituencyId: string | null
): { state: GameState; message: string; error?: string } {
  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
  if (!playerParty) return { state, message: 'No active party', error: 'No active party' };

  const costs: Record<CampaignActionType, { cr: number; cap: number; baseGain: number; label: string }> = {
    rally: { cr: 6, cap: 5, baseGain: 6.5, label: 'Mega Public Rally' },
    constituency_visit: { cr: 2.5, cap: 3, baseGain: 9.0, label: 'Constituency Door-to-Door Visit' },
    press_conference: { cr: 1.5, cap: 2, baseGain: 3.5, label: 'Mumbai Press Conference' },
    manifesto_push: { cr: 4, cap: 4, baseGain: 4.2, label: 'Manifesto & Vision Broadcast' },
    media_ads: { cr: 10, cap: 2, baseGain: 5.0, label: 'Statewide Media Campaign' },
    tv_debate: { cr: 1, cap: 4, baseGain: 4.5, label: 'Prime-Time TV Debate' },
    public_outreach: { cr: 3, cap: 3, baseGain: 5.5, label: 'Civic & Farmer Outreach' },
    development_promise: { cr: 5, cap: 4, baseGain: 7.0, label: 'Regional Development Charter' },
  };

  const cfg = costs[action];
  if (playerParty.fundsCr < cfg.cr && state.difficulty !== 'sandbox') {
    return {
      state,
      message: `Insufficient party funds (requires ₹${cfg.cr} Cr).`,
      error: `Insufficient party funds (requires ₹${cfg.cr} Cr).`,
    };
  }
  if (state.politicalCapital < cfg.cap && state.difficulty !== 'sandbox') {
    return {
      state,
      message: `Insufficient Political Capital (requires ${cfg.cap}).`,
      error: `Insufficient Political Capital (requires ${cfg.cap}).`,
    };
  }

  const next = cloneDeep(state);
  const pParty = next.parties.find((p) => p.id === next.playerPartyId)!;
  if (next.difficulty !== 'sandbox') {
    pParty.fundsCr = Number((pParty.fundsCr - cfg.cr).toFixed(1));
    next.politicalCapital = Math.max(0, next.politicalCapital - cfg.cap);
  }

  const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === targetDistrictId);
  const seatsList = next.electionMode === 'municipal' ? next.municipalWards : next.constituencies;

  let targetName = 'All Maharashtra';
  if (targetConstituencyId && (action === 'constituency_visit' || action === 'development_promise')) {
    const seat = seatsList.find((s) => s.id === targetConstituencyId);
    if (seat) {
      targetName = seat.name;
      seat.partySupport[pParty.id] = Math.min(95, (seat.partySupport[pParty.id] || 20) + cfg.baseGain);
    }
  } else if (
    dist &&
    (action === 'rally' || action === 'public_outreach' || action === 'development_promise' || action === 'constituency_visit')
  ) {
    targetName = dist.name;
    pParty.divisionStrength[dist.division] = Math.min(95, pParty.divisionStrength[dist.division] + cfg.baseGain * 0.45);
    seatsList.forEach((s) => {
      if (s.districtId === dist.id) {
        s.partySupport[pParty.id] = Math.min(95, (s.partySupport[pParty.id] || 20) + cfg.baseGain);
      }
    });
  } else {
    // Statewide media/debate/manifesto boost
    pParty.credibility = Math.min(98, pParty.credibility + 2.5);
    seatsList.forEach((s) => {
      s.partySupport[pParty.id] = Math.min(95, (s.partySupport[pParty.id] || 20) + cfg.baseGain * 0.48);
    });
  }

  // Opponent parties also adapt lightly each action
  next.parties.forEach((op) => {
    if (op.id !== pParty.id && op.id !== 'ind') {
      const randSeat = seatsList[Math.floor(Math.random() * seatsList.length)];
      if (randSeat) {
        randSeat.partySupport[op.id] = Math.min(92, (randSeat.partySupport[op.id] || 25) + 1.5);
      }
    }
  });

  const summary = `${pParty.shortName} held a ${cfg.label} in ${targetName} (+${cfg.baseGain.toFixed(1)}% momentum).`;
  next.campaignLogs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    week: next.currentWeek,
    action,
    targetName,
    summary,
    impactPct: cfg.baseGain,
    costCr: cfg.cr,
  });

  next.newsFeed.unshift({
    id: `news_${Date.now()}`,
    timestampLabel: `Week ${next.currentWeek}`,
    channel: 'Rajneeti 24x7',
    headline: summary,
    category: 'election',
  });
  next.newsFeed = next.newsFeed.slice(0, 24);

  return { state: next, message: summary };
}

export function advanceCampaignWeek(state: GameState): GameState {
  const next = cloneDeep(state);
  next.currentWeek = Math.min(next.totalCampaignWeeks, next.currentWeek + 1);
  next.politicalCapital = Math.min(100, next.politicalCapital + 14);
  const pParty = next.parties.find((p) => p.id === next.playerPartyId);
  if (pParty) {
    pParty.fundsCr = Number((pParty.fundsCr + 12 + pParty.organizationStrength * 0.15).toFixed(1));
  }
  next.newsFeed.unshift({
    id: `news_wk_${next.currentWeek}_${Date.now()}`,
    timestampLabel: `Week ${next.currentWeek}`,
    channel: 'Maharashtra Herald',
    headline:
      next.currentWeek >= next.totalCampaignWeeks
        ? 'Campaign silence period begins — Maharashtra prepares for EVM polling and counting!'
        : `Campaign enters Week ${next.currentWeek} of ${next.totalCampaignWeeks}; rival fronts intensify regional tours.`,
    category: 'election',
  });
  next.newsFeed = next.newsFeed.slice(0, 24);
  return next;
}

export function startCountingSimulation(state: GameState): GameState {
  const next = cloneDeep(state);
  const seats = next.electionMode === 'municipal' ? next.municipalWards : next.constituencies;

  // Build alliance vote transfer map
  const allianceByParty: Record<string, AllianceAgreement> = {};
  for (const a of next.alliances) {
    if (!a.isActive) continue;
    for (const m of a.memberPartyIds) allianceByParty[m] = a;
  }

  for (const seat of seats) {
    seat.totalVotesCast = Math.round(seat.electorateSize * (seat.turnoutPct / 100));
    seat.countedVotes = 0;
    seat.countingRound = 0;
    seat.winnerPartyId = null;
    seat.winnerCandidateName = null;
    seat.margin = 0;
    seat.status = 'counting';

    // Reset candidate votes & compute effective support with alliance transfer
    const assigned = seat.assignedPartyId;
    seat.candidates.forEach((c) => {
      c.votes = 0;
      const al = allianceByParty[c.partyId];
      if (al && assigned && al.memberPartyIds.includes(assigned) && c.partyId !== assigned) {
        // Partner yielded this seat in seat-sharing!
        c.reputation = 0;
      }
    });
  }

  next.phase = 'counting';
  next.isCountingActive = true;
  next.countingRoundGlobal = 0;
  next.scene3D = next.electionMode === 'municipal' ? 'bmc' : 'map';
  next.newsFeed.unshift({
    id: `news_count_start_${Date.now()}`,
    timestampLabel: 'Counting Live',
    channel: 'Rajneeti 24x7',
    headline:
      next.electionMode === 'municipal'
        ? `SIMULATED COUNTING BEGINS: Counting underway across ${seats.length} ${next.municipalConfig.city} wards.`
        : `SIMULATED COUNTING BEGINS: Early postal trends arriving across ${seats.length} Maharashtra constituencies.`,
    category: 'election',
  });
  return next;
}

export function stepCountingRound(state: GameState): { state: GameState; newlyDeclared: string[] } {
  const next = cloneDeep(state);
  const seats = next.electionMode === 'municipal' ? next.municipalWards : next.constituencies;
  const newlyDeclared: string[] = [];

  const allianceByParty: Record<string, AllianceAgreement> = {};
  for (const a of next.alliances) {
    if (!a.isActive) continue;
    for (const m of a.memberPartyIds) allianceByParty[m] = a;
  }

  let anyStillCounting = false;

  for (const seat of seats) {
    if (seat.status === 'declared') continue;

    seat.countingRound += 1;
    const roundChunk = Math.ceil(seat.totalVotesCast / seat.maxRounds);
    const votesThisRound =
      seat.countingRound >= seat.maxRounds
        ? Math.max(0, seat.totalVotesCast - seat.countedVotes)
        : Math.min(roundChunk, seat.totalVotesCast - seat.countedVotes);

    const activeCandidates = seat.candidates.filter((c) => c.reputation > 0);
    let totalWeight = 0;
    const weights = activeCandidates.map((c) => {
      const party = next.parties.find((p) => p.id === c.partyId);
      let base = (seat.partySupport[c.partyId] || 15) + c.reputation * 0.22 + (party?.credibility || 50) * 0.12;

      // Add alliance vote transfer if this candidate is the alliance's designated seat-share nominee
      const al = allianceByParty[c.partyId];
      if (al && seat.assignedPartyId === c.partyId) {
        for (const allyId of al.memberPartyIds) {
          if (allyId !== c.partyId) {
            base += (seat.partySupport[allyId] || 15) * (0.45 + al.cohesion * 0.003);
          }
        }
      }

      // Round-by-round booth swing
      const swing = 0.78 + Math.random() * 0.44;
      const w = Math.max(1, base * swing);
      totalWeight += w;
      return w;
    });

    let distributed = 0;
    activeCandidates.forEach((c, idx) => {
      const add =
        idx === activeCandidates.length - 1
          ? Math.max(0, votesThisRound - distributed)
          : Math.round((weights[idx] / totalWeight) * votesThisRound);
      c.votes += add;
      distributed += add;
    });

    seat.countedVotes += votesThisRound;

    if (seat.countingRound >= seat.maxRounds || seat.countedVotes >= seat.totalVotesCast) {
      seat.status = 'declared';
      const sorted = [...seat.candidates].sort((a, b) => b.votes - a.votes);
      seat.winnerPartyId = sorted[0]?.partyId || null;
      seat.winnerCandidateName = sorted[0]?.name || null;
      seat.margin = Math.max(1, (sorted[0]?.votes || 0) - (sorted[1]?.votes || 0));
      newlyDeclared.push(seat.id);
    } else {
      anyStillCounting = true;
    }
  }

  next.countingRoundGlobal += 1;
  next.isCountingActive = anyStillCounting;

  if (!anyStillCounting) {
    const tally = computeSeatTally(seats, next.parties);
    const sortedParties = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const topParty = next.parties.find((p) => p.id === sortedParties[0]?.[0]);
    next.newsFeed.unshift({
      id: `news_final_${Date.now()}`,
      timestampLabel: 'Final Tally',
      channel: 'Rajneeti 24x7',
      headline: `ALL ${seats.length} SEATS DECLARED: ${topParty?.shortName || 'Leader'} emerges single-largest with ${sortedParties[0]?.[1] || 0} seats.`,
      category: 'election',
    });

    if (next.electionMode === 'municipal') {
      next.municipalGov.corporatorTally = tally;
    }
  }

  return { state: next, newlyDeclared };
}

export function completeCountingImmediately(state: GameState): GameState {
  let curr = state.phase === 'counting' ? state : startCountingSimulation(state);
  let safety = 0;
  while (curr.isCountingActive && safety < 20) {
    curr = stepCountingRound(curr).state;
    safety++;
  }
  return curr;
}

export function formStateGovernment(
  state: GameState,
  cmId: string,
  deputyCmIds: string[],
  coalitionPartyIds: string[],
  independentSupportCount: number
): { state: GameState; error?: string } {
  const tally = computeSeatTally(state.constituencies, state.parties);
  const coalitionSeats = coalitionPartyIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0) + independentSupportCount;

  if (coalitionSeats < 145) {
    return {
      state,
      error: `Coalition controls ${coalitionSeats} MLAs — requires at least 145 seats to prove majority on the Vidhan Bhavan floor.`,
    };
  }

  const cmPol = state.politicians.find((p) => p.id === cmId);
  if (!cmPol) return { state, error: 'Selected Chief Minister candidate not found.' };

  const next = cloneDeep(state);
  const largestCoalitionParty = [...coalitionPartyIds].sort((a, b) => (tally[b] || 0) - (tally[a] || 0))[0];
  const stabilityPenalty = cmPol.partyId !== largestCoalitionParty ? 12 : 0;

  next.stateGov = {
    ...next.stateGov,
    isFormed: true,
    cmId: cmPol.id,
    cmPartyId: cmPol.partyId,
    deputyCmIds,
    coalitionPartyIds,
    independentSupportCount,
    rulingSeats: coalitionSeats,
    oppositionSeats: 288 - coalitionSeats,
    coalitionStability: Math.max(45, 84 - stabilityPenalty - (coalitionPartyIds.length - 1) * 4),
    swornIn: true,
    year: 1,
    quarter: 1,
    lastSessionOutcome: `${cmPol.name} takes oath as Chief Minister of Maharashtra with ${coalitionSeats}-MLA floor backing.`,
  };

  next.phase = 'swearing_in';
  next.scene3D = 'mantralaya';
  next.electionHistory.unshift({
    id: `hist_${Date.now()}`,
    year: 2024 + next.electionHistory.length,
    mode: 'assembly',
    winnerPartyId: cmPol.partyId,
    seatTally: tally,
    totalSeats: 288,
    cmOrMayorName: cmPol.name,
  });

  next.newsFeed.unshift({
    id: `news_oath_${Date.now()}`,
    timestampLabel: 'Mantralaya',
    channel: 'Mantralaya Wire',
    headline: `SWEARING-IN CEREMONY: ${cmPol.name} sworn in as Chief Minister with ${coalitionSeats} MLAs supporting the coalition.`,
    category: 'governance',
  });

  return { state: next };
}

export function advanceGovernanceQuarter(state: GameState): GameState {
  const next = cloneDeep(state);
  const gov = next.stateGov;
  if (!gov.isFormed) return next;

  gov.quarter += 1;
  if (gov.quarter > 4) {
    gov.quarter = 1;
    gov.year += 1;
  }

  // Evaluate ministry performance & project advancement
  let avgPerf = 0;
  gov.ministries.forEach((m) => {
    const minister = next.politicians.find((p) => p.id === m.ministerId);
    const skill = minister ? minister.leadershipRating * 0.4 + minister.publicApproval * 0.35 : 42;
    const budgetBoost = Math.min(20, m.budgetCr / 2500);
    m.performance = Math.round(Math.min(98, Math.max(35, skill * 0.8 + budgetBoost)));
    m.publicApproval = Math.round(Math.min(96, m.publicApproval * 0.7 + m.performance * 0.3));
    m.projectProgress = Math.min(100, m.projectProgress + Math.round(m.performance * 0.14));
    avgPerf += m.performance;
  });
  avgPerf /= Math.max(1, gov.ministries.length);

  let activeProjectsCount = 0;
  gov.projects.forEach((pr) => {
    if (pr.status === 'active') {
      activeProjectsCount++;
      pr.progress = Math.min(100, pr.progress + 14);
      if (pr.progress >= 100) {
        pr.status = 'completed';
        gov.publicSatisfaction = Math.min(98, gov.publicSatisfaction + pr.impactApproval);
        gov.promisesFulfilled = Math.min(gov.totalPromises, gov.promisesFulfilled + 1);
      }
    }
  });

  // Fiscal update
  const revenueInflow = 14200 + Math.round(gov.developmentProgress * 85);
  const projectSpend = activeProjectsCount * 2100;
  gov.stateTreasuryCr = Math.max(0, gov.stateTreasuryCr + revenueInflow - projectSpend - 8500);
  gov.developmentProgress = Math.min(100, Math.round(gov.developmentProgress + avgPerf * 0.045));
  gov.publicSatisfaction = Math.round(
    Math.min(96, Math.max(22, gov.publicSatisfaction * 0.75 + avgPerf * 0.25 - (gov.oppositionStrength > 72 ? 3 : 0)))
  );

  // Opposition pressure & anti-defection simulation
  const eventRoll = Math.random();
  let headline = `Year ${gov.year} Q${gov.quarter}: Mantralaya reviews ₹${gov.stateTreasuryCr.toLocaleString()} Cr state treasury & ${activeProjectsCount} active projects.`;

  if (eventRoll < 0.22 && gov.coalitionStability < 68) {
    gov.coalitionStability = Math.max(30, gov.coalitionStability - 5);
    gov.oppositionStrength = Math.min(92, gov.oppositionStrength + 4);
    headline = `Vidhan Bhavan Session: Opposition stages walkout demanding drought & urban transit white paper; coalition stability dips to ${gov.coalitionStability}%.`;
  } else if (eventRoll > 0.82) {
    gov.publicSatisfaction = Math.min(95, gov.publicSatisfaction + 4);
    headline = `Cabinet approves accelerated industrial & water-grid milestone; state satisfaction rises to ${gov.publicSatisfaction}%.`;
  }

  gov.lastSessionOutcome = headline;
  next.politicalCapital = Math.min(100, next.politicalCapital + 12);
  next.newsFeed.unshift({
    id: `news_gov_${Date.now()}`,
    timestampLabel: `Yr ${gov.year} Q${gov.quarter}`,
    channel: 'Mantralaya Wire',
    headline,
    category: 'governance',
  });
  next.newsFeed = next.newsFeed.slice(0, 24);
  return next;
}

export function triggerNoConfidenceMotion(state: GameState): { state: GameState; passed: boolean; summary: string } {
  const next = cloneDeep(state);
  const gov = next.stateGov;
  const defectingSeats = gov.coalitionStability < 52 ? Math.round((60 - gov.coalitionStability) * 0.7) : 0;
  const effectiveRuling = gov.rulingSeats - defectingSeats;
  const passed = effectiveRuling < 145;

  if (passed) {
    gov.isFormed = false;
    gov.swornIn = false;
    gov.lastSessionOutcome = `NO-CONFIDENCE PASSED: Treasury fell to ${effectiveRuling} votes (below 145). Assembly open for new government formation or fresh polls.`;
    next.phase = 'government_formation';
    next.scene3D = 'assembly';
  } else {
    gov.coalitionStability = Math.min(92, gov.coalitionStability + 6);
    gov.lastSessionOutcome = `TRUST VOTE SURVIVED: Government defeated no-confidence motion ${effectiveRuling} to ${288 - effectiveRuling}.`;
  }

  next.newsFeed.unshift({
    id: `news_ncm_${Date.now()}`,
    timestampLabel: 'Vidhan Bhavan',
    channel: 'Rajneeti 24x7',
    headline: gov.lastSessionOutcome,
    category: 'opposition',
  });

  return { state: next, passed, summary: gov.lastSessionOutcome };
}

export function conductMunicipalMayorElection(
  state: GameState,
  mayorId: string,
  deputyMayorId: string,
  rulingPartyIds: string[]
): { state: GameState; elected: boolean; message: string } {
  const tally = computeSeatTally(state.municipalWards, state.parties);
  const majority = state.municipalConfig.majorityMark;
  const rulingVotes = rulingPartyIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0);
  const oppositionVotes = Math.max(0, state.municipalConfig.totalWards - rulingVotes);

  if (rulingVotes < majority) {
    return {
      state,
      elected: false,
      message: `Corporator coalition has ${rulingVotes} votes — needs ${majority} elected corporators in the ${state.municipalConfig.totalWards}-ward House to elect the Mayor.`,
    };
  }

  const mayorPol = state.politicians.find((p) => p.id === mayorId);
  const depPol = state.politicians.find((p) => p.id === deputyMayorId);

  const next = cloneDeep(state);
  next.municipalGov.mayorId = mayorId;
  next.municipalGov.mayorPartyId = mayorPol?.partyId || rulingPartyIds[0];
  next.municipalGov.deputyMayorId = deputyMayorId;
  next.municipalGov.deputyMayorPartyId = depPol?.partyId || rulingPartyIds[0];
  next.municipalGov.standingCommitteeChairPartyId = rulingPartyIds[0];
  next.municipalGov.rulingCoalitionPartyIds = rulingPartyIds;
  next.municipalGov.corporatorTally = tally;
  next.municipalGov.mayorVoteSummary = {
    rulingVotes,
    oppositionVotes,
    elected: true,
  };
  next.phase = 'municipal_governance';
  next.scene3D = 'bmc';

  next.electionHistory.unshift({
    id: `hist_bmc_${Date.now()}`,
    year: 2025,
    mode: 'municipal',
    corporationName: next.municipalConfig.name,
    winnerPartyId: next.municipalGov.mayorPartyId,
    seatTally: tally,
    totalSeats: next.municipalConfig.totalWards,
    cmOrMayorName: `${mayorPol?.name || 'Elected Mayor'} (Mayor)`,
  });

  const msg = `${mayorPol?.name || 'Nominee'} elected Mayor of ${next.municipalConfig.city} by ${rulingVotes}-${oppositionVotes} corporator House vote!`;
  next.newsFeed.unshift({
    id: `news_mayor_${Date.now()}`,
    timestampLabel: 'Civic House',
    channel: 'Civic Bulletin',
    headline: msg,
    category: 'bmc',
  });

  return { state: next, elected: true, message: msg };
}

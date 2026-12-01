import {
  AllianceAgreement,
  AllianceProposal,
  AntiDefectionCase,
  BillCategory,
  ElectionDataset,
  ElectionMode,
  GameState,
  LegislativeBill,
  MlaVoteRecord,
  Politician,
  RecruitmentOffer,
  RecruitmentRecord,
} from '../types/game';
import { computeDatasetTally, getEffectiveAssemblyTally } from './electionEngine';

function cloneDeep<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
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

  const dataset = state.elections[state.electionMode];
  const totalSeats = dataset.totalSeats;
  const playerAvg =
    Object.values(playerParty.divisionStrength).reduce((a, b) => a + b, 0) / 6 +
    playerParty.credibility * 0.25;
  const targetAvg =
    Object.values(targetParty.divisionStrength).reduce((a, b) => a + b, 0) / 6 +
    targetParty.credibility * 0.25;

  const strengthRatio = targetAvg / Math.max(1, playerAvg + targetAvg);
  const minFloor = Math.max(2, Math.round(totalSeats * 0.08));
  const fairSeats = Math.max(
    minFloor,
    Math.round(totalSeats * Math.min(0.68, Math.max(0.16, strengthRatio)))
  );
  const fairMinistries = Math.max(2, Math.round(18 * strengthRatio * 0.9));

  const ideologicalMismatch =
    (playerParty.ideology === 'Right-Wing Nationalist' && targetParty.ideology === 'Social Justice & Bahujan') ||
    (playerParty.ideology === 'Social Justice & Bahujan' && targetParty.ideology === 'Right-Wing Nationalist');

  const difficultyPenalty = state.difficulty === 'hardball' ? 1.08 : state.difficulty === 'sandbox' ? 0.75 : 1.0;
  const requiredSeats = Math.round(fairSeats * difficultyPenalty * (ideologicalMismatch ? 1.15 : 1.0));

  if (proposal.proposedSeatsForTarget < requiredSeats * 0.85) {
    return {
      accepted: false,
      reason: `${targetParty.shortName} rejected the seat-sharing offer: their regional base warrants at least ${requiredSeats} seats rather than ${proposal.proposedSeatsForTarget}.`,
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
  dataset: ElectionDataset,
  alliance: AllianceAgreement
): ElectionDataset {
  const next = cloneDeep(dataset);
  const members = alliance.memberPartyIds;
  const quotas: Record<string, number> = { ...alliance.seatAllocation };
  const remaining: Record<string, number> = {};
  for (const m of members) remaining[m] = quotas[m] || Math.floor(next.constituencies.length / members.length);

  next.constituencies = next.constituencies.map((seat) => {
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
  return next;
}

export function formStateGovernment(
  state: GameState,
  cmId: string,
  deputyCmIds: string[],
  coalitionPartyIds: string[],
  independentSupportCount: number,
  options?: { forceOverrideCmAgreement?: boolean }
): {
  state: GameState;
  error?: string;
  agreementBroken?: boolean;
} {
  const { tally } = getEffectiveAssemblyTally(state);
  const outsideSeats = state.stateGov.outsideSupportPartyIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0);
  const coalitionSeats =
    coalitionPartyIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0) +
    outsideSeats +
    independentSupportCount;

  if (coalitionSeats < 145) {
    return {
      state,
      error: `Coalition controls ${coalitionSeats} valid MLAs — requires at least 145 seats to prove majority on the Vidhan Bhavan floor.`,
    };
  }

  const cmPol = state.politicians.find((p) => p.id === cmId);
  if (!cmPol) return { state, error: 'Selected Chief Minister candidate not found.' };
  if (!coalitionPartyIds.includes(cmPol.partyId)) {
    return {
      state,
      error: `${cmPol.name}'s party (${cmPol.partyId.toUpperCase()}) is not part of the proposed ruling coalition.`,
    };
  }

  // Enforce Coalition Agreement CM clause
  const activeAlliance = state.alliances.find(
    (a) => a.isActive && a.memberPartyIds.some((m) => coalitionPartyIds.includes(m))
  );
  let agreementBroken = false;
  let effectiveCoalition = [...coalitionPartyIds];
  let stabilityPenalty = 0;

  if (
    activeAlliance &&
    activeAlliance.promisedCmPartyId &&
    activeAlliance.memberPartyIds.includes(activeAlliance.promisedCmPartyId) &&
    cmPol.partyId !== activeAlliance.promisedCmPartyId
  ) {
    const promisedParty = state.parties.find((p) => p.id === activeAlliance.promisedCmPartyId);
    if (!options?.forceOverrideCmAgreement) {
      return {
        state,
        error: `Coalition Agreement Breach: "${activeAlliance.name}" promised the CM post to ${promisedParty?.shortName || activeAlliance.promisedCmPartyId.toUpperCase()}. Either honor the agreement, renegotiate the alliance, or explicitly override (risking partner withdrawal).`,
      };
    }

    // Player deliberately broke the coalition CM agreement -> partner reacts!
    agreementBroken = true;
    stabilityPenalty = 28;
    effectiveCoalition = effectiveCoalition.filter((pid) => pid !== activeAlliance.promisedCmPartyId);
  }

  const next = cloneDeep(state);
  if (agreementBroken && activeAlliance) {
    const promisedPid = activeAlliance.promisedCmPartyId!;
    const al = next.alliances.find((a) => a.id === activeAlliance.id);
    if (al) {
      al.agreementBroken = true;
      al.cohesion = Math.max(15, al.cohesion - 42);
      al.partnerSatisfaction[promisedPid] = 15;
      al.partyTrust[promisedPid] = 18;
      al.memberPartyIds = al.memberPartyIds.filter((m) => m !== promisedPid);
      al.isActive = al.memberPartyIds.length > 1;
    }
    const pParty = next.parties.find((p) => p.id === next.playerPartyId);
    if (pParty) pParty.credibility = Math.max(20, pParty.credibility - 14);
  }

  const finalRulingSeats =
    effectiveCoalition.reduce((sum, pid) => sum + (tally[pid] || 0), 0) +
    outsideSeats +
    independentSupportCount;

  if (agreementBroken && finalRulingSeats < 145) {
    next.stateGov.governorInvited = true;
    next.stateGov.isFormed = false;
    next.stateGov.swornIn = false;
    next.stateGov.coalitionStability = 24;
    next.stateGov.lastSessionOutcome = `COALITION COLLAPSED OVER CM BREACH: Promised partner withdrew support, leaving ${finalRulingSeats} MLAs (< 145 majority).`;
    next.newsFeed.unshift({
      id: `news_breach_${Date.now()}`,
      timestampLabel: 'Mantralaya Crisis',
      channel: 'Rajneeti 24x7',
      headline: next.stateGov.lastSessionOutcome,
      category: 'alliance',
    });
    return {
      state: next,
      agreementBroken: true,
      error: next.stateGov.lastSessionOutcome,
    };
  }

  const largestCoalitionParty = [...effectiveCoalition].sort((a, b) => (tally[b] || 0) - (tally[a] || 0))[0];
  if (cmPol.partyId !== largestCoalitionParty) stabilityPenalty += 8;

  next.stateGov = {
    ...next.stateGov,
    isFormed: true,
    governorInvited: true,
    floorTestPassed: true,
    cmId: cmPol.id,
    cmPartyId: cmPol.partyId,
    deputyCmIds,
    coalitionPartyIds: effectiveCoalition,
    independentSupportCount,
    rulingSeats: finalRulingSeats,
    oppositionSeats: Math.max(0, 288 - finalRulingSeats),
    coalitionStability: Math.max(30, 84 - stabilityPenalty - (effectiveCoalition.length - 1) * 4),
    swornIn: true,
    year: 1,
    quarter: 1,
    lastSessionOutcome: `${cmPol.name} takes oath as Chief Minister of Maharashtra with ${finalRulingSeats}-MLA floor majority.`,
  };

  next.phase = 'swearing_in';
  next.scene3D = 'mantralaya';
  next.electionHistory.unshift({
    id: `hist_${Date.now()}`,
    year: 2026,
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
    headline: `SWEARING-IN: ${cmPol.name} sworn in as Chief Minister (${finalRulingSeats} MLAs).`,
    category: 'governance',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return { state: next, agreementBroken };
}

export function assignCabinetMinister(
  state: GameState,
  ministryId: string,
  politicianId: string | null
): { state: GameState; error?: string; warning?: string } {
  const next = cloneDeep(state);
  if (!politicianId) {
    next.stateGov.ministries = next.stateGov.ministries.map((m) =>
      m.id === ministryId ? { ...m, ministerId: null, partyId: null } : m
    );
    return { state: next };
  }

  const pol = next.politicians.find((p) => p.id === politicianId);
  if (!pol) return { state, error: 'Politician not found.' };

  if (
    next.stateGov.coalitionPartyIds.length > 0 &&
    !next.stateGov.coalitionPartyIds.includes(pol.partyId)
  ) {
    return {
      state,
      error: `${pol.name} (${pol.partyId.toUpperCase()}) is outside the ruling coalition. Bring their party into the coalition or recruit them first.`,
    };
  }

  next.stateGov.ministries = next.stateGov.ministries.map((m) =>
    m.id === ministryId ? { ...m, ministerId: pol.id, partyId: pol.partyId } : m
  );

  // Check coalition ministry share compliance
  let warning: string | undefined;
  const activeAl = next.alliances.find(
    (a) => a.isActive && a.memberPartyIds.includes(next.playerPartyId)
  );
  if (activeAl) {
    const countsByParty: Record<string, number> = {};
    next.stateGov.ministries.forEach((m) => {
      if (m.partyId) countsByParty[m.partyId] = (countsByParty[m.partyId] || 0) + 1;
    });
    for (const [pid, promised] of Object.entries(activeAl.ministrySharePromise)) {
      if (pid !== next.playerPartyId && (countsByParty[pid] || 0) < promised) {
        warning = `${pid.toUpperCase()} holds ${countsByParty[pid] || 0}/${promised} promised cabinet berths.`;
      }
    }
  }

  return { state: next, warning };
}

export function dismissOrResignMinister(
  state: GameState,
  ministryId: string,
  kind: 'resignation' | 'dismissal'
): GameState {
  const next = cloneDeep(state);
  const min = next.stateGov.ministries.find((m) => m.id === ministryId);
  if (!min || !min.ministerId) return state;
  const pol = next.politicians.find((p) => p.id === min.ministerId);
  if (pol) {
    pol.loyalty = Math.max(15, pol.loyalty - (kind === 'dismissal' ? 18 : 6));
    pol.trustInPlayer = Math.max(10, pol.trustInPlayer - (kind === 'dismissal' ? 22 : 8));
  }
  const msg = `${pol?.name || 'Minister'} stepped down from ${min.name} (${kind}).`;
  min.ministerId = null;
  min.partyId = null;
  next.stateGov.coalitionStability = Math.max(20, next.stateGov.coalitionStability - (kind === 'dismissal' ? 4 : 2));
  next.newsFeed.unshift({
    id: `news_min_${Date.now()}`,
    timestampLabel: `Yr ${next.stateGov.year} Q${next.stateGov.quarter}`,
    channel: 'Mantralaya Wire',
    headline: msg,
    category: 'governance',
  });
  return next;
}

// ================= POLITICAL RECRUITMENT & 10TH SCHEDULE ANTI-DEFECTION =================

export function evaluateRecruitmentApproach(
  state: GameState,
  politicianId: string,
  electionType: ElectionMode,
  constituencyId: string,
  offer: RecruitmentOffer
): { state: GameState; record: RecruitmentRecord; error?: string } {
  const pol = state.politicians.find((p) => p.id === politicianId);
  if (!pol) {
    throw new Error('Politician not found');
  }
  if (pol.partyId === state.playerPartyId) {
    return {
      state,
      record: {
        id: `rec_${Date.now()}`,
        timestamp: `Wk ${state.currentWeek}`,
        politicianId,
        politicianName: pol.name,
        fromPartyId: pol.partyId,
        electionType,
        constituencyId,
        offerSummary: offer.details,
        outcome: 'rejected',
        aiReason: 'Already a member of your party.',
      },
      error: `${pol.name} is already in your party.`,
    };
  }

  const playerParty = state.parties.find((p) => p.id === state.playerPartyId)!;
  const seat = state.elections[electionType].constituencies.find((c) => c.id === constituencyId);
  const devCost = offer.offerType === 'development_grant' ? 5 : 0;

  if (devCost > 0 && state.politicalNegotiationFundCr < devCost && state.difficulty !== 'sandbox') {
    return {
      state,
      record: {
        id: `rec_${Date.now()}`,
        timestamp: `Wk ${state.currentWeek}`,
        politicianId,
        politicianName: pol.name,
        fromPartyId: pol.partyId,
        electionType,
        constituencyId,
        offerSummary: offer.details,
        outcome: 'rejected',
        aiReason: `Insufficient Political Negotiation Fund (needs ₹${devCost} Cr).`,
      },
      error: `Insufficient Political Negotiation Fund (needs ₹${devCost} Cr).`,
    };
  }

  // Realistic AI evaluation combining loyalty, ambition, ideology compatibility, and offer strength
  const sameIdeology = pol.ideology === playerParty.ideology ? 14 : 0;
  let offerScore = 18;
  if (offer.offerType === 'deputy_cm') offerScore = 44;
  else if (offer.offerType === 'cabinet_ministry') offerScore = 36;
  else if (offer.offerType === 'party_leadership') offerScore = 30;
  else if (offer.offerType === 'outside_support') offerScore = 32;
  else if (offer.offerType === 'development_grant') offerScore = 28;
  else if (offer.offerType === 'future_ticket') offerScore = 24;

  const netPull =
    offerScore +
    pol.ambition * 0.32 +
    pol.trustInPlayer * 0.35 +
    sameIdeology +
    playerParty.credibility * 0.2 -
    pol.loyalty * 0.68 -
    (state.difficulty === 'hardball' ? 8 : 0);

  const next = cloneDeep(state);
  if (devCost > 0 && next.difficulty !== 'sandbox') {
    next.politicalNegotiationFundCr = Number((next.politicalNegotiationFundCr - devCost).toFixed(2));
  }

  let outcome: RecruitmentRecord['outcome'];
  let aiReason: string;
  let counterDemand: string | undefined;

  if (offer.offerType === 'outside_support' && netPull >= 8) {
    outcome = 'accepted_outside_support';
    aiReason = `${pol.name} agreed to extend issue-based Outside Floor Support without leaving their parent party (avoids 10th Schedule risk).`;
    if (pol.partyId === 'ind') {
      next.stateGov.independentSupportCount += 1;
    } else if (!next.stateGov.outsideSupportPartyIds.includes(pol.partyId)) {
      next.stateGov.outsideSupportPartyIds.push(pol.partyId);
    }
    const { tally } = getEffectiveAssemblyTally(next);
    next.stateGov.rulingSeats =
      next.stateGov.coalitionPartyIds.reduce((s, pid) => s + (tally[pid] || 0), 0) +
      next.stateGov.outsideSupportPartyIds.reduce((s, pid) => s + (tally[pid] || 0), 0) +
      next.stateGov.independentSupportCount;
  } else if (netPull >= 24) {
    outcome = 'accepted_join';
    aiReason = `${pol.name} accepted ${offer.offerType.replace('_', ' ')} and resigned from ${pol.partyId.toUpperCase()} to join ${playerParty.shortName}.`;

    const oldPartyId = pol.partyId;
    const nextPol = next.politicians.find((p) => p.id === pol.id)!;
    nextPol.partyId = playerParty.id;
    nextPol.trustInPlayer = Math.min(95, nextPol.trustInPlayer + 15);
    nextPol.loyalty = 68;

    // If they hold an elected seat in assembly/election, file a 10th Schedule case WITHOUT altering historical winnersDatabase votes!
    if (seat && seat.status === 'declared' && seat.winnerPartyId === oldPartyId) {
      const antiCase: AntiDefectionCase = {
        id: `def_${Date.now()}`,
        politicianId: pol.id,
        politicianName: pol.name,
        fromPartyId: oldPartyId,
        toPartyId: playerParty.id,
        electionType,
        constituencyId: seat.id,
        constituencyName: seat.name,
        changeKind: 'voluntary_switch',
        speakerStatus: 'pending_speaker',
        seatCountsForMajority: false,
        notes: 'Referred to Hon. Speaker under Tenth Schedule; seat cannot count for floor majority unless a valid 2/3rd merger is verified or a by-election is won.',
      };
      next.antiDefectionCases.unshift(antiCase);
    }
  } else if (netPull >= 4) {
    outcome = 'counter_offer';
    counterDemand = `Demands ${pol.ministerialAmbition || 'Cabinet Ministry'} berth & ₹150 Cr constituency development allocation.`;
    aiReason = `${pol.name} is open to talks but cited loyalty/voter accountability and issued a counter-offer.`;
  } else {
    outcome = 'rejected';
    aiReason = `${pol.name} declined (${pol.loyalty}% party loyalty & ideological distance outweigh the offer).`;
  }

  const record: RecruitmentRecord = {
    id: `rec_${Date.now()}`,
    timestamp: `Wk ${next.currentWeek}`,
    politicianId: pol.id,
    politicianName: pol.name,
    fromPartyId: pol.partyId,
    electionType,
    constituencyId,
    offerSummary: `${offer.offerType}: ${offer.details}`,
    outcome,
    aiReason,
    counterDemand,
  };

  next.recruitmentHistory.unshift(record);
  next.newsFeed.unshift({
    id: `news_rec_${Date.now()}`,
    timestampLabel: 'Political Desk',
    channel: 'Rajneeti 24x7',
    headline: `${pol.name} Talks (${record.outcome.replace(/_/g, ' ').toUpperCase()}): ${aiReason}`,
    category: 'defection',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return { state: next, record };
}

export function adjudicateAntiDefection(
  state: GameState,
  caseId: string,
  ruling: 'disqualified_by_election' | 'exempt_merger' | 'resigned_by_election'
): { state: GameState; message: string } {
  const next = cloneDeep(state);
  const c = next.antiDefectionCases.find((d) => d.id === caseId);
  if (!c) return { state, message: 'Anti-defection case not found.' };

  c.speakerStatus = ruling;
  c.seatCountsForMajority = ruling === 'exempt_merger';

  // Update Winners DB status cleanly (NEVER overwrite historical votes!)
  const winIdx = next.winnersDatabase.findIndex(
    (w) => w.electionType === c.electionType && w.constituencyId === c.constituencyId
  );
  if (winIdx >= 0 && (ruling === 'disqualified_by_election' || ruling === 'resigned_by_election')) {
    next.winnersDatabase[winIdx].status =
      ruling === 'resigned_by_election' ? 'vacated_by_resignation' : 'disqualified';
  }

  const { tally } = getEffectiveAssemblyTally(next);
  if (next.stateGov.isFormed) {
    next.stateGov.rulingSeats =
      next.stateGov.coalitionPartyIds.reduce((s, pid) => s + (tally[pid] || 0), 0) +
      next.stateGov.outsideSupportPartyIds.reduce((s, pid) => s + (tally[pid] || 0), 0) +
      next.stateGov.independentSupportCount;
    next.stateGov.oppositionSeats = Math.max(0, 288 - next.stateGov.rulingSeats);
  }

  const msg =
    ruling === 'exempt_merger'
      ? `Speaker ruled 2/3rd merger valid for ${c.constituencyName}; seat retained without disqualification.`
      : `Speaker declared ${c.constituencyName} VACANT under 10th Schedule (${ruling === 'resigned_by_election' ? 'Resignation' : 'Disqualification'}). By-election required!`;

  next.newsFeed.unshift({
    id: `news_spk_${Date.now()}`,
    timestampLabel: 'Speaker Ruling',
    channel: 'Mantralaya Wire',
    headline: msg,
    category: 'defection',
  });

  return { state: next, message: msg };
}

// ================= LEGISLATIVE ASSEMBLY (288 INDIVIDUAL MLA VOTES) & DELIMITATION =================

export function introduceLegislativeBill(
  state: GameState,
  title: string,
  category: BillCategory,
  summary: string,
  requiredThresholdType: LegislativeBill['requiredThresholdType'],
  whipIssued: boolean
): { state: GameState; bill: LegislativeBill } {
  const next = cloneDeep(state);
  const assembly = next.elections.assembly;
  const disqualifiedSet = new Set(
    next.antiDefectionCases
      .filter((c) => c.electionType === 'assembly' && (c.speakerStatus === 'disqualified_by_election' || c.speakerStatus === 'resigned_by_election'))
      .map((c) => c.constituencyId)
  );

  const rulingParties = new Set(
    next.stateGov.isFormed ? next.stateGov.coalitionPartyIds : [next.playerPartyId]
  );
  const outsideParties = new Set(next.stateGov.outsideSupportPartyIds);

  const mlaVotes: MlaVoteRecord[] = [];
  let votesYes = 0;
  let votesNo = 0;
  let abstentions = 0;
  let absences = 0;

  assembly.constituencies.forEach((seat, idx) => {
    const pid = seat.winnerPartyId || Object.entries(seat.partySupport).sort((a, b) => b[1] - a[1])[0]?.[0] || 'ind';
    const mlaName = seat.winnerCandidateName || `${pid.toUpperCase()} MLA #${seat.number}`;

    if (disqualifiedSet.has(seat.id)) {
      absences++;
      mlaVotes.push({
        constituencyId: seat.id,
        constituencyName: seat.name,
        mlaName: `${mlaName} (Vacant)`,
        partyId: pid,
        vote: 'ABSENT',
        rebelledWhip: false,
      });
      return;
    }

    const party = next.parties.find((p) => p.id === pid);
    const stability = next.stateGov.coalitionStability;
    const roll = ((seat.number * 37 + next.stateGov.quarter * 13 + idx) % 100) / 100;

    let vote: MlaVoteRecord['vote'];
    let rebelledWhip = false;

    if (rulingParties.has(pid)) {
      const rebelChance = (whipIssued ? 0.02 : 0.08) + (stability < 55 ? 0.08 : 0);
      if (roll < 0.03) {
        vote = 'ABSENT';
      } else if (roll < 0.03 + rebelChance) {
        vote = whipIssued ? 'ABSTAIN' : 'NO';
        rebelledWhip = whipIssued;
      } else {
        vote = 'YES';
      }
    } else if (outsideParties.has(pid)) {
      if (roll < 0.72) vote = 'YES';
      else if (roll < 0.88) vote = 'ABSTAIN';
      else vote = 'NO';
    } else if (pid === 'ind') {
      if (roll < 0.42) vote = 'YES';
      else if (roll < 0.65) vote = 'ABSTAIN';
      else vote = 'NO';
    } else {
      // Opposition MLAs
      const bipartisanship = category === 'Agriculture' || category === 'Healthcare' ? 0.14 : 0.04;
      if (roll < 0.04) vote = 'ABSENT';
      else if (roll < 0.04 + bipartisanship) vote = 'YES';
      else if (roll < 0.12 + bipartisanship) vote = 'ABSTAIN';
      else vote = 'NO';
    }

    if (vote === 'YES') votesYes++;
    else if (vote === 'NO') votesNo++;
    else if (vote === 'ABSTAIN') abstentions++;
    else absences++;

    mlaVotes.push({
      constituencyId: seat.id,
      constituencyName: seat.name,
      mlaName,
      partyId: pid,
      vote,
      rebelledWhip,
    });
  });

  const presentAndVoting = votesYes + votesNo;
  const passed =
    requiredThresholdType === 'simple_present'
      ? votesYes > votesNo && presentAndVoting > 0
      : requiredThresholdType === 'absolute_145'
        ? votesYes >= 145
        : votesYes >= 192;

  const bill: LegislativeBill = {
    id: `bill_${Date.now()}`,
    title: title.trim(),
    category,
    summary,
    requiredThresholdType,
    whipIssued,
    year: next.stateGov.year,
    quarter: next.stateGov.quarter,
    votesYes,
    votesNo,
    abstentions,
    absences,
    passed,
    mlaVotes,
  };

  next.legislativeBills.unshift(bill);

  // Policy effects on Maharashtra Economy & Voter Segments
  if (passed) {
    next.stateGov.promisesFulfilled = Math.min(next.stateGov.totalPromises, next.stateGov.promisesFulfilled + 1);
    next.stateGov.publicSatisfaction = Math.min(98, next.stateGov.publicSatisfaction + 2);
    if (category === 'Healthcare') next.economy.healthcareIndex = Math.min(98, next.economy.healthcareIndex + 3);
    if (category === 'Education') next.economy.educationIndex = Math.min(98, next.economy.educationIndex + 3);
    if (category === 'Agriculture') next.economy.agricultureIndex = Math.min(98, next.economy.agricultureIndex + 3);
    if (category === 'Infrastructure') next.economy.infrastructureIndex = Math.min(98, next.economy.infrastructureIndex + 3);
    if (category === 'Industry & Investment') {
      next.economy.industryIndex = Math.min(98, next.economy.industryIndex + 3);
      next.economy.employmentIndex = Math.min(98, next.economy.employmentIndex + 2);
    }
    next.voterSegments.forEach((seg) => {
      seg.satisfaction = Math.min(95, seg.satisfaction + 2);
    });
  } else {
    next.stateGov.coalitionStability = Math.max(20, next.stateGov.coalitionStability - 5);
  }

  next.newsFeed.unshift({
    id: `news_bill_${Date.now()}`,
    timestampLabel: 'Vidhan Bhavan',
    channel: 'Mantralaya Wire',
    headline: `BILL ${passed ? 'PASSED' : 'DEFEATED'} (${votesYes}-${votesNo}, Abstain ${abstentions}, Absent ${absences}): ${bill.title}`,
    category: 'governance',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return { state: next, bill };
}

export function advanceDelimitationProposal(
  state: GameState,
  proposalId: string,
  action: 'advance' | 'reject'
): { state: GameState; message: string } {
  const next = cloneDeep(state);
  const prop = next.delimitationProposals.find((p) => p.id === proposalId);
  if (!prop) return { state, message: 'Proposal not found.' };

  if (action === 'reject') {
    prop.stage = 'rejected';
    prop.commissionRemarks = 'Proposal returned by Delimitation panel after stakeholder review.';
    return { state: next, message: `Delimitation proposal "${prop.title}" rejected.` };
  }

  const order: typeof prop.stage[] = ['draft', 'commission_review', 'public_consultation', 'approved_gazetted'];
  const idx = order.indexOf(prop.stage);
  if (idx >= 0 && idx < order.length - 1) {
    prop.stage = order[idx + 1];
  }

  if (prop.stage === 'commission_review') {
    prop.commissionRemarks = 'Under formal verification by independent Delimitation Commission.';
  } else if (prop.stage === 'public_consultation') {
    prop.commissionRemarks = 'Open for public consultation & citizen objections across affected districts.';
  } else if (prop.stage === 'approved_gazetted') {
    prop.commissionRemarks = 'Gazetted into force for next election cycle.';
    const targetMode: ElectionMode = prop.targetType === 'bmc_ward' ? 'bmc' : 'assembly';
    let modified = 0;
    next.elections[targetMode].constituencies.forEach((c) => {
      if (c.districtId === prop.districtId && modified < prop.affectedCount) {
        if (prop.proposedCategory) c.reservationCategory = prop.proposedCategory;
        modified++;
      }
    });
    next.newsFeed.unshift({
      id: `news_del_${Date.now()}`,
      timestampLabel: 'Gazette',
      channel: 'Mantralaya Wire',
      headline: `DELIMITATION GAZETTED: ${prop.title} updated ${modified} seats in ${prop.districtId}.`,
      category: 'governance',
    });
  }

  return { state: next, message: `${prop.title} moved to ${prop.stage.replace('_', ' ').toUpperCase()}.` };
}

// ================= MAHARASHTRA ECONOMY & 5-YEAR GOVERNANCE =================

export function advanceGovernanceQuarter(state: GameState): GameState {
  const next = cloneDeep(state);
  const gov = next.stateGov;
  if (!gov.isFormed) return next;

  gov.quarter += 1;
  if (gov.quarter > 4) {
    gov.quarter = 1;
    gov.year += 1;
  }

  let avgPerf = 0;
  gov.ministries.forEach((m) => {
    const minister = next.politicians.find((p) => p.id === m.ministerId);
    const skill = minister ? minister.leadershipRating * 0.42 + minister.publicApproval * 0.35 : 44;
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
      pr.quartersElapsed += 1;
      pr.progress = Math.min(100, pr.progress + Math.round(100 / Math.max(2, pr.timelineQuarters)));
      if (pr.progress >= 100) {
        pr.status = 'completed';
        gov.publicSatisfaction = Math.min(98, gov.publicSatisfaction + pr.impactApproval);
        gov.promisesFulfilled = Math.min(gov.totalPromises, gov.promisesFulfilled + 1);
      }
    }
  });

  // Update Macro Economy
  const econ = next.economy;
  const infraFactor = (avgPerf - 60) * 0.04 + activeProjectsCount * 0.15;
  econ.gsdpGrowthPct = Number(Math.max(3.2, Math.min(11.4, econ.gsdpGrowthPct + infraFactor * 0.15)).toFixed(1));
  econ.infrastructureIndex = Math.min(99, Math.round(econ.infrastructureIndex + activeProjectsCount * 0.6));
  econ.industryIndex = Math.min(99, Math.round(econ.industryIndex + (avgPerf > 65 ? 1 : 0)));
  econ.employmentIndex = Math.min(99, Math.round(econ.employmentIndex + (econ.gsdpGrowthPct > 7 ? 1 : 0)));
  econ.stateRevenueCr = Math.round(econ.stateRevenueCr * (1 + econ.gsdpGrowthPct / 400));
  econ.govExpenditureCr = Math.round(econ.govExpenditureCr + activeProjectsCount * 1800);
  econ.stateDebtCr = Math.max(400000, econ.stateDebtCr + Math.round((econ.govExpenditureCr - econ.stateRevenueCr) * 0.25));

  const revenueInflow = 14200 + Math.round(gov.developmentProgress * 85);
  const projectSpend = activeProjectsCount * 2100;
  gov.stateTreasuryCr = Math.max(0, gov.stateTreasuryCr + revenueInflow - projectSpend - 8500);
  gov.developmentProgress = Math.min(100, Math.round(gov.developmentProgress + avgPerf * 0.045));
  gov.publicSatisfaction = Math.round(
    Math.min(96, Math.max(22, gov.publicSatisfaction * 0.75 + avgPerf * 0.25 - (gov.oppositionStrength > 72 ? 3 : 0)))
  );

  // Voter Demographic Satisfaction reacts to macro indicators
  next.voterSegments.forEach((seg) => {
    const delta = (avgPerf - 62) * 0.18 - (econ.inflationPct > 5.5 ? 1.5 : 0);
    seg.satisfaction = Math.round(Math.max(20, Math.min(96, seg.satisfaction + delta)));
  });

  // Personal quarterly net income accrual (strictly isolated from state/party treasuries)
  const netPersonalQuarter = Number(
    ((next.personalFinance.monthlyIncomeCr - next.personalFinance.monthlyExpensesCr) * 3).toFixed(3)
  );
  next.personalFinance.balanceCr = Number(Math.max(0, next.personalFinance.balanceCr + netPersonalQuarter).toFixed(3));

  const headline = `Year ${gov.year} Q${gov.quarter}: GSDP ${econ.gsdpGrowthPct}%, State Treasury ₹${gov.stateTreasuryCr.toLocaleString()} Cr, Satisfaction ${gov.publicSatisfaction}%.`;
  gov.lastSessionOutcome = headline;
  next.politicalCapital = Math.min(100, next.politicalCapital + 12);
  next.newsFeed.unshift({
    id: `news_gov_${Date.now()}`,
    timestampLabel: `Yr ${gov.year} Q${gov.quarter}`,
    channel: 'Mantralaya Wire',
    headline,
    category: 'economy',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return next;
}

export function triggerNoConfidenceMotion(state: GameState): { state: GameState; passed: boolean; summary: string } {
  const { state: withRoll, bill } = introduceLegislativeBill(
    state,
    'Motion of No-Confidence in the Council of Ministers',
    'Constitutional Resolution',
    'Floor test verifying whether treasury benches retain at least 145 valid MLA votes.',
    'absolute_145',
    true
  );
  const next = cloneDeep(withRoll);
  const gov = next.stateGov;
  // For trust vote, treasury survives if YES votes >= 145
  const survived = bill.votesYes >= 145;
  const passed = !survived;

  if (passed) {
    gov.isFormed = false;
    gov.swornIn = false;
    gov.floorTestPassed = false;
    gov.lastSessionOutcome = `NO-CONFIDENCE CARRIED: Treasury mustered only ${bill.votesYes} MLAs (< 145). Assembly open for new coalition.`;
    next.phase = 'government_formation';
    next.scene3D = 'assembly';
  } else {
    gov.coalitionStability = Math.min(92, gov.coalitionStability + 6);
    gov.lastSessionOutcome = `TRUST VOTE SURVIVED: Government defeated no-confidence ${bill.votesYes} to ${bill.votesNo}.`;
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

// ================= BMC & MUNICIPAL GOVERNANCE =================

export function conductMunicipalMayorElection(
  state: GameState,
  mayorId: string,
  deputyMayorId: string,
  rulingPartyIds: string[]
): { state: GameState; elected: boolean; message: string } {
  const mode: ElectionMode =
    state.electionMode === 'municipal_corp' || state.electionMode === 'municipal_council'
      ? state.electionMode
      : 'bmc';
  const dataset = state.elections[mode];
  const tally = computeDatasetTally(dataset, state.parties);
  const majority = dataset.majorityMark;
  const rulingVotes = rulingPartyIds.reduce((sum, pid) => sum + (tally[pid] || 0), 0);
  const oppositionVotes = Math.max(0, dataset.totalSeats - rulingVotes);

  if (rulingVotes < majority) {
    return {
      state,
      elected: false,
      message: `Corporator coalition has ${rulingVotes} votes — needs ${majority} elected corporators in the ${dataset.totalSeats}-ward House to elect the Mayor.`,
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

  const msg = `${mayorPol?.name || 'Nominee'} elected Mayor of ${next.municipalConfig.city} by ${rulingVotes}-${oppositionVotes} corporator ballot!`;
  next.newsFeed.unshift({
    id: `news_mayor_${Date.now()}`,
    timestampLabel: 'Civic House',
    channel: 'Civic Bulletin',
    headline: msg,
    category: 'bmc',
  });

  return { state: next, elected: true, message: msg };
}

export function executeCommissionerDirective(
  state: GameState,
  area: keyof GameState['municipalGov']['civicMetrics'],
  budgetAllocCr: number
): { state: GameState; message: string } {
  const next = cloneDeep(state);
  const m = next.municipalGov;
  m.civicMetrics[area] = Math.min(99, m.civicMetrics[area] + 4);
  m.commissionerDirective = `Municipal Commissioner (${m.municipalCommissionerName}) cleared ₹${budgetAllocCr} Cr tender & audit for ${area}.`;
  next.newsFeed.unshift({
    id: `news_comm_${Date.now()}`,
    timestampLabel: 'Civic Admin',
    channel: 'Civic Bulletin',
    headline: m.commissionerDirective,
    category: 'bmc',
  });
  return { state: next, message: m.commissionerDirective };
}

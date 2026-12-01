import {
  CandidateRecord,
  Constituency,
  ElectionDataset,
  ElectionMode,
  ElectionResultRecord,
  GameState,
  PoliticalParty,
  ReservationCategory,
} from '../types/game';
import { MAHARASHTRA_DISTRICTS } from '../data/maharashtraMapData';

function cloneDeep<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export function getMajorityMark(totalSeats: number): number {
  return Math.floor(totalSeats / 2) + 1;
}

export function getActiveDataset(state: GameState, mode?: ElectionMode): ElectionDataset {
  return state.elections[mode || state.electionMode];
}

export function getConstituencyCandidates(dataset: ElectionDataset, constituencyId: string): CandidateRecord[] {
  return dataset.candidates.filter((c) => c.constituencyId === constituencyId && c.status !== 'withdrawn');
}

export function computeDatasetTally(
  dataset: ElectionDataset,
  parties: PoliticalParty[],
  includeLeading = false
): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const p of parties) tally[p.id] = 0;

  for (const seat of dataset.constituencies) {
    if (seat.status === 'declared' && seat.winnerPartyId) {
      tally[seat.winnerPartyId] = (tally[seat.winnerPartyId] || 0) + 1;
    } else if (includeLeading && seat.countedVotes > 0) {
      const seatCands = dataset.candidates
        .filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn')
        .sort((a, b) => b.votes - a.votes);
      if (seatCands[0] && seatCands[0].votes > 0) {
        tally[seatCands[0].partyId] = (tally[seatCands[0].partyId] || 0) + 1;
      }
    }
  }
  return tally;
}

/**
 * Returns legally valid seat count per party taking 10th Schedule disqualifications
 * and resignations into account while NEVER overwriting historical winnersDatabase results.
 */
export function getEffectiveAssemblyTally(state: GameState): {
  tally: Record<string, number>;
  vacantSeats: number;
} {
  const dataset = state.elections.assembly;
  const tally: Record<string, number> = {};
  for (const p of state.parties) tally[p.id] = 0;

  let vacantSeats = 0;
  const activeCasesByConst = new Map<string, typeof state.antiDefectionCases[number]>();
  for (const c of state.antiDefectionCases) {
    if (c.electionType === 'assembly') activeCasesByConst.set(c.constituencyId, c);
  }

  for (const seat of dataset.constituencies) {
    if (seat.status !== 'declared' || !seat.winnerPartyId) continue;
    const defCase = activeCasesByConst.get(seat.id);
    if (defCase) {
      if (defCase.speakerStatus === 'disqualified_by_election' || defCase.speakerStatus === 'resigned_by_election') {
        vacantSeats++;
        continue;
      }
      if (defCase.speakerStatus === 'exempt_merger' && defCase.seatCountsForMajority) {
        tally[defCase.toPartyId] = (tally[defCase.toPartyId] || 0) + 1;
        continue;
      }
    }
    tally[seat.winnerPartyId] = (tally[seat.winnerPartyId] || 0) + 1;
  }

  return { tally, vacantSeats };
}

export function addCandidate(
  state: GameState,
  electionType: ElectionMode,
  input: {
    name: string;
    partyId: string;
    constituencyId: string;
    gender: 'Male' | 'Female' | 'Other';
    reservationCategory: ReservationCategory;
    experienceYears: number;
    popularity: number;
    loyalty: number;
    photoDataUrl?: string | null;
    politicianId?: string;
  }
): { state: GameState; candidate?: CandidateRecord; error?: string } {
  const dataset = state.elections[electionType];
  const seat = dataset.constituencies.find((c) => c.id === input.constituencyId);
  if (!seat) return { state, error: 'Constituency or ward not found in this election.' };
  if (!input.name.trim()) return { state, error: 'Candidate name is required.' };

  const duplicatePartyNom = dataset.candidates.find(
    (c) => c.constituencyId === seat.id && c.partyId === input.partyId && c.status !== 'withdrawn' && input.partyId !== 'ind'
  );
  if (duplicatePartyNom) {
    return {
      state,
      error: `${input.partyId.toUpperCase()} already has an active nominee (${duplicatePartyNom.name}) in ${seat.name}. Withdraw or edit the existing candidate first.`,
    };
  }

  const next = cloneDeep(state);
  const parts = input.name.trim().split(/\s+/);
  const initials = ((parts[0]?.[0] || 'C') + (parts[1]?.[0] || '')).toUpperCase();
  const cand: CandidateRecord = {
    id: `cand_${dataset.electionId}_${seat.id}_${input.partyId}_${Date.now().toString(36)}`,
    politicianId: input.politicianId,
    name: input.name.trim(),
    photoDataUrl: input.photoDataUrl || null,
    avatarInitials: initials,
    partyId: input.partyId,
    electionId: dataset.electionId,
    electionType,
    constituencyId: seat.id,
    constituencyName: seat.name,
    districtId: seat.districtId,
    gender: input.gender,
    reservationCategory: input.reservationCategory,
    experienceYears: input.experienceYears,
    popularity: input.popularity,
    publicReputation: input.popularity,
    loyalty: input.loyalty,
    allocatedBudgetCr: 0,
    spentCr: 0,
    visibilityBoost: 0,
    votes: 0,
    votePct: 0,
    status: 'nominated',
  };

  next.elections[electionType].candidates.unshift(cand);
  return { state: next, candidate: cand };
}

export function editCandidate(
  state: GameState,
  electionType: ElectionMode,
  candidateId: string,
  updates: Partial<Pick<CandidateRecord, 'name' | 'partyId' | 'gender' | 'reservationCategory' | 'experienceYears' | 'popularity' | 'loyalty' | 'photoDataUrl'>>
): GameState {
  const next = cloneDeep(state);
  next.elections[electionType].candidates = next.elections[electionType].candidates.map((c) =>
    c.id === candidateId ? { ...c, ...updates } : c
  );
  return next;
}

export function withdrawCandidate(
  state: GameState,
  electionType: ElectionMode,
  candidateId: string
): GameState {
  const next = cloneDeep(state);
  next.elections[electionType].candidates = next.elections[electionType].candidates.map((c) =>
    c.id === candidateId ? { ...c, status: 'withdrawn' } : c
  );
  return next;
}

export function assignPartyCandidateToSeat(
  state: GameState,
  electionType: ElectionMode,
  constituencyId: string,
  partyId: string,
  politicianId: string
): GameState {
  const pol = state.politicians.find((p) => p.id === politicianId);
  if (!pol) return state;
  const next = cloneDeep(state);
  const cands = next.elections[electionType].candidates;
  const existing = cands.find((c) => c.constituencyId === constituencyId && c.partyId === partyId && c.status !== 'withdrawn');
  if (existing) {
    existing.name = pol.name;
    existing.politicianId = pol.id;
    existing.popularity = pol.popularity;
    existing.publicReputation = pol.publicApproval;
    existing.loyalty = pol.loyalty;
    existing.gender = pol.gender;
    existing.reservationCategory = pol.reservationCategory;
    existing.experienceYears = pol.experienceYears;
    existing.photoDataUrl = pol.photoDataUrl || null;
    existing.avatarInitials = pol.avatarInitials;
  }
  return next;
}

function upsertWinnerRecord(
  winnersDb: ElectionResultRecord[],
  dataset: ElectionDataset,
  seat: Constituency,
  winner: CandidateRecord,
  parties: PoliticalParty[],
  margin: number
) {
  const party = parties.find((p) => p.id === winner.partyId);
  const recordId = `res_${dataset.electionId}_${seat.id}`;
  const votePct = seat.totalVotesCast > 0 ? Number(((winner.votes / seat.totalVotesCast) * 100).toFixed(1)) : 0;
  const record: ElectionResultRecord = {
    id: recordId,
    electionId: dataset.electionId,
    electionType: dataset.electionType,
    electionLabel: dataset.label,
    constituencyId: seat.id,
    constituencyName: seat.name,
    districtId: seat.districtId,
    winnerCandidateId: winner.id,
    winningCandidateName: winner.name,
    partyId: winner.partyId,
    partyShortName: party?.shortName || winner.partyId.toUpperCase(),
    votes: winner.votes,
    votePct,
    margin,
    photoDataUrl: winner.photoDataUrl || null,
    avatarInitials: winner.avatarInitials,
    status: 'declared',
    declaredAt: new Date().toISOString(),
  };

  const idx = winnersDb.findIndex((r) => r.id === recordId);
  if (idx >= 0) winnersDb[idx] = record;
  else winnersDb.unshift(record);
}

export function resolveImmediateDatasetResults(
  dataset: ElectionDataset,
  parties: PoliticalParty[],
  winnersDb: ElectionResultRecord[],
  targetCounts?: Record<string, number>
): { dataset: ElectionDataset; winnersDb: ElectionResultRecord[] } {
  const updated = cloneDeep(dataset);
  const nextWinners = cloneDeep(winnersDb);
  const remaining = targetCounts ? { ...targetCounts } : null;
  const partyIds = remaining ? Object.keys(remaining) : [];

  for (const seat of updated.constituencies) {
    const seatCands = updated.candidates.filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn');
    const totalCast = Math.round(seat.electorateSize * (seat.turnoutPct / 100));
    seat.totalVotesCast = totalCast;
    seat.countedVotes = totalCast;
    seat.countingRound = seat.maxRounds;
    seat.status = 'declared';

    let chosenWinnerPid: string | null = null;
    if (remaining) {
      const available = partyIds.filter((pid) => (remaining[pid] || 0) > 0);
      available.sort((a, b) => (seat.partySupport[b] || 0) - (seat.partySupport[a] || 0));
      chosenWinnerPid = available[0] || parties[0].id;
      if (remaining[chosenWinnerPid] > 0) remaining[chosenWinnerPid]--;
    }

    let sumWeight = 0;
    const weights = seatCands.map((c) => {
      let w = (seat.partySupport[c.partyId] || 18) + c.popularity * 0.22 + c.visibilityBoost;
      if (chosenWinnerPid && c.partyId === chosenWinnerPid) w *= 2.15;
      sumWeight += w;
      return w;
    });

    let allocated = 0;
    seatCands.forEach((c, idx) => {
      const v = idx === seatCands.length - 1 ? Math.max(0, totalCast - allocated) : Math.round((weights[idx] / Math.max(1, sumWeight)) * totalCast);
      c.votes = v;
      c.votePct = totalCast > 0 ? Number(((v / totalCast) * 100).toFixed(1)) : 0;
      allocated += v;
    });

    seatCands.sort((a, b) => b.votes - a.votes);
    const winner = seatCands[0];
    if (winner) {
      seatCands.forEach((c, idx) => {
        c.status = idx === 0 ? 'elected' : 'defeated';
      });
      seat.winnerCandidateId = winner.id;
      seat.winnerPartyId = winner.partyId;
      seat.winnerCandidateName = winner.name;
      seat.margin = Math.max(120, winner.votes - (seatCands[1]?.votes || 0));
      upsertWinnerRecord(nextWinners, updated, seat, winner, parties, seat.margin);
    }
  }

  updated.countingRound = updated.constituencies[0]?.maxRounds || 12;
  updated.isCountingActive = false;
  updated.isCompleted = true;
  updated.lastSavedAt = new Date().toISOString();

  return { dataset: updated, winnersDb: nextWinners };
}

export function startCountingSimulation(state: GameState, targetMode?: ElectionMode): GameState {
  const next = cloneDeep(state);
  const mode = targetMode || next.electionMode;
  next.electionMode = mode;
  const dataset = next.elections[mode];

  const allianceByParty: Record<string, typeof next.alliances[number]> = {};
  for (const a of next.alliances) {
    if (!a.isActive) continue;
    for (const m of a.memberPartyIds) allianceByParty[m] = a;
  }

  const candByConst = new Map<string, CandidateRecord[]>();
  for (const c of dataset.candidates) {
    if (c.status === 'withdrawn') continue;
    const arr = candByConst.get(c.constituencyId) || [];
    arr.push(c);
    candByConst.set(c.constituencyId, arr);
  }

  for (const seat of dataset.constituencies) {
    seat.totalVotesCast = Math.round(seat.electorateSize * (seat.turnoutPct / 100));
    seat.countedVotes = 0;
    seat.countingRound = 0;
    seat.winnerCandidateId = null;
    seat.winnerPartyId = null;
    seat.winnerCandidateName = null;
    seat.margin = 0;
    seat.status = 'counting';

    const assigned = seat.assignedPartyId;
    const seatCands = candByConst.get(seat.id) || [];
    seatCands.forEach((c) => {
      c.votes = 0;
      c.votePct = 0;
      c.status = 'nominated';
      const al = allianceByParty[c.partyId];
      if (al && assigned && al.memberPartyIds.includes(assigned) && c.partyId !== assigned) {
        c.status = 'withdrawn';
      }
    });
  }

  dataset.countingRound = 0;
  dataset.isCountingActive = true;
  dataset.isCompleted = false;
  next.phase = 'counting';
  next.scene3D = mode === 'bmc' || mode === 'municipal_corp' || mode === 'municipal_council' ? 'bmc' : 'map';

  next.newsFeed.unshift({
    id: `news_count_${Date.now()}`,
    timestampLabel: 'Counting Live',
    channel: 'Rajneeti 24x7',
    headline: `SIMULATED COUNTING BEGINS: ${dataset.label} counting underway across ${dataset.totalSeats} seats.`,
    category: 'election',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);

  return next;
}

export function stepCountingRound(state: GameState, targetMode?: ElectionMode): { state: GameState; newlyDeclared: string[] } {
  const next = cloneDeep(state);
  const mode = targetMode || next.electionMode;
  const dataset = next.elections[mode];
  const newlyDeclared: string[] = [];

  const allianceByParty: Record<string, typeof next.alliances[number]> = {};
  for (const a of next.alliances) {
    if (!a.isActive) continue;
    for (const m of a.memberPartyIds) allianceByParty[m] = a;
  }

  // Voter demographic momentum factor (non-deterministic multi-factor)
  const avgSegSat =
    next.voterSegments.reduce((s, v) => s + v.satisfaction, 0) / Math.max(1, next.voterSegments.length);
  const rulingSatisfactionBoost = (avgSegSat - 58) * 0.15;

  const candByConst = new Map<string, CandidateRecord[]>();
  for (const c of dataset.candidates) {
    if (c.status === 'withdrawn') continue;
    const arr = candByConst.get(c.constituencyId) || [];
    arr.push(c);
    candByConst.set(c.constituencyId, arr);
  }

  let anyStillCounting = false;

  for (const seat of dataset.constituencies) {
    if (seat.status === 'declared') continue;

    seat.countingRound += 1;
    const roundChunk = Math.ceil(seat.totalVotesCast / seat.maxRounds);
    const votesThisRound =
      seat.countingRound >= seat.maxRounds
        ? Math.max(0, seat.totalVotesCast - seat.countedVotes)
        : Math.min(roundChunk, seat.totalVotesCast - seat.countedVotes);

    const activeCandidates = candByConst.get(seat.id) || [];
    if (activeCandidates.length === 0) {
      seat.countedVotes = seat.totalVotesCast;
      seat.status = 'declared';
      continue;
    }

    let totalWeight = 0;
    const weights = activeCandidates.map((c) => {
      const party = next.parties.find((p) => p.id === c.partyId);
      const budgetEffect = Math.min(12, c.spentCr * 14 + c.allocatedBudgetCr * 5 + c.visibilityBoost);
      let base =
        (seat.partySupport[c.partyId] || 14) +
        c.popularity * 0.22 +
        (party?.credibility || 50) * 0.12 +
        budgetEffect;

      if (next.stateGov.isFormed && next.stateGov.coalitionPartyIds.includes(c.partyId)) {
        base += rulingSatisfactionBoost;
      }

      const al = allianceByParty[c.partyId];
      if (al && seat.assignedPartyId === c.partyId) {
        for (const allyId of al.memberPartyIds) {
          if (allyId !== c.partyId) {
            base += (seat.partySupport[allyId] || 14) * (0.45 + al.cohesion * 0.003);
          }
        }
      }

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
          : Math.round((weights[idx] / Math.max(1, totalWeight)) * votesThisRound);
      c.votes += add;
      distributed += add;
    });

    seat.countedVotes += votesThisRound;
    activeCandidates.forEach((c) => {
      c.votePct = seat.countedVotes > 0 ? Number(((c.votes / seat.countedVotes) * 100).toFixed(1)) : 0;
    });

    if (seat.countingRound >= seat.maxRounds || seat.countedVotes >= seat.totalVotesCast) {
      seat.status = 'declared';
      const sorted = [...activeCandidates].sort((a, b) => b.votes - a.votes);
      const winner = sorted[0];
      if (winner) {
        sorted.forEach((c, i) => {
          c.status = i === 0 ? 'elected' : 'defeated';
        });
        seat.winnerCandidateId = winner.id;
        seat.winnerPartyId = winner.partyId;
        seat.winnerCandidateName = winner.name;
        seat.margin = Math.max(1, winner.votes - (sorted[1]?.votes || 0));
        upsertWinnerRecord(next.winnersDatabase, dataset, seat, winner, next.parties, seat.margin);
      }
      newlyDeclared.push(seat.id);
    } else {
      anyStillCounting = true;
    }
  }

  dataset.countingRound += 1;
  dataset.isCountingActive = anyStillCounting;

  if (!anyStillCounting) {
    dataset.isCompleted = true;
    dataset.lastSavedAt = new Date().toISOString();
    const tally = computeDatasetTally(dataset, next.parties);
    const sortedParties = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const topParty = next.parties.find((p) => p.id === sortedParties[0]?.[0]);

    next.newsFeed.unshift({
      id: `news_final_${Date.now()}`,
      timestampLabel: 'Final Tally',
      channel: 'Rajneeti 24x7',
      headline: `ALL ${dataset.totalSeats} SEATS DECLARED (${dataset.label}): ${topParty?.shortName || 'Leader'} leads with ${sortedParties[0]?.[1] || 0} seats.`,
      category: 'election',
    });

    if (mode === 'bmc' || mode === 'municipal_corp' || mode === 'municipal_council') {
      next.municipalGov.corporatorTally = tally;
    }

    // Record election history snapshot
    next.electionHistory.unshift({
      id: `hist_${mode}_${Date.now()}`,
      year: 2026,
      mode,
      corporationName: mode === 'bmc' || mode === 'municipal_corp' || mode === 'municipal_council' ? next.municipalConfig.name : undefined,
      winnerPartyId: sortedParties[0]?.[0] || next.playerPartyId,
      seatTally: tally,
      totalSeats: dataset.totalSeats,
      cmOrMayorName: `${topParty?.shortName || 'Party'} Mandate`,
    });
  }

  return { state: next, newlyDeclared };
}

export function completeCountingImmediately(state: GameState, targetMode?: ElectionMode): GameState {
  const mode = targetMode || state.electionMode;
  let curr = state.elections[mode].isCountingActive ? state : startCountingSimulation(state, mode);
  let safety = 0;
  while (curr.elections[mode].isCountingActive && safety < 24) {
    curr = stepCountingRound(curr, mode).state;
    safety++;
  }
  return curr;
}

export function conductByElectionForSeat(
  state: GameState,
  electionType: ElectionMode,
  constituencyId: string
): { state: GameState; message: string } {
  const next = cloneDeep(state);
  const dataset = next.elections[electionType];
  const seat = dataset.constituencies.find((c) => c.id === constituencyId);
  if (!seat) return { state, message: 'Seat not found.' };

  const cands = dataset.candidates.filter((c) => c.constituencyId === seat.id && c.status !== 'withdrawn');
  const totalCast = Math.round(seat.electorateSize * ((seat.turnoutPct - 3) / 100));
  seat.totalVotesCast = totalCast;
  seat.countedVotes = totalCast;

  let sumW = 0;
  const weights = cands.map((c) => {
    const w = (seat.partySupport[c.partyId] || 18) + c.popularity * 0.25 + Math.random() * 16;
    sumW += w;
    return w;
  });

  let dist = 0;
  cands.forEach((c, idx) => {
    const v = idx === cands.length - 1 ? Math.max(0, totalCast - dist) : Math.round((weights[idx] / Math.max(1, sumW)) * totalCast);
    c.votes = v;
    c.votePct = Number(((v / Math.max(1, totalCast)) * 100).toFixed(1));
    dist += v;
  });
  cands.sort((a, b) => b.votes - a.votes);
  const winner = cands[0];
  if (winner) {
    cands.forEach((c, i) => {
      c.status = i === 0 ? 'elected' : 'defeated';
    });
    seat.winnerCandidateId = winner.id;
    seat.winnerPartyId = winner.partyId;
    seat.winnerCandidateName = winner.name;
    seat.margin = Math.max(1, winner.votes - (cands[1]?.votes || 0));
    upsertWinnerRecord(next.winnersDatabase, dataset, seat, winner, next.parties, seat.margin);
  }

  // Clear vacated defection case for this seat
  next.antiDefectionCases = next.antiDefectionCases.filter((d) => !(d.constituencyId === constituencyId && d.electionType === electionType));

  const msg = `By-election declared in ${seat.name}: ${winner?.name || 'Candidate'} (${winner?.partyId.toUpperCase()}) elected by ${seat.margin.toLocaleString()} votes.`;
  next.newsFeed.unshift({
    id: `news_bye_${Date.now()}`,
    timestampLabel: 'By-Election',
    channel: 'Rajneeti 24x7',
    headline: msg,
    category: 'election',
  });
  return { state: next, message: msg };
}

export function getDistrictCentroidHint(districtId: string): string {
  return MAHARASHTRA_DISTRICTS.find((d) => d.id === districtId)?.name || districtId;
}

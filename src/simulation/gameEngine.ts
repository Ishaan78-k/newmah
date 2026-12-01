import {
  Difficulty,
  ElectionMode,
  GameState,
  GraphicsQuality,
  NewsItem,
} from '../types/game';
import {
  GAME_SCENARIOS,
  INITIAL_CIVIC_DEPARTMENTS,
  INITIAL_DELIMITATION_PROPOSALS,
  INITIAL_MAHARASHTRA_ECONOMY,
  INITIAL_MINISTRIES,
  INITIAL_STATE_PROJECTS,
  INITIAL_VOTER_SEGMENTS,
  MUNICIPAL_CORPORATIONS,
  generateAssemblyDataset,
  generateLokSabhaDataset,
  generateMunicipalDataset,
} from '../data/constituencies';
import { INITIAL_PARTIES, createCustomPartyTemplate } from '../data/parties';
import { INITIAL_POLITICIANS } from '../data/politicians';
import {
  computeDatasetTally,
  resolveImmediateDatasetResults,
} from './electionEngine';
import {
  createInitialCampaignFinance,
  createInitialPersonalFinance,
} from './financeEngine';
import { autoAssignAllianceSeats } from './politicsEngine';
import { CURRENT_SAVE_SCHEMA_VERSION } from './storage';

function cloneDeep<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export * from './electionEngine';
export * from './financeEngine';
export * from './politicsEngine';

export interface NewGameConfig {
  difficulty?: Difficulty;
  customElectionDate?: string;
  graphicsQuality?: GraphicsQuality;
  startingPersonalFundCr?: number;
  startingNegotiationFundCr?: number;
}

export function createInitialGameState(
  scenarioId: string,
  configOrDifficulty?: Difficulty | NewGameConfig,
  customElectionDate?: string
): GameState {
  const cfg: NewGameConfig =
    typeof configOrDifficulty === 'string'
      ? { difficulty: configOrDifficulty, customElectionDate }
      : configOrDifficulty || {};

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

  const difficulty = cfg.difficulty || scenario.difficulty;
  const electionMode: ElectionMode = scenario.electionMode;
  const municipalConfig = cloneDeep(MUNICIPAL_CORPORATIONS[0]);
  const otherCorpConfig = cloneDeep(MUNICIPAL_CORPORATIONS[1]); // PMC default for Other Municipal Corporations
  const councilConfig = {
    id: 'mc_satara',
    name: 'Satara Municipal Council',
    city: 'Satara',
    districtId: 'satara',
    totalWards: 40,
    majorityMark: 21,
    annualBudgetCr: 420,
  };

  let elections: GameState['elections'] = {
    assembly: generateAssemblyDataset(parties, politicians),
    lok_sabha: generateLokSabhaDataset(parties, politicians),
    bmc: generateMunicipalDataset('bmc', municipalConfig, parties, politicians),
    municipal_corp: generateMunicipalDataset('municipal_corp', otherCorpConfig, parties, politicians),
    municipal_council: generateMunicipalDataset('municipal_council', councilConfig, parties, politicians),
  };

  let winnersDatabase: GameState['winnersDatabase'] = [];
  const alliances: GameState['alliances'] = [];
  const phase = scenario.startingPhase;
  let currentWeek = 1;
  const totalCampaignWeeks = scenario.id === 'scen_pre_assembly' ? 4 : 10;

  let stateGov: GameState['stateGov'] = {
    isFormed: false,
    cmId: null,
    cmPartyId: null,
    deputyCmIds: [],
    coalitionPartyIds: [],
    outsideSupportPartyIds: [],
    independentSupportCount: 0,
    rulingSeats: 0,
    oppositionSeats: 0,
    coalitionStability: 75,
    governorInvited: false,
    floorTestPassed: false,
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
      headline: `Maharashtra political war rooms activate ahead of ${cfg.customElectionDate || scenario.electionDateLabel}.`,
      category: 'election',
    },
    {
      id: 'news_init_2',
      timestampLabel: 'Bulletin 02',
      channel: 'Mantralaya Wire',
      headline: 'All 5 independent Maharashtra election databases initialized with ₹250.00 Cr Party Treasury.',
      category: 'alliance',
    },
  ];

  if (scenario.id === 'scen_pre_assembly') {
    currentWeek = 7;
    alliances.push({
      id: 'all_mva',
      name: 'Maha Vikas Front',
      leadPartyId: 'ubt',
      memberPartyIds: ['ubt', 'inc', 'ncpsp'],
      seatAllocation: { ubt: 102, inc: 98, ncpsp: 88 },
      promisedCmPartyId: null,
      promisedDeputyCmParties: ['inc', 'ncpsp'],
      cmCandidateName: 'Post-Poll Consensus',
      commonManifesto: ['Farm Debt Relief', 'Keep Mega Projects in Maharashtra', 'Social Welfare Survey'],
      ministrySharePromise: { ubt: 7, inc: 6, ncpsp: 5 },
      cabinetSizeLimit: 18,
      partyTrust: { ubt: 78, inc: 74, ncpsp: 76 },
      partnerSatisfaction: { ubt: 78, inc: 74, ncpsp: 76 },
      cohesion: 76,
      agreementBroken: false,
      isActive: true,
    });
    elections.assembly = autoAssignAllianceSeats(elections.assembly, alliances[0]);
  } else if (scenario.id === 'scen_hung_assembly') {
    const res = resolveImmediateDatasetResults(elections.assembly, parties, winnersDatabase, {
      bjp: 76, inc: 54, ubt: 44, ncpsp: 38, shs: 34, ncp: 24, vba: 8, mns: 4, ind: 6,
    });
    elections.assembly = res.dataset;
    winnersDatabase = res.winnersDb;
    stateGov.governorInvited = true;
    newsFeed.unshift({
      id: 'news_hung',
      timestampLabel: 'Breaking',
      channel: 'Rajneeti 24x7',
      headline: 'HUNG ASSEMBLY: No party crosses 145-seat mark in 288-seat verdict; Mantralaya race wide open!',
      category: 'election',
    });
  } else if (scenario.id === 'scen_chief_minister') {
    const res = resolveImmediateDatasetResults(elections.assembly, parties, winnersDatabase, {
      bjp: 122, shs: 38, ncp: 22, inc: 42, ubt: 32, ncpsp: 22, mns: 4, vba: 3, ind: 3,
    });
    elections.assembly = res.dataset;
    winnersDatabase = res.winnersDb;
    alliances.push({
      id: 'all_mahayuti',
      name: 'Maharashtra Vikas Yuti',
      leadPartyId: 'bjp',
      memberPartyIds: ['bjp', 'shs', 'ncp'],
      seatAllocation: { bjp: 150, shs: 80, ncp: 58 },
      promisedCmPartyId: 'bjp',
      promisedDeputyCmParties: ['shs', 'ncp'],
      cmCandidateName: 'Devendra Fadnavis',
      commonManifesto: ['Samruddhi & Metro Expansion', 'Water Grid', 'Industrial Jobs'],
      ministrySharePromise: { bjp: 10, shs: 5, ncp: 3 },
      cabinetSizeLimit: 18,
      partyTrust: { bjp: 86, shs: 80, ncp: 78 },
      partnerSatisfaction: { bjp: 86, shs: 80, ncp: 78 },
      cohesion: 82,
      agreementBroken: false,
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
      governorInvited: true,
      floorTestPassed: true,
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
    const res = resolveImmediateDatasetResults(elections.assembly, parties, winnersDatabase, {
      bjp: 94, shs: 34, ncp: 23, inc: 58, ubt: 40, ncpsp: 28, vba: 5, mns: 3, ind: 3,
    });
    elections.assembly = res.dataset;
    winnersDatabase = res.winnersDb;
    const ministries = cloneDeep(INITIAL_MINISTRIES).map((m, idx) => {
      const coalition = ['bjp', 'shs', 'ncp'];
      const pid = coalition[idx % coalition.length];
      const pol = politicians.find((p) => p.partyId === pid) || politicians[0];
      return { ...m, partyId: pid, ministerId: pol.id };
    });
    stateGov = {
      ...stateGov,
      isFormed: true,
      governorInvited: true,
      floorTestPassed: true,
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
    version: CURRENT_SAVE_SCHEMA_VERSION,
    scenarioId: scenario.id,
    difficulty,
    graphicsQuality: cfg.graphicsQuality || 'medium',
    phase,
    electionMode,
    scene3D: electionMode === 'bmc' ? 'bmc' : phase === 'governance' ? 'mantralaya' : 'map',
    electionDateLabel: cfg.customElectionDate || scenario.electionDateLabel,
    currentWeek,
    totalCampaignWeeks,
    politicalCapital: difficulty === 'sandbox' ? 100 : difficulty === 'realistic' ? 60 : 40,
    politicalNegotiationFundCr: cfg.startingNegotiationFundCr ?? (difficulty === 'sandbox' ? 120 : 45),
    selectedDistrictId: electionMode === 'bmc' ? 'mumbai_suburban' : 'pune',
    selectedConstituencyId: null,
    playerPartyId,
    parties,
    politicians,
    alliances,
    elections,
    winnersDatabase,
    municipalConfig,
    municipalGov: {
      corporationId: municipalConfig.id,
      municipalCommissionerName: 'Bhushan Gagrani (IAS)',
      commissionerDirective: 'Monsoon drainage desilting & civic hospital readiness audit active.',
      mayorId: null,
      mayorPartyId: null,
      deputyMayorId: null,
      deputyMayorPartyId: null,
      standingCommitteeChairPartyId: null,
      rulingCoalitionPartyIds: [],
      corporatorTally: computeDatasetTally(elections.bmc, parties),
      mayorVoteSummary: null,
      civicDepartments: cloneDeep(INITIAL_CIVIC_DEPARTMENTS),
      civicMetrics: {
        roads: 56,
        waterSupply: 64,
        drainage: 58,
        hospitals: 63,
        schools: 61,
        wasteManagement: 59,
        publicTransport: 66,
        housing: 52,
        redevelopment: 54,
      },
    },
    stateGov,
    economy: cloneDeep(INITIAL_MAHARASHTRA_ECONOMY),
    voterSegments: cloneDeep(INITIAL_VOTER_SEGMENTS),
    campaignFinance: createInitialCampaignFinance(),
    personalFinance: createInitialPersonalFinance(cfg.startingPersonalFundCr ?? 12.5),
    recruitmentHistory: [],
    antiDefectionCases: [],
    legislativeBills: [],
    delimitationProposals: cloneDeep(INITIAL_DELIMITATION_PROPOSALS),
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
    soundMuted: false,
  };
}

export function advanceCampaignWeek(state: GameState): GameState {
  const next = cloneDeep(state);
  next.currentWeek = Math.min(next.totalCampaignWeeks, next.currentWeek + 1);
  next.politicalCapital = Math.min(100, next.politicalCapital + 14);
  const pParty = next.parties.find((p) => p.id === next.playerPartyId);

  // Weekly personal income vs expense update (personal only, separate from party)
  const netWk = Number(
    ((next.personalFinance.monthlyIncomeCr - next.personalFinance.monthlyExpensesCr) / 4).toFixed(3)
  );
  next.personalFinance.balanceCr = Number(Math.max(0, next.personalFinance.balanceCr + netWk).toFixed(3));

  next.newsFeed.unshift({
    id: `news_wk_${next.currentWeek}_${Date.now()}`,
    timestampLabel: `Week ${next.currentWeek}`,
    channel: 'Maharashtra Herald',
    headline:
      next.currentWeek >= next.totalCampaignWeeks
        ? `${pParty?.shortName || 'Party'} enters campaign silence period — Maharashtra prepares for polling & counting!`
        : `Campaign enters Week ${next.currentWeek} of ${next.totalCampaignWeeks}; rival fronts intensify regional tours.`,
    category: 'election',
  });
  next.newsFeed = next.newsFeed.slice(0, 30);
  return next;
}

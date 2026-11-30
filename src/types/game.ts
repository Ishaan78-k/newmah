export type DivisionId =
  | 'konkan'
  | 'pune'
  | 'nashik'
  | 'marathwada'
  | 'amravati'
  | 'nagpur';

export type ElectionMode = 'assembly' | 'lok_sabha' | 'municipal';

export type Scene3DMode = 'map' | 'assembly' | 'mantralaya' | 'bmc';

export type GamePhase =
  | 'title'
  | 'setup'
  | 'campaign'
  | 'counting'
  | 'government_formation'
  | 'swearing_in'
  | 'governance'
  | 'municipal_mayor'
  | 'municipal_governance';

export type Difficulty = 'realistic' | 'hardball' | 'sandbox';

export type PartyIdeology =
  | 'Right-Wing Nationalist'
  | 'Regional Identity & Hindutva'
  | 'Regional Progressive'
  | 'Centre-Left Secular'
  | 'Centrist Agrarian'
  | 'Social Justice & Bahujan'
  | 'Urban Civic Reform'
  | 'Independent Coalition';

export type SymbolId =
  | 'lotus'
  | 'bow'
  | 'torch'
  | 'hand'
  | 'clock'
  | 'tutari'
  | 'engine'
  | 'sun'
  | 'fort'
  | 'lion'
  | 'scale'
  | 'tree'
  | 'wheel'
  | 'star';

export interface PartyOrgRoles {
  presidentId: string | null;
  workingPresidentId: string | null;
  statePresidentId: string | null;
  youthWingId: string | null;
  womenWingId: string | null;
  spokespersonIds: string[];
  districtPresidents: Record<string, string>; // districtId -> politicianId
}

export interface PoliticalParty {
  id: string;
  name: string;
  shortName: string;
  symbol: SymbolId;
  symbolLabel: string;
  primaryColor: string;
  secondaryColor: string;
  leaderId: string;
  ideology: PartyIdeology;
  headquarters: string;
  slogan: string;
  manifesto: string[];
  isPlayerParty: boolean;
  isPreset: boolean;
  fundsCr: number; // Campaign funds in INR Crores
  credibility: number; // 0-100
  organizationStrength: number; // 0-100
  divisionStrength: Record<DivisionId, number>; // 0-100 regional base
  orgRoles: PartyOrgRoles;
}

export interface Politician {
  id: string;
  name: string;
  partyId: string;
  position: string;
  constituencyId: string; // Assembly or Lok Sabha or Ward reference
  homeDistrictId: string;
  experienceYears: number;
  popularity: number; // 0-100
  publicApproval: number; // 0-100
  leadershipRating: number; // 0-100
  avatarInitials: string;
  avatarTone: string;
  isMlaElected?: boolean;
  isMpElected?: boolean;
  isCorporatorElected?: boolean;
  ministryId?: string | null;
  defectionRisk: number; // 0-100
  bio: string;
}

export interface DistrictData {
  id: string;
  name: string;
  division: DivisionId;
  headquarters: string;
  assemblySeats: number;
  lokSabhaSeats: number;
  elevation: number; // 3D relief height
  centroid: [number, number]; // [x, z] in 3D map coordinates
  polygon: [number, number][]; // 2D points [x, y] mapped onto ground plane
  keyIssues: string[];
  urbanShare: number; // 0-1
}

export interface Constituency {
  id: string;
  number: number;
  name: string;
  districtId: string;
  division: DivisionId;
  mode: ElectionMode;
  lokSabhaParentId?: string;
  electorateSize: number;
  turnoutPct: number;
  keyIssue: string;
  assignedPartyId: string | null; // For alliance seat sharing (who contests)
  candidates: ConstituencyCandidate[];
  partySupport: Record<string, number>; // partyId -> base vote share weight
  // Simulation counting state
  totalVotesCast: number;
  countedVotes: number;
  countingRound: number;
  maxRounds: number;
  winnerPartyId: string | null;
  winnerCandidateName: string | null;
  margin: number;
  status: 'pending' | 'counting' | 'declared';
}

export interface ConstituencyCandidate {
  id: string;
  name: string;
  partyId: string;
  politicianId?: string;
  reputation: number;
  votes: number;
}

export interface AllianceAgreement {
  id: string;
  name: string;
  leadPartyId: string;
  memberPartyIds: string[];
  seatAllocation: Record<string, number>; // partyId -> target seats
  cmCandidatePartyId: string | null;
  cmCandidateName: string;
  commonManifesto: string[];
  ministrySharePromise: Record<string, number>; // partyId -> promised cabinet berths
  cohesion: number; // 0-100
  isActive: boolean;
}

export interface AllianceProposal {
  targetPartyId: string;
  proposedSeatsForTarget: number;
  proposedMinistriesForTarget: number;
  cmFormula: 'player_party' | 'largest_partner' | 'rotational';
  commonPromises: string[];
}

export type CampaignActionType =
  | 'rally'
  | 'constituency_visit'
  | 'press_conference'
  | 'manifesto_push'
  | 'media_ads'
  | 'tv_debate'
  | 'public_outreach'
  | 'development_promise';

export interface CampaignLogItem {
  id: string;
  week: number;
  action: CampaignActionType;
  targetName: string;
  summary: string;
  impactPct: number;
  costCr: number;
}

export interface Ministry {
  id: string;
  name: string;
  departmentCode: string;
  ministerId: string | null;
  partyId: string | null;
  budgetCr: number;
  performance: number; // 0-100
  publicApproval: number; // 0-100
  activeProject: string;
  projectProgress: number; // 0-100
}

export interface StateProject {
  id: string;
  name: string;
  sector: string;
  region: DivisionId | 'statewide';
  costCr: number;
  progress: number; // 0-100
  impactApproval: number;
  status: 'planned' | 'active' | 'completed';
}

export interface MunicipalCorporationConfig {
  id: string;
  name: string;
  city: string;
  districtId: string;
  totalWards: number;
  majorityMark: number;
  annualBudgetCr: number;
}

export interface MunicipalGovernment {
  corporationId: string;
  mayorId: string | null;
  mayorPartyId: string | null;
  deputyMayorId: string | null;
  deputyMayorPartyId: string | null;
  standingCommitteeChairPartyId: string | null;
  rulingCoalitionPartyIds: string[];
  corporatorTally: Record<string, number>;
  mayorVoteSummary: {
    rulingVotes: number;
    oppositionVotes: number;
    elected: boolean;
  } | null;
  civicDepartments: {
    id: string;
    name: string;
    headName: string;
    partyId: string | null;
    budgetCr: number;
    rating: number;
  }[];
  civicMetrics: {
    roads: number;
    waterSupply: number;
    sanitation: number;
    transport: number;
    housing: number;
  };
}

export interface StateGovernment {
  isFormed: boolean;
  cmId: string | null;
  cmPartyId: string | null;
  deputyCmIds: string[];
  coalitionPartyIds: string[];
  independentSupportCount: number;
  rulingSeats: number;
  oppositionSeats: number;
  coalitionStability: number; // 0-100
  swornIn: boolean;
  year: number; // 1 to 5
  quarter: number; // 1 to 4
  stateTreasuryCr: number;
  developmentProgress: number; // 0-100
  publicSatisfaction: number; // 0-100
  oppositionStrength: number; // 0-100
  promisesFulfilled: number;
  totalPromises: number;
  ministries: Ministry[];
  projects: StateProject[];
  lastSessionOutcome: string;
}

export interface NewsItem {
  id: string;
  timestampLabel: string;
  channel: 'Rajneeti 24x7' | 'Maharashtra Herald' | 'Mantralaya Wire' | 'Civic Bulletin';
  headline: string;
  category: 'election' | 'alliance' | 'governance' | 'opposition' | 'bmc';
}

export interface ElectionHistoryEntry {
  id: string;
  year: number;
  mode: ElectionMode;
  corporationName?: string;
  winnerPartyId: string;
  seatTally: Record<string, number>;
  totalSeats: number;
  cmOrMayorName: string;
}

export interface ScenarioDefinition {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  startingPhase: GamePhase;
  electionMode: ElectionMode;
  difficulty: Difficulty;
  playerPartyPresetId: string | 'custom';
  electionDateLabel: string;
}

export interface GameState {
  version: number;
  scenarioId: string;
  difficulty: Difficulty;
  phase: GamePhase;
  electionMode: ElectionMode;
  scene3D: Scene3DMode;
  electionDateLabel: string;
  currentWeek: number;
  totalCampaignWeeks: number;
  politicalCapital: number;
  selectedDistrictId: string | null;
  selectedConstituencyId: string | null;
  playerPartyId: string;
  parties: PoliticalParty[];
  politicians: Politician[];
  alliances: AllianceAgreement[];
  constituencies: Constituency[];
  municipalConfig: MunicipalCorporationConfig;
  municipalWards: Constituency[];
  municipalGov: MunicipalGovernment;
  stateGov: StateGovernment;
  campaignLogs: CampaignLogItem[];
  newsFeed: NewsItem[];
  electionHistory: ElectionHistoryEntry[];
  countingSpeed: 'live' | 'fast';
  isCountingActive: boolean;
  countingRoundGlobal: number;
  soundMuted: boolean;
}

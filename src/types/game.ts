export type DivisionId =
  | 'konkan'
  | 'pune'
  | 'nashik'
  | 'marathwada'
  | 'amravati'
  | 'nagpur';

export type ElectionMode =
  | 'assembly'
  | 'lok_sabha'
  | 'bmc'
  | 'municipal_corp'
  | 'municipal_council';

export type Scene3DMode = 'map' | 'assembly' | 'mantralaya' | 'bmc';

export type GraphicsQuality = 'low' | 'medium' | 'high';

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

export type ReservationCategory = 'GEN' | 'SC' | 'ST' | 'OBC' | 'WOMEN';

export interface PartyOrgRoles {
  presidentId: string | null;
  workingPresidentId: string | null;
  statePresidentId: string | null;
  youthWingId: string | null;
  womenWingId: string | null;
  spokespersonIds: string[];
  districtPresidents: Record<string, string>; // districtId -> politicianId
  constituencyIncharges: Record<string, string>; // constituencyId -> politicianId
}

export interface PoliticalParty {
  id: string;
  name: string;
  shortName: string;
  symbol: SymbolId;
  symbolLabel: string;
  logoDataUrl?: string | null; // Optional uploaded custom party logo
  primaryColor: string;
  secondaryColor: string;
  leaderId: string;
  ideology: PartyIdeology;
  priorities: string[];
  headquarters: string;
  slogan: string;
  manifesto: string[];
  isPlayerParty: boolean;
  isPreset: boolean;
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
  constituencyId: string;
  homeDistrictId: string;
  gender: 'Male' | 'Female' | 'Other';
  reservationCategory: ReservationCategory;
  experienceYears: number;
  popularity: number; // 0-100
  publicApproval: number; // 0-100
  leadershipRating: number; // 0-100
  loyalty: number; // 0-100
  ambition: number; // 0-100
  ministerialAmbition: string;
  trustInPlayer: number; // 0-100
  ideology: PartyIdeology;
  avatarInitials: string;
  avatarTone: string;
  photoDataUrl?: string | null;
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
  elevation: number;
  centroid: [number, number];
  polygon: [number, number][];
  keyIssues: string[];
  urbanShare: number;
}

export interface CandidateRecord {
  id: string; // Unique candidate ID per election entry
  politicianId?: string;
  name: string;
  photoDataUrl?: string | null;
  avatarInitials: string;
  partyId: string;
  electionId: string;
  electionType: ElectionMode;
  constituencyId: string;
  constituencyName: string;
  districtId: string;
  gender: 'Male' | 'Female' | 'Other';
  reservationCategory: ReservationCategory;
  experienceYears: number;
  popularity: number;
  publicReputation: number;
  loyalty: number;
  allocatedBudgetCr: number;
  spentCr: number;
  visibilityBoost: number; // From campaign spending
  votes: number;
  votePct: number;
  status: 'nominated' | 'withdrawn' | 'elected' | 'defeated';
}

export interface Constituency {
  id: string;
  number: number;
  name: string;
  districtId: string;
  division: DivisionId;
  mode: ElectionMode;
  reservationCategory: ReservationCategory;
  electorateSize: number;
  turnoutPct: number;
  keyIssue: string;
  assignedPartyId: string | null; // For alliance seat sharing
  partySupport: Record<string, number>;
  totalVotesCast: number;
  countedVotes: number;
  countingRound: number;
  maxRounds: number;
  winnerCandidateId: string | null;
  winnerPartyId: string | null;
  winnerCandidateName: string | null;
  margin: number;
  status: 'pending' | 'counting' | 'declared';
}

export interface ElectionResultRecord {
  id: string;
  electionId: string;
  electionType: ElectionMode;
  electionLabel: string;
  constituencyId: string;
  constituencyName: string;
  districtId: string;
  winnerCandidateId: string;
  winningCandidateName: string;
  partyId: string;
  partyShortName: string;
  votes: number;
  votePct: number;
  margin: number;
  photoDataUrl?: string | null;
  avatarInitials: string;
  status: 'declared' | 'vacated_by_resignation' | 'disqualified';
  declaredAt: string;
}

export interface ElectionDataset {
  electionId: string;
  electionType: ElectionMode;
  label: string;
  totalSeats: number;
  majorityMark: number;
  spendingCapPerCandidateCr: number;
  constituencies: Constituency[];
  candidates: CandidateRecord[];
  countingRound: number;
  isCountingActive: boolean;
  isCompleted: boolean;
  lastSavedAt?: string;
}

export interface AllianceAgreement {
  id: string;
  name: string;
  leadPartyId: string;
  memberPartyIds: string[];
  seatAllocation: Record<string, number>;
  promisedCmPartyId: string | null;
  promisedDeputyCmParties: string[];
  cmCandidateName: string;
  commonManifesto: string[];
  ministrySharePromise: Record<string, number>;
  cabinetSizeLimit: number;
  partyTrust: Record<string, number>; // 0-100
  partnerSatisfaction: Record<string, number>; // 0-100
  cohesion: number; // 0-100
  agreementBroken: boolean;
  isActive: boolean;
}

export interface AllianceProposal {
  targetPartyId: string;
  proposedSeatsForTarget: number;
  proposedMinistriesForTarget: number;
  cmFormula: 'player_party' | 'largest_partner' | 'target_party' | 'rotational';
  commonPromises: string[];
}

export type CampaignActionType =
  | 'rally'
  | 'roadshow'
  | 'party_office'
  | 'advertising'
  | 'posters_banners'
  | 'social_media'
  | 'public_meeting'
  | 'campaign_vehicles'
  | 'staff_volunteers'
  | 'manifesto_promo';

export interface CampaignTransaction {
  id: string;
  timestamp: string;
  electionType: ElectionMode;
  candidateId?: string;
  candidateName?: string;
  constituencyName?: string;
  category: string;
  amountCr: number;
  type: 'allocation' | 'expenditure' | 'transfer_in' | 'refund';
  note: string;
}

export interface CampaignAccount {
  electionType: ElectionMode;
  allocatedBudgetCr: number;
  spentCr: number;
}

export interface CampaignFinanceState {
  totalPartyTreasuryCr: number; // Starts at ₹250.00 Cr
  accounts: Record<ElectionMode, CampaignAccount>;
  transactions: CampaignTransaction[];
}

export interface BankLoan {
  id: string;
  loanType: 'Personal Loan' | 'Business Loan' | 'Property Loan' | 'Campaign Bridge Loan';
  principalCr: number;
  annualInterestRatePct: number;
  durationMonths: number;
  monthlyEmiCr: number;
  totalInterestCr: number;
  totalRepaymentCr: number;
  outstandingPrincipalCr: number;
  monthsPaid: number;
  missedPayments: number;
  nextPaymentLabel: string;
  status: 'active' | 'closed' | 'default_warning';
  repaymentHistory: {
    id: string;
    dateLabel: string;
    emiPaidCr: number;
    principalComponentCr: number;
    interestComponentCr: number;
    remainingPrincipalCr: number;
    lateFeeCr: number;
  }[];
}

export interface PersonalAsset {
  id: string;
  name: string;
  category: 'Property' | 'Vehicle' | 'Business' | 'Investment';
  valueCr: number;
  monthlyIncomeCr: number;
}

export interface PersonalFinanceState {
  balanceCr: number; // Strictly separate from Party Treasury
  monthlyIncomeCr: number;
  monthlyExpensesCr: number;
  creditScore: number; // 300-900
  assets: PersonalAsset[];
  loans: BankLoan[];
  transactions: {
    id: string;
    dateLabel: string;
    description: string;
    amountCr: number;
    kind: 'income' | 'expense' | 'asset_buy' | 'loan_disbursal' | 'loan_emi' | 'party_contribution';
  }[];
}

export interface RecruitmentOffer {
  offerType:
    | 'cabinet_ministry'
    | 'deputy_cm'
    | 'party_leadership'
    | 'future_ticket'
    | 'policy_commitment'
    | 'development_grant'
    | 'outside_support';
  details: string;
  promisedMinistryId?: string;
}

export interface RecruitmentRecord {
  id: string;
  timestamp: string;
  politicianId: string;
  politicianName: string;
  fromPartyId: string;
  electionType: ElectionMode;
  constituencyId: string;
  offerSummary: string;
  outcome: 'accepted_join' | 'accepted_outside_support' | 'counter_offer' | 'rejected' | 'faction_split';
  aiReason: string;
  counterDemand?: string;
}

export interface AntiDefectionCase {
  id: string;
  politicianId: string;
  politicianName: string;
  fromPartyId: string;
  toPartyId: string;
  electionType: ElectionMode;
  constituencyId: string;
  constituencyName: string;
  changeKind: 'voluntary_switch' | 'party_merger_2_3' | 'faction_split' | 'resignation';
  speakerStatus: 'pending_speaker' | 'disqualified_by_election' | 'exempt_merger' | 'resigned_by_election';
  seatCountsForMajority: boolean;
  notes: string;
}

export interface MlaVoteRecord {
  constituencyId: string;
  constituencyName: string;
  mlaName: string;
  partyId: string;
  vote: 'YES' | 'NO' | 'ABSTAIN' | 'ABSENT';
  rebelledWhip: boolean;
}

export type BillCategory =
  | 'State Budget'
  | 'Education'
  | 'Healthcare'
  | 'Agriculture'
  | 'Infrastructure'
  | 'Housing'
  | 'Employment'
  | 'Reservation & Caste Census'
  | 'Delimitation Proposal'
  | 'Social Welfare'
  | 'Industry & Investment'
  | 'Constitutional Resolution';

export interface LegislativeBill {
  id: string;
  title: string;
  category: BillCategory;
  summary: string;
  requiredThresholdType: 'simple_present' | 'absolute_145' | 'special_two_thirds';
  whipIssued: boolean;
  year: number;
  quarter: number;
  votesYes: number;
  votesNo: number;
  abstentions: number;
  absences: number;
  passed: boolean;
  mlaVotes: MlaVoteRecord[];
}

export interface DelimitationProposal {
  id: string;
  title: string;
  targetType: 'assembly_constituency' | 'bmc_ward' | 'reservation_rotation';
  districtId: string;
  affectedCount: number;
  populationShiftNote: string;
  proposedCategory?: ReservationCategory;
  stage: 'draft' | 'commission_review' | 'public_consultation' | 'approved_gazetted' | 'rejected';
  commissionRemarks: string;
}

export interface Ministry {
  id: string;
  name: string;
  departmentCode: string;
  ministerId: string | null;
  partyId: string | null;
  budgetCr: number;
  performance: number;
  publicApproval: number;
  activeProject: string;
  projectProgress: number;
}

export interface StateProject {
  id: string;
  name: string;
  sector: string;
  departmentCode: string;
  region: DivisionId | 'statewide';
  costCr: number;
  timelineQuarters: number;
  quartersElapsed: number;
  progress: number;
  impactApproval: number;
  status: 'planned' | 'active' | 'completed';
}

export interface MaharashtraEconomy {
  gsdpGrowthPct: number;
  stateRevenueCr: number;
  govExpenditureCr: number;
  stateDebtCr: number;
  employmentIndex: number; // 0-100
  industryIndex: number; // 0-100
  infrastructureIndex: number; // 0-100
  inflationPct: number;
  educationIndex: number; // 0-100
  healthcareIndex: number; // 0-100
  agricultureIndex: number; // 0-100
}

export interface VoterDemographicSegment {
  id: string;
  label: string;
  ageGroup: string;
  incomeBracket: string;
  occupation: string;
  educationLevel: string;
  setting: 'Urban' | 'Semi-Urban' | 'Rural';
  topPriority: string;
  serviceExpectation: number; // 0-100
  satisfaction: number; // 0-100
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
  municipalCommissionerName: string;
  commissionerDirective: string;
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
    drainage: number;
    hospitals: number;
    schools: number;
    wasteManagement: number;
    publicTransport: number;
    housing: number;
    redevelopment: number;
  };
}

export interface StateGovernment {
  isFormed: boolean;
  cmId: string | null;
  cmPartyId: string | null;
  deputyCmIds: string[];
  coalitionPartyIds: string[];
  outsideSupportPartyIds: string[];
  independentSupportCount: number;
  rulingSeats: number;
  oppositionSeats: number;
  coalitionStability: number;
  governorInvited: boolean;
  floorTestPassed: boolean;
  swornIn: boolean;
  year: number;
  quarter: number;
  stateTreasuryCr: number; // Strictly government-only
  developmentProgress: number;
  publicSatisfaction: number;
  oppositionStrength: number;
  promisesFulfilled: number;
  totalPromises: number;
  ministries: Ministry[];
  projects: StateProject[];
  lastSessionOutcome: string;
}

export interface CampaignLogItem {
  id: string;
  week: number;
  action: CampaignActionType;
  targetName: string;
  summary: string;
  impactPct: number;
  costCr: number;
}

export interface NewsItem {
  id: string;
  timestampLabel: string;
  channel: 'Rajneeti 24x7' | 'Maharashtra Herald' | 'Mantralaya Wire' | 'Civic Bulletin';
  headline: string;
  category: 'election' | 'alliance' | 'governance' | 'opposition' | 'bmc' | 'economy' | 'defection';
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
  graphicsQuality: GraphicsQuality;
  phase: GamePhase;
  electionMode: ElectionMode;
  scene3D: Scene3DMode;
  electionDateLabel: string;
  currentWeek: number;
  totalCampaignWeeks: number;
  politicalCapital: number;
  politicalNegotiationFundCr: number; // Separate configurable negotiation fund
  selectedDistrictId: string | null;
  selectedConstituencyId: string | null;
  playerPartyId: string;
  parties: PoliticalParty[];
  politicians: Politician[];
  alliances: AllianceAgreement[];
  // 5 completely separate, independent election databases
  elections: Record<ElectionMode, ElectionDataset>;
  winnersDatabase: ElectionResultRecord[];
  municipalConfig: MunicipalCorporationConfig;
  municipalGov: MunicipalGovernment;
  stateGov: StateGovernment;
  economy: MaharashtraEconomy;
  voterSegments: VoterDemographicSegment[];
  campaignFinance: CampaignFinanceState;
  personalFinance: PersonalFinanceState;
  recruitmentHistory: RecruitmentRecord[];
  antiDefectionCases: AntiDefectionCase[];
  legislativeBills: LegislativeBill[];
  delimitationProposals: DelimitationProposal[];
  campaignLogs: CampaignLogItem[];
  newsFeed: NewsItem[];
  electionHistory: ElectionHistoryEntry[];
  countingSpeed: 'live' | 'fast';
  soundMuted: boolean;
}

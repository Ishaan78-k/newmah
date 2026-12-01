import {
  CandidateRecord,
  Constituency,
  DelimitationProposal,
  ElectionDataset,
  ElectionMode,
  MaharashtraEconomy,
  Ministry,
  MunicipalCorporationConfig,
  PoliticalParty,
  Politician,
  ReservationCategory,
  ScenarioDefinition,
  StateProject,
  VoterDemographicSegment,
} from '../types/game';
import { MAHARASHTRA_DISTRICTS } from './maharashtraMapData';

const NAMED_AC_BY_DISTRICT: Record<string, string[]> = {
  mumbai_city: ['Colaba', 'Malabar Hill', 'Mumbadevi', 'Byculla', 'Worli', 'Shivadi', 'Dharavi', 'Sion Koliwada', 'Wadala', 'Mahim'],
  mumbai_suburban: [
    'Bandra West', 'Bandra East', 'Kurla', 'Kalina', 'Vandre East', 'Andheri West', 'Andheri East', 'Versova',
    'Goregaon', 'Malad West', 'Kandivali East', 'Borivali', 'Dahisar', 'Magathane', 'Mulund', 'Vikhroli',
    'Bhandup West', 'Ghatkopar West', 'Ghatkopar East', 'Chembur', 'Anushakti Nagar', 'Mankhurd Shivaji Nagar',
    'Dindoshi', 'Charkop', 'Jogeshwari East', 'Chandivali',
  ],
  thane: [
    'Kopri-Pachpakhadi', 'Thane City', 'Ovala-Majiwada', 'Mira Bhayandar', 'Airoli', 'Belapur', 'Kalyan West',
    'Kalyan East', 'Kalyan Rural', 'Dombivli', 'Bhiwandi West', 'Bhiwandi East', 'Bhiwandi Rural', 'Ambernath',
    'Ulhasnagar', 'Mumbra-Kalwa', 'Murbad', 'Shahapur',
  ],
  palghar: ['Vasai', 'Nalasopara', 'Boisar', 'Palghar', 'Dahanu', 'Vikramgad'],
  raigad: ['Panvel', 'Uran', 'Karjat', 'Alibag', 'Pen', 'Shrivardhan', 'Mahad'],
  ratnagiri: ['Dapoli', 'Guhagar', 'Chiplun', 'Ratnagiri', 'Rajapur'],
  sindhudurg: ['Kankavli', 'Kudal', 'Sawantwadi'],
  pune: [
    'Kasba Peth', 'Kothrud', 'Shivajinagar', 'Parvati', 'Pune Cantonment', 'Vadgaon Sheri', 'Hadapsar', 'Khadakwasla',
    'Pimpri', 'Chinchwad', 'Bhosari', 'Maval', 'Baramati', 'Indapur', 'Daund', 'Purandar', 'Bhor', 'Shirur',
    'Khed Alandi', 'Ambegaon', 'Junnar',
  ],
  satara: ['Satara', 'Karad South', 'Karad North', 'Patan', 'Koregaon', 'Wai', 'Phaltan', 'Man'],
  sangli: ['Sangli', 'Miraj', 'Islampur', 'Shirala', 'Palus-Kadegaon', 'Khanapur', 'Tasgaon', 'Jat'],
  kolhapur: ['Kolhapur South', 'Kolhapur North', 'Karvir', 'Kagal', 'Ichalkaranji', 'Hatkanangale', 'Shirol', 'Shahuwadi', 'Chandgad', 'Radhanagari'],
  solapur: ['Solapur City North', 'Solapur City Central', 'Solapur South', 'Akkalkot', 'Pandharpur', 'Sangole', 'Malshiras', 'Madha', 'Karmala', 'Barshi', 'Mohol'],
  nashik: [
    'Nashik Central', 'Nashik West', 'Nashik East', 'Deolali', 'Igatpuri', 'Sinnar', 'Niphad', 'Yeola',
    'Nandgaon', 'Malegaon Central', 'Malegaon Outer', 'Baglan', 'Kalwan', 'Dindori', 'Chandwad',
  ],
  dhule: ['Dhule City', 'Dhule Rural', 'Sakri', 'Sindkheda', 'Shirpur'],
  nandurbar: ['Nandurbar', 'Shahada', 'Navapur', 'Akkalkuwa'],
  jalgaon: ['Jalgaon City', 'Jalgaon Rural', 'Bhusawal', 'Jamner', 'Muktainagar', 'Raver', 'Amalner', 'Chalisgaon', 'Pachora', 'Erandol', 'Chopda'],
  ahilyanagar: ['Ahmednagar City', 'Shirdi', 'Sangamner', 'Kopargaon', 'Shrirampur', 'Rahuri', 'Nevasa', 'Shevgaon', 'Parner', 'Shrigonda', 'Karjat-Jamkhed', 'Akole'],
  chhatrapati_sambhajinagar: ['Aurangabad Central', 'Aurangabad West', 'Aurangabad East', 'Paithan', 'Gangapur', 'Vaijapur', 'Kannad', 'Phulambri', 'Sillod'],
  jalna: ['Jalna', 'Badnapur', 'Bhokardan', 'Partur', 'Ghansawangi'],
  beed: ['Beed', 'Parli', 'Georai', 'Majalgaon', 'Kaij', 'Ashti'],
  dharashiv: ['Osmanabad', 'Tuljapur', 'Umarga', 'Paranda'],
  latur: ['Latur City', 'Latur Rural', 'Ausa', 'Nilanga', 'Udgir', 'Ahmadpur'],
  parbhani: ['Parbhani', 'Jintur', 'Pathri', 'Gangakhed'],
  hingoli: ['Hingoli', 'Basmath', 'Kalamnuri'],
  nanded: ['Nanded North', 'Nanded South', 'Bhokar', 'Hadgaon', 'Kinwat', 'Deglur', 'Mukhed', 'Loha', 'Naigaon'],
  buldhana: ['Buldhana', 'Chikhli', 'Sindkhed Raja', 'Mehkar', 'Khamgaon', 'Jalgaon Jamod', 'Malkapur'],
  akola: ['Akola West', 'Akola East', 'Akot', 'Balapur', 'Murtizapur'],
  washim: ['Washim', 'Risod', 'Karanja'],
  amravati: ['Amravati', 'Badnera', 'Teosa', 'Dhamangaon Railway', 'Morshi', 'Achalpur', 'Daryapur', 'Melghat'],
  yavatmal: ['Yavatmal', 'Pusad', 'Digras', 'Umarkhed', 'Wani', 'Ralegaon', 'Arni'],
  wardha: ['Wardha', 'Hinganghat', 'Deoli', 'Arvi'],
  nagpur: ['Nagpur South West', 'Nagpur South', 'Nagpur East', 'Nagpur Central', 'Nagpur West', 'Nagpur North', 'Kamthi', 'Hingna', 'Katol', 'Savner', 'Ramtek', 'Umred'],
  bhandara: ['Bhandara', 'Tumsar', 'Sakoli'],
  gondia: ['Gondia', 'Tirora', 'Arjuni Morgaon', 'Amgaon'],
  chandrapur: ['Chandrapur', 'Ballarpur', 'Rajura', 'Warora', 'Chimur', 'Brahmapuri'],
  gadchiroli: ['Gadchiroli', 'Armori', 'Aheri'],
};

const LOK_SABHA_SEATS: { name: string; districtId: string }[] = [
  { name: 'Mumbai South', districtId: 'mumbai_city' },
  { name: 'Mumbai South Central', districtId: 'mumbai_city' },
  { name: 'Mumbai North', districtId: 'mumbai_suburban' },
  { name: 'Mumbai North West', districtId: 'mumbai_suburban' },
  { name: 'Mumbai North East', districtId: 'mumbai_suburban' },
  { name: 'Mumbai North Central', districtId: 'mumbai_suburban' },
  { name: 'Thane', districtId: 'thane' },
  { name: 'Kalyan', districtId: 'thane' },
  { name: 'Bhiwandi', districtId: 'thane' },
  { name: 'Palghar', districtId: 'palghar' },
  { name: 'Raigad', districtId: 'raigad' },
  { name: 'Ratnagiri-Sindhudurg', districtId: 'ratnagiri' },
  { name: 'Pune', districtId: 'pune' },
  { name: 'Baramati', districtId: 'pune' },
  { name: 'Maval', districtId: 'pune' },
  { name: 'Shirur', districtId: 'pune' },
  { name: 'Satara', districtId: 'satara' },
  { name: 'Madha', districtId: 'satara' },
  { name: 'Sangli', districtId: 'sangli' },
  { name: 'Kolhapur', districtId: 'kolhapur' },
  { name: 'Hatkanangale', districtId: 'kolhapur' },
  { name: 'Solapur', districtId: 'solapur' },
  { name: 'Nandurbar', districtId: 'nandurbar' },
  { name: 'Dhule', districtId: 'dhule' },
  { name: 'Jalgaon', districtId: 'jalgaon' },
  { name: 'Raver', districtId: 'jalgaon' },
  { name: 'Nashik', districtId: 'nashik' },
  { name: 'Dindori', districtId: 'nashik' },
  { name: 'Ahmednagar', districtId: 'ahilyanagar' },
  { name: 'Shirdi', districtId: 'ahilyanagar' },
  { name: 'Aurangabad', districtId: 'chhatrapati_sambhajinagar' },
  { name: 'Jalna', districtId: 'jalna' },
  { name: 'Beed', districtId: 'beed' },
  { name: 'Osmanabad', districtId: 'dharashiv' },
  { name: 'Latur', districtId: 'latur' },
  { name: 'Parbhani', districtId: 'parbhani' },
  { name: 'Hingoli', districtId: 'hingoli' },
  { name: 'Nanded', districtId: 'nanded' },
  { name: 'Buldhana', districtId: 'buldhana' },
  { name: 'Akola', districtId: 'akola' },
  { name: 'Amravati', districtId: 'amravati' },
  { name: 'Yavatmal-Washim', districtId: 'yavatmal' },
  { name: 'Wardha', districtId: 'wardha' },
  { name: 'Nagpur', districtId: 'nagpur' },
  { name: 'Ramtek', districtId: 'nagpur' },
  { name: 'Bhandara-Gondiya', districtId: 'bhandara' },
  { name: 'Chandrapur', districtId: 'chandrapur' },
  { name: 'Gadchiroli-Chimur', districtId: 'gadchiroli' },
];

export const MUNICIPAL_CORPORATIONS: MunicipalCorporationConfig[] = [
  { id: 'bmc', name: 'Brihanmumbai Municipal Corporation (BMC)', city: 'Mumbai', districtId: 'mumbai_suburban', totalWards: 227, majorityMark: 114, annualBudgetCr: 59954 },
  { id: 'pmc', name: 'Pune Municipal Corporation (PMC)', city: 'Pune', districtId: 'pune', totalWards: 165, majorityMark: 83, annualBudgetCr: 11600 },
  { id: 'nmc_nagpur', name: 'Nagpur Municipal Corporation (NMC)', city: 'Nagpur', districtId: 'nagpur', totalWards: 151, majorityMark: 76, annualBudgetCr: 5400 },
  { id: 'tmc', name: 'Thane Municipal Corporation (TMC)', city: 'Thane', districtId: 'thane', totalWards: 131, majorityMark: 66, annualBudgetCr: 5025 },
  { id: 'nmc_nashik', name: 'Nashik Municipal Corporation (NMC)', city: 'Nashik', districtId: 'nashik', totalWards: 122, majorityMark: 62, annualBudgetCr: 2890 },
];

export const MUNICIPAL_COUNCILS: MunicipalCorporationConfig[] = [
  { id: 'mc_satara', name: 'Satara Municipal Council', city: 'Satara', districtId: 'satara', totalWards: 40, majorityMark: 21, annualBudgetCr: 420 },
  { id: 'mc_baramati', name: 'Baramati Municipal Council', city: 'Baramati', districtId: 'pune', totalWards: 38, majorityMark: 20, annualBudgetCr: 510 },
  { id: 'mc_alibag', name: 'Alibag Municipal Council', city: 'Alibag', districtId: 'raigad', totalWards: 24, majorityMark: 13, annualBudgetCr: 195 },
  { id: 'mc_lonavala', name: 'Lonavala Municipal Council', city: 'Lonavala', districtId: 'pune', totalWards: 25, majorityMark: 13, annualBudgetCr: 240 },
];

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const LOCAL_SURNAMES = [
  'Patil', 'Deshmukh', 'Kulkarni', 'Jadhav', 'Pawar', 'Shinde', 'Chavan', 'Sawant', 'Rane', 'Bhosale',
  'Kamble', 'Gaikwad', 'More', 'Joshi', 'Gawande', 'Thakare', 'Naik', 'Wagh', 'Kale', 'Salunkhe',
];

const LOCAL_FIRSTNAMES_M = ['Rajesh', 'Sandeep', 'Prakash', 'Manoj', 'Vinayak', 'Santosh', 'Amol', 'Nitin', 'Dilip', 'Mahesh', 'Deepak', 'Ramesh', 'Yogesh', 'Vaibhav', 'Prashant'];
const LOCAL_FIRSTNAMES_F = ['Sunita', 'Meera', 'Anjali', 'Kavita', 'Shraddha', 'Sneha', 'Priya', 'Pallavi', 'Varsha', 'Archana'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || 'M') + (parts[1]?.[0] || '')).toUpperCase();
}

function getReservationCategory(seed: number): ReservationCategory {
  const mod = seed % 10;
  if (mod === 2) return 'SC';
  if (mod === 5) return 'ST';
  if (mod === 7) return 'OBC';
  if (mod === 9) return 'WOMEN';
  return 'GEN';
}

function buildPartySupport(
  parties: PoliticalParty[],
  division: Constituency['division'],
  seed: number,
  urbanShare: number
): Record<string, number> {
  const support: Record<string, number> = {};
  for (let i = 0; i < parties.length; i++) {
    const p = parties[i];
    const base = p.divisionStrength[division] ?? 40;
    const n = seededNoise(seed * 17 + i * 31);
    const urbanBias =
      p.ideology === 'Urban Civic Reform' || p.id === 'bjp' || p.id === 'ubt'
        ? (urbanShare - 0.5) * 14
        : p.ideology === 'Centrist Agrarian'
          ? (0.5 - urbanShare) * 14
          : 0;
    support[p.id] = Math.max(8, Math.round(base * (0.65 + n * 0.7) + urbanBias));
  }
  return support;
}

function buildCandidateRow(
  electionId: string,
  electionType: ElectionMode,
  seatId: string,
  seatName: string,
  districtId: string,
  seatCategory: ReservationCategory,
  seatNum: number,
  party: PoliticalParty,
  pIdx: number,
  matched?: Politician
): CandidateRecord {
  const isFemale = matched ? matched.gender === 'Female' : seatCategory === 'WOMEN' || (seatNum + pIdx) % 4 === 0;
  const fnPool = isFemale ? LOCAL_FIRSTNAMES_F : LOCAL_FIRSTNAMES_M;
  const fn = fnPool[(seatNum + pIdx * 3) % fnPool.length];
  const ln = LOCAL_SURNAMES[(seatNum * 2 + pIdx * 5) % LOCAL_SURNAMES.length];
  const name = matched ? matched.name : `${fn} ${ln}`;
  const popularity = matched ? matched.popularity : Math.round(45 + seededNoise(seatNum * 13 + pIdx) * 34);
  return {
    id: `cand_${electionId}_${seatId}_${party.id}`,
    politicianId: matched?.id,
    name,
    photoDataUrl: matched?.photoDataUrl || null,
    avatarInitials: matched?.avatarInitials || getInitials(name),
    partyId: party.id,
    electionId,
    electionType,
    constituencyId: seatId,
    constituencyName: seatName,
    districtId,
    gender: matched?.gender || (isFemale ? 'Female' : 'Male'),
    reservationCategory: seatCategory === 'WOMEN' ? 'WOMEN' : matched?.reservationCategory || seatCategory,
    experienceYears: matched?.experienceYears || 4 + ((seatNum + pIdx) % 18),
    popularity,
    publicReputation: matched?.publicApproval || popularity,
    loyalty: matched?.loyalty || Math.round(58 + seededNoise(seatNum * 19 + pIdx) * 35),
    allocatedBudgetCr: 0,
    spentCr: 0,
    visibilityBoost: 0,
    votes: 0,
    votePct: 0,
    status: 'nominated',
  };
}

export function generateAssemblyDataset(parties: PoliticalParty[], politicians: Politician[]): ElectionDataset {
  const electionId = 'elec_assembly_mh';
  const constituencies: Constituency[] = [];
  const candidates: CandidateRecord[] = [];
  let num = 1;

  for (const dist of MAHARASHTRA_DISTRICTS) {
    const names = NAMED_AC_BY_DISTRICT[dist.id] || [];
    for (let i = 0; i < dist.assemblySeats; i++) {
      const seatName = names[i] || `${dist.name} Seat ${i + 1}`;
      const id = `ac_${seatName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
      const category = getReservationCategory(num);
      const partySupport = buildPartySupport(parties, dist.division, num, dist.urbanShare);

      parties.forEach((p, idx) => {
        const matched = politicians.find(
          (pol) => pol.partyId === p.id && (pol.constituencyId === id || (i === 0 && pol.homeDistrictId === dist.id && !pol.constituencyId.startsWith('ls_')))
        );
        candidates.push(buildCandidateRow(electionId, 'assembly', id, seatName, dist.id, category, num, p, idx, matched));
      });

      constituencies.push({
        id,
        number: num,
        name: seatName,
        districtId: dist.id,
        division: dist.division,
        mode: 'assembly',
        reservationCategory: category,
        electorateSize: Math.round(285000 + seededNoise(num * 7) * 135000),
        turnoutPct: Number((58 + dist.urbanShare * -5 + seededNoise(num * 11) * 14).toFixed(1)),
        keyIssue: dist.keyIssues[i % dist.keyIssues.length],
        assignedPartyId: null,
        partySupport,
        totalVotesCast: 0,
        countedVotes: 0,
        countingRound: 0,
        maxRounds: 12,
        winnerCandidateId: null,
        winnerPartyId: null,
        winnerCandidateName: null,
        margin: 0,
        status: 'pending',
      });
      num++;
    }
  }

  return {
    electionId,
    electionType: 'assembly',
    label: 'Maharashtra Legislative Assembly (288 MLAs)',
    totalSeats: constituencies.length,
    majorityMark: 145,
    spendingCapPerCandidateCr: 0.4,
    constituencies,
    candidates,
    countingRound: 0,
    isCountingActive: false,
    isCompleted: false,
  };
}

export function generateLokSabhaDataset(parties: PoliticalParty[], politicians: Politician[]): ElectionDataset {
  const electionId = 'elec_loksabha_mh';
  const constituencies: Constituency[] = [];
  const candidates: CandidateRecord[] = [];

  LOK_SABHA_SEATS.forEach((ls, idx) => {
    const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === ls.districtId) || MAHARASHTRA_DISTRICTS[0];
    const num = idx + 1;
    const id = `ls_${ls.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    const category = getReservationCategory(num + 3);
    const partySupport = buildPartySupport(parties, dist.division, num + 500, dist.urbanShare);

    parties.forEach((p, pIdx) => {
      const matched = politicians.find((pol) => pol.partyId === p.id && pol.constituencyId === id);
      candidates.push(buildCandidateRow(electionId, 'lok_sabha', id, `${ls.name} (LS)`, dist.id, category, num + 500, p, pIdx, matched));
    });

    constituencies.push({
      id,
      number: num,
      name: `${ls.name} (LS)`,
      districtId: dist.id,
      division: dist.division,
      mode: 'lok_sabha',
      reservationCategory: category,
      electorateSize: Math.round(1720000 + seededNoise(num * 23) * 450000),
      turnoutPct: Number((55 + seededNoise(num * 29) * 14).toFixed(1)),
      keyIssue: dist.keyIssues[0],
      assignedPartyId: null,
      partySupport,
      totalVotesCast: 0,
      countedVotes: 0,
      countingRound: 0,
      maxRounds: 14,
      winnerCandidateId: null,
      winnerPartyId: null,
      winnerCandidateName: null,
      margin: 0,
      status: 'pending',
    });
  });

  return {
    electionId,
    electionType: 'lok_sabha',
    label: 'Lok Sabha Elections in Maharashtra (48 MPs)',
    totalSeats: constituencies.length,
    majorityMark: 25,
    spendingCapPerCandidateCr: 0.95,
    constituencies,
    candidates,
    countingRound: 0,
    isCountingActive: false,
    isCompleted: false,
  };
}

const BMC_ZONE_NAMES = [
  'Dahisar', 'Borivali', 'Kandivali', 'Malad', 'Goregaon', 'Andheri', 'Vile Parle', 'Bandra', 'Kurla',
  'Chembur', 'Ghatkopar', 'Vikhroli', 'Mulund', 'Bhandup', 'Dadar-Mahim', 'Worli-Lower Parel', 'Byculla', 'Colaba-Fort',
];

export function generateMunicipalDataset(
  mode: 'bmc' | 'municipal_corp' | 'municipal_council',
  config: MunicipalCorporationConfig,
  parties: PoliticalParty[],
  politicians: Politician[]
): ElectionDataset {
  const electionId = `elec_${mode}_${config.id}`;
  const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === config.districtId) || MAHARASHTRA_DISTRICTS[1];
  const constituencies: Constituency[] = [];
  const candidates: CandidateRecord[] = [];
  const offsetSeed = mode === 'bmc' ? 1200 : mode === 'municipal_corp' ? 2400 : 3600;

  for (let w = 1; w <= config.totalWards; w++) {
    const zoneName =
      config.id === 'bmc'
        ? BMC_ZONE_NAMES[w % BMC_ZONE_NAMES.length]
        : `${config.city} Ward Zone ${((w - 1) % 10) + 1}`;
    const id = `ward_${config.id}_${w}`;
    const seatName = `Ward ${w} · ${zoneName}`;
    const category = getReservationCategory(w + (mode === 'bmc' ? 0 : 1));
    const partySupport = buildPartySupport(parties, dist.division, w + offsetSeed, mode === 'municipal_council' ? 0.58 : 0.95);

    parties.forEach((p, idx) => {
      const matched = politicians.find((pol) => pol.partyId === p.id && pol.constituencyId === `ward_${config.id}_${w}`);
      candidates.push(buildCandidateRow(electionId, mode, id, seatName, dist.id, category, w + offsetSeed, p, idx, matched));
    });

    constituencies.push({
      id,
      number: w,
      name: seatName,
      districtId: dist.id,
      division: dist.division,
      mode,
      reservationCategory: category,
      electorateSize: Math.round((mode === 'municipal_council' ? 6500 : 48000) + seededNoise(w * 9) * (mode === 'municipal_council' ? 4000 : 24000)),
      turnoutPct: Number((48 + seededNoise(w * 11) * 16).toFixed(1)),
      keyIssue: ['Water & Drainage', 'Roads & Potholes', 'Civic Hospitals & Schools', 'Solid Waste & Transport'][w % 4],
      assignedPartyId: null,
      partySupport,
      totalVotesCast: 0,
      countedVotes: 0,
      countingRound: 0,
      maxRounds: 8,
      winnerCandidateId: null,
      winnerPartyId: null,
      winnerCandidateName: null,
      margin: 0,
      status: 'pending',
    });
  }

  return {
    electionId,
    electionType: mode,
    label:
      mode === 'bmc'
        ? `BMC Elections (${config.totalWards} Wards)`
        : `${config.name} (${config.totalWards} Wards)`,
    totalSeats: constituencies.length,
    majorityMark: Math.floor(constituencies.length / 2) + 1,
    spendingCapPerCandidateCr: mode === 'municipal_council' ? 0.08 : 0.15,
    constituencies,
    candidates,
    countingRound: 0,
    isCountingActive: false,
    isCompleted: false,
  };
}

export const INITIAL_MINISTRIES: Ministry[] = [
  { id: 'min_home', name: 'Home Department', departmentCode: 'HOME', ministerId: null, partyId: null, budgetCr: 28400, performance: 65, publicApproval: 62, activeProject: 'Smart Police & Coastal CCTV Grid', projectProgress: 38 },
  { id: 'min_finance', name: 'Finance & Planning', departmentCode: 'FIN', ministerId: null, partyId: null, budgetCr: 42000, performance: 68, publicApproval: 64, activeProject: 'State Fiscal Consolidation & Capex Bond', projectProgress: 42 },
  { id: 'min_urban', name: 'Urban Development', departmentCode: 'UDD', ministerId: null, partyId: null, budgetCr: 36500, performance: 67, publicApproval: 63, activeProject: 'MMR, Pune & Nagpur Metro Corridors', projectProgress: 45 },
  { id: 'min_rural', name: 'Rural Development', departmentCode: 'RDD', ministerId: null, partyId: null, budgetCr: 22000, performance: 64, publicApproval: 66, activeProject: 'Gram Sadak & Zilla Parishad Digital Mission', projectProgress: 34 },
  { id: 'min_pwd', name: 'Public Works Department (PWD)', departmentCode: 'PWD', ministerId: null, partyId: null, budgetCr: 31000, performance: 66, publicApproval: 61, activeProject: 'Konkan Coastal Highway & District Bridges', projectProgress: 40 },
  { id: 'min_water', name: 'Water Resources', departmentCode: 'WRD', ministerId: null, partyId: null, budgetCr: 26500, performance: 60, publicApproval: 59, activeProject: 'Marathwada Water Grid & Gosikhurd Canals', projectProgress: 28 },
  { id: 'min_agri', name: 'Agriculture', departmentCode: 'AGRI', ministerId: null, partyId: null, budgetCr: 24500, performance: 62, publicApproval: 60, activeProject: 'Nanaji Deshmukh Climate-Resilient Farming', projectProgress: 36 },
  { id: 'min_edu', name: 'School & Higher Education', departmentCode: 'EDU', ministerId: null, partyId: null, budgetCr: 29000, performance: 64, publicApproval: 65, activeProject: 'District Technical Universities & Model Schools', projectProgress: 32 },
  { id: 'min_health', name: 'Public Health & Medical Edu', departmentCode: 'HLTH', ministerId: null, partyId: null, budgetCr: 23500, performance: 63, publicApproval: 64, activeProject: '36 District Super-Specialty Cancer & Trauma Wings', projectProgress: 30 },
  { id: 'min_transport', name: 'Transport & Ports', departmentCode: 'TRNS', ministerId: null, partyId: null, budgetCr: 15800, performance: 61, publicApproval: 58, activeProject: 'MSRTC Electric Bus Fleet & Konkan Ferry', projectProgress: 35 },
  { id: 'min_industries', name: 'Industries & Investment', departmentCode: 'IND', ministerId: null, partyId: null, budgetCr: 19200, performance: 70, publicApproval: 67, activeProject: 'AURIC & Vidarbha EV-Semiconductor Cluster', projectProgress: 44 },
  { id: 'min_energy', name: 'Energy', departmentCode: 'ENGY', ministerId: null, partyId: null, budgetCr: 18400, performance: 62, publicApproval: 59, activeProject: 'Solar Krishi Vahini Agricultural Feeders', projectProgress: 39 },
  { id: 'min_tourism', name: 'Tourism & Culture', departmentCode: 'TOUR', ministerId: null, partyId: null, budgetCr: 6800, performance: 66, publicApproval: 68, activeProject: 'Sahyadri Forts & Ajanta-Ellora Heritage Circuit', projectProgress: 46 },
  { id: 'min_env', name: 'Environment & Climate', departmentCode: 'ENV', ministerId: null, partyId: null, budgetCr: 5400, performance: 63, publicApproval: 64, activeProject: 'Western Ghats Eco-Corridor & Urban Air Plan', projectProgress: 31 },
  { id: 'min_housing', name: 'Housing', departmentCode: 'HSG', ministerId: null, partyId: null, budgetCr: 17600, performance: 60, publicApproval: 57, activeProject: 'MHADA Affordable Towers & BDD Chawl Renewal', projectProgress: 33 },
  { id: 'min_social', name: 'Social Justice & Empowerment', departmentCode: 'SJ', ministerId: null, partyId: null, budgetCr: 16200, performance: 64, publicApproval: 65, activeProject: 'Hostel & Overseas Scholarship Expansion', projectProgress: 41 },
  { id: 'min_revenue', name: 'Revenue', departmentCode: 'REV', ministerId: null, partyId: null, budgetCr: 11200, performance: 65, publicApproval: 61, activeProject: 'Digital 7/12 Land Registry & E-Mutation', projectProgress: 52 },
  { id: 'min_law', name: 'Law and Judiciary', departmentCode: 'LAW', ministerId: null, partyId: null, budgetCr: 7900, performance: 66, publicApproval: 63, activeProject: 'Fast-Track District & Commercial Courts', projectProgress: 37 },
];

export const INITIAL_STATE_PROJECTS: StateProject[] = [
  { id: 'proj_metro', name: 'Mumbai-Pune-Nagpur Metro Phase II', sector: 'Metro & Transport', departmentCode: 'UDD', region: 'konkan', costCr: 18500, timelineQuarters: 8, quartersElapsed: 3, progress: 35, impactApproval: 6, status: 'active' },
  { id: 'proj_samruddhi', name: 'Shaktipeeth & Samruddhi Spur Expressways', sector: 'Roads & Highways', departmentCode: 'PWD', region: 'marathwada', costCr: 22000, timelineQuarters: 10, quartersElapsed: 2, progress: 22, impactApproval: 5, status: 'active' },
  { id: 'proj_watergrid', name: 'Marathwada-Vidarbha Drought Water Grid', sector: 'Water Management', departmentCode: 'WRD', region: 'marathwada', costCr: 16400, timelineQuarters: 12, quartersElapsed: 0, progress: 18, impactApproval: 8, status: 'planned' },
  { id: 'proj_agro', name: 'Vidarbha & North MH Agro-Processing Hubs', sector: 'Agriculture Support', departmentCode: 'AGRI', region: 'amravati', costCr: 9200, timelineQuarters: 6, quartersElapsed: 2, progress: 25, impactApproval: 6, status: 'active' },
  { id: 'proj_health', name: '36-District Medical & Trauma Network', sector: 'Hospitals', departmentCode: 'HLTH', region: 'statewide', costCr: 12800, timelineQuarters: 8, quartersElapsed: 0, progress: 20, impactApproval: 7, status: 'planned' },
  { id: 'proj_housing', name: 'Urban & Rural Affordable Housing Mission', sector: 'Housing Schemes', departmentCode: 'HSG', region: 'pune', costCr: 11500, timelineQuarters: 8, quartersElapsed: 2, progress: 28, impactApproval: 5, status: 'active' },
  { id: 'proj_edu', name: 'Skill Universities & Zilla Digital Schools', sector: 'Schools & Universities', departmentCode: 'EDU', region: 'nashik', costCr: 7400, timelineQuarters: 6, quartersElapsed: 2, progress: 30, impactApproval: 5, status: 'active' },
  { id: 'proj_industry', name: 'MIHAN & AURIC Semiconductor-EV Corridor', sector: 'Industrial & Employment', departmentCode: 'IND', region: 'nagpur', costCr: 14900, timelineQuarters: 10, quartersElapsed: 0, progress: 24, impactApproval: 7, status: 'planned' },
];

export const INITIAL_CIVIC_DEPARTMENTS = [
  { id: 'civ_roads', name: 'Roads, Bridges & Traffic', headName: 'Addl. Commissioner (Infra)', partyId: null, budgetCr: 11200, rating: 58 },
  { id: 'civ_water', name: 'Water Supply & Storm Drainage', headName: 'Hydraulic Engineer', partyId: null, budgetCr: 8900, rating: 61 },
  { id: 'civ_sanitation', name: 'Solid Waste & Sanitation', headName: 'Chief Sanitation Officer', partyId: null, budgetCr: 5400, rating: 60 },
  { id: 'civ_transport', name: 'BEST / City Public Transport', headName: 'Transport Undertaking GM', partyId: null, budgetCr: 6100, rating: 62 },
  { id: 'civ_housing', name: 'Slum Rehab & Civic Housing', headName: 'Civic Housing Director', partyId: null, budgetCr: 7300, rating: 55 },
  { id: 'civ_health_edu', name: 'Municipal Hospitals & Schools', headName: 'Civic Health & Edu Chief', partyId: null, budgetCr: 8400, rating: 64 },
];

export const INITIAL_MAHARASHTRA_ECONOMY: MaharashtraEconomy = {
  gsdpGrowthPct: 7.4,
  stateRevenueCr: 512000,
  govExpenditureCr: 548000,
  stateDebtCr: 711000,
  employmentIndex: 64,
  industryIndex: 72,
  infrastructureIndex: 68,
  inflationPct: 4.8,
  educationIndex: 67,
  healthcareIndex: 63,
  agricultureIndex: 59,
};

export const INITIAL_VOTER_SEGMENTS: VoterDemographicSegment[] = [
  {
    id: 'seg_urban_salaried',
    label: 'Urban Salaried & Tech Workforce',
    ageGroup: '24-42',
    incomeBracket: 'Middle / Upper-Middle',
    occupation: 'IT, Finance, Corporate & Services',
    educationLevel: 'Graduate / Postgraduate',
    setting: 'Urban',
    topPriority: 'Metro Transit, Affordable Housing & Jobs',
    serviceExpectation: 78,
    satisfaction: 59,
  },
  {
    id: 'seg_youth_students',
    label: 'College Youth & First-Time Voters',
    ageGroup: '18-25',
    incomeBracket: 'Lower-Middle / Student',
    occupation: 'Students, Exam Aspirants & Gig Workers',
    educationLevel: 'Higher Secondary / College',
    setting: 'Semi-Urban',
    topPriority: 'Public Recruitment, Skill Grants & Startups',
    serviceExpectation: 82,
    satisfaction: 52,
  },
  {
    id: 'seg_agrarian_farmers',
    label: 'Smallholder Farmers & Cooperative Growers',
    ageGroup: '30-60',
    incomeBracket: 'Low / Seasonal',
    occupation: 'Agriculture, Horticulture & Dairy',
    educationLevel: 'Primary / Secondary',
    setting: 'Rural',
    topPriority: 'Irrigation Grid, Crop MSP & Day Power',
    serviceExpectation: 74,
    satisfaction: 54,
  },
  {
    id: 'seg_informal_traders',
    label: 'MSME Traders, Artisans & Informal Labor',
    ageGroup: '26-55',
    incomeBracket: 'Lower / Middle',
    occupation: 'Retail Trade, Logistics & Manufacturing',
    educationLevel: 'Secondary / Diploma',
    setting: 'Urban',
    topPriority: 'Inflation Control, Credit Access & Civic Roads',
    serviceExpectation: 70,
    satisfaction: 56,
  },
  {
    id: 'seg_women_homemakers',
    label: 'Women Entrepreneurs & Homemakers',
    ageGroup: '25-58',
    incomeBracket: 'Mixed Income Brackets',
    occupation: 'Self-Help Groups, Teaching & Care Work',
    educationLevel: 'Mixed',
    setting: 'Semi-Urban',
    topPriority: 'Healthcare Access, Safety & Household Budget',
    serviceExpectation: 76,
    satisfaction: 61,
  },
  {
    id: 'seg_senior_retired',
    label: 'Senior Citizens & Pensioners',
    ageGroup: '60+',
    incomeBracket: 'Fixed / Pension',
    occupation: 'Retired Public & Private Sector',
    educationLevel: 'Mixed',
    setting: 'Urban',
    topPriority: 'Civic Hospitals, Water Supply & Pension Stability',
    serviceExpectation: 72,
    satisfaction: 60,
  },
];

export const INITIAL_DELIMITATION_PROPOSALS: DelimitationProposal[] = [
  {
    id: 'delim_mmr_urban',
    title: 'Thane-Palghar Rapid Urban Ward Realignment',
    targetType: 'assembly_constituency',
    districtId: 'thane',
    affectedCount: 6,
    populationShiftNote: 'Adjusts electoral parity across high-growth MMR suburban nodes.',
    proposedCategory: 'GEN',
    stage: 'commission_review',
    commissionRemarks: 'Delimitation Commission verifying 2026 projected electoral roll density.',
  },
  {
    id: 'delim_bmc_suburb',
    title: 'Eastern Suburbs Ward Boundary Harmonization',
    targetType: 'bmc_ward',
    districtId: 'mumbai_suburban',
    affectedCount: 14,
    populationShiftNote: 'Balances voter-per-ward population between Mulund, Bhandup & Kurla.',
    proposedCategory: 'WOMEN',
    stage: 'draft',
    commissionRemarks: 'Awaiting State Election Commission submission.',
  },
  {
    id: 'delim_marathwada_rot',
    title: 'Scheduled Caste & Women Reservation Rotation Cycle',
    targetType: 'reservation_rotation',
    districtId: 'latur',
    affectedCount: 9,
    populationShiftNote: 'Statutory periodic reservation rotation by independent panel.',
    proposedCategory: 'SC',
    stage: 'public_consultation',
    commissionRemarks: 'Public hearing objections open for 15 days.',
  },
];

export const GAME_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'scen_new_party',
    title: '01. Start a New Party from Zero',
    subtitle: 'Grassroots Challenger · Assembly Path',
    description:
      'Found your own Maharashtra political party with custom logo, colors, symbol, manifesto, and ₹250 Cr campaign treasury. Challenge established coalitions across 288 seats.',
    startingPhase: 'setup',
    electionMode: 'assembly',
    difficulty: 'realistic',
    playerPartyPresetId: 'custom',
    electionDateLabel: 'November General Assembly',
  },
  {
    id: 'scen_established',
    title: '02. Lead an Established Party',
    subtitle: 'Full Strategic Campaign · 288 Assembly Seats',
    description:
      'Take command of any major Maharashtra party, negotiate seat-sharing alliances, allocate ₹250 Cr campaign treasury, and contest all 288 Assembly seats.',
    startingPhase: 'setup',
    electionMode: 'assembly',
    difficulty: 'realistic',
    playerPartyPresetId: 'bjp',
    electionDateLabel: 'October General Assembly',
  },
  {
    id: 'scen_pre_assembly',
    title: '03. Final Sprint Before Assembly Polls',
    subtitle: 'High-Stakes 4-Week Campaign & Live Counting',
    description:
      'Jump directly into the decisive final campaign stretch with pre-set alliances active. Manage rallies, candidate budgets, and live 288-seat FPTP counting.',
    startingPhase: 'campaign',
    electionMode: 'assembly',
    difficulty: 'hardball',
    playerPartyPresetId: 'ubt',
    electionDateLabel: 'Polling Week Imminent',
  },
  {
    id: 'scen_bmc',
    title: '04. Battle for BMC & Civic Corporations',
    subtitle: '227 Mumbai Wards · Indirect Mayor Election',
    description:
      'Campaign ward-by-ward across 227 BMC seats (or switch to PMC, Nagpur, Thane, Nashik, or Municipal Councils), count corporator votes, and elect the Mayor.',
    startingPhase: 'campaign',
    electionMode: 'bmc',
    difficulty: 'realistic',
    playerPartyPresetId: 'shs',
    electionDateLabel: 'BMC Municipal Polls',
  },
  {
    id: 'scen_hung_assembly',
    title: '05. Hung Assembly Coalition Crisis',
    subtitle: 'No Single Party Near 145 · Mantralaya Deadlock',
    description:
      'The 288-seat verdict is fractured with no outright majority. Broker post-poll alliances, recruit winning opposition/independent MLAs, pick a consensus CM, and prove majority.',
    startingPhase: 'government_formation',
    electionMode: 'assembly',
    difficulty: 'hardball',
    playerPartyPresetId: 'ncpsp',
    electionDateLabel: 'Post-Poll Mandate Crisis',
  },
  {
    id: 'scen_chief_minister',
    title: '06. Govern as Chief Minister (Mantralaya)',
    subtitle: '5-Year Administration · 18 Ministries & State Budget',
    description:
      'Begin immediately after winning a majority. Assign your 18-ministry cabinet respecting coalition pacts, pass 288-MLA Assembly bills, and grow Maharashtra’s economy.',
    startingPhase: 'governance',
    electionMode: 'assembly',
    difficulty: 'realistic',
    playerPartyPresetId: 'bjp',
    electionDateLabel: 'Year 1 · Mantralaya Term',
  },
  {
    id: 'scen_opposition',
    title: '07. Leader of Opposition Challenge',
    subtitle: 'Expose Floor Weaknesses · Win Next Mandate',
    description:
      'Lead the Opposition in Vidhan Bhavan, trigger no-confidence motions, negotiate with dissatisfied MLAs under 10th Schedule rules, and build a winning front.',
    startingPhase: 'governance',
    electionMode: 'assembly',
    difficulty: 'hardball',
    playerPartyPresetId: 'inc',
    electionDateLabel: 'Opposition Floor Offensive',
  },
];

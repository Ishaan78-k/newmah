import {
  Constituency,
  Ministry,
  MunicipalCorporationConfig,
  PoliticalParty,
  Politician,
  ScenarioDefinition,
  StateProject,
} from '../types/game';
import { MAHARASHTRA_DISTRICTS } from './maharashtraMapData';

// Iconic named Maharashtra Assembly seats per district (remaining seats per district use numbered taluka names)
const NAMED_AC_BY_DISTRICT: Record<string, string[]> = {
  mumbai_city: [
    'Colaba',
    'Malabar Hill',
    'Mumbadevi',
    'Byculla',
    'Worli',
    'Shivadi',
    'Dharavi',
    'Sion Koliwada',
    'Wadala',
    'Mahim',
  ],
  mumbai_suburban: [
    'Bandra West',
    'Bandra East',
    'Kurla',
    'Kalina',
    'Vandre East',
    'Andheri West',
    'Andheri East',
    'Versova',
    'Goregaon',
    'Malad West',
    'Kandivali East',
    'Borivali',
    'Dahisar',
    'Magathane',
    'Mulund',
    'Vikhroli',
    'Bhandup West',
    'Ghatkopar West',
    'Ghatkopar East',
    'Chembur',
    'Anushakti Nagar',
    'Mankhurd Shivaji Nagar',
    'Dindoshi',
    'Charkop',
    'Jogeshwari East',
    'Chandivali',
  ],
  thane: [
    'Kopri-Pachpakhadi',
    'Thane City',
    'Ovala-Majiwada',
    'Mira Bhayandar',
    'Airoli',
    'Belapur',
    'Kalyan West',
    'Kalyan East',
    'Kalyan Rural',
    'Dombivli',
    'Bhiwandi West',
    'Bhiwandi East',
    'Bhiwandi Rural',
    'Ambernath',
    'Ulhasnagar',
    'Mumbra-Kalwa',
    'Murbad',
    'Shahapur',
  ],
  palghar: ['Vasai', 'Nalasopara', 'Boisar', 'Palghar', 'Dahanu', 'Vikramgad'],
  raigad: ['Panvel', 'Uran', 'Karjat', 'Alibag', 'Pen', 'Shrivardhan', 'Mahad'],
  ratnagiri: ['Dapoli', 'Guhagar', 'Chiplun', 'Ratnagiri', 'Rajapur'],
  sindhudurg: ['Kankavli', 'Kudal', 'Sawantwadi'],
  pune: [
    'Kasba Peth',
    'Kothrud',
    'Shivajinagar',
    'Parvati',
    'Pune Cantonment',
    'Vadgaon Sheri',
    'Hadapsar',
    'Khadakwasla',
    'Pimpri',
    'Chinchwad',
    'Bhosari',
    'Maval',
    'Baramati',
    'Indapur',
    'Daund',
    'Purandar',
    'Bhor',
    'Shirur',
    'Khed Alandi',
    'Ambegaon',
    'Junnar',
  ],
  satara: ['Satara', 'Karad South', 'Karad North', 'Patan', 'Koregaon', 'Wai', 'Phaltan', 'Man'],
  sangli: ['Sangli', 'Miraj', 'Islampur', 'Shirala', 'Palus-Kadegaon', 'Khanapur', 'Tasgaon', 'Jat'],
  kolhapur: [
    'Kolhapur South',
    'Kolhapur North',
    'Karvir',
    'Kagal',
    'Ichalkaranji',
    'Hatkanangale',
    'Shirol',
    'Shahuwadi',
    'Chandgad',
    'Radhanagari',
  ],
  solapur: [
    'Solapur City North',
    'Solapur City Central',
    'Solapur South',
    'Akkalkot',
    'Pandharpur',
    'Sangole',
    'Malshiras',
    'Madha',
    'Karmala',
    'Barshi',
    'Mohol',
  ],
  nashik: [
    'Nashik Central',
    'Nashik West',
    'Nashik East',
    'Deolali',
    'Igatpuri',
    'Sinnar',
    'Niphad',
    'Yeola',
    'Nandgaon',
    'Malegaon Central',
    'Malegaon Outer',
    'Baglan',
    'Kalwan',
    'Dindori',
    'Chandwad',
  ],
  dhule: ['Dhule City', 'Dhule Rural', 'Sakri', 'Sindkheda', 'Shirpur'],
  nandurbar: ['Nandurbar', 'Shahada', 'Navapur', 'Akkalkuwa'],
  jalgaon: [
    'Jalgaon City',
    'Jalgaon Rural',
    'Bhusawal',
    'Jamner',
    'Muktainagar',
    'Raver',
    'Amalner',
    'Chalisgaon',
    'Pachora',
    'Erandol',
    'Chopda',
  ],
  ahilyanagar: [
    'Ahmednagar City',
    'Shirdi',
    'Sangamner',
    'Kopargaon',
    'Shrirampur',
    'Rahuri',
    'Nevasa',
    'Shevgaon',
    'Parner',
    'Shrigonda',
    'Karjat-Jamkhed',
    'Akole',
  ],
  chhatrapati_sambhajinagar: [
    'Aurangabad Central',
    'Aurangabad West',
    'Aurangabad East',
    'Paithan',
    'Gangapur',
    'Vaijapur',
    'Kannad',
    'Phulambri',
    'Sillod',
  ],
  jalna: ['Jalna', 'Badnapur', 'Bhokardan', 'Partur', 'Ghansawangi'],
  beed: ['Beed', 'Parli', 'Georai', 'Majalgaon', 'Kaij', 'Ashti'],
  dharashiv: ['Osmanabad', 'Tuljapur', 'Umarga', 'Paranda'],
  latur: ['Latur City', 'Latur Rural', 'Ausa', 'Nilanga', 'Udgir', 'Ahmadpur'],
  parbhani: ['Parbhani', 'Jintur', 'Pathri', 'Gangakhed'],
  hingoli: ['Hingoli', 'Basmath', 'Kalamnuri'],
  nanded: [
    'Nanded North',
    'Nanded South',
    'Bhokar',
    'Hadgaon',
    'Kinwat',
    'Deglur',
    'Mukhed',
    'Loha',
    'Naigaon',
  ],
  buldhana: ['Buldhana', 'Chikhli', 'Sindkhed Raja', 'Mehkar', 'Khamgaon', 'Jalgaon Jamod', 'Malkapur'],
  akola: ['Akola West', 'Akola East', 'Akot', 'Balapur', 'Murtizapur'],
  washim: ['Washim', 'Risod', 'Karanja'],
  amravati: ['Amravati', 'Badnera', 'Teosa', 'Dhamangaon Railway', 'Morshi', 'Achalpur', 'Daryapur', 'Melghat'],
  yavatmal: ['Yavatmal', 'Pusad', 'Digras', 'Umarkhed', 'Wani', 'Ralegaon', 'Arni'],
  wardha: ['Wardha', 'Hinganghat', 'Deoli', 'Arvi'],
  nagpur: [
    'Nagpur South West',
    'Nagpur South',
    'Nagpur East',
    'Nagpur Central',
    'Nagpur West',
    'Nagpur North',
    'Kamthi',
    'Hingna',
    'Katol',
    'Savner',
    'Ramtek',
    'Umred',
  ],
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
  {
    id: 'bmc',
    name: 'Brihanmumbai Municipal Corporation (BMC)',
    city: 'Mumbai',
    districtId: 'mumbai_suburban',
    totalWards: 227,
    majorityMark: 114,
    annualBudgetCr: 59954,
  },
  {
    id: 'pmc',
    name: 'Pune Municipal Corporation (PMC)',
    city: 'Pune',
    districtId: 'pune',
    totalWards: 165,
    majorityMark: 83,
    annualBudgetCr: 11600,
  },
  {
    id: 'nmc_nagpur',
    name: 'Nagpur Municipal Corporation (NMC)',
    city: 'Nagpur',
    districtId: 'nagpur',
    totalWards: 151,
    majorityMark: 76,
    annualBudgetCr: 5400,
  },
  {
    id: 'tmc',
    name: 'Thane Municipal Corporation (TMC)',
    city: 'Thane',
    districtId: 'thane',
    totalWards: 131,
    majorityMark: 66,
    annualBudgetCr: 5025,
  },
  {
    id: 'nmc_nashik',
    name: 'Nashik Municipal Corporation (NMC)',
    city: 'Nashik',
    districtId: 'nashik',
    totalWards: 122,
    majorityMark: 62,
    annualBudgetCr: 2890,
  },
];

// Deterministic hash for consistent yet rich constituency variance
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const LOCAL_SURNAMES = [
  'Patil',
  'Deshmukh',
  'Kulkarni',
  'Jadhav',
  'Pawar',
  'Shinde',
  'Chavan',
  'Sawant',
  'Rane',
  'Bhosale',
  'Kamble',
  'Gaikwad',
  'More',
  'Joshi',
  'Gawande',
  'Thakare',
  'Naik',
  'Wagh',
  'Kale',
  'Salunkhe',
];

const LOCAL_FIRSTNAMES = [
  'Rajesh',
  'Sandeep',
  'Prakash',
  'Sunita',
  'Manoj',
  'Vinayak',
  'Meera',
  'Santosh',
  'Amol',
  'Nitin',
  'Anjali',
  'Dilip',
  'Mahesh',
  'Deepak',
  'Kavita',
  'Ramesh',
  'Yogesh',
  'Vaibhav',
  'Shraddha',
  'Prashant',
];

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

export function generateAssemblyConstituencies(
  parties: PoliticalParty[],
  politicians: Politician[]
): Constituency[] {
  const result: Constituency[] = [];
  let num = 1;

  for (const dist of MAHARASHTRA_DISTRICTS) {
    const names = NAMED_AC_BY_DISTRICT[dist.id] || [];
    for (let i = 0; i < dist.assemblySeats; i++) {
      const seatName = names[i] || `${dist.name} Seat ${i + 1}`;
      const id = `ac_${seatName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
      const partySupport = buildPartySupport(parties, dist.division, num, dist.urbanShare);

      const candidates = parties.map((p, idx) => {
        const matched = politicians.find(
          (pol) => pol.partyId === p.id && (pol.constituencyId === id || (i === 0 && pol.homeDistrictId === dist.id))
        );
        const fn = LOCAL_FIRSTNAMES[(num + idx * 3) % LOCAL_FIRSTNAMES.length];
        const ln = LOCAL_SURNAMES[(num * 2 + idx * 5) % LOCAL_SURNAMES.length];
        return {
          id: `cand_${id}_${p.id}`,
          name: matched ? matched.name : `${fn} ${ln}`,
          partyId: p.id,
          politicianId: matched?.id,
          reputation: matched ? matched.popularity : Math.round(46 + seededNoise(num * 13 + idx) * 32),
          votes: 0,
        };
      });

      result.push({
        id,
        number: num,
        name: seatName,
        districtId: dist.id,
        division: dist.division,
        mode: 'assembly',
        electorateSize: Math.round(285000 + seededNoise(num * 7) * 135000),
        turnoutPct: Number((58 + dist.urbanShare * -5 + seededNoise(num * 11) * 14).toFixed(1)),
        keyIssue: dist.keyIssues[i % dist.keyIssues.length],
        assignedPartyId: null,
        candidates,
        partySupport,
        totalVotesCast: 0,
        countedVotes: 0,
        countingRound: 0,
        maxRounds: 12,
        winnerPartyId: null,
        winnerCandidateName: null,
        margin: 0,
        status: 'pending',
      });
      num++;
    }
  }
  return result;
}

export function generateLokSabhaConstituencies(
  parties: PoliticalParty[],
  politicians: Politician[]
): Constituency[] {
  return LOK_SABHA_SEATS.map((ls, idx) => {
    const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === ls.districtId) || MAHARASHTRA_DISTRICTS[0];
    const num = idx + 1;
    const id = `ls_${ls.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    const partySupport = buildPartySupport(parties, dist.division, num + 500, dist.urbanShare);

    const candidates = parties.map((p, pIdx) => {
      const matched = politicians.find((pol) => pol.partyId === p.id && pol.constituencyId === id);
      const fn = LOCAL_FIRSTNAMES[(num + pIdx * 7) % LOCAL_FIRSTNAMES.length];
      const ln = LOCAL_SURNAMES[(num * 3 + pIdx * 4) % LOCAL_SURNAMES.length];
      return {
        id: `cand_${id}_${p.id}`,
        name: matched ? matched.name : `${fn} ${ln}`,
        partyId: p.id,
        politicianId: matched?.id,
        reputation: matched ? matched.popularity : Math.round(52 + seededNoise(num * 19 + pIdx) * 30),
        votes: 0,
      };
    });

    return {
      id,
      number: num,
      name: `${ls.name} (LS)`,
      districtId: dist.id,
      division: dist.division,
      mode: 'lok_sabha',
      electorateSize: Math.round(1720000 + seededNoise(num * 23) * 450000),
      turnoutPct: Number((55 + seededNoise(num * 29) * 14).toFixed(1)),
      keyIssue: dist.keyIssues[0],
      assignedPartyId: null,
      candidates,
      partySupport,
      totalVotesCast: 0,
      countedVotes: 0,
      countingRound: 0,
      maxRounds: 14,
      winnerPartyId: null,
      winnerCandidateName: null,
      margin: 0,
      status: 'pending',
    };
  });
}

const BMC_ZONE_NAMES = [
  'Dahisar',
  'Borivali',
  'Kandivali',
  'Malad',
  'Goregaon',
  'Andheri',
  'Vile Parle',
  'Bandra',
  'Kurla',
  'Chembur',
  'Ghatkopar',
  'Vikhroli',
  'Mulund',
  'Bhandup',
  'Dadar-Mahim',
  'Worli-Lower Parel',
  'Byculla',
  'Colaba-Fort',
];

export function generateMunicipalWards(
  config: MunicipalCorporationConfig,
  parties: PoliticalParty[],
  politicians: Politician[]
): Constituency[] {
  const dist = MAHARASHTRA_DISTRICTS.find((d) => d.id === config.districtId) || MAHARASHTRA_DISTRICTS[1];
  const wards: Constituency[] = [];
  for (let w = 1; w <= config.totalWards; w++) {
    const zoneName =
      config.id === 'bmc'
        ? BMC_ZONE_NAMES[w % BMC_ZONE_NAMES.length]
        : `${config.city} Zone ${((w - 1) % 12) + 1}`;
    const id = `ward_${config.id}_${w}`;
    const partySupport = buildPartySupport(parties, dist.division, w + 1200, 0.95);

    const candidates = parties.map((p, idx) => {
      const matched = politicians.find((pol) => pol.partyId === p.id && pol.constituencyId === `ward_${w}`);
      const fn = LOCAL_FIRSTNAMES[(w + idx * 5) % LOCAL_FIRSTNAMES.length];
      const ln = LOCAL_SURNAMES[(w * 2 + idx * 3) % LOCAL_SURNAMES.length];
      return {
        id: `cand_${id}_${p.id}`,
        name: matched ? matched.name : `${fn} ${ln}`,
        partyId: p.id,
        politicianId: matched?.id,
        reputation: matched ? matched.popularity : Math.round(45 + seededNoise(w * 7 + idx) * 34),
        votes: 0,
      };
    });

    wards.push({
      id,
      number: w,
      name: `Ward ${w} · ${zoneName}`,
      districtId: dist.id,
      division: dist.division,
      mode: 'municipal',
      electorateSize: Math.round(48000 + seededNoise(w * 9) * 24000),
      turnoutPct: Number((48 + seededNoise(w * 11) * 15).toFixed(1)),
      keyIssue: ['Water & Drainage', 'Roads & Potholes', 'Civic Hospitals', 'Solid Waste & Transport'][w % 4],
      assignedPartyId: null,
      candidates,
      partySupport,
      totalVotesCast: 0,
      countedVotes: 0,
      countingRound: 0,
      maxRounds: 8,
      winnerPartyId: null,
      winnerCandidateName: null,
      margin: 0,
      status: 'pending',
    });
  }
  return wards;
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
  { id: 'proj_metro', name: 'Mumbai-Pune-Nagpur Metro Phase II', sector: 'Metro & Transport', region: 'konkan', costCr: 18500, progress: 35, impactApproval: 6, status: 'active' },
  { id: 'proj_samruddhi', name: 'Shaktipeeth & Samruddhi Spur Expressways', sector: 'Roads & Highways', region: 'marathwada', costCr: 22000, progress: 22, impactApproval: 5, status: 'active' },
  { id: 'proj_watergrid', name: 'Marathwada-Vidarbha Drought Water Grid', sector: 'Water Management', region: 'marathwada', costCr: 16400, progress: 18, impactApproval: 8, status: 'planned' },
  { id: 'proj_agro', name: 'Vidarbha & North MH Agro-Processing Hubs', sector: 'Agriculture Support', region: 'amravati', costCr: 9200, progress: 25, impactApproval: 6, status: 'active' },
  { id: 'proj_health', name: '36-District Medical & Trauma Network', sector: 'Hospitals', region: 'statewide', costCr: 12800, progress: 20, impactApproval: 7, status: 'planned' },
  { id: 'proj_housing', name: 'Urban & Rural Affordable Housing Mission', sector: 'Housing Schemes', region: 'pune', costCr: 11500, progress: 28, impactApproval: 5, status: 'active' },
  { id: 'proj_edu', name: 'Skill Universities & Zilla Digital Schools', sector: 'Schools & Universities', region: 'nashik', costCr: 7400, progress: 30, impactApproval: 5, status: 'active' },
  { id: 'proj_industry', name: 'MIHAN & AURIC Semiconductor-EV Corridor', sector: 'Industrial & Employment', region: 'nagpur', costCr: 14900, progress: 24, impactApproval: 7, status: 'planned' },
];

export const INITIAL_CIVIC_DEPARTMENTS = [
  { id: 'civ_roads', name: 'Roads, Bridges & Traffic', headName: 'Addl. Commissioner (Infra)', partyId: null, budgetCr: 11200, rating: 58 },
  { id: 'civ_water', name: 'Water Supply & Storm Drainage', headName: 'Hydraulic Engineer', partyId: null, budgetCr: 8900, rating: 61 },
  { id: 'civ_sanitation', name: 'Solid Waste & Sanitation', headName: 'Chief Sanitation Officer', partyId: null, budgetCr: 5400, rating: 60 },
  { id: 'civ_transport', name: 'BEST / City Public Transport', headName: 'Transport Undertaking GM', partyId: null, budgetCr: 6100, rating: 62 },
  { id: 'civ_housing', name: 'Slum Rehab & Civic Housing', headName: 'Civic Housing Director', partyId: null, budgetCr: 7300, rating: 55 },
  { id: 'civ_health_edu', name: 'Municipal Hospitals & Schools', headName: 'Civic Health & Edu Chief', partyId: null, budgetCr: 8400, rating: 64 },
];

export const GAME_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'scen_new_party',
    title: '01. Start a New Party from Zero',
    subtitle: 'Grassroots Challenger · Assembly Path',
    description:
      'Found your own Maharashtra political party with custom colors, symbol, manifesto, and cadre. Build regional strength from scratch and challenge established coalitions across 288 seats.',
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
      'Take command of any major Maharashtra party (BJP, Shiv Sena, SS-UBT, Congress, NCP, NCP-SP, MNS, or VBA), negotiate seat-sharing alliances, and contest all 288 seats.',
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
      'Jump directly into the decisive final campaign stretch with pre-set alliances active. Manage rallies, debates, and seat adjustments before 288-seat counting begins.',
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
      'Focus on Asia’s largest civic body. Campaign ward-by-ward across 227 BMC seats (or switch to Pune, Nagpur, Thane, Nashik), count corporator votes, and elect the Mayor on the House floor.',
    startingPhase: 'campaign',
    electionMode: 'municipal',
    difficulty: 'realistic',
    playerPartyPresetId: 'shs',
    electionDateLabel: 'BMC Municipal Polls',
  },
  {
    id: 'scen_hung_assembly',
    title: '05. Hung Assembly Coalition Crisis',
    subtitle: 'No Single Party Near 145 · Mantralaya Deadlock',
    description:
      'The 288-seat verdict is fractured with no outright majority. Broker post-poll alliances, win independent MLAs, pick a consensus CM, allocate 18 ministries, and survive a floor test.',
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
      'Begin immediately after winning a majority. Select your cabinet across 18 ministries, take the Mantralaya oath, launch mega infrastructure projects, and defend your majority across Assembly sessions.',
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
      'Lead the Opposition in Vidhan Bhavan, trigger no-confidence motions, woo disgruntled coalition allies, build a Maha-front, and prepare to win the next general election.',
    startingPhase: 'governance',
    electionMode: 'assembly',
    difficulty: 'hardball',
    playerPartyPresetId: 'inc',
    electionDateLabel: 'Opposition Floor Offensive',
  },
];

import {
  DifficultyLevel,
  GameSaveFile,
  KeyBindingMap,
  LandmarkNode,
  LeaderboardEntry,
  SeasonId,
  VehicleBuild,
} from '../types/game';
import {
  createBuildFromCatalog,
  STARTER_VEHICLE_IDS,
  VEHICLE_CATALOG,
} from './vehicleCatalog';

export const WORLD_HALF_SIZE = 340;

export interface RoadSegment {
  id: string;
  name: string;
  orientation: 'ns' | 'ew';
  coord: number; // x for ns, z for ew
  start: number;
  end: number;
  width: number;
  lanes: number;
  districtStyle: 'township' | 'arterial' | 'boulevard';
}

export const ROAD_NETWORK: RoadSegment[] = [
  // Solomon Mahlangu Drive (M10) — Primary North-South Spine connecting Mamelodi to Pretoria East
  {
    id: 'solomon_mahlangu',
    name: 'Solomon Mahlangu Dr (M10)',
    orientation: 'ns',
    coord: 0,
    start: -290,
    end: 300,
    width: 18,
    lanes: 4,
    districtStyle: 'arterial',
  },
  // Tsamaya Avenue — Main East-West Mamelodi Spine
  {
    id: 'tsamaya_ave',
    name: 'Tsamaya Avenue',
    orientation: 'ew',
    coord: -160,
    start: -290,
    end: 280,
    width: 16,
    lanes: 4,
    districtStyle: 'township',
  },
  // Hinterland / Denneboom Station Feeder (West N-S)
  {
    id: 'denneboom_rd',
    name: 'Waltloo & Denneboom Rd',
    orientation: 'ns',
    coord: -210,
    start: -260,
    end: 290,
    width: 14,
    lanes: 2,
    districtStyle: 'township',
  },
  // Mamelodi East / Lusaka Drive (East N-S)
  {
    id: 'lusaka_dr',
    name: 'Tsamaya East / Silver Lakes Blvd',
    orientation: 'ns',
    coord: 200,
    start: -250,
    end: 290,
    width: 14,
    lanes: 2,
    districtStyle: 'boulevard',
  },
  // N4 / Nellmapius Gateway Corridor (Mid E-W)
  {
    id: 'n4_gateway',
    name: 'N4 Gateway / Lynnwood Link',
    orientation: 'ew',
    coord: 40,
    start: -280,
    end: 280,
    width: 18,
    lanes: 4,
    districtStyle: 'arterial',
  },
  // Menlyn / Atterbury Boulevard (South E-W Pretoria East)
  {
    id: 'menlyn_blvd',
    name: 'Atterbury & Menlyn Blvd',
    orientation: 'ew',
    coord: 230,
    start: -270,
    end: 270,
    width: 18,
    lanes: 4,
    districtStyle: 'boulevard',
  },
];

export const LANDMARKS: LandmarkNode[] = [
  {
    id: 'denneboom',
    name: 'Denneboom Station & Rank',
    district: 'Mamelodi West',
    street: 'Tsamaya Ave & Denneboom Rd',
    x: -210,
    z: -160,
    radius: 26,
    color: '#F59E0B',
    tag: 'Transit Hub',
    description: 'Bustling rail interchange and Quantum taxi rank with high commuter demand.',
    streetViewHeading: 0.7,
    ambientType: 'taxi_rank',
  },
  {
    id: 'mamelodi_crossing',
    name: 'Mamelodi Crossing',
    district: 'Mamelodi West',
    street: 'Tsamaya Ave West',
    x: -110,
    z: -135,
    radius: 24,
    color: '#22D3EE',
    tag: 'Retail & Car Wash',
    description: 'Busy retail plaza featuring a weekend stance hangout and kasi car wash bay.',
    streetViewHeading: 2.3,
    ambientType: 'mall',
  },
  {
    id: 'mams_mall',
    name: 'Mams Mall (Mahube Valley)',
    district: 'Mamelodi East',
    street: 'Solomon Mahlangu & Tsamaya',
    x: 22,
    z: -160,
    radius: 28,
    color: '#10B981',
    tag: 'Flagship Mall',
    description: 'Flagship intersection anchor linking Mahube Valley to Solomon Mahlangu Drive.',
    streetViewHeading: -0.9,
    ambientType: 'mall',
  },
  {
    id: 'tsamaya_shisanyama',
    name: 'Tsamaya Chisa Nyama & Lounge',
    district: 'Mamelodi East',
    street: 'Tsamaya Ave East',
    x: 200,
    z: -160,
    radius: 24,
    color: '#FB7185',
    tag: 'Stance & Braai',
    description: 'Deep-bass Amapiano hangout, braai smoke, and low-ride stance showcase pad.',
    streetViewHeading: -2.4,
    ambientType: 'shisanyama',
  },
  {
    id: 'nellmapius_gate',
    name: 'Solomon Mahlangu N4 Gate',
    district: 'Nellmapius Corridor',
    street: 'Solomon Mahlangu & N4 Link',
    x: 0,
    z: 40,
    radius: 26,
    color: '#FBBF24',
    tag: 'Arterial Junction',
    description: 'High-speed arterial crossing with metro roadblocks and fuel forecourt.',
    streetViewHeading: 0.4,
    ambientType: 'interchange',
  },
  {
    id: 'silver_lakes',
    name: 'Silver Lakes & Die Wilgers',
    district: 'Pretoria East',
    street: 'Silver Lakes Blvd & N4 Link',
    x: 200,
    z: 130,
    radius: 24,
    color: '#34D399',
    tag: 'East Suburbs',
    description: 'Leafy Pretoria East avenue with clean tarmac and affluent executive pickups.',
    streetViewHeading: -1.6,
    ambientType: 'boulevard',
  },
  {
    id: 'menlyn_park',
    name: 'Menlyn Park Boulevard',
    district: 'Pretoria East',
    street: 'Atterbury & Menlyn Blvd',
    x: -180,
    z: 230,
    radius: 30,
    color: '#A855F7',
    tag: 'Pretoria East Hub',
    description: 'Iconic glass precinct and nightlife boulevard with top-paying e-hailing fares.',
    streetViewHeading: 0.8,
    ambientType: 'mall',
  },
  {
    id: 'hazelwood',
    name: 'Hazelwood Old East Strip',
    district: 'Pretoria East',
    street: 'Atterbury & Solomon Mahlangu',
    x: 65,
    z: 230,
    radius: 24,
    color: '#C084FC',
    tag: 'Jacaranda Strip',
    description: 'Boutique cafes and Jacaranda-shaded night cruise strip in Pretoria East.',
    streetViewHeading: -0.5,
    ambientType: 'boulevard',
  },
];

export interface SpeedHumpZone {
  x: number;
  z: number;
  orientation: 'ns' | 'ew'; // road orientation
  label: string;
}

export const SPEED_HUMPS: SpeedHumpZone[] = [
  { x: -160, z: -160, orientation: 'ew', label: 'Denneboom School Zone Hump' },
  { x: -55, z: -160, orientation: 'ew', label: 'Mamelodi Crossing Speed Hump' },
  { x: 115, z: -160, orientation: 'ew', label: 'Tsamaya Market Hump' },
  { x: 0, z: -70, orientation: 'ns', label: 'Mahube Pedestrian Hump' },
  { x: -210, z: 120, orientation: 'ns', label: 'Wilgers Clinic Hump' },
  { x: -75, z: 230, orientation: 'ew', label: 'Menlyn Boulevard Table' },
];

export interface TrafficLightNode {
  id: string;
  x: number;
  z: number;
  phaseOffset: number;
  name: string;
}

export const TRAFFIC_LIGHTS: TrafficLightNode[] = [
  { id: 'tl_tsamaya_m10', x: 0, z: -160, phaseOffset: 0, name: 'Tsamaya & M10 Robot' },
  { id: 'tl_denneboom', x: -210, z: -160, phaseOffset: 4, name: 'Denneboom Robot' },
  { id: 'tl_n4_m10', x: 0, z: 40, phaseOffset: 8, name: 'N4 Gateway Robot' },
  { id: 'tl_menlyn_m10', x: 0, z: 230, phaseOffset: 2, name: 'Atterbury & M10 Robot' },
  { id: 'tl_menlyn_west', x: -210, z: 230, phaseOffset: 6, name: 'Menlyn West Robot' },
];

export interface TaxiRankSpec {
  landmarkId: string;
  name: string;
  routeText: string;
  x: number;
  z: number;
  heading: number;
  accentColor: string;
  parkedCount: number;
}

export const TAXI_RANKS: TaxiRankSpec[] = [
  {
    landmarkId: 'denneboom',
    name: 'Denneboom Station Taxi Rank',
    routeText: 'PTA CBD • MAMS • SILVERTON',
    x: -236,
    z: -176,
    heading: 0,
    accentColor: '#F59E0B',
    parkedCount: 3,
  },
  {
    landmarkId: 'mamelodi_crossing',
    name: 'Mamelodi Crossing Rank',
    routeText: 'TSAMAYA • DENNEBOOM • M10',
    x: -110,
    z: -176,
    heading: 0,
    accentColor: '#22D3EE',
    parkedCount: 2,
  },
  {
    landmarkId: 'mams_mall',
    name: 'Mams Mall Rank & Bays',
    routeText: 'MAHUBE • MENLYN • HATFIELD',
    x: 38,
    z: -176,
    heading: 0,
    accentColor: '#10B981',
    parkedCount: 3,
  },
  {
    landmarkId: 'tsamaya_shisanyama',
    name: 'Tsamaya East Lounge Rank',
    routeText: 'LUSAKA • MAMELODI EAST',
    x: 174,
    z: -176,
    heading: 0,
    accentColor: '#FB7185',
    parkedCount: 2,
  },
  {
    landmarkId: 'nellmapius_gate',
    name: 'N4 Gateway Interchange Rank',
    routeText: 'N4 EAST • NELLMAPIUS • M10',
    x: 24,
    z: 22,
    heading: Math.PI / 2,
    accentColor: '#FBBF24',
    parkedCount: 2,
  },
  {
    landmarkId: 'silver_lakes',
    name: 'Silver Lakes Shuttle Rank',
    routeText: 'WILGERS • SILVER LAKES • LYNNWOOD',
    x: 182,
    z: 130,
    heading: -Math.PI / 2,
    accentColor: '#34D399',
    parkedCount: 2,
  },
  {
    landmarkId: 'menlyn_park',
    name: 'Menlyn Park Boulevard Rank',
    routeText: 'MENLYN • ATTERBURY • BROOKLYN',
    x: -176,
    z: 248,
    heading: Math.PI,
    accentColor: '#A855F7',
    parkedCount: 3,
  },
  {
    landmarkId: 'hazelwood',
    name: 'Hazelwood Old East Rank',
    routeText: 'HAZELWOOD • MENLYN • M10',
    x: 65,
    z: 248,
    heading: Math.PI,
    accentColor: '#C084FC',
    parkedCount: 2,
  },
];

export interface VendorStallSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  rotY: number;
  canopyColor: string;
  stripeColor: string;
}

export const VENDOR_STALLS: VendorStallSpec[] = [
  { id: 'v_den_1', label: 'Airtime & Fruit', x: -222, z: -149, rotY: Math.PI, canopyColor: '#e11d48', stripeColor: '#facc15' },
  { id: 'v_den_2', label: 'Magwinya & Tea', x: -200, z: -149, rotY: Math.PI, canopyColor: '#f59e0b', stripeColor: '#f8fafc' },
  { id: 'v_cross_1', label: 'Fresh Oranges', x: -128, z: -149, rotY: Math.PI, canopyColor: '#10b981', stripeColor: '#fef08a' },
  { id: 'v_cross_2', label: 'Kasi Kota Stall', x: -94, z: -149, rotY: Math.PI, canopyColor: '#0284c7', stripeColor: '#f8fafc' },
  { id: 'v_mams_1', label: 'Shades & Caps', x: 18, z: -149, rotY: Math.PI, canopyColor: '#9333ea', stripeColor: '#f59e0b' },
  { id: 'v_mams_2', label: 'Cold Drinks & Ice', x: 56, z: -149, rotY: Math.PI, canopyColor: '#06b6d4', stripeColor: '#f8fafc' },
  { id: 'v_shisa_1', label: 'Braai Skewers', x: 214, z: -172, rotY: 0, canopyColor: '#dc2626', stripeColor: '#fbbf24' },
  { id: 'v_shisa_2', label: 'Achaar & Snacks', x: 188, z: -149, rotY: Math.PI, canopyColor: '#ea580c', stripeColor: '#f8fafc' },
  { id: 'v_m10_1', label: 'N4 Cold Water', x: -13, z: 24, rotY: Math.PI / 2, canopyColor: '#0284c7', stripeColor: '#facc15' },
  { id: 'v_m10_2', label: 'Car Scent Hawker', x: 13, z: 56, rotY: -Math.PI / 2, canopyColor: '#16a34a', stripeColor: '#f8fafc' },
  { id: 'v_menlyn_1', label: 'Flower Stall', x: -158, z: 218, rotY: 0, canopyColor: '#a855f7', stripeColor: '#f8fafc' },
  { id: 'v_hazel_1', label: 'Espresso Cart', x: 50, z: 218, rotY: 0, canopyColor: '#1e293b', stripeColor: '#f59e0b' },
];

export interface ZebraCrossingSpec {
  x: number;
  z: number;
  orientation: 'ns' | 'ew'; // road axis being crossed
  roadWidth: number;
}

export const ZEBRA_CROSSINGS: ZebraCrossingSpec[] = [
  { x: -222, z: -160, orientation: 'ew', roadWidth: 16 },
  { x: -110, z: -160, orientation: 'ew', roadWidth: 16 },
  { x: 36, z: -160, orientation: 'ew', roadWidth: 16 },
  { x: 0, z: -144, orientation: 'ns', roadWidth: 18 },
  { x: 0, z: 25, orientation: 'ns', roadWidth: 18 },
  { x: -178, z: 230, orientation: 'ew', roadWidth: 18 },
  { x: 65, z: 230, orientation: 'ew', roadWidth: 18 },
];

export const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  {
    label: string;
    subtitle: string;
    trafficCount: number;
    taxiAggression: number;
    timerScale: number;
    fareMultiplier: number;
    roadblockChance: number;
  }
> = {
  chill: {
    label: 'Chill Sunday Cruise',
    subtitle: 'Light scenic traffic, relaxed pickup timers, clean tarmac vibes.',
    trafficCount: 16,
    taxiAggression: 0.35,
    timerScale: 1.4,
    fareMultiplier: 1.0,
    roadblockChance: 0.15,
  },
  rush: {
    label: 'Kasi Rush Hour',
    subtitle: 'Active scenic cruisers, Quantum ranks, speed humps & metro checks.',
    trafficCount: 24,
    taxiAggression: 0.65,
    timerScale: 1.0,
    fareMultiplier: 1.45,
    roadblockChance: 0.45,
  },
  nightshift: {
    label: 'Night Shift Legend',
    subtitle: 'Busy Pretoria East runs, active roadblocks, 2x fare bonus.',
    trafficCount: 28,
    taxiAggression: 0.9,
    timerScale: 0.85,
    fareMultiplier: 2.0,
    roadblockChance: 0.7,
  },
};

export interface SeasonPack {
  id: SeasonId;
  name: string;
  badge: string;
  tagline: string;
  skyTint: string;
  jacarandaBloom: boolean;
  specialEvent: string;
  rewardLiveryColor: string;
  rewardName: string;
}

export const SEASON_PACKS: SeasonPack[] = [
  {
    id: 'highveld_summer',
    name: 'Season 1: Highveld Summer',
    badge: 'Live Drop',
    tagline: 'Golden afternoon storms, Tsamaya stance meets & sunset e-hailing rushes.',
    skyTint: '#fb923c',
    jacarandaBloom: false,
    specialEvent: 'Mams Mall Sunset Stance Run (+25% Tip Bonus)',
    rewardLiveryColor: '#F59E0B',
    rewardName: 'Highveld Amber Metallic',
  },
  {
    id: 'jacaranda_bloom',
    name: 'Season 2: Jacaranda Bloom',
    badge: 'Pretoria Special',
    tagline: 'Purple-blossomed Pretoria East boulevards from Silver Lakes to Menlyn.',
    skyTint: '#c084fc',
    jacarandaBloom: true,
    specialEvent: 'Atterbury Purple Canopy Sprint (+35% XP)',
    rewardLiveryColor: '#9333EA',
    rewardName: 'Jacaranda Pearl Coat',
  },
  {
    id: 'dezemba_stance',
    name: 'Season 3: Dezemba Stance Fest',
    badge: 'Festival Pack',
    tagline: 'Slammed suspension, neon underglow nights & heavy Amapiano log-drums.',
    skyTint: '#22d3ee',
    jacarandaBloom: false,
    specialEvent: 'Shisanyama Bass & Hydraulics Showdown (2x Leaderboard Pts)',
    rewardLiveryColor: '#06B6D4',
    rewardName: 'Dezemba Electric Cyan',
  },
];

export const DEFAULT_VEHICLES: VehicleBuild[] = VEHICLE_CATALOG.filter((item) =>
  STARTER_VEHICLE_IDS.includes(item.id),
).map(createBuildFromCatalog);

export const DEFAULT_KEY_BINDINGS: KeyBindingMap = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  handbrake: 'Space',
  sprint: 'ShiftLeft',
  enterExit: 'KeyF',
  hydraulics: 'KeyH',
  horn: 'KeyE',
  headlights: 'KeyL',
  camera: 'KeyC',
  radio: 'KeyR',
};

export const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed_1',
    driverName: 'Kabelo_MamsGTi',
    score: 18450,
    tripsCompleted: 14,
    bestRating: 4.95,
    vehicleLabel: 'Vv Golf 7 R',
    difficulty: 'nightshift',
    seasonId: 'dezemba_stance',
    updatedAt: '2026-12-01T18:20:00Z',
  },
  {
    id: 'seed_2',
    driverName: 'Thabo_Gusheshe325',
    score: 15200,
    tripsCompleted: 11,
    bestRating: 4.9,
    vehicleLabel: 'AMG 325i Gusheshe',
    difficulty: 'rush',
    seasonId: 'highveld_summer',
    updatedAt: '2026-12-01T15:10:00Z',
  },
  {
    id: 'seed_3',
    driverName: 'Lerato_MenlynRun',
    score: 12900,
    tripsCompleted: 10,
    bestRating: 4.88,
    vehicleLabel: 'BRABUS C200',
    difficulty: 'rush',
    seasonId: 'jacaranda_bloom',
    updatedAt: '2026-11-30T20:40:00Z',
  },
  {
    id: 'seed_4',
    driverName: 'Sbu_TsamayaKing',
    score: 9850,
    tripsCompleted: 8,
    bestRating: 4.75,
    vehicleLabel: 'MVECO Mini Bus D450',
    difficulty: 'chill',
    seasonId: 'highveld_summer',
    updatedAt: '2026-11-29T12:00:00Z',
  },
];

const INITIAL_CUSTOM_BUILDS: Record<string, VehicleBuild> = Object.fromEntries(
  DEFAULT_VEHICLES.map((v) => [v.id, v]),
);

export const DEFAULT_GAME_SAVE: GameSaveFile = {
  version: 2,
  playerName: 'Mzansi_Driver',
  rands: 2500,
  xp: 450,
  difficulty: 'rush',
  activeSeasonId: 'highveld_summer',
  activeVehicleId: DEFAULT_VEHICLES[0].id,
  ownedVehicleIds: [...STARTER_VEHICLE_IDS],
  customBuilds: INITIAL_CUSTOM_BUILDS,
  vehicles: DEFAULT_VEHICLES,
  keyBindings: DEFAULT_KEY_BINDINGS,
  gamepadRumble: true,
  audioSettings: {
    masterVolume: 0.75,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    muted: false,
    station: 'amapiano',
  },
  stats: {
    totalTrips: 0,
    totalDistanceKm: 0,
    totalEarnings: 0,
    bestRating: 5.0,
    highestScore: 0,
    streetSituationsCleared: 0,
  },
  unlockedSeasonalItems: ['Highveld Amber Metallic'],
  leaderboard: SEED_LEADERBOARD,
  lastSavedAt: new Date().toISOString(),
};

export const PASSENGER_NAMES = [
  'Nomsa K.',
  'Bongani M.',
  'Tshepo R.',
  'Zanele N.',
  'Katlego S.',
  'Mpho D.',
  'Sipho T.',
  'Ayanda P.',
];

export const ACTION_LABELS: Record<keyof KeyBindingMap, string> = {
  forward: 'Accelerate / Walk Forward',
  backward: 'Brake & Reverse / Walk Back',
  left: 'Steer Left / Strafe Left',
  right: 'Steer Right / Strafe Right',
  handbrake: 'Handbrake Drift / Jump',
  sprint: 'Sprint (On Foot)',
  enterExit: 'Enter / Exit Vehicle',
  hydraulics: 'Air-Ride Hydraulics Bounce',
  horn: 'Hooter / Greet Passenger',
  headlights: 'Toggle Headlights & Underglow',
  camera: 'Cycle Camera View',
  radio: 'Next Radio Station (Amapiano/Kwaito)',
};

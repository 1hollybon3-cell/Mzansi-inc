export type BrandId =
  | 'Vv'
  | 'AMG'
  | 'YOOTA'
  | 'BRABUS'
  | 'TEKA'
  | 'MVECO'
  | 'Mamuka'
  | 'Fosla';

export type VehicleChassis = 'golf' | 'sedan' | 'hatchback' | 'bus';
export type BusSize = 'micro' | 'mini' | 'full';
export type PaintFinish = 'gloss' | 'metallic' | 'matte';
export type RimStyle = 'bbs_gold' | 'deep_dish' | 'turbine_black' | 'classic_steel';
export type LiverySkinId =
  | 'factory_seams'
  | 'racing_stripes'
  | 'carbon_hood'
  | 'kasi_twotone'
  | 'pinstripe';
export type DifficultyLevel = 'chill' | 'rush' | 'nightshift';
export type SeasonId = 'highveld_summer' | 'jacaranda_bloom' | 'dezemba_stance';
export type RadioStationId = 'amapiano' | 'kwaito' | 'street';
export type CameraPreset = 'chase' | 'hood' | 'low_stance' | 'orbit' | 'street_view';
export type PlayerPosture = 'driving' | 'walking' | 'running';

export interface TouchInputState {
  steer: number; // -1 (right) to +1 (left)
  throttle: number; // 0..1
  brake: number; // 0..1
  handbrake: boolean;
  sprint: boolean;
}

export interface VehicleCatalogItem {
  id: string;
  brand: BrandId;
  modelName: string;
  chassis: VehicleChassis;
  busSize?: BusSize;
  priceRands: number;
  starterUnlocked?: boolean;
  topSpeedKmh: number;
  accelMultiplier: number;
  fareBonusMultiplier: number;
  defaultColor: string;
  defaultFinish: PaintFinish;
  defaultRimStyle: RimStyle;
  defaultRimColor: string;
  defaultPlate: string;
  defaultLivery?: LiverySkinId;
}

export interface VehicleBuild {
  id: string;
  brand: BrandId;
  chassis: VehicleChassis;
  busSize?: BusSize;
  name: string;
  paintColor: string;
  finish: PaintFinish;
  liverySkin?: LiverySkinId;
  rideHeight: number; // -0.14 (slammed) to 0.08 (stock)
  camber: number; // 0 to 14 degrees negative camber
  rimStyle: RimStyle;
  rimColor: string;
  tintOpacity: number; // 0.15 to 0.85
  underglowColor: string | null;
  spoiler: boolean;
  roofRack: boolean;
  bassLevel: number; // 1 to 5
  plateText: string;
}

export type ActionKey =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'handbrake'
  | 'sprint'
  | 'enterExit'
  | 'hydraulics'
  | 'horn'
  | 'headlights'
  | 'camera'
  | 'radio';

export type KeyBindingMap = Record<ActionKey, string>;

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  station: RadioStationId;
}

export interface LeaderboardEntry {
  id: string;
  driverName: string;
  score: number;
  tripsCompleted: number;
  bestRating: number;
  vehicleLabel: string;
  difficulty: DifficultyLevel;
  seasonId: SeasonId;
  updatedAt: string;
}

export interface PlayerStats {
  totalTrips: number;
  totalDistanceKm: number;
  totalEarnings: number;
  bestRating: number;
  highestScore: number;
  streetSituationsCleared: number;
}

export interface GameSaveFile {
  version: number;
  playerName: string;
  rands: number;
  xp: number;
  difficulty: DifficultyLevel;
  activeSeasonId: SeasonId;
  activeVehicleId: string;
  ownedVehicleIds: string[];
  customBuilds: Record<string, VehicleBuild>;
  vehicles: VehicleBuild[];
  keyBindings: KeyBindingMap;
  gamepadRumble: boolean;
  audioSettings: AudioSettings;
  stats: PlayerStats;
  unlockedSeasonalItems: string[];
  leaderboard: LeaderboardEntry[];
  lastSavedAt: string;
}

export interface LandmarkNode {
  id: string;
  name: string;
  district: 'Mamelodi West' | 'Mamelodi East' | 'Nellmapius Corridor' | 'Pretoria East';
  street: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  tag: string;
  description: string;
  streetViewHeading: number;
  ambientType: 'taxi_rank' | 'mall' | 'shisanyama' | 'boulevard' | 'interchange';
}

export interface EHailingTrip {
  id: string;
  passengerName: string;
  pickupId: string;
  dropoffId: string;
  pickupName: string;
  dropoffName: string;
  distanceMeters: number;
  baseFare: number;
  tipBonus: number;
  patienceMax: number;
  patienceRemaining: number;
  isOvertime?: boolean;
  rideComfort: number; // 0-100
  status: 'offered' | 'pickup' | 'enroute' | 'completed';
  situationHint: string;
}

export interface TrafficSituationAlert {
  id: string;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'alert';
}

export interface HudSnapshot {
  speedKmh: number;
  rpm: number;
  gear: string;
  posture: PlayerPosture;
  nearCar: boolean;
  nearInteractable: string | null;
  timeOfDayHours: number; // 0..24
  timeLabel: string;
  carHealth: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  currentStreet: string;
  currentLandmark: string;
  cameraPreset: CameraPreset;
  hydraulicsHeight: number;
  headlightsOn: boolean;
  gamepadConnected: boolean;
  activeTrip: EHailingTrip | null;
  offeredTrip: EHailingTrip | null;
  waypointTarget: { x: number; z: number; label: string } | null;
  trafficAlert: TrafficSituationAlert | null;
  trafficPositions: Array<{ x: number; z: number; type: 'taxi' | 'car' | 'bus' }>;
  activeRankName: string | null;
  pedestrianCount: number;
  trafficCount: number;
  activeScore: number;
  sessionDistanceKm: number;
}

export interface LocalIntelSource {
  title: string;
  uri: string;
}

export interface LocalIntelResponse {
  query: string;
  text: string;
  sources: LocalIntelSource[];
  groundedAt: string;
}

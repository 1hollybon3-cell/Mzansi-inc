import {
  BrandId,
  BusSize,
  PaintFinish,
  RimStyle,
  VehicleBuild,
  VehicleCatalogItem,
  VehicleChassis,
} from '../types/game';

export const BRAND_ORDER: BrandId[] = [
  'Vv',
  'AMG',
  'YOOTA',
  'BRABUS',
  'TEKA',
  'MVECO',
  'Mamuka',
  'Fosla',
];

export const BRAND_META: Record<
  BrandId,
  { tagline: string; badgeBg: string; badgeText: string }
> = {
  Vv: { tagline: 'Kasi Golf & Polo Heritage', badgeBg: '#1D4ED8', badgeText: '#DBEAFE' },
  AMG: { tagline: 'Gusheshe & M-Division Legends', badgeBg: '#DC2626', badgeText: '#FEE2E2' },
  YOOTA: { tagline: 'Corolla, Quantum & Township Workhorses', badgeBg: '#E11D48', badgeText: '#FFE4E6' },
  BRABUS: { tagline: 'Executive Stuttgart Cruisers', badgeBg: '#1E293B', badgeText: '#F8FAFC' },
  TEKA: { tagline: 'Rugged Daily Runners & Shuttles', badgeBg: '#0284C7', badgeText: '#E0F2FE' },
  MVECO: { tagline: 'Micro, Mini & Full Coach Fleet', badgeBg: '#D97706', badgeText: '#FEF3C7' },
  Mamuka: { tagline: 'Nimble Pocket Hatches & 4x4s', badgeBg: '#059669', badgeText: '#D1FAE5' },
  Fosla: { tagline: 'Silent Torque Electric Cruisers', badgeBg: '#7C3AED', badgeText: '#EDE9FE' },
};

interface RawModelSpec {
  model: string;
  chassis: VehicleChassis;
  busSize?: BusSize;
  price: number;
  starter?: boolean;
  topSpeed: number;
  accel: number;
  fareBonus: number;
  color: string;
  finish?: PaintFinish;
  rim?: RimStyle;
  rimColor?: string;
}

const BRAND_SPECS: Record<BrandId, RawModelSpec[]> = {
  Vv: [
    { model: 'Vv Golf Mk1 Citi 1.8i', chassis: 'golf', price: 0, starter: true, topSpeed: 146, accel: 1.05, fareBonus: 1.0, color: '#E11D48', finish: 'metallic', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'Vv Golf 2 GTi 16V', chassis: 'golf', price: 420, topSpeed: 158, accel: 1.12, fareBonus: 1.08, color: '#F8FAFC', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'Vv Golf 3 VR6', chassis: 'golf', price: 680, topSpeed: 168, accel: 1.18, fareBonus: 1.12, color: '#4C1D95', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Vv Golf 5 GTi', chassis: 'golf', price: 950, topSpeed: 176, accel: 1.24, fareBonus: 1.15, color: '#DC2626', finish: 'gloss', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'Vv Golf 7 R', chassis: 'golf', price: 1450, topSpeed: 192, accel: 1.35, fareBonus: 1.25, color: '#2563EB', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
    { model: 'Vv Golf 8 Clubsport', chassis: 'golf', price: 1850, topSpeed: 202, accel: 1.42, fareBonus: 1.32, color: '#F59E0B', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Vv Polo Vivo 1.4', chassis: 'hatchback', price: 320, topSpeed: 138, accel: 0.96, fareBonus: 1.04, color: '#CBD5E1', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'Vv Polo GTi 2.0', chassis: 'hatchback', price: 1100, topSpeed: 180, accel: 1.26, fareBonus: 1.18, color: '#EF4444', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
    { model: 'Vv Jetta 2 CLi', chassis: 'sedan', price: 520, topSpeed: 155, accel: 1.08, fareBonus: 1.1, color: '#0F172A', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'Vv Jetta 6 TSi', chassis: 'sedan', price: 890, topSpeed: 172, accel: 1.16, fareBonus: 1.18, color: '#475569', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Vv Scirocco R', chassis: 'hatchback', price: 1380, topSpeed: 188, accel: 1.3, fareBonus: 1.2, color: '#10B981', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'Vv Caddy Kasi Stance', chassis: 'hatchback', price: 610, topSpeed: 145, accel: 1.02, fareBonus: 1.22, color: '#0284C7', finish: 'matte', rim: 'classic_steel', rimColor: '#FBBF24' },
    { model: 'Vv Kombi T2 Heritage', chassis: 'bus', busSize: 'micro', price: 780, topSpeed: 124, accel: 0.88, fareBonus: 1.45, color: '#F97316', finish: 'gloss', rim: 'classic_steel', rimColor: '#F8FAFC' },
    { model: 'Vv Caravelle T6 VIP', chassis: 'bus', busSize: 'mini', price: 1650, topSpeed: 152, accel: 1.04, fareBonus: 1.7, color: '#1E293B', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Vv Tiguan R-Line', chassis: 'hatchback', price: 1520, topSpeed: 184, accel: 1.22, fareBonus: 1.35, color: '#334155', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
  ],
  AMG: [
    { model: 'AMG 325i Gusheshe', chassis: 'sedan', price: 0, starter: true, topSpeed: 166, accel: 1.18, fareBonus: 1.15, color: '#991B1B', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'AMG 325i Shadowline', chassis: 'sedan', price: 820, topSpeed: 174, accel: 1.24, fareBonus: 1.2, color: '#0F172A', finish: 'metallic', rim: 'bbs_gold', rimColor: '#E2E8F0' },
    { model: 'AMG M3 E30 Evo', chassis: 'sedan', price: 1320, topSpeed: 186, accel: 1.32, fareBonus: 1.28, color: '#DC2626', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'AMG M3 E46 CSL', chassis: 'sedan', price: 1750, topSpeed: 198, accel: 1.38, fareBonus: 1.35, color: '#64748B', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'AMG M3 Competition', chassis: 'sedan', price: 2400, topSpeed: 215, accel: 1.48, fareBonus: 1.48, color: '#16A34A', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'AMG M6 V10 Coupe', chassis: 'sedan', price: 2150, topSpeed: 210, accel: 1.44, fareBonus: 1.42, color: '#1E3A8A', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'AMG M6 Gran Coupe', chassis: 'sedan', price: 2550, topSpeed: 218, accel: 1.5, fareBonus: 1.52, color: '#312E81', finish: 'gloss', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'AMG X6 M', chassis: 'hatchback', price: 2250, topSpeed: 196, accel: 1.36, fareBonus: 1.55, color: '#0F172A', finish: 'matte', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'AMG X6 Stance Wide', chassis: 'hatchback', price: 2480, topSpeed: 202, accel: 1.4, fareBonus: 1.6, color: '#EA580C', finish: 'metallic', rim: 'deep_dish', rimColor: '#1E293B' },
    { model: 'AMG X7 M60i', chassis: 'hatchback', price: 2750, topSpeed: 194, accel: 1.34, fareBonus: 1.72, color: '#334155', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'AMG XM Label Red', chassis: 'hatchback', price: 3200, topSpeed: 212, accel: 1.52, fareBonus: 1.85, color: '#18181B', finish: 'matte', rim: 'turbine_black', rimColor: '#E11D48' },
    { model: 'AMG 330is Edition', chassis: 'sedan', price: 1180, topSpeed: 180, accel: 1.26, fareBonus: 1.24, color: '#E2E8F0', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'AMG M2 CS', chassis: 'sedan', price: 2050, topSpeed: 204, accel: 1.44, fareBonus: 1.36, color: '#2563EB', finish: 'metallic', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'AMG M5 CS Executive', chassis: 'sedan', price: 2950, topSpeed: 224, accel: 1.56, fareBonus: 1.65, color: '#065F46', finish: 'matte', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'AMG 1M Coupe', chassis: 'hatchback', price: 1680, topSpeed: 194, accel: 1.35, fareBonus: 1.28, color: '#F97316', finish: 'gloss', rim: 'deep_dish', rimColor: '#E2E8F0' },
  ],
  YOOTA: [
    { model: 'YOOTA Corolla Quest', chassis: 'sedan', price: 0, starter: true, topSpeed: 145, accel: 1.02, fareBonus: 1.12, color: '#F8FAFC', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'YOOTA Corolla Twincam 16V', chassis: 'sedan', price: 620, topSpeed: 162, accel: 1.14, fareBonus: 1.16, color: '#DC2626', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'YOOTA Corolla GR', chassis: 'hatchback', price: 1620, topSpeed: 195, accel: 1.38, fareBonus: 1.28, color: '#E11D48', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'YOOTA Yaris Zen', chassis: 'hatchback', price: 340, topSpeed: 138, accel: 0.98, fareBonus: 1.08, color: '#06B6D4', finish: 'gloss', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'YOOTA Yaris GR', chassis: 'hatchback', price: 1580, topSpeed: 194, accel: 1.4, fareBonus: 1.25, color: '#F8FAFC', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'YOOTA Avanza 1.5 SX', chassis: 'hatchback', price: 480, topSpeed: 136, accel: 0.96, fareBonus: 1.38, color: '#94A3B8', finish: 'metallic', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'YOOTA Avanza Low Stance', chassis: 'hatchback', price: 740, topSpeed: 146, accel: 1.05, fareBonus: 1.45, color: '#1E293B', finish: 'gloss', rim: 'deep_dish', rimColor: '#FBBF24' },
    { model: 'YOOTA Quantum Ses\'fikile', chassis: 'bus', busSize: 'mini', price: 0, starter: true, topSpeed: 138, accel: 0.96, fareBonus: 1.75, color: '#F8FAFC', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'YOOTA Quantum GL Executive', chassis: 'bus', busSize: 'mini', price: 1120, topSpeed: 146, accel: 1.04, fareBonus: 1.9, color: '#CBD5E1', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'YOOTA Tazz 130', chassis: 'hatchback', price: 250, topSpeed: 132, accel: 0.94, fareBonus: 1.02, color: '#10B981', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'YOOTA Conquest RSi', chassis: 'hatchback', price: 540, topSpeed: 154, accel: 1.1, fareBonus: 1.1, color: '#FACC15', finish: 'gloss', rim: 'bbs_gold', rimColor: '#E2E8F0' },
    { model: 'YOOTA Starlet 1.5 Xi', chassis: 'hatchback', price: 460, topSpeed: 144, accel: 1.02, fareBonus: 1.14, color: '#3B82F6', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'YOOTA Fortuner 2.8 GD-6', chassis: 'hatchback', price: 1480, topSpeed: 168, accel: 1.15, fareBonus: 1.55, color: '#1E293B', finish: 'metallic', rim: 'deep_dish', rimColor: '#CBD5E1' },
    { model: 'YOOTA Hilux Raider', chassis: 'sedan', price: 1350, topSpeed: 164, accel: 1.12, fareBonus: 1.48, color: '#475569', finish: 'matte', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'YOOTA Supra Mk5', chassis: 'sedan', price: 2450, topSpeed: 212, accel: 1.48, fareBonus: 1.45, color: '#F59E0B', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
  ],
  BRABUS: [
    { model: 'BRABUS C180 Classic', chassis: 'sedan', price: 0, starter: true, topSpeed: 156, accel: 1.06, fareBonus: 1.2, color: '#1E293B', finish: 'gloss', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'BRABUS C200 Avantgarde', chassis: 'sedan', price: 860, topSpeed: 168, accel: 1.15, fareBonus: 1.28, color: '#475569', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'BRABUS C200 Kompressor', chassis: 'sedan', price: 1080, topSpeed: 176, accel: 1.22, fareBonus: 1.32, color: '#0F172A', finish: 'gloss', rim: 'bbs_gold', rimColor: '#E2E8F0' },
    { model: 'BRABUS E350 V6', chassis: 'sedan', price: 1480, topSpeed: 188, accel: 1.3, fareBonus: 1.45, color: '#334155', finish: 'metallic', rim: 'deep_dish', rimColor: '#CBD5E1' },
    { model: 'BRABUS E350 Coupe', chassis: 'sedan', price: 1690, topSpeed: 194, accel: 1.34, fareBonus: 1.48, color: '#F8FAFC', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'BRABUS S500 Executive', chassis: 'sedan', price: 2350, topSpeed: 204, accel: 1.4, fareBonus: 1.75, color: '#0B1120', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'BRABUS S500 Maybach', chassis: 'sedan', price: 2880, topSpeed: 210, accel: 1.44, fareBonus: 1.9, color: '#1E1B4B', finish: 'metallic', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'BRABUS X300 4MATIC', chassis: 'hatchback', price: 1780, topSpeed: 184, accel: 1.26, fareBonus: 1.58, color: '#64748B', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'BRABUS X300 Night Edition', chassis: 'hatchback', price: 2040, topSpeed: 190, accel: 1.32, fareBonus: 1.65, color: '#111827', finish: 'matte', rim: 'turbine_black', rimColor: '#E11D48' },
    { model: 'BRABUS A45 S Rocket', chassis: 'hatchback', price: 1980, topSpeed: 205, accel: 1.46, fareBonus: 1.38, color: '#EAB308', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'BRABUS CLA45 Stance', chassis: 'sedan', price: 1860, topSpeed: 198, accel: 1.38, fareBonus: 1.42, color: '#DC2626', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'BRABUS G63 800 Widestar', chassis: 'hatchback', price: 3350, topSpeed: 202, accel: 1.45, fareBonus: 1.95, color: '#0F172A', finish: 'matte', rim: 'deep_dish', rimColor: '#FBBF24' },
    { model: 'BRABUS 190E Evo II', chassis: 'sedan', price: 1420, topSpeed: 182, accel: 1.28, fareBonus: 1.34, color: '#1E293B', finish: 'gloss', rim: 'bbs_gold', rimColor: '#E2E8F0' },
    { model: 'BRABUS Sprinter VIP', chassis: 'bus', busSize: 'mini', price: 2180, topSpeed: 154, accel: 1.08, fareBonus: 2.0, color: '#0F172A', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'BRABUS Vito Tourer', chassis: 'bus', busSize: 'micro', price: 1440, topSpeed: 158, accel: 1.12, fareBonus: 1.68, color: '#334155', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
  ],
  TEKA: [
    { model: 'TEKA Indica 1.4', chassis: 'hatchback', price: 0, starter: true, topSpeed: 128, accel: 0.92, fareBonus: 1.05, color: '#0284C7', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'TEKA Bolt Hatch', chassis: 'hatchback', price: 280, topSpeed: 136, accel: 0.96, fareBonus: 1.08, color: '#EA580C', finish: 'metallic', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'TEKA Tiago JTP', chassis: 'hatchback', price: 460, topSpeed: 148, accel: 1.06, fareBonus: 1.12, color: '#DC2626', finish: 'gloss', rim: 'turbine_black', rimColor: '#E2E8F0' },
    { model: 'TEKA Altroz Racer', chassis: 'hatchback', price: 640, topSpeed: 156, accel: 1.12, fareBonus: 1.16, color: '#F59E0B', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'TEKA Indigo Sedan', chassis: 'sedan', price: 320, topSpeed: 135, accel: 0.95, fareBonus: 1.14, color: '#E2E8F0', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'TEKA Zest Turbo', chassis: 'sedan', price: 420, topSpeed: 144, accel: 1.02, fareBonus: 1.18, color: '#2563EB', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'TEKA Tigor EV', chassis: 'sedan', price: 590, topSpeed: 148, accel: 1.1, fareBonus: 1.24, color: '#06B6D4', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'TEKA Manza Club', chassis: 'sedan', price: 510, topSpeed: 145, accel: 1.02, fareBonus: 1.22, color: '#7F1D1D', finish: 'gloss', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'TEKA Nexon Dark', chassis: 'hatchback', price: 780, topSpeed: 158, accel: 1.12, fareBonus: 1.3, color: '#1E293B', finish: 'matte', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'TEKA Harrier Kaziranga', chassis: 'hatchback', price: 1120, topSpeed: 168, accel: 1.18, fareBonus: 1.44, color: '#57534E', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'TEKA Safari 7-Seater', chassis: 'hatchback', price: 1280, topSpeed: 166, accel: 1.16, fareBonus: 1.56, color: '#0F172A', finish: 'metallic', rim: 'deep_dish', rimColor: '#FBBF24' },
    { model: 'TEKA Xenon XT', chassis: 'sedan', price: 840, topSpeed: 150, accel: 1.04, fareBonus: 1.32, color: '#475569', finish: 'matte', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'TEKA Ace Mini Runner', chassis: 'bus', busSize: 'micro', price: 490, topSpeed: 118, accel: 0.88, fareBonus: 1.48, color: '#F8FAFC', finish: 'gloss', rim: 'classic_steel', rimColor: '#94A3B8' },
    { model: 'TEKA Super Ace Shuttle', chassis: 'bus', busSize: 'mini', price: 690, topSpeed: 124, accel: 0.92, fareBonus: 1.62, color: '#FACC15', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'TEKA Prima Coach', chassis: 'bus', busSize: 'full', price: 1420, topSpeed: 128, accel: 0.9, fareBonus: 2.05, color: '#0369A1', finish: 'metallic', rim: 'classic_steel', rimColor: '#E2E8F0' },
  ],
  MVECO: [
    { model: 'MVECO Mini Bus D450', chassis: 'bus', busSize: 'mini', price: 650, topSpeed: 136, accel: 0.95, fareBonus: 1.85, color: '#F8FAFC', finish: 'gloss', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'MVECO Mini Bus D450 Executive', chassis: 'bus', busSize: 'mini', price: 1150, topSpeed: 144, accel: 1.02, fareBonus: 2.0, color: '#1E293B', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'MVECO Mini Bus D450 Kasi', chassis: 'bus', busSize: 'mini', price: 920, topSpeed: 142, accel: 1.04, fareBonus: 1.92, color: '#F59E0B', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'MVECO Micro e150', chassis: 'bus', busSize: 'micro', price: 0, starter: true, topSpeed: 132, accel: 0.98, fareBonus: 1.6, color: '#E2E8F0', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'MVECO Micro e150 Express', chassis: 'bus', busSize: 'micro', price: 540, topSpeed: 142, accel: 1.06, fareBonus: 1.72, color: '#0284C7', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'MVECO Micro e150 City', chassis: 'bus', busSize: 'micro', price: 680, topSpeed: 145, accel: 1.08, fareBonus: 1.78, color: '#10B981', finish: 'gloss', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'MVECO Full IVECO 700d', chassis: 'bus', busSize: 'full', price: 1580, topSpeed: 132, accel: 0.92, fareBonus: 2.35, color: '#DC2626', finish: 'gloss', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'MVECO Full IVECO 700d Liner', chassis: 'bus', busSize: 'full', price: 2100, topSpeed: 138, accel: 0.98, fareBonus: 2.5, color: '#1E3A8A', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'MVECO Full IVECO 700d Stance', chassis: 'bus', busSize: 'full', price: 2450, topSpeed: 144, accel: 1.05, fareBonus: 2.65, color: '#0F172A', finish: 'matte', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'MVECO Daily 35S Commuter', chassis: 'bus', busSize: 'micro', price: 790, topSpeed: 140, accel: 1.02, fareBonus: 1.75, color: '#CBD5E1', finish: 'gloss', rim: 'classic_steel', rimColor: '#94A3B8' },
    { model: 'MVECO Daily Tourys VIP', chassis: 'bus', busSize: 'mini', price: 1340, topSpeed: 148, accel: 1.05, fareBonus: 2.05, color: '#334155', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'MVECO Urbanway 12M', chassis: 'bus', busSize: 'full', price: 1890, topSpeed: 130, accel: 0.9, fareBonus: 2.4, color: '#16A34A', finish: 'gloss', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'MVECO Crossway LE', chassis: 'bus', busSize: 'full', price: 1980, topSpeed: 135, accel: 0.94, fareBonus: 2.45, color: '#EA580C', finish: 'metallic', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'MVECO Magelys Pro Coach', chassis: 'bus', busSize: 'full', price: 2680, topSpeed: 142, accel: 1.0, fareBonus: 2.75, color: '#4C1D95', finish: 'metallic', rim: 'deep_dish', rimColor: '#FBBF24' },
    { model: 'MVECO Evadys Shuttle', chassis: 'bus', busSize: 'mini', price: 1490, topSpeed: 146, accel: 1.04, fareBonus: 2.15, color: '#D97706', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
  ],
  Mamuka: [
    { model: 'Mamuka Swift 1.2 GL', chassis: 'hatchback', price: 0, starter: true, topSpeed: 142, accel: 1.04, fareBonus: 1.06, color: '#10B981', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'Mamuka Swift Sport', chassis: 'hatchback', price: 780, topSpeed: 172, accel: 1.24, fareBonus: 1.18, color: '#FACC15', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Mamuka S-Presso Kasi', chassis: 'hatchback', price: 290, topSpeed: 132, accel: 0.96, fareBonus: 1.05, color: '#F97316', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'Mamuka Baleno GLX', chassis: 'hatchback', price: 540, topSpeed: 152, accel: 1.08, fareBonus: 1.14, color: '#2563EB', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Mamuka Ignis Stance', chassis: 'hatchback', price: 480, topSpeed: 146, accel: 1.06, fareBonus: 1.12, color: '#E11D48', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'Mamuka Celerio City', chassis: 'hatchback', price: 260, topSpeed: 134, accel: 0.96, fareBonus: 1.06, color: '#06B6D4', finish: 'gloss', rim: 'classic_steel', rimColor: '#CBD5E1' },
    { model: 'Mamuka Dzire Sedan', chassis: 'sedan', price: 440, topSpeed: 144, accel: 1.02, fareBonus: 1.18, color: '#CBD5E1', finish: 'metallic', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'Mamuka Ciaz Executive', chassis: 'sedan', price: 690, topSpeed: 156, accel: 1.08, fareBonus: 1.26, color: '#334155', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Mamuka Fronx Turbo', chassis: 'hatchback', price: 880, topSpeed: 164, accel: 1.16, fareBonus: 1.28, color: '#991B1B', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'Mamuka Ertiga 7-Seater', chassis: 'bus', busSize: 'micro', price: 760, topSpeed: 142, accel: 1.0, fareBonus: 1.58, color: '#475569', finish: 'metallic', rim: 'classic_steel', rimColor: '#E2E8F0' },
    { model: 'Mamuka Jimny 3-Door', chassis: 'golf', price: 960, topSpeed: 144, accel: 1.05, fareBonus: 1.32, color: '#65A30D', finish: 'matte', rim: 'classic_steel', rimColor: '#1E293B' },
    { model: 'Mamuka Jimny 5-Door', chassis: 'golf', price: 1180, topSpeed: 146, accel: 1.06, fareBonus: 1.44, color: '#D97706', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Mamuka Vitara Brezza', chassis: 'hatchback', price: 720, topSpeed: 154, accel: 1.1, fareBonus: 1.28, color: '#0284C7', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Mamuka Grand Vitara', chassis: 'hatchback', price: 1090, topSpeed: 166, accel: 1.16, fareBonus: 1.4, color: '#1E293B', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
    { model: 'Mamuka Super Carry Van', chassis: 'bus', busSize: 'micro', price: 420, topSpeed: 122, accel: 0.92, fareBonus: 1.46, color: '#F8FAFC', finish: 'gloss', rim: 'classic_steel', rimColor: '#94A3B8' },
  ],
  Fosla: [
    { model: 'Fosla Model 3 Standard', chassis: 'sedan', price: 0, starter: true, topSpeed: 178, accel: 1.34, fareBonus: 1.25, color: '#F8FAFC', finish: 'gloss', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Model 3 Performance', chassis: 'sedan', price: 1650, topSpeed: 214, accel: 1.56, fareBonus: 1.42, color: '#DC2626', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Model 3 Slammed', chassis: 'sedan', price: 1920, topSpeed: 218, accel: 1.58, fareBonus: 1.48, color: '#06B6D4', finish: 'matte', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Fosla Model S Long Range', chassis: 'sedan', price: 2100, topSpeed: 212, accel: 1.5, fareBonus: 1.58, color: '#1E293B', finish: 'metallic', rim: 'turbine_black', rimColor: '#CBD5E1' },
    { model: 'Fosla Model S Plaid', chassis: 'sedan', price: 3400, topSpeed: 245, accel: 1.75, fareBonus: 1.85, color: '#312E81', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Model X Falcon', chassis: 'hatchback', price: 2280, topSpeed: 204, accel: 1.48, fareBonus: 1.72, color: '#475569', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Fosla Model X Plaid', chassis: 'hatchback', price: 3150, topSpeed: 228, accel: 1.66, fareBonus: 1.9, color: '#0F172A', finish: 'matte', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Model Y Performance', chassis: 'hatchback', price: 1760, topSpeed: 198, accel: 1.44, fareBonus: 1.48, color: '#2563EB', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Model Y Juniper', chassis: 'hatchback', price: 1950, topSpeed: 202, accel: 1.46, fareBonus: 1.52, color: '#94A3B8', finish: 'metallic', rim: 'deep_dish', rimColor: '#E2E8F0' },
    { model: 'Fosla Cybertruck Tri', chassis: 'hatchback', price: 2650, topSpeed: 194, accel: 1.45, fareBonus: 1.76, color: '#CBD5E1', finish: 'matte', rim: 'turbine_black', rimColor: '#1E293B' },
    { model: 'Fosla Cyberbeast', chassis: 'hatchback', price: 3250, topSpeed: 212, accel: 1.62, fareBonus: 1.88, color: '#334155', finish: 'matte', rim: 'turbine_black', rimColor: '#E11D48' },
    { model: 'Fosla Roadster Gen1', chassis: 'golf', price: 1580, topSpeed: 196, accel: 1.44, fareBonus: 1.35, color: '#E11D48', finish: 'gloss', rim: 'bbs_gold', rimColor: '#FBBF24' },
    { model: 'Fosla Roadster 2.0', chassis: 'sedan', price: 3600, topSpeed: 255, accel: 1.82, fareBonus: 1.92, color: '#DC2626', finish: 'metallic', rim: 'turbine_black', rimColor: '#E2E8F0' },
    { model: 'Fosla Semi E-Shuttle', chassis: 'bus', busSize: 'full', price: 2800, topSpeed: 162, accel: 1.24, fareBonus: 2.7, color: '#0F172A', finish: 'metallic', rim: 'turbine_black', rimColor: '#22D3EE' },
    { model: 'Fosla Cybercab Pod', chassis: 'bus', busSize: 'micro', price: 1480, topSpeed: 168, accel: 1.32, fareBonus: 1.82, color: '#FACC15', finish: 'metallic', rim: 'turbine_black', rimColor: '#1E293B' },
  ],
};

function slugifyId(brand: BrandId, model: string, index: number): string {
  const clean = model
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return `${brand.toLowerCase()}_${index + 1}_${clean}`;
}

export const VEHICLE_CATALOG: VehicleCatalogItem[] = BRAND_ORDER.flatMap((brand) =>
  BRAND_SPECS[brand].map((spec, idx) => ({
    id: slugifyId(brand, spec.model, idx),
    brand,
    modelName: spec.model,
    chassis: spec.chassis,
    busSize: spec.busSize,
    priceRands: spec.price,
    starterUnlocked: Boolean(spec.starter),
    topSpeedKmh: spec.topSpeed,
    accelMultiplier: spec.accel,
    fareBonusMultiplier: spec.fareBonus,
    defaultColor: spec.color,
    defaultFinish: spec.finish || 'metallic',
    defaultRimStyle: spec.rim || 'deep_dish',
    defaultRimColor: spec.rimColor || '#E2E8F0',
    defaultPlate: `${brand.slice(0, 3).toUpperCase()} ${String(idx + 1).padStart(2, '0')} GP`,
  })),
);

export const STARTER_VEHICLE_IDS: string[] = VEHICLE_CATALOG.filter(
  (item) => item.starterUnlocked,
).map((item) => item.id);

export function getCatalogItemById(id: string): VehicleCatalogItem {
  return VEHICLE_CATALOG.find((v) => v.id === id) || VEHICLE_CATALOG[0];
}

export function createBuildFromCatalog(item: VehicleCatalogItem): VehicleBuild {
  const defaultLivery =
    item.defaultLivery ||
    (item.chassis === 'bus'
      ? 'pinstripe'
      : item.brand === 'AMG' || item.brand === 'BRABUS'
        ? 'carbon_hood'
        : item.brand === 'Vv' && item.chassis === 'golf'
          ? 'kasi_twotone'
          : 'factory_seams');

  return {
    id: item.id,
    brand: item.brand,
    chassis: item.chassis,
    busSize: item.busSize,
    name: item.modelName,
    paintColor: item.defaultColor,
    finish: item.defaultFinish,
    liverySkin: defaultLivery,
    rideHeight: item.chassis === 'bus' ? -0.02 : -0.08,
    camber: item.chassis === 'bus' ? 1 : 5,
    rimStyle: item.defaultRimStyle,
    rimColor: item.defaultRimColor,
    tintOpacity: 0.3,
    underglowColor: item.starterUnlocked ? '#F59E0B' : '#22D3EE',
    spoiler: item.chassis !== 'bus',
    roofRack: item.chassis === 'golf',
    bassLevel: item.chassis === 'bus' ? 5 : 4,
    plateText: item.defaultPlate,
  };
}

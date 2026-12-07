import React, { useEffect } from 'react';
import { Play, Car, ShieldAlert, Sparkles } from 'lucide-react';
import { DIFFICULTY_CONFIG, SEASON_PACKS } from '../data/mamelodiWorld';
import { DifficultyLevel, SeasonId, VehicleBuild } from '../types/game';

interface TitleScreenProps {
  difficulty: DifficultyLevel;
  seasonId: SeasonId;
  vehicles: VehicleBuild[];
  activeVehicleId: string;
  onSelectDifficulty: (d: DifficultyLevel) => void;
  onSelectVehicle: (id: string) => void;
  onStartGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  seasonId,
  vehicles,
  activeVehicleId,
  onSelectDifficulty,
  onSelectVehicle,
  onStartGame,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartGame]);

  const activeSeason = SEASON_PACKS.find((s) => s.id === seasonId) || SEASON_PACKS[0];

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Top Row: Bespoke SVG Title Lockup on Left, Active Season Badge on Right */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-xl bg-[#0d1017]/88 border border-amber-500/30 rounded-2xl p-6 shadow-2xl">
          <svg
            viewBox="0 0 460 96"
            className="w-full max-w-[420px] h-auto mb-3"
            role="img"
            aria-label="Mzansi Low Ride 3D"
          >
            <defs>
              <linearGradient id="mzansiGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="55%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#22D3EE" />
              </linearGradient>
            </defs>
            <rect x="2" y="10" width="8" height="72" rx="4" fill="#10B981" />
            <rect x="14" y="10" width="8" height="72" rx="4" fill="#F59E0B" />
            <text
              x="34"
              y="48"
              fill="url(#mzansiGrad)"
              fontSize="38"
              fontWeight="900"
              letterSpacing="1.5"
              fontFamily="system-ui, sans-serif"
            >
              MZANSI LOW RIDE
            </text>
            <text
              x="36"
              y="76"
              fill="#E2E8F0"
              fontSize="15"
              fontWeight="700"
              letterSpacing="4"
              fontFamily="system-ui, sans-serif"
            >
              MAMELODI • PRETORIA EAST 3D
            </text>
          </svg>
          <p className="text-sm text-slate-300 leading-relaxed">
            Cruise Tsamaya Avenue and Solomon Mahlangu Drive, slam your suspension, run e-hailing
            fares through real-life traffic, and explore the kasi on foot.
          </p>
        </div>

        <div className="pointer-events-auto bg-[#0d1017]/88 border border-cyan-500/30 rounded-xl px-4 py-3 text-right max-w-xs">
          <div className="flex items-center justify-end gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
            <Sparkles className="w-3.5 h-3.5" />
            {activeSeason.badge}
          </div>
          <div className="text-sm font-semibold text-white mt-0.5">{activeSeason.name}</div>
          <div className="text-xs text-slate-400 mt-1">{activeSeason.specialEvent}</div>
        </div>
      </div>

      {/* Bottom Row: Vehicle Picker + Difficulty + Primary Start CTA */}
      <div className="flex flex-col gap-3 max-w-4xl w-full mx-auto">
        <div className="pointer-events-auto bg-[#0d1017]/92 border border-white/15 rounded-2xl p-4 md:p-5 shadow-2xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Vehicle Quick Select */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-amber-400" /> Starting Ride ({vehicles.length}/120 Owned)
              </span>
            </div>
            <select
              value={activeVehicleId}
              onChange={(e) => onSelectVehicle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-amber-500/40 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-amber-400"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.chassis.toUpperCase()})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1.5 truncate">
              Earn Rands in e-hailing to unlock all 120 rides across 8 brands.
            </p>
          </div>

          {/* Difficulty Selector */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" /> Traffic Difficulty
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DIFFICULTY_CONFIG) as DifficultyLevel[]).map((d) => {
                const selected = d === difficulty;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSelectDifficulty(d)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                      selected
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-800/90 text-slate-200 border-white/10 hover:border-emerald-400/50'
                    }`}
                  >
                    {DIFFICULTY_CONFIG[d].label.split(' ')[0]}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 truncate">
              {DIFFICULTY_CONFIG[difficulty].subtitle}
            </p>
          </div>

          {/* Primary Start CTA */}
          <div className="flex md:justify-end">
            <button
              type="button"
              onClick={onStartGame}
              className="w-full md:w-auto px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Hit the Road
            </button>
          </div>
        </div>

        {/* Single flat control-hint line */}
        <div className="text-center text-xs font-medium text-slate-300 bg-[#0d1017]/80 border border-white/10 rounded-full py-1.5 px-4 mx-auto">
          WASD Drive / Walk · Shift Sprint · Space Handbrake · F Exit / Enter Car · H Hydraulics · Esc Pause
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Compass,
  Footprints,
  Gamepad2,
  Map as MapIcon,
  Navigation,
  Pause,
  Radio,
  Search,
  Smartphone,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { LANDMARKS, ROAD_NETWORK, TAXI_RANKS, WORLD_HALF_SIZE } from '../data/mamelodiWorld';
import {
  AudioSettings,
  CameraPreset,
  HudSnapshot,
  KeyBindingMap,
  RadioStationId,
} from '../types/game';
import { formatKeyCode } from '../lib/saveManager';

export type ActiveDrawer =
  | null
  | 'garage'
  | 'map'
  | 'controls'
  | 'leaderboard'
  | 'intel'
  | 'reel';

interface GameHudProps {
  hud: HudSnapshot;
  rands: number;
  audioSettings: AudioSettings;
  keyBindings: KeyBindingMap;
  activeDrawer: ActiveDrawer;
  onOpenDrawer: (d: ActiveDrawer) => void;
  onToggleMute: () => void;
  onCycleRadio: () => void;
  onAcceptTrip: () => void;
  onDeclineTrip: () => void;
  onCancelTrip: () => void;
  onRepairVehicle: () => void;
  onCycleCamera: () => void;
  onTriggerHydraulics: () => void;
  onPause: () => void;
  onTimeShift: (hrs: number) => void;
  phoneControlsEnabled: boolean;
  onTogglePhoneControls: () => void;
}

const STATION_LABELS: Record<RadioStationId, string> = {
  amapiano: 'Mams FM • Amapiano',
  kwaito: 'Kasi 99 • Kwaito',
  street: '3D Street Ambience',
};

const CAMERA_LABELS: Record<CameraPreset, string> = {
  chase: 'Chase',
  low_stance: 'Low Stance',
  hood: 'Hood',
  orbit: 'Orbit',
  street_view: 'Street View',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  rands,
  audioSettings,
  keyBindings,
  activeDrawer,
  onOpenDrawer,
  onToggleMute,
  onCycleRadio,
  onAcceptTrip,
  onDeclineTrip,
  onCancelTrip,
  onRepairVehicle,
  onCycleCamera,
  onTriggerHydraulics,
  onPause,
  onTimeShift,
  phoneControlsEnabled,
  onTogglePhoneControls,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() => phoneControlsEnabled);

  useEffect(() => {
    if (phoneControlsEnabled) {
      setDockCollapsed(true);
    }
  }, [phoneControlsEnabled]);

  const toRadar = (wx: number, wz: number) => {
    const scale = 128 / (WORLD_HALF_SIZE * 2);
    return {
      x: 64 + wx * scale,
      y: 64 + wz * scale,
    };
  };

  const pPos = toRadar(hud.playerX, hud.playerZ);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Street Location + Active E-Hailing Trip Card */}
        <div className="flex flex-col gap-2 max-w-xs w-full">
          <div className="pointer-events-auto bg-[#0d1017]/90 border border-white/12 rounded-xl px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 truncate">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{hud.currentStreet}</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                {hud.timeLabel}
              </span>
            </div>
            <div className="text-xs text-slate-300 mt-0.5 truncate">{hud.currentLandmark}</div>
            {hud.nearInteractable && (
              <div className="mt-1.5 text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 rounded px-2 py-0.5">
                {hud.nearInteractable}
              </div>
            )}
          </div>

          {/* Incoming E-Hailing Offer */}
          {hud.offeredTrip && !hud.activeTrip && (
            <div className="pointer-events-auto bg-[#0d1017]/95 border border-amber-500/50 rounded-xl p-3 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                  E-Hailing Request
                </span>
                <span className="text-xs font-bold text-emerald-400 tabular-nums">
                  R{hud.offeredTrip.baseFare} + R{hud.offeredTrip.tipBonus} tip
                </span>
              </div>
              <div className="text-xs font-semibold text-white mt-1">
                {hud.offeredTrip.passengerName} • {(hud.offeredTrip.distanceMeters / 1000).toFixed(1)} km
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {hud.offeredTrip.pickupName} → {hud.offeredTrip.dropoffName}
              </div>
              <div className="flex gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={onAcceptTrip}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Accept Ride
                </button>
                <button
                  type="button"
                  onClick={onDeclineTrip}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Skip
                </button>
              </div>
            </div>
          )}

          {/* Active E-Hailing Trip */}
          {hud.activeTrip && (
            <div
              className={`pointer-events-auto bg-[#0d1017]/95 rounded-xl p-3 shadow-xl border ${
                hud.activeTrip.isOvertime ? 'border-rose-500/60' : 'border-emerald-500/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wider ${
                    hud.activeTrip.isOvertime ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {hud.activeTrip.status === 'pickup' ? 'Pick Up Passenger' : 'En Route Drop-off'}
                </span>
                {hud.activeTrip.isOvertime ? (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-[10px] font-black text-rose-300 uppercase">
                    Overtime
                  </span>
                ) : (
                  <span className="text-xs font-bold text-amber-300 tabular-nums">
                    {Math.ceil(hud.activeTrip.patienceRemaining)}s
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-white mt-1">
                {hud.activeTrip.status === 'pickup'
                  ? `Drive to ${hud.activeTrip.pickupName}`
                  : `Drop ${hud.activeTrip.passengerName} at ${hud.activeTrip.dropoffName}`}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
                <span>Comfort: {Math.round(hud.activeTrip.rideComfort)}%</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {hud.activeTrip.isOvertime
                    ? `Late Fare R${Math.round(hud.activeTrip.baseFare * 0.85)}`
                    : `Fare R${hud.activeTrip.baseFare}`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    hud.activeTrip.isOvertime ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(5, hud.activeTrip.rideComfort)}%` }}
                />
              </div>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onCancelTrip}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-[11px] font-bold border border-white/10 cursor-pointer transition-colors"
                >
                  Cancel Ride
                </button>
              </div>
            </div>
          )}

          {/* Traffic Situation Alert */}
          {hud.trafficAlert && (
            <div
              className={`rounded-xl px-3 py-2 border text-xs shadow-lg ${
                hud.trafficAlert.severity === 'alert'
                  ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
                  : hud.trafficAlert.severity === 'warning'
                    ? 'bg-amber-950/95 border-amber-500/60 text-amber-100'
                    : 'bg-slate-900/95 border-cyan-500/50 text-cyan-100'
              }`}
            >
              <div className="font-bold">{hud.trafficAlert.title}</div>
              <div className="text-[11px] opacity-90">{hud.trafficAlert.detail}</div>
            </div>
          )}
        </div>

        {/* Top-Right: Tactical Mini-Radar + Time Shift + Pause */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 bg-[#0d1017]/90 border border-white/12 rounded-xl px-2.5 py-1.5 shadow-lg">
            <button
              type="button"
              onClick={onTogglePhoneControls}
              title="Toggle On-Screen Steering Wheel & Pedals"
              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border ${
                phoneControlsEnabled
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-transparent'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Wheel</span>
            </button>
            <button
              type="button"
              onClick={() => onTimeShift(hud.timeOfDayHours + 4)}
              title="Advance time of day (+4h)"
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-amber-300 cursor-pointer tabular-nums"
            >
              {hud.timeLabel} +4h
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title="Mute / Unmute Audio"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              {audioSettings.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Title / Pause Menu (Esc)"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimap Radar */}
          <button
            type="button"
            onClick={() => onOpenDrawer('map')}
            title="Click to open Interactive Map & Urban Street View"
            className="pointer-events-auto relative w-32 h-32 rounded-xl bg-[#0d1017]/92 border border-white/15 overflow-hidden shadow-xl cursor-pointer group"
          >
            <svg viewBox="0 0 128 128" className="w-full h-full">
              {ROAD_NETWORK.map((seg) => {
                const a =
                  seg.orientation === 'ns'
                    ? toRadar(seg.coord, seg.start)
                    : toRadar(seg.start, seg.coord);
                const b =
                  seg.orientation === 'ns'
                    ? toRadar(seg.coord, seg.end)
                    : toRadar(seg.end, seg.coord);
                return (
                  <line
                    key={seg.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#334155"
                    strokeWidth="3"
                  />
                );
              })}
              {TAXI_RANKS.map((r) => {
                const rp = toRadar(r.x, r.z);
                return (
                  <rect
                    key={r.landmarkId}
                    x={rp.x - 1.8}
                    y={rp.y - 1.8}
                    width="3.6"
                    height="3.6"
                    fill="#facc15"
                    fillOpacity="0.85"
                    rx="0.6"
                  />
                );
              })}
              {LANDMARKS.map((lm) => {
                const p = toRadar(lm.x, lm.z);
                return <circle key={lm.id} cx={p.x} cy={p.y} r="2.3" fill={lm.color} />;
              })}
              {hud.trafficPositions.map((t, idx) => {
                const tp = toRadar(t.x, t.z);
                return (
                  <circle
                    key={idx}
                    cx={tp.x}
                    cy={tp.y}
                    r={t.type === 'bus' ? '1.8' : '1.4'}
                    fill={t.type === 'taxi' ? '#facc15' : t.type === 'bus' ? '#22d3ee' : '#94a3b8'}
                  />
                );
              })}
              {hud.waypointTarget && (
                <circle
                  cx={toRadar(hud.waypointTarget.x, hud.waypointTarget.z).x}
                  cy={toRadar(hud.waypointTarget.x, hud.waypointTarget.z).y}
                  r="4"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.6"
                />
              )}
              <circle cx={pPos.x} cy={pPos.y} r="3.4" fill="#f59e0b" stroke="#fff" strokeWidth="1" />
            </svg>
            <span className="absolute bottom-1 left-1.5 right-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-300 bg-black/70 rounded px-1 py-0.5 text-center group-hover:text-amber-300">
              Map & Street View
            </span>
          </button>

          {/* Compact Top-Right Speedometer when Phone Controls occupy bottom corners */}
          {phoneControlsEnabled && (
            <div className="pointer-events-auto bg-[#0d1017]/92 border border-white/15 rounded-xl px-3 py-2 shadow-xl w-32 text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="text-xl font-black text-white tabular-nums leading-none">
                  {hud.posture === 'driving' ? hud.speedKmh : hud.posture === 'running' ? 'RUN' : 'WALK'}
                </span>
                <span className="text-[10px] font-bold text-amber-400">
                  {hud.posture === 'driving' ? `km/h · ${hud.gear}` : 'FOOT'}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-end gap-2 text-[10px] font-semibold tabular-nums">
                <span className="text-emerald-400">R{rands.toLocaleString()}</span>
                <span className={hud.carHealth <= 35 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                  {hud.carHealth}%
                </span>
              </div>
              {hud.carHealth <= 35 && (
                <button
                  type="button"
                  onClick={onRepairVehicle}
                  className="mt-1.5 w-full py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-extrabold cursor-pointer"
                >
                  {rands >= 75 ? 'Fix (R75)' : 'Free Tow'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Collapsible Control Dock (Center) + Speedo/Wallet (Right when phone controls off) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left compact Radio & Posture pill */}
        {!phoneControlsEnabled && (
          <div className="hidden lg:flex flex-col gap-1.5 bg-[#0d1017]/90 border border-white/12 rounded-xl px-3 py-2 pointer-events-auto">
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <Radio className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold">{STATION_LABELS[audioSettings.station]}</span>
              <button
                type="button"
                onClick={onCycleRadio}
                className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
              >
                {formatKeyCode(keyBindings.radio)}
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              {hud.posture === 'driving' ? (
                <span>Press {formatKeyCode(keyBindings.enterExit)} to Walk Outside</span>
              ) : (
                <span className="text-cyan-300 font-semibold flex items-center gap-1">
                  <Footprints className="w-3 h-3" />
                  {hud.posture === 'running' ? 'Sprinting' : 'Walking'} • {hud.nearCar ? `Press ${formatKeyCode(keyBindings.enterExit)} to Enter Car` : 'Walk back to car'}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Bottom-Center Collapsible Dock */}
        <div
          className={`pointer-events-auto mx-auto flex flex-col items-center ${
            phoneControlsEnabled && !dockCollapsed ? 'mb-40 md:mb-0' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1 px-3 py-1 rounded-t-lg bg-[#0d1017]/92 border border-b-0 border-white/15 text-[11px] font-semibold text-slate-300 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {dockCollapsed ? 'Menu' : 'Hide Menu'}
          </button>

          {!dockCollapsed && (
            <div
              className={`bg-[#0d1017]/94 border border-white/15 rounded-2xl px-2.5 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 ${
                phoneControlsEnabled ? 'max-w-[92vw] md:max-w-[calc(100vw-430px)]' : 'max-w-[94vw]'
              }`}
            >
              <DockButton
                icon={<Wrench className="w-3.5 h-3.5" />}
                label="Garage"
                active={activeDrawer === 'garage'}
                onClick={() => onOpenDrawer(activeDrawer === 'garage' ? null : 'garage')}
              />
              <DockButton
                icon={<MapIcon className="w-3.5 h-3.5" />}
                label="Map"
                active={activeDrawer === 'map'}
                onClick={() => onOpenDrawer(activeDrawer === 'map' ? null : 'map')}
              />
              <DockButton
                icon={<Search className="w-3.5 h-3.5" />}
                label="Street Intel"
                active={activeDrawer === 'intel'}
                onClick={() => onOpenDrawer(activeDrawer === 'intel' ? null : 'intel')}
              />
              <DockButton
                icon={<Clapperboard className="w-3.5 h-3.5" />}
                label="Reel Studio"
                accent="cyan"
                active={activeDrawer === 'reel'}
                onClick={() => onOpenDrawer(activeDrawer === 'reel' ? null : 'reel')}
              />
              <DockButton
                icon={<Trophy className="w-3.5 h-3.5" />}
                label="Ranks & Seasons"
                active={activeDrawer === 'leaderboard'}
                onClick={() => onOpenDrawer(activeDrawer === 'leaderboard' ? null : 'leaderboard')}
              />
              <DockButton
                icon={<Gamepad2 className="w-3.5 h-3.5" />}
                label="Controls & Save"
                active={activeDrawer === 'controls'}
                onClick={() => onOpenDrawer(activeDrawer === 'controls' ? null : 'controls')}
              />
              <div className="w-px h-6 bg-white/10 mx-0.5 hidden sm:block" />
              <DockButton
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="Bounce"
                onClick={onTriggerHydraulics}
              />
              <DockButton
                icon={<Camera className="w-3.5 h-3.5" />}
                label={CAMERA_LABELS[hud.cameraPreset]}
                onClick={onCycleCamera}
              />
            </div>
          )}
        </div>

        {/* Bottom-Right: Speedometer, Wallet & Car Integrity (hidden when Phone Pedals occupy bottom-right) */}
        {!phoneControlsEnabled && (
          <div className="pointer-events-auto bg-[#0d1017]/92 border border-white/15 rounded-2xl px-4 py-2.5 shadow-xl min-w-[162px] text-right">
            <div className="flex items-baseline justify-end gap-2">
              <span className="text-3xl font-black text-white tabular-nums leading-none">
                {hud.posture === 'driving' ? hud.speedKmh : hud.posture === 'running' ? 'RUN' : 'WALK'}
              </span>
              <span className="text-xs font-bold text-amber-400">
                {hud.posture === 'driving' ? `km/h · ${hud.gear}` : 'ON FOOT'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-3 text-xs font-semibold tabular-nums">
              <span className="text-emerald-400">R{rands.toLocaleString()}</span>
              <span className={hud.carHealth <= 35 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                Body {hud.carHealth}%
              </span>
            </div>
            {hud.carHealth <= 35 && (
              <button
                type="button"
                onClick={onRepairVehicle}
                className="mt-1.5 w-full py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold cursor-pointer"
              >
                {rands >= 75 ? 'Roadside Fix (R75)' : 'Emergency Tow (Free)'}
              </button>
            )}
            {hud.waypointTarget && (
              <div className="mt-1 text-[10px] text-cyan-300 flex items-center justify-end gap-1 truncate max-w-[180px]">
                <Navigation className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{hud.waypointTarget.label}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface DockButtonProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  accent?: 'amber' | 'cyan';
  onClick: () => void;
}

const DockButton: React.FC<DockButtonProps> = ({
  icon,
  label,
  active,
  accent = 'amber',
  onClick,
}) => {
  const activeStyle =
    accent === 'cyan'
      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
      : 'bg-amber-500 text-slate-950 border-amber-400';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
        active
          ? activeStyle
          : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-white/10'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};

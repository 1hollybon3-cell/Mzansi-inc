import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Car, Footprints, Lightbulb, Megaphone, Sparkles } from 'lucide-react';
import { PlayerPosture, TouchInputState } from '../types/game';

interface PhoneTouchControlsProps {
  posture: PlayerPosture;
  nearCar: boolean;
  headlightsOn: boolean;
  onTouchInput: (next: Partial<TouchInputState>) => void;
  onTriggerAction: (action: 'enterExit' | 'horn' | 'hydraulics' | 'headlights') => void;
}

const MAX_WHEEL_DEG = 135;

export const PhoneTouchControls: React.FC<PhoneTouchControlsProps> = ({
  posture,
  nearCar,
  headlightsOn,
  onTouchInput,
  onTriggerAction,
}) => {
  const wheelZoneRef = useRef<HTMLDivElement>(null);
  const wheelSvgRef = useRef<SVGSVGElement>(null);

  const dragStateRef = useRef<{
    pointerId: number | null;
    cx: number;
    cy: number;
    lastAngle: number;
    lastX: number;
    angleDeg: number;
    springRaf: number;
  }>({
    pointerId: null,
    cx: 0,
    cy: 0,
    lastAngle: 0,
    lastX: 0,
    angleDeg: 0,
    springRaf: 0,
  });

  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [auxPressed, setAuxPressed] = useState(false);
  const [wheelActive, setWheelActive] = useState(false);

  const gasPointerRef = useRef<number | null>(null);
  const brakePointerRef = useRef<number | null>(null);
  const auxPointerRef = useRef<number | null>(null);

  const applyWheelVisual = useCallback(
    (deg: number) => {
      const clamped = Math.max(-MAX_WHEEL_DEG, Math.min(MAX_WHEEL_DEG, deg));
      dragStateRef.current.angleDeg = clamped;
      if (wheelSvgRef.current) {
        wheelSvgRef.current.style.transform = `rotate(${clamped.toFixed(1)}deg)`;
      }
      // Counter-clockwise (-deg) steers LEFT (+steer), clockwise (+deg) steers RIGHT (-steer)
      onTouchInput({ steer: -clamped / MAX_WHEEL_DEG });
    },
    [onTouchInput],
  );

  const startSpringReturn = useCallback(() => {
    const st = dragStateRef.current;
    cancelAnimationFrame(st.springRaf);
    const step = () => {
      if (st.pointerId !== null) return;
      if (Math.abs(st.angleDeg) < 0.8) {
        applyWheelVisual(0);
        return;
      }
      applyWheelVisual(st.angleDeg * 0.76);
      st.springRaf = requestAnimationFrame(step);
    };
    st.springRaf = requestAnimationFrame(step);
  }, [applyWheelVisual]);

  const resetAllControls = useCallback(() => {
    const st = dragStateRef.current;
    cancelAnimationFrame(st.springRaf);
    st.pointerId = null;
    gasPointerRef.current = null;
    brakePointerRef.current = null;
    auxPointerRef.current = null;
    setWheelActive(false);
    setGasPressed(false);
    setBrakePressed(false);
    setAuxPressed(false);
    applyWheelVisual(0);
    onTouchInput({ steer: 0, throttle: 0, brake: 0, handbrake: false, sprint: false });
  }, [applyWheelVisual, onTouchInput]);

  useEffect(() => {
    window.addEventListener('blur', resetAllControls);
    return () => {
      window.removeEventListener('blur', resetAllControls);
      resetAllControls();
    };
  }, [resetAllControls]);

  useEffect(() => {
    auxPointerRef.current = null;
    setAuxPressed(false);
    onTouchInput({ handbrake: false, sprint: false });
  }, [posture, onTouchInput]);

  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const el = wheelZoneRef.current;
    if (!el || dragStateRef.current.pointerId !== null) return;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const st = dragStateRef.current;
    cancelAnimationFrame(st.springRaf);
    st.pointerId = e.pointerId;
    st.cx = cx;
    st.cy = cy;
    st.lastX = e.clientX;
    st.lastAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    setWheelActive(true);
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;

    const dx = e.clientX - st.cx;
    const dy = e.clientY - st.cy;
    const dist = Math.hypot(dx, dy);
    const curAngle = Math.atan2(dy, dx);

    if (dist > 16) {
      let deltaRad = curAngle - st.lastAngle;
      while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
      while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
      applyWheelVisual(st.angleDeg + (deltaRad * 180) / Math.PI);
    } else {
      const deltaX = e.clientX - st.lastX;
      applyWheelVisual(st.angleDeg + deltaX * 1.45);
    }
    st.lastAngle = curAngle;
    st.lastX = e.clientX;
  };

  const handleWheelUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    st.pointerId = null;
    setWheelActive(false);
    startSpringReturn();
  };

  const handleGasDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (gasPointerRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gasPointerRef.current = e.pointerId;
    setGasPressed(true);
    onTouchInput({ throttle: 1 });
  };

  const handleGasUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (gasPointerRef.current !== e.pointerId) return;
    gasPointerRef.current = null;
    setGasPressed(false);
    onTouchInput({ throttle: 0 });
  };

  const handleBrakeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (brakePointerRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    brakePointerRef.current = e.pointerId;
    setBrakePressed(true);
    onTouchInput({ brake: 1 });
  };

  const handleBrakeUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (brakePointerRef.current !== e.pointerId) return;
    brakePointerRef.current = null;
    setBrakePressed(false);
    onTouchInput({ brake: 0 });
  };

  const handleAuxDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (auxPointerRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    auxPointerRef.current = e.pointerId;
    setAuxPressed(true);
    onTouchInput(posture === 'driving' ? { handbrake: true } : { sprint: true });
  };

  const handleAuxUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (auxPointerRef.current !== e.pointerId) return;
    auxPointerRef.current = null;
    setAuxPressed(false);
    onTouchInput(posture === 'driving' ? { handbrake: false } : { sprint: false });
  };

  const isDriving = posture === 'driving';

  return (
    <>
      {/* Bottom-Left Virtual Steering Wheel */}
      <div
        ref={wheelZoneRef}
        onPointerDown={handleWheelDown}
        onPointerMove={handleWheelMove}
        onPointerUp={handleWheelUp}
        onPointerCancel={handleWheelUp}
        aria-label="Virtual Steering Wheel"
        className={`fixed bottom-3 left-3 z-30 pointer-events-auto touch-none select-none w-32 h-32 sm:w-44 sm:h-44 rounded-full flex items-center justify-center bg-[#0d1017]/88 border shadow-2xl transition-colors ${
          wheelActive ? 'border-amber-400' : 'border-white/15'
        }`}
      >
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-widest text-slate-400 pointer-events-none">
          {isDriving ? 'Steer' : 'Turn'}
        </div>
        <svg
          ref={wheelSvgRef}
          viewBox="0 0 160 160"
          className="w-[86%] h-[86%] pointer-events-none will-change-transform"
        >
          {/* Outer rubberized wheel rim */}
          <circle
            cx="80"
            cy="80"
            r="64"
            fill="none"
            stroke="#0f172a"
            strokeWidth="16"
          />
          <circle
            cx="80"
            cy="80"
            r="64"
            fill="none"
            stroke="#334155"
            strokeWidth="12"
          />
          {/* 12-o'clock amber motorsport top marker */}
          <path
            d="M 73 10 L 87 10 L 86 22 L 74 22 Z"
            fill="#F59E0B"
          />
          {/* 9 & 3 o'clock thumb grip notches */}
          <rect x="10" y="72" width="12" height="16" rx="3" fill="#475569" />
          <rect x="138" y="72" width="12" height="16" rx="3" fill="#475569" />

          {/* Brushed alloy 3-spoke core */}
          <path
            d="M 22 76 L 62 76 L 62 84 L 22 84 Z M 98 76 L 138 76 L 138 84 L 98 84 Z M 74 96 L 86 96 L 86 138 L 74 138 Z"
            fill="#cbd5e1"
          />
          {/* Center horn pad */}
          <circle cx="80" cy="80" r="21" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" />
          <text
            x="80"
            y="84"
            textAnchor="middle"
            fill="#f59e0b"
            fontSize="11"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            MZ
          </text>
        </svg>
      </div>

      {/* Bottom-Right Quick Actions + Brake & Gas Pedals */}
      <div className="fixed bottom-3 right-3 z-30 pointer-events-auto touch-none select-none flex flex-col items-end gap-2">
        {/* Quick Thumb Action Bar (all >= 44px targets) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTriggerAction('horn');
            }}
            title="Hoot / Greet Rank"
            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#0d1017]/92 active:bg-amber-500 active:text-slate-950 border border-white/15 text-amber-400 flex items-center justify-center shadow-lg cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTriggerAction('hydraulics');
            }}
            title="Hydraulics Hop"
            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#0d1017]/92 active:bg-amber-500 active:text-slate-950 border border-white/15 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTriggerAction('headlights');
            }}
            title="Toggle Lights"
            className={`min-w-[44px] min-h-[44px] px-2.5 rounded-xl border flex items-center justify-center shadow-lg cursor-pointer ${
              headlightsOn
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-[#0d1017]/92 border-white/15 text-slate-400'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTriggerAction('enterExit');
            }}
            title={isDriving ? 'Step Out on Foot' : 'Enter Vehicle'}
            className={`min-w-[44px] min-h-[44px] px-3 rounded-xl border font-extrabold text-[11px] flex items-center gap-1 shadow-lg cursor-pointer ${
              !isDriving && nearCar
                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                : 'bg-[#0d1017]/92 border-white/15 text-cyan-300'
            }`}
          >
            {isDriving ? <Footprints className="w-4 h-4" /> : <Car className="w-4 h-4" />}
            <span>{isDriving ? 'Walk' : 'Drive'}</span>
          </button>
        </div>

        {/* Tactile Pedals Row */}
        <div className="flex items-end gap-2">
          {/* Handbrake / Sprint Aux Pad */}
          <button
            type="button"
            onPointerDown={handleAuxDown}
            onPointerUp={handleAuxUp}
            onPointerCancel={handleAuxUp}
            className={`w-11 h-[72px] sm:w-14 sm:h-[82px] rounded-xl border-2 flex flex-col items-center justify-end pb-2.5 font-black text-[10px] tracking-wider shadow-xl transition-transform cursor-pointer ${
              auxPressed
                ? 'bg-amber-500 border-amber-300 text-slate-950 scale-95'
                : 'bg-[#0d1017]/92 border-white/20 text-amber-300'
            }`}
          >
            <span>{isDriving ? 'DRIFT' : 'RUN'}</span>
          </button>

          {/* Brake / Reverse Pedal */}
          <button
            type="button"
            onPointerDown={handleBrakeDown}
            onPointerUp={handleBrakeUp}
            onPointerCancel={handleBrakeUp}
            aria-label="Brake and Reverse Pedal"
            className={`w-14 h-[86px] sm:w-[70px] sm:h-[98px] rounded-2xl border-2 flex flex-col items-center justify-between py-2.5 shadow-2xl transition-transform cursor-pointer ${
              brakePressed
                ? 'bg-rose-600 border-rose-300 text-white scale-95'
                : 'bg-[#121620]/95 border-rose-500/45 text-rose-300'
            }`}
          >
            <div className="w-8 sm:w-10 space-y-1.5 opacity-60 pointer-events-none">
              <div className="h-1.5 rounded bg-current" />
              <div className="h-1.5 rounded bg-current" />
              <div className="h-1.5 rounded bg-current" />
            </div>
            <span className="text-[11px] font-black tracking-wider">
              {isDriving ? 'BRAKE' : 'BACK'}
            </span>
          </button>

          {/* Gas / Accelerate Pedal */}
          <button
            type="button"
            onPointerDown={handleGasDown}
            onPointerUp={handleGasUp}
            onPointerCancel={handleGasUp}
            aria-label="Gas Pedal"
            className={`w-16 h-[104px] sm:w-[78px] sm:h-[120px] rounded-2xl border-2 flex flex-col items-center justify-between py-3 shadow-2xl transition-transform cursor-pointer ${
              gasPressed
                ? 'bg-emerald-500 border-emerald-200 text-slate-950 scale-95'
                : 'bg-[#121620]/95 border-emerald-500/50 text-emerald-300'
            }`}
          >
            <div className="w-8 sm:w-9 space-y-1.5 opacity-60 pointer-events-none">
              <div className="h-1.5 rounded bg-current" />
              <div className="h-1.5 rounded bg-current" />
              <div className="h-1.5 rounded bg-current" />
              <div className="h-1.5 rounded bg-current" />
            </div>
            <span className="text-xs font-black tracking-wider">
              {isDriving ? 'GAS' : 'WALK'}
            </span>
          </button>
        </div>
      </div>
    </>
  );
};

import React, { useState } from 'react';
import { Car, Eye, MapPin, Navigation, X } from 'lucide-react';
import { LANDMARKS, ROAD_NETWORK, TAXI_RANKS, WORLD_HALF_SIZE } from '../data/mamelodiWorld';
import { LandmarkNode } from '../types/game';

interface InteractiveMapModalProps {
  playerX: number;
  playerZ: number;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onEnterStreetView: (landmark: LandmarkNode) => void;
  onExitStreetView: () => void;
  onDispatchTrip: (pickupId: string, dropoffId: string) => void;
  onClose: () => void;
}

export const InteractiveMapModal: React.FC<InteractiveMapModalProps> = ({
  playerX,
  playerZ,
  onSetWaypoint,
  onEnterStreetView,
  onExitStreetView,
  onDispatchTrip,
  onClose,
}) => {
  const [selected, setSelected] = useState<LandmarkNode>(LANDMARKS[2]); // Mams Mall default
  const [pickupId, setPickupId] = useState<string>('denneboom');
  const [dropoffId, setDropoffId] = useState<string>('menlyn_park');
  const [streetViewActive, setStreetViewActive] = useState(false);

  const mapPt = (x: number, z: number) => {
    const scale = 520 / (WORLD_HALF_SIZE * 2);
    return {
      x: 260 + x * scale,
      y: 260 + z * scale,
    };
  };

  const pDot = mapPt(playerX, playerZ);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl bg-[#0d1017] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Mamelodi & Pretoria East Spatial Map & Urban Street View
            </h2>
            <p className="text-[11px] text-slate-400">
              Click any landmark pin to inspect 360° street view, set GPS route, or dispatch an e-hailing trip.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (streetViewActive) onExitStreetView();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-y-auto">
          {/* Interactive Spatial Map Canvas */}
          <div className="md:col-span-7 p-4 flex items-center justify-center bg-[#090b10]">
            <svg
              viewBox="0 0 520 520"
              className="w-full max-w-[460px] rounded-xl border border-white/10 bg-[#121620]"
            >
              {/* District Shaded Zones */}
              <rect x="20" y="20" width="480" height="225" rx="14" fill="#f59e0b" fillOpacity="0.06" />
              <text x="34" y="42" fill="#f59e0b" fontSize="11" fontWeight="700" opacity="0.75">
                MAMELODI WEST & EAST
              </text>

              <rect x="20" y="255" width="480" height="245" rx="14" fill="#a855f7" fillOpacity="0.06" />
              <text x="34" y="486" fill="#c084fc" fontSize="11" fontWeight="700" opacity="0.75">
                PRETORIA EAST BOULEVARD CORRIDOR
              </text>

              {/* Road Network */}
              {ROAD_NETWORK.map((seg) => {
                const a =
                  seg.orientation === 'ns'
                    ? mapPt(seg.coord, seg.start)
                    : mapPt(seg.start, seg.coord);
                const b =
                  seg.orientation === 'ns'
                    ? mapPt(seg.coord, seg.end)
                    : mapPt(seg.end, seg.coord);
                return (
                  <g key={seg.id}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#334155"
                      strokeWidth={seg.lanes === 4 ? 10 : 7}
                      strokeLinecap="round"
                    />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#64748b"
                      strokeWidth="1"
                      strokeDasharray="6 6"
                    />
                  </g>
                );
              })}

              {/* Road Name Labels */}
              <text x="266" y="195" fill="#94a3b8" fontSize="9" fontWeight="700">
                Solomon Mahlangu Dr (M10)
              </text>
              <text x="150" y="128" fill="#fbbf24" fontSize="9" fontWeight="700">
                Tsamaya Avenue
              </text>
              <text x="145" y="280" fill="#94a3b8" fontSize="9" fontWeight="700">
                N4 Gateway Link
              </text>
              <text x="145" y="425" fill="#c084fc" fontSize="9" fontWeight="700">
                Atterbury & Menlyn Blvd
              </text>

              {/* Taxi Rank Bays */}
              {TAXI_RANKS.map((rank) => {
                const rt = mapPt(rank.x, rank.z);
                return (
                  <rect
                    key={rank.landmarkId}
                    x={rt.x - 4}
                    y={rt.y - 4}
                    width="8"
                    height="8"
                    rx="1.5"
                    fill="#facc15"
                    fillOpacity="0.85"
                    stroke="#0f172a"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Landmark Pins */}
              {LANDMARKS.map((lm) => {
                const pt = mapPt(lm.x, lm.z);
                const isSel = lm.id === selected.id;
                return (
                  <g
                    key={lm.id}
                    onClick={() => setSelected(lm)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSel ? 12 : 8}
                      fill={lm.color}
                      fillOpacity={isSel ? 0.3 : 0.18}
                      stroke={lm.color}
                      strokeWidth={isSel ? 2.5 : 1.5}
                    />
                    <circle cx={pt.x} cy={pt.y} r="4" fill={lm.color} />
                    <text
                      x={pt.x}
                      y={pt.y - 13}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {lm.name.split(' ')[0]} {lm.name.split(' ')[1] || ''}
                    </text>
                  </g>
                );
              })}

              {/* Player Marker */}
              <circle cx={pDot.x} cy={pDot.y} r="6.5" fill="#f59e0b" stroke="#fff" strokeWidth="2" />
            </svg>
          </div>

          {/* Right Panel: Landmark Details, Street View & Custom Dispatch */}
          <div className="md:col-span-5 p-5 space-y-5 border-t md:border-t-0 md:border-l border-white/10">
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded"
                  style={{ backgroundColor: `${selected.color}25`, color: selected.color }}
                >
                  {selected.district} · {selected.tag}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-white mt-2">{selected.name}</h3>
              <p className="text-xs text-amber-300 font-semibold">{selected.street}</p>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">{selected.description}</p>
              {(() => {
                const rank = TAXI_RANKS.find((r) => r.landmarkId === selected.id);
                if (!rank) return null;
                return (
                  <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-amber-500/12 border border-amber-400/30 text-[11px] text-amber-200">
                    <span className="font-bold text-amber-400">Taxi Rank:</span> {rank.name} ({rank.routeText})
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    onSetWaypoint(selected.x, selected.z, selected.name);
                    if (streetViewActive) onExitStreetView();
                    onClose();
                  }}
                  className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Set GPS Route
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (streetViewActive) {
                      setStreetViewActive(false);
                      onExitStreetView();
                    } else {
                      setStreetViewActive(true);
                      onEnterStreetView(selected);
                    }
                  }}
                  className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer border ${
                    streetViewActive
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/40'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {streetViewActive ? 'Exit Street View' : '360° Street View'}
                </button>
              </div>
              {streetViewActive && (
                <p className="text-[11px] text-cyan-300 mt-2">
                  Urban Street View active behind this window — click Close or Exit Street View to return to your car.
                </p>
              )}
            </div>

            {/* Custom E-Hailing Trip Dispatcher */}
            <div className="bg-slate-900/90 border border-emerald-500/25 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                <Car className="w-4 h-4" /> Dispatch Custom E-Hailing Run
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Pickup Landmark</label>
                  <select
                    value={pickupId}
                    onChange={(e) => setPickupId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-white"
                  >
                    {LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.id}>
                        {lm.name} ({lm.district})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Drop-off Landmark</label>
                  <select
                    value={dropoffId}
                    onChange={(e) => setDropoffId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-white"
                  >
                    {LANDMARKS.map((lm) => (
                      <option key={lm.id} value={lm.id}>
                        {lm.name} ({lm.district})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={pickupId === dropoffId}
                  onClick={() => {
                    onDispatchTrip(pickupId, dropoffId);
                    onExitStreetView();
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Start E-Hailing Trip Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

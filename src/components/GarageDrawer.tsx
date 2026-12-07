import React, { useMemo, useState } from 'react';
import {
  Car,
  Check,
  Lock,
  Search,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import {
  BRAND_META,
  BRAND_ORDER,
  getCatalogItemById,
  VEHICLE_CATALOG,
} from '../data/vehicleCatalog';
import {
  BrandId,
  LiverySkinId,
  PaintFinish,
  RimStyle,
  VehicleBuild,
  VehicleCatalogItem,
} from '../types/game';

interface GarageDrawerProps {
  rands: number;
  ownedVehicleIds: string[];
  vehicles: VehicleBuild[];
  activeVehicleId: string;
  onSelectVehicle: (id: string) => void;
  onBuyVehicle: (item: VehicleCatalogItem) => void;
  onUpdateVehicle: (updated: VehicleBuild) => void;
  onClose: () => void;
}

const PAINT_SWATCHES = [
  '#E11D48',
  '#F59E0B',
  '#10B981',
  '#2563EB',
  '#9333EA',
  '#1E293B',
  '#F8FAFC',
  '#06B6D4',
];

const UNDERGLOW_OPTIONS: Array<{ label: string; value: string | null }> = [
  { label: 'Off', value: null },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Cyan', value: '#22D3EE' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Purple', value: '#A855F7' },
  { label: 'Crimson', value: '#F43F5E' },
];

const LIVERY_SKINS: Array<{ id: LiverySkinId; label: string; subtitle: string }> = [
  { id: 'factory_seams', label: 'Factory Seams', subtitle: 'Clean OEM body lines' },
  { id: 'racing_stripes', label: 'Racing Stripes', subtitle: 'Twin motorsport bands' },
  { id: 'carbon_hood', label: 'Carbon Bonnet', subtitle: 'Woven carbon hood & roof' },
  { id: 'kasi_twotone', label: 'Kasi Two-Tone', subtitle: 'Township split & amber pin' },
  { id: 'pinstripe', label: 'Coach Pinstripe', subtitle: 'Side belt & taxi trim' },
];

export const GarageDrawer: React.FC<GarageDrawerProps> = ({
  rands,
  ownedVehicleIds,
  vehicles,
  activeVehicleId,
  onSelectVehicle,
  onBuyVehicle,
  onUpdateVehicle,
  onClose,
}) => {
  const [tab, setTab] = useState<'dealership' | 'customize'>('dealership');
  const [brandFilter, setBrandFilter] = useState<'ALL' | BrandId>('ALL');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const current = vehicles.find((v) => v.id === activeVehicleId) || vehicles[0];
  const currentSpec = getCatalogItemById(current.id);

  const patch = (partial: Partial<VehicleBuild>) => {
    onUpdateVehicle({ ...current, ...partial });
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VEHICLE_CATALOG.filter((item) => {
      if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;
      const isOwned = ownedVehicleIds.includes(item.id);
      if (ownershipFilter === 'owned' && !isOwned) return false;
      if (ownershipFilter === 'locked' && isOwned) return false;
      if (q) {
        const hay = `${item.brand} ${item.modelName} ${item.chassis} ${item.busSize || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [brandFilter, ownershipFilter, ownedVehicleIds, searchQuery]);

  const formatSilhouette = (item: VehicleCatalogItem) => {
    if (item.chassis === 'bus') {
      return `${(item.busSize || 'mini').toUpperCase()} BUS`;
    }
    return item.chassis.toUpperCase();
  };

  return (
    <div className="fixed inset-y-4 right-4 z-40 w-[min(480px,94vw)] bg-[#0d1017]/97 border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Car className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Mzansi Dealership & Stance Garage
            </h2>
            <p className="text-[11px] text-slate-400">
              {ownedVehicleIds.length}/{VEHICLE_CATALOG.length} Unlocked · Balance:{' '}
              <span className="text-emerald-400 font-bold tabular-nums">
                R{rands.toLocaleString()}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Mode Tabs */}
      <div className="px-4 pt-3 pb-2 border-b border-white/10 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('dealership')}
          className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border cursor-pointer ${
            tab === 'dealership'
              ? 'bg-amber-500 text-slate-950 border-amber-400'
              : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Dealership (120 Cars)
        </button>
        <button
          type="button"
          onClick={() => setTab('customize')}
          className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border cursor-pointer ${
            tab === 'customize'
              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
              : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Customize Active Ride
        </button>
      </div>

      {tab === 'dealership' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search & Ownership Filter */}
          <div className="px-4 pt-3 pb-2 space-y-2.5 border-b border-white/10">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 120 rides (Golf, 325i, Quantum, D450, 700d...)"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <select
                value={ownershipFilter}
                onChange={(e) => setOwnershipFilter(e.target.value as 'all' | 'owned' | 'locked')}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-slate-200"
              >
                <option value="all">All (120)</option>
                <option value="owned">Owned ({ownedVehicleIds.length})</option>
                <option value="locked">For Sale</option>
              </select>
            </div>

            {/* Brand Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setBrandFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  brandFilter === 'ALL'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                All (120)
              </button>
              {BRAND_ORDER.map((b) => {
                const active = brandFilter === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBrandFilter(b)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
            {brandFilter !== 'ALL' && (
              <div className="text-[11px] text-slate-400">
                <span className="font-bold text-amber-300">{brandFilter}</span> —{' '}
                {BRAND_META[brandFilter].tagline}
              </div>
            )}
          </div>

          {/* 120-Car Scrollable Catalog List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {filteredCatalog.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/60 rounded-xl border border-white/10">
                No vehicles match your search or filter.
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const isOwned = ownedVehicleIds.includes(item.id);
                const isActive = item.id === current.id;
                const canAfford = rands >= item.priceRands;
                const meta = BRAND_META[item.brand];

                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-slate-900/80 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                        >
                          {item.brand}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {formatSilhouette(item)}
                        </span>
                        <span className="text-[10px] font-semibold text-cyan-300 tabular-nums">
                          {item.topSpeedKmh} km/h
                        </span>
                        {item.fareBonusMultiplier > 1.2 && (
                          <span className="text-[10px] font-bold text-emerald-400 tabular-nums">
                            {item.fareBonusMultiplier.toFixed(2)}x Fare
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-white truncate mt-1">
                        {item.modelName}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => setTab('customize')}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                        >
                          Driving · Tune
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => onSelectVehicle(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                        >
                          Drive
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyVehicle(item)}
                          className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] flex items-center gap-1 tabular-nums ${
                            canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-400 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {!canAfford && <Lock className="w-3 h-3" />}
                          Buy R{item.priceRands.toLocaleString()}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Customize Active Ride Tab */
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase text-amber-400">
                Active Vehicle ({current.brand})
              </div>
              <div className="text-sm font-extrabold text-white">{current.name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Top Speed: {currentSpec.topSpeedKmh} km/h · Fare Multiplier:{' '}
                {currentSpec.fareBonusMultiplier.toFixed(2)}x
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('dealership')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold cursor-pointer"
            >
              Switch Ride
            </button>
          </div>

          {/* Paint & Finish */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Body Paint & Finish
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {PAINT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => patch({ paintColor: hex })}
                  className="w-7 h-7 rounded-lg border-2 flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: hex,
                    borderColor: current.paintColor === hex ? '#fbbf24' : 'rgba(255,255,255,0.2)',
                  }}
                >
                  {current.paintColor === hex && (
                    <Check className="w-3.5 h-3.5 text-amber-400 drop-shadow" />
                  )}
                </button>
              ))}
              <input
                type="color"
                value={current.paintColor}
                onChange={(e) => patch({ paintColor: e.target.value })}
                className="w-7 h-7 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                title="Custom Paint Hex"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['gloss', 'metallic', 'matte'] as PaintFinish[]).map((fin) => (
                <button
                  key={fin}
                  type="button"
                  onClick={() => patch({ finish: fin })}
                  className={`py-1.5 rounded-lg border font-bold capitalize cursor-pointer ${
                    current.finish === fin
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900 text-slate-300 border-white/10'
                  }`}
                >
                  {fin}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Livery Skin */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              3D Body Wrap & Livery Skin
            </label>
            <div className="grid grid-cols-2 gap-2">
              {LIVERY_SKINS.map((skin) => {
                const selected = (current.liverySkin || 'factory_seams') === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => patch({ liverySkin: skin.id })}
                    className={`py-2 px-2.5 rounded-lg border text-left cursor-pointer ${
                      selected
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="font-bold text-[11px]">{skin.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">{skin.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Air-Ride Stance & Camber */}
          <div className="space-y-3 bg-slate-900/80 border border-white/10 rounded-xl p-3.5">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-bold text-slate-300">Air-Ride Stance Height</span>
                <span className="tabular-nums text-amber-400 font-bold">
                  {Math.round((0.08 - current.rideHeight) * 1000)}mm Drop
                </span>
              </div>
              <input
                type="range"
                min={-0.14}
                max={0.08}
                step={0.01}
                value={current.rideHeight}
                onChange={(e) => patch({ rideHeight: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-bold text-slate-300">Negative Wheel Camber</span>
                <span className="tabular-nums text-cyan-400 font-bold">-{current.camber}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={14}
                step={1}
                value={current.camber}
                onChange={(e) => patch({ camber: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-bold text-slate-300">Window Tint</span>
                <span className="tabular-nums text-slate-300 font-bold">
                  {Math.round(current.tintOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.9}
                step={0.05}
                value={current.tintOpacity}
                onChange={(e) => patch({ tintOpacity: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Rims */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Rim Style & Finish
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              {(
                [
                  ['bbs_gold', 'BBS Mesh'],
                  ['deep_dish', 'Deep Dish 5-Spoke'],
                  ['turbine_black', 'GTi Turbine'],
                  ['classic_steel', 'Banded Steelies'],
                ] as Array<[RimStyle, string]>
              ).map(([style, label]) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => patch({ rimStyle: style })}
                  className={`py-2 px-2.5 rounded-lg border font-semibold cursor-pointer ${
                    current.rimStyle === style
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900 text-slate-300 border-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Rim Color:</span>
              {['#FBBF24', '#E2E8F0', '#1E293B', '#E11D48'].map((rc) => (
                <button
                  key={rc}
                  type="button"
                  onClick={() => patch({ rimColor: rc })}
                  className="w-6 h-6 rounded-full border border-white/30 cursor-pointer"
                  style={{ backgroundColor: rc }}
                />
              ))}
            </div>
          </div>

          {/* Underglow & Accessories */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Neon Underglow & Aero
            </label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {UNDERGLOW_OPTIONS.map((ug) => (
                <button
                  key={ug.label}
                  type="button"
                  onClick={() => patch({ underglowColor: ug.value })}
                  className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                    current.underglowColor === ug.value
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-900 text-slate-300 border-white/10'
                  }`}
                >
                  {ug.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {current.chassis !== 'bus' && (
                <button
                  type="button"
                  onClick={() => patch({ spoiler: !current.spoiler })}
                  className={`py-2 rounded-lg border font-bold cursor-pointer ${
                    current.spoiler
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-900 border-white/10 text-slate-400'
                  }`}
                >
                  Rear Wing: {current.spoiler ? 'Fitted' : 'None'}
                </button>
              )}
              <button
                type="button"
                onClick={() => patch({ roofRack: !current.roofRack })}
                className={`py-2 rounded-lg border font-bold cursor-pointer ${
                  current.roofRack
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-900 border-white/10 text-slate-400'
                }`}
              >
                Roof Rack: {current.roofRack ? 'Fitted' : 'None'}
              </button>
            </div>
          </div>

          {/* GP License Plate & Bass Boot */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                GP License Plate
              </label>
              <input
                type="text"
                maxLength={10}
                value={current.plateText}
                onChange={(e) => patch({ plateText: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-white font-mono uppercase focus:outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Boot Bass Sub ({current.bassLevel}/5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={current.bassLevel}
                onChange={(e) => patch({ bassLevel: Number(e.target.value) })}
                className="w-full mt-2 accent-emerald-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Award, Calendar, Sparkles, Trophy, X } from 'lucide-react';
import { SEASON_PACKS } from '../data/mamelodiWorld';
import { DifficultyLevel, GameSaveFile, SeasonId } from '../types/game';

interface LeaderboardModalProps {
  save: GameSaveFile;
  currentSessionScore: number;
  onSelectSeason: (seasonId: SeasonId) => void;
  onSubmitScore: () => Promise<void>;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  save,
  currentSessionScore,
  onSelectSeason,
  onSubmitScore,
  onClose,
}) => {
  const [filterDiff, setFilterDiff] = useState<'all' | DifficultyLevel>('all');
  const [submitting, setSubmitting] = useState(false);

  const filtered = save.leaderboard
    .filter((e) => (filterDiff === 'all' ? true : e.difficulty === filterDiff))
    .sort((a, b) => b.score - a.score);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmitScore();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl bg-[#0d1017] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Multiplayer Leaderboard & Seasonal Drops
              </h2>
              <p className="text-[11px] text-slate-400">
                Compare Pretoria East e-hailing & stance scores and activate seasonal Mzansi updates.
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          {/* Leaderboard Table */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(['all', 'chill', 'rush', 'nightshift'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setFilterDiff(d)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize border cursor-pointer ${
                      filterDiff === d
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-white/10'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                {submitting
                  ? 'Posting...'
                  : `Post Score (${Math.max(save.stats.highestScore, currentSessionScore).toLocaleString()})`}
              </button>
            </div>

            <div className="bg-slate-900/80 border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-950 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Driver</th>
                    <th className="py-2.5 px-3">Ride</th>
                    <th className="py-2.5 px-3">Trips</th>
                    <th className="py-2.5 px-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((entry, idx) => {
                    const isSelf =
                      entry.driverName.toLowerCase() === save.playerName.toLowerCase();
                    return (
                      <tr
                        key={entry.id}
                        className={`border-t border-white/5 ${
                          isSelf ? 'bg-amber-500/12 text-amber-200' : 'text-slate-200'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-black tabular-nums">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold">
                          {entry.driverName}
                          <span className="block text-[10px] text-slate-400 font-normal capitalize">
                            {entry.difficulty} · ★ {entry.bestRating.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">{entry.vehicleLabel}</td>
                        <td className="py-2.5 px-3 tabular-nums">{entry.tripsCompleted}</td>
                        <td className="py-2.5 px-3 text-right font-black tabular-nums text-emerald-400">
                          {entry.score.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Seasonal Content Updates */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-400">
              <Calendar className="w-4 h-4" /> Seasonal Content Updates
            </div>
            <div className="space-y-3">
              {SEASON_PACKS.map((season) => {
                const active = save.activeSeasonId === season.id;
                return (
                  <div
                    key={season.id}
                    className={`p-3.5 rounded-xl border transition ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400'
                        : 'bg-slate-900/80 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-white text-xs">{season.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                        {season.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">{season.tagline}</p>
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-300">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>{season.specialEvent}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ backgroundColor: season.rewardLiveryColor }}
                        />
                        <span>{season.rewardName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectSeason(season.id)}
                        className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                          active
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-white'
                        }`}
                      >
                        {active ? 'Active Season' : 'Activate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

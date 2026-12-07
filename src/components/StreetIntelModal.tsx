import React, { useState } from 'react';
import { ExternalLink, Globe, Loader2, Search, X } from 'lucide-react';
import { LocalIntelResponse } from '../types/game';

interface StreetIntelModalProps {
  currentLandmark: string;
  onClose: () => void;
}

const PRESET_TOPICS = [
  'Mamelodi Crossing & Denneboom Station transport hub',
  'Solomon Mahlangu Drive & Mams Mall Pretoria East',
  'Menlyn Park Pretoria East dining & nightlife',
  'South African Amapiano & Kwaito street car stance culture',
];

export const StreetIntelModal: React.FC<StreetIntelModalProps> = ({
  currentLandmark,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LocalIntelResponse | null>(null);

  const runSearch = async (topic?: string) => {
    const q = (topic ?? query).trim();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/local-intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q || undefined,
          landmark: currentLandmark,
        }),
      });
      const raw = await res.text();
      let data: Partial<LocalIntelResponse> & { error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as Partial<LocalIntelResponse> & { error?: string }) : {};
      } catch {
        throw new Error(res.ok ? 'Invalid response from Street Intel service.' : `Street Intel unavailable (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        throw new Error(data.error || `Failed to fetch grounded street intel (HTTP ${res.status}).`);
      }
      setResult(data as LocalIntelResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Street Intel service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-2xl bg-[#0d1017] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Mzansi Live Street Intel (Google Search Grounded)
              </h2>
              <p className="text-[11px] text-slate-400">
                Real-time grounded local info for Mamelodi, Pretoria East & stance culture.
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

        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          {/* Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Ask about ${currentLandmark}, Pretoria East routes, or stance meets...`}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </form>

          {/* Preset Local Chips */}
          <div className="flex flex-wrap gap-1.5">
            {PRESET_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={loading}
                onClick={() => {
                  setQuery(topic);
                  void runSearch(topic);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-[11px] text-slate-300 cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Verified Local Intel
              </div>
              <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                {result.text}
              </p>

              {result.sources.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Google Search Sources
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-[11px] text-cyan-300 hover:border-cyan-400"
                      >
                        <span className="truncate max-w-[220px]">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!result && !loading && !error && (
            <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 text-slate-400 text-center">
              Pick a Pretoria East / Mamelodi preset above or search any local route, landmark, or
              event to pull live Google Search-grounded context.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

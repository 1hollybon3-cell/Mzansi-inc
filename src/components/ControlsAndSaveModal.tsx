import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Gamepad2,
  RotateCcw,
  Save,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACTION_LABELS,
  DEFAULT_KEY_BINDINGS,
  DIFFICULTY_CONFIG,
} from '../data/mamelodiWorld';
import {
  ActionKey,
  AudioSettings,
  DifficultyLevel,
  GameSaveFile,
  KeyBindingMap,
  RadioStationId,
} from '../types/game';
import {
  exportGameSaveFile,
  formatKeyCode,
  importGameSaveFile,
} from '../lib/saveManager';

interface ControlsAndSaveModalProps {
  save: GameSaveFile;
  gamepadConnected: boolean;
  onUpdateBindings: (bindings: KeyBindingMap) => void;
  onUpdateRumble: (enabled: boolean) => void;
  onTestRumble: () => void;
  onUpdateDifficulty: (d: DifficultyLevel) => void;
  onUpdateAudio: (audio: AudioSettings) => void;
  onUpdatePlayerName: (name: string) => void;
  onImportSave: (loaded: GameSaveFile) => void;
  onTimePreset: (hrs: number) => void;
  onClose: () => void;
}

export const ControlsAndSaveModal: React.FC<ControlsAndSaveModalProps> = ({
  save,
  gamepadConnected,
  onUpdateBindings,
  onUpdateRumble,
  onTestRumble,
  onUpdateDifficulty,
  onUpdateAudio,
  onUpdatePlayerName,
  onImportSave,
  onTimePreset,
  onClose,
}) => {
  const [listeningAction, setListeningAction] = useState<ActionKey | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!listeningAction) return;
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== 'Escape') {
        onUpdateBindings({
          ...save.keyBindings,
          [listeningAction]: e.code,
        });
      }
      setListeningAction(null);
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [listeningAction, onUpdateBindings, save.keyBindings]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const loaded = await importGameSaveFile(file);
      onImportSave(loaded);
      setImportStatus(`Loaded save file for ${loaded.playerName}`);
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Failed to load save file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-4xl bg-[#0d1017] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Controls, Audio, Time & Game-File Save
              </h2>
              <p className="text-[11px] text-slate-400">
                Customize key bindings, controller vibration, soundtrack & export/import your game file.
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Left Column: Key Bindings & Controller Vibration */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Keyboard Bindings
              </h3>
              <button
                type="button"
                onClick={() => onUpdateBindings({ ...DEFAULT_KEY_BINDINGS })}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Defaults
              </button>
            </div>

            <div className="space-y-1.5 bg-slate-900/75 border border-white/10 rounded-xl p-3">
              {(Object.keys(ACTION_LABELS) as ActionKey[]).map((action) => {
                const isListening = listeningAction === action;
                return (
                  <div
                    key={action}
                    className="flex items-center justify-between py-1 border-b border-white/5 last:border-b-0"
                  >
                    <span className="text-slate-300">{ACTION_LABELS[action]}</span>
                    <button
                      type="button"
                      onClick={() => setListeningAction(isListening ? null : action)}
                      className={`min-w-[78px] px-2.5 py-1 rounded-lg font-mono font-bold text-center border cursor-pointer ${
                        isListening
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-amber-300 border-white/15 hover:border-amber-400'
                      }`}
                    >
                      {isListening ? 'Press Key...' : formatKeyCode(save.keyBindings[action])}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Gamepad & Vibration */}
            <div className="bg-slate-900/75 border border-white/10 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Controller Vibration Feedback</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    gamepadConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {gamepadConnected ? 'Gamepad Connected' : 'Connect USB/BT Pad'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateRumble(!save.gamepadRumble)}
                  className={`flex-1 py-2 rounded-lg font-bold border cursor-pointer ${
                    save.gamepadRumble
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-800 text-slate-300 border-white/10'
                  }`}
                >
                  Rumble: {save.gamepadRumble ? 'Enabled' : 'Disabled'}
                </button>
                <button
                  type="button"
                  onClick={onTestRumble}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold border border-white/10 cursor-pointer"
                >
                  Test Rumble
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Audio, Difficulty, Time of Day & Game File Persistence */}
          <div className="space-y-4">
            {/* Audio Engine Controls */}
            <div className="bg-slate-900/75 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-400">
                <Volume2 className="w-4 h-4" /> Spatial Audio & Soundtrack
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['amapiano', 'Amapiano'],
                    ['kwaito', 'Kwaito'],
                    ['street', 'Street Only'],
                  ] as Array<[RadioStationId, string]>
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateAudio({ ...save.audioSettings, station: st })}
                    className={`py-1.5 rounded-lg font-bold border cursor-pointer ${
                      save.audioSettings.station === st
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-800 text-slate-300 border-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Music Volume (Kwaito / Amapiano)</span>
                  <span className="tabular-nums">{Math.round(save.audioSettings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={save.audioSettings.musicVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ...save.audioSettings, musicVolume: Number(e.target.value) })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>3D Spatial Street & Engine SFX</span>
                  <span className="tabular-nums">{Math.round(save.audioSettings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={save.audioSettings.sfxVolume}
                  onChange={(e) =>
                    onUpdateAudio({ ...save.audioSettings, sfxVolume: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Difficulty & Day-Night Cycle */}
            <div className="bg-slate-900/75 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                <Sun className="w-4 h-4" /> Difficulty & Highveld Time
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(DIFFICULTY_CONFIG) as DifficultyLevel[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdateDifficulty(d)}
                    className={`py-1.5 px-2 rounded-lg font-bold border cursor-pointer ${
                      save.difficulty === d
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-800 text-slate-300 border-white/10'
                    }`}
                  >
                    {DIFFICULTY_CONFIG[d].label.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  ['Dawn', 6.2],
                  ['Midday', 12.5],
                  ['Sunset', 17.4],
                  ['Night', 21.5],
                ].map(([label, hr]) => (
                  <button
                    key={String(label)}
                    type="button"
                    onClick={() => onTimePreset(Number(hr))}
                    className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-white/10 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Store Inside Game File */}
            <div className="bg-slate-900/75 border border-emerald-500/30 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                <Save className="w-4 h-4" /> Store Inside Game File (.mzansi.json)
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Driver Handle</label>
                <input
                  type="text"
                  maxLength={24}
                  value={save.playerName}
                  onChange={(e) => onUpdatePlayerName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-white font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => exportGameSaveFile(save)}
                  className="py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Save File
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Load Save File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.mzansi.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              {importStatus && <p className="text-[11px] text-emerald-300">{importStatus}</p>}
              <p className="text-[10px] text-slate-400">
                Last auto-saved: {new Date(save.lastSavedAt).toLocaleTimeString()} · Cars, bindings & leaderboard stored locally and exportable as a single save file.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

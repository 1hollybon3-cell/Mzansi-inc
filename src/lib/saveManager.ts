import { DEFAULT_GAME_SAVE } from '../data/mamelodiWorld';
import {
  createBuildFromCatalog,
  getCatalogItemById,
  STARTER_VEHICLE_IDS,
} from '../data/vehicleCatalog';
import { GameSaveFile, LeaderboardEntry, VehicleBuild } from '../types/game';

const STORAGE_KEY = 'mzansi_low_ride_save_v1';

function mergeWithDefaults(partial: Partial<GameSaveFile>): GameSaveFile {
  const ownedIds = Array.from(
    new Set([
      ...STARTER_VEHICLE_IDS,
      ...(Array.isArray(partial.ownedVehicleIds) ? partial.ownedVehicleIds : []),
    ]),
  );

  const customBuilds: Record<string, VehicleBuild> = {
    ...(DEFAULT_GAME_SAVE.customBuilds || {}),
    ...(partial.customBuilds || {}),
  };

  for (const id of ownedIds) {
    if (!customBuilds[id]) {
      customBuilds[id] = createBuildFromCatalog(getCatalogItemById(id));
    } else if (!customBuilds[id].liverySkin) {
      customBuilds[id] = {
        ...customBuilds[id],
        liverySkin: 'factory_seams',
      };
    }
  }

  const vehicles = ownedIds.map((id) => customBuilds[id]);
  const activeVehicleId =
    partial.activeVehicleId && ownedIds.includes(partial.activeVehicleId)
      ? partial.activeVehicleId
      : DEFAULT_GAME_SAVE.activeVehicleId;

  return {
    ...DEFAULT_GAME_SAVE,
    ...partial,
    activeVehicleId,
    ownedVehicleIds: ownedIds,
    customBuilds,
    vehicles,
    keyBindings: {
      ...DEFAULT_GAME_SAVE.keyBindings,
      ...(partial.keyBindings || {}),
    },
    audioSettings: {
      ...DEFAULT_GAME_SAVE.audioSettings,
      ...(partial.audioSettings || {}),
    },
    stats: {
      ...DEFAULT_GAME_SAVE.stats,
      ...(partial.stats || {}),
    },
    leaderboard:
      Array.isArray(partial.leaderboard) && partial.leaderboard.length > 0
        ? partial.leaderboard
        : DEFAULT_GAME_SAVE.leaderboard,
  };
}

export function loadLocalGameSave(): GameSaveFile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_GAME_SAVE);
    const parsed = JSON.parse(raw) as Partial<GameSaveFile>;
    return mergeWithDefaults(parsed);
  } catch {
    return structuredClone(DEFAULT_GAME_SAVE);
  }
}

export function persistLocalGameSave(save: GameSaveFile): GameSaveFile {
  const stamped: GameSaveFile = {
    ...save,
    lastSavedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return stamped;
}

export async function syncGameSaveWithServer(save: GameSaveFile): Promise<{
  leaderboard: LeaderboardEntry[];
}> {
  try {
    const res = await fetch('/api/game-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ save }),
    });
    if (!res.ok) {
      return { leaderboard: save.leaderboard };
    }
    const data = (await res.json()) as { leaderboard?: LeaderboardEntry[] };
    return {
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : save.leaderboard,
    };
  } catch {
    return { leaderboard: save.leaderboard };
  }
}

export async function fetchServerLeaderboard(): Promise<LeaderboardEntry[] | null> {
  try {
    const res = await fetch('/api/game-data');
    if (!res.ok) return null;
    const data = (await res.json()) as { leaderboard?: LeaderboardEntry[] };
    return Array.isArray(data.leaderboard) ? data.leaderboard : null;
  } catch {
    return null;
  }
}

export async function submitLeaderboardScore(entry: Omit<LeaderboardEntry, 'id' | 'updatedAt'>): Promise<LeaderboardEntry[] | null> {
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { leaderboard?: LeaderboardEntry[] };
    return Array.isArray(data.leaderboard) ? data.leaderboard : null;
  } catch {
    return null;
  }
}

export function exportGameSaveFile(save: GameSaveFile): void {
  const stamped = persistLocalGameSave(save);
  const blob = new Blob([JSON.stringify(stamped, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `mzansi-low-ride-${stamped.playerName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.mzansi.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function importGameSaveFile(file: File): Promise<GameSaveFile> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<GameSaveFile>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.vehicles)) {
    throw new Error('Invalid Mzansi game save file format.');
  }
  const merged = mergeWithDefaults(parsed);
  return persistLocalGameSave(merged);
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  return code;
}

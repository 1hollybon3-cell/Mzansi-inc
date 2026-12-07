import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_GAME_SAVE,
  LANDMARKS,
  SEASON_PACKS,
} from './data/mamelodiWorld';
import { createBuildFromCatalog } from './data/vehicleCatalog';
import {
  fetchServerLeaderboard,
  loadLocalGameSave,
  persistLocalGameSave,
  submitLeaderboardScore,
  syncGameSaveWithServer,
} from './lib/saveManager';
import { SpatialAudioEngine } from './audio/SpatialAudioEngine';
import { MamelodiWorldScene } from './three/MamelodiWorldScene';
import {
  AudioSettings,
  CameraPreset,
  DifficultyLevel,
  EHailingTrip,
  GameSaveFile,
  HudSnapshot,
  KeyBindingMap,
  LandmarkNode,
  RadioStationId,
  SeasonId,
  TouchInputState,
  VehicleBuild,
  VehicleCatalogItem,
} from './types/game';
import { TitleScreen } from './components/TitleScreen';
import { ActiveDrawer, GameHud } from './components/GameHud';
import { PhoneTouchControls } from './components/PhoneTouchControls';
import { GarageDrawer } from './components/GarageDrawer';
import { InteractiveMapModal } from './components/InteractiveMapModal';
import { ControlsAndSaveModal } from './components/ControlsAndSaveModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { StreetIntelModal } from './components/StreetIntelModal';
import { ReelStudioModal } from './components/ReelStudioModal';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  rpm: 0,
  gear: 'N',
  posture: 'driving',
  nearCar: true,
  nearInteractable: null,
  timeOfDayHours: 16.8,
  timeLabel: '16:48',
  carHealth: 100,
  playerX: -110,
  playerZ: -148,
  playerHeading: 0,
  currentStreet: 'Tsamaya Avenue',
  currentLandmark: 'Mamelodi Crossing',
  cameraPreset: 'chase',
  hydraulicsHeight: 0,
  headlightsOn: true,
  gamepadConnected: false,
  activeTrip: null,
  offeredTrip: null,
  waypointTarget: null,
  trafficAlert: null,
  trafficPositions: [],
  activeRankName: null,
  pedestrianCount: 90,
  trafficCount: 24,
  activeScore: 0,
  sessionDistanceKm: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<MamelodiWorldScene | null>(null);
  const audioRef = useRef<SpatialAudioEngine | null>(null);

  const [save, setSave] = useState<GameSaveFile>(() => loadLocalGameSave());
  const saveRef = useRef(save);
  saveRef.current = save;

  const [gameState, setGameState] = useState<'title' | 'playing' | 'paused'>('title');
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const activeDrawerRef = useRef<ActiveDrawer>(activeDrawer);
  activeDrawerRef.current = activeDrawer;
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toast, setToast] = useState<string | null>(null);
  const [phoneControlsEnabled, setPhoneControlsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  const commitSave = useCallback((updater: (prev: GameSaveFile) => GameSaveFile) => {
    setSave((prev) => {
      const next = persistLocalGameSave(updater(prev));
      return next;
    });
  }, []);

  // Fetch shared leaderboard from local game-store on mount
  useEffect(() => {
    void fetchServerLeaderboard().then((lb) => {
      if (lb && lb.length > 0) {
        commitSave((prev) => ({ ...prev, leaderboard: lb }));
      }
    });
  }, [commitSave]);

  // Mount Three.js scene and SpatialAudioEngine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const audio = new SpatialAudioEngine();
    audioRef.current = audio;

    const initialSave = saveRef.current;
    const initialCar =
      initialSave.vehicles.find((v) => v.id === initialSave.activeVehicleId) ||
      initialSave.vehicles[0] ||
      DEFAULT_GAME_SAVE.vehicles[0];

    audio.applySettings(initialSave.audioSettings, initialCar.bassLevel);

    const world = new MamelodiWorldScene(
      mountEl,
      initialCar,
      initialSave.keyBindings,
      initialSave.difficulty,
      initialSave.activeSeasonId,
      audio,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onTripCompleted: (
          _trip: EHailingTrip,
          earnedRands: number,
          rating: number,
          scoreGain: number,
          sessionScore: number,
        ) => {
          commitSave((prev) => {
            const newHigh = Math.max(prev.stats.highestScore, sessionScore);
            return {
              ...prev,
              rands: prev.rands + earnedRands,
              xp: prev.xp + Math.round(scoreGain * 0.15),
              stats: {
                ...prev.stats,
                totalTrips: prev.stats.totalTrips + 1,
                totalEarnings: prev.stats.totalEarnings + earnedRands,
                bestRating: Number(((prev.stats.bestRating * 0.7) + rating * 0.3).toFixed(2)),
                highestScore: newHigh,
              },
            };
          });
          showToast(`Trip Complete! +R${earnedRands} · ★ ${rating.toFixed(2)} · +${scoreGain} pts`);
        },
        onSituationCleared: (label: string, randsBonus: number) => {
          commitSave((prev) => ({
            ...prev,
            rands: prev.rands + randsBonus,
            stats: {
              ...prev.stats,
              streetSituationsCleared: prev.stats.streetSituationsCleared + 1,
            },
          }));
          showToast(`${label} (+R${randsBonus})`);
        },
        onDistanceDriven: (kmDelta: number) => {
          commitSave((prev) => ({
            ...prev,
            stats: {
              ...prev.stats,
              totalDistanceKm: Number((prev.stats.totalDistanceKm + kmDelta).toFixed(2)),
            },
          }));
        },
        onPauseToggle: () => {
          if (activeDrawerRef.current !== null) {
            setActiveDrawer(null);
            return;
          }
          setGameState((gs) => (gs === 'playing' ? 'paused' : gs === 'paused' ? 'playing' : 'title'));
        },
      },
    );
    worldRef.current = world;

    return () => {
      world.dispose();
      audio.dispose();
      worldRef.current = null;
      audioRef.current = null;
    };
  }, [commitSave, showToast]);

  // Sync gameState / drawer state to Three.js simulation
  useEffect(() => {
    worldRef.current?.setPaused(gameState !== 'playing');
  }, [gameState]);

  useEffect(() => {
    worldRef.current?.setModalOpen(activeDrawer !== null && activeDrawer !== 'garage');
  }, [activeDrawer]);

  // Custom radio shortcut listener
  const handleCycleRadio = useCallback(() => {
    audioRef.current?.init();
    const order: RadioStationId[] = ['amapiano', 'kwaito', 'street'];
    commitSave((prev) => {
      const idx = order.indexOf(prev.audioSettings.station);
      const nextStation = order[(idx + 1) % order.length];
      const nextAudio: AudioSettings = {
        ...prev.audioSettings,
        station: nextStation,
        muted: false,
      };
      const activeCar =
        prev.vehicles.find((v) => v.id === prev.activeVehicleId) || prev.vehicles[0];
      audioRef.current?.applySettings(nextAudio, activeCar.bassLevel);
      return { ...prev, audioSettings: nextAudio };
    });
  }, [commitSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameStateRef.current !== 'playing') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === saveRef.current.keyBindings.radio) {
        handleCycleRadio();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCycleRadio]);

  const startOrResumeGame = useCallback(() => {
    audioRef.current?.init();
    setGameState('playing');
    void syncGameSaveWithServer(saveRef.current);
  }, []);

  const handleSelectVehicle = useCallback(
    (id: string) => {
      commitSave((prev) => {
        const chosen = prev.vehicles.find((v) => v.id === id) || prev.vehicles[0];
        worldRef.current?.rebuildPlayerVehicle(chosen);
        audioRef.current?.applySettings(prev.audioSettings, chosen.bassLevel);
        return { ...prev, activeVehicleId: id };
      });
    },
    [commitSave],
  );

  const handleUpdateVehicle = useCallback(
    (updated: VehicleBuild) => {
      commitSave((prev) => {
        const customBuilds = {
          ...prev.customBuilds,
          [updated.id]: updated,
        };
        const vehicles = prev.ownedVehicleIds.map((id) => customBuilds[id]).filter(Boolean);
        worldRef.current?.rebuildPlayerVehicle(updated);
        audioRef.current?.applySettings(prev.audioSettings, updated.bassLevel);
        return { ...prev, customBuilds, vehicles };
      });
    },
    [commitSave],
  );

  const handleBuyVehicle = useCallback(
    (item: VehicleCatalogItem) => {
      commitSave((prev) => {
        if (prev.ownedVehicleIds.includes(item.id) || prev.rands < item.priceRands) {
          return prev;
        }
        const build = prev.customBuilds[item.id] || createBuildFromCatalog(item);
        const ownedVehicleIds = [...prev.ownedVehicleIds, item.id];
        const customBuilds = { ...prev.customBuilds, [item.id]: build };
        const vehicles = ownedVehicleIds.map((id) => customBuilds[id]).filter(Boolean);
        worldRef.current?.rebuildPlayerVehicle(build);
        audioRef.current?.applySettings(prev.audioSettings, build.bassLevel);
        return {
          ...prev,
          rands: prev.rands - item.priceRands,
          activeVehicleId: item.id,
          ownedVehicleIds,
          customBuilds,
          vehicles,
        };
      });
      showToast(`Purchased ${item.modelName}! Ready to drive.`);
    },
    [commitSave, showToast],
  );

  const handleUpdateDifficulty = useCallback(
    (d: DifficultyLevel) => {
      worldRef.current?.setDifficulty(d);
      commitSave((prev) => ({ ...prev, difficulty: d }));
    },
    [commitSave],
  );

  const handleSelectSeason = useCallback(
    (seasonId: SeasonId) => {
      const pack = SEASON_PACKS.find((s) => s.id === seasonId);
      worldRef.current?.applySeasonTheme(seasonId);
      commitSave((prev) => {
        const unlocked =
          pack && !prev.unlockedSeasonalItems.includes(pack.rewardName)
            ? [...prev.unlockedSeasonalItems, pack.rewardName]
            : prev.unlockedSeasonalItems;
        return {
          ...prev,
          activeSeasonId: seasonId,
          unlockedSeasonalItems: unlocked,
        };
      });
      if (pack) {
        showToast(`${pack.name} Activated — Unlocked ${pack.rewardName}!`);
      }
    },
    [commitSave, showToast],
  );

  const handleUpdateAudio = useCallback(
    (nextAudio: AudioSettings) => {
      audioRef.current?.init();
      commitSave((prev) => {
        const activeCar =
          prev.vehicles.find((v) => v.id === prev.activeVehicleId) || prev.vehicles[0];
        audioRef.current?.applySettings(nextAudio, activeCar.bassLevel);
        return { ...prev, audioSettings: nextAudio };
      });
    },
    [commitSave],
  );

  const handleToggleMute = useCallback(() => {
    audioRef.current?.init();
    commitSave((prev) => {
      const nextAudio: AudioSettings = {
        ...prev.audioSettings,
        muted: !prev.audioSettings.muted,
      };
      const activeCar =
        prev.vehicles.find((v) => v.id === prev.activeVehicleId) || prev.vehicles[0];
      audioRef.current?.applySettings(nextAudio, activeCar.bassLevel);
      return { ...prev, audioSettings: nextAudio };
    });
  }, [commitSave]);

  const handleUpdateBindings = useCallback(
    (bindings: KeyBindingMap) => {
      worldRef.current?.setKeyBindings(bindings);
      commitSave((prev) => ({ ...prev, keyBindings: bindings }));
    },
    [commitSave],
  );

  const handleUpdateRumble = useCallback(
    (enabled: boolean) => {
      worldRef.current?.setGamepadRumble(enabled);
      commitSave((prev) => ({ ...prev, gamepadRumble: enabled }));
    },
    [commitSave],
  );

  const handleImportSave = useCallback(
    (loaded: GameSaveFile) => {
      setSave(loaded);
      const car =
        loaded.vehicles.find((v) => v.id === loaded.activeVehicleId) || loaded.vehicles[0];
      worldRef.current?.rebuildPlayerVehicle(car);
      worldRef.current?.setDifficulty(loaded.difficulty);
      worldRef.current?.applySeasonTheme(loaded.activeSeasonId);
      worldRef.current?.setKeyBindings(loaded.keyBindings);
      worldRef.current?.setGamepadRumble(loaded.gamepadRumble);
      audioRef.current?.applySettings(loaded.audioSettings, car.bassLevel);
      void syncGameSaveWithServer(loaded);
      showToast(`Loaded game file for ${loaded.playerName}`);
    },
    [showToast],
  );

  const handleSubmitLeaderboard = useCallback(async () => {
    const cur = saveRef.current;
    const car = cur.vehicles.find((v) => v.id === cur.activeVehicleId) || cur.vehicles[0];
    const score = Math.max(cur.stats.highestScore, hud.activeScore);
    const updated = await submitLeaderboardScore({
      driverName: cur.playerName,
      score,
      tripsCompleted: cur.stats.totalTrips,
      bestRating: cur.stats.bestRating,
      vehicleLabel: `${car.chassis.toUpperCase()} (${car.plateText})`,
      difficulty: cur.difficulty,
      seasonId: cur.activeSeasonId,
    });
    if (updated) {
      commitSave((prev) => ({ ...prev, leaderboard: updated }));
      showToast('Score posted to game-file leaderboard!');
    }
  }, [commitSave, hud.activeScore, showToast]);

  const handleCycleCamera = useCallback(() => {
    const order: CameraPreset[] = ['chase', 'low_stance', 'hood', 'orbit'];
    const next = order[(order.indexOf(hud.cameraPreset) + 1) % order.length];
    worldRef.current?.setCameraPreset(next);
  }, [hud.cameraPreset]);

  const handleTouchInput = useCallback((next: Partial<TouchInputState>) => {
    worldRef.current?.setTouchInput(next);
  }, []);

  const handleTouchAction = useCallback(
    (action: 'enterExit' | 'horn' | 'hydraulics' | 'headlights') => {
      worldRef.current?.triggerTouchAction(action);
    },
    [],
  );

  const handleRepairVehicle = useCallback(() => {
    const cost = saveRef.current.rands >= 75 ? 75 : 0;
    if (cost > 0) {
      commitSave((prev) => ({ ...prev, rands: Math.max(0, prev.rands - cost) }));
    }
    worldRef.current?.repairVehicle();
    showToast(cost > 0 ? 'Roadside Repair (-R75) · Body 100%' : 'Emergency Tow & Repair (Free) · Body 100%');
  }, [commitSave, showToast]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0d0f14]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* Title Screen Overlay */}
      {gameState === 'title' && (
        <TitleScreen
          difficulty={save.difficulty}
          seasonId={save.activeSeasonId}
          vehicles={save.vehicles}
          activeVehicleId={save.activeVehicleId}
          onSelectDifficulty={handleUpdateDifficulty}
          onSelectVehicle={handleSelectVehicle}
          onStartGame={startOrResumeGame}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState !== 'title' && (
        <GameHud
          hud={hud}
          rands={save.rands}
          audioSettings={save.audioSettings}
          keyBindings={save.keyBindings}
          activeDrawer={activeDrawer}
          onOpenDrawer={(d) => setActiveDrawer(d)}
          onToggleMute={handleToggleMute}
          onCycleRadio={handleCycleRadio}
          onAcceptTrip={() => worldRef.current?.acceptOfferedTrip()}
          onDeclineTrip={() => worldRef.current?.declineOfferedTrip()}
          onCancelTrip={() => worldRef.current?.cancelActiveTrip()}
          onRepairVehicle={handleRepairVehicle}
          onCycleCamera={handleCycleCamera}
          onTriggerHydraulics={() => worldRef.current?.triggerHydraulicsHop()}
          onPause={() => setGameState((gs) => (gs === 'playing' ? 'paused' : 'playing'))}
          onTimeShift={(hrs) => worldRef.current?.setTimeOfDay(hrs)}
          phoneControlsEnabled={phoneControlsEnabled}
          onTogglePhoneControls={() => setPhoneControlsEnabled((v) => !v)}
        />
      )}

      {/* On-Screen Phone Steering Wheel & Pedals */}
      {gameState === 'playing' && phoneControlsEnabled && activeDrawer === null && (
        <PhoneTouchControls
          posture={hud.posture}
          nearCar={hud.nearCar}
          headlightsOn={hud.headlightsOn}
          onTouchInput={handleTouchInput}
          onTriggerAction={handleTouchAction}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && activeDrawer === null && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/65">
          <div className="w-full max-w-sm bg-[#0d1017] border border-white/15 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-lg font-black uppercase tracking-wider text-amber-400">
              Cruise Paused
            </h2>
            <p className="text-xs text-slate-300">
              {hud.currentLandmark} · {save.stats.totalTrips} Trips Completed · R{save.rands.toLocaleString()}
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={startOrResumeGame}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                Resume Driving
              </button>
              <button
                type="button"
                onClick={() => {
                  setGameState('playing');
                  setActiveDrawer('controls');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Key Bindings & Save File
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDrawer(null);
                  setGameState('title');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs border border-white/10 cursor-pointer"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawers & Modals */}
      {activeDrawer === 'garage' && (
        <GarageDrawer
          rands={save.rands}
          ownedVehicleIds={save.ownedVehicleIds}
          vehicles={save.vehicles}
          activeVehicleId={save.activeVehicleId}
          onSelectVehicle={handleSelectVehicle}
          onBuyVehicle={handleBuyVehicle}
          onUpdateVehicle={handleUpdateVehicle}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'map' && (
        <InteractiveMapModal
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          onSetWaypoint={(x, z, label) => worldRef.current?.setWaypoint(x, z, label)}
          onEnterStreetView={(lm: LandmarkNode) => worldRef.current?.enterStreetView(lm)}
          onExitStreetView={() => worldRef.current?.setCameraPreset('chase')}
          onDispatchTrip={(p, d) => worldRef.current?.dispatchTripBetween(p, d)}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'controls' && (
        <ControlsAndSaveModal
          save={save}
          gamepadConnected={hud.gamepadConnected}
          onUpdateBindings={handleUpdateBindings}
          onUpdateRumble={handleUpdateRumble}
          onTestRumble={() => worldRef.current?.triggerRumble(250, 0.7, 0.9)}
          onUpdateDifficulty={handleUpdateDifficulty}
          onUpdateAudio={handleUpdateAudio}
          onUpdatePlayerName={(name) => commitSave((prev) => ({ ...prev, playerName: name }))}
          onImportSave={handleImportSave}
          onTimePreset={(hrs) => worldRef.current?.setTimeOfDay(hrs)}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'leaderboard' && (
        <LeaderboardModal
          save={save}
          currentSessionScore={hud.activeScore}
          onSelectSeason={handleSelectSeason}
          onSubmitScore={handleSubmitLeaderboard}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'intel' && (
        <StreetIntelModal
          currentLandmark={hud.currentLandmark || LANDMARKS[0].name}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'reel' && (
        <ReelStudioModal
          currentLandmark={hud.currentLandmark || LANDMARKS[0].name}
          onCaptureCanvas={() => worldRef.current?.captureSnapshotDataUrl() || ''}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

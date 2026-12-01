import './styles.css';
import { AudioEngine } from './audio/AudioEngine';
import type { ExoStartChoice } from './bosses/ExoMechs';
import { InputManager } from './core/input';
import { FixedLoop } from './core/loop';
import { loc, setLang } from './i18n';
import { ACCESSORIES } from './items/accessories';
import { WEAPONS } from './items/weapons';
import { BOSS_MAP, type BossId } from './progression/order';
import { loadSave, recordAttempt, recordVictory, type SaveData } from './progression/save';
import { ArenaRenderer } from './render/ArenaRenderer';
import { GameUI } from './ui/GameUI';
import { FightWorld } from './world/FightWorld';

async function bootstrap(): Promise<void> {
  const canvasHost = document.getElementById('canvas-host');
  const uiRoot = document.getElementById('ui-root');
  if (!canvasHost || !uiRoot) return;

  let save: SaveData = loadSave();
  setLang(save.settings.lang);

  const audio = new AudioEngine();
  audio.setVolumes(save.settings.sfxVolume, save.settings.musicVolume);
  const input = new InputManager(window);
  const renderer = new ArenaRenderer();
  await renderer.init(canvasHost);

  let mode: 'hub' | 'fight' = 'hub';
  let paused = false;
  let debugOpen = false;
  let resultShown = false;
  let world: FightWorld | null = null;
  let activeBossId: BossId = 'desert-scourge';
  let activeExoStart: ExoStartChoice = 'ares';

  const startBoss = (bossId: BossId, exoStart: ExoStartChoice = 'ares') => {
    audio.unlock();
    activeBossId = bossId;
    activeExoStart = exoStart;
    paused = false;
    resultShown = false;
    mode = 'fight';
    recordAttempt(save, bossId);
    world = new FightWorld(bossId, save.equippedWeapon, save.equippedAccessories, {
      exoStart,
      audio,
    });
    ui.mountFightHUD(world);
  };

  const returnHub = () => {
    mode = 'hub';
    paused = false;
    world = null;
    audio.stopMusic();
    ui.renderHub();
  };

  const togglePause = () => {
    if (mode !== 'fight' || !world || world.outcome !== 'playing') return;
    paused = !paused;
    if (paused) {
      ui.showPauseModal();
    } else {
      ui.clearOverlayModals();
    }
  };

  const ui = new GameUI(uiRoot, save, input, {
    onStartBoss: startBoss,
    onRetry: () => startBoss(activeBossId, activeExoStart),
    onReturnHub: returnHub,
    onTogglePause: togglePause,
    onSettingsChanged: () => {
      save = loadSave();
      ui.setSave(save);
      audio.setVolumes(save.settings.sfxVolume, save.settings.musicVolume);
    },
    onJumpPhase: (idx) => {
      world?.jumpToPhase(idx);
    },
  });

  // Unlock WebAudio on first user gesture
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  // Prevent right-click context menu on arena canvas (RMB is dash!)
  canvasHost.addEventListener('contextmenu', (e) => e.preventDefault());

  ui.renderHub();

  const loop = new FixedLoop(
    () => {
      const snap = input.poll();
      if (mode !== 'fight' || !world) return;

      if (snap.debugTogglePressed) {
        debugOpen = !debugOpen;
      }
      if (snap.pausePressed) {
        togglePause();
        return;
      }
      if (snap.restartPressed && (paused || world.outcome !== 'playing')) {
        startBoss(activeBossId, activeExoStart);
        return;
      }
      if (paused) return;

      const worldAim = renderer.screenToWorld(snap.aimScreenX, snap.aimScreenY);
      snap.aimWorldX = worldAim.x;
      snap.aimWorldY = worldAim.y;

      world.update(snap);

      if (world.outcome !== 'playing' && !resultShown) {
        resultShown = true;
        const unlockedNames: string[] = [];
        if (world.outcome === 'victory') {
          const meta = BOSS_MAP[world.bossId];
          const newWeapons = meta.rewards.weapons.filter((w) => !save.unlockedWeapons.includes(w));
          const newAccs = meta.rewards.accessories.filter((a) => !save.unlockedAccessories.includes(a));
          recordVictory(
            save,
            world.bossId,
            world.tickCount,
            world.player.tookDamage,
            meta.rewards.weapons,
            meta.rewards.accessories,
          );
          for (const w of newWeapons) {
            if (WEAPONS[w]) unlockedNames.push(loc(WEAPONS[w].name));
          }
          for (const a of newAccs) {
            if (ACCESSORIES[a]) unlockedNames.push(loc(ACCESSORIES[a].name));
          }
        }
        ui.showResultModal(world, unlockedNames);
      }
    },
    (alpha) => {
      if (mode === 'fight' && world) {
        renderer.renderWorld(world, alpha, {
          showHitbox: save.settings.showHitbox,
          reducedFlashes: save.settings.reducedFlashes,
          debugOverlay: debugOpen,
        });
        ui.updateFightHUD(world, loop.fps, loop.frameMs, debugOpen);
      } else {
        renderer.renderAmbientBackdrop();
      }
    },
  );

  loop.start();
}

void bootstrap();

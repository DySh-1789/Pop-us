import { describe, expect, it } from 'vitest';
import type { InputSnapshot } from '../src/core/input';
import { BOSS_ORDER } from '../src/progression/order';
import { FightWorld } from '../src/world/FightWorld';

function makeBotInput(tick: number, world: FightWorld, fire: boolean): InputSnapshot {
  const target = world.boss.getAimTarget();
  return {
    moveX: Math.sin(tick * 0.04),
    moveY: Math.cos(tick * 0.03),
    jump: tick % 40 < 18,
    dashPressed: tick % 75 === 0,
    fire,
    aimScreenX: 0,
    aimScreenY: 0,
    aimWorldX: target.x,
    aimWorldY: target.y,
    adrenalinePressed: false,
    ragePressed: false,
    healPressed: false,
    pausePressed: false,
    restartPressed: false,
    debugTogglePressed: false,
    touchMode: false,
    autoAim: true,
  };
}

describe('All 15 Infernum MVP bosses headless simulation', () => {
  for (const meta of BOSS_ORDER) {
    it(`simulates ${meta.name} (${meta.id}) cleanly across attacks, phases, and defeat`, () => {
      const world = new FightWorld(
        meta.id,
        'cataclysm-grimoire',
        ['auric-soul', 'dimensional-tread', 'auric-wings', 'cosmic-striders', 'elysian-aegis-crest', 'draedon-heart'],
        { seed: 42 },
      );

      // Step 1: Observe 720 ticks (12s) of Phase 1 attack cycling without killing the boss
      for (let tick = 0; tick < 720; tick++) {
        world.player.hp = world.player.maxHp;
        world.update(makeBotInput(tick, world, false));
        expect(Number.isFinite(world.boss.x)).toBe(true);
        expect(Number.isFinite(world.boss.y)).toBe(true);
        expect(Number.isFinite(world.boss.hp)).toBe(true);
      }

      // Step 2: Engage with weapon and step through all phases & desperation until defeat
      let safety = 0;
      while (world.outcome === 'playing' && safety < 2400) {
        world.player.hp = world.player.maxHp;
        // Periodically nudge boss HP down if invulnerability cleared so every phase is exercised
        if (safety % 120 === 60 && !world.boss.invulnerable) {
          world.boss.damage(Math.ceil(world.boss.maxHp * 0.14));
        }
        world.update(makeBotInput(720 + safety, world, true));
        expect(Number.isFinite(world.boss.x)).toBe(true);
        expect(Number.isFinite(world.boss.y)).toBe(true);
        safety++;
      }

      expect(world.boss.executedAttacks.size).toBeGreaterThanOrEqual(2);
      expect(world.outcome).toBe('victory');
      expect(world.boss.dead).toBe(true);
    });
  }

  it('supports all 3 Draedon Exo Mechs starting selections', () => {
    for (const start of ['ares', 'thanatos', 'twins'] as const) {
      const world = new FightWorld('exo-mechs', 'exo-oblivion', [], { exoStart: start, seed: 7 });
      for (let i = 0; i < 420; i++) {
        world.player.hp = world.player.maxHp;
        world.update(makeBotInput(i, world, false));
      }
      expect(Number.isFinite(world.boss.x)).toBe(true);
      expect(world.boss.executedAttacks.size).toBeGreaterThanOrEqual(2);
    }
  });
});

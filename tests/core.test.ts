import { describe, expect, it } from 'vitest';
import { circleVsCapsule, circleVsCircle, circleVsRect } from '../src/core/collision';
import type { InputSnapshot } from '../src/core/input';
import { ParticleSystem } from '../src/core/particles';
import { PROJ_CAPACITY, ProjBehavior, ProjectilePool } from '../src/core/projectiles';
import { ACCESSORIES, MAX_ACCESSORY_SLOTS } from '../src/items/accessories';
import { Player } from '../src/player/Player';
import { BOSS_MAP, isBossUnlocked } from '../src/progression/order';
import { createDefaultSave, migrateSave, recordVictory } from '../src/progression/save';
import { FightWorld } from '../src/world/FightWorld';

function idleInput(overrides?: Partial<InputSnapshot>): InputSnapshot {
  return {
    moveX: 0,
    moveY: 0,
    jump: false,
    dashPressed: false,
    fire: false,
    aimScreenX: 0,
    aimScreenY: 0,
    aimWorldX: 0,
    aimWorldY: 0,
    adrenalinePressed: false,
    ragePressed: false,
    healPressed: false,
    pausePressed: false,
    restartPressed: false,
    debugTogglePressed: false,
    touchMode: false,
    autoAim: false,
    ...overrides,
  };
}

describe('collision primitives', () => {
  it('detects circle-circle overlap accurately', () => {
    expect(circleVsCircle(0, 0, 10, 15, 0, 6)).toBe(true);
    expect(circleVsCircle(0, 0, 10, 17, 0, 6)).toBe(false);
  });

  it('detects circle-capsule (deathray) overlap accurately', () => {
    expect(circleVsCapsule(50, 8, 5, 0, 0, 100, 0, 5)).toBe(true);
    expect(circleVsCapsule(50, 15, 5, 0, 0, 100, 0, 5)).toBe(false);
    expect(circleVsCapsule(120, 0, 5, 0, 0, 100, 0, 5)).toBe(false);
  });

  it('detects circle-rect overlap', () => {
    expect(circleVsRect(10, 10, 5, 0, 0, 20, 20)).toBe(true);
    expect(circleVsRect(30, 10, 5, 0, 0, 20, 20)).toBe(false);
  });
});

describe('ProjectilePool', () => {
  it('handles full 4096 capacity without leaking or throwing', () => {
    const pool = new ProjectilePool();
    for (let i = 0; i < PROJ_CAPACITY + 250; i++) {
      pool.spawn({
        x: 0,
        y: 0,
        vx: 1,
        vy: 0,
        damage: 10,
        hostile: true,
        color: 0xffffff,
        ttl: 50,
      });
    }
    expect(pool.count).toBe(PROJ_CAPACITY);
    pool.clearHostile();
    expect(pool.count).toBe(0);
  });

  it('triggers ExplodeRing on expiry', () => {
    const pool = new ProjectilePool();
    pool.spawn({
      x: 10,
      y: 20,
      vx: 0,
      vy: 0,
      damage: 50,
      hostile: true,
      color: 0xf43f5e,
      ttl: 1,
      behavior: ProjBehavior.ExplodeRing,
      p0: 8,
      p1: 6,
    });
    pool.update(0, 0, 0, 0);
    expect(pool.count).toBe(8);
  });
});

describe('Shield-gated Dash, Wing-gated Flight, 6 Accessory Slots & Enlarged Arena', () => {
  const arena = { left: -960, right: 960, top: -540, bottom: 540 };

  it('blocks Dash when no shield is equipped and enables Dash with a shield', () => {
    const projs = new ProjectilePool();
    const particles = new ParticleSystem();

    const noShield = new Player('cinder-carbine', ['sandstorm-boots', 'fledgling-pinions']);
    expect(noShield.stats.canDash).toBe(false);
    noShield.update(idleInput({ moveX: 1, dashPressed: true }), arena, projs, particles, 0, 0);
    expect(noShield.dashTimer).toBe(0);

    const withShield = new Player('cinder-carbine', ['rusty-buckler']);
    expect(withShield.stats.canDash).toBe(true);
    withShield.update(idleInput({ moveX: 1, dashPressed: true }), arena, projs, particles, 0, 0);
    expect(withShield.dashTimer).toBeGreaterThan(0);
  });

  it('blocks Flight when no wings are equipped and enables Flight with wings', () => {
    const projs = new ProjectilePool();
    const particles = new ParticleSystem();

    const noWings = new Player('cinder-carbine', ['sandstorm-boots', 'rusty-buckler']);
    expect(noWings.stats.canFly).toBe(false);
    expect(noWings.wingMaxTicks).toBe(0);
    // Start airborne and hold jump: must keep falling under gravity without upward thrust
    noWings.y = 0;
    noWings.vy = 2;
    noWings.grounded = false;
    noWings.update(idleInput({ jump: true }), arena, projs, particles, 0, 0);
    expect(noWings.vy).toBeGreaterThan(2);

    const withWings = new Player('cinder-carbine', ['fledgling-pinions']);
    expect(withWings.stats.canFly).toBe(true);
    expect(withWings.wingMaxTicks).toBe(85);
    withWings.y = 0;
    withWings.vy = 2;
    withWings.grounded = false;
    withWings.update(idleInput({ jump: true }), arena, projs, particles, 0, 0);
    expect(withWings.vy).toBeLessThan(2);
    expect(withWings.wingTicks).toBe(84);
  });

  it('provides an expanded 24-accessory catalog and supports up to 6 equipped slots', () => {
    expect(MAX_ACCESSORY_SLOTS).toBe(6);
    expect(Object.keys(ACCESSORIES).length).toBeGreaterThanOrEqual(24);

    const seven = Object.keys(ACCESSORIES).slice(0, 7);
    const migrated = migrateSave({
      version: 2,
      unlockedAccessories: seven,
      equippedAccessories: seven,
    });
    expect(migrated.equippedAccessories).toHaveLength(6);
  });

  it('uses enlarged boss arenas (1920x1080 standard, 1520x880 Supreme Calamitas)', () => {
    const standard = new FightWorld('desert-scourge', 'cinder-carbine', []);
    expect(standard.arena.right - standard.arena.left).toBe(1920);
    expect(standard.arena.bottom - standard.arena.top).toBe(1080);

    const scal = new FightWorld('supreme-calamitas', 'cinder-carbine', []);
    expect(scal.arena.right - scal.arena.left).toBe(1520);
    expect(scal.arena.bottom - scal.arena.top).toBe(880);
  });
});

describe('save migrations & boss progression', () => {
  it('migrates partial/legacy saves cleanly', () => {
    const migrated = migrateSave({
      version: 0,
      defeated: ['desert-scourge'],
      equippedWeapon: 'non-existent-weapon',
      equippedAccessories: ['sandstorm-boots', 'invalid-acc'],
    });
    expect(migrated.version).toBe(2);
    expect(migrated.defeated).toContain('desert-scourge');
    expect(migrated.unlockedWeapons).toContain('cinder-carbine');
    expect(migrated.equippedAccessories).toEqual(['sandstorm-boots']);
  });

  it('unlocks bosses in Infernum order and records No-Hit + loot', () => {
    const save = createDefaultSave();
    expect(isBossUnlocked('desert-scourge', save.defeated)).toBe(true);
    expect(isBossUnlocked('eye-of-cthulhu', save.defeated)).toBe(false);

    const ds = BOSS_MAP['desert-scourge'];
    recordVictory(save, 'desert-scourge', 1800, false, ds.rewards.weapons, ds.rewards.accessories);

    expect(isBossUnlocked('eye-of-cthulhu', save.defeated)).toBe(true);
    expect(save.stats['desert-scourge']?.noHit).toBe(true);
    expect(save.unlockedWeapons).toContain('scourge-fang');
    expect(save.unlockedAccessories).toContain('vitale-core');
    expect(save.unlockedAccessories).toContain('desert-fang-charm');
  });
});

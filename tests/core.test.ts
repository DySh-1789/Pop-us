import { describe, expect, it } from 'vitest';
import { circleVsCapsule, circleVsCircle, circleVsRect } from '../src/core/collision';
import { PROJ_CAPACITY, ProjBehavior, ProjectilePool } from '../src/core/projectiles';
import { BOSS_MAP, isBossUnlocked } from '../src/progression/order';
import { createDefaultSave, migrateSave, recordVictory } from '../src/progression/save';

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

describe('save migrations & boss progression', () => {
  it('migrates partial/legacy saves cleanly', () => {
    const migrated = migrateSave({
      version: 0,
      defeated: ['desert-scourge'],
      equippedWeapon: 'non-existent-weapon',
      equippedAccessories: ['sandstorm-boots', 'invalid-acc'],
    });
    expect(migrated.version).toBe(1);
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
  });
});

import type { InputSnapshot } from '../core/input';
import { angleTo, approach, clamp, fromAngle } from '../core/math';
import type { ParticleSystem } from '../core/particles';
import type { ProjectilePool } from '../core/projectiles';
import { ACCESSORIES } from '../items/accessories';
import { WEAPONS, type WeaponDef } from '../items/weapons';

export interface PlayerStats {
  maxHp: number;
  damageMult: number;
  fireRateMult: number;
  canFly: boolean;
  wingMaxTicks: number;
  moveSpeed: number;
  jumpVelocity: number;
  canDash: boolean;
  dashCooldownTicks: number;
  dashIframes: number;
  regenPerTick: number;
  damageReduction: number;
  adrenalineRateMult: number;
  rageRateMult: number;
  healMaxCooldown: number;
  hitIframes: number;
}

export interface ArenaRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Three evenly spaced horizontal Terraria-style boss arena platforms. */
export function getArenaPlatforms(arena: ArenaRect): number[] {
  const h = arena.bottom - arena.top;
  return [
    Math.round(arena.bottom - h * 0.24),
    Math.round(arena.bottom - h * 0.5),
    Math.round(arena.bottom - h * 0.74),
  ];
}

export class Player {
  x = 0;
  y = 320;
  prevX = 0;
  prevY = 320;
  vx = 0;
  vy = 0;
  facing = 1;

  /** Small bullet-hell core hitbox (like Calamity precision dodging). */
  readonly hitboxRadius = 7;
  readonly visualRadius = 14;

  hp = 400;
  maxHp = 400;
  iframes = 0;
  tookDamage = false;

  // Wings & dash (gated by equipped accessories!)
  wingTicks = 0;
  wingMaxTicks = 0;
  grounded = false;
  dashTimer = 0;
  dashCooldown = 0;
  dashDirX = 1;
  dashDirY = 0;

  // Calamity signature mechanics
  adrenaline = 0; // 0..100, charges without getting hit
  adrenalineActiveTicks = 0;
  rage = 0; // 0..100, charges from dealing damage
  rageActiveTicks = 0;

  // Healing potion
  healCooldown = 0;
  healMaxCooldown = 60 * 30;

  // Weapon firing
  weapon: WeaponDef;
  fireCooldown = 0;
  stats: PlayerStats;

  // Callbacks
  onSfx?: (kind: 'shoot' | 'dash' | 'hurt' | 'adrenaline' | 'rage' | 'heal') => void;
  onShake?: (amount: number) => void;

  constructor(weaponId: string, accessoryIds: readonly string[]) {
    this.weapon = WEAPONS[weaponId] ?? Object.values(WEAPONS)[0];
    this.stats = Player.computeStats(accessoryIds);
    this.maxHp = this.stats.maxHp;
    this.hp = this.maxHp;
    this.wingMaxTicks = this.stats.wingMaxTicks;
    this.wingTicks = this.wingMaxTicks;
    this.healMaxCooldown = this.stats.healMaxCooldown;
  }

  static computeStats(accessoryIds: readonly string[]): PlayerStats {
    let maxHp = 400;
    let damageMult = 1;
    let fireRateMult = 1;
    let canFly = false;
    let bestWingTicks = 0;
    let wingTicksBonus = 0;
    let speedMult = 1;
    let jumpMult = 1;
    let canDash = false;
    let bestDashBaseCd = Infinity;
    let dashCdMult = 1;
    let dashIframes = 8;
    let regenPerSec = 2;
    let dr = 0;
    let adrenalineRateMult = 1;
    let rageRateMult = 1;
    let healCdMult = 1;
    let hitIframes = 44;

    for (const id of accessoryIds) {
      const a = ACCESSORIES[id];
      if (!a) continue;
      if (a.maxHpBonus) maxHp += a.maxHpBonus;
      if (a.damageMult) damageMult += a.damageMult;
      if (a.fireRateMult) fireRateMult += a.fireRateMult;
      if (a.enablesFlight) {
        canFly = true;
        if (a.wingTicks && a.wingTicks > bestWingTicks) {
          bestWingTicks = a.wingTicks;
        }
      }
      if (a.wingTicksBonus) wingTicksBonus += a.wingTicksBonus;
      if (a.moveSpeedMult) speedMult += a.moveSpeedMult;
      if (a.jumpMult) jumpMult += a.jumpMult;
      if (a.enablesDash) {
        canDash = true;
        const baseCd = a.dashCooldownTicks ?? 54;
        if (baseCd < bestDashBaseCd) bestDashBaseCd = baseCd;
      }
      if (a.dashCooldownMult) dashCdMult += a.dashCooldownMult;
      if (a.dashIframesBonus) dashIframes += a.dashIframesBonus;
      if (a.regenPerSec) regenPerSec += a.regenPerSec;
      if (a.damageReduction) dr += a.damageReduction;
      if (a.adrenalineRateMult) adrenalineRateMult += a.adrenalineRateMult;
      if (a.rageRateMult) rageRateMult += a.rageRateMult;
      if (a.healCooldownMult) healCdMult += a.healCooldownMult;
      if (a.hitIframesBonus) hitIframes += a.hitIframesBonus;
    }

    const wingMaxTicks = canFly ? Math.max(40, bestWingTicks + wingTicksBonus) : 0;
    const dashCooldownTicks = canDash
      ? Math.max(16, Math.round(bestDashBaseCd * clamp(dashCdMult, 0.4, 1.2)))
      : 0;

    return {
      maxHp,
      damageMult,
      fireRateMult: clamp(fireRateMult, 0.7, 2.2),
      canFly,
      wingMaxTicks,
      moveSpeed: 7.8 * clamp(speedMult, 0.7, 2.15),
      jumpVelocity: 12.6 * clamp(jumpMult, 0.8, 1.75),
      canDash,
      dashCooldownTicks,
      dashIframes: clamp(dashIframes, 8, 42),
      regenPerTick: regenPerSec / 60,
      damageReduction: clamp(dr, 0, 0.45),
      adrenalineRateMult: clamp(adrenalineRateMult, 0.5, 2.5),
      rageRateMult: clamp(rageRateMult, 0.5, 2.5),
      healMaxCooldown: Math.max(60 * 12, Math.round(60 * 30 * clamp(healCdMult, 0.4, 1.2))),
      hitIframes: clamp(hitIframes, 36, 72),
    };
  }

  get currentDamageMult(): number {
    let m = this.stats.damageMult;
    if (this.adrenalineActiveTicks > 0) m *= 2.15;
    if (this.rageActiveTicks > 0) m *= 1.35;
    return m;
  }

  addRageFromDamage(dmg: number, bossMaxHp: number): void {
    if (this.rageActiveTicks > 0) return;
    const gain = clamp((dmg / Math.max(2000, bossMaxHp)) * 210 * this.stats.rageRateMult, 0.15, 3.2);
    this.rage = Math.min(100, this.rage + gain);
  }

  takeDamage(rawDamage: number, particles?: ParticleSystem): boolean {
    if (this.iframes > 0 || this.hp <= 0) return false;
    const finalDmg = Math.max(1, Math.round(rawDamage * (1 - this.stats.damageReduction)));
    this.hp = Math.max(0, this.hp - finalDmg);
    this.iframes = this.stats.hitIframes;
    this.tookDamage = true;
    // Calamity rule: taking damage resets Adrenaline!
    if (this.adrenalineActiveTicks <= 0) {
      this.adrenaline = 0;
    }
    this.onSfx?.('hurt');
    this.onShake?.(12);
    particles?.burst(this.x, this.y, 0xf43f5e, 18, 7, 5);
    return true;
  }

  update(
    input: InputSnapshot,
    arena: ArenaRect,
    projs: ProjectilePool,
    particles: ParticleSystem,
    bossTargetX: number,
    bossTargetY: number,
  ): void {
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.iframes > 0) this.iframes--;
    if (this.dashCooldown > 0) this.dashCooldown--;
    if (this.fireCooldown > 0) this.fireCooldown--;
    if (this.healCooldown > 0) this.healCooldown--;

    // Passive HP regen
    if (this.hp > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.stats.regenPerTick);
    }

    // Adrenaline charges while unhit
    if (this.adrenalineActiveTicks > 0) {
      this.adrenalineActiveTicks--;
      this.adrenaline = (this.adrenalineActiveTicks / 300) * 100;
    } else {
      this.adrenaline = Math.min(
        100,
        this.adrenaline + (100 / (60 * 28)) * this.stats.adrenalineRateMult,
      );
    }

    if (this.rageActiveTicks > 0) {
      this.rageActiveTicks--;
      this.rage = (this.rageActiveTicks / 420) * 100;
    }

    // Activate Adrenaline / Rage / Heal
    if (input.adrenalinePressed && this.adrenaline >= 99.5 && this.adrenalineActiveTicks === 0) {
      this.adrenalineActiveTicks = 300;
      this.onSfx?.('adrenaline');
      particles.burst(this.x, this.y, 0x38bdf8, 22, 8, 5);
    }
    if (input.ragePressed && this.rage >= 99.5 && this.rageActiveTicks === 0) {
      this.rageActiveTicks = 420;
      this.onSfx?.('rage');
      particles.burst(this.x, this.y, 0xef4444, 22, 8, 5);
    }
    if (input.healPressed && this.healCooldown === 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
      this.healCooldown = this.healMaxCooldown;
      this.onSfx?.('heal');
      particles.burst(this.x, this.y, 0x4ade80, 16, 5, 4);
    }

    // Dash — LOCKED unless a Shield accessory is equipped!
    if (this.stats.canDash && input.dashPressed && this.dashCooldown === 0 && this.dashTimer === 0) {
      let dx = input.moveX;
      let dy = input.moveY;
      if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
        dx = this.facing;
        dy = 0;
      }
      const len = Math.hypot(dx, dy) || 1;
      this.dashDirX = dx / len;
      this.dashDirY = dy / len;
      this.dashTimer = 11;
      this.dashCooldown = this.stats.dashCooldownTicks;
      this.iframes = Math.max(this.iframes, this.stats.dashIframes);
      this.onSfx?.('dash');
      particles.burst(this.x, this.y, 0x38bdf8, 12, 5, 4);
    }

    // Movement physics
    if (this.dashTimer > 0) {
      this.dashTimer--;
      const dashSpeed = this.stats.moveSpeed * 2.55;
      this.vx = this.dashDirX * dashSpeed;
      this.vy = this.dashDirY * dashSpeed;
      particles.emit(this.x, this.y, -this.vx * 0.15, -this.vy * 0.15, 0x38bdf8, 6, 14);
    } else {
      const targetVx = input.moveX * this.stats.moveSpeed;
      const accel = this.grounded ? 1.15 : 0.8;
      this.vx = approach(this.vx, targetVx, accel);
      if (Math.abs(input.moveX) > 0.1) {
        this.facing = input.moveX > 0 ? 1 : -1;
      }

      // Jump & Wing Flight (flight is LOCKED unless Wings are equipped!)
      const gravity = 0.42;
      if (input.jump) {
        if (this.grounded) {
          this.vy = -this.stats.jumpVelocity;
          this.grounded = false;
        } else if (this.stats.canFly) {
          if (this.wingTicks > 0) {
            this.wingTicks--;
            this.vy = approach(this.vy, -this.stats.moveSpeed * 1.1, 0.98);
            if (this.wingTicks % 3 === 0) {
              particles.emit(this.x, this.y + 10, (Math.random() - 0.5) * 2, 3, 0x94a3b8, 3, 14);
            }
          } else {
            // Slow glide when equipped wings run out of energy
            this.vy = Math.min(this.vy + gravity * 0.45, 3.2);
          }
        } else {
          // No wings equipped: regular gravity (no flight / no glide)
          this.vy = Math.min(this.vy + gravity, 14);
        }
      } else {
        const fallBoost = input.moveY > 0.4 ? 1.55 : 1;
        this.vy = Math.min(this.vy + gravity * fallBoost, 13.5 * fallBoost);
      }
    }

    this.x += this.vx;
    this.y += this.vy;

    // Floor + arena clamp
    this.grounded = false;
    if (this.y >= arena.bottom - this.visualRadius) {
      this.y = arena.bottom - this.visualRadius;
      this.vy = 0;
      this.grounded = true;
      this.wingTicks = this.wingMaxTicks;
    } else if (this.y <= arena.top + this.visualRadius) {
      this.y = arena.top + this.visualRadius;
      if (this.vy < 0) this.vy = 0;
    }

    if (this.x < arena.left + this.visualRadius) {
      this.x = arena.left + this.visualRadius;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > arena.right - this.visualRadius) {
      this.x = arena.right - this.visualRadius;
      if (this.vx > 0) this.vx = 0;
    }

    // Land on 3-tier arena platforms when falling (hold Down to drop through)
    if (!input.jump && this.vy >= 0 && input.moveY <= 0.35) {
      const platforms = getArenaPlatforms(arena);
      for (const py of platforms) {
        if (this.prevY + this.visualRadius <= py + 4 && this.y + this.visualRadius >= py) {
          this.y = py - this.visualRadius;
          this.vy = 0;
          this.grounded = true;
          this.wingTicks = this.wingMaxTicks;
          break;
        }
      }
    }

    // Weapon firing
    if (input.fire && this.fireCooldown === 0) {
      const aimX = input.autoAim ? bossTargetX : input.aimWorldX;
      const aimY = input.autoAim ? bossTargetY : input.aimWorldY;
      const baseAngle = angleTo(this.x, this.y, aimX, aimY);
      const w = this.weapon;
      const dmg = Math.round(w.damage * this.currentDamageMult);

      for (let i = 0; i < w.count; i++) {
        const offset = w.count === 1 ? 0 : ((i / (w.count - 1)) - 0.5) * w.spread;
        const v = fromAngle(baseAngle + offset, w.speed);
        projs.spawn({
          x: this.x + Math.cos(baseAngle) * 14,
          y: this.y + Math.sin(baseAngle) * 14,
          vx: v.x,
          vy: v.y,
          radius: w.radius ?? 7,
          damage: dmg,
          hostile: false,
          ttl: w.ttl ?? 85,
          color: w.color,
          shape: w.shape,
          behavior: w.behavior,
          p0: w.p0,
          p1: w.p1,
          pierce: w.pierce ?? 0,
        });
      }
      this.fireCooldown = Math.max(3, Math.round(w.useTime / this.stats.fireRateMult));
      this.onSfx?.('shoot');
    }
  }
}

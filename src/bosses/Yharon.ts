import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward, runTelegraphedDash } from './framework/patterns';

export class YharonBoss extends Boss {
  readonly id = 'yharon' as const;
  readonly name = 'Yharon';
  readonly primaryColor = 0xfb923c;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'dragon' as const;

  reborn = false;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      label: 'Phase 1',
      pattern: ['Charge', 'FireballBurst', 'FlamethrowerAndMeteors', 'MassiveInfernadoSummon'],
    },
    {
      lifeRatio: 0.75,
      label: 'Phase 1.5',
      pattern: ['FastCharge', 'FlamethrowerAndMeteors', 'FireballBurst', 'TeleportingCharge'],
    },
    {
      lifeRatio: 0.45,
      label: 'Phase 2 — Roar of the Jungle Dragon',
      pattern: ['TeleportingCharge', 'CarpetBombing', 'PhoenixSupercharge', 'HeatFlashRing'],
    },
    {
      lifeRatio: 0.15,
      label: 'Phase 2 — Final Fury',
      pattern: ['PhoenixSupercharge', 'HeatFlashRing', 'TeleportingCharge', 'CarpetBombing'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    Charge: {
      id: 'Charge',
      duration: 132,
      update: (b, ctx) => {
        const sub = ctx.timer % 44;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 15,
          dashTicks: 24,
          dashSpeed: 24,
          color: 0xfb923c,
          trailColor: 0xfef08a,
        });
      },
    },

    FastCharge: {
      id: 'FastCharge',
      duration: 120,
      update: (b, ctx) => {
        const sub = ctx.timer % 30;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 10,
          dashTicks: 17,
          dashSpeed: 29,
          color: 0xf97316,
          trailColor: 0xfde047,
          onDashTick: () => {
            if (sub % 5 === 0) {
              ctx.projs.spawn({
                x: b.x,
                y: b.y,
                vx: (ctx.rng.next() - 0.5) * 4,
                vy: (ctx.rng.next() - 0.5) * 4,
                radius: 9,
                damage: 112,
                hostile: true,
                ttl: 110,
                color: 0xfb923c,
                shape: ProjShape.Orb,
              });
            }
          },
        });
      },
    },

    FireballBurst: {
      id: 'FireballBurst',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.sin(ctx.timer * 0.05) * 320, -180, 14, 0.1);
        if (ctx.timer % 24 === 8) {
          fireRing(ctx, b.x, b.y, 14 + b.phase * 2, 9.5, 112, 0xfb923c, {
            angleOffset: ctx.timer * 0.07,
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 20,
          });
          ctx.sfx('shoot');
        }
      },
    },

    FlamethrowerAndMeteors: {
      id: 'FlamethrowerAndMeteors',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX - 280, ctx.playerY - 120, 14, 0.12);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        if (ctx.timer % 6 === 0) {
          const ang = b.rotation + ctx.rng.range(-0.18, 0.18);
          const v = fromAngle(ang, 15);
          ctx.projs.spawn({
            x: b.x,
            y: b.y,
            vx: v.x,
            vy: v.y,
            radius: 10,
            damage: 110,
            hostile: true,
            ttl: 90,
            color: 0xf97316,
            shape: ProjShape.Orb,
          });
        }
        if (ctx.timer % 24 === 0) {
          ctx.projs.spawn({
            x: ctx.rng.range(ctx.arena.left + 60, ctx.arena.right - 60),
            y: ctx.arena.top - 20,
            vx: ctx.rng.range(-2, 2),
            vy: 6,
            radius: 13,
            damage: 118,
            hostile: true,
            ttl: 170,
            color: 0xfef08a,
            shape: ProjShape.Star,
            behavior: ProjBehavior.Gravity,
            p0: 0.16,
          });
        }
      },
    },

    MassiveInfernadoSummon: {
      id: 'MassiveInfernadoSummon',
      duration: 130,
      onStart: (b, ctx) => {
        ctx.sfx('roar');
        const positions = [ctx.arena.left + 140, ctx.arena.right - 140];
        for (const px of positions) {
          ctx.telegraphs.addLine(px, ctx.arena.top, px, ctx.arena.bottom, 0xf97316, 30, 12);
        }
        b.ai[0] = positions[0];
        b.ai[1] = positions[1];
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -200, 11, 0.1);
        if (ctx.timer === 30) {
          ctx.sfx('laser');
          ctx.shake(10);
          for (const px of [b.ai[0], b.ai[1]]) {
            ctx.telegraphs.addBeam({
              x: px,
              y: ctx.arena.top,
              angle: Math.PI / 2,
              length: ctx.arena.bottom - ctx.arena.top,
              width: 36,
              color: 0xf97316,
              coreColor: 0xfef08a,
              damage: 120,
              duration: 90,
              angularVel: 0,
            });
          }
        }
        if (ctx.timer > 30 && ctx.timer % 26 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5, 0.7, 11, 112, 0xfbbf24, {
            shape: ProjShape.Diamond,
          });
        }
      },
    },

    EnterSecondPhase: {
      id: 'EnterSecondPhase',
      duration: 95,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.shake(15);
        ctx.banner('THE ENEMY ASCENDED BEYOND YOUR CONTROL!', '#fb923c');
        ctx.particles.burst(b.x, b.y, 0xfef08a, 48, 14, 7);
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 12, 0.1);
        // Smooth rebirth heal back up to 65% HP!
        const targetHp = Math.round(b.maxHp * 0.65);
        b.hp = Math.min(targetHp, Math.round(lerp(b.hp, targetHp, 0.08)));
        if (ctx.timer % 16 === 0) {
          fireRing(ctx, b.x, b.y, 12, 8.5, 110, 0xfef08a, {
            angleOffset: ctx.timer * 0.08,
            shape: ProjShape.Star,
          });
        }
        if (ctx.timer >= 90) {
          b.hp = targetHp;
          b.invulnerable = false;
        }
      },
    },

    TeleportingCharge: {
      id: 'TeleportingCharge',
      duration: 144,
      update: (b, ctx) => {
        const sub = ctx.timer % 36;
        if (sub === 0) {
          const ang = ctx.rng.range(0, Math.PI * 2);
          b.ai[0] = ctx.playerX + Math.cos(ang) * 380;
          b.ai[1] = Math.max(ctx.arena.top + 80, Math.min(ctx.arena.bottom - 80, ctx.playerY + Math.sin(ang) * 240));
          b.ai[2] = angleTo(b.ai[0], b.ai[1], ctx.playerX, ctx.playerY);
          ctx.telegraphs.addPortal(b.ai[0], b.ai[1], 62, 0xfb923c, 14);
          ctx.telegraphs.addRayLine(b.ai[0], b.ai[1], b.ai[2], 1200, 0xfef08a, 14, 7);
          ctx.sfx('telegraph');
        } else if (sub === 14) {
          b.x = b.ai[0];
          b.y = b.ai[1];
          b.rotation = b.ai[2];
          const v = fromAngle(b.rotation, 31);
          b.vx = v.x;
          b.vy = v.y;
          ctx.sfx('roar');
          ctx.shake(7);
        } else if (sub > 14) {
          b.vx *= 0.97;
          b.vy *= 0.97;
        }
      },
    },

    CarpetBombing: {
      id: 'CarpetBombing',
      duration: 135,
      update: (b, ctx) => {
        const dir = ctx.timer < 68 ? 1 : -1;
        hoverToward(b, dir * 480, ctx.arena.top + 95, 22, 0.15);
        if (ctx.timer % 7 === 0) {
          ctx.projs.spawn({
            x: b.x,
            y: b.y + 20,
            vx: ctx.rng.range(-1.5, 1.5),
            vy: 4,
            radius: 10,
            damage: 114,
            hostile: true,
            ttl: 130,
            color: 0xf97316,
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Gravity,
            p0: 0.22,
          });
        }
      },
    },

    PhoenixSupercharge: {
      id: 'PhoenixSupercharge',
      duration: 140,
      update: (b, ctx) => {
        const sub = ctx.timer % 35;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 11,
          dashTicks: 20,
          dashSpeed: 33,
          color: 0xfef08a,
          trailColor: 0xf97316,
          onDashTick: () => {
            if (sub % 4 === 0) {
              fireRing(ctx, b.x, b.y, 4, 8, 115, 0xfef08a, {
                angleOffset: b.rotation + Math.PI / 4,
                shape: ProjShape.Star,
              });
            }
          },
        });
      },
    },

    HeatFlashRing: {
      id: 'HeatFlashRing',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, 0, -60, 14, 0.12);
        if (ctx.timer % 24 === 12) {
          fireRing(ctx, b.x, b.y, 18, 11, 115, 0xfef08a, {
            angleOffset: ctx.timer * 0.09,
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 22,
          });
          ctx.sfx('roar');
          ctx.shake(6);
        }
      },
    },

    Desperation: {
      id: 'Desperation',
      duration: 210,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Final Dying Roar!', '#fef08a');
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -40, 14, 0.12);
        if (ctx.timer % 10 === 0 && ctx.timer < 185) {
          fireRing(ctx, b.x, b.y, 10, 10.5, 118, ctx.timer % 20 === 0 ? 0xfb923c : 0xfef08a, {
            angleOffset: ctx.timer * 0.11,
            shape: ProjShape.Star,
          });
        }
        if (ctx.timer >= 205) {
          b.hp = 0;
          b.dead = true;
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['yharon'].maxHp);
    this.radius = 52;
    this.contactDamage = 122;
    this.hasDesperation = true;
    this.x = 0;
    this.y = -220;
    this.arenaHazard = {
      kind: 'fire-walls',
      damagePerHit: 120,
      color: 0xf97316,
    };
  }

  override damage(amount: number): number {
    if (this.invulnerable || this.dead) return 0;
    const dealt = Math.max(1, Math.round(amount));
    this.hp -= dealt;
    this.hitFlash = 6;
    // Authentic Yharon Rebirth at 10% HP!
    if (!this.reborn && this.hp <= this.maxHp * 0.1) {
      this.reborn = true;
      this.hp = Math.round(this.maxHp * 0.1);
      this.invulnerable = true;
      this.ai[3] = 1; // flag to trigger EnterSecondPhase on next update
      return dealt;
    }
    if (this.hp <= 1 && this.hasDesperation && !this.desperationTriggered) {
      this.hp = 1;
      this.desperationTriggered = true;
      this.inDesperation = true;
      this.invulnerable = true;
      return dealt;
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
    return dealt;
  }

  protected override checkPhaseTransition(ctx: AttackContext): void {
    if (this.ai[3] === 1 && this.attack !== 'EnterSecondPhase') {
      this.ai[3] = 0;
      this.phase = 2;
      this.patternIndex = 0;
      this.setAttack('EnterSecondPhase', ctx);
      return;
    }
    super.checkPhaseTransition(ctx);
  }
}

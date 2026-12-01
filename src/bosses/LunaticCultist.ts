import { angleTo, fromAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';

export class LunaticCultistBoss extends Boss {
  readonly id = 'lunatic-cultist' as const;
  readonly name = 'Lunatic Cultist';
  readonly primaryColor = 0x60a5fa;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'cultist' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['FireballBarrage', 'LightningHover', 'ConjureLightBlasts', 'Ritual'],
    },
    {
      lifeRatio: 0.65,
      pattern: ['IceStorm', 'LightningHover', 'ConjureLightBlasts', 'FireballBarrage', 'Ritual'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    FireballBarrage: {
      id: 'FireballBarrage',
      duration: 120,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.sin(ctx.timer * 0.05) * 280, ctx.playerY - 190, 11, 0.1);
        if (ctx.timer % 20 === 6) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 4 + b.phase * 2, 0.72, 10, 68, 0xf97316, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Homing,
            p0: 0.028,
            p1: 11.5,
          });
          ctx.sfx('shoot');
        }
      },
    },

    LightningHover: {
      id: 'LightningHover',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 110, 12, 0.12);
        if (ctx.timer === 15 || ctx.timer === 65) {
          const count = 4 + b.phase;
          b.ai[0] = ctx.playerX;
          for (let i = 0; i < count; i++) {
            const x = ctx.playerX + (i - (count - 1) / 2) * 170;
            ctx.telegraphs.addLine(x, ctx.arena.top, x, ctx.arena.bottom, 0x38bdf8, 26, 6);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 41 || ctx.timer === 91) {
          const count = 4 + b.phase;
          ctx.sfx('laser');
          ctx.shake(7);
          for (let i = 0; i < count; i++) {
            const x = b.ai[0] + (i - (count - 1) / 2) * 170;
            ctx.telegraphs.addBeam({
              x,
              y: ctx.arena.top,
              angle: Math.PI / 2,
              length: ctx.arena.bottom - ctx.arena.top,
              width: 20,
              color: 0x38bdf8,
              coreColor: 0xffffff,
              damage: 74,
              duration: 24,
              angularVel: 0,
            });
          }
        }
      },
    },

    ConjureLightBlasts: {
      id: 'ConjureLightBlasts',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, 0, -180, 10, 0.08);
        if (ctx.timer % 24 === 8) {
          fireRing(ctx, b.x, b.y, 12 + b.phase * 4, 8.5, 68, 0xfef08a, {
            angleOffset: ctx.timer * 0.06,
            shape: ProjShape.Star,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 16,
          });
          ctx.sfx('shoot');
        }
      },
    },

    Ritual: {
      id: 'Ritual',
      duration: 145,
      onStart: (b, ctx) => {
        ctx.sfx('phase');
        const clones = 4;
        const realIdx = ctx.rng.int(0, clones - 1);
        b.parts = [];
        for (let i = 0; i < clones; i++) {
          const ang = (i / clones) * Math.PI * 2;
          const cx = Math.cos(ang) * 280;
          const cy = Math.sin(ang) * 170 - 60;
          if (i === realIdx) {
            b.x = cx;
            b.y = cy;
          } else {
            b.parts.push({
              id: `cultist-clone-${i}`,
              x: cx,
              y: cy,
              vx: 0,
              vy: 0,
              radius: 28,
              hp: 900,
              maxHp: 900,
              damage: 60,
              color: 0x3b82f6,
              accentColor: 0x93c5fd,
              shape: 'diamond',
              rotation: 0,
              alive: true,
              alpha: 0.65,
            });
          }
        }
      },
      update: (b, ctx) => {
        b.vx *= 0.85;
        b.vy *= 0.85;
        if (ctx.timer === 30 || ctx.timer === 80) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5, 0.7, 10, 68, 0x60a5fa, {
            shape: ProjShape.Diamond,
          });
          for (const c of b.parts) {
            if (!c.alive) continue;
            fireFan(ctx, c.x, c.y, ctx.playerX, ctx.playerY, 2, 0.35, 9, 58, 0x93c5fd, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
        if (ctx.timer === 140) {
          b.parts = [];
        }
      },
    },

    IceStorm: {
      id: 'IceStorm',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.cos(ctx.timer * 0.05) * 300, -180, 12, 0.1);
        if (ctx.timer % 28 === 6) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          const v = fromAngle(ang, 6.5);
          ctx.projs.spawn({
            x: b.x,
            y: b.y,
            vx: v.x,
            vy: v.y,
            radius: 14,
            damage: 70,
            hostile: true,
            ttl: 60,
            color: 0x7dd3fc,
            shape: ProjShape.Star,
            behavior: ProjBehavior.ExplodeRing,
            p0: 10,
            p1: 9.5,
          });
          ctx.sfx('shoot');
        }
      },
    },

    Desperation: {
      id: 'Desperation',
      duration: 210,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        b.parts = [];
        ctx.sfx('phase');
        ctx.banner('Lunar Ritual — Desperation', '#60a5fa');
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -40, 14, 0.14);
        if (ctx.timer % 12 === 0 && ctx.timer < 185) {
          fireRing(ctx, b.x, b.y, 8, 9.5, 72, ctx.timer % 24 === 0 ? 0x60a5fa : 0xfef08a, {
            angleOffset: ctx.timer * 0.09,
            shape: ProjShape.Star,
          });
        }
        if (ctx.timer === 50 || ctx.timer === 115) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          ctx.telegraphs.addRayLine(b.x, b.y, ang, 1100, 0x38bdf8, 22, 7);
          b.ai[0] = ang;
        } else if (ctx.timer === 72 || ctx.timer === 137) {
          ctx.sfx('laser');
          ctx.telegraphs.addBeam({
            x: b.x,
            y: b.y,
            angle: b.ai[0],
            length: 1100,
            width: 24,
            color: 0x60a5fa,
            coreColor: 0xffffff,
            damage: 78,
            duration: 36,
            angularVel: 0.014,
          });
        }
        if (ctx.timer >= 205) {
          b.dead = true;
          b.hp = 0;
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['lunatic-cultist'].maxHp);
    this.radius = 34;
    this.contactDamage = 68;
    this.hasDesperation = true;
    this.x = 0;
    this.y = -200;
  }
}

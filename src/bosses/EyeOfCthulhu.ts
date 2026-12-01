import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward, runTelegraphedDash } from './framework/patterns';

export class EyeOfCthulhuBoss extends Boss {
  readonly id = 'eye-of-cthulhu' as const;
  readonly name = 'Eye of Cthulhu';
  readonly primaryColor = 0xf43f5e;
  readonly secondaryColor = 0xfda4af;
  readonly visualShape = 'eye' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['HoverCharge', 'ChargingServants', 'BloodShots'],
    },
    {
      lifeRatio: 0.8,
      pattern: ['HorizontalBloodCharge', 'TeethSpit', 'ChargingServants', 'HoverCharge'],
    },
    {
      lifeRatio: 0.35,
      pattern: ['SpinDash', 'HorizontalBloodCharge', 'TeethSpit', 'BloodShots'],
    },
    {
      lifeRatio: 0.15,
      pattern: ['SpinDash', 'HorizontalBloodCharge'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    HoverCharge: {
      id: 'HoverCharge',
      duration: 130,
      update: (b, ctx) => {
        if (ctx.timer < 42) {
          hoverToward(b, ctx.playerX, ctx.playerY - 210, 12, 0.12);
          b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        } else {
          const sub = ctx.timer - 42;
          const dashCtx = { ...ctx, timer: sub % 44 };
          runTelegraphedDash(b, dashCtx, {
            telegraphTicks: 16,
            dashTicks: 24,
            dashSpeed: 17 + b.phase * 2,
            predict: 8,
            color: 0xf43f5e,
          });
        }
      },
    },

    ChargingServants: {
      id: 'ChargingServants',
      duration: 120,
      onStart: (b, ctx) => {
        ctx.sfx('roar');
        const count = 3 + b.phase;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const v = fromAngle(ang, 5);
          ctx.projs.spawn({
            x: b.x + Math.cos(ang) * 40,
            y: b.y + Math.sin(ang) * 40,
            vx: v.x,
            vy: v.y,
            radius: 10,
            damage: 42,
            hostile: true,
            ttl: 170,
            color: 0xfb7185,
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Homing,
            p0: 0.045,
            p1: 8.5,
          });
        }
      },
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.cos(ctx.timer * 0.05) * 260, ctx.playerY - 160, 10, 0.1);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
      },
    },

    HorizontalBloodCharge: {
      id: 'HorizontalBloodCharge',
      duration: 135,
      update: (b, ctx) => {
        const sub = ctx.timer % 45;
        if (sub === 0) {
          const side = b.x < ctx.playerX ? -1 : 1;
          b.ai[0] = side;
        }
        if (sub < 18) {
          hoverToward(b, ctx.playerX + b.ai[0] * 340, ctx.playerY, 20, 0.2);
          b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          if (sub === 10) {
            ctx.telegraphs.addLine(b.x, b.y, ctx.playerX - b.ai[0] * 350, b.y, 0xf43f5e, 10, 6);
            ctx.sfx('telegraph');
          }
        } else if (sub === 18) {
          b.vx = -b.ai[0] * (19 + b.phase * 2.5);
          b.vy = 0;
          b.rotation = b.vx > 0 ? 0 : Math.PI;
          ctx.sfx('roar');
        } else if (sub < 40) {
          if (sub % 4 === 0) {
            ctx.projs.spawn({
              x: b.x,
              y: b.y,
              vx: 0,
              vy: (sub % 8 === 0 ? -1 : 1) * 6.5,
              radius: 7,
              damage: 45,
              hostile: true,
              ttl: 170,
              color: 0xe11d48,
              shape: ProjShape.Orb,
            });
          }
        } else {
          b.vx *= 0.8;
        }
      },
    },

    TeethSpit: {
      id: 'TeethSpit',
      duration: 110,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 220, 11, 0.1);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        if (ctx.timer > 15 && ctx.timer % 24 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5 + b.phase, 0.72, 10.5, 45, 0xfef2f2, {
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 16,
          });
          ctx.sfx('shoot');
        }
      },
    },

    BloodShots: {
      id: 'BloodShots',
      duration: 105,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.sin(ctx.timer * 0.06) * 280, ctx.playerY - 190, 11, 0.1);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        if (ctx.timer % 26 === 10) {
          fireRing(ctx, b.x, b.y, 10 + b.phase * 2, 7.5, 44, 0xf43f5e, {
            angleOffset: ctx.timer * 0.05,
            shape: ProjShape.Orb,
          });
          ctx.sfx('shoot');
        }
      },
    },

    SpinDash: {
      id: 'SpinDash',
      duration: 150,
      update: (b, ctx) => {
        const sub = ctx.timer % 36;
        if (sub < 14) {
          b.rotation += 0.35;
          b.vx = lerp(b.vx, 0, 0.2);
          b.vy = lerp(b.vy, 0, 0.2);
          if (sub === 0) {
            const ang = angleTo(b.x, b.y, ctx.playerX + ctx.playerVx * 10, ctx.playerY + ctx.playerVy * 10);
            b.ai[0] = ang;
            ctx.telegraphs.addRayLine(b.x, b.y, ang, 900, 0xf43f5e, 14, 6);
            ctx.sfx('telegraph');
          }
        } else if (sub === 14) {
          const spd = 22 + b.phase * 2.2;
          const v = fromAngle(b.ai[0], spd);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[0];
          ctx.sfx('roar');
          ctx.shake(4);
        } else {
          b.vx *= 0.96;
          b.vy *= 0.96;
          if (sub % 5 === 0) {
            ctx.projs.spawn({
              x: b.x,
              y: b.y,
              vx: -b.vx * 0.2,
              vy: -b.vy * 0.2,
              radius: 7,
              damage: 46,
              hostile: true,
              ttl: 140,
              color: 0xf43f5e,
              shape: ProjShape.Bolt,
            });
          }
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['eye-of-cthulhu'].maxHp);
    this.radius = 40;
    this.contactDamage = 52;
    this.x = 0;
    this.y = -240;
  }
}

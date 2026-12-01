import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';

export class TwinsBoss extends Boss {
  readonly id = 'twins' as const;
  readonly name = 'The Twins';
  readonly primaryColor = 0x4ade80; // Spazmatism (main)
  readonly secondaryColor = 0xf43f5e; // Retinazer (twin part)
  readonly visualShape = 'twins' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['SwitchCharges', 'FlamethrowerBurst', 'Spin'],
    },
    {
      lifeRatio: 0.6,
      pattern: ['ChaoticFireAndDownwardLaser', 'DownwardCharge', 'ChargeRedirect', 'Spin'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    SwitchCharges: {
      id: 'SwitchCharges',
      duration: 140,
      update: (b, ctx) => {
        const ret = b.parts[0];
        const sub = ctx.timer % 46;
        if (sub === 0) {
          b.ai[0] = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          ctx.telegraphs.addRayLine(b.x, b.y, b.ai[0], 950, 0x4ade80, 16, 6);
          ctx.sfx('telegraph');
        } else if (sub === 16) {
          const v = fromAngle(b.ai[0], 20 + b.phase * 3);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[0];
          ctx.sfx('roar');
          if (ret?.alive) {
            fireFan(ctx, ret.x, ret.y, ctx.playerX, ctx.playerY, 4, 0.4, 12, 58, 0xf43f5e, {
              shape: ProjShape.Bolt,
            });
          }
        } else if (sub > 36) {
          b.vx *= 0.8;
          b.vy *= 0.8;
        }
      },
    },

    FlamethrowerBurst: {
      id: 'FlamethrowerBurst',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX - 240, ctx.playerY, 13, 0.12);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        if (ctx.timer > 20 && ctx.timer % 6 === 0) {
          const ang = b.rotation + ctx.rng.range(-0.14, 0.14);
          const v = fromAngle(ang, 12.5);
          ctx.projs.spawn({
            x: b.x + Math.cos(b.rotation) * 32,
            y: b.y + Math.sin(b.rotation) * 32,
            vx: v.x,
            vy: v.y,
            radius: 9,
            damage: 56,
            hostile: true,
            ttl: 95,
            color: 0x4ade80,
            shape: ProjShape.Orb,
          });
        }
        const ret = b.parts[0];
        if (ret?.alive && ctx.timer % 28 === 10) {
          fireRing(ctx, ret.x, ret.y, 10, 8.5, 56, 0xf43f5e, {
            angleOffset: ctx.timer * 0.05,
            shape: ProjShape.Diamond,
          });
          ctx.sfx('shoot');
        }
      },
    },

    Spin: {
      id: 'Spin',
      duration: 140,
      update: (b, ctx) => {
        const ang = ctx.timer * 0.065;
        hoverToward(b, ctx.playerX + Math.cos(ang) * 280, ctx.playerY + Math.sin(ang) * 220, 15, 0.15);
        b.rotation = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        if (ctx.timer % 16 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 3, 0.35, 10, 56, 0x4ade80, {
            shape: ProjShape.Orb,
          });
          const ret = b.parts[0];
          if (ret?.alive) {
            fireFan(ctx, ret.x, ret.y, ctx.playerX, ctx.playerY, 3, 0.35, 11.5, 56, 0xf43f5e, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    ChaoticFireAndDownwardLaser: {
      id: 'ChaoticFireAndDownwardLaser',
      duration: 150,
      update: (b, ctx) => {
        const ret = b.parts[0];
        hoverToward(b, ctx.playerX - 280, ctx.playerY - 120, 12, 0.1);
        if (ctx.timer === 12 && ret?.alive) {
          ctx.telegraphs.addRayLine(ret.x, ret.y, Math.PI / 2, 950, 0xf43f5e, 28, 7);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 40 && ret?.alive) {
          ctx.telegraphs.addBeam({
            x: ret.x,
            y: ret.y,
            angle: Math.PI / 2 - 0.55,
            length: 1100,
            width: 22,
            color: 0xf43f5e,
            coreColor: 0xffffff,
            damage: 68,
            duration: 85,
            angularVel: 0.013,
            tag: 'ret-beam',
          });
          ctx.sfx('laser');
          ctx.shake(7);
        }
        if (ctx.timer % 18 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 4, 0.7, 9, 58, 0x22c55e, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Homing,
            p0: 0.025,
            p1: 10.5,
          });
        }
      },
    },

    DownwardCharge: {
      id: 'DownwardCharge',
      duration: 125,
      update: (b, ctx) => {
        const sub = ctx.timer % 42;
        if (sub < 14) {
          hoverToward(b, ctx.playerX, ctx.playerY - 260, 22, 0.2);
          if (sub === 6) {
            ctx.telegraphs.addLine(b.x, b.y, b.x, ctx.arena.bottom, 0x4ade80, 10, 6);
          }
        } else if (sub === 14) {
          b.vx = 0;
          b.vy = 22;
          b.rotation = Math.PI / 2;
          ctx.sfx('roar');
        } else if (sub === 30) {
          fireRing(ctx, b.x, b.y, 10, 8, 56, 0x4ade80, { shape: ProjShape.Diamond });
          b.vy = -6;
        }
      },
    },

    ChargeRedirect: {
      id: 'ChargeRedirect',
      duration: 130,
      update: (b, ctx) => {
        const sub = ctx.timer % 65;
        if (sub === 0 || sub === 28) {
          b.ai[0] = angleTo(b.x, b.y, ctx.playerX + ctx.playerVx * 10, ctx.playerY + ctx.playerVy * 10);
          ctx.telegraphs.addRayLine(b.x, b.y, b.ai[0], 900, 0x4ade80, 14, 6);
          ctx.sfx('telegraph');
        } else if (sub === 14 || sub === 42) {
          const v = fromAngle(b.ai[0], 22);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[0];
          ctx.sfx('roar');
        } else {
          b.vx *= 0.96;
          b.vy *= 0.96;
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['twins'].maxHp);
    this.radius = 38;
    this.contactDamage = 64;
    this.x = -240;
    this.y = -200;
    this.parts = [
      {
        id: 'retinazer',
        x: 240,
        y: -200,
        vx: 0,
        vy: 0,
        radius: 38,
        hp: BOSS_MAP['twins'].maxHp,
        maxHp: BOSS_MAP['twins'].maxHp,
        damage: 62,
        color: 0xf43f5e,
        accentColor: 0xfef08a,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
    ];
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    const ret = this.parts[0];
    if (!ret?.alive) return;
    // Retinazer maintains mirror/high vantage opposite Spazmatism
    const ang = this.timer * 0.065 + Math.PI;
    const tx =
      this.attack === 'Spin'
        ? ctx.playerX + Math.cos(ang) * 280
        : ctx.playerX + 260;
    const ty =
      this.attack === 'Spin'
        ? ctx.playerY + Math.sin(ang) * 220
        : ctx.playerY - 210;
    ret.vx = lerp(ret.vx, (tx - ret.x) * 0.1, 0.14);
    ret.vy = lerp(ret.vy, (ty - ret.y) * 0.1, 0.14);
    ret.x += ret.vx;
    ret.y += ret.vy;
    ret.rotation = angleTo(ret.x, ret.y, ctx.playerX, ctx.playerY);

    // Anchor Retinazer's beam
    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'ret-beam') {
        beam.x = ret.x;
        beam.y = ret.y;
      }
    }
  }
}

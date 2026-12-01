import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';

export class SkeletronPrimeBoss extends Boss {
  readonly id = 'skeletron-prime' as const;
  readonly name = 'Skeletron Prime';
  readonly primaryColor = 0x38bdf8;
  readonly secondaryColor = 0xf43f5e;
  readonly visualShape = 'skull' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['GenericCannonAttacking', 'SynchronizedMeleeArmCharges', 'RocketRelease'],
    },
    {
      lifeRatio: 0.5,
      pattern: ['MetalBurst', 'LightningSupercharge', 'ReleaseTeslaMines', 'SynchronizedMeleeArmCharges'],
    },
    {
      lifeRatio: 0.4,
      pattern: ['LightningSupercharge', 'ReleaseTeslaMines', 'MetalBurst', 'RocketRelease'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    GenericCannonAttacking: {
      id: 'GenericCannonAttacking',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 210, 10, 0.09);
        if (ctx.timer % 24 === 10) {
          for (const arm of b.parts) {
            if (!arm.alive) continue;
            fireFan(ctx, arm.x, arm.y, ctx.playerX, ctx.playerY, 2, 0.2, 11, 58, arm.color, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    SynchronizedMeleeArmCharges: {
      id: 'SynchronizedMeleeArmCharges',
      duration: 145,
      onStart: (_b, ctx) => ctx.sfx('roar'),
      update: (b, ctx) => {
        b.rotation += 0.35;
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        const v = fromAngle(ang, 8.6 + b.phase * 1.3);
        b.vx = lerp(b.vx, v.x, 0.08);
        b.vy = lerp(b.vy, v.y, 0.08);
        if (ctx.timer % 22 === 0) {
          fireRing(ctx, b.x, b.y, 8 + b.phase * 2, 8.5, 60, 0x38bdf8, {
            angleOffset: b.rotation,
            shape: ProjShape.Diamond,
          });
        }
      },
    },

    RocketRelease: {
      id: 'RocketRelease',
      duration: 125,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 230, 10, 0.1);
        b.rotation = 0;
        if (ctx.timer % 26 === 8) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5, 1.1, 7.5, 62, 0xf97316, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.ExplodeRing,
            p0: 6,
            p1: 7.5,
            ttl: 70,
          });
          ctx.sfx('shoot');
        }
      },
    },

    MetalBurst: {
      id: 'MetalBurst',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.sin(ctx.timer * 0.05) * 260, ctx.playerY - 200, 12, 0.1);
        if (ctx.timer % 20 === 0) {
          fireRing(ctx, b.x, b.y, 14, 9, 60, 0x94a3b8, {
            angleOffset: ctx.timer * 0.07,
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 17,
          });
          ctx.sfx('shoot');
        }
      },
    },

    LightningSupercharge: {
      id: 'LightningSupercharge',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, 0, -200, 12, 0.1);
        if (ctx.timer === 15) {
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            ctx.telegraphs.addRayLine(b.x, b.y, ang, 1100, 0x38bdf8, 30, 6);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 45) {
          ctx.sfx('laser');
          ctx.shake(9);
          for (let i = 0; i < 6; i++) {
            ctx.telegraphs.addBeam({
              x: b.x,
              y: b.y,
              angle: (i / 6) * Math.PI * 2,
              length: 1100,
              width: 20,
              color: 0x38bdf8,
              coreColor: 0xffffff,
              damage: 72,
              duration: 85,
              angularVel: 0.012,
              tag: 'prime-beam',
            });
          }
        }
      },
    },

    ReleaseTeslaMines: {
      id: 'ReleaseTeslaMines',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 200, 10, 0.1);
        if (ctx.timer % 28 === 10) {
          for (let i = 0; i < 4; i++) {
            const tx = ctx.rng.range(ctx.arena.left + 80, ctx.arena.right - 80);
            const ty = ctx.rng.range(ctx.arena.top + 80, ctx.arena.bottom - 80);
            ctx.telegraphs.addRing(tx, ty, 38, 0x38bdf8, 36, 3);
            ctx.projs.spawn({
              x: tx,
              y: ty,
              vx: 0,
              vy: 0,
              radius: 10,
              damage: 64,
              hostile: true,
              ttl: 44,
              color: 0x38bdf8,
              shape: ProjShape.Star,
              behavior: ProjBehavior.ExplodeRing,
              p0: 8,
              p1: 8.5,
            });
          }
          ctx.sfx('telegraph');
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['skeletron-prime'].maxHp);
    this.radius = 42;
    this.contactDamage = 70;
    this.x = 0;
    this.y = -210;
    const armConfigs = [
      { id: 'prime-cannon', ox: -155, oy: -40, color: 0xf97316 },
      { id: 'prime-laser', ox: 155, oy: -40, color: 0xf43f5e },
      { id: 'prime-saw', ox: -140, oy: 95, color: 0x94a3b8 },
      { id: 'prime-vice', ox: 140, oy: 95, color: 0x38bdf8 },
    ];
    this.parts = armConfigs.map((c) => ({
      id: c.id,
      x: c.ox,
      y: this.y + c.oy,
      vx: 0,
      vy: 0,
      radius: 24,
      hp: 3400,
      maxHp: 3400,
      damage: 56,
      color: c.color,
      accentColor: 0xe2e8f0,
      shape: 'cannon',
      rotation: 0,
      alive: true,
      sharedHp: true,
      ai0: c.ox,
      ai1: c.oy,
    }));
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    const t = this.timer * 0.08;
    for (let i = 0; i < this.parts.length; i++) {
      const a = this.parts[i];
      if (!a.alive) continue;
      const tx = this.x + (a.ai0 ?? 0) + Math.cos(t + i * 1.5) * 36;
      const ty = this.y + (a.ai1 ?? 0) + Math.sin(t + i * 1.5) * 36;
      a.x = lerp(a.x, tx, 0.18);
      a.y = lerp(a.y, ty, 0.18);
      a.rotation = angleTo(a.x, a.y, ctx.playerX, ctx.playerY);
    }
    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'prime-beam') {
        beam.x = this.x;
        beam.y = this.y;
      }
    }
  }
}

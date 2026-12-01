import { angleTo, fromAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward, runTelegraphedDash } from './framework/patterns';

export class ProvidenceBoss extends Boss {
  readonly id = 'providence' as const;
  readonly name = 'Providence';
  readonly primaryColor = 0xfbbf24;
  readonly secondaryColor = 0xf97316;
  readonly visualShape = 'goddess' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      label: 'Fire Form',
      pattern: [
        'FireEnergyCharge',
        'CinderAndBombBarrages',
        'AcceleratingCrystalFan',
        'SpiralOfExplodingHolyBombs',
      ],
    },
    {
      lifeRatio: 0.7,
      label: 'Holy Magic Form',
      onEnter: 'EnterHolyMagicForm',
      pattern: [
        'RockMagicRitual',
        'DogmaLaserBursts',
        'AcceleratingCrystalFan',
        'FireEnergyCharge',
      ],
    },
    {
      lifeRatio: 0.35,
      label: 'Light Form',
      onEnter: 'EnterLightForm',
      pattern: ['FinalPhaseRadianceBursts', 'DogmaLaserBursts', 'SpiralOfExplodingHolyBombs'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    FireEnergyCharge: {
      id: 'FireEnergyCharge',
      duration: 132,
      update: (b, ctx) => {
        const sub = ctx.timer % 44;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 15,
          dashTicks: 24,
          dashSpeed: 22 + b.phase * 2,
          color: 0xfbbf24,
          trailColor: 0xf97316,
          onDashTick: () => {
            if (sub % 6 === 0) {
              fireRing(ctx, b.x, b.y, 4, 6.5, 86, 0xfbbf24, {
                angleOffset: b.rotation,
                shape: ProjShape.Diamond,
              });
            }
          },
        });
      },
    },

    CinderAndBombBarrages: {
      id: 'CinderAndBombBarrages',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 220, 10, 0.08);
        // Beat-synced bursts!
        if (ctx.beatJustFired || ctx.timer % 25 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5 + b.phase, 0.8, 10.5, 86, 0xf97316, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 18,
          });
          ctx.sfx('shoot');
        }
      },
    },

    AcceleratingCrystalFan: {
      id: 'AcceleratingCrystalFan',
      duration: 140,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.sin(ctx.timer * 0.05) * 300, -170, 11, 0.09);
        if (ctx.timer % 22 === 6) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 7, 1.25, 5.5, 88, 0xfef08a, {
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.035,
            p1: 20,
          });
          ctx.sfx('shoot');
        }
      },
    },

    SpiralOfExplodingHolyBombs: {
      id: 'SpiralOfExplodingHolyBombs',
      duration: 155,
      update: (b, ctx) => {
        hoverToward(b, 0, -110, 10, 0.08);
        if (ctx.timer % 18 === 0) {
          const ang = ctx.timer * 0.12;
          const v = fromAngle(ang, 6.5);
          ctx.projs.spawn({
            x: b.x,
            y: b.y,
            vx: v.x,
            vy: v.y,
            radius: 13,
            damage: 90,
            hostile: true,
            ttl: 58,
            color: 0xfbbf24,
            shape: ProjShape.Star,
            behavior: ProjBehavior.ExplodeRing,
            p0: 8,
            p1: 9.5,
          });
          ctx.sfx('shoot');
        }
      },
    },

    EnterHolyMagicForm: {
      id: 'EnterHolyMagicForm',
      duration: 75,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.banner('Providence — Holy Magic Form', '#fbbf24');
        ctx.particles.burst(b.x, b.y, 0xfef08a, 34, 10, 6);
        fireRing(ctx, b.x, b.y, 18, 9, 86, 0xfbbf24, { shape: ProjShape.Star });
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -160, 12, 0.1);
        if (ctx.timer >= 70) b.invulnerable = false;
      },
    },

    RockMagicRitual: {
      id: 'RockMagicRitual',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, 0, -150, 9, 0.08);
        if (ctx.timer % 20 === 0) {
          const count = 8;
          const base = ctx.timer * 0.04;
          for (let i = 0; i < count; i++) {
            const a = base + (i / count) * Math.PI * 2;
            const sx = ctx.playerX + Math.cos(a) * 380;
            const sy = ctx.playerY + Math.sin(a) * 280;
            const v = fromAngle(a + Math.PI, 8);
            ctx.projs.spawn({
              x: sx,
              y: sy,
              vx: v.x,
              vy: v.y,
              radius: 9,
              damage: 90,
              hostile: true,
              ttl: 120,
              color: 0xf97316,
              shape: ProjShape.Diamond,
            });
          }
          ctx.sfx('telegraph');
        }
      },
    },

    DogmaLaserBursts: {
      id: 'DogmaLaserBursts',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, -120, 10, 0.1);
        if (ctx.timer === 15) {
          const base = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.ai[0] = base;
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addRayLine(b.x, b.y, base + (i * Math.PI) / 2, 1200, 0xfef08a, 30, 8);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 45) {
          ctx.sfx('laser');
          ctx.shake(10);
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addBeam({
              x: b.x,
              y: b.y,
              angle: b.ai[0] + (i * Math.PI) / 2,
              length: 1200,
              width: 26,
              color: 0xfbbf24,
              coreColor: 0xffffff,
              damage: 102,
              duration: 98,
              angularVel: 0.0145,
              tag: 'prov-beam',
            });
          }
        }
        if (ctx.timer > 45 && ctx.beatJustFired) {
          fireRing(ctx, b.x, b.y, 12, 8.5, 88, 0xf97316, { shape: ProjShape.Orb });
        }
      },
    },

    EnterLightForm: {
      id: 'EnterLightForm',
      duration: 75,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.banner('Providence — Radiance Form', '#fef08a');
        ctx.particles.burst(b.x, b.y, 0xffffff, 38, 11, 7);
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 12, 0.1);
        if (ctx.timer >= 70) b.invulnerable = false;
      },
    },

    FinalPhaseRadianceBursts: {
      id: 'FinalPhaseRadianceBursts',
      duration: 160,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX * 0.45, -130, 11, 0.09);
        if (ctx.beatJustFired || ctx.timer % 20 === 0) {
          fireRing(ctx, b.x, b.y, 16, 9.5, 92, 0xfef08a, {
            angleOffset: ctx.timer * 0.07,
            shape: ProjShape.Star,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 18,
          });
          ctx.sfx('shoot');
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['providence'].maxHp);
    this.radius = 48;
    this.contactDamage = 88;
    this.x = 0;
    this.y = -200;
    this.arenaHazard = {
      kind: 'profaned-boundary',
      damagePerHit: 85,
      color: 0xfbbf24,
    };
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'prov-beam') {
        beam.x = this.x;
        beam.y = this.y;
      }
    }
  }
}

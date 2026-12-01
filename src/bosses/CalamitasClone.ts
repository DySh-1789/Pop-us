import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward, runTelegraphedDash } from './framework/patterns';

export class CalamitasCloneBoss extends Boss {
  readonly id = 'calamitas-clone' as const;
  readonly name = 'Calamitas Clone';
  readonly primaryColor = 0xdc2626;
  readonly secondaryColor = 0xfca5a5;
  readonly visualShape = 'witch' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['WandFireballs', 'ShadowTeleports', 'FireburstDashes', 'ConvergingBookEnergy'],
    },
    {
      lifeRatio: 0.55,
      onEnter: 'BrothersPhase',
      pattern: ['FireSlashes', 'FireburstDashes', 'ConvergingBookEnergy', 'WandFireballs'],
    },
    {
      lifeRatio: 0.2,
      pattern: ['RisingBrimstoneFireBursts', 'FireSlashes', 'ShadowTeleports'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    WandFireballs: {
      id: 'WandFireballs',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + Math.cos(ctx.timer * 0.05) * 280, ctx.playerY - 140, 12, 0.1);
        if (ctx.timer % 20 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 4 + b.phase, 0.6, 10.5, 62, 0xef4444, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 16,
          });
          ctx.sfx('shoot');
        }
      },
    },

    ShadowTeleports: {
      id: 'ShadowTeleports',
      duration: 135,
      update: (b, ctx) => {
        const sub = ctx.timer % 45;
        if (sub === 0) {
          const ang = ctx.rng.range(0, Math.PI * 2);
          b.ai[0] = ctx.playerX + Math.cos(ang) * 300;
          b.ai[1] = Math.max(ctx.arena.top + 80, Math.min(ctx.arena.bottom - 80, ctx.playerY + Math.sin(ang) * 200));
          ctx.telegraphs.addPortal(b.ai[0], b.ai[1], 44, 0xdc2626, 18);
          ctx.sfx('telegraph');
        } else if (sub === 18) {
          b.x = b.ai[0];
          b.y = b.ai[1];
          b.vx = 0;
          b.vy = 0;
          fireRing(ctx, b.x, b.y, 12 + b.phase * 2, 8.5, 62, 0xef4444, { shape: ProjShape.Diamond });
          ctx.particles.burst(b.x, b.y, 0xdc2626, 18, 7, 5);
          ctx.sfx('shoot');
        }
      },
    },

    ConvergingBookEnergy: {
      id: 'ConvergingBookEnergy',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 210, 10, 0.08);
        if (ctx.timer % 34 === 12) {
          const count = 10 + b.phase * 2;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2;
            const sx = ctx.playerX + Math.cos(ang) * 420;
            const sy = ctx.playerY + Math.sin(ang) * 340;
            const v = fromAngle(ang + Math.PI, 6.8);
            ctx.projs.spawn({
              x: sx,
              y: sy,
              vx: v.x,
              vy: v.y,
              radius: 8,
              damage: 62,
              hostile: true,
              ttl: 135,
              color: 0xf43f5e,
              shape: ProjShape.Star,
            });
          }
          ctx.sfx('telegraph');
        }
      },
    },

    FireburstDashes: {
      id: 'FireburstDashes',
      duration: 132,
      update: (b, ctx) => {
        const sub = ctx.timer % 44;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 16,
          dashTicks: 24,
          dashSpeed: 21 + b.phase * 2,
          color: 0xef4444,
          onDashTick: () => {
            if (sub % 6 === 0) {
              fireRing(ctx, b.x, b.y, 4, 6.5, 60, 0xf97316, { angleOffset: b.rotation, shape: ProjShape.Orb });
            }
          },
        });
      },
    },

    BrothersPhase: {
      id: 'BrothersPhase',
      duration: 180,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Cataclysm & Catastrophe', '#ef4444');
        b.parts = [
          {
            id: 'cataclysm',
            x: ctx.arena.left + 120,
            y: ctx.playerY,
            vx: 0,
            vy: 0,
            radius: 30,
            hp: 3600,
            maxHp: 3600,
            damage: 64,
            color: 0xf97316,
            accentColor: 0xfef08a,
            shape: 'blade',
            rotation: 0,
            alive: true,
            ai0: -1,
          },
          {
            id: 'catastrophe',
            x: ctx.arena.right - 120,
            y: ctx.playerY,
            vx: 0,
            vy: 0,
            radius: 30,
            hp: 3600,
            maxHp: 3600,
            damage: 64,
            color: 0xef4444,
            accentColor: 0xfca5a5,
            shape: 'blade',
            rotation: Math.PI,
            alive: true,
            ai0: 1,
          },
        ];
      },
      update: (b, ctx) => {
        hoverToward(b, 0, ctx.arena.top + 100, 10, 0.1);
        const anyAlive = b.parts.some((p) => p.alive);
        if (!anyAlive || ctx.timer >= 175) {
          b.invulnerable = false;
          ctx.next();
        }
      },
    },

    FireSlashes: {
      id: 'FireSlashes',
      duration: 140,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + (b.x < ctx.playerX ? -260 : 260), ctx.playerY, 12, 0.1);
        if (ctx.timer % 24 === 8) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          for (let i = -2; i <= 2; i++) {
            const v = fromAngle(ang + i * 0.16, 12.5);
            ctx.projs.spawn({
              x: b.x,
              y: b.y,
              vx: v.x,
              vy: v.y,
              radius: 9,
              damage: 64,
              hostile: true,
              ttl: 170,
              color: 0xdc2626,
              shape: ProjShape.Slash,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    RisingBrimstoneFireBursts: {
      id: 'RisingBrimstoneFireBursts',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, 0, -180, 10, 0.1);
        if (ctx.timer % 10 === 0) {
          const x = ctx.rng.range(ctx.arena.left + 30, ctx.arena.right - 30);
          ctx.projs.spawn({
            x,
            y: ctx.arena.bottom + 10,
            vx: ctx.rng.range(-1.2, 1.2),
            vy: -9.5,
            radius: 9,
            damage: 66,
            hostile: true,
            ttl: 170,
            color: 0xef4444,
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.02,
            p1: 16,
          });
        }
        if (ctx.timer % 38 === 18) {
          fireRing(ctx, b.x, b.y, 16, 8, 64, 0xfca5a5, { shape: ProjShape.Diamond });
          ctx.sfx('roar');
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['calamitas-clone'].maxHp);
    this.radius = 36;
    this.contactDamage = 68;
    this.x = 0;
    this.y = -200;
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    for (const br of this.parts) {
      if (!br.alive) continue;
      br.ai1 = (br.ai1 ?? 0) + 1;
      const side = br.ai0 ?? 1;
      const tx = ctx.playerX + side * 320;
      const ty = ctx.playerY + Math.sin(br.ai1 * 0.08) * 140;
      br.x = lerp(br.x, tx, 0.1);
      br.y = lerp(br.y, ty, 0.1);
      br.rotation = angleTo(br.x, br.y, ctx.playerX, ctx.playerY);
      if (br.ai1 % 38 === 0) {
        fireFan(ctx, br.x, br.y, ctx.playerX, ctx.playerY, 3, 0.35, 10.5, 60, br.color, {
          shape: ProjShape.Slash,
        });
      }
    }
  }
}

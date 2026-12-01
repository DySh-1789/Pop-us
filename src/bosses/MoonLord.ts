import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';

export class MoonLordBoss extends Boss {
  readonly id = 'moon-lord' as const;
  readonly name = 'Moon Lord';
  readonly primaryColor = 0x2dd4bf;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'moonlord' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['PhantasmalSphereHandWaves', 'PhantasmalBoltEyeBursts', 'PhantasmalDeathrays'],
    },
    {
      lifeRatio: 0.65,
      pattern: ['PhantasmalSpin', 'PhantasmalDeathrays', 'ExplodingConstellations', 'PhantasmalSphereHandWaves'],
    },
    {
      lifeRatio: 0.333,
      pattern: ['VoidAccretionDisk', 'PhantasmalDeathrays', 'ExplodingConstellations', 'PhantasmalSpin'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    PhantasmalSphereHandWaves: {
      id: 'PhantasmalSphereHandWaves',
      duration: 140,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX * 0.4, -180, 7, 0.06);
        if (ctx.timer % 24 === 8) {
          for (const p of b.parts) {
            if (!p.alive) continue;
            fireFan(ctx, p.x, p.y, ctx.playerX, ctx.playerY, 3 + b.phase, 0.55, 10.5, 76, 0x2dd4bf, {
              shape: ProjShape.Orb,
              behavior: ProjBehavior.Accelerate,
              p0: 1.02,
              p1: 18,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    PhantasmalBoltEyeBursts: {
      id: 'PhantasmalBoltEyeBursts',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX * 0.3, -170, 7, 0.06);
        if (ctx.timer % 18 === 6) {
          fireFan(ctx, b.x, b.y - 60, ctx.playerX, ctx.playerY, 5, 0.85, 12, 74, 0x5eead4, {
            shape: ProjShape.Bolt,
          });
          ctx.sfx('shoot');
        }
      },
    },

    PhantasmalDeathrays: {
      id: 'PhantasmalDeathrays',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, -190, 8, 0.08);
        if (ctx.timer === 15) {
          const ang = angleTo(b.x, b.y - 60, ctx.playerX, ctx.playerY);
          b.ai[0] = ang - 0.7;
          ctx.telegraphs.addRayLine(b.x, b.y - 60, b.ai[0], 1300, 0x2dd4bf, 34, 9);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 49) {
          ctx.sfx('laser');
          ctx.shake(11);
          ctx.telegraphs.addBeam({
            x: b.x,
            y: b.y - 60,
            angle: b.ai[0],
            length: 1300,
            width: 30,
            color: 0x2dd4bf,
            coreColor: 0xffffff,
            damage: 92,
            duration: 95,
            angularVel: 0.0155,
            tag: 'ml-head-beam',
          });
        }
        if (ctx.timer > 50 && ctx.timer % 28 === 0) {
          fireRing(ctx, b.x, b.y, 10, 7.5, 72, 0x99f6e4, { shape: ProjShape.Star });
        }
      },
    },

    PhantasmalSpin: {
      id: 'PhantasmalSpin',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 8, 0.08);
        if (ctx.timer % 10 === 0) {
          fireRing(ctx, b.x, b.y, 6 + b.phase * 2, 9, 76, 0x2dd4bf, {
            angleOffset: ctx.timer * 0.08,
            shape: ProjShape.Diamond,
          });
        }
      },
    },

    ExplodingConstellations: {
      id: 'ExplodingConstellations',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX * 0.35, -180, 7, 0.06);
        if (ctx.timer % 32 === 10) {
          for (let i = 0; i < 3; i++) {
            const sx = ctx.rng.range(ctx.arena.left + 100, ctx.arena.right - 100);
            const sy = ctx.rng.range(ctx.arena.top + 80, ctx.arena.bottom - 100);
            ctx.telegraphs.addRing(sx, sy, 46, 0x5eead4, 34, 3);
            ctx.projs.spawn({
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              radius: 12,
              damage: 78,
              hostile: true,
              ttl: 40,
              color: 0x2dd4bf,
              shape: ProjShape.Star,
              behavior: ProjBehavior.ExplodeRing,
              p0: 8,
              p1: 9.5,
            });
          }
          ctx.sfx('telegraph');
        }
      },
    },

    VoidAccretionDisk: {
      id: 'VoidAccretionDisk',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, -40, 9, 0.08);
        if (ctx.timer % 8 === 0) {
          const ang = ctx.timer * 0.14;
          for (let arm = 0; arm < 3; arm++) {
            const a = ang + (arm * Math.PI * 2) / 3;
            const v = fromAngle(a, 8.5);
            ctx.projs.spawn({
              x: b.x,
              y: b.y,
              vx: v.x,
              vy: v.y,
              radius: 8,
              damage: 78,
              hostile: true,
              ttl: 200,
              color: arm === 0 ? 0xfef08a : 0x2dd4bf,
              shape: ProjShape.Orb,
              behavior: ProjBehavior.SpinOrbit,
              p0: 0.015,
            });
          }
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['moon-lord'].maxHp);
    this.radius = 52;
    this.contactDamage = 78;
    this.x = 0;
    this.y = -180;
    this.parts = [
      {
        id: 'ml-hand-left',
        x: -220,
        y: -110,
        vx: 0,
        vy: 0,
        radius: 34,
        hp: 12000,
        maxHp: 12000,
        damage: 70,
        color: 0x2dd4bf,
        accentColor: 0xfef08a,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
      {
        id: 'ml-hand-right',
        x: 220,
        y: -110,
        vx: 0,
        vy: 0,
        radius: 34,
        hp: 12000,
        maxHp: 12000,
        damage: 70,
        color: 0x2dd4bf,
        accentColor: 0xfef08a,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
    ];
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    const t = this.timer * 0.05;
    for (let i = 0; i < this.parts.length; i++) {
      const h = this.parts[i];
      if (!h.alive) continue;
      const side = i === 0 ? -1 : 1;
      h.x = lerp(h.x, this.x + side * 235 + Math.cos(t + i) * 35, 0.12);
      h.y = lerp(h.y, this.y + 40 + Math.sin(t * 1.3 + i) * 40, 0.12);
      h.rotation = angleTo(h.x, h.y, ctx.playerX, ctx.playerY);
    }
    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'ml-head-beam') {
        beam.x = this.x;
        beam.y = this.y - 60;
      }
    }
  }
}

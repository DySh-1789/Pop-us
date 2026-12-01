import { angleTo, fromAngle, lerpAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, spawnLaserGrid } from './framework/patterns';
import { WormChain } from './framework/Worm';

export class DestroyerBoss extends Boss {
  readonly id = 'destroyer' as const;
  readonly name = 'The Destroyer';
  readonly primaryColor = 0xef4444;
  readonly secondaryColor = 0x94a3b8;
  readonly visualShape = 'worm' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['RegularCharge', 'LaserWalls', 'ProbeBombing'],
    },
    {
      lifeRatio: 0.825,
      pattern: ['LaserWalls', 'DiveBombing', 'EnergyBlasts', 'ProbeBombing'],
    },
    {
      lifeRatio: 0.45,
      pattern: ['LaserSpin', 'DiveBombing', 'LaserWalls', 'EnergyBlasts'],
    },
    {
      lifeRatio: 0.2,
      pattern: ['LaserSpin', 'LaserWalls', 'DiveBombing'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    RegularCharge: {
      id: 'RegularCharge',
      duration: 150,
      update: (b, ctx) => {
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        b.rotation = lerpAngle(b.rotation, ang, 0.055);
        const spd = 12 + b.phase * 1.4;
        b.vx = Math.cos(b.rotation) * spd;
        b.vy = Math.sin(b.rotation) * spd;
        // Segments shoot red lasers
        if (ctx.timer % 28 === 10 && b.worm) {
          for (let i = 4; i < b.worm.segments.length; i += 6) {
            const seg = b.worm.segments[i];
            fireFan(ctx, seg.x, seg.y, ctx.playerX, ctx.playerY, 1, 0, 10.5, 58, 0xef4444, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    LaserWalls: {
      id: 'LaserWalls',
      duration: 135,
      update: (b, ctx) => {
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY - 260);
        b.rotation = lerpAngle(b.rotation, ang, 0.06);
        b.vx = Math.cos(b.rotation) * 10;
        b.vy = Math.sin(b.rotation) * 10;

        if (ctx.timer === 10) {
          spawnLaserGrid(ctx, b.phase >= 2 ? 'cross' : 'horizontal', 4 + Math.min(2, b.phase), 0xef4444, 34, 0, 68);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 44) {
          spawnLaserGrid(ctx, b.phase >= 2 ? 'cross' : 'horizontal', 4 + Math.min(2, b.phase), 0xef4444, 0, 48, 68);
          ctx.sfx('laser');
          ctx.shake(8);
        }
      },
    },

    ProbeBombing: {
      id: 'ProbeBombing',
      duration: 135,
      onStart: (b, ctx) => {
        ctx.sfx('roar');
        const alive = b.parts.filter((p) => p.alive).length;
        const count = Math.max(0, 3 - alive);
        for (let i = 0; i < count; i++) {
          b.parts.push({
            id: `probe-${ctx.rng.int(1, 99999)}`,
            x: b.x + ctx.rng.range(-120, 120),
            y: b.y + ctx.rng.range(-120, 120),
            vx: 0,
            vy: 0,
            radius: 16,
            hp: 450,
            maxHp: 450,
            damage: 45,
            color: 0xf87171,
            accentColor: 0xe2e8f0,
            shape: 'circle',
            rotation: 0,
            alive: true,
            ai0: i * 25,
          });
        }
      },
      update: (b, ctx) => {
        const orbit = ctx.timer * 0.045;
        const tx = ctx.playerX + Math.cos(orbit) * 320;
        const ty = ctx.playerY + Math.sin(orbit) * 240;
        b.rotation = lerpAngle(b.rotation, angleTo(b.x, b.y, tx, ty), 0.09);
        b.vx = Math.cos(b.rotation) * 11;
        b.vy = Math.sin(b.rotation) * 11;
      },
    },

    DiveBombing: {
      id: 'DiveBombing',
      duration: 140,
      update: (b, ctx) => {
        const sub = ctx.timer % 70;
        if (sub === 0) {
          b.ai[0] = angleTo(b.x, b.y, ctx.playerX + ctx.playerVx * 10, ctx.playerY + ctx.playerVy * 10);
          ctx.telegraphs.addRayLine(b.x, b.y, b.ai[0], 1100, 0xef4444, 22, 7);
          ctx.sfx('telegraph');
        } else if (sub === 22) {
          const v = fromAngle(b.ai[0], 20 + b.phase * 1.8);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[0];
          ctx.sfx('roar');
          ctx.shake(6);
        } else if (sub > 22 && sub % 8 === 0) {
          fireRing(ctx, b.x, b.y, 4, 7.5, 58, 0xf87171, { angleOffset: b.rotation, shape: ProjShape.Diamond });
        }
      },
    },

    EnergyBlasts: {
      id: 'EnergyBlasts',
      duration: 120,
      update: (b, ctx) => {
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        b.rotation = lerpAngle(b.rotation, ang, 0.05);
        b.vx = Math.cos(b.rotation) * 10;
        b.vy = Math.sin(b.rotation) * 10;
        if (ctx.timer % 25 === 10) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5, 0.8, 9.5, 60, 0xef4444, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.025,
            p1: 18,
          });
          ctx.sfx('shoot');
        }
      },
    },

    LaserSpin: {
      id: 'LaserSpin',
      duration: 150,
      onStart: (_b, ctx) => {
        ctx.sfx('laser');
        for (let i = 0; i < 4; i++) {
          ctx.telegraphs.addBeam({
            x: 0,
            y: 0,
            angle: (i * Math.PI) / 2,
            length: 900,
            width: 18,
            color: 0xef4444,
            coreColor: 0xfef2f2,
            damage: 66,
            duration: 115,
            angularVel: 0.015,
          });
        }
      },
      update: (b, ctx) => {
        const orbit = ctx.timer * 0.06;
        const tx = Math.cos(orbit) * 360;
        const ty = Math.sin(orbit) * 260;
        b.rotation = lerpAngle(b.rotation, angleTo(b.x, b.y, tx, ty), 0.12);
        b.vx = Math.cos(b.rotation) * 13;
        b.vy = Math.sin(b.rotation) * 13;
      },
    },
  };

  constructor() {
    super(BOSS_MAP['destroyer'].maxHp);
    this.radius = 28;
    this.contactDamage = 68;
    this.x = -420;
    this.y = -200;
    this.worm = new WormChain(32, 22, 25, 0x475569, 0xef4444, this.x, this.y);
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.ai0 = (p.ai0 ?? 0) + 1;
      const ang = p.ai0 * 0.04;
      const tx = ctx.playerX + Math.cos(ang) * 250;
      const ty = ctx.playerY + Math.sin(ang) * 180;
      p.x += (tx - p.x) * 0.06;
      p.y += (ty - p.y) * 0.06;
      if (p.ai0 % 70 === 0) {
        fireFan(ctx, p.x, p.y, ctx.playerX, ctx.playerY, 2, 0.25, 9, 52, 0xf87171, {
          shape: ProjShape.Bolt,
        });
      }
    }
  }
}

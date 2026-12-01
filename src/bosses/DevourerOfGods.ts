import { angleTo, fromAngle, lerp, lerpAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireRing, spawnLaserGrid } from './framework/patterns';
import { WormChain } from './framework/Worm';

export class DevourerOfGodsBoss extends Boss {
  readonly id = 'devourer-of-gods' as const;
  readonly name = 'Devourer of Gods';
  readonly primaryColor = 0xd946ef;
  readonly secondaryColor = 0x38bdf8;
  readonly visualShape = 'worm' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      label: 'Phase 1',
      pattern: ['CosmicCharge', 'CircularLaserBurst'],
    },
    {
      lifeRatio: 0.8,
      label: 'Phase 2 — Reality Tear',
      onEnter: 'Phase2Portal',
      pattern: ['PerpendicularPortal', 'LaserWalls', 'ChargeGates', 'CircularLaserBurst'],
    },
    {
      lifeRatio: 0.2,
      label: 'Final — Antimatter',
      onEnter: 'AntimatterRoar',
      pattern: ['ChargeGates', 'LaserWalls', 'PerpendicularPortal'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    CosmicCharge: {
      id: 'CosmicCharge',
      duration: 150,
      update: (b, ctx) => {
        const sub = ctx.timer % 50;
        if (sub === 0) {
          const ang = angleTo(b.x, b.y, ctx.playerX + ctx.playerVx * 10, ctx.playerY + ctx.playerVy * 10);
          b.ai[0] = ang;
          ctx.telegraphs.addRayLine(b.x, b.y, ang, 1100, 0xd946ef, 18, 7);
          ctx.sfx('telegraph');
        } else if (sub < 18) {
          b.rotation = lerpAngle(b.rotation, b.ai[0], 0.16);
          b.vx = Math.cos(b.rotation) * 9;
          b.vy = Math.sin(b.rotation) * 9;
        } else if (sub === 18) {
          const v = fromAngle(b.ai[0], 25 + b.phase * 2.5);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[0];
          ctx.sfx('roar');
          ctx.shake(6);
        } else {
          // Slight rhythmic tracking — Infernum DoG dash rhythm!
          const desired = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.rotation = lerpAngle(b.rotation, desired, 0.035);
          const spd = Math.hypot(b.vx, b.vy) * 0.992;
          b.vx = Math.cos(b.rotation) * spd;
          b.vy = Math.sin(b.rotation) * spd;
        }
      },
    },

    Phase2Portal: {
      id: 'Phase2Portal',
      duration: 85,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('A GOD DOES NOT FEAR DEATH!', '#d946ef');
        ctx.telegraphs.addPortal(0, -180, 90, 0xd946ef, 65);
        ctx.particles.burst(b.x, b.y, 0xd946ef, 36, 12, 7);
      },
      update: (b, ctx) => {
        b.alpha = ctx.timer < 35 ? lerp(1, 0.15, ctx.timer / 35) : lerp(0.15, 1, (ctx.timer - 35) / 45);
        if (ctx.timer === 35) {
          b.x = 0;
          b.y = -180;
          b.worm?.teleportAll(b.x, b.y, Math.PI / 2);
          ctx.shake(12);
          fireRing(ctx, b.x, b.y, 20, 10, 102, 0x38bdf8, { shape: ProjShape.Diamond });
        }
        if (ctx.timer >= 80) {
          b.alpha = 1;
          b.invulnerable = false;
        }
      },
    },

    AntimatterRoar: {
      id: 'AntimatterRoar',
      duration: 60,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('IT IS NOT OVER YET!', '#38bdf8');
        ctx.shake(14);
        fireRing(ctx, b.x, b.y, 24, 11, 110, 0xf472b6, { shape: ProjShape.Star });
      },
      update: (b, ctx) => {
        b.vx *= 0.9;
        b.vy *= 0.9;
        if (ctx.timer >= 55) b.invulnerable = false;
      },
    },

    PerpendicularPortal: {
      id: 'PerpendicularPortal',
      duration: 155,
      update: (b, ctx) => {
        const sub = ctx.timer % 52;
        if (sub === 0) {
          // Tear a portal perpendicular to player movement!
          const side = ctx.rng.chance(0.5) ? -1 : 1;
          const px = Math.max(ctx.arena.left + 80, Math.min(ctx.arena.right - 80, ctx.playerX + side * 420));
          const py = Math.max(ctx.arena.top + 80, Math.min(ctx.arena.bottom - 80, ctx.playerY + ctx.rng.range(-120, 120)));
          b.ai[0] = px;
          b.ai[1] = py;
          b.ai[2] = angleTo(px, py, ctx.playerX, ctx.playerY);
          ctx.telegraphs.addPortal(px, py, 64, 0xd946ef, 22);
          ctx.telegraphs.addRayLine(px, py, b.ai[2], 1200, 0x38bdf8, 22, 7);
          ctx.sfx('telegraph');
        } else if (sub < 20) {
          b.alpha = lerp(b.alpha, 0.2, 0.2);
        } else if (sub === 20) {
          b.x = b.ai[0];
          b.y = b.ai[1];
          b.rotation = b.ai[2];
          b.alpha = 1;
          b.worm?.teleportAll(b.x, b.y, b.rotation);
          const v = fromAngle(b.rotation, 28 + b.phase * 2.5);
          b.vx = v.x;
          b.vy = v.y;
          ctx.sfx('roar');
          ctx.shake(7);
        } else {
          b.alpha = 1;
          if (sub % 10 === 0) {
            fireRing(ctx, b.x, b.y, 4, 8, 102, 0x38bdf8, {
              angleOffset: b.rotation + Math.PI / 4,
              shape: ProjShape.Diamond,
            });
          }
        }
      },
    },

    LaserWalls: {
      id: 'LaserWalls',
      duration: 150,
      update: (b, ctx) => {
        // Orbit around edges while firing full-arena Infernum laser grids!
        const orbit = ctx.timer * 0.055;
        const tx = Math.cos(orbit) * 480;
        const ty = Math.sin(orbit) * 320;
        b.rotation = lerpAngle(b.rotation, angleTo(b.x, b.y, tx, ty), 0.14);
        b.vx = Math.cos(b.rotation) * 16;
        b.vy = Math.sin(b.rotation) * 16;

        if (ctx.timer === 12 || ctx.timer === 78) {
          const offset = ctx.timer === 12 ? 0 : 0.5;
          spawnLaserGrid(ctx, 'cross', 5 + (b.phase >= 2 ? 1 : 0), 0xd946ef, 32, 0, 108, offset);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 44 || ctx.timer === 110) {
          const offset = ctx.timer === 44 ? 0 : 0.5;
          spawnLaserGrid(ctx, 'cross', 5 + (b.phase >= 2 ? 1 : 0), 0x38bdf8, 0, 26, 108, offset);
          ctx.sfx('laser');
          ctx.shake(9);
        }
      },
    },

    CircularLaserBurst: {
      id: 'CircularLaserBurst',
      duration: 130,
      update: (b, ctx) => {
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        b.rotation = lerpAngle(b.rotation, ang, 0.055);
        b.vx = Math.cos(b.rotation) * 15;
        b.vy = Math.sin(b.rotation) * 15;
        if (ctx.timer % 28 === 12) {
          fireRing(ctx, b.x, b.y, 14 + b.phase * 3, 9.5, 104, 0xd946ef, {
            angleOffset: ctx.timer * 0.06,
            shape: ProjShape.Bolt,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 20,
          });
          ctx.sfx('shoot');
        }
      },
    },

    ChargeGates: {
      id: 'ChargeGates',
      duration: 156,
      update: (b, ctx) => {
        const sub = ctx.timer % 39;
        if (sub === 0) {
          // Two mirrored portals flanking player; DoG dashes out of one!
          const ang = ctx.rng.range(0, Math.PI * 2);
          const sx = ctx.playerX + Math.cos(ang) * 440;
          const sy = ctx.playerY + Math.sin(ang) * 320;
          b.ai[0] = sx;
          b.ai[1] = sy;
          b.ai[2] = angleTo(sx, sy, ctx.playerX, ctx.playerY);
          ctx.telegraphs.addPortal(sx, sy, 68, 0x38bdf8, 17);
          ctx.telegraphs.addRayLine(sx, sy, b.ai[2], 1200, 0xd946ef, 17, 8);
          ctx.sfx('telegraph');
        } else if (sub === 17) {
          b.x = b.ai[0];
          b.y = b.ai[1];
          b.rotation = b.ai[2];
          b.worm?.teleportAll(b.x, b.y, b.rotation);
          const v = fromAngle(b.rotation, 30);
          b.vx = v.x;
          b.vy = v.y;
          ctx.sfx('roar');
          ctx.shake(7);
          fireRing(ctx, b.x, b.y, 8, 9, 104, 0xf472b6, { shape: ProjShape.Diamond });
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['devourer-of-gods'].maxHp);
    this.radius = 34;
    this.contactDamage = 115;
    this.x = -460;
    this.y = -240;
    this.worm = new WormChain(52, 22, 32, 0x701a75, 0x38bdf8, this.x, this.y);
  }
}

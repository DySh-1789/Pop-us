import { angleTo, fromAngle, lerp, lerpAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing } from './framework/patterns';
import { WormChain } from './framework/Worm';

export class DesertScourgeBoss extends Boss {
  readonly id = 'desert-scourge' as const;
  readonly name = 'Desert Scourge';
  readonly primaryColor = 0xe6b450;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'worm' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['SandRushCharge', 'SandSpit', 'GroundSlam', 'SandstormParticles'],
    },
    {
      lifeRatio: 0.55,
      onEnter: 'SummonVultures',
      pattern: ['SandRushCharge', 'GroundSlam', 'SandSpit', 'SandstormParticles', 'SummonVultures'],
    },
    {
      lifeRatio: 0.25,
      pattern: ['SandRushCharge', 'SandstormParticles', 'GroundSlam', 'SandSpit'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    SandRushCharge: {
      id: 'SandRushCharge',
      duration: 150,
      onStart: (b, ctx) => {
        b.ai[0] = 0; // lunge counter
        ctx.sfx('roar');
      },
      update: (b, ctx) => {
        const fast = b.phase >= 2 ? 1.25 : b.phase >= 1 ? 1.12 : 1;
        const cycle = ctx.timer % 50;
        if (cycle === 0) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          ctx.telegraphs.addRayLine(b.x, b.y, ang, 750, 0xf59e0b, 18, 5);
          b.ai[1] = ang;
          ctx.sfx('telegraph');
        } else if (cycle < 18) {
          const desired = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.rotation = lerpAngle(b.rotation, desired, 0.14);
          const v = fromAngle(b.rotation, 6);
          b.vx = lerp(b.vx, v.x, 0.12);
          b.vy = lerp(b.vy, v.y, 0.12);
        } else if (cycle === 18) {
          const v = fromAngle(b.ai[1], 16 * fast);
          b.vx = v.x;
          b.vy = v.y;
          b.rotation = b.ai[1];
          ctx.particles.burst(b.x, b.y, 0xe6b450, 12, 6, 5);
        } else {
          // Gentle steering like a worm
          const desired = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.rotation = lerpAngle(b.rotation, desired, 0.03);
          const spd = Math.hypot(b.vx, b.vy) * 0.99;
          b.vx = Math.cos(b.rotation) * spd;
          b.vy = Math.sin(b.rotation) * spd;
        }
      },
    },

    SandSpit: {
      id: 'SandSpit',
      duration: 130,
      update: (b, ctx) => {
        const desired = angleTo(b.x, b.y, ctx.playerX, ctx.playerY - 180);
        b.rotation = lerpAngle(b.rotation, desired, 0.08);
        b.vx = Math.cos(b.rotation) * 9.5;
        b.vy = Math.sin(b.rotation) * 9.5;
        const rate = b.phase >= 2 ? 22 : 30;
        if (ctx.timer > 15 && ctx.timer % rate === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 4 + b.phase, 0.65, 8.5, 42, 0xf59e0b, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Gravity,
            p0: 0.14,
            radius: 8,
            ttl: 200,
          });
          ctx.sfx('shoot');
        }
      },
    },

    GroundSlam: {
      id: 'GroundSlam',
      duration: 135,
      onStart: (b, ctx) => {
        b.ai[0] = ctx.playerX;
        ctx.telegraphs.addLine(ctx.playerX, ctx.arena.top, ctx.playerX, ctx.arena.bottom, 0xf59e0b, 32, 8);
        ctx.sfx('telegraph');
      },
      update: (b, ctx) => {
        if (ctx.timer < 32) {
          // Rise above player
          const tx = b.ai[0];
          const ty = ctx.arena.top + 80;
          const ang = angleTo(b.x, b.y, tx, ty);
          b.rotation = lerpAngle(b.rotation, ang, 0.18);
          b.vx = lerp(b.vx, (tx - b.x) * 0.14, 0.18);
          b.vy = lerp(b.vy, (ty - b.y) * 0.14, 0.18);
        } else if (ctx.timer === 32) {
          b.vx = 0;
          b.vy = 20;
          b.rotation = Math.PI / 2;
          ctx.sfx('roar');
        } else if (b.y >= ctx.arena.bottom - 35 && b.ai[1] === 0) {
          b.ai[1] = 1;
          ctx.shake(10);
          ctx.particles.burst(b.x, ctx.arena.bottom - 20, 0xfbbf24, 24, 9, 6);
          // Sand blast fountains left & right
          const count = 8 + b.phase * 3;
          for (let i = 0; i < count; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const speedX = side * (3 + (i >> 1) * 2.2);
            ctx.projs.spawn({
              x: b.x,
              y: ctx.arena.bottom - 24,
              vx: speedX,
              vy: -9 - ctx.rng.range(0, 5),
              radius: 8,
              damage: 45,
              hostile: true,
              ttl: 200,
              color: 0xf59e0b,
              shape: ProjShape.Diamond,
              behavior: ProjBehavior.Gravity,
              p0: 0.24,
            });
          }
          b.vy = -10;
          b.vx = (ctx.playerX >= b.x ? 1 : -1) * 9;
        } else {
          b.rotation = Math.atan2(b.vy, b.vx);
          b.vy += 0.12;
        }
      },
    },

    SandstormParticles: {
      id: 'SandstormParticles',
      duration: 145,
      update: (b, ctx) => {
        // Orbit wide around the arena while whipping sand waves across
        const orbitAngle = ctx.timer * 0.05;
        const tx = Math.cos(orbitAngle) * 380;
        const ty = Math.sin(orbitAngle) * 220;
        const ang = angleTo(b.x, b.y, tx, ty);
        b.rotation = lerpAngle(b.rotation, ang, 0.15);
        b.vx = Math.cos(b.rotation) * 11;
        b.vy = Math.sin(b.rotation) * 11;

        if (ctx.timer % 12 === 0) {
          const fromLeft = b.phase % 2 === 0;
          const x = fromLeft ? ctx.arena.left - 15 : ctx.arena.right + 15;
          const y = ctx.rng.range(ctx.arena.top + 40, ctx.arena.bottom - 40);
          ctx.projs.spawn({
            x,
            y,
            vx: (fromLeft ? 1 : -1) * (8.5 + b.phase * 1.4),
            vy: ctx.rng.range(-1.2, 1.2),
            radius: 7,
            damage: 40,
            hostile: true,
            ttl: 260,
            color: 0xfde047,
            shape: ProjShape.Bolt,
            behavior: ProjBehavior.SineWave,
            p0: 1.5,
            p1: 0.12,
          });
        }
      },
    },

    SummonVultures: {
      id: 'SummonVultures',
      duration: 110,
      onStart: (b, ctx) => {
        ctx.sfx('roar');
        const activeVultures = b.parts.filter((p) => p.alive).length;
        const toSpawn = Math.max(0, 2 - activeVultures);
        for (let i = 0; i < toSpawn; i++) {
          b.parts.push({
            id: `vulture-${ctx.rng.int(1, 99999)}`,
            x: (i === 0 ? -1 : 1) * 360,
            y: ctx.arena.top + 70,
            vx: 0,
            vy: 0,
            radius: 18,
            hp: 340,
            maxHp: 340,
            damage: 36,
            color: 0xd97706,
            accentColor: 0xfef08a,
            shape: 'diamond',
            rotation: 0,
            alive: true,
            ai0: 0,
          });
        }
        fireRing(ctx, b.x, b.y, 10, 6.5, 40, 0xfbbf24, { shape: ProjShape.Diamond });
      },
      update: (b, ctx) => {
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        b.rotation = lerpAngle(b.rotation, ang, 0.06);
        b.vx = Math.cos(b.rotation) * 9;
        b.vy = Math.sin(b.rotation) * 9;
      },
    },
  };

  constructor() {
    super(BOSS_MAP['desert-scourge'].maxHp);
    this.radius = 28;
    this.contactDamage = 48;
    this.x = -360;
    this.y = 140;
    this.worm = new WormChain(22, 24, 26, 0xd4a34c, 0xfef08a, this.x, this.y);
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    // Update spawned sand vultures
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.ai0 = (p.ai0 ?? 0) + 1;
      const tx = ctx.playerX + Math.sin(p.ai0 * 0.04) * 240;
      const ty = ctx.arena.top + 110;
      p.vx = lerp(p.vx, (tx - p.x) * 0.06, 0.1);
      p.vy = lerp(p.vy, (ty - p.y) * 0.06, 0.1);
      p.x += p.vx;
      p.y += p.vy;
      p.rotation = angleTo(p.x, p.y, ctx.playerX, ctx.playerY);
      if (p.ai0 % 85 === 0) {
        fireFan(ctx, p.x, p.y, ctx.playerX, ctx.playerY, 3, 0.35, 7.5, 36, 0xfde047, {
          shape: ProjShape.Bolt,
        });
      }
    }
  }
}

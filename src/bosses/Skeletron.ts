import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';

export class SkeletronBoss extends Boss {
  readonly id = 'skeletron' as const;
  readonly name = 'Skeletron';
  readonly primaryColor = 0xcbd5e1;
  readonly secondaryColor = 0xa855f7;
  readonly visualShape = 'skull' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['HoverSkulls', 'HandWaves', 'SpinCharge'],
    },
    {
      lifeRatio: 0.85,
      pattern: ['HandShadowflameBurst', 'HoverSkulls', 'SpinCharge', 'DownwardAcceleratingSkulls'],
    },
    {
      lifeRatio: 0.475,
      pattern: ['HandShadowflameWaves', 'DownwardAcceleratingSkulls', 'SpinCharge', 'HandShadowflameBurst'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    HoverSkulls: {
      id: 'HoverSkulls',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 220, 9.5, 0.08);
        b.rotation = Math.sin(ctx.timer * 0.08) * 0.15;
        if (ctx.timer > 20 && ctx.timer % 24 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 3 + b.phase, 0.55, 8.5, 50, 0xc084fc, {
            shape: ProjShape.Skull,
            behavior: ProjBehavior.Homing,
            p0: 0.025,
            p1: 9,
          });
          ctx.sfx('shoot');
        }
      },
    },

    SpinCharge: {
      id: 'SpinCharge',
      duration: 135,
      onStart: (_b, ctx) => {
        ctx.sfx('roar');
      },
      update: (b, ctx) => {
        b.rotation += 0.32;
        const speed = 7.4 + b.phase * 1.1;
        const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
        const v = fromAngle(ang, speed);
        b.vx = lerp(b.vx, v.x, 0.07);
        b.vy = lerp(b.vy, v.y, 0.07);
        if (ctx.timer % 18 === 0) {
          fireRing(ctx, b.x, b.y, 6 + b.phase * 2, 7.2, 48, 0xa855f7, {
            angleOffset: b.rotation,
            shape: ProjShape.Skull,
          });
        }
      },
    },

    HandWaves: {
      id: 'HandWaves',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 240, 8.5, 0.08);
        b.rotation = 0;
        if (ctx.timer % 28 === 0) {
          for (const h of b.parts) {
            if (!h.alive) continue;
            fireFan(ctx, h.x, h.y, ctx.playerX, ctx.playerY, 3, 0.42, 9, 48, 0xe2e8f0, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    HandShadowflameBurst: {
      id: 'HandShadowflameBurst',
      duration: 130,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 210, 9, 0.09);
        if (ctx.timer % 34 === 14) {
          fireRing(ctx, b.x, b.y, 12, 7.5, 50, 0xa855f7, {
            angleOffset: ctx.timer * 0.04,
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.018,
            p1: 14,
          });
          ctx.sfx('shoot');
        }
      },
    },

    HandShadowflameWaves: {
      id: 'HandShadowflameWaves',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 230, 10, 0.1);
        if (ctx.timer % 12 === 0) {
          const ang = Math.PI / 2 + Math.sin(ctx.timer * 0.09) * 1.1;
          const v = fromAngle(ang, 8.5);
          ctx.projs.spawn({
            x: b.x,
            y: b.y,
            vx: v.x,
            vy: v.y,
            radius: 8,
            damage: 52,
            hostile: true,
            ttl: 200,
            color: 0xc084fc,
            shape: ProjShape.Skull,
            behavior: ProjBehavior.SineWave,
            p0: 2.2,
            p1: 0.14,
          });
        }
      },
    },

    DownwardAcceleratingSkulls: {
      id: 'DownwardAcceleratingSkulls',
      duration: 140,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 110, 12, 0.1);
        if (ctx.timer % 14 === 0) {
          const x = ctx.rng.range(ctx.arena.left + 40, ctx.arena.right - 40);
          ctx.projs.spawn({
            x,
            y: ctx.arena.top - 10,
            vx: 0,
            vy: 3.5,
            radius: 8,
            damage: 52,
            hostile: true,
            ttl: 220,
            color: 0xa855f7,
            shape: ProjShape.Skull,
            behavior: ProjBehavior.Accelerate,
            p0: 1.032,
            p1: 17,
          });
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['skeletron'].maxHp);
    this.radius = 40;
    this.contactDamage = 58;
    this.x = 0;
    this.y = -210;
    this.parts = [
      {
        id: 'hand-left',
        x: -140,
        y: -140,
        vx: 0,
        vy: 0,
        radius: 24,
        hp: 1600,
        maxHp: 1600,
        damage: 48,
        color: 0xe2e8f0,
        accentColor: 0xa855f7,
        shape: 'hand',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
      {
        id: 'hand-right',
        x: 140,
        y: -140,
        vx: 0,
        vy: 0,
        radius: 24,
        hp: 1600,
        maxHp: 1600,
        damage: 48,
        color: 0xe2e8f0,
        accentColor: 0xa855f7,
        shape: 'hand',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
    ];
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    const t = this.timer * 0.06;
    for (let i = 0; i < this.parts.length; i++) {
      const h = this.parts[i];
      if (!h.alive) continue;
      const side = i === 0 ? -1 : 1;
      const sweep = this.attack === 'HandWaves' ? Math.sin(t * 2 + i * Math.PI) * 180 : Math.sin(t + i) * 55;
      const tx = this.x + side * 145 + sweep * 0.5;
      const ty = this.y + 80 + Math.cos(t * 1.4 + i) * 70;
      h.vx = lerp(h.vx, (tx - h.x) * 0.16, 0.2);
      h.vy = lerp(h.vy, (ty - h.y) * 0.16, 0.2);
      h.x += h.vx;
      h.y += h.vy;
      h.rotation = angleTo(h.x, h.y, ctx.playerX, ctx.playerY);
    }
  }
}

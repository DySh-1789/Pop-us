import { angleTo, fromAngle, lerp } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireFan } from './framework/patterns';

export class WallOfFleshBoss extends Boss {
  readonly id = 'wall-of-flesh' as const;
  readonly name = 'Wall of Flesh';
  readonly primaryColor = 0xf97316;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'wall' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      pattern: ['EyeLasers', 'FireBeam', 'TileTentacle', 'CursedSoul'],
    },
    {
      lifeRatio: 0.45,
      pattern: ['FireBeam', 'CursedSoul', 'TileTentacle', 'EyeLasers'],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    EyeLasers: {
      id: 'EyeLasers',
      duration: 120,
      update: (b, ctx) => {
        const rate = b.phase >= 1 ? 18 : 26;
        if (ctx.timer % rate === 10) {
          for (const eye of b.parts) {
            if (!eye.alive) continue;
            fireFan(ctx, eye.x, eye.y, ctx.playerX, ctx.playerY, 2 + b.phase, 0.24, 11.5, 52, 0xfef08a, {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    FireBeam: {
      id: 'FireBeam',
      duration: 145,
      update: (b, ctx) => {
        if (ctx.timer === 10) {
          for (const eye of b.parts) {
            const ang = angleTo(eye.x, eye.y, ctx.playerX, ctx.playerY);
            eye.ai0 = ang;
            ctx.telegraphs.addRayLine(eye.x, eye.y, ang, 2100, 0xf97316, 36, 7);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 46) {
          ctx.sfx('laser');
          ctx.shake(8);
          for (let i = 0; i < b.parts.length; i++) {
            const eye = b.parts[i];
            ctx.telegraphs.addBeam({
              x: eye.x,
              y: eye.y,
              angle: eye.ai0 ?? 0,
              length: 2100,
              width: 22,
              color: 0xf97316,
              coreColor: 0xfef9c3,
              damage: 65,
              duration: 72,
              angularVel: (i === 0 ? 1 : -1) * (0.008 + b.phase * 0.004),
            });
          }
        }
      },
    },

    TileTentacle: {
      id: 'TileTentacle',
      duration: 125,
      update: (b, ctx) => {
        const rate = b.phase >= 1 ? 16 : 22;
        if (ctx.timer % rate === 0) {
          const fromTop = ctx.rng.chance(0.5);
          const x = ctx.rng.range(b.x + 120, ctx.arena.right - 40);
          const y = fromTop ? ctx.arena.top + 8 : ctx.arena.bottom - 8;
          ctx.telegraphs.addLine(x, y, x, fromTop ? y + 320 : y - 320, 0xef4444, 18, 4);
          ctx.projs.spawn({
            x,
            y,
            vx: 0,
            vy: fromTop ? 8.5 : -8.5,
            radius: 10,
            damage: 54,
            hostile: true,
            ttl: 145,
            color: 0xdc2626,
            shape: ProjShape.Diamond,
            behavior: ProjBehavior.Accelerate,
            p0: 1.03,
            p1: 15,
          });
        }
      },
    },

    CursedSoul: {
      id: 'CursedSoul',
      duration: 130,
      update: (b, ctx) => {
        if (ctx.timer % 24 === 8) {
          const count = 4 + b.phase * 2;
          for (let i = 0; i < count; i++) {
            const ang = -0.7 + (i / (count - 1)) * 1.4;
            const v = fromAngle(ang, 8);
            ctx.projs.spawn({
              x: b.x + 30,
              y: b.y,
              vx: v.x,
              vy: v.y,
              radius: 9,
              damage: 55,
              hostile: true,
              ttl: 240,
              color: 0xc084fc,
              shape: ProjShape.Skull,
              behavior: ProjBehavior.Homing,
              p0: 0.032,
              p1: 9.5,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['wall-of-flesh'].maxHp);
    this.radius = 46;
    this.contactDamage = 64;
    this.x = -860;
    this.y = 0;
    this.arenaHazard = {
      kind: 'moving-wall-left',
      damagePerHit: 70,
      color: 0xf97316,
      wallX: -860,
    };
    this.parts = [
      {
        id: 'eye-top',
        x: -830,
        y: -210,
        vx: 0,
        vy: 0,
        radius: 30,
        hp: 12000,
        maxHp: 12000,
        damage: 55,
        color: 0xfef08a,
        accentColor: 0xef4444,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
      {
        id: 'eye-bottom',
        x: -830,
        y: 210,
        vx: 0,
        vy: 0,
        radius: 30,
        hp: 12000,
        maxHp: 12000,
        damage: 55,
        color: 0xfef08a,
        accentColor: 0xef4444,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      },
    ];
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    // Wall slowly presses inward as HP drops, keeping player under pressure
    const targetWallX = lerp(ctx.arena.left + 95, ctx.arena.left + 400, 1 - this.lifeRatio);
    this.x = lerp(this.x, targetWallX, 0.03);
    this.y = lerp(this.y, ctx.playerY * 0.35, 0.04);
    if (this.arenaHazard) {
      this.arenaHazard.wallX = this.x;
    }
    this.parts[0].x = this.x + 24;
    this.parts[0].y = this.y - 210;
    this.parts[0].rotation = angleTo(this.parts[0].x, this.parts[0].y, ctx.playerX, ctx.playerY);
    this.parts[1].x = this.x + 24;
    this.parts[1].y = this.y + 210;
    this.parts[1].rotation = angleTo(this.parts[1].x, this.parts[1].y, ctx.playerX, ctx.playerY);
  }
}

import { angleTo, lerp, lerpAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type PhaseDef } from './framework/Boss';
import { fireEdgeWall, fireFan, fireRing, hoverToward, runTelegraphedDash } from './framework/patterns';
import { WormChain } from './framework/Worm';

export class SupremeCalamitasBoss extends Boss {
  readonly id = 'supreme-calamitas' as const;
  readonly name = 'Supreme Calamitas';
  readonly primaryColor = 0xf43f5e;
  readonly secondaryColor = 0xfef08a;
  readonly visualShape = 'witch' as const;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      label: 'Phase 1 — Grief',
      onEnter: 'SummonSepulcher',
      pattern: [
        'HellblastBarrage',
        'ExplosiveCharges',
        'CondemnationFanBurst',
        'HorizontalDarkSoulRelease',
      ],
    },
    {
      lifeRatio: 0.75,
      label: 'Phase 2 — Lament',
      onEnter: 'BulletHellTwo',
      pattern: [
        'BrimstoneJewelBeam',
        'DarkMagicBombWalls',
        'ExplosiveCharges',
        'CondemnationFanBurst',
      ],
    },
    {
      lifeRatio: 0.45,
      label: 'Phase 3 — Epiphany',
      onEnter: 'SummonBrothers',
      pattern: [
        'FireLaserSpin',
        'BrimstoneJewelBeam',
        'DarkMagicBombWalls',
        'HellblastBarrage',
      ],
    },
    {
      lifeRatio: 0.25,
      label: 'Phase 4 — Acceptance',
      onEnter: 'SummonShadowDemon',
      pattern: [
        'FireLaserSpin',
        'ExplosiveCharges',
        'DarkMagicBombWalls',
        'HorizontalDarkSoulRelease',
      ],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    SummonSepulcher: {
      id: 'SummonSepulcher',
      duration: 185,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Enjoy going through hell.', '#f43f5e');
        const sepWorm = new WormChain(24, 22, 24, 0x7f1d1d, 0xf43f5e, -380, -180);
        b.parts = [
          {
            id: 'sepulcher',
            x: -380,
            y: -180,
            vx: 11,
            vy: 0,
            radius: 26,
            hp: 16500,
            maxHp: 16500,
            damage: 120,
            color: 0x991b1b,
            accentColor: 0xf43f5e,
            shape: 'skull',
            rotation: 0,
            alive: true,
            worm: sepWorm,
          },
        ];
      },
      update: (b, ctx) => {
        hoverToward(b, 0, ctx.arena.top + 100, 12, 0.1);
        // Bullet hell wave while Sepulcher is alive
        if (ctx.timer % 26 === 10) {
          const gap = ctx.rng.int(1, 7);
          fireEdgeWall(ctx, ctx.timer % 52 < 26 ? 'top' : 'left', 10, 8.2, 118, 0xf43f5e, gap, ProjShape.Bolt);
        }
        const sepAlive = b.parts.some((p) => p.id === 'sepulcher' && p.alive);
        if (!sepAlive || ctx.timer >= 180) {
          b.parts = [];
          b.invulnerable = false;
          ctx.next();
        }
      },
    },

    HellblastBarrage: {
      id: 'HellblastBarrage',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX + (b.x < ctx.playerX ? -310 : 310), ctx.playerY, 13, 0.1);
        if (ctx.beatJustFired || ctx.timer % 22 === 0) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 5 + b.phase, 0.72, 11.5, 122, 0xf43f5e, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 21,
          });
          ctx.sfx('shoot');
        }
      },
    },

    ExplosiveCharges: {
      id: 'ExplosiveCharges',
      duration: 132,
      update: (b, ctx) => {
        const sub = ctx.timer % 33;
        runTelegraphedDash(b, { ...ctx, timer: sub }, {
          telegraphTicks: 11,
          dashTicks: 18,
          dashSpeed: 29 + b.phase * 2,
          color: 0xf43f5e,
          trailColor: 0xfef08a,
          onDashTick: () => {
            if (sub % 5 === 0) {
              fireRing(ctx, b.x, b.y, 4, 7.5, 120, 0xef4444, {
                angleOffset: b.rotation,
                shape: ProjShape.Diamond,
              });
            }
          },
        });
      },
    },

    CondemnationFanBurst: {
      id: 'CondemnationFanBurst',
      duration: 135,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.playerY - 230, 12, 0.1);
        if (ctx.timer % 24 === 8) {
          fireFan(ctx, b.x, b.y, ctx.playerX, ctx.playerY, 7, 1.3, 12, 124, 0xfca5a5, {
            shape: ProjShape.Slash,
          });
          ctx.sfx('shoot');
        }
      },
    },

    HorizontalDarkSoulRelease: {
      id: 'HorizontalDarkSoulRelease',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.arena.right - 120, ctx.playerY, 13, 0.12);
        if (ctx.timer % 18 === 0) {
          const gap = ctx.rng.int(1, 7);
          fireEdgeWall(ctx, 'right', 10, 9.5 + b.phase, 122, 0xe11d48, gap, ProjShape.Skull);
          ctx.sfx('shoot');
        }
      },
    },

    BulletHellTwo: {
      id: 'BulletHellTwo',
      duration: 150,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Brimstone Bullet Hell', '#f43f5e');
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -180, 12, 0.1);
        if (ctx.timer % 24 === 0) {
          const gap = ctx.rng.int(1, 7);
          const side = ctx.timer < 50 ? 'bottom' : ctx.timer < 100 ? 'left' : 'right';
          fireEdgeWall(ctx, side, 10, 8.8, 124, 0xf43f5e, gap, ProjShape.Orb);
          ctx.sfx('shoot');
        }
        if (ctx.timer >= 145) b.invulnerable = false;
      },
    },

    BrimstoneJewelBeam: {
      id: 'BrimstoneJewelBeam',
      duration: 155,
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 11, 0.1);
        if (ctx.timer === 16) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.ai[0] = ang - 0.65;
          ctx.telegraphs.addRayLine(b.x, b.y, b.ai[0], 1300, 0xf43f5e, 28, 10);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 44) {
          ctx.sfx('laser');
          ctx.shake(12);
          ctx.telegraphs.addBeam({
            x: b.x,
            y: b.y,
            angle: b.ai[0],
            length: 1300,
            width: 30,
            color: 0xf43f5e,
            coreColor: 0xfef08a,
            damage: 136,
            duration: 92,
            angularVel: 0.016,
            tag: 'scal-beam',
          });
        }
      },
    },

    DarkMagicBombWalls: {
      id: 'DarkMagicBombWalls',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 115, 11, 0.1);
        if (ctx.timer % 30 === 10) {
          const count = 4;
          for (let i = 0; i < count; i++) {
            const bx = ctx.arena.left + ((i + 0.5) / count) * (ctx.arena.right - ctx.arena.left);
            ctx.projs.spawn({
              x: bx,
              y: ctx.arena.top + 30,
              vx: 0,
              vy: 5.5,
              radius: 15,
              damage: 126,
              hostile: true,
              ttl: 62,
              color: 0xef4444,
              shape: ProjShape.Star,
              behavior: ProjBehavior.ExplodeRing,
              p0: 8,
              p1: 9.5,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    SummonBrothers: {
      id: 'SummonBrothers',
      duration: 210,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Supreme Cataclysm & Supreme Catastrophe', '#ef4444');
        b.parts = [
          {
            id: 'sup-cataclysm',
            x: ctx.arena.left + 120,
            y: 0,
            vx: 0,
            vy: 0,
            radius: 34,
            hp: 15000,
            maxHp: 15000,
            damage: 125,
            color: 0xf97316,
            accentColor: 0xfef08a,
            shape: 'blade',
            rotation: 0,
            alive: true,
            ai0: -1,
          },
          {
            id: 'sup-catastrophe',
            x: ctx.arena.right - 120,
            y: 0,
            vx: 0,
            vy: 0,
            radius: 34,
            hp: 15000,
            maxHp: 15000,
            damage: 125,
            color: 0xf43f5e,
            accentColor: 0xfef08a,
            shape: 'blade',
            rotation: Math.PI,
            alive: true,
            ai0: 1,
          },
        ];
      },
      update: (b, ctx) => {
        hoverToward(b, 0, ctx.arena.top + 95, 11, 0.1);
        const anyAlive = b.parts.some((p) => p.alive);
        if (!anyAlive || ctx.timer >= 205) {
          b.parts = [];
          b.invulnerable = false;
          ctx.next();
        }
      },
    },

    FireLaserSpin: {
      id: 'FireLaserSpin',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, 0, 14, 0.14);
        if (ctx.timer === 14) {
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addRayLine(b.x, b.y, (i * Math.PI) / 2, 1200, 0xf43f5e, 28, 9);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 42) {
          ctx.sfx('laser');
          ctx.shake(12);
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addBeam({
              x: b.x,
              y: b.y,
              angle: (i * Math.PI) / 2,
              length: 1200,
              width: 24,
              color: 0xf43f5e,
              coreColor: 0xfef08a,
              damage: 134,
              duration: 105,
              angularVel: 0.0155,
              tag: 'scal-beam',
            });
          }
        }
      },
    },

    SummonShadowDemon: {
      id: 'SummonShadowDemon',
      duration: 75,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Do you think you can prevail?!', '#f43f5e');
        fireRing(ctx, b.x, b.y, 20, 10, 126, 0xf43f5e, { shape: ProjShape.Skull });
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 12, 0.1);
        if (ctx.timer >= 70) b.invulnerable = false;
      },
    },

    Desperation: {
      id: 'Desperation',
      duration: 280,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        b.parts = [];
        ctx.sfx('phase');
        ctx.banner('DESPERATION — ACCEPTANCE', '#fef08a');
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -30, 14, 0.14);
        // Subphase 1 (0..90): Ground pillars + aimed bursts
        if (ctx.timer < 90) {
          if (ctx.timer % 22 === 0) {
            const x = ctx.playerX;
            ctx.telegraphs.addLine(x, ctx.arena.top, x, ctx.arena.bottom, 0xf43f5e, 18, 8);
            b.ai[0] = x;
          } else if (ctx.timer % 22 === 18) {
            ctx.sfx('laser');
            ctx.telegraphs.addBeam({
              x: b.ai[0],
              y: ctx.arena.top,
              angle: Math.PI / 2,
              length: ctx.arena.bottom - ctx.arena.top,
              width: 26,
              color: 0xf43f5e,
              coreColor: 0xffffff,
              damage: 134,
              duration: 18,
              angularVel: 0,
            });
          }
        } else if (ctx.timer < 185) {
          // Subphase 2 (90..185): Rotating cross + spiral
          if (ctx.timer % 12 === 0) {
            fireRing(ctx, b.x, b.y, 8, 10, 126, 0xfef08a, {
              angleOffset: ctx.timer * 0.08,
              shape: ProjShape.Diamond,
            });
          }
        } else if (ctx.timer < 265) {
          // Subphase 3 (185..265): Dual edge bullet hell
          if (ctx.timer % 20 === 0) {
            const gap = ctx.rng.int(1, 7);
            fireEdgeWall(ctx, ctx.timer % 40 === 0 ? 'left' : 'right', 10, 9.5, 126, 0xf43f5e, gap, ProjShape.Orb);
          }
        } else {
          b.hp = 0;
          b.dead = true;
        }
      },
    },
  };

  constructor() {
    super(BOSS_MAP['supreme-calamitas'].maxHp);
    this.radius = 36;
    this.contactDamage = 130;
    this.hasDesperation = true;
    this.x = 0;
    this.y = -200;
    this.arenaHazard = {
      kind: 'brimstone-box',
      damagePerHit: 130,
      color: 0xf43f5e,
    };
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    for (const p of this.parts) {
      if (!p.alive) continue;
      if (p.id === 'sepulcher') {
        const ang = angleTo(p.x, p.y, ctx.playerX, ctx.playerY);
        p.rotation = lerpAngle(p.rotation, ang, 0.06);
        p.vx = Math.cos(p.rotation) * 14;
        p.vy = Math.sin(p.rotation) * 14;
        p.x += p.vx;
        p.y += p.vy;
        p.worm?.followHead(p.x, p.y, p.rotation, 1);
      } else {
        // Brothers
        p.ai1 = (p.ai1 ?? 0) + 1;
        const side = p.ai0 ?? 1;
        p.x = lerp(p.x, ctx.playerX + side * 340, 0.1);
        p.y = lerp(p.y, ctx.playerY + Math.sin(p.ai1 * 0.09) * 160, 0.1);
        p.rotation = angleTo(p.x, p.y, ctx.playerX, ctx.playerY);
        if (p.ai1 % 34 === 0) {
          fireFan(ctx, p.x, p.y, ctx.playerX, ctx.playerY, 4, 0.48, 12.5, 122, p.color, {
            shape: ProjShape.Slash,
          });
        }
      }
    }

    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'scal-beam') {
        beam.x = this.x;
        beam.y = this.y;
      }
    }
  }
}

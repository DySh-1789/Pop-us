import { angleTo, fromAngle, lerp, lerpAngle } from '../core/math';
import { ProjBehavior, ProjShape } from '../core/projectiles';
import { BOSS_MAP } from '../progression/order';
import { type AttackContext, type AttackDef, Boss, type BossPart, type PhaseDef } from './framework/Boss';
import { fireFan, fireRing, hoverToward } from './framework/patterns';
import { WormChain } from './framework/Worm';

export type ExoStartChoice = 'ares' | 'thanatos' | 'twins';

export class ExoMechsBoss extends Boss {
  readonly id = 'exo-mechs' as const;
  readonly name = 'Exo Mechs';
  readonly primaryColor = 0x22d3ee;
  readonly secondaryColor = 0xf43f5e;
  readonly visualShape = 'mech' as const;

  readonly startChoice: ExoStartChoice;

  readonly phases: PhaseDef[] = [
    {
      lifeRatio: 1.0,
      label: 'Phase 1 — Primary Exo Mech',
      pattern: ['Ares_PrecisionBlasts', 'Ares_EnergyBladeSlices', 'Twins_ArtemisLaserRay'],
    },
    {
      lifeRatio: 0.7,
      label: 'Phase 2 — Dual Exo Engagement',
      onEnter: 'SummonSecondWave',
      pattern: [
        'Combo_AresTwins_CircleAttack',
        'Thanatos_ExoLightBarrage',
        'Ares_LaserSpinBursts',
        'Combo_TwinsThanatos_ThermoplasmaDashes',
      ],
    },
    {
      lifeRatio: 0.35,
      label: 'Phase 3 — Exo Overdrive',
      onEnter: 'ExoOverdriveTransition',
      pattern: [
        'Combo_ThanatosAres_LaserCircle',
        'Twins_ThermonuclearBlitz',
        'Ares_LaserSpinBursts',
        'Thanatos_MaximumOverdrive',
      ],
    },
  ];

  readonly attacks: Record<string, AttackDef<this>> = {
    Ares_PrecisionBlasts: {
      id: 'Ares_PrecisionBlasts',
      duration: 140,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 135, 13, 0.12);
        if (ctx.timer % 20 === 8) {
          const offsets = [-150, -75, 75, 150];
          const colors = [0xef4444, 0x22d3ee, 0x4ade80, 0xfbbf24];
          for (let i = 0; i < offsets.length; i++) {
            fireFan(ctx, b.x + offsets[i], b.y + 30, ctx.playerX, ctx.playerY, 2, 0.18, 12.5, 118, colors[i], {
              shape: ProjShape.Bolt,
            });
          }
          ctx.sfx('shoot');
        }
      },
    },

    Ares_EnergyBladeSlices: {
      id: 'Ares_EnergyBladeSlices',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 150, 14, 0.12);
        if (ctx.timer % 34 === 0) {
          const ang = angleTo(b.x, b.y, ctx.playerX, ctx.playerY);
          b.ai[0] = ang;
          ctx.telegraphs.addRayLine(b.x, b.y, ang - 0.35, 1200, 0xf43f5e, 18, 7);
          ctx.telegraphs.addRayLine(b.x, b.y, ang + 0.35, 1200, 0xf43f5e, 18, 7);
          ctx.sfx('telegraph');
        } else if (ctx.timer % 34 === 18) {
          ctx.sfx('roar');
          for (const off of [-0.35, 0, 0.35]) {
            const v = fromAngle(b.ai[0] + off, 18);
            ctx.projs.spawn({
              x: b.x,
              y: b.y,
              vx: v.x,
              vy: v.y,
              radius: 13,
              damage: 125,
              hostile: true,
              ttl: 120,
              color: 0xf43f5e,
              shape: ProjShape.Slash,
            });
          }
        }
      },
    },

    Ares_LaserSpinBursts: {
      id: 'Ares_LaserSpinBursts',
      duration: 170,
      update: (b, ctx) => {
        // Signature Infernum Ares "Exo Blender"
        hoverToward(b, 0, -40, 12, 0.12);
        if (ctx.timer === 15) {
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addRayLine(b.x, b.y, (i * Math.PI) / 2, 1200, 0x22d3ee, 32, 9);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 47) {
          ctx.sfx('laser');
          ctx.shake(12);
          for (let i = 0; i < 4; i++) {
            ctx.telegraphs.addBeam({
              x: b.x,
              y: b.y,
              angle: (i * Math.PI) / 2,
              length: 1200,
              width: 26,
              color: i % 2 === 0 ? 0xf43f5e : 0x22d3ee,
              coreColor: 0xffffff,
              damage: 130,
              duration: 108,
              angularVel: 0.0155,
              tag: 'ares-blender',
            });
          }
        }
        if (ctx.timer > 50 && ctx.timer % 30 === 0) {
          fireRing(ctx, b.x, b.y, 12, 9.5, 118, 0x4ade80, { shape: ProjShape.Orb });
        }
      },
    },

    Twins_ArtemisLaserRay: {
      id: 'Twins_ArtemisLaserRay',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 130, 12, 0.1);
        const art = b.parts.find((p) => p.id === 'artemis');
        const apo = b.parts.find((p) => p.id === 'apollo');
        if (ctx.timer === 16 && art?.alive) {
          const ang = angleTo(art.x, art.y, ctx.playerX, ctx.playerY);
          art.ai0 = ang - 0.5;
          ctx.telegraphs.addRayLine(art.x, art.y, art.ai0, 1200, 0xf97316, 26, 7);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 42 && art?.alive) {
          ctx.sfx('laser');
          ctx.telegraphs.addBeam({
            x: art.x,
            y: art.y,
            angle: art.ai0 ?? 0,
            length: 1200,
            width: 22,
            color: 0xf97316,
            coreColor: 0xffffff,
            damage: 126,
            duration: 85,
            angularVel: 0.014,
            tag: 'artemis-ray',
          });
        }
        if (apo?.alive && ctx.timer % 22 === 6) {
          fireFan(ctx, apo.x, apo.y, ctx.playerX, ctx.playerY, 4, 0.55, 11.5, 118, 0x4ade80, {
            shape: ProjShape.Orb,
            behavior: ProjBehavior.Accelerate,
            p0: 1.022,
            p1: 20,
          });
        }
      },
    },

    Twins_ThermonuclearBlitz: {
      id: 'Twins_ThermonuclearBlitz',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, 0, -210, 11, 0.1);
        const apo = b.parts.find((p) => p.id === 'apollo');
        if (apo?.alive && ctx.timer % 34 === 10) {
          const ang = angleTo(apo.x, apo.y, ctx.playerX, ctx.playerY);
          const v = fromAngle(ang, 7.5);
          ctx.projs.spawn({
            x: apo.x,
            y: apo.y,
            vx: v.x,
            vy: v.y,
            radius: 15,
            damage: 126,
            hostile: true,
            ttl: 56,
            color: 0x4ade80,
            shape: ProjShape.Star,
            behavior: ProjBehavior.ExplodeRing,
            p0: 12,
            p1: 11,
          });
          ctx.sfx('roar');
        }
      },
    },

    Thanatos_ExoLightBarrage: {
      id: 'Thanatos_ExoLightBarrage',
      duration: 145,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 140, 12, 0.1);
        const than = b.parts.find((p) => p.id === 'thanatos');
        if (than?.alive && ctx.timer % 24 === 8) {
          fireRing(ctx, than.x, than.y, 12, 10, 120, 0x22d3ee, {
            angleOffset: ctx.timer * 0.08,
            shape: ProjShape.Diamond,
          });
          ctx.sfx('shoot');
        }
      },
    },

    Thanatos_MaximumOverdrive: {
      id: 'Thanatos_MaximumOverdrive',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, -210, 11, 0.1);
        const than = b.parts.find((p) => p.id === 'thanatos');
        if (!than?.alive) return;
        if (ctx.timer === 18) {
          const ang = angleTo(than.x, than.y, ctx.playerX, ctx.playerY);
          than.ai0 = ang - 0.65;
          ctx.telegraphs.addRayLine(than.x, than.y, than.ai0, 1300, 0xef4444, 30, 10);
          ctx.sfx('telegraph');
        } else if (ctx.timer === 48) {
          ctx.sfx('laser');
          ctx.shake(12);
          ctx.telegraphs.addBeam({
            x: than.x,
            y: than.y,
            angle: than.ai0 ?? 0,
            length: 1300,
            width: 30,
            color: 0xef4444,
            coreColor: 0xffffff,
            damage: 135,
            duration: 95,
            angularVel: 0.016,
            tag: 'thanatos-ray',
          });
        }
      },
    },

    SummonSecondWave: {
      id: 'SummonSecondWave',
      duration: 65,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.banner('Draedon: Engaging Secondary Exo Protocols.', '#22d3ee');
        b.ensureAllMechsSpawned();
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -180, 12, 0.1);
        if (ctx.timer >= 60) b.invulnerable = false;
      },
    },

    ExoOverdriveTransition: {
      id: 'ExoOverdriveTransition',
      duration: 70,
      onStart: (b, ctx) => {
        b.invulnerable = true;
        ctx.sfx('phase');
        ctx.shake(14);
        ctx.banner('Draedon: Fascinating. Full Exo Synchronization Active.', '#f43f5e');
        fireRing(ctx, b.x, b.y, 24, 11, 120, 0x22d3ee, { shape: ProjShape.Star });
      },
      update: (b, ctx) => {
        hoverToward(b, 0, -150, 12, 0.1);
        if (ctx.timer >= 65) b.invulnerable = false;
      },
    },

    Combo_AresTwins_CircleAttack: {
      id: 'Combo_AresTwins_CircleAttack',
      duration: 155,
      update: (b, ctx) => {
        hoverToward(b, 0, -140, 12, 0.1);
        if (ctx.timer % 22 === 6) {
          fireRing(ctx, b.x, b.y, 14, 9.5, 120, 0x22d3ee, {
            angleOffset: ctx.timer * 0.06,
            shape: ProjShape.Diamond,
          });
          const art = b.parts.find((p) => p.id === 'artemis');
          const apo = b.parts.find((p) => p.id === 'apollo');
          if (art?.alive) fireFan(ctx, art.x, art.y, ctx.playerX, ctx.playerY, 3, 0.35, 13, 118, 0xf97316);
          if (apo?.alive) fireFan(ctx, apo.x, apo.y, ctx.playerX, ctx.playerY, 3, 0.35, 13, 118, 0x4ade80);
          ctx.sfx('shoot');
        }
      },
    },

    Combo_TwinsThanatos_ThermoplasmaDashes: {
      id: 'Combo_TwinsThanatos_ThermoplasmaDashes',
      duration: 150,
      update: (b, ctx) => {
        hoverToward(b, ctx.playerX, ctx.arena.top + 120, 12, 0.1);
        if (ctx.timer % 26 === 8) {
          const than = b.parts.find((p) => p.id === 'thanatos');
          if (than?.alive) {
            fireFan(ctx, than.x, than.y, ctx.playerX, ctx.playerY, 5, 0.65, 13, 122, 0x22d3ee, {
              shape: ProjShape.Bolt,
              behavior: ProjBehavior.Accelerate,
              p0: 1.025,
              p1: 22,
            });
          }
          ctx.sfx('roar');
        }
      },
    },

    Combo_ThanatosAres_LaserCircle: {
      id: 'Combo_ThanatosAres_LaserCircle',
      duration: 165,
      update: (b, ctx) => {
        hoverToward(b, 0, -40, 13, 0.12);
        if (ctx.timer === 14) {
          for (let i = 0; i < 6; i++) {
            ctx.telegraphs.addRayLine(b.x, b.y, (i / 6) * Math.PI * 2, 1200, 0x22d3ee, 28, 8);
          }
          ctx.sfx('telegraph');
        } else if (ctx.timer === 42) {
          ctx.sfx('laser');
          ctx.shake(12);
          for (let i = 0; i < 6; i++) {
            ctx.telegraphs.addBeam({
              x: b.x,
              y: b.y,
              angle: (i / 6) * Math.PI * 2,
              length: 1200,
              width: 24,
              color: 0x22d3ee,
              coreColor: 0xffffff,
              damage: 132,
              duration: 100,
              angularVel: -0.015,
              tag: 'ares-blender',
            });
          }
        }
      },
    },
  };

  constructor(startChoice: ExoStartChoice = 'ares') {
    super(BOSS_MAP['exo-mechs'].maxHp);
    this.startChoice = startChoice;
    this.radius = 52;
    this.contactDamage = 122;
    this.x = 0;
    this.y = -210;

    // Reorder phase 0 pattern based on Draedon's initial choice!
    if (startChoice === 'thanatos') {
      this.phases[0].pattern = ['Thanatos_ExoLightBarrage', 'Thanatos_MaximumOverdrive', 'Ares_PrecisionBlasts'];
    } else if (startChoice === 'twins') {
      this.phases[0].pattern = ['Twins_ArtemisLaserRay', 'Twins_ThermonuclearBlitz', 'Ares_EnergyBladeSlices'];
    }

    this.ensureAllMechsSpawned(true);
  }

  ensureAllMechsSpawned(initial = false): void {
    const has = (id: string) => this.parts.some((p) => p.id === id);
    if (!has('artemis') && (!initial || this.startChoice === 'twins')) {
      this.parts.push({
        id: 'artemis',
        x: -320,
        y: -160,
        vx: 0,
        vy: 0,
        radius: 34,
        hp: this.maxHp,
        maxHp: this.maxHp,
        damage: 118,
        color: 0xf97316,
        accentColor: 0xfef08a,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      });
    }
    if (!has('apollo') && (!initial || this.startChoice === 'twins')) {
      this.parts.push({
        id: 'apollo',
        x: 320,
        y: -160,
        vx: 0,
        vy: 0,
        radius: 34,
        hp: this.maxHp,
        maxHp: this.maxHp,
        damage: 118,
        color: 0x4ade80,
        accentColor: 0xd9f99d,
        shape: 'eye',
        rotation: 0,
        alive: true,
        sharedHp: true,
      });
    }
    if (!has('thanatos') && (!initial || this.startChoice === 'thanatos')) {
      const thanWorm = new WormChain(28, 22, 26, 0x334155, 0xef4444, -420, 140);
      this.parts.push({
        id: 'thanatos',
        x: -420,
        y: 140,
        vx: 10,
        vy: 0,
        radius: 28,
        hp: this.maxHp,
        maxHp: this.maxHp,
        damage: 122,
        color: 0x475569,
        accentColor: 0xef4444,
        shape: 'hex',
        rotation: 0,
        alive: true,
        sharedHp: true,
        worm: thanWorm,
      });
    }
  }

  protected override onPostUpdate(ctx: AttackContext): void {
    const t = this.timer * 0.05;
    for (const p of this.parts) {
      if (!p.alive) continue;
      if (p.id === 'artemis') {
        p.x = lerp(p.x, ctx.playerX - 310 + Math.cos(t) * 60, 0.1);
        p.y = lerp(p.y, ctx.playerY - 150 + Math.sin(t * 1.4) * 80, 0.1);
        p.rotation = angleTo(p.x, p.y, ctx.playerX, ctx.playerY);
      } else if (p.id === 'apollo') {
        p.x = lerp(p.x, ctx.playerX + 310 + Math.cos(t + 2) * 60, 0.1);
        p.y = lerp(p.y, ctx.playerY - 150 + Math.sin(t * 1.4 + 2) * 80, 0.1);
        p.rotation = angleTo(p.x, p.y, ctx.playerX, ctx.playerY);
      } else if (p.id === 'thanatos') {
        this.updateThanatos(p, ctx);
      }
    }

    for (const beam of ctx.telegraphs.beams) {
      if (beam.tag === 'ares-blender') {
        beam.x = this.x;
        beam.y = this.y;
      } else if (beam.tag === 'artemis-ray') {
        const art = this.parts.find((p) => p.id === 'artemis');
        if (art) {
          beam.x = art.x;
          beam.y = art.y;
        }
      } else if (beam.tag === 'thanatos-ray') {
        const than = this.parts.find((p) => p.id === 'thanatos');
        if (than) {
          beam.x = than.x;
          beam.y = than.y;
        }
      }
    }
  }

  private updateThanatos(than: BossPart, ctx: AttackContext): void {
    const ang = angleTo(than.x, than.y, ctx.playerX, ctx.playerY);
    than.rotation = lerpAngle(than.rotation, ang, 0.055);
    const spd = 14.5 + this.phase * 2;
    than.vx = Math.cos(than.rotation) * spd;
    than.vy = Math.sin(than.rotation) * spd;
    than.x += than.vx;
    than.y += than.vy;
    than.worm?.followHead(than.x, than.y, than.rotation, 1);
  }
}

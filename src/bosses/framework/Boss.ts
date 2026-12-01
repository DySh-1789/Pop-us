import type { SfxKind } from '../../audio/AudioEngine';
import type { ParticleSystem } from '../../core/particles';
import type { ProjectilePool } from '../../core/projectiles';
import type { Rng } from '../../core/rng';
import type { TelegraphManager } from '../../core/telegraph';
import type { ArenaRect } from '../../player/Player';
import type { BossId } from '../../progression/order';
import type { WormChain } from './Worm';

export interface BossPart {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  color: number;
  accentColor?: number;
  shape: 'circle' | 'diamond' | 'skull' | 'hand' | 'cannon' | 'eye' | 'flame' | 'blade' | 'crystal' | 'hex';
  rotation: number;
  alive: boolean;
  invulnerable?: boolean;
  /** If true, damaging this part also damages the boss's main HP pool (or vice-versa). */
  sharedHp?: boolean;
  /** Optional worm chain attached to this part (e.g. Sepulcher, Thanatos). */
  worm?: WormChain;
  ai0?: number;
  ai1?: number;
  ai2?: number;
  alpha?: number;
}

export interface ArenaHazard {
  kind: 'fire-walls' | 'brimstone-box' | 'moving-wall-left' | 'profaned-boundary';
  damagePerHit: number;
  color: number;
  /** Optional moving wall X coordinate (for Wall of Flesh). */
  wallX?: number;
}

export interface AttackContext {
  playerX: number;
  playerY: number;
  playerVx: number;
  playerVy: number;
  arena: ArenaRect;
  projs: ProjectilePool;
  telegraphs: TelegraphManager;
  particles: ParticleSystem;
  rng: Rng;
  timer: number;
  beatJustFired: boolean;
  beatIndex: number;
  next: (overrideAttackId?: string) => void;
  sfx: (kind: SfxKind) => void;
  shake: (amount: number) => void;
  banner: (text: string, color?: string) => void;
}

export interface AttackDef<B = unknown> {
  id: string;
  duration?: number;
  onStart?(boss: B, ctx: AttackContext): void;
  update(boss: B, ctx: AttackContext): void;
}

export interface PhaseDef {
  /** Enters this phase when hp / maxHp <= lifeRatio (sorted descending; phase 0 = 1.0). */
  lifeRatio: number;
  pattern: string[];
  onEnter?: string;
  label?: string;
}

export abstract class Boss {
  abstract readonly id: BossId;
  abstract readonly name: string;
  abstract readonly primaryColor: number;
  abstract readonly secondaryColor: number;
  abstract readonly visualShape:
    | 'worm'
    | 'eye'
    | 'skull'
    | 'wall'
    | 'witch'
    | 'dragon'
    | 'goddess'
    | 'cultist'
    | 'moonlord'
    | 'mech'
    | 'twins';

  x = 0;
  y = -200;
  vx = 0;
  vy = 0;
  rotation = 0;
  radius = 44;
  contactDamage = 48;

  hp: number;
  maxHp: number;
  phase = 0;
  attack = '';
  timer = 0;
  patternIndex = 0;

  invulnerable = false;
  alpha = 1;
  dead = false;
  inDesperation = false;
  hasDesperation = false;
  desperationTriggered = false;

  /** Scratch AI registers, mimicking Infernum NPC.ai[] / localAI[]. */
  ai: [number, number, number, number] = [0, 0, 0, 0];

  /** Optional worm body chain. */
  worm: WormChain | null = null;

  /** Optional sub-parts / minions / twin bosses. */
  parts: BossPart[] = [];

  /** Optional arena hazard (fire walls, brimstone box, moving wall). */
  arenaHazard: ArenaHazard | null = null;

  /** Tracks executed attack IDs for diagnostics & automated testing. */
  readonly executedAttacks = new Set<string>();

  /** Visual hit flash counter. */
  hitFlash = 0;

  abstract readonly phases: PhaseDef[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  abstract readonly attacks: Record<string, AttackDef<any>>;

  constructor(maxHp: number) {
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  get lifeRatio(): number {
    return this.maxHp > 0 ? this.hp / this.maxHp : 0;
  }

  /** Called right after instantiation to enter initial attack. */
  init(ctx: AttackContext): void {
    this.phase = 0;
    this.patternIndex = 0;
    const first = this.phases[0]?.onEnter ?? this.phases[0]?.pattern[0];
    if (first) {
      this.setAttack(first, ctx);
    }
  }

  setAttack(id: string, ctx: AttackContext): void {
    if (!this.attacks[id]) {
      const fallback = this.phases[this.phase]?.pattern[0] ?? Object.keys(this.attacks)[0];
      if (!fallback) return;
      id = fallback;
    }
    this.attack = id;
    this.timer = 0;
    this.ai = [0, 0, 0, 0];
    this.executedAttacks.add(id);
    this.attacks[id].onStart?.(this, ctx);
  }

  selectNextAttack(ctx: AttackContext, overrideId?: string): void {
    if (overrideId) {
      this.setAttack(overrideId, ctx);
      return;
    }
    const phaseDef = this.phases[this.phase] ?? this.phases[0];
    const pat = phaseDef.pattern;
    if (pat.length === 0) return;
    const nextId = pat[this.patternIndex % pat.length];
    this.patternIndex = (this.patternIndex + 1) % pat.length;
    this.setAttack(nextId, ctx);
  }

  /** Jump to a specific phase (used by F3 debug controls). */
  jumpToPhase(phaseIdx: number, ctx: AttackContext): void {
    const idx = Math.max(0, Math.min(this.phases.length - 1, phaseIdx));
    this.phase = idx;
    this.hp = Math.max(1, Math.round(this.maxHp * this.phases[idx].lifeRatio));
    this.patternIndex = 0;
    const enter = this.phases[idx].onEnter ?? this.phases[idx].pattern[0];
    if (enter) this.setAttack(enter, ctx);
  }

  /** Deal damage to the boss main body; returns actual damage applied. */
  damage(amount: number): number {
    if (this.invulnerable || this.dead) return 0;
    const dealt = Math.max(1, Math.round(amount));
    this.hp -= dealt;
    this.hitFlash = 6;

    if (this.hp <= 1 && this.hasDesperation && !this.desperationTriggered) {
      this.hp = 1;
      this.desperationTriggered = true;
      this.inDesperation = true;
      this.invulnerable = true;
      return dealt;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
    return dealt;
  }

  /** Override in subclasses for custom phase transitions or part ticks. */
  protected onPostUpdate(_ctx: AttackContext): void {
    // optional hook
  }

  protected checkPhaseTransition(ctx: AttackContext): void {
    if (this.inDesperation && this.attack !== 'Desperation' && this.attacks['Desperation']) {
      this.setAttack('Desperation', ctx);
      return;
    }
    const ratio = this.lifeRatio;
    for (let i = this.phases.length - 1; i > this.phase; i--) {
      if (ratio <= this.phases[i].lifeRatio) {
        this.phase = i;
        this.patternIndex = 0;
        ctx.sfx('phase');
        ctx.shake(10);
        const enter = this.phases[i].onEnter;
        if (enter && this.attacks[enter]) {
          this.setAttack(enter, ctx);
        }
        break;
      }
    }
  }

  update(ctx: AttackContext): void {
    if (this.dead) return;
    if (this.hitFlash > 0) this.hitFlash--;

    this.checkPhaseTransition(ctx);

    const def = this.attacks[this.attack];
    if (def) {
      ctx.timer = this.timer;
      def.update(this, ctx);
      this.timer++;
      if (def.duration !== undefined && this.timer >= def.duration) {
        this.selectNextAttack(ctx);
      }
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.worm) {
      this.worm.followHead(this.x, this.y, this.rotation, this.alpha);
    }

    this.onPostUpdate(ctx);
  }

  /** Returns the primary aim position for player auto-aim / homing weapons. */
  getAimTarget(): { x: number; y: number } {
    if (!this.invulnerable && this.radius > 0) {
      return { x: this.x, y: this.y };
    }
    for (const p of this.parts) {
      if (p.alive && !p.invulnerable) return { x: p.x, y: p.y };
    }
    return { x: this.x, y: this.y };
  }
}

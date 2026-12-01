import type { AudioEngine, SfxKind } from '../audio/AudioEngine';
import { createBoss, type CreateBossOptions } from '../bosses';
import type { AttackContext, Boss } from '../bosses/framework/Boss';
import { circleVsCapsule, circleVsCircle } from '../core/collision';
import type { InputSnapshot } from '../core/input';
import { ParticleSystem } from '../core/particles';
import { PROJ_CAPACITY, ProjectilePool } from '../core/projectiles';
import { Rng } from '../core/rng';
import { TelegraphManager } from '../core/telegraph';
import { type ArenaRect, Player } from '../player/Player';
import { BOSS_MAP, type BossId } from '../progression/order';

export type FightOutcome = 'playing' | 'victory' | 'defeat';

export class FightWorld {
  readonly bossId: BossId;
  readonly arena: ArenaRect;
  readonly player: Player;
  readonly boss: Boss;
  readonly projs = new ProjectilePool();
  readonly telegraphs = new TelegraphManager();
  readonly particles = new ParticleSystem();
  readonly rng: Rng;

  tickCount = 0;
  outcome: FightOutcome = 'playing';
  shakeAmount = 0;
  bannerText: string | null = null;
  bannerColor = '#f43f5e';
  bannerTicks = 0;
  totalDamageDealt = 0;

  private audio?: AudioEngine;
  private hitSfxThrottle = 0;

  constructor(
    bossId: BossId,
    weaponId: string,
    accessoryIds: readonly string[],
    opts?: CreateBossOptions & { seed?: number; audio?: AudioEngine },
  ) {
    this.bossId = bossId;
    this.audio = opts?.audio;
    this.rng = new Rng(opts?.seed ?? ((Date.now() ^ 0x5a5a5a5a) >>> 0));

    // Enlarged arenas: 1920x1080 standard, 1520x880 for Supreme Calamitas's Brimstone Box
    this.arena =
      bossId === 'supreme-calamitas'
        ? { left: -760, right: 760, top: -440, bottom: 440 }
        : { left: -960, right: 960, top: -540, bottom: 540 };

    this.player = new Player(weaponId, accessoryIds);
    this.player.x = bossId === 'wall-of-flesh' ? 280 : 0;
    this.player.y = this.arena.bottom - 140;
    this.player.onSfx = (k) => this.playSfx(k);
    this.player.onShake = (a) => this.addShake(a);

    this.boss = createBoss(bossId, opts);
    this.boss.init(this.makeAttackContext(false, 0));

    const meta = BOSS_MAP[bossId];
    this.showBanner(`${meta.name} — INFERNUM`, meta.accentHex, 130);
    this.audio?.startBossMusic(meta.bpm, meta.rootMidi, meta.stage === 'post-ml' ? 2 : 1);
  }

  private playSfx(kind: SfxKind): void {
    this.audio?.play(kind);
  }

  addShake(amount: number): void {
    this.shakeAmount = Math.max(this.shakeAmount, amount);
  }

  showBanner(text: string, color = '#f43f5e', duration = 140): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTicks = duration;
  }

  makeAttackContext(beatJustFired: boolean, beatIndex: number): AttackContext {
    return {
      playerX: this.player.x,
      playerY: this.player.y,
      playerVx: this.player.vx,
      playerVy: this.player.vy,
      arena: this.arena,
      projs: this.projs,
      telegraphs: this.telegraphs,
      particles: this.particles,
      rng: this.rng,
      timer: this.boss.timer,
      beatJustFired,
      beatIndex,
      next: (override) => this.boss.selectNextAttack(this.makeAttackContext(beatJustFired, beatIndex), override),
      sfx: (k) => this.playSfx(k),
      shake: (a) => this.addShake(a),
      banner: (txt, col) => this.showBanner(txt, col ?? '#fbbf24', 150),
    };
  }

  jumpToPhase(phaseIdx: number): void {
    this.boss.jumpToPhase(phaseIdx, this.makeAttackContext(false, 0));
  }

  update(input: InputSnapshot): void {
    if (this.outcome !== 'playing') {
      this.particles.update();
      this.shakeAmount *= 0.88;
      return;
    }

    this.tickCount++;
    if (this.hitSfxThrottle > 0) this.hitSfxThrottle--;
    if (this.bannerTicks > 0) {
      this.bannerTicks--;
      if (this.bannerTicks === 0) this.bannerText = null;
    }
    this.shakeAmount *= 0.88;
    if (this.shakeAmount < 0.15) this.shakeAmount = 0;

    this.audio?.tick(1 / 60);
    const beatFired = this.audio?.beatJustFired ?? (this.tickCount % 25 === 0);
    const beatIndex = this.audio?.beatIndex ?? Math.floor(this.tickCount / 25);

    const aimTarget = this.boss.getAimTarget();
    this.player.update(input, this.arena, this.projs, this.particles, aimTarget.x, aimTarget.y);

    const ctx = this.makeAttackContext(beatFired, beatIndex);
    this.boss.update(ctx);

    this.projs.update(this.player.x, this.player.y, aimTarget.x, aimTarget.y, 2800);
    this.telegraphs.update();
    this.particles.update();

    this.resolveCollisions();

    if (this.boss.dead) {
      this.outcome = 'victory';
      this.projs.clearHostile();
      this.telegraphs.clear();
      this.particles.burst(this.boss.x, this.boss.y, this.boss.primaryColor, 60, 14, 7);
      this.particles.burst(this.boss.x, this.boss.y, 0xffffff, 35, 10, 5);
      this.addShake(16);
      this.audio?.stopMusic();
      this.playSfx('victory');
    } else if (this.player.hp <= 0) {
      this.outcome = 'defeat';
      this.audio?.stopMusic();
      this.playSfx('death');
    }
  }

  private resolveCollisions(): void {
    const px = this.player.x;
    const py = this.player.y;
    const pr = this.player.hitboxRadius;

    // 1. Projectiles
    for (let i = 0; i < PROJ_CAPACITY; i++) {
      if (this.projs.active[i] === 0) continue;
      const bx = this.projs.x[i];
      const by = this.projs.y[i];
      const br = this.projs.radius[i];

      if (this.projs.hostile[i] === 1) {
        if (circleVsCircle(px, py, pr, bx, by, br)) {
          this.player.takeDamage(this.projs.damage[i], this.particles);
          this.projs.kill(i);
        }
      } else {
        // Player projectile vs boss / parts / worm segments
        const hit = this.hitBossWithProjectile(i, bx, by, br, this.projs.damage[i]);
        if (hit) {
          if (this.projs.pierce[i] > 0) {
            this.projs.pierce[i]--;
          } else {
            this.projs.kill(i);
          }
        }
      }
    }

    // 2. Deathray beams vs player
    for (const beam of this.telegraphs.beams) {
      const endX = beam.x + Math.cos(beam.angle) * beam.length;
      const endY = beam.y + Math.sin(beam.angle) * beam.length;
      if (circleVsCapsule(px, py, pr, beam.x, beam.y, endX, endY, beam.width * 0.42)) {
        this.player.takeDamage(beam.damage, this.particles);
      }
    }

    // 3. Boss contact damage (main body + worm segments + parts)
    if (this.boss.alpha > 0.5 && circleVsCircle(px, py, pr, this.boss.x, this.boss.y, this.boss.radius * 0.85)) {
      this.player.takeDamage(this.boss.contactDamage, this.particles);
    }
    if (this.boss.worm) {
      for (let s = 1; s < this.boss.worm.segments.length; s++) {
        const seg = this.boss.worm.segments[s];
        if (seg.alpha > 0.5 && circleVsCircle(px, py, pr, seg.x, seg.y, seg.radius * 0.78)) {
          this.player.takeDamage(Math.round(this.boss.contactDamage * 0.78), this.particles);
          break;
        }
      }
    }
    for (const part of this.boss.parts) {
      if (!part.alive) continue;
      if (circleVsCircle(px, py, pr, part.x, part.y, part.radius * 0.85)) {
        this.player.takeDamage(part.damage, this.particles);
      }
      if (part.worm) {
        for (let s = 1; s < part.worm.segments.length; s++) {
          const seg = part.worm.segments[s];
          if (circleVsCircle(px, py, pr, seg.x, seg.y, seg.radius * 0.75)) {
            this.player.takeDamage(Math.round(part.damage * 0.75), this.particles);
            break;
          }
        }
      }
    }

    // 4. Arena hazards (fire walls, brimstone box, WoF moving wall)
    const haz = this.boss.arenaHazard;
    if (haz) {
      if (haz.kind === 'fire-walls' || haz.kind === 'profaned-boundary') {
        if (px <= this.arena.left + 22 || px >= this.arena.right - 22) {
          this.player.takeDamage(haz.damagePerHit, this.particles);
        }
      } else if (haz.kind === 'brimstone-box') {
        if (
          px <= this.arena.left + 20 ||
          px >= this.arena.right - 20 ||
          py <= this.arena.top + 20 ||
          py >= this.arena.bottom - 20
        ) {
          this.player.takeDamage(haz.damagePerHit, this.particles);
        }
      } else if (haz.kind === 'moving-wall-left' && haz.wallX !== undefined) {
        if (px <= haz.wallX + 26) {
          this.player.takeDamage(haz.damagePerHit, this.particles);
          this.player.vx = Math.max(this.player.vx, 10);
        }
      }
    }
  }

  private hitBossWithProjectile(
    _projIdx: number,
    bx: number,
    by: number,
    br: number,
    dmg: number,
  ): boolean {
    // Check sub-parts first
    for (const part of this.boss.parts) {
      if (!part.alive || part.invulnerable) continue;
      if (circleVsCircle(bx, by, br, part.x, part.y, part.radius)) {
        const applied = Math.max(1, Math.round(dmg));
        part.hp -= applied;
        if (part.sharedHp) {
          this.boss.damage(applied);
        }
        if (part.hp <= 0) {
          part.hp = 0;
          part.alive = false;
          this.particles.burst(part.x, part.y, part.color, 26, 9, 6);
          this.playSfx('roar');
        }
        this.onHitBoss(bx, by, applied, part.color);
        return true;
      }
      if (part.worm) {
        for (let s = 1; s < part.worm.segments.length; s += 2) {
          const seg = part.worm.segments[s];
          if (circleVsCircle(bx, by, br, seg.x, seg.y, seg.radius)) {
            const applied = Math.max(1, Math.round(dmg * 0.55));
            part.hp -= applied;
            if (part.sharedHp) this.boss.damage(applied);
            if (part.hp <= 0) {
              part.hp = 0;
              part.alive = false;
              this.particles.burst(part.x, part.y, part.color, 28, 9, 6);
            }
            this.onHitBoss(bx, by, applied, part.color);
            return true;
          }
        }
      }
    }

    // Check main boss body
    if (!this.boss.invulnerable && circleVsCircle(bx, by, br, this.boss.x, this.boss.y, this.boss.radius)) {
      const dealt = this.boss.damage(dmg);
      if (dealt > 0) {
        this.onHitBoss(bx, by, dealt, this.boss.primaryColor);
        return true;
      }
    }

    // Check main worm body segments
    if (!this.boss.invulnerable && this.boss.worm) {
      for (let s = 1; s < this.boss.worm.segments.length; s++) {
        const seg = this.boss.worm.segments[s];
        if (seg.alpha > 0.35 && circleVsCircle(bx, by, br, seg.x, seg.y, seg.radius)) {
          const dealt = this.boss.damage(Math.round(dmg * 0.52));
          if (dealt > 0) {
            this.onHitBoss(bx, by, dealt, this.boss.primaryColor);
            return true;
          }
        }
      }
    }

    return false;
  }

  private onHitBoss(x: number, y: number, dmg: number, color: number): void {
    this.totalDamageDealt += dmg;
    this.player.addRageFromDamage(dmg, this.boss.maxHp);
    this.particles.emit(x, y, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, color, 4, 14);
    if (this.hitSfxThrottle === 0) {
      this.playSfx('hit');
      this.hitSfxThrottle = 4;
    }
  }
}

import { Application, Container, Graphics } from 'pixi.js';
import type { Boss, BossPart } from '../bosses/framework/Boss';
import type { WormChain } from '../bosses/framework/Worm';
import { clamp, lerp } from '../core/math';
import { PROJ_CAPACITY, ProjShape } from '../core/projectiles';
import { getArenaPlatforms } from '../player/Player';
import type { FightWorld } from '../world/FightWorld';

export interface RenderOptions {
  showHitbox: boolean;
  reducedFlashes: boolean;
  debugOverlay: boolean;
}

/** Procedural neon/obsidian PixiJS v8 WebGL renderer for the boss arena. */
export class ArenaRenderer {
  app!: Application;
  private worldContainer = new Container();
  private bgGfx = new Graphics();
  private arenaGfx = new Graphics();
  private telegraphGfx = new Graphics();
  private bossGfx = new Graphics();
  private playerGfx = new Graphics();
  private projGfx = new Graphics();
  private beamGfx = new Graphics();
  private particleGfx = new Graphics();
  private debugGfx = new Graphics();

  private viewWidth = 1280;
  private viewHeight = 720;
  private camScale = 1;
  private camX = 0;
  private camY = 0;
  private camOffsetX = 0;
  private camOffsetY = 0;
  private bgTick = 0;
  private stars: { x: number; y: number; r: number; a: number }[] = [];

  async init(host: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      resizeTo: host,
      backgroundColor: 0x09090d,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    });
    host.appendChild(this.app.canvas);

    // Pre-generate subtle starfield / ember dust covering the enlarged arena
    for (let i = 0; i < 140; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2600,
        y: (Math.random() - 0.5) * 1600,
        r: 1 + Math.random() * 2.2,
        a: 0.12 + Math.random() * 0.32,
      });
    }

    this.worldContainer.addChild(
      this.bgGfx,
      this.arenaGfx,
      this.telegraphGfx,
      this.bossGfx,
      this.playerGfx,
      this.projGfx,
      this.beamGfx,
      this.particleGfx,
      this.debugGfx,
    );
    this.app.stage.addChild(this.worldContainer);
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this.camOffsetX) / this.camScale,
      y: (sy - this.camOffsetY) / this.camScale,
    };
  }

  renderAmbientBackdrop(): void {
    this.bgTick++;
    this.viewWidth = this.app.screen.width;
    this.viewHeight = this.app.screen.height;
    this.camScale = Math.min(this.viewWidth / 1360, this.viewHeight / 780);
    this.camX = 0;
    this.camY = 0;
    this.camOffsetX = this.viewWidth * 0.5;
    this.camOffsetY = this.viewHeight * 0.5;
    this.worldContainer.position.set(this.camOffsetX, this.camOffsetY);
    this.worldContainer.scale.set(this.camScale);

    this.arenaGfx.clear();
    this.telegraphGfx.clear();
    this.bossGfx.clear();
    this.playerGfx.clear();
    this.projGfx.clear();
    this.beamGfx.clear();
    this.particleGfx.clear();
    this.debugGfx.clear();

    this.drawBackdrop(0xd946ef, 0xf43f5e);
  }

  renderWorld(world: FightWorld, alpha: number, opts: RenderOptions): void {
    this.bgTick++;
    this.viewWidth = this.app.screen.width;
    this.viewHeight = this.app.screen.height;

    // Comfortable Terraria-like zoom (~1420x820 visible window) with smooth camera following inside the enlarged arena
    const fitAllScale = Math.min(
      this.viewWidth / (world.arena.right - world.arena.left + 120),
      this.viewHeight / (world.arena.bottom - world.arena.top + 130),
    );
    const desiredScale = Math.min(this.viewWidth / 1420, this.viewHeight / 820);
    this.camScale = Math.max(fitAllScale, desiredScale);

    const halfVisW = (this.viewWidth * 0.5) / this.camScale;
    const halfVisH = (this.viewHeight * 0.5) / this.camScale;
    const padX = 75;
    const padY = 85;
    const minCamX = world.arena.left - padX + halfVisW;
    const maxCamX = world.arena.right + padX - halfVisW;
    const minCamY = world.arena.top - padY + halfVisH;
    const maxCamY = world.arena.bottom + padY - halfVisH;

    const px = lerp(world.player.prevX, world.player.x, alpha);
    const py = lerp(world.player.prevY, world.player.y, alpha);
    const targetX = minCamX < maxCamX ? clamp(px, minCamX, maxCamX) : 0;
    const targetY = minCamY < maxCamY ? clamp(py, minCamY, maxCamY) : 0;
    this.camX = lerp(this.camX, targetX, 0.14);
    this.camY = lerp(this.camY, targetY, 0.14);

    const shake = opts.reducedFlashes ? world.shakeAmount * 0.25 : world.shakeAmount;
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 2 : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 2 : 0;

    this.camOffsetX = this.viewWidth * 0.5 - this.camX * this.camScale + sx;
    this.camOffsetY = this.viewHeight * 0.5 - this.camY * this.camScale + sy;
    this.worldContainer.position.set(this.camOffsetX, this.camOffsetY);
    this.worldContainer.scale.set(this.camScale);

    this.drawBackdrop(world.boss.primaryColor, world.boss.secondaryColor);
    this.drawArena(world);
    this.drawTelegraphs(world);
    this.drawBoss(world.boss, opts.reducedFlashes);
    this.drawPlayer(world, alpha, opts.showHitbox);
    this.drawProjectiles(world, alpha);
    this.drawBeams(world, opts.reducedFlashes);
    this.drawParticles(world);
    this.drawDebug(world, opts.debugOverlay);
  }

  private drawBackdrop(c1: number, c2: number): void {
    const g = this.bgGfx;
    g.clear();
    // Subtle deep atmospheric nebula glow
    const pulse = 0.08 + Math.sin(this.bgTick * 0.015) * 0.025;
    g.circle(-420, -240, 560).fill({ color: c1, alpha: pulse * 0.65 });
    g.circle(460, 220, 520).fill({ color: c2, alpha: pulse * 0.45 });

    for (const s of this.stars) {
      const y = ((s.y + this.bgTick * 0.18 + 800) % 1600) - 800;
      g.circle(s.x, y, s.r).fill({ color: 0xe2e8f0, alpha: s.a });
    }
  }

  private drawArena(world: FightWorld): void {
    const g = this.arenaGfx;
    g.clear();
    const { left, right, top, bottom } = world.arena;
    const w = right - left;
    const h = bottom - top;

    // Dark obsidian arena plate
    g.rect(left, top, w, h).fill({ color: 0x0d0f16, alpha: 0.72 });

    // Three horizontal Terraria-style boss arena platforms
    for (const py of getArenaPlatforms(world.arena)) {
      g.moveTo(left + 32, py)
        .lineTo(right - 32, py)
        .stroke({ width: 2.5, color: 0x334155, alpha: 0.7 });
    }

    // Floor line
    g.moveTo(left, bottom)
      .lineTo(right, bottom)
      .stroke({ width: 4, color: 0x475569, alpha: 0.9 });

    // Arena border (hazard-aware!)
    const haz = world.boss.arenaHazard;
    const borderCol = haz ? haz.color : 0x334155;
    const borderW = haz ? 4 : 2;
    g.rect(left, top, w, h).stroke({ width: borderW, color: borderCol, alpha: haz ? 0.92 : 0.65 });

    if (haz) {
      if (haz.kind === 'fire-walls' || haz.kind === 'profaned-boundary') {
        g.rect(left, top, 18, h).fill({ color: haz.color, alpha: 0.28 });
        g.rect(right - 18, top, 18, h).fill({ color: haz.color, alpha: 0.28 });
      } else if (haz.kind === 'brimstone-box') {
        g.rect(left - 6, top - 6, w + 12, h + 12).stroke({ width: 8, color: haz.color, alpha: 0.22 });
      } else if (haz.kind === 'moving-wall-left' && haz.wallX !== undefined) {
        g.rect(left, top, Math.max(10, haz.wallX - left), h).fill({ color: 0x7c2d12, alpha: 0.58 });
        g.moveTo(haz.wallX, top)
          .lineTo(haz.wallX, bottom)
          .stroke({ width: 8, color: 0xf97316, alpha: 0.95 });
      }
    }
  }

  private drawTelegraphs(world: FightWorld): void {
    const g = this.telegraphGfx;
    g.clear();
    for (const t of world.telegraphs.telegraphs) {
      const progress = t.age / Math.max(1, t.duration);
      const fade = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) * 0.45;
      const a = Math.max(0.15, Math.min(0.85, fade));

      if (t.kind === 'line') {
        g.moveTo(t.x, t.y)
          .lineTo(t.x2, t.y2)
          .stroke({ width: t.width * (1.2 - progress * 0.4), color: t.color, alpha: a * 0.8 });
        g.moveTo(t.x, t.y)
          .lineTo(t.x2, t.y2)
          .stroke({ width: 1.5, color: 0xffffff, alpha: a * 0.6 });
      } else if (t.kind === 'ring') {
        const r = t.radius * (0.45 + progress * 0.6);
        g.circle(t.x, t.y, r).stroke({ width: t.width, color: t.color, alpha: a });
      } else if (t.kind === 'portal') {
        const r = t.radius * Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5);
        g.circle(t.x, t.y, r).fill({ color: t.color, alpha: a * 0.28 });
        g.circle(t.x, t.y, r).stroke({ width: 4, color: t.color, alpha: a });
        g.circle(t.x, t.y, r * 0.65).stroke({ width: 2, color: 0xffffff, alpha: a * 0.7 });
      }
    }
  }

  private drawBoss(boss: Boss, reducedFlashes: boolean): void {
    const g = this.bossGfx;
    g.clear();

    // Draw worm body first (tail -> head)
    if (boss.worm) {
      this.drawWorm(g, boss.worm, boss.hitFlash > 0 && !reducedFlashes);
    }

    // Draw sub-parts (and their worms like Thanatos / Sepulcher)
    for (const p of boss.parts) {
      if (!p.alive) continue;
      if (p.worm) {
        this.drawWorm(g, p.worm, false);
      }
      this.drawPart(g, p);
    }

    // Draw main boss silhouette
    const fillCol = boss.hitFlash > 0 && !reducedFlashes ? 0xffffff : boss.primaryColor;
    const a = boss.alpha;
    const r = boss.radius;

    // Outer neon aura
    g.circle(boss.x, boss.y, r * 1.38).fill({ color: boss.primaryColor, alpha: 0.16 * a });

    if (boss.invulnerable) {
      g.circle(boss.x, boss.y, r * 1.25).stroke({ width: 3, color: 0x38bdf8, alpha: 0.75 * a });
    }

    switch (boss.visualShape) {
      case 'eye':
      case 'twins': {
        g.circle(boss.x, boss.y, r).fill({ color: 0x1e1b24, alpha: a });
        g.circle(boss.x, boss.y, r).stroke({ width: 4, color: fillCol, alpha: a });
        const ix = boss.x + Math.cos(boss.rotation) * (r * 0.32);
        const iy = boss.y + Math.sin(boss.rotation) * (r * 0.32);
        g.circle(ix, iy, r * 0.42).fill({ color: fillCol, alpha: a });
        g.circle(ix, iy, r * 0.18).fill({ color: 0x09090d, alpha: a });
        break;
      }
      case 'skull': {
        g.circle(boss.x, boss.y, r).fill({ color: 0x1e293b, alpha: a });
        g.circle(boss.x, boss.y, r).stroke({ width: 4, color: fillCol, alpha: a });
        g.circle(boss.x - r * 0.34, boss.y - r * 0.12, r * 0.2).fill({ color: boss.secondaryColor, alpha: a });
        g.circle(boss.x + r * 0.34, boss.y - r * 0.12, r * 0.2).fill({ color: boss.secondaryColor, alpha: a });
        g.rect(boss.x - r * 0.35, boss.y + r * 0.28, r * 0.7, r * 0.22).fill({ color: fillCol, alpha: 0.85 * a });
        break;
      }
      case 'witch': {
        // Diamond witch silhouette + glowing halo
        g.circle(boss.x, boss.y, r * 1.15).stroke({ width: 2.5, color: boss.secondaryColor, alpha: 0.55 * a });
        g.poly([
          boss.x, boss.y - r * 1.25,
          boss.x + r * 0.9, boss.y,
          boss.x, boss.y + r * 1.25,
          boss.x - r * 0.9, boss.y,
        ])
          .fill({ color: 0x260910, alpha: a })
          .stroke({ width: 4, color: fillCol, alpha: a });
        g.circle(boss.x, boss.y, r * 0.38).fill({ color: boss.secondaryColor, alpha: a });
        break;
      }
      case 'dragon':
      case 'goddess': {
        // Winged emblem
        const flap = Math.sin(this.bgTick * 0.2) * 16;
        g.poly([
          boss.x, boss.y - r * 0.5,
          boss.x - r * 2.1, boss.y - r * 0.9 + flap,
          boss.x - r * 1.2, boss.y + r * 0.6,
        ]).fill({ color: fillCol, alpha: 0.65 * a });
        g.poly([
          boss.x, boss.y - r * 0.5,
          boss.x + r * 2.1, boss.y - r * 0.9 + flap,
          boss.x + r * 1.2, boss.y + r * 0.6,
        ]).fill({ color: fillCol, alpha: 0.65 * a });
        g.circle(boss.x, boss.y, r * 0.88).fill({ color: 0x1e130b, alpha: a }).stroke({ width: 4, color: fillCol, alpha: a });
        g.circle(boss.x, boss.y, r * 0.36).fill({ color: boss.secondaryColor, alpha: a });
        break;
      }
      case 'mech':
      case 'moonlord': {
        // Hexagonal warframe core
        const pts: number[] = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
          pts.push(boss.x + Math.cos(ang) * r, boss.y + Math.sin(ang) * r);
        }
        g.poly(pts).fill({ color: 0x0f172a, alpha: a }).stroke({ width: 4, color: fillCol, alpha: a });
        g.circle(boss.x, boss.y, r * 0.42).fill({ color: boss.secondaryColor, alpha: a });
        break;
      }
      default: {
        // Worm head / Wall / Cultist
        const c = Math.cos(boss.rotation);
        const s = Math.sin(boss.rotation);
        g.poly([
          boss.x + c * r * 1.35, boss.y + s * r * 1.35,
          boss.x + (-s * r * 0.9 - c * r * 0.6), boss.y + (c * r * 0.9 - s * r * 0.6),
          boss.x + (s * r * 0.9 - c * r * 0.6), boss.y + (-c * r * 0.9 - s * r * 0.6),
        ])
          .fill({ color: 0x18181f, alpha: a })
          .stroke({ width: 4, color: fillCol, alpha: a });
        g.circle(boss.x + c * r * 0.3, boss.y + s * r * 0.3, r * 0.28).fill({ color: boss.secondaryColor, alpha: a });
      }
    }
  }

  private drawWorm(g: Graphics, worm: WormChain, flash: boolean): void {
    for (let i = worm.segments.length - 1; i >= 1; i--) {
      const seg = worm.segments[i];
      if (seg.alpha <= 0.05) continue;
      const col = flash ? 0xffffff : worm.bodyColor;
      g.circle(seg.x, seg.y, seg.radius)
        .fill({ color: col, alpha: 0.92 * seg.alpha })
        .stroke({ width: 2.5, color: worm.accentColor, alpha: 0.9 * seg.alpha });
      g.circle(seg.x, seg.y, seg.radius * 0.34).fill({ color: worm.accentColor, alpha: 0.7 * seg.alpha });
    }
  }

  private drawPart(g: Graphics, p: BossPart): void {
    const a = p.alpha ?? 1;
    g.circle(p.x, p.y, p.radius * 1.25).fill({ color: p.color, alpha: 0.16 * a });
    g.circle(p.x, p.y, p.radius)
      .fill({ color: 0x131722, alpha: a })
      .stroke({ width: 3.5, color: p.color, alpha: a });
    const ix = p.x + Math.cos(p.rotation) * (p.radius * 0.32);
    const iy = p.y + Math.sin(p.rotation) * (p.radius * 0.32);
    g.circle(ix, iy, p.radius * 0.35).fill({ color: p.accentColor ?? p.color, alpha: a });
  }

  private drawPlayer(world: FightWorld, alpha: number, showHitbox: boolean): void {
    const g = this.playerGfx;
    g.clear();
    const p = world.player;
    const x = lerp(p.prevX, p.x, alpha);
    const y = lerp(p.prevY, p.y, alpha);
    const blink = p.iframes > 0 && Math.floor(p.iframes / 4) % 2 === 0;
    const playerAlpha = blink ? 0.45 : 1;

    // Adrenaline / Rage aura
    if (p.adrenalineActiveTicks > 0) {
      g.circle(x, y, 26).stroke({ width: 3, color: 0x38bdf8, alpha: 0.85 });
    }
    if (p.rageActiveTicks > 0) {
      g.circle(x, y, 22).stroke({ width: 3, color: 0xef4444, alpha: 0.85 });
    }

    // Stylized Terraria/Infernum neon avatar (diamond cloak + visor)
    g.poly([x, y - 16, x + 12, y, x, y + 16, x - 12, y])
      .fill({ color: 0x0f172a, alpha: playerAlpha })
      .stroke({ width: 2.5, color: 0x38bdf8, alpha: playerAlpha });
    g.circle(x + p.facing * 4, y - 3, 3.2).fill({ color: 0xfef08a, alpha: playerAlpha });

    // Precise bullet-hell hitbox core
    if (showHitbox) {
      g.circle(x, y, p.hitboxRadius)
        .fill({ color: 0xffffff, alpha: 0.85 })
        .stroke({ width: 1.5, color: 0xef4444, alpha: 0.95 });
    }
  }

  private drawProjectiles(world: FightWorld, alpha: number): void {
    const g = this.projGfx;
    g.clear();
    const pool = world.projs;

    for (let i = 0; i < PROJ_CAPACITY; i++) {
      if (pool.active[i] === 0) continue;
      const x = lerp(pool.prevX[i], pool.x[i], alpha);
      const y = lerp(pool.prevY[i], pool.y[i], alpha);
      const r = pool.radius[i];
      const col = pool.color[i];
      const shape = pool.shape[i];

      // Subtle glow halo
      g.circle(x, y, r * 1.45).fill({ color: col, alpha: 0.22 });

      if (shape === ProjShape.Diamond) {
        g.poly([x, y - r * 1.25, x + r, y, x, y + r * 1.25, x - r, y]).fill({ color: col });
        g.circle(x, y, r * 0.42).fill({ color: 0xffffff, alpha: 0.9 });
      } else if (shape === ProjShape.Bolt || shape === ProjShape.Slash) {
        const ang = Math.atan2(pool.vy[i], pool.vx[i]);
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const len = shape === ProjShape.Slash ? r * 1.9 : r * 1.7;
        g.moveTo(x - c * len, y - s * len)
          .lineTo(x + c * len, y + s * len)
          .stroke({ width: r * 0.95, color: col, cap: 'round' });
        g.moveTo(x - c * len * 0.6, y - s * len * 0.6)
          .lineTo(x + c * len * 0.6, y + s * len * 0.6)
          .stroke({ width: r * 0.38, color: 0xffffff, cap: 'round' });
      } else if (shape === ProjShape.Star) {
        g.poly([
          x, y - r * 1.35,
          x + r * 0.42, y - r * 0.42,
          x + r * 1.35, y,
          x + r * 0.42, y + r * 0.42,
          x, y + r * 1.35,
          x - r * 0.42, y + r * 0.42,
          x - r * 1.35, y,
          x - r * 0.42, y - r * 0.42,
        ]).fill({ color: col });
        g.circle(x, y, r * 0.42).fill({ color: 0xffffff });
      } else {
        // Orb / Skull / Ring
        g.circle(x, y, r).fill({ color: col });
        g.circle(x, y, r * 0.48).fill({ color: 0xffffff, alpha: 0.88 });
      }
    }
  }

  private drawBeams(world: FightWorld, reducedFlashes: boolean): void {
    const g = this.beamGfx;
    g.clear();
    for (const b of world.telegraphs.beams) {
      const lifeT = b.age / Math.max(1, b.duration);
      const scale = lifeT < 0.12 ? lifeT / 0.12 : lifeT > 0.85 ? (1 - lifeT) / 0.15 : 1;
      const w = b.width * Math.max(0.1, scale);
      const ex = b.x + Math.cos(b.angle) * b.length;
      const ey = b.y + Math.sin(b.angle) * b.length;

      g.moveTo(b.x, b.y)
        .lineTo(ex, ey)
        .stroke({ width: w * 1.6, color: b.color, alpha: reducedFlashes ? 0.2 : 0.34, cap: 'round' });
      g.moveTo(b.x, b.y)
        .lineTo(ex, ey)
        .stroke({ width: w, color: b.color, alpha: 0.92, cap: 'round' });
      g.moveTo(b.x, b.y)
        .lineTo(ex, ey)
        .stroke({ width: w * 0.42, color: b.coreColor, alpha: 0.95, cap: 'round' });
    }
  }

  private drawParticles(world: FightWorld): void {
    const g = this.particleGfx;
    g.clear();
    const ps = world.particles;
    for (let i = 0; i < ps.active.length; i++) {
      if (ps.active[i] === 0) continue;
      const t = 1 - ps.age[i] / Math.max(1, ps.maxAge[i]);
      g.circle(ps.x[i], ps.y[i], ps.size[i] * t).fill({ color: ps.color[i], alpha: t * 0.85 });
    }
  }

  private drawDebug(world: FightWorld, enabled: boolean): void {
    const g = this.debugGfx;
    g.clear();
    if (!enabled) return;
    g.circle(world.boss.x, world.boss.y, world.boss.radius).stroke({ width: 1.5, color: 0x4ade80 });
    for (const p of world.boss.parts) {
      if (p.alive) g.circle(p.x, p.y, p.radius).stroke({ width: 1.5, color: 0xfacc15 });
    }
    g.circle(world.player.x, world.player.y, world.player.hitboxRadius).stroke({
      width: 1.5,
      color: 0x38bdf8,
    });
  }
}

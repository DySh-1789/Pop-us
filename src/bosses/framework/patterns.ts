import { angleTo, fromAngle, lerp, TAU } from '../../core/math';
import { ProjBehavior, ProjShape } from '../../core/projectiles';
import type { AttackContext, Boss } from './Boss';

/** Smoothly hover toward a target offset from the player. */
export function hoverToward(
  boss: Boss,
  targetX: number,
  targetY: number,
  maxSpeed = 11,
  inertia = 0.09,
): void {
  const dx = targetX - boss.x;
  const dy = targetY - boss.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(maxSpeed, d * 0.14);
  const dvx = (dx / d) * speed;
  const dvy = (dy / d) * speed;
  boss.vx = lerp(boss.vx, dvx, inertia);
  boss.vy = lerp(boss.vy, dvy, inertia);
}

/** Fire an even ring of hostile projectiles. */
export function fireRing(
  ctx: AttackContext,
  x: number,
  y: number,
  count: number,
  speed: number,
  damage: number,
  color: number,
  opts?: {
    angleOffset?: number;
    radius?: number;
    shape?: ProjShape;
    behavior?: ProjBehavior;
    p0?: number;
    p1?: number;
    ttl?: number;
  },
): void {
  const offset = opts?.angleOffset ?? 0;
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * TAU;
    const v = fromAngle(a, speed);
    ctx.projs.spawn({
      x,
      y,
      vx: v.x,
      vy: v.y,
      radius: opts?.radius ?? 7,
      damage,
      hostile: true,
      ttl: opts?.ttl ?? 240,
      color,
      shape: opts?.shape ?? ProjShape.Orb,
      behavior: opts?.behavior ?? ProjBehavior.Linear,
      p0: opts?.p0,
      p1: opts?.p1,
    });
  }
}

/** Fire an aimed fan of projectiles toward a target point. */
export function fireFan(
  ctx: AttackContext,
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  count: number,
  spreadRad: number,
  speed: number,
  damage: number,
  color: number,
  opts?: {
    radius?: number;
    shape?: ProjShape;
    behavior?: ProjBehavior;
    p0?: number;
    p1?: number;
    ttl?: number;
  },
): void {
  const base = angleTo(x, y, targetX, targetY);
  for (let i = 0; i < count; i++) {
    const off = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * spreadRad;
    const v = fromAngle(base + off, speed);
    ctx.projs.spawn({
      x,
      y,
      vx: v.x,
      vy: v.y,
      radius: opts?.radius ?? 7,
      damage,
      hostile: true,
      ttl: opts?.ttl ?? 220,
      color,
      shape: opts?.shape ?? ProjShape.Bolt,
      behavior: opts?.behavior ?? ProjBehavior.Linear,
      p0: opts?.p0,
      p1: opts?.p1,
    });
  }
}

/** Spawn a wall of projectiles from an arena edge (like Infernum SCal / DoG laser walls). */
export function fireEdgeWall(
  ctx: AttackContext,
  side: 'left' | 'right' | 'top' | 'bottom',
  count: number,
  speed: number,
  damage: number,
  color: number,
  gapIndex = -1,
  shape: ProjShape = ProjShape.Bolt,
): void {
  const { left, right, top, bottom } = ctx.arena;
  for (let i = 0; i < count; i++) {
    if (i === gapIndex || i === gapIndex + 1) continue;
    const t = (i + 0.5) / count;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    if (side === 'left') {
      x = left - 16;
      y = lerp(top + 24, bottom - 24, t);
      vx = speed;
    } else if (side === 'right') {
      x = right + 16;
      y = lerp(top + 24, bottom - 24, t);
      vx = -speed;
    } else if (side === 'top') {
      x = lerp(left + 24, right - 24, t);
      y = top - 16;
      vy = speed;
    } else {
      x = lerp(left + 24, right - 24, t);
      y = bottom + 16;
      vy = -speed;
    }
    ctx.projs.spawn({
      x,
      y,
      vx,
      vy,
      radius: 8,
      damage,
      hostile: true,
      ttl: 300,
      color,
      shape,
    });
  }
}

/** Fire an Infernum laser grid (telegraphs followed by horizontal/vertical beams). */
export function spawnLaserGrid(
  ctx: AttackContext,
  orientation: 'horizontal' | 'vertical' | 'cross',
  count: number,
  color: number,
  telegraphTicks: number,
  beamTicks: number,
  damage: number,
  phaseOffset = 0,
): void {
  const { left, right, top, bottom } = ctx.arena;
  const doHoriz = orientation === 'horizontal' || orientation === 'cross';
  const doVert = orientation === 'vertical' || orientation === 'cross';

  if (doHoriz) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5 + phaseOffset) / count;
      const y = lerp(top + 30, bottom - 30, t % 1);
      if (telegraphTicks > 0) {
        ctx.telegraphs.addLine(left, y, right, y, color, telegraphTicks, 5);
      } else {
        ctx.telegraphs.addBeam({
          x: left,
          y,
          angle: 0,
          length: right - left,
          width: 18,
          color,
          coreColor: 0xffffff,
          damage,
          duration: beamTicks,
          angularVel: 0,
        });
      }
    }
  }

  if (doVert) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5 + phaseOffset) / count;
      const x = lerp(left + 30, right - 30, t % 1);
      if (telegraphTicks > 0) {
        ctx.telegraphs.addLine(x, top, x, bottom, color, telegraphTicks, 5);
      } else {
        ctx.telegraphs.addBeam({
          x,
          y: top,
          angle: Math.PI / 2,
          length: bottom - top,
          width: 18,
          color,
          coreColor: 0xffffff,
          damage,
          duration: beamTicks,
          angularVel: 0,
        });
      }
    }
  }
}

/** Telegraph then perform a fast dash toward predicted player position. */
export function runTelegraphedDash(
  boss: Boss,
  ctx: AttackContext,
  opts: {
    telegraphTicks: number;
    dashTicks: number;
    dashSpeed: number;
    predict?: number;
    color?: number;
    trailColor?: number;
    onDashTick?: () => void;
    onDone?: () => void;
  },
): void {
  const { telegraphTicks, dashTicks, dashSpeed, predict = 12 } = opts;
  if (ctx.timer === 0) {
    const px = ctx.playerX + ctx.playerVx * predict;
    const py = ctx.playerY + ctx.playerVy * predict;
    const ang = angleTo(boss.x, boss.y, px, py);
    boss.ai[0] = ang;
    boss.rotation = ang;
    ctx.telegraphs.addRayLine(boss.x, boss.y, ang, 1100, opts.color ?? boss.primaryColor, telegraphTicks, 6);
    ctx.sfx('telegraph');
  }
  if (ctx.timer < telegraphTicks) {
    boss.vx *= 0.85;
    boss.vy *= 0.85;
  } else if (ctx.timer === telegraphTicks) {
    const v = fromAngle(boss.ai[0], dashSpeed);
    boss.vx = v.x;
    boss.vy = v.y;
    ctx.sfx('roar');
  } else if (ctx.timer < telegraphTicks + dashTicks) {
    boss.vx *= 0.985;
    boss.vy *= 0.985;
    if (ctx.timer % 2 === 0) {
      ctx.particles.emit(
        boss.x,
        boss.y,
        -boss.vx * 0.2,
        -boss.vy * 0.2,
        opts.trailColor ?? boss.secondaryColor,
        7,
        18,
      );
    }
    opts.onDashTick?.();
  } else {
    boss.vx *= 0.8;
    boss.vy *= 0.8;
    opts.onDone?.();
  }
}

import { angleTo, fromAngle, lerpAngle } from './math';

export const PROJ_CAPACITY = 4096;

/** Behavior flags for Structure-of-Arrays projectile pool. */
export const enum ProjBehavior {
  Linear = 0,
  Accelerate = 1,
  Homing = 2,
  Gravity = 3,
  SineWave = 4,
  ExplodeRing = 5,
  Boomerang = 6,
  SpinOrbit = 7,
}

export const enum ProjShape {
  Orb = 0,
  Bolt = 1,
  Diamond = 2,
  Star = 3,
  Ring = 4,
  Skull = 5,
  Slash = 6,
}

export interface SpawnProjOpts {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius?: number;
  damage: number;
  hostile: boolean;
  ttl?: number;
  color: number;
  shape?: ProjShape;
  behavior?: ProjBehavior;
  /** Extra params depending on behavior:
   * Accelerate: p0 = accel factor per tick (e.g. 1.03), p1 = maxSpeed
   * Homing: p0 = turnRate (rad/tick), p1 = speed
   * Gravity: p0 = gravity ay/tick
   * SineWave: p0 = amplitude, p1 = freq (rad/tick)
   * ExplodeRing: p0 = childCount, p1 = childSpeed
   * Boomerang: p0 = returnDelayTicks, p1 = returnAccel
   * SpinOrbit: p0 = angularVel, p1 = radialSpeed
   */
  p0?: number;
  p1?: number;
  pierce?: number;
}

export class ProjectilePool {
  readonly capacity = PROJ_CAPACITY;
  readonly active = new Uint8Array(PROJ_CAPACITY);
  readonly hostile = new Uint8Array(PROJ_CAPACITY);
  readonly shape = new Uint8Array(PROJ_CAPACITY);
  readonly behavior = new Uint8Array(PROJ_CAPACITY);

  readonly x = new Float32Array(PROJ_CAPACITY);
  readonly y = new Float32Array(PROJ_CAPACITY);
  readonly prevX = new Float32Array(PROJ_CAPACITY);
  readonly prevY = new Float32Array(PROJ_CAPACITY);
  readonly vx = new Float32Array(PROJ_CAPACITY);
  readonly vy = new Float32Array(PROJ_CAPACITY);
  readonly radius = new Float32Array(PROJ_CAPACITY);
  readonly damage = new Float32Array(PROJ_CAPACITY);
  readonly ttl = new Int32Array(PROJ_CAPACITY);
  readonly age = new Int32Array(PROJ_CAPACITY);
  readonly color = new Uint32Array(PROJ_CAPACITY);
  readonly p0 = new Float32Array(PROJ_CAPACITY);
  readonly p1 = new Float32Array(PROJ_CAPACITY);
  readonly pierce = new Int16Array(PROJ_CAPACITY);

  private freeHead = 0;
  private activeCount = 0;

  get count(): number {
    return this.activeCount;
  }

  spawn(opts: SpawnProjOpts): number {
    let idx = -1;
    for (let tries = 0; tries < PROJ_CAPACITY; tries++) {
      const candidate = (this.freeHead + tries) & (PROJ_CAPACITY - 1);
      if (this.active[candidate] === 0) {
        idx = candidate;
        this.freeHead = (candidate + 1) & (PROJ_CAPACITY - 1);
        break;
      }
    }
    if (idx === -1) {
      // Pool full: recycle oldest/next slot
      idx = this.freeHead;
      this.freeHead = (this.freeHead + 1) & (PROJ_CAPACITY - 1);
      this.activeCount--;
    }

    this.active[idx] = 1;
    this.hostile[idx] = opts.hostile ? 1 : 0;
    this.shape[idx] = opts.shape ?? ProjShape.Orb;
    this.behavior[idx] = opts.behavior ?? ProjBehavior.Linear;
    this.x[idx] = opts.x;
    this.y[idx] = opts.y;
    this.prevX[idx] = opts.x;
    this.prevY[idx] = opts.y;
    this.vx[idx] = opts.vx;
    this.vy[idx] = opts.vy;
    this.radius[idx] = opts.radius ?? 7;
    this.damage[idx] = opts.damage;
    this.ttl[idx] = opts.ttl ?? 240;
    this.age[idx] = 0;
    this.color[idx] = opts.color;
    this.p0[idx] = opts.p0 ?? 0;
    this.p1[idx] = opts.p1 ?? 0;
    this.pierce[idx] = opts.pierce ?? 0;
    this.activeCount++;
    return idx;
  }

  kill(idx: number): void {
    if (this.active[idx] === 1) {
      this.active[idx] = 0;
      this.activeCount--;
    }
  }

  clear(): void {
    this.active.fill(0);
    this.activeCount = 0;
    this.freeHead = 0;
  }

  clearHostile(): void {
    for (let i = 0; i < PROJ_CAPACITY; i++) {
      if (this.active[i] === 1 && this.hostile[i] === 1) {
        this.active[i] = 0;
        this.activeCount--;
      }
    }
  }

  update(targetX: number, targetY: number, bossX: number, bossY: number, boundsHalf = 2200): void {
    const cap = PROJ_CAPACITY;
    for (let i = 0; i < cap; i++) {
      if (this.active[i] === 0) continue;

      this.prevX[i] = this.x[i];
      this.prevY[i] = this.y[i];
      this.age[i]++;
      this.ttl[i]--;

      const beh = this.behavior[i];
      if (beh === ProjBehavior.Accelerate) {
        const factor = this.p0[i] || 1.03;
        const maxSpd = this.p1[i] || 18;
        let nvx = this.vx[i] * factor;
        let nvy = this.vy[i] * factor;
        const spd = Math.hypot(nvx, nvy);
        if (spd > maxSpd) {
          const s = maxSpd / spd;
          nvx *= s;
          nvy *= s;
        }
        this.vx[i] = nvx;
        this.vy[i] = nvy;
      } else if (beh === ProjBehavior.Homing) {
        const tx = this.hostile[i] === 1 ? targetX : bossX;
        const ty = this.hostile[i] === 1 ? targetY : bossY;
        const turnRate = this.p0[i] || 0.04;
        const speed = this.p1[i] || Math.hypot(this.vx[i], this.vy[i]) || 8;
        const curAng = Math.atan2(this.vy[i], this.vx[i]);
        const desired = angleTo(this.x[i], this.y[i], tx, ty);
        const nextAng = lerpAngle(curAng, desired, turnRate);
        this.vx[i] = Math.cos(nextAng) * speed;
        this.vy[i] = Math.sin(nextAng) * speed;
      } else if (beh === ProjBehavior.Gravity) {
        this.vy[i] += this.p0[i] || 0.25;
      } else if (beh === ProjBehavior.SineWave) {
        const amp = this.p0[i] || 0.45;
        const freq = this.p1[i] || 0.16;
        const baseAng = Math.atan2(this.vy[i], this.vx[i]);
        const perpX = -Math.sin(baseAng);
        const perpY = Math.cos(baseAng);
        const wave = Math.cos(this.age[i] * freq) * amp;
        this.x[i] += perpX * wave;
        this.y[i] += perpY * wave;
      } else if (beh === ProjBehavior.Boomerang) {
        const delay = this.p0[i] || 22;
        if (this.age[i] > delay) {
          const acc = this.p1[i] || 0.6;
          const dx = targetX - this.x[i];
          const dy = targetY - this.y[i];
          const d = Math.hypot(dx, dy) || 1;
          this.vx[i] += (dx / d) * acc;
          this.vy[i] += (dy / d) * acc;
        }
      } else if (beh === ProjBehavior.SpinOrbit) {
        const omega = this.p0[i] || 0.05;
        const vx = this.vx[i];
        const vy = this.vy[i];
        const c = Math.cos(omega);
        const s = Math.sin(omega);
        this.vx[i] = vx * c - vy * s;
        this.vy[i] = vx * s + vy * c;
      }

      this.x[i] += this.vx[i];
      this.y[i] += this.vy[i];

      if (this.ttl[i] <= 0) {
        if (beh === ProjBehavior.ExplodeRing && this.hostile[i] === 1) {
          const count = Math.max(4, Math.min(20, Math.round(this.p0[i] || 8)));
          const spd = this.p1[i] || 7;
          const ex = this.x[i];
          const ey = this.y[i];
          const col = this.color[i];
          const dmg = this.damage[i];
          this.kill(i);
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2;
            const v = fromAngle(ang, spd);
            this.spawn({
              x: ex,
              y: ey,
              vx: v.x,
              vy: v.y,
              radius: 6,
              damage: dmg,
              hostile: true,
              ttl: 150,
              color: col,
              shape: ProjShape.Diamond,
            });
          }
          continue;
        }
        this.kill(i);
        continue;
      }

      if (
        Math.abs(this.x[i]) > boundsHalf ||
        Math.abs(this.y[i]) > boundsHalf
      ) {
        this.kill(i);
      }
    }
  }
}

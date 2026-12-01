export type TelegraphKind = 'line' | 'ring' | 'portal' | 'box';

export interface Telegraph {
  kind: TelegraphKind;
  x: number;
  y: number;
  x2: number;
  y2: number;
  radius: number;
  width: number;
  color: number;
  age: number;
  duration: number;
}

export interface Deathray {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: number;
  coreColor: number;
  damage: number;
  age: number;
  duration: number;
  /** Optional angular velocity per tick (rad/tick). */
  angularVel: number;
  /** Optional callback/anchor id updated by boss each tick. */
  tag?: string;
}

export class TelegraphManager {
  readonly telegraphs: Telegraph[] = [];
  readonly beams: Deathray[] = [];

  addLine(
    x: number,
    y: number,
    x2: number,
    y2: number,
    color: number,
    duration: number,
    width = 4,
  ): Telegraph {
    const t: Telegraph = {
      kind: 'line',
      x,
      y,
      x2,
      y2,
      radius: 0,
      width,
      color,
      age: 0,
      duration,
    };
    this.telegraphs.push(t);
    return t;
  }

  addRayLine(
    x: number,
    y: number,
    angle: number,
    length: number,
    color: number,
    duration: number,
    width = 5,
  ): Telegraph {
    return this.addLine(
      x,
      y,
      x + Math.cos(angle) * length,
      y + Math.sin(angle) * length,
      color,
      duration,
      width,
    );
  }

  addRing(x: number, y: number, radius: number, color: number, duration: number, width = 3): Telegraph {
    const t: Telegraph = {
      kind: 'ring',
      x,
      y,
      x2: x,
      y2: y,
      radius,
      width,
      color,
      age: 0,
      duration,
    };
    this.telegraphs.push(t);
    return t;
  }

  addPortal(x: number, y: number, radius: number, color: number, duration: number): Telegraph {
    const t: Telegraph = {
      kind: 'portal',
      x,
      y,
      x2: x,
      y2: y,
      radius,
      width: 4,
      color,
      age: 0,
      duration,
    };
    this.telegraphs.push(t);
    return t;
  }

  addBeam(opts: Omit<Deathray, 'age'>): Deathray {
    const b: Deathray = { ...opts, age: 0 };
    this.beams.push(b);
    return b;
  }

  update(): void {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.age++;
      if (t.age >= t.duration) {
        this.telegraphs.splice(i, 1);
      }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age++;
      b.angle += b.angularVel;
      if (b.age >= b.duration) {
        this.beams.splice(i, 1);
      }
    }
  }

  clear(): void {
    this.telegraphs.length = 0;
    this.beams.length = 0;
  }
}

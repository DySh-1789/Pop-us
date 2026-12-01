const MAX_PARTICLES = 1024;

export class ParticleSystem {
  readonly active = new Uint8Array(MAX_PARTICLES);
  readonly x = new Float32Array(MAX_PARTICLES);
  readonly y = new Float32Array(MAX_PARTICLES);
  readonly vx = new Float32Array(MAX_PARTICLES);
  readonly vy = new Float32Array(MAX_PARTICLES);
  readonly size = new Float32Array(MAX_PARTICLES);
  readonly color = new Uint32Array(MAX_PARTICLES);
  readonly age = new Int16Array(MAX_PARTICLES);
  readonly maxAge = new Int16Array(MAX_PARTICLES);
  readonly drag = new Float32Array(MAX_PARTICLES);

  private cursor = 0;

  emit(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: number,
    size = 4,
    maxAge = 24,
    drag = 0.94,
  ): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) & (MAX_PARTICLES - 1);
    this.active[i] = 1;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.color[i] = color;
    this.size[i] = size;
    this.age[i] = 0;
    this.maxAge[i] = maxAge;
    this.drag[i] = drag;
  }

  burst(x: number, y: number, color: number, count = 14, speed = 6, size = 4): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const s = speed * (0.35 + Math.random() * 0.85);
      this.emit(x, y, Math.cos(a) * s, Math.sin(a) * s, color, size * (0.7 + Math.random() * 0.6), 18 + Math.floor(Math.random() * 18));
    }
  }

  update(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.active[i] === 0) continue;
      this.x[i] += this.vx[i];
      this.y[i] += this.vy[i];
      this.vx[i] *= this.drag[i];
      this.vy[i] *= this.drag[i];
      this.age[i]++;
      if (this.age[i] >= this.maxAge[i]) {
        this.active[i] = 0;
      }
    }
  }

  clear(): void {
    this.active.fill(0);
  }
}

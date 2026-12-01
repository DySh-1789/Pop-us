export const FIXED_DT = 1 / 60;

export class FixedLoop {
  private rafId = 0;
  private lastTime = 0;
  private acc = 0;
  private running = false;
  fps = 60;
  frameMs = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;

  constructor(
    private readonly onTick: () => void,
    private readonly onRender: (alpha: number) => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.fpsTimer = this.lastTime;
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    const t0 = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.2);
    this.lastTime = now;
    this.acc += dt;

    let steps = 0;
    while (this.acc >= FIXED_DT && steps < 4) {
      this.onTick();
      this.acc -= FIXED_DT;
      steps++;
    }
    this.onRender(this.acc / FIXED_DT);

    this.frameMs = performance.now() - t0;
    this.fpsFrames++;
    if (now - this.fpsTimer >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsTimer));
      this.fpsFrames = 0;
      this.fpsTimer = now;
    }

    this.rafId = requestAnimationFrame(this.frame);
  };
}

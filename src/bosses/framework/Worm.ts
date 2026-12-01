import { angleTo, lerp } from '../../core/math';

export interface WormSegment {
  x: number;
  y: number;
  rotation: number;
  radius: number;
  alpha: number;
}

/** Follow-the-leader segmented worm (Desert Scourge, Destroyer, DoG, Thanatos, Sepulcher). */
export class WormChain {
  readonly segments: WormSegment[] = [];
  readonly spacing: number;
  readonly bodyColor: number;
  readonly accentColor: number;

  constructor(
    count: number,
    spacing: number,
    headRadius: number,
    bodyColor: number,
    accentColor: number,
    startX = 0,
    startY = -220,
  ) {
    this.spacing = spacing;
    this.bodyColor = bodyColor;
    this.accentColor = accentColor;
    for (let i = 0; i < count; i++) {
      const taper = i === count - 1 ? 0.65 : 1 - (i / count) * 0.25;
      this.segments.push({
        x: startX - i * spacing,
        y: startY,
        rotation: 0,
        radius: Math.max(10, headRadius * taper),
        alpha: 1,
      });
    }
  }

  teleportAll(x: number, y: number, angle = 0): void {
    const dx = -Math.cos(angle) * this.spacing;
    const dy = -Math.sin(angle) * this.spacing;
    for (let i = 0; i < this.segments.length; i++) {
      this.segments[i].x = x + dx * i;
      this.segments[i].y = y + dy * i;
      this.segments[i].rotation = angle;
    }
  }

  followHead(headX: number, headY: number, headRot: number, headAlpha = 1): void {
    if (this.segments.length === 0) return;
    this.segments[0].x = headX;
    this.segments[0].y = headY;
    this.segments[0].rotation = headRot;
    this.segments[0].alpha = headAlpha;

    for (let i = 1; i < this.segments.length; i++) {
      const prev = this.segments[i - 1];
      const cur = this.segments[i];
      const ang = angleTo(cur.x, cur.y, prev.x, prev.y);
      const dx = prev.x - cur.x;
      const dy = prev.y - cur.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001) {
        cur.x = prev.x - Math.cos(ang) * this.spacing;
        cur.y = prev.y - Math.sin(ang) * this.spacing;
        cur.rotation = ang;
      }
      cur.alpha = lerp(cur.alpha, prev.alpha, 0.24);
    }
  }
}

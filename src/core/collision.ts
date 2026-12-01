export function circleVsCircle(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}

/** Distance squared from point (px, py) to line segment (ax, ay)-(bx, by). */
export function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  let t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

/** Circle vs capsule (used for deathrays, laser walls, and slash sweeps). */
export function circleVsCapsule(
  px: number,
  py: number,
  pr: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  capsuleRadius: number,
): boolean {
  const r = pr + capsuleRadius;
  return pointToSegmentDistSq(px, py, ax, ay, bx, by) <= r * r;
}

export function circleVsRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): boolean {
  const nearestX = cx < rx ? rx : cx > rx + rw ? rx + rw : cx;
  const nearestY = cy < ry ? ry : cy > ry + rh ? ry + rh : cy;
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= cr * cr;
}

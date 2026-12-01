export interface InputSnapshot {
  moveX: number; // -1..1
  moveY: number; // -1..1 (negative = up / fly)
  jump: boolean;
  dashPressed: boolean;
  fire: boolean;
  aimScreenX: number;
  aimScreenY: number;
  aimWorldX: number;
  aimWorldY: number;
  adrenalinePressed: boolean;
  ragePressed: boolean;
  healPressed: boolean;
  pausePressed: boolean;
  restartPressed: boolean;
  debugTogglePressed: boolean;
  touchMode: boolean;
  autoAim: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private mouseDown = false;
  private mouseX = 0;
  private mouseY = 0;
  private touchActive = false;

  // Touch state fed by TouchControls overlay
  touchMoveX = 0;
  touchMoveY = 0;
  touchJump = false;
  touchFire = false;
  private touchDashQueued = false;
  private touchAdrenalineQueued = false;
  private touchRageQueued = false;
  private touchHealQueued = false;
  private touchPauseQueued = false;

  readonly state: InputSnapshot = {
    moveX: 0,
    moveY: 0,
    jump: false,
    dashPressed: false,
    fire: false,
    aimScreenX: 0,
    aimScreenY: 0,
    aimWorldX: 0,
    aimWorldY: 0,
    adrenalinePressed: false,
    ragePressed: false,
    healPressed: false,
    pausePressed: false,
    restartPressed: false,
    debugTogglePressed: false,
    touchMode: false,
    autoAim: false,
  };

  private lastTapDir = 0;
  private lastTapTime = 0;
  private doubleTapDash = false;

  constructor(private readonly target: Window = window) {
    this.touchActive =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    this.bind();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'F3'
    ) {
      if (document.activeElement === document.body) {
        e.preventDefault();
      }
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
      // Double-tap A/D dash like Terraria
      const now = performance.now();
      if (code === 'KeyA' || code === 'ArrowLeft') {
        if (this.lastTapDir === -1 && now - this.lastTapTime < 230) {
          this.doubleTapDash = true;
        }
        this.lastTapDir = -1;
        this.lastTapTime = now;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        if (this.lastTapDir === 1 && now - this.lastTapTime < 230) {
          this.doubleTapDash = true;
        }
        this.lastTapDir = 1;
        this.lastTapTime = now;
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = true;
    if (e.button === 2) this.justPressed.add('MouseRight');
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private onTouchStart = (): void => {
    this.touchActive = true;
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchJump = false;
    this.touchFire = false;
  };

  private bind(): void {
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
    this.target.addEventListener('mousemove', this.onMouseMove);
    this.target.addEventListener('mousedown', this.onMouseDown);
    this.target.addEventListener('mouseup', this.onMouseUp);
    this.target.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.target.addEventListener('blur', this.onBlur);
  }

  destroy(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('mousemove', this.onMouseMove);
    this.target.removeEventListener('mousedown', this.onMouseDown);
    this.target.removeEventListener('mouseup', this.onMouseUp);
    this.target.removeEventListener('touchstart', this.onTouchStart);
    this.target.removeEventListener('blur', this.onBlur);
  }

  queueTouchDash(): void {
    this.touchDashQueued = true;
  }
  queueTouchAdrenaline(): void {
    this.touchAdrenalineQueued = true;
  }
  queueTouchRage(): void {
    this.touchRageQueued = true;
  }
  queueTouchHeal(): void {
    this.touchHealQueued = true;
  }
  queueTouchPause(): void {
    this.touchPauseQueued = true;
  }

  poll(): InputSnapshot {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');

    let moveX = (right ? 1 : 0) - (left ? 1 : 0);
    let moveY = (down ? 1 : 0) - (up ? 1 : 0);

    if (Math.abs(this.touchMoveX) > 0.08 || Math.abs(this.touchMoveY) > 0.08) {
      moveX = this.touchMoveX;
      moveY = this.touchMoveY;
    }

    const s = this.state;
    s.moveX = moveX;
    s.moveY = moveY;
    s.jump = this.keys.has('Space') || up || this.touchJump || this.touchMoveY < -0.55;
    s.dashPressed =
      this.justPressed.has('ShiftLeft') ||
      this.justPressed.has('ShiftRight') ||
      this.justPressed.has('MouseRight') ||
      this.doubleTapDash ||
      this.touchDashQueued;
    s.fire = this.mouseDown || this.touchFire;
    s.aimScreenX = this.mouseX;
    s.aimScreenY = this.mouseY;
    s.adrenalinePressed = this.justPressed.has('KeyB') || this.justPressed.has('KeyQ') || this.touchAdrenalineQueued;
    s.ragePressed = this.justPressed.has('KeyV') || this.justPressed.has('KeyE') || this.touchRageQueued;
    s.healPressed = this.justPressed.has('KeyH') || this.touchHealQueued;
    s.pausePressed = this.justPressed.has('Escape') || this.touchPauseQueued;
    s.restartPressed = this.justPressed.has('KeyR');
    s.debugTogglePressed = this.justPressed.has('F3');
    s.touchMode = this.touchActive;
    s.autoAim = this.touchActive && this.touchFire;

    this.justPressed.clear();
    this.doubleTapDash = false;
    this.touchDashQueued = false;
    this.touchAdrenalineQueued = false;
    this.touchRageQueued = false;
    this.touchHealQueued = false;
    this.touchPauseQueued = false;

    return s;
  }
}

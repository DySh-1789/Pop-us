import type { InputManager } from '../core/input';
import { t } from '../i18n';

export interface TouchCapabilities {
  canDash: boolean;
  canFly: boolean;
}

/** Virtual analog stick + action buttons for touch devices (44px+ WCAG targets). */
export class TouchControls {
  readonly root: HTMLDivElement;
  private stickZone: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;

  constructor(
    private readonly input: InputManager,
    caps: TouchCapabilities = { canDash: true, canFly: true },
  ) {
    this.root = document.createElement('div');
    this.root.className = 'touch-layer';

    this.stickZone = document.createElement('div');
    this.stickZone.className = 'touch-stick-zone';
    this.stickZone.setAttribute('aria-label', 'Movement Joystick');
    this.stickKnob = document.createElement('div');
    this.stickKnob.className = 'touch-stick-knob';
    this.stickZone.appendChild(this.stickKnob);
    this.root.appendChild(this.stickZone);

    const pad = document.createElement('div');
    pad.className = 'touch-action-pad';

    const makeHoldBtn = (
      label: string,
      cls: string,
      onChange: (down: boolean) => void,
    ): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `touch-btn ${cls}`;
      btn.textContent = label;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('is-active');
        onChange(true);
      });
      const release = () => {
        btn.classList.remove('is-active');
        onChange(false);
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      return btn;
    };

    const makeTapBtn = (
      label: string,
      cls: string,
      onTap: () => void,
      disabled = false,
    ): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `touch-btn ${cls}`;
      btn.textContent = label;
      btn.disabled = disabled;
      if (!disabled) {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          btn.classList.add('is-active');
          onTap();
          setTimeout(() => btn.classList.remove('is-active'), 120);
        });
      }
      return btn;
    };

    pad.append(
      makeTapBtn(t('touchAdr'), '', () => this.input.queueTouchAdrenaline()),
      makeTapBtn(t('touchRage'), '', () => this.input.queueTouchRage()),
      makeTapBtn(t('touchHeal'), '', () => this.input.queueTouchHeal()),
      makeTapBtn(
        t('touchDash'),
        'touch-btn-dash',
        () => this.input.queueTouchDash(),
        !caps.canDash,
      ),
      makeHoldBtn(caps.canFly ? t('touchFly') : t('touchJump'), '', (down) => {
        this.input.touchJump = down;
      }),
      makeHoldBtn(t('touchFire'), 'touch-btn-fire', (down) => {
        this.input.touchFire = down;
      }),
    );

    this.root.appendChild(pad);
    this.bindStick();
  }

  private bindStick(): void {
    const maxDist = 44;

    this.stickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.stickPointerId = e.pointerId;
      this.stickZone.setPointerCapture(e.pointerId);
      const rect = this.stickZone.getBoundingClientRect();
      this.stickCenterX = rect.left + rect.width / 2;
      this.stickCenterY = rect.top + rect.height / 2;
      this.updateStick(e.clientX, e.clientY, maxDist);
    });

    this.stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.updateStick(e.clientX, e.clientY, maxDist);
    });

    const reset = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.stickPointerId = null;
      this.input.touchMoveX = 0;
      this.input.touchMoveY = 0;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
    };

    this.stickZone.addEventListener('pointerup', reset);
    this.stickZone.addEventListener('pointercancel', reset);
  }

  private updateStick(cx: number, cy: number, maxDist: number): void {
    const dx = cx - this.stickCenterX;
    const dy = cy - this.stickCenterY;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxDist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    this.stickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    this.input.touchMoveX = kx / maxDist;
    this.input.touchMoveY = ky / maxDist;
  }
}

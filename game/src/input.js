// Keyboard + mouse flight controls. Held keys are polled each frame; taps fire callbacks.

export class Input {
  constructor(canvas, onTap) {
    this.keys = new Set();
    this.mouseX = 0; // -1..1 from screen centre
    this.mouseY = 0;
    this.mouseSteer = false;
    this.onTap = onTap;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.onTap(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.mouseSteer = true;
    });
    canvas.addEventListener('mouseleave', () => { this.mouseSteer = false; });
    canvas.addEventListener('mousedown', () => this.onTap('MouseDown'));
  }

  down(...codes) { return codes.some((c) => this.keys.has(c)); }

  // pitch: +1 nose up, roll: +1 bank right, yaw: +1 nose right, throttle: -1..1 change
  read() {
    let pitch = 0, roll = 0, yaw = 0, throttle = 0;
    if (this.down('KeyW', 'ArrowUp')) pitch -= 1; // stick forward = nose down, like a real yoke
    if (this.down('KeyS', 'ArrowDown')) pitch += 1;
    if (this.down('KeyA', 'ArrowLeft')) roll -= 1;
    if (this.down('KeyD', 'ArrowRight')) roll += 1;
    if (this.down('KeyQ')) yaw -= 1;
    if (this.down('KeyE')) yaw += 1;
    if (this.down('ShiftLeft', 'ShiftRight', 'KeyR')) throttle += 1;
    if (this.down('ControlLeft', 'ControlRight', 'KeyF')) throttle -= 1;
    if (this.mouseSteer && pitch === 0 && roll === 0) {
      roll = clamp(this.mouseX * 1.6, -1, 1);
      pitch = clamp(this.mouseY * 1.4, -1, 1);
    }
    return { pitch, roll, yaw, throttle, boost: this.down('Space') };
  }
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

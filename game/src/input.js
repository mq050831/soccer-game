// Keyboard + mouse intent. Edge-triggered actions are consumed by main.js.
const Input = {
  keys: {},
  moveX: 0,
  moveY: 0,
  passPressed: false,
  shootPressed: false,
  shootReleased: false,
  shootHeld: 0, // seconds the shoot key has been held
  shooting: false,
  clickPass: null, // {x, y} in canvas coords, consumed by main.js
  enterPressed: false,
  restartPressed: false,
  _shootDown: false,

  init(canvas) {
    const down = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys[k] = true;
      if (k === ' ' || k === 'j') this.passPressed = true;
      if (k === 'k') { this.shootPressed = true; this._shootDown = true; this.shooting = true; this.shootHeld = 0; }
      if (k === 'Enter') this.enterPressed = true;
      if (k === 'r') this.restartPressed = true;
      if (k === 'm') AudioSys.toggleMute();
    };
    const up = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys[k] = false;
      if (k === 'k' && this._shootDown) { this.shootReleased = true; this._shootDown = false; this.shooting = false; }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', () => {
      this.keys = {};
      this._shootDown = false; this.shooting = false; this.shootHeld = 0;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width, sy = canvas.height / r.height;
      this.clickPass = { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
    });
    // Expose a programmatic hook for automated play-testing.
    window.__pressKey = (key, holdMs) => {
      const ev = (type) => new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
      window.dispatchEvent(ev('keydown'));
      setTimeout(() => window.dispatchEvent(ev('keyup')), holdMs || 60);
    };
  },

  // Call once per frame; returns the current move vector.
  poll(dt) {
    const k = this.keys;
    let x = 0, y = 0;
    if (k['a'] || k['ArrowLeft']) x -= 1;
    if (k['d'] || k['ArrowRight']) x += 1;
    if (k['w'] || k['ArrowUp']) y -= 1;
    if (k['s'] || k['ArrowDown']) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    this.moveX = x; this.moveY = y;
    this.sprinting = !!(k['Shift']);
    if (this._shootDown) this.shootHeld = Math.min(MAX_CHARGE, this.shootHeld + dt);
    return { x, y };
  },

  consumePass() { const v = this.passPressed; this.passPressed = false; return v; },
  consumeShootPress() { const v = this.shootPressed; this.shootPressed = false; return v; },
  consumeShootRelease() { const v = this.shootReleased; this.shootReleased = false; return v; },
  consumeClick() { const v = this.clickPass; this.clickPass = null; return v; },
  consumeEnter() { const v = this.enterPressed; this.enterPressed = false; return v; },
  consumeRestart() { const v = this.restartPressed; this.restartPressed = false; return v; },
};

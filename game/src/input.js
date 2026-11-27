// input.js — keyboard + mouse input, with an edge-triggered queue.
// The game loop polls `pressed(code)` once per frame; holding a key
// does not re-trigger jumps or dashes.
const held = new Set();
const queued = new Set();
const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const JUMP_KEYS = ['Space', 'KeyW', 'ArrowUp'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyX'];
const SLIDE_KEYS = ['ArrowDown', 'KeyS'];

export function initInput(canvas, callbacks) {
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) queued.add(e.code);
    held.add(e.code);
    if (callbacks.onKey) callbacks.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); });

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
    if (callbacks.onClick) callbacks.onClick(mouse.x, mouse.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
}

export function pressedJump() { return JUMP_KEYS.some((k) => queued.has(k)); }
export function pressedDash() { return DASH_KEYS.some((k) => queued.has(k)); }
export function slidingHeld() { return SLIDE_KEYS.some((k) => held.has(k)); }
export function pressedEnter() { return queued.has('Enter') || queued.has('NumpadEnter'); }
export function pressedRestart() { return queued.has('KeyR') || pressedEnter(); }
export function pressedMute() { return queued.has('KeyM'); }

// Consume the queue at the end of each frame so one press fires once.
export function endFrame() { queued.clear(); mouse.clicked = false; }
export function clickPos() { return { x: mouse.clickX, y: mouse.clickY, clicked: mouse.clicked }; }

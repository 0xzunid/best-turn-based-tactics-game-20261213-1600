// Salt & Cinder — mouse + keyboard. Converts screen pixels to the logical
// 1280x720 stage, hit-tests the world's visible buttons first, then tiles.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';

export function attachInput(canvas, world, audio, toLogical) {
  function tileAt(px, py) {
    const x = Math.floor((px - BOARD_X) / TILE);
    const y = Math.floor((py - BOARD_Y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }
  function buttonAt(px, py) {
    return world.visibleButtons().find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    const t = tileAt(p.x, p.y);
    if (t) world.hover(t.x, t.y);
    canvas.style.cursor = buttonAt(p.x, p.y) || t ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const p = toLogical(e.clientX, e.clientY);
    if (e.button === 2) { world.key('Escape'); return; }
    const b = buttonAt(p.x, p.y);
    if (b && b.enabled) { world.pressButton(b.id); return; }
    const t = tileAt(p.x, p.y);
    if (t) world.clickTile(t.x, t.y);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') e.preventDefault();
    audio.unlock();
    if (e.key === 'm' || e.key === 'M') {
      const muted = audio.toggleMute();
      world.log(muted ? 'Sound off.' : 'Sound on.', 'info');
      return;
    }
    world.key(e.key.length === 1 ? e.key : e.key);
  });
}

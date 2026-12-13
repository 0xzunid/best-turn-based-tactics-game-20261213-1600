// Salt & Cinder — canvas renderer. Every sprite is drawn in code: salt-flat
// tiles, emberwood pines, cloaked units with their weapons, initiative chips,
// forecast panel. No images, no fonts, no network.
import { BOARD_X, BOARD_Y, CHAPTERS, CLASSES, COLORS, COLS, H, HEROES, PANEL_W, PANEL_X, ROWS, TILE, W, tilePx, tilePy } from './config.js';
import { tileHash } from './random.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
function text(ctx, str, x, y, size, color = COLORS.ink, align = 'left', weight = '600') {
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size, color, lineH = size + 5, align = 'left') {
  ctx.font = '600 ' + size + 'px ' + FONT;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align); yy += lineH; line = word;
    } else line = trial;
  }
  if (line) text(ctx, line, x, yy, size, color, align);
  return yy + lineH;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panelBox(ctx, x, y, w, h, fill = COLORS.panel) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d1533'); g.addColorStop(0.55, '#2b1d3f'); g.addColorStop(1, '#171126');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Drifting embers over the flats.
  for (let i = 0; i < 46; i++) {
    const hx = tileHash(i, 7), hy = tileHash(i, 13);
    const x = (hx * W + time * (6 + hx * 10)) % W;
    const y = (hy * H + Math.sin(time * 0.7 + i) * 9 + H) % H;
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(time * 1.3 + i * 2.1));
    ctx.fillStyle = i % 3 ? '#ffb703' : '#ff8c42';
    ctx.beginPath(); ctx.arc(x, y, 1.4 + hx * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTile(ctx, ch, x, y, time) {
  const px = tilePx(x), py = tilePy(y);
  const alt = (x + y) % 2 === 0;
  const base = { '.': alt ? '#d9c69c' : '#cdb691', '=': '#b09a7a', F: alt ? '#3d6b57' : '#35604d',
    H: alt ? '#c99e63' : '#bd9257', '+': '#9a8f7d', '~': '#1d6f7a', '#': '#4a4258' }[ch];
  ctx.fillStyle = base; ctx.fillRect(px, py, TILE, TILE);
  // Salt speckle / ground texture, stable per tile.
  ctx.fillStyle = 'rgba(255,250,230,0.20)';
  for (let i = 0; i < 4; i++) {
    const sx = px + 6 + tileHash(x, y, i) * (TILE - 12);
    const sy = py + 6 + tileHash(y, x, i + 9) * (TILE - 12);
    ctx.fillRect(sx, sy, 2.4, 1.6);
  }
  if (ch === '=') { // causeway planks
    ctx.strokeStyle = 'rgba(70,52,32,0.55)'; ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px, py + i * TILE / 4); ctx.lineTo(px + TILE, py + i * TILE / 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(90,66,40,0.8)'; ctx.fillRect(px + 3, py, 5, TILE); ctx.fillRect(px + TILE - 8, py, 5, TILE);
  } else if (ch === 'F') { // emberwood pines
    for (const [ox, oy, sc] of [[18, 34, 1], [42, 26, 0.8], [30, 46, 0.65]]) {
      ctx.fillStyle = '#5a3d2b'; ctx.fillRect(px + ox - 2, py + oy, 4, 9);
      ctx.fillStyle = '#1f4d3a';
      for (let tier = 0; tier < 3; tier++) {
        const wTier = (20 - tier * 5) * sc, yTier = py + oy - tier * 10 * sc;
        ctx.beginPath();
        ctx.moveTo(px + ox - wTier / 2, yTier); ctx.lineTo(px + ox + wTier / 2, yTier);
        ctx.lineTo(px + ox, yTier - 15 * sc); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,140,66,0.85)';
      ctx.beginPath(); ctx.arc(px + ox, py + oy - 30 * sc, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ch === 'H') { // high ground contours
    ctx.strokeStyle = 'rgba(120,82,40,0.65)'; ctx.lineWidth = 2.5;
    for (const r of [24, 16, 8]) {
      ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE / 2 + 4, r, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath(); ctx.moveTo(px + 14, py + 44); ctx.lineTo(px + 31, py + 20); ctx.lineTo(px + 48, py + 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath(); ctx.moveTo(px + 25, py + 29); ctx.lineTo(px + 31, py + 20); ctx.lineTo(px + 37, py + 29); ctx.closePath(); ctx.fill();
  } else if (ch === '+') { // old fort
    ctx.fillStyle = '#7d7264'; ctx.fillRect(px + 8, py + 14, TILE - 16, TILE - 22);
    ctx.fillStyle = '#968a76';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 12, py + 6, 8, 10);
    ctx.fillStyle = '#3d3428'; ctx.fillRect(px + TILE / 2 - 6, py + TILE - 26, 12, 18);
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath(); ctx.moveTo(px + TILE / 2, py + 2); ctx.lineTo(px + TILE / 2 + 13, py + 7); ctx.lineTo(px + TILE / 2, py + 12); ctx.closePath(); ctx.fill();
  } else if (ch === '~') { // brine channel
    ctx.strokeStyle = 'rgba(190,242,255,0.55)'; ctx.lineWidth = 2.4;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 6 + i * 13, wy = py + 14 + row * 18 + Math.sin(time * 2 + x * 1.7 + row + i) * 2.4;
        if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (ch === '#') { // ruined wall
    ctx.fillStyle = '#5b5170'; ctx.fillRect(px + 4, py + 10, TILE - 8, TILE - 16);
    ctx.strokeStyle = 'rgba(20,16,34,0.7)'; ctx.lineWidth = 2;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath(); ctx.moveTo(px + 4, py + 24 + row * 14); ctx.lineTo(px + TILE - 4, py + 24 + row * 14); ctx.stroke();
      for (let col = 0; col < 3; col++) {
        const bx = px + 16 + col * 16 + (row % 2) * 7;
        ctx.beginPath(); ctx.moveTo(bx, py + 10 + row * 14); ctx.lineTo(bx, py + 24 + row * 14); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(128,237,153,0.5)';
    ctx.beginPath(); ctx.arc(px + 14, py + 14, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(43,29,63,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawWeapon(ctx, weapon, x, y, flip, trim) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.lineCap = 'round';
  if (weapon === 'sword' || weapon === 'greatsword' || weapon === 'dagger') {
    const len = weapon === 'greatsword' ? 30 : weapon === 'dagger' ? 15 : 23;
    ctx.strokeStyle = '#dfe7ef'; ctx.lineWidth = weapon === 'greatsword' ? 5 : 3.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.7, -len * 0.75); ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(5, -5); ctx.stroke();
  } else if (weapon === 'lance') {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(17, -24); ctx.stroke();
    ctx.fillStyle = '#dfe7ef';
    ctx.beginPath(); ctx.moveTo(17, -24); ctx.lineTo(23, -33); ctx.lineTo(13, -29); ctx.closePath(); ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.moveTo(12, -18); ctx.lineTo(24, -14); ctx.lineTo(13, -9); ctx.closePath(); ctx.fill();
  } else if (weapon === 'bow') {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(2, -4, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,234,216,0.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(7, -20); ctx.lineTo(7, 12); ctx.stroke();
    ctx.strokeStyle = '#dfe7ef'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(14, -4); ctx.stroke();
  } else if (weapon === 'crossbow') {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(16, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -13); ctx.lineTo(12, 9); ctx.stroke();
  } else if (weapon === 'staff' || weapon === 'censer') {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(6, -24); ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(7, -28, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(7, -28, 11, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  } else if (weapon === 'axe') {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(12, -18); ctx.stroke();
    ctx.fillStyle = '#c9d4e0';
    ctx.beginPath(); ctx.moveTo(12, -24); ctx.quadraticCurveTo(28, -18, 24, -2); ctx.quadraticCurveTo(16, -8, 10, -8); ctx.closePath(); ctx.fill();
  } else if (weapon === 'mace') {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(13, -14); ctx.stroke();
    ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(15, -17, 7, 0, Math.PI * 2); ctx.fill();
  } else if (weapon === 'orb') {
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(8, -12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(8, -12, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -15, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// One cloaked unit, centred on (cx, cy). scale ~1 fits a 62px tile.
export function drawUnitFigure(ctx, cls, side, cx, cy, scale = 1, opts = {}) {
  const c = CLASSES[cls];
  const flip = side === 'hero' ? 1 : -1;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  if (opts.dim) ctx.globalAlpha = 0.55;
  // Shadow + side ring.
  ctx.fillStyle = 'rgba(20,14,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 24, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = side === 'hero' ? COLORS.teal : COLORS.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 23, 19, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
  // Cloak body.
  const g = ctx.createLinearGradient(0, -22, 0, 24);
  g.addColorStop(0, c.cloak); g.addColorStop(1, shade(c.cloak, -42));
  ctx.fillStyle = opts.flash ? '#ffffff' : g;
  ctx.beginPath();
  ctx.moveTo(-13, 23); ctx.quadraticCurveTo(-16, -6, -8, -16);
  ctx.quadraticCurveTo(0, -22, 8, -16); ctx.quadraticCurveTo(16, -6, 13, 23);
  ctx.quadraticCurveTo(0, 27, -13, 23); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-11, 8); ctx.quadraticCurveTo(0, 12, 11, 8); ctx.stroke();
  // Head + hood/hair.
  ctx.fillStyle = opts.flash ? '#fff' : '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -19, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade(c.cloak, -18);
  ctx.beginPath(); ctx.arc(0, -21, 10, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(-10, -22, 4, 12); ctx.fillRect(6, -22, 4, 12);
  ctx.fillStyle = '#2b1d3f';
  ctx.beginPath(); ctx.arc(flip * 3.4, -18.5, 1.5, 0, Math.PI * 2); ctx.fill();
  if (opts.boss) { // horned helm
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -26); ctx.quadraticCurveTo(-17, -32, -15, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -26); ctx.quadraticCurveTo(17, -32, 15, -40); ctx.stroke();
    ctx.fillStyle = '#370617'; ctx.fillRect(-9, -29, 18, 5);
  }
  drawWeapon(ctx, c.weapon, flip * 13, 2, flip, c.trim);
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawInitiative(ctx, world) {
  const s = world.state;
  panelBox(ctx, 28, 14, W - 56, 68, 'rgba(24,18,38,0.88)');
  text(ctx, 'ROUND ' + s.round, 48, 38, 19, COLORS.gold, 'left', '800');
  text(ctx, 'initiative →', 48, 62, 13, COLORS.dim);
  const order = [...s.units].filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1));
  const chipW = Math.min(96, (W - 240) / Math.max(1, order.length));
  order.forEach((u, i) => {
    const x = 168 + i * chipW, y = 22;
    const isActive = u.id === s.activeId;
    roundRect(ctx, x, y, chipW - 7, 52, 9);
    ctx.fillStyle = isActive ? 'rgba(255,209,102,0.30)' : u.acted ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = isActive ? COLORS.gold : u.side === 'hero' ? 'rgba(46,196,182,0.7)' : 'rgba(239,71,111,0.7)';
    ctx.lineWidth = isActive ? 2.6 : 1.4; ctx.stroke();
    drawUnitFigure(ctx, u.cls, u.side, x + 19, y + 29, 0.52, { dim: u.acted, boss: u.boss });
    const first = u.name.replace('Warlord ', '').split(' ')[0];
    text(ctx, first, x + 36, y + 17, 12.5, u.acted ? COLORS.dim : COLORS.ink, 'left', '800');
    text(ctx, 'SPD ' + u.spd + (u.acted ? ' ✓' : ''), x + 36, y + 33, 11, COLORS.dim);
    // mini HP
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 36, y + 42, chipW - 48, 5);
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? COLORS.green : COLORS.red;
    ctx.fillRect(x + 36, y + 42, (chipW - 48) * Math.max(0, u.hp / u.maxHp), 5);
  });
}

function drawBoard(ctx, world) {
  const s = world.state;
  const ch = CHAPTERS[s.chapter];
  // Frame.
  panelBox(ctx, BOARD_X - 10, BOARD_Y - 10, COLS * TILE + 20, ROWS * TILE + 20, 'rgba(24,18,38,0.9)');
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, ch.map[y][x], x, y, s.time);

  const u = world.activeUnit();
  // Reachable tiles + path preview.
  if (u && u.side === 'hero' && s.phase === 'move') {
    for (const t of s.moveTiles.values()) {
      ctx.fillStyle = t.x === u.x && t.y === u.y ? 'rgba(255,209,102,0.4)' : 'rgba(76,201,240,0.34)';
      ctx.fillRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(76,201,240,0.8)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
    }
    const hoverTile = s.hover && s.moveTiles.get(s.hover.x + ',' + s.hover.y);
    if (hoverTile && hoverTile.path.length > 1) {
      ctx.fillStyle = '#fff';
      for (const p of hoverTile.path.slice(1)) {
        ctx.beginPath(); ctx.arc(tilePx(p.x) + TILE / 2, tilePy(p.y) + TILE / 2, 5, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, 'move ' + hoverTile.cost + '/' + u.move, tilePx(hoverTile.x) + TILE / 2, tilePy(hoverTile.y) - 8, 13, '#fff', 'center', '800');
    }
  }
  // Target highlights.
  if (u && s.phase === 'target') {
    if (s.skillMode && u.cls === 'mage') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const d = Math.abs(x - u.x) + Math.abs(y - u.y);
        if (d >= 1 && d <= 2) {
          ctx.fillStyle = 'rgba(199,125,255,0.30)';
          ctx.fillRect(tilePx(x) + 2, tilePy(y) + 2, TILE - 4, TILE - 4);
        }
      }
      if (s.hover && Math.abs(s.hover.x - u.x) + Math.abs(s.hover.y - u.y) <= 2) {
        for (const t of world.aoeTiles(u, s.hover.x, s.hover.y)) {
          ctx.fillStyle = 'rgba(255,140,66,0.55)';
          ctx.fillRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 2.4;
          ctx.strokeRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
        }
      }
    } else {
      const targets = world.targetsFor(u, s.skillMode);
      for (const t of targets) {
        const healTarget = t.side === 'hero';
        ctx.fillStyle = healTarget ? 'rgba(128,237,153,0.4)' : s.skillMode ? 'rgba(199,125,255,0.42)' : 'rgba(239,71,111,0.42)';
        ctx.fillRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = healTarget ? COLORS.green : s.skillMode ? COLORS.purple : COLORS.red;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(tilePx(t.x) + 2, tilePy(t.y) + 2, TILE - 4, TILE - 4);
      }
    }
  }
  // Cursor.
  if (s.hover && s.screen === 'battle') {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.6;
    const cx = tilePx(s.hover.x), cy = tilePy(s.hover.y), L = 15;
    for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [TILE, 0, -1, 1], [0, TILE, 1, -1], [TILE, TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + ox + dx * L, cy + oy); ctx.lineTo(cx + ox, cy + oy); ctx.lineTo(cx + ox, cy + oy + dy * L);
      ctx.stroke();
    }
  }
  // Units, back row first.
  const sorted = [...s.units].filter((x) => x.alive).sort((a, b) => a.dy - b.dy);
  for (const unit of sorted) {
    const cx = tilePx(unit.dx) + TILE / 2 + unit.lungeX * TILE;
    const cy = tilePy(unit.dy) + TILE / 2 + 4 + unit.lungeY * TILE;
    const bob = unit.id === s.activeId ? Math.sin(s.time * 5) * 2.2 : 0;
    if (unit.id === s.activeId) {
      ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(tilePx(unit.dx) + TILE / 2, tilePy(unit.dy) + TILE - 8, 25 + Math.sin(s.time * 5) * 2.5, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      const ay = tilePy(unit.dy) - 14 + bob;
      ctx.beginPath();
      ctx.moveTo(cx - 9, ay); ctx.lineTo(cx + 9, ay); ctx.lineTo(cx, ay + 12); ctx.closePath(); ctx.fill();
    }
    drawUnitFigure(ctx, unit.cls, unit.side, cx, cy + bob, unit.boss ? 1.22 : 1.02,
      { dim: unit.acted && unit.id !== s.activeId, flash: unit.flash > 0, boss: unit.boss });
    // HP bar + numbers.
    const bw = 46, bx = tilePx(unit.dx) + (TILE - bw) / 2, by = tilePy(unit.dy) + TILE - 13;
    ctx.fillStyle = 'rgba(20,14,30,0.78)'; roundRect(ctx, bx - 2, by - 2, bw + 4, 11, 4); ctx.fill();
    ctx.fillStyle = unit.hp / unit.maxHp > 0.35 ? COLORS.green : COLORS.red;
    ctx.fillRect(bx, by, bw * Math.max(0, unit.hp / unit.maxHp), 7);
    text(ctx, unit.hp + '', bx + bw / 2, by + 3.5, 10.5, '#141021', 'center', '900');
    // Status pips.
    let pipX = tilePx(unit.dx) + 5;
    const pip = (label, color) => {
      ctx.fillStyle = color; roundRect(ctx, pipX, tilePy(unit.dy) + 4, 17, 15, 4); ctx.fill();
      text(ctx, label, pipX + 8.5, tilePy(unit.dy) + 11.5, 10, '#141021', 'center', '900');
      pipX += 20;
    };
    if (unit.burn > 0) pip('♨', COLORS.ember);
    if (unit.guard) pip('⛨', COLORS.blue);
    if (unit.rally > 0) pip('▲', COLORS.gold);
  }
  // Particles + floating numbers.
  for (const p of s.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(tilePx(p.x) + TILE / 2, tilePy(p.y) + TILE / 2, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of s.floats) {
    ctx.globalAlpha = 1 - Math.max(0, f.t - 0.7) / 0.45;
    const fy = tilePy(f.y) + 6 - f.t * 42;
    ctx.font = '900 ' + (f.big ? 27 : 20) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,14,30,0.9)';
    const fx = tilePx(f.x) + TILE / 2;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
}

function drawButtons(ctx, world, onlyIds = null) {
  for (const b of world.visibleButtons()) {
    if (onlyIds && !onlyIds.includes(b.id)) continue;
    const isPrimary = ['start', 'next', 'retry', 'again', 'attack'].includes(b.id);
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = !b.enabled ? 'rgba(255,255,255,0.07)' : isPrimary ? '#b3541e' : 'rgba(43,29,63,0.92)';
    ctx.fill();
    ctx.strokeStyle = b.enabled ? 'rgba(255,209,102,0.65)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - (b.sub ? 8 : 0), b.h > 50 ? 21 : 17,
      b.enabled ? '#fff' : COLORS.dim, 'center', '800');
    if (b.sub) text(ctx, b.sub, b.x + b.w / 2, b.y + b.h / 2 + 14, 12, b.enabled ? '#ffe6a7' : COLORS.dim, 'center');
  }
}

function drawPanel(ctx, world) {
  const s = world.state;
  const ch = CHAPTERS[s.chapter];
  panelBox(ctx, PANEL_X, BOARD_Y - 10, PANEL_W, ROWS * TILE + 20);
  const x = PANEL_X + 20, w = PANEL_W - 40;
  text(ctx, ch.title, x, BOARD_Y + 16, 20, COLORS.gold, 'left', '800');
  wrap(ctx, ch.objective, x, BOARD_Y + 42, w, 14.5, COLORS.ink, 19);
  const foes = world.alive('foe').length, heroes = world.alive('hero').length;
  text(ctx, 'Heroes ' + heroes + '/5    Foes left ' + foes + '    Kills ' + s.stats.kills, x, BOARD_Y + 76, 14, COLORS.dim);

  const u = world.activeUnit();
  if (u) {
    const c = CLASSES[u.cls];
    roundRect(ctx, x, BOARD_Y + 94, w, 128, 12);
    ctx.fillStyle = u.side === 'hero' ? 'rgba(46,196,182,0.14)' : 'rgba(239,71,111,0.14)'; ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? 'rgba(46,196,182,0.55)' : 'rgba(239,71,111,0.55)'; ctx.stroke();
    drawUnitFigure(ctx, u.cls, u.side, x + 44, BOARD_Y + 158, 1.25, { boss: u.boss });
    text(ctx, u.name, x + 92, BOARD_Y + 116, 21, '#fff', 'left', '800');
    text(ctx, c.label + (u.boss ? ' · BOSS' : '') + ' · ' + (u.side === 'hero' ? 'your move' : 'enemy'), x + 92, BOARD_Y + 140, 14, COLORS.dim);
    // HP bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(ctx, x + 92, BOARD_Y + 152, w - 108, 16, 6); ctx.fill();
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? COLORS.green : COLORS.red;
    roundRect(ctx, x + 92, BOARD_Y + 152, (w - 108) * Math.max(0, u.hp / u.maxHp), 16, 6); ctx.fill();
    text(ctx, 'HP ' + u.hp + ' / ' + u.maxHp, x + 92 + (w - 108) / 2, BOARD_Y + 160, 12.5, '#141021', 'center', '900');
    const [lo, hi] = world.rangeOf(u);
    const stats = 'ATK ' + (u.atk + (u.rally > 0 ? 2 : 0)) + '   DEF ' + u.def + '   MOVE ' + u.move +
      '   RANGE ' + (lo === hi ? lo : lo + '-' + hi) + '   SPD ' + u.spd;
    text(ctx, stats, x + 92, BOARD_Y + 188, 14.5, COLORS.ink, 'left', '800');
    if (c.skill) {
      text(ctx, '✦ ' + c.skill + (u.cd > 0 ? ' (ready in ' + u.cd + ')' : ' (ready)'), x + 92, BOARD_Y + 210, 13.5, COLORS.purple, 'left', '800');
    } else if (u.cls === 'hexer') text(ctx, '✦ Hits set heroes Burning', x + 92, BOARD_Y + 210, 13.5, COLORS.ember);
    else if (u.cls === 'acolyte') text(ctx, '✦ Mends wounded allies', x + 92, BOARD_Y + 210, 13.5, COLORS.green);
    const status = [u.burn > 0 ? 'Burning ' + u.burn : '', u.guard ? 'Guarding' : '', u.rally > 0 ? 'Rallied +2 ATK' : ''].filter(Boolean).join(' · ');
    if (status) text(ctx, status, x + 20, BOARD_Y + 238, 13, COLORS.ember, 'left', '800');
  }
  wrap(ctx, s.prompt || '', x, BOARD_Y + 262, w, 15.5, '#ffe6a7', 20);
  drawButtons(ctx, world, ['attack', 'skill', 'guard', 'wait', 'undo']);
  if (s.phase !== 'action') {
    // Terrain legend fills the action-button space while moving/targeting.
    const ly = 382;
    text(ctx, 'FIELD GUIDE', x, ly, 13, COLORS.dim, 'left', '800');
    const legend = [
      ['#35604d', 'Emberwood', 'cost 2 · +2 DEF · -15% to be hit'],
      ['#bd9257', 'High ground', 'cost 2 · +1 DEF · ranged +1 range'],
      ['#9a8f7d', 'Old fort', '+2 DEF · heals 4 each round'],
      ['#1d6f7a', 'Brine / wall', 'impassable — fight around them'],
      ['#4cc9f0', 'Blue tiles', 'where the active hero can move'],
      ['#ef476f', 'Red tiles', 'enemies in range — hover for forecast'],
    ];
    legend.forEach(([color, name, note], i) => {
      const yy = ly + 21 + i * 18;
      ctx.fillStyle = color; roundRect(ctx, x, yy - 7, 16, 14, 3); ctx.fill();
      text(ctx, name, x + 24, yy, 13.5, COLORS.ink, 'left', '800');
      text(ctx, note, x + 132, yy, 13, COLORS.dim);
    });
  }

  // Forecast / hover intel box.
  const boxY = BOARD_Y + 408;
  roundRect(ctx, x, boxY, w, 104, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.stroke();
  drawIntel(ctx, world, x + 14, boxY + 16, w - 28);
}

function drawIntel(ctx, world, x, y, w) {
  const s = world.state;
  const u = world.activeUnit();
  const hoverUnit = s.hover ? world.unitAt(s.hover.x, s.hover.y) : null;
  if (u && s.phase === 'target' && hoverUnit && hoverUnit.side !== u.side && !(s.skillMode && u.cls === 'mage')) {
    const opts = s.skillMode && u.cls === 'lancer' ? { atkBonus: 4, ignoreTerrain: true, noCounter: true }
      : s.skillMode ? { noCounter: true } : {};
    const f = world.forecast(u, hoverUnit, opts);
    text(ctx, 'FORECAST — ' + u.name + ' → ' + hoverUnit.name, x, y, 14.5, COLORS.gold, 'left', '800');
    text(ctx, 'Damage ' + f.dmg + '   Hit ' + f.hit + '%   Crit ' + f.crit + '%' + (f.lethal ? '   ☠ LETHAL' : ''),
      x, y + 26, 16, f.lethal ? COLORS.red : COLORS.ink, 'left', '800');
    text(ctx, hoverUnit.name + ' HP ' + hoverUnit.hp + ' → ' + Math.max(0, hoverUnit.hp - f.dmg) +
      '   (' + CLASSES[hoverUnit.cls].label + ', DEF ' + hoverUnit.def + ')', x, y + 50, 14, COLORS.dim);
    text(ctx, f.counter ? 'Counter: ' + f.counter.dmg + ' dmg at ' + f.counter.hit + '% — ' + u.name + ' HP ' + u.hp + ' → ' + Math.max(0, u.hp - f.counter.dmg)
      : 'No counterattack.', x, y + 74, 14, f.counter ? COLORS.ember : COLORS.green);
    return;
  }
  if (u && s.phase === 'target' && s.skillMode && u.cls === 'mage' && s.hover) {
    const caught = world.alive('foe').filter((f) => world.aoeTiles(u, s.hover.x, s.hover.y).some((t) => t.x === f.x && t.y === f.y));
    text(ctx, 'CINDERBURST', x, y, 14.5, COLORS.purple, 'left', '800');
    wrap(ctx, caught.length
      ? 'Catches ' + caught.map((f) => f.name + ' (' + Math.max(1, u.atk + 2 - f.def) + ' dmg + Burn)').join(', ') + '.'
      : 'No enemy in the cross. Aim where they cluster.', x, y + 26, w, 14.5, COLORS.ink, 20);
    return;
  }
  if (u && s.phase === 'target' && s.skillMode && u.cls === 'mender' && hoverUnit) {
    text(ctx, 'MEND — ' + hoverUnit.name, x, y, 14.5, COLORS.green, 'left', '800');
    text(ctx, 'Heal 13: HP ' + hoverUnit.hp + ' → ' + Math.min(hoverUnit.maxHp, hoverUnit.hp + 13), x, y + 28, 16, COLORS.ink, 'left', '800');
    return;
  }
  if (s.hover) {
    const terr = world.terrainAt(s.hover.x, s.hover.y);
    text(ctx, terr.name.toUpperCase(), x, y, 14.5, COLORS.gold, 'left', '800');
    const bits = [];
    if (!terr.pass) bits.push('impassable');
    else bits.push('move cost ' + terr.cost);
    if (terr.def) bits.push('+' + terr.def + ' DEF');
    if (terr.cover) bits.push('attackers -' + terr.cover + '% hit');
    if (terr.heal) bits.push('heals ' + terr.heal + ' HP each round');
    if (CHAPTERS[s.chapter].map[s.hover.y][s.hover.x] === 'H') bits.push('ranged units +1 range');
    wrap(ctx, bits.join(' · ') + '.', x, y + 25, w, 14.5, COLORS.ink, 20);
    if (hoverUnit) {
      const c = CLASSES[hoverUnit.cls];
      text(ctx, hoverUnit.name + ' — ' + c.label + ' · HP ' + hoverUnit.hp + '/' + hoverUnit.maxHp +
        ' · ATK ' + hoverUnit.atk + ' DEF ' + hoverUnit.def + ' MOV ' + hoverUnit.move +
        ' RNG ' + hoverUnit.minR + '-' + hoverUnit.maxR, x, y + 72, 13.5, hoverUnit.side === 'hero' ? COLORS.teal : COLORS.red, 'left', '800');
    } else if (u && s.phase === 'action' && CLASSES[u.cls].skill) {
      wrap(ctx, '✦ ' + CLASSES[u.cls].skill + ': ' + CLASSES[u.cls].skillText, x, y + 68, w, 13.5, COLORS.purple, 18);
    }
    return;
  }
  text(ctx, 'Hover a tile for terrain intel.', x, y + 20, 14.5, COLORS.dim);
}

function drawBottomStrip(ctx, world, muted) {
  const s = world.state;
  panelBox(ctx, 28, 664, W - 56, 44, 'rgba(24,18,38,0.88)');
  const last = s.log[s.log.length - 1];
  if (last) {
    const colors = { hit: COLORS.teal, foe: COLORS.red, death: COLORS.gold, heal: COLORS.green, burn: COLORS.ember, chapter: COLORS.gold, miss: COLORS.dim };
    text(ctx, '› ' + last.text, 48, 686, 15.5, colors[last.kind] || COLORS.ink, 'left', '700');
  }
  text(ctx, 'Click move/target · 1-4 actions · Tab target · Esc back · H help · M ' + (muted ? 'unmute' : 'mute'),
    W - 48, 686, 13.5, COLORS.dim, 'right');
}

function drawTitle(ctx, world) {
  const s = world.state;
  // Dusk sky, causeway and the five heroes under their banner.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241740'); g.addColorStop(0.6, '#4a2545'); g.addColorStop(1, '#8a4b2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(640, 342, 70, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(640, 342, 100, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#2b1d3f';
  ctx.beginPath();
  ctx.moveTo(0, 430); ctx.lineTo(180, 330); ctx.lineTo(360, 420); ctx.lineTo(560, 320);
  ctx.lineTo(760, 425); ctx.lineTo(960, 335); ctx.lineTo(1140, 420); ctx.lineTo(1280, 360);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9c69c'; ctx.fillRect(0, 520, W, 200);
  ctx.fillStyle = 'rgba(120,90,50,0.35)';
  for (let i = 0; i < 60; i++) ctx.fillRect(tileHash(i, 3) * W, 528 + tileHash(i, 5) * 180, 14, 3);
  // Banner pole.
  ctx.strokeStyle = '#3d2b1a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(640, 252); ctx.lineTo(640, 545); ctx.stroke();
  ctx.fillStyle = '#2e7f86';
  ctx.beginPath();
  ctx.moveTo(640, 258); ctx.quadraticCurveTo(720, 242 + Math.sin(s.time * 2.4) * 6, 788, 270);
  ctx.quadraticCurveTo(716, 294, 640, 304); ctx.closePath(); ctx.fill();
  text(ctx, '✦', 700, 276, 26, COLORS.gold, 'center', '900');
  text(ctx, 'SALT & CINDER', 640, 96, 76, '#fff3d6', 'center', '900');
  text(ctx, 'a turn-based tactics game of the toll wars', 640, 148, 21, '#ffd9a0', 'center', '700');
  wrap(ctx, 'Five heroes. Three maps. Initiative order, terrain, skills and a warlord who must fall. ' +
    'If Captain Sera Flint falls, the banner falls with her.',
    640, 188, 760, 16.5, '#f4ead8', 22, 'center');
  // Hero roster.
  HEROES.forEach((hero, i) => {
    const cx = 340 + i * 150, cy = 478;
    drawUnitFigure(ctx, hero.cls, 'hero', cx, cy, 1.35);
    text(ctx, hero.name, cx, cy + 52, 14.5, '#2b1d3f', 'center', '900');
    text(ctx, CLASSES[hero.cls].label, cx, cy + 71, 12.5, '#5a4632', 'center', '700');
  });
  // Difficulty + start (buttons from the world), with the chosen one ringed.
  drawButtons(ctx, world);
  const chosen = world.visibleButtons().find((b) => b.id === 'diff:' + s.difficulty.id);
  if (chosen) {
    roundRect(ctx, chosen.x - 3, chosen.y - 3, chosen.w + 6, chosen.h + 6, 14);
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3; ctx.stroke();
  }
  text(ctx, 'Mouse + keyboard · H for help · plays offline', 640, 702, 13.5, '#5a4632', 'center', '700');
}

function drawEndScreen(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(16,10,28,0.72)'; ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 340, 120, 600, 500, 'rgba(28,20,46,0.97)');
  const won = s.screen !== 'defeat';
  text(ctx, s.screen === 'campaign' ? 'THE CAUSEWAY IS FREE' : won ? 'CHAPTER CLEAR' : 'THE BANNER FALLS',
    640, 176, 40, won ? COLORS.gold : COLORS.red, 'center', '900');
  wrap(ctx, s.screen === 'campaign'
    ? 'Warlord Vex is down, the tolls are abolished, and the salt flats belong to everyone again.'
    : won ? CHAPTERS[s.chapter].title + ' is won. The war-band scatters into the emberwood.'
      : 'Sera Flint is down and the raiders keep the ford — this time.',
    640, 224, 500, 16.5, COLORS.ink, 22, 'center');
  if (won) {
    // Rating seal.
    ctx.fillStyle = '#b3541e';
    ctx.beginPath(); ctx.arc(640, 330, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(640, 330, 44, 0, Math.PI * 2); ctx.stroke();
    text(ctx, s.rating, 640, 330, 56, '#fff3d6', 'center', '900');
    text(ctx, 'rating', 640, 398, 13, COLORS.dim, 'center');
  }
  const cs = s.chapterStats || { kills: 0, deaths: 0, damage: 0 };
  const rows = [
    ['Rounds', s.round], ['Foes felled', cs.kills], ['Heroes fallen', cs.deaths],
    ['Damage dealt', cs.damage], ['Heroes standing', world.alive('hero').length + ' / 5'],
    ['Campaign kills', s.stats.kills],
  ];
  rows.forEach(([label, value], i) => {
    const y = 424 + i * 23;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(440, y - 13, 400, 26); }
    text(ctx, label, 460, y, 15, COLORS.dim);
    text(ctx, String(value), 820, y, 15, COLORS.ink, 'right', '800');
  });
  drawButtons(ctx, world);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(16,10,28,0.78)'; ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 290, 70, 700, 580, 'rgba(28,20,46,0.98)');
  text(ctx, 'HOW TO PLAY', 640, 112, 32, COLORS.gold, 'center', '900');
  const lines = [
    ['Turn order', 'Every round, all units act once, fastest first (see the strip up top). Heroes win ties.'],
    ['Move', 'Click a blue tile. Forest and hills cost 2; brine and walls block; you may pass through allies.'],
    ['Act', 'Attack, use a skill (cooldown in rounds), Guard (+4 DEF), or Wait. Esc undoes the move.'],
    ['Combat', 'Damage = ATK - DEF - terrain. Forest/hill/fort also lower hit chance. Defenders counterattack at half strength if you are in their range. 10% crits.'],
    ['Range', 'Archers and crossbows cannot hit adjacent tiles. Ranged units on high ground reach +1.'],
    ['Skills', 'Rally buffs nearby heroes · Piercing Charge ignores terrain · Volley splashes · Cinderburst burns a cross · Mend heals 13.'],
    ['Enemies', 'Hexers set you Burning (3/round). Acolytes mend their allies — kill them early.'],
    ['Winning', 'Rout each map; in Chapter III, fell Warlord Vex. If Captain Sera falls, you lose.'],
    ['Keys', 'Arrows/WASD cursor · Enter confirm · 1-4 actions · Tab cycle targets · R restart chapter · M mute · H close help.'],
  ];
  let y = 156;
  for (const [head, body] of lines) {
    text(ctx, head, 330, y, 15.5, COLORS.teal, 'left', '800');
    y = wrap(ctx, body, 470, y, 480, 14.5, COLORS.ink, 19) + 9;
  }
}

function drawBanner(ctx, world) {
  const s = world.state;
  if (!s.banner) return;
  const t = s.banner.t;
  const alpha = t < 0.25 ? t / 0.25 : t > 1.8 ? Math.max(0, (2.2 - t) / 0.4) : 1;
  ctx.globalAlpha = alpha;
  const bw = 620, bx = (W - bw) / 2, by = 300;
  roundRect(ctx, bx, by, bw, 104, 16);
  ctx.fillStyle = 'rgba(24,18,38,0.92)'; ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, s.banner.text, W / 2, by + 38, 32, COLORS.gold, 'center', '900');
  if (s.banner.sub) text(ctx, s.banner.sub, W / 2, by + 74, 16, COLORS.ink, 'center', '700');
  ctx.globalAlpha = 1;
}

export function draw(ctx, world, muted = false) {
  const s = world.state;
  ctx.save();
  if (s.shake > 0) {
    const mag = s.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, s.time);
  if (s.screen === 'title') {
    drawTitle(ctx, world);
  } else {
    drawInitiative(ctx, world);
    drawBoard(ctx, world);
    drawPanel(ctx, world);
    drawBottomStrip(ctx, world, muted);
    if (s.screen !== 'battle') drawEndScreen(ctx, world);
  }
  if (s.help) drawHelp(ctx);
  else if (s.screen === 'battle') drawBanner(ctx, world);
  ctx.restore();
}

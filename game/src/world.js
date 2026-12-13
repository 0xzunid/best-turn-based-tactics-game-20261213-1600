// Salt & Cinder — battle rules. Pure logic, no DOM: the renderer draws this
// state, input forwards clicks/keys, and the screenshot autopilot stages real
// battles through the same functions a player uses.
import { CHAPTERS, CLASSES, COLS, DIFFICULTIES, HEROES, PANEL_X, ROWS, TERRAIN } from './config.js';

const key = (x, y) => x + ',' + y;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function createWorld(rng) {
  const s = {
    screen: 'title', // title | battle | victory | defeat | campaign
    difficulty: DIFFICULTIES[1], chapter: 0, round: 1,
    units: [], queue: [], activeId: null,
    phase: 'move', // move | action | target | anim | ai | over
    skillMode: false, moveTiles: new Map(), hover: null, cursor: { x: 1, y: 4 },
    preMove: null, movedDist: 0, log: [], floats: [], particles: [],
    banner: null, anim: null, animQueue: [], aiTimer: 0, time: 0,
    help: false, events: [], prompt: '',
    stats: { kills: 0, deaths: 0, damage: 0, rounds: 0, chaptersWon: 0 },
    chapterStats: null, rating: '', shake: 0, lastHit: null,
  };
  let nextId = 1;

  const chapter = () => CHAPTERS[s.chapter];
  const terrainAt = (x, y) => TERRAIN[chapter().map[y][x]];
  const unitAt = (x, y) => s.units.find((u) => u.alive && u.x === x && u.y === y) || null;
  const byId = (id) => s.units.find((u) => u.id === id) || null;
  const activeUnit = () => byId(s.activeId);
  const alive = (side) => s.units.filter((u) => u.alive && u.side === side);

  function log(text, kind = 'info') {
    s.log.push({ text, kind });
    if (s.log.length > 40) s.log.shift();
  }
  function float(x, y, text, color, big = false) {
    s.floats.push({ x, y, text, color, t: 0, big });
  }
  function burst(x, y, color, n = 14, speed = 1.6) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2), v = rng.range(0.4, speed);
      s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7, t: 0, life: rng.range(0.35, 0.8), color, r: rng.range(2, 4.5) });
    }
  }
  function banner(text, sub = '') { s.banner = { text, sub, t: 0 }; }

  function makeUnit(side, cls, name, x, y, boss = false) {
    const c = CLASSES[cls];
    const foeBonus = side === 'foe' ? s.difficulty : { foeAtk: 0, foeHp: 0 };
    const hp = c.hp + foeBonus.foeHp;
    return {
      id: nextId++, side, cls, name, x, y, dx: x, dy: y, boss,
      hp, maxHp: hp, atk: c.atk + foeBonus.foeAtk, def: c.def,
      move: c.move, minR: c.range[0], maxR: c.range[1], spd: c.spd,
      cd: 0, burn: 0, guard: false, rally: 0, alive: true,
      flash: 0, lungeX: 0, lungeY: 0, acted: false,
    };
  }

  function startChapter(i) {
    s.chapter = i; s.round = 1; s.units = []; s.queue = [];
    s.floats = []; s.particles = []; s.anim = null; s.animQueue = [];
    s.chapterStats = { kills: 0, deaths: 0, damage: 0, startRound: 1 };
    const ch = chapter();
    ch.heroes.forEach((at, j) => s.units.push(makeUnit('hero', HEROES[j].cls, HEROES[j].name, at[0], at[1])));
    ch.foes.forEach((f) => s.units.push(makeUnit('foe', f.cls, f.name, f.at[0], f.at[1], !!f.boss)));
    s.screen = 'battle';
    log(ch.title + ' — ' + ch.objective, 'chapter');
    banner(ch.title, ch.objective);
    s.events.push({ type: 'horn' });
    beginRound();
  }

  function startGame(difficultyId) {
    s.difficulty = DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1];
    s.stats = { kills: 0, deaths: 0, damage: 0, rounds: 0, chaptersWon: 0 };
    s.log = [];
    startChapter(0);
  }

  // Initiative: fastest first; heroes win ties, then roster order.
  function beginRound() {
    s.queue = s.units.filter((u) => u.alive)
      .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1))
      .map((u) => u.id);
    s.units.forEach((u) => { u.acted = false; });
    if (s.round > 1) { banner('Round ' + s.round, 'Initiative order reshuffles by speed'); s.events.push({ type: 'round' }); }
    // Anti-stalemate: from round 16 the ember storm bites everyone each
    // round, so no battle can turtle forever on fort healing.
    if (s.round >= 16) {
      log('The ember storm bites everyone for 2!', 'burn');
      for (const u of s.units.filter((x) => x.alive)) hurt(u, 2, 'burn');
      s.queue = s.queue.filter((id) => byId(id)?.alive);
      if (checkEnd()) return;
    }
    nextActivation();
  }

  function nextActivation() {
    if (s.screen !== 'battle') return;
    while (s.queue.length && !byId(s.queue[0])?.alive) s.queue.shift();
    if (!s.queue.length) { s.round++; s.stats.rounds++; beginRound(); return; }
    const u = byId(s.queue[0]);
    s.activeId = u.id; u.acted = false;
    s.skillMode = false; s.preMove = null; s.movedDist = 0;
    s.cursor = { x: u.x, y: u.y }; s.hover = { x: u.x, y: u.y };
    u.guard = false;
    if (u.cd > 0) u.cd--;
    if (u.rally > 0) u.rally--;
    const terr = terrainAt(u.x, u.y);
    if (terr.heal && u.hp < u.maxHp) {
      const healed = Math.min(terr.heal, u.maxHp - u.hp);
      u.hp += healed; float(u.x, u.y, '+' + healed, '#80ed99');
      log(u.name + ' rests in the fort (+' + healed + ' HP).', 'heal');
    }
    if (u.burn > 0) {
      u.burn--; hurt(u, 3, 'burn');
      log(u.name + ' burns for 3.', 'burn');
      if (!u.alive) { finishActivation(); return; }
    }
    if (u.side === 'hero') {
      s.phase = 'move';
      s.moveTiles = reachable(u);
      s.prompt = u.name + ' — click a blue tile to move, or click ' + u.name.split(' ')[0] + ' to hold position.';
    } else {
      s.phase = 'ai'; s.aiTimer = 0.65; s.moveTiles = new Map();
      s.prompt = u.name + ' is moving…';
    }
  }

  function finishActivation() {
    const u = activeUnit();
    if (u) u.acted = true;
    s.queue.shift();
    s.activeId = null;
    if (checkEnd()) return;
    nextActivation();
  }

  // Dijkstra over terrain costs. Enemies block the path; allies may be passed
  // through but not stopped on. Returns Map key -> {x, y, cost, path}.
  function reachable(u) {
    const out = new Map();
    const cost = new Map([[key(u.x, u.y), 0]]);
    const parent = new Map();
    const frontier = [{ x: u.x, y: u.y, c: 0 }];
    while (frontier.length) {
      frontier.sort((a, b) => a.c - b.c);
      const cur = frontier.shift();
      if (cur.c > (cost.get(key(cur.x, cur.y)) ?? 99)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (!inBoard(nx, ny)) continue;
        const terr = terrainAt(nx, ny);
        if (!terr.pass) continue;
        const occ = unitAt(nx, ny);
        if (occ && occ.side !== u.side) continue;
        const nc = cur.c + terr.cost;
        if (nc > u.move || nc >= (cost.get(key(nx, ny)) ?? 99)) continue;
        cost.set(key(nx, ny), nc);
        parent.set(key(nx, ny), key(cur.x, cur.y));
        frontier.push({ x: nx, y: ny, c: nc });
      }
    }
    for (const [k, c] of cost) {
      const [x, y] = k.split(',').map(Number);
      const occ = unitAt(x, y);
      if (occ && occ.id !== u.id) continue;
      const path = [];
      let cur = k;
      while (cur) { const [px, py] = cur.split(',').map(Number); path.unshift({ x: px, y: py }); cur = parent.get(cur); }
      out.set(k, { x, y, cost: c, path });
    }
    return out;
  }

  // Effective range: ranged units on high ground reach one tile farther.
  function rangeOf(u) {
    const hillBonus = u.maxR > 1 && chapter().map[u.y][u.x] === 'H' ? 1 : 0;
    return [u.minR, u.maxR + hillBonus];
  }
  function inRange(a, b, minR = null, maxR = null) {
    const [lo, hi] = rangeOf(a);
    const d = dist(a, b);
    return d >= (minR ?? lo) && d <= (maxR ?? hi);
  }

  function forecast(a, d, opts = {}) {
    const terr = terrainAt(d.x, d.y);
    const atk = a.atk + (a.rally > 0 ? 2 : 0) + (opts.atkBonus || 0);
    const def = d.def + (opts.ignoreTerrain ? 0 : terr.def) + (d.guard ? 4 : 0);
    const dmg = Math.max(1, atk - def);
    const hit = Math.max(55, Math.min(100, 92 - (opts.ignoreTerrain ? 0 : terr.cover) - (d.guard ? 10 : 0)));
    let counter = null;
    if (!opts.noCounter && d.alive && inRange(d, a)) {
      const cTerr = terrainAt(a.x, a.y);
      counter = {
        // Counterattacks land at half strength: striking first matters.
        dmg: Math.max(1, Math.ceil((d.atk + (d.rally > 0 ? 2 : 0) - a.def - cTerr.def - (a.guard ? 4 : 0)) / 2)),
        hit: Math.max(55, Math.min(100, 92 - cTerr.cover - (a.guard ? 10 : 0))),
      };
    }
    return { dmg, hit, crit: 10, counter, lethal: dmg >= d.hp };
  }

  function hurt(u, amount, kind = 'hit') {
    u.hp -= amount; u.flash = 0.35;
    float(u.x, u.y, '-' + amount, kind === 'burn' ? '#ff8c42' : '#ef476f', amount >= 10);
    if (u.hp <= 0 && u.alive) {
      u.hp = 0; u.alive = false;
      burst(u.x, u.y, u.side === 'hero' ? '#4cc9f0' : '#ff8c42', 22, 2.2);
      log(u.name + ' falls!', 'death');
      s.events.push({ type: 'death' });
      if (u.side === 'foe') { s.stats.kills++; s.chapterStats.kills++; }
      else { s.stats.deaths++; s.chapterStats.deaths++; }
      if (u.boss) s.shake = 0.5;
    }
  }

  function heal(u, amount, source) {
    const healed = Math.min(amount, u.maxHp - u.hp);
    u.hp += healed;
    float(u.x, u.y, '+' + healed, '#80ed99');
    burst(u.x, u.y, '#80ed99', 10, 1.1);
    log(source + ' mends ' + u.name + ' for ' + healed + '.', 'heal');
    s.events.push({ type: 'heal' });
    return healed;
  }

  // One strike, with hit/crit rolls. Returns damage dealt (0 on a miss).
  function strike(a, d, opts = {}) {
    const f = forecast(a, d, opts);
    a.lungeX = Math.sign(d.x - a.x) * 0.32; a.lungeY = Math.sign(d.y - a.y) * 0.32;
    s.events.push({ type: CLASSES[a.cls].weapon === 'bow' || CLASSES[a.cls].weapon === 'crossbow' ? 'bow'
      : a.cls === 'mage' || a.cls === 'hexer' ? 'fire' : 'sword' });
    if (!rng.chance(f.hit / 100)) {
      float(d.x, d.y, 'MISS', '#b8ab90');
      log(a.name + ' misses ' + d.name + '.', 'miss');
      return 0;
    }
    const crit = rng.chance(f.crit / 100);
    const base = opts.counter ? Math.max(1, Math.ceil(f.dmg / 2)) : f.dmg;
    const dmg = Math.max(1, base + rng.int(-1, 2)) * (crit ? 1.5 : 1);
    const dealt = Math.round(dmg);
    if (crit) { float(d.x, d.y - 0.4, 'CRIT!', '#ffd166', true); s.shake = Math.max(s.shake, 0.25); }
    hurt(d, dealt);
    burst(d.x, d.y, '#ffd166', crit ? 18 : 9, 1.7);
    log(a.name + ' hits ' + d.name + ' for ' + dealt + (crit ? ' (critical!)' : '') + '.', a.side === 'hero' ? 'hit' : 'foe');
    if (a.side === 'hero') { s.stats.damage += dealt; s.chapterStats.damage += dealt; }
    if (a.cls === 'hexer' && d.alive) { d.burn = Math.max(d.burn, 2); log(d.name + ' is set burning!', 'burn'); }
    return dealt;
  }

  function checkEnd() {
    if (s.screen !== 'battle') return true;
    const boss = s.units.find((u) => u.boss);
    if ((boss && !boss.alive) || alive('foe').length === 0) { winChapter(); return true; }
    const captain = s.units.find((u) => u.cls === 'captain');
    if ((captain && !captain.alive) || alive('hero').length === 0) { loseBattle(); return true; }
    return false;
  }

  function winChapter() {
    s.phase = 'over'; s.stats.chaptersWon++;
    const cs = s.chapterStats;
    const score = cs.kills * 100 + cs.damage * 2 + alive('hero').length * 60 - (s.round - 1) * 25 - cs.deaths * 120;
    s.rating = score >= 950 ? 'S' : score >= 780 ? 'A' : score >= 600 ? 'B' : 'C';
    s.chapterScore = Math.max(0, score);
    s.screen = s.chapter >= CHAPTERS.length - 1 ? 'campaign' : 'victory';
    banner(s.screen === 'campaign' ? 'The causeway is free!' : 'Chapter clear!', 'Rating ' + s.rating);
    s.events.push({ type: 'victory' });
    log(chapter().title + ' — clear in ' + s.round + ' rounds. Rating ' + s.rating + '.', 'chapter');
  }

  function loseBattle() {
    s.phase = 'over'; s.screen = 'defeat';
    banner('The banner falls…', 'Sera Flint is down. The toll war goes on.');
    s.events.push({ type: 'defeat' });
  }

  // --- animation queue: move slides, attack lunges, pauses -----------------
  function enqueue(step) { s.animQueue.push(step); if (!s.anim) s.anim = s.animQueue.shift(); }
  function moveStep(u, path, done) {
    enqueue({ kind: 'move', u, path: path.slice(1), t: 0, done });
  }
  function pauseStep(seconds, done) { enqueue({ kind: 'pause', t: 0, dur: seconds, done }); }

  function doMove(u, tile) {
    s.preMove = { x: u.x, y: u.y };
    s.movedDist = tile.cost;
    u.x = tile.x; u.y = tile.y;
    s.phase = 'anim';
    moveStep(u, tile.path, () => {
      if (u.side === 'hero') {
        s.phase = 'action';
        s.prompt = u.name + ' — attack, use ' + CLASSES[u.cls].skill + ', guard, or wait.';
      }
    });
    s.events.push({ type: 'step' });
  }

  // --- player actions -------------------------------------------------------
  function targetsFor(u, skill = false) {
    if (skill) {
      if (u.cls === 'mender') return alive('hero').filter((a) => dist(u, a) <= 2 && a.hp < a.maxHp);
      if (u.cls === 'archer') return alive('foe').filter((f) => dist(u, f) >= 2 && dist(u, f) <= 4);
      if (u.cls === 'lancer') return alive('foe').filter((f) => dist(u, f) === 1);
      return [];
    }
    return alive('foe').filter((f) => inRange(u, f));
  }
  function aoeTiles(u, cx, cy) {
    return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }))
      .filter((t) => inBoard(t.x, t.y));
  }

  function pressButton(id) {
    const u = activeUnit();
    if (id.startsWith('diff:')) { startGame(id.slice(5)); return; }
    if (id === 'start') { startGame(s.difficulty.id); return; }
    if (id === 'next') { startChapter(s.chapter + 1); return; }
    if (id === 'retry') { startChapter(s.chapter); return; }
    if (id === 'again') { s.screen = 'title'; return; }
    if (id === 'help') { s.help = !s.help; return; }
    if (!u || u.side !== 'hero') return;
    if (id === 'undo' && s.phase === 'action' && s.preMove) {
      u.x = s.preMove.x; u.y = s.preMove.y; u.dx = u.x; u.dy = u.y;
      s.phase = 'move'; s.moveTiles = reachable(u);
      s.prompt = u.name + ' — click a blue tile to move.';
      s.events.push({ type: 'select' });
      return;
    }
    if (s.phase !== 'action') return;
    if (id === 'attack') {
      if (!targetsFor(u).length) { log('No enemy in range of ' + u.name + '.', 'miss'); return; }
      s.skillMode = false; s.phase = 'target';
      s.prompt = 'Choose a target (red). Esc to go back.';
      s.events.push({ type: 'select' });
    } else if (id === 'skill') {
      if (u.cd > 0) { log(CLASSES[u.cls].skill + ' is ready in ' + u.cd + ' round(s).', 'miss'); return; }
      if (u.cls === 'captain') { useRally(u); return; }
      s.skillMode = true; s.phase = 'target';
      s.prompt = u.cls === 'mage' ? 'Choose a tile to blast (cross of fire).'
        : u.cls === 'mender' ? 'Choose an ally to mend.' : 'Choose a target for ' + CLASSES[u.cls].skill + '.';
      s.events.push({ type: 'select' });
    } else if (id === 'guard') {
      u.guard = true;
      float(u.x, u.y, 'GUARD', '#4cc9f0');
      log(u.name + ' guards (+4 DEF, harder to hit).', 'info');
      s.events.push({ type: 'guard' });
      endTurnSoon();
    } else if (id === 'wait') {
      log(u.name + ' waits.', 'info');
      endTurnSoon();
    }
  }

  function endTurnSoon() {
    s.phase = 'anim';
    pauseStep(0.3, () => finishActivation());
  }

  function useRally(u) {
    u.cd = CLASSES[u.cls].skillCd;
    const allies = alive('hero').filter((a) => dist(u, a) <= 2);
    for (const a of allies) {
      a.rally = 2;
      float(a.x, a.y, 'RALLY +2', '#ffd166');
      if (a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + 4);
      burst(a.x, a.y, '#ffd166', 8, 1.1);
    }
    log(u.name + ' rallies the line! (' + allies.length + ' heroes +2 ATK)', 'heal');
    s.events.push({ type: 'horn' });
    endTurnSoon();
  }

  function resolveTarget(u, tx, ty) {
    const target = unitAt(tx, ty);
    if (s.skillMode) {
      if (u.cls === 'mage') {
        if (dist(u, { x: tx, y: ty }) < 1 || dist(u, { x: tx, y: ty }) > 2) return false;
        u.cd = CLASSES[u.cls].skillCd;
        s.phase = 'anim';
        s.events.push({ type: 'fire' });
        for (const t of aoeTiles(u, tx, ty)) burst(t.x, t.y, '#ff8c42', 12, 1.9);
        s.shake = Math.max(s.shake, 0.3);
        log(u.name + ' unleashes Cinderburst!', 'hit');
        for (const f of alive('foe').filter((e) => aoeTiles(u, tx, ty).some((t) => t.x === e.x && t.y === e.y))) {
          const dealt = Math.max(1, u.atk + 2 - f.def - terrainAt(f.x, f.y).def);
          hurt(f, dealt, 'burn');
          if (f.alive) f.burn = Math.max(f.burn, 2);
          s.stats.damage += dealt; s.chapterStats.damage += dealt;
        }
        pauseStep(0.55, () => finishActivation());
        return true;
      }
      if (!target) return false;
      if (u.cls === 'mender') {
        if (target.side !== 'hero' || dist(u, target) > 2) return false;
        u.cd = CLASSES[u.cls].skillCd;
        s.phase = 'anim';
        heal(target, 13, u.name);
        pauseStep(0.45, () => finishActivation());
        return true;
      }
      if (target.side !== 'foe') return false;
      if (u.cls === 'lancer') {
        if (dist(u, target) !== 1) return false;
        u.cd = CLASSES[u.cls].skillCd;
        s.phase = 'anim';
        strike(u, target, { atkBonus: 4, ignoreTerrain: true, noCounter: true });
        pauseStep(0.5, () => finishActivation());
        return true;
      }
      if (u.cls === 'archer') {
        const d = dist(u, target);
        if (d < 2 || d > 4) return false;
        u.cd = CLASSES[u.cls].skillCd;
        s.phase = 'anim';
        const dealt = strike(u, target, { noCounter: true });
        if (dealt > 0) {
          for (const f of alive('foe').filter((e) => e.id !== target.id && dist(target, e) === 1)) {
            hurt(f, Math.max(1, Math.round(dealt / 2)));
            log('Volley arrows also catch ' + f.name + '.', 'hit');
          }
        }
        pauseStep(0.5, () => finishActivation());
        return true;
      }
      return false;
    }
    if (!target || target.side !== 'foe' || !inRange(u, target)) return false;
    s.phase = 'anim';
    strike(u, target);
    pauseStep(0.45, () => {
      if (target.alive && u.alive && inRange(target, u)) {
        strike(target, u, { counter: true });
        log(target.name + ' counterattacks!', 'foe');
      }
      pauseStep(0.4, () => finishActivation());
    });
    return true;
  }

  function clickTile(x, y) {
    if (s.screen !== 'battle') return;
    s.cursor = { x, y }; s.hover = { x, y };
    const u = activeUnit();
    if (!u || u.side !== 'hero') return;
    if (s.phase === 'move') {
      const tile = s.moveTiles.get(key(x, y));
      if (tile) { doMove(u, tile); s.events.push({ type: 'select' }); }
    } else if (s.phase === 'target') {
      resolveTarget(u, x, y);
    } else if (s.phase === 'action' && x === u.x && y === u.y) {
      pressButton('wait');
    }
  }

  function hover(x, y) { if (inBoard(x, y)) { s.hover = { x, y }; s.cursor = { x, y }; } }

  function keyPress(k) {
    if (k === 'h' || k === 'H') { s.help = !s.help; return; }
    if (s.help && k === 'Escape') { s.help = false; return; }
    if (s.screen === 'title' && (k === 'Enter' || k === ' ')) { startGame(s.difficulty.id); return; }
    if (s.screen === 'victory' && k === 'Enter') { startChapter(s.chapter + 1); return; }
    if (s.screen === 'defeat' && k === 'Enter') { startChapter(s.chapter); return; }
    if (s.screen === 'campaign' && k === 'Enter') { s.screen = 'title'; return; }
    if (s.screen !== 'battle') return;
    const u = activeUnit();
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
      a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    if (arrows[k]) {
      const [dx, dy] = arrows[k];
      s.cursor = { x: Math.max(0, Math.min(COLS - 1, s.cursor.x + dx)), y: Math.max(0, Math.min(ROWS - 1, s.cursor.y + dy)) };
      s.hover = { ...s.cursor };
      return;
    }
    if (k === 'Enter' || k === ' ') { clickTile(s.cursor.x, s.cursor.y); return; }
    if (k === 'Escape') {
      if (s.phase === 'target') { s.phase = 'action'; s.skillMode = false; s.prompt = u.name + ' — attack, skill, guard, or wait.'; }
      else if (s.phase === 'action') pressButton('undo');
      return;
    }
    if (k === 'Tab' && u && s.phase === 'target') {
      const targets = s.skillMode && u.cls === 'mage' ? [] : targetsFor(u, s.skillMode);
      if (targets.length) {
        const idx = targets.findIndex((t) => t.x === s.cursor.x && t.y === s.cursor.y);
        const next = targets[(idx + 1) % targets.length];
        s.cursor = { x: next.x, y: next.y }; s.hover = { ...s.cursor };
      }
      return;
    }
    if (s.phase === 'action') {
      if (k === '1') pressButton('attack');
      else if (k === '2') pressButton('skill');
      else if (k === '3' || k === 'g' || k === 'G') pressButton('guard');
      else if (k === '4' || k === 'e' || k === 'E') pressButton('wait');
    } else if (s.phase === 'move' && (k === 'e' || k === 'E') && u) {
      const tile = s.moveTiles.get(key(u.x, u.y));
      if (tile) doMove(u, tile);
    }
    if (k === 'r' || k === 'R') startChapter(s.chapter);
  }

  // --- enemy AI -------------------------------------------------------------
  // Scores every reachable tile × every target in range from it: expected
  // damage, kill bonus, target value (mender/mage/captain first), terrain
  // defence, minus exposure to adjacent heroes. Acolytes mend instead.
  function aiAct(u) {
    const reach = reachable(u);
    if (u.cls === 'acolyte') {
      let best = null;
      for (const tile of reach.values()) {
        for (const ally of alive('foe')) {
          if (ally.id === u.id || ally.hp >= ally.maxHp) continue;
          if (Math.abs(tile.x - ally.x) + Math.abs(tile.y - ally.y) > 2) continue;
          const score = (ally.maxHp - ally.hp) + (ally.boss ? 30 : 0) - tile.cost;
          if (!best || score > best.score) best = { tile, ally, score };
        }
      }
      if (best) {
        aiMoveThen(u, best.tile, () => { heal(best.ally, 12, u.name); pauseStep(0.4, () => finishActivation()); });
        return;
      }
    }
    let best = null;
    for (const tile of reach.values()) {
      const ghost = { ...u, x: tile.x, y: tile.y };
      for (const hero of alive('hero')) {
        if (!inRange(ghost, hero)) continue;
        const f = forecast(ghost, hero);
        const value = hero.cls === 'mender' ? 14 : hero.cls === 'mage' ? 12 : hero.cls === 'captain' ? 10 : 6;
        let score = f.dmg * (f.hit / 100) * 2 + value + (f.lethal ? 40 : 0)
          + terrainAt(tile.x, tile.y).def * 2 - tile.cost * 0.4;
        if (u.minR > 1 && dist(ghost, hero) === u.minR) score += 3; // keep bow distance
        for (const other of alive('hero')) {
          if (other.id !== hero.id && dist(ghost, other) === 1) score -= 4; // exposure
        }
        if (!best || score > best.score) best = { tile, hero, score };
      }
    }
    if (best) {
      aiMoveThen(u, best.tile, () => {
        if (best.hero.alive && inRange(u, best.hero)) {
          strike(u, best.hero);
          pauseStep(0.45, () => {
            if (best.hero.alive && u.alive && inRange(best.hero, u)) {
              strike(best.hero, u, { counter: true });
              log(best.hero.name + ' counterattacks!', 'hit');
            }
            pauseStep(0.35, () => finishActivation());
          });
        } else pauseStep(0.3, () => finishActivation());
      });
      return;
    }
    // No shot: advance on the nearest hero, preferring cover.
    let advance = null;
    for (const tile of reach.values()) {
      const nearest = Math.min(...alive('hero').map((h) => Math.abs(tile.x - h.x) + Math.abs(tile.y - h.y)));
      const score = -nearest * 3 + terrainAt(tile.x, tile.y).def * 2 - tile.cost * 0.2;
      if (!advance || score > advance.score) advance = { tile, score };
    }
    if (advance && (advance.tile.x !== u.x || advance.tile.y !== u.y)) {
      aiMoveThen(u, advance.tile, () => pauseStep(0.25, () => finishActivation()));
    } else {
      s.phase = 'anim';
      log(u.name + ' holds position.', 'foe');
      pauseStep(0.35, () => finishActivation());
    }
  }

  function aiMoveThen(u, tile, done) {
    s.phase = 'anim';
    if (tile.x === u.x && tile.y === u.y) { done(); return; }
    u.x = tile.x; u.y = tile.y;
    s.events.push({ type: 'step' });
    moveStep(u, tile.path, done);
  }

  // --- buttons (shared by renderer + input) --------------------------------
  function visibleButtons() {
    const btns = [];
    const add = (id, x, y, w, h, label, sub = '', enabled = true) => btns.push({ id, x, y, w, h, label, sub, enabled });
    if (s.screen === 'title') {
      DIFFICULTIES.forEach((d, i) => add('diff:' + d.id, 440 + i * 150, 560, 140, 52, d.label, d.note, true));
      add('start', 490, 628, 300, 54, 'Begin Chapter I', 'Enter');
    } else if (s.screen === 'victory') {
      add('next', 490, 560, 300, 56, 'Next chapter', 'Enter');
    } else if (s.screen === 'defeat') {
      add('retry', 490, 560, 300, 56, 'Retry chapter', 'Enter');
    } else if (s.screen === 'campaign') {
      add('again', 490, 560, 300, 56, 'Back to title', 'Enter');
    } else if (s.screen === 'battle') {
      const u = activeUnit();
      if (u && u.side === 'hero' && s.phase === 'action') {
        const x = PANEL_X + 18, y = 356, w = 205, h = 48;
        add('attack', x, y, w, h, 'Attack', targetsFor(u).length ? '1' : 'no target', targetsFor(u).length > 0);
        add('skill', x + w + 14, y, w, h, CLASSES[u.cls].skill, u.cd > 0 ? 'ready in ' + u.cd : '2', u.cd === 0);
        add('guard', x, y + h + 12, w, h, 'Guard', '3 · +4 DEF');
        add('wait', x + w + 14, y + h + 12, w, h, 'Wait', '4');
        if (s.preMove && (s.preMove.x !== u.x || s.preMove.y !== u.y)) {
          add('undo', x, y + 2 * h + 24, 2 * w + 14, 36, 'Undo move', 'Esc');
        }
      }
    }
    return btns;
  }

  // --- per-frame update ------------------------------------------------------
  function update(dt) {
    s.time += dt;
    if (s.banner) { s.banner.t += dt; if (s.banner.t > 2.2) s.banner = null; }
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
    for (const f of s.floats) f.t += dt;
    s.floats = s.floats.filter((f) => f.t < 1.15);
    for (const p of s.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.4 * dt; }
    s.particles = s.particles.filter((p) => p.t < p.life);
    for (const u of s.units) {
      if (u.flash > 0) u.flash -= dt;
      u.lungeX *= Math.pow(0.001, dt); u.lungeY *= Math.pow(0.001, dt);
    }
    if (s.screen !== 'battle') return;
    if (s.phase === 'ai') {
      s.aiTimer -= dt;
      if (s.aiTimer <= 0) { const u = activeUnit(); s.phase = 'anim'; if (u) aiAct(u); }
    }
    if (s.anim) {
      const a = s.anim;
      if (a.kind === 'move') {
        a.t += dt * 5.2;
        const idx = Math.floor(a.t);
        if (idx >= a.path.length) {
          const last = a.path[a.path.length - 1] || { x: a.u.x, y: a.u.y };
          a.u.dx = last.x; a.u.dy = last.y;
          s.anim = null;
          const done = a.done; if (done) done();
        } else {
          const from = idx === 0 ? { x: a.u.dx, y: a.u.dy } : a.path[idx - 1];
          const to = a.path[idx];
          const frac = a.t - idx;
          a.u.dx = from.x + (to.x - from.x) * frac;
          a.u.dy = from.y + (to.y - from.y) * frac;
        }
      } else if (a.kind === 'pause') {
        a.t += dt;
        if (a.t >= a.dur) { s.anim = null; const done = a.done; if (done) done(); }
      }
      if (!s.anim && s.animQueue.length) s.anim = s.animQueue.shift();
    }
  }

  return {
    state: s, startGame, startChapter, update, clickTile, hover,
    key: keyPress, pressButton, visibleButtons,
    activeUnit, unitAt, terrainAt, reachable, forecast, targetsFor, aoeTiles,
    rangeOf, alive, winChapter, log,
  };
}

// Salt & Cinder — screenshot staging. Each ?shot= scene sets up a real battle
// state through the world's own functions (start, chapter, win) and then
// places units where a played battle would have put them, so the screenshots
// are honest renders of the game's own code.
function place(world, name, x, y, hp = null) {
  const u = world.state.units.find((unit) => unit.name === name);
  if (!u) throw new Error('no unit ' + name);
  u.x = x; u.y = y; u.dx = x; u.dy = y;
  if (hp !== null) u.hp = hp;
  return u;
}

function setActive(world, name, round) {
  const s = world.state;
  s.round = round;
  const order = [...s.units].filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1));
  const idx = order.findIndex((u) => u.name === name);
  order.forEach((u, i) => { u.acted = i < idx; });
  s.queue = order.slice(idx).map((u) => u.id);
  s.activeId = order[idx].id;
  s.banner = null;
  return order[idx];
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    s.screen = 'title';
    return s;
  }
  if (name === 'play') {
    // Round 2 at the ford: the line has crossed, Wren is lining up a shot
    // on the burning brute while the forecast panel does the maths.
    world.startGame('standard');
    place(world, 'Sera Flint', 6, 4, 24).guard = true;
    place(world, 'Tobin Reed', 7, 5, 19);
    place(world, 'Wren Hallow', 5, 3, 20);
    place(world, 'Ilya Sorrel', 3, 5, 15);
    place(world, 'Ansel Marr', 4, 5, 21);
    place(world, 'Garrick', 7, 4, 17).burn = 1;
    place(world, 'Pell', 8, 2, 11);
    place(world, 'Voss', 7, 6, 20);
    place(world, 'Mirela', 10, 3, 14);
    place(world, 'Odile', 10, 5, 18);
    place(world, 'Hask', 10, 7, 28);
    s.stats.kills = 0; s.chapterStats.damage = 34;
    world.log('Sera Flint holds the causeway, guarding.', 'hit');
    world.log('Ilya Sorrel sets Garrick burning!', 'burn');
    world.log('Pell stabs Tobin Reed for 7.', 'foe');
    const archer = setActive(world, 'Wren Hallow', 2);
    archer.rally = 1;
    s.phase = 'target'; s.skillMode = false;
    s.hover = { x: 7, y: 4 }; s.cursor = { x: 7, y: 4 };
    s.prompt = 'Wren Hallow — choose a target (red). Esc to go back.';
    return s;
  }
  if (name === 'skill') {
    // Chapter III, round 3: Ilya's Cinderburst cross covers the warlord
    // and both his brutes at the fort gate.
    world.startGame('standard');
    world.startChapter(2);
    place(world, 'Sera Flint', 6, 3, 22);
    place(world, 'Tobin Reed', 6, 5, 18);
    place(world, 'Wren Hallow', 5, 4, 16);
    place(world, 'Ilya Sorrel', 7, 4, 19);
    place(world, 'Ansel Marr', 6, 4, 21);
    place(world, 'Warlord Vex', 9, 4, 31);
    place(world, 'Hask', 8, 3, 20);
    place(world, 'Garrick', 8, 5, 24);
    place(world, 'Voss', 7, 6, 20);
    place(world, 'Mirela', 11, 2, 20);
    place(world, 'Odile', 11, 6, 13);
    s.stats.kills = 13;
    world.log('Warlord Vex bellows from the fort gate.', 'foe');
    world.log('Ansel Marr mends Sera Flint for 9.', 'heal');
    setActive(world, 'Ilya Sorrel', 3);
    s.phase = 'target'; s.skillMode = true;
    s.hover = { x: 8, y: 4 }; s.cursor = { x: 8, y: 4 };
    s.prompt = 'Ilya Sorrel — choose a tile to blast (cross of fire).';
    return s;
  }
  if (name === 'victory') {
    // The ford, cleared in four rounds with every hero standing.
    world.startGame('standard');
    place(world, 'Sera Flint', 8, 4, 24);
    place(world, 'Tobin Reed', 9, 5, 19);
    place(world, 'Wren Hallow', 7, 3, 20);
    place(world, 'Ilya Sorrel', 7, 6, 15);
    place(world, 'Ansel Marr', 8, 5, 21);
    for (const foe of world.alive('foe')) { foe.hp = 0; foe.alive = false; }
    s.round = 4;
    s.stats.kills = 6;
    s.chapterStats = { kills: 6, deaths: 0, damage: 118, startRound: 1 };
    world.log('The last raider flees the ford.', 'chapter');
    world.winChapter();
    s.banner = null;
    return s;
  }
  throw new Error('unknown shot ' + name);
}

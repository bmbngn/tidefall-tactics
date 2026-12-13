// TIDEFALL engine: pure turn-based tactics logic, no DOM, no timers.
// The browser UI and the Node balance simulator both drive this same state
// machine, so a simulated win-rate is a statement about the shipped game.
//
// Core twist: the tide rises +1 every round. Tile elevation is printed on
// the board; when tide == elevation the tile is shallow, when tide passes it
// the tile is deep and drowns whoever cannot swim. Bridges survive one extra
// tide level, then break. Initiative order (SPD) interleaves both sides, so
// the turn-order bar is a real planning tool, not decoration.
import { CLASSES, BOSSES, MAPS, SQUAD, COLS, ROWS } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function rngNext(s) { // mulberry32, state kept inside the battle for determinism
  s.rng = (s.rng + 0x6D2B79F5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let uid = 1;
export function makeUnit(cls, side, x, y, scale = 1) {
  const base = CLASSES[cls] || BOSSES[cls];
  const hp = Math.round(base.hp * scale);
  return { id: uid++, cls, side, x, y, hp, maxHp: hp, shield: 0, moved: false, acted: false,
    boss: !!BOSSES[cls], name: base.name, px: x, py: y, flash: 0, dead: false };
}
export const stats = u => CLASSES[u.cls] || BOSSES[u.cls];

export function createBattle(mapId, opts = {}) {
  const map = MAPS.find(m => m.id === mapId) || MAPS[0];
  const diff = opts.difficulty ?? 1; // 0 gentle, 1 standard, 2 brutal
  const eScale = [0.85, 1, 1.18][diff];
  const s = {
    map, mode: opts.mode || 'campaign', difficulty: diff, round: 1, tide: 1,
    units: [], queue: [], qi: 0, result: null, log: [], telegraph: [], localTide: {},
    score: 0, kills: 0, wave: 0, rng: (opts.seed ?? 1) * 2654435761 >>> 0,
    objective: opts.mode === 'laststand' ? 'laststand' : map.objective,
    surviveRounds: map.rounds || 0, started: true,
  };
  const squad = opts.squad || SQUAD;
  squad.forEach((cls, i) => { const [x, y] = map.player[i % map.player.length]; s.units.push(makeUnit(cls, 'player', x, y, 1.12)); });
  if (map.objective === 'escort' && map.escort) {
    const k = makeUnit('mender', 'escort', map.escort[0], map.escort[1], 2.4);
    k.name = 'Shrine-Keeper'; k.keeper = true; s.units.push(k); s.keeperId = k.id;
  }
  for (const [cls, x, y] of map.enemy) s.units.push(makeUnit(cls, 'enemy', x, y, eScale));
  if (map.boss) {
    const spot = map.id === 'm12' ? [8, 3] : map.id === 'm09' ? [7, 3] : [7, 3];
    s.units.push(makeUnit(map.boss, 'enemy', spot[0], spot[1], eScale));
  }
  if (s.mode === 'laststand') { s.units = s.units.filter(u => u.side === 'player'); spawnWave(s); }
  log(s, `${map.name} — tide level 1. It rises every round.`);
  startRound(s, true);
  return s;
}

export function log(s, msg) { s.log.unshift(msg); if (s.log.length > 40) s.log.pop(); }
export const alive = s => s.units.filter(u => !u.dead && u.hp > 0);
export const unitAt = (s, x, y) => alive(s).find(u => u.x === x && u.y === y);
export const current = s => alive(s).find(u => u.id === s.queue[s.qi]) || null;

export function elevAt(s, x, y) { return Number(s.map.elev[y][x]) || 0; }
export function terrAt(s, x, y) { return s.map.terr[y][x] || '.'; }
export function tideAt(s, x, y) {
  let t = s.tide;
  const lt = s.localTide[key(x, y)];
  if (lt && lt.until >= s.round) t += lt.delta;
  return t;
}
// depth: <0 dry, 0 shallow, >=1 deep/drowning. Bridges float one level higher.
export function depthAt(s, x, y) {
  const bonus = terrAt(s, x, y) === 'b' ? 1 : 0;
  return tideAt(s, x, y) - (elevAt(s, x, y) + bonus);
}
export const isDeep = (s, x, y) => depthAt(s, x, y) >= 1;
export const isShallow = (s, x, y) => depthAt(s, x, y) === 0;
export const canSwim = u => ['diver', 'tidecaller', 'leviathan'].includes(u.cls);

export function moveCost(s, u, x, y) {
  const d = depthAt(s, x, y);
  if (d >= 1) return canSwim(u) ? 1 : 3;              // deep water: wade slowly, drown surely
  if (d === 0) return (u.cls === 'diver' || u.cls === 'tidecaller' || u.cls === 'reefguard') ? 1 : 2;
  if (terrAt(s, x, y) === 'f') return 2;              // mangrove tangle
  return 1;
}

// Dijkstra over the grid; allies can be passed, enemies block, nobody stacks.
export function reachable(s, u) {
  const budget = stats(u).move, best = new Map(), prev = new Map();
  const startK = key(u.x, u.y);
  best.set(startK, 0);
  const frontier = [[0, u.x, u.y]];
  while (frontier.length) {
    frontier.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = frontier.shift();
    if (c > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const occ = unitAt(s, nx, ny);
      if (occ && occ.side !== u.side && !(u.side === 'player' && occ.side === 'escort')) continue;
      const nc = c + moveCost(s, u, nx, ny);
      if (nc > budget) continue;
      const k = key(nx, ny);
      if (nc < (best.get(k) ?? Infinity)) { best.set(k, nc); prev.set(k, key(x, y)); frontier.push([nc, nx, ny]); }
    }
  }
  const out = new Map();
  for (const [k, c] of best) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(s, x, y);
    if (occ && occ.id !== u.id) continue; // can pass through, cannot stop on
    const path = []; let cur = k;
    while (cur) { const [px, py] = cur.split(',').map(Number); path.unshift({ x: px, y: py }); cur = prev.get(cur); }
    out.set(k, { x, y, cost: c, path });
  }
  return out;
}

export function rangeOf(s, u, from = u) {
  const [lo, hi] = stats(u).range;
  let bonus = 0;
  if (u.cls === 'stormbow' && elevAt(s, from.x, from.y) >= 5) bonus = 1;
  return [lo, hi + bonus];
}
export function targetsFrom(s, u, from = u) {
  const [lo, hi] = rangeOf(s, u, from);
  return alive(s).filter(v => {
    // enemies may target the escort keeper; the player never targets allies
    const hostile = u.side === 'enemy' ? v.side !== 'enemy' : v.side === 'enemy';
    const d = dist(from, v);
    return hostile && d >= lo && d <= hi;
  });
}

// ---- combat ---------------------------------------------------------------
export function forecast(s, att, def, from = att) {
  const a = stats(att), d = stats(def);
  const eDiff = elevAt(s, from.x, from.y) - elevAt(s, def.x, def.y);
  let atk = a.atk, defv = d.def;
  if (att.cls === 'sunlancer' && eDiff > 0) atk += 3;
  if (att.cls === 'diver' && depthAt(s, from.x, from.y) >= 0) atk += 3;
  if (att.cls === 'reefguard' && isShallow(s, from.x, from.y)) atk += 2;
  if (def.cls === 'reefguard' && isShallow(s, def.x, def.y)) defv += 4;
  if (att.cls === 'stormbow' && elevAt(s, from.x, from.y) >= 5) atk += 2;
  let dmg = Math.max(1, atk - defv + eDiff * 2);
  let hit = 92 + eDiff * 4;
  if (terrAt(s, def.x, def.y) === 'f' && att.cls !== 'stormbow' && att.cls !== 'mangrove') { hit -= 25; dmg = Math.max(1, dmg - 2); }
  if (isDeep(s, def.x, def.y) && !canSwim(def)) dmg += 3; // floundering target
  hit = Math.max(35, Math.min(100, hit));
  // counterattack preview: defender strikes back if attacker is in its range
  let counter = 0, counterHit = 0;
  const [lo, hi] = rangeOf(s, def);
  const dd = dist(from, def);
  if (dd >= lo && dd <= hi && dmg < def.hp + def.shield) {
    counter = Math.max(1, Math.round((d.atk - a.def - eDiff * 2) * 0.7));
    counterHit = Math.max(35, Math.min(100, 88 - eDiff * 4));
  }
  return { dmg, hit, counter, counterHit, lethal: dmg >= def.hp + def.shield, eDiff };
}

function hurt(s, u, amount, source) {
  let left = amount;
  if (u.shield > 0) { const absorbed = Math.min(u.shield, left); u.shield -= absorbed; left -= absorbed; }
  u.hp -= left; u.flash = 1;
  if (u.hp <= 0 && !u.dead) {
    u.dead = true; u.hp = 0;
    log(s, `${u.name} ${u.side === 'player' ? 'falls' : 'is defeated'}${source ? ' — ' + source : ''}.`);
    if (u.side === 'enemy') { s.kills++; s.score += u.boss ? 500 : 100; }
  }
  return left;
}

export function doMove(s, u, x, y) {
  const cell = reachable(s, u).get(key(x, y));
  if (!cell) return false;
  u.x = x; u.y = y; u.moved = true; u.movedTiles = cell.cost;
  return true;
}

export function doAttack(s, att, def) {
  const f = forecast(s, att, def);
  const events = [];
  if (rngNext(s) * 100 < f.hit) {
    let dmg = f.dmg;
    if (att.cls === 'sunlancer' && (att.movedTiles || 0) >= 3) dmg += 4;
    hurt(s, def, dmg, att.name);
    events.push({ type: 'hit', x: def.x, y: def.y, text: '-' + dmg, color: '#c0392b' });
    log(s, `${att.name} hits ${def.name} for ${dmg}.`);
    // Embermage steam splash on wet tiles
    if (att.cls === 'embermage' && depthAt(s, def.x, def.y) >= 0) {
      for (const v of alive(s)) if (v.side === def.side && v.id !== def.id && dist(v, def) === 1) {
        hurt(s, v, 3, 'steam'); events.push({ type: 'hit', x: v.x, y: v.y, text: '-3 steam', color: '#e4572e' });
      }
    }
  } else {
    events.push({ type: 'miss', x: def.x, y: def.y, text: 'MISS', color: '#666' });
    log(s, `${att.name} misses ${def.name}.`);
  }
  att.acted = true;
  if (!def.dead && f.counter > 0 && rngNext(s) * 100 < f.counterHit) {
    hurt(s, att, f.counter, 'counter');
    events.push({ type: 'hit', x: att.x, y: att.y, text: '-' + f.counter, color: '#7a5c9e' });
    log(s, `${def.name} counters for ${f.counter}.`);
  }
  checkEnd(s);
  return events;
}

// Skills: heal (Mender), AoE blast (Embermage), tide shaping (Tidecaller),
// shield (Warden). Everyone else's skill is a passive already in forecast().
export function skillTargets(s, u) {
  if (u.cls === 'mender') return alive(s).filter(v => (v.side === 'player' || v.side === 'escort') && dist(u, v) <= 2 && v.hp < v.maxHp);
  if (u.cls === 'warden') return alive(s).filter(v => v.side === u.side && dist(u, v) <= 1);
  return [];
}
export function doSkill(s, u, target) { // target: unit (heal/shield) or {x,y} (blast/surge)
  const events = [];
  if (u.cls === 'mender' && target && target.hp !== undefined) {
    let amt = 12 + (nearShrine(s, u) ? 4 : 0);
    target.hp = Math.min(target.maxHp, target.hp + amt);
    events.push({ type: 'heal', x: target.x, y: target.y, text: '+' + amt, color: '#2a9d5f' });
    log(s, `${u.name} mends ${target.name} for ${amt}.`);
  } else if (u.cls === 'warden' && target && target.hp !== undefined) {
    target.shield += 10;
    events.push({ type: 'heal', x: target.x, y: target.y, text: 'AEGIS +10', color: '#7a5c9e' });
    log(s, `${u.name} raises an aegis on ${target.name}.`);
  } else if (u.cls === 'embermage' && target && target.x !== undefined) {
    for (const v of alive(s)) if (v.side !== u.side && Math.abs(v.x - target.x) <= 1 && Math.abs(v.y - target.y) <= 1) {
      hurt(s, v, 9, 'Cinderfall'); events.push({ type: 'hit', x: v.x, y: v.y, text: '-9', color: '#e4572e' });
    }
    log(s, `${u.name} calls Cinderfall.`);
  } else if (u.cls === 'tidecaller' && target && target.x !== undefined) {
    const delta = target.delta ?? 2;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = target.x + dx, y = target.y + dy;
      if (inBounds(x, y)) s.localTide[key(x, y)] = { delta, until: s.round + 1 };
    }
    events.push({ type: 'heal', x: target.x, y: target.y, text: delta > 0 ? 'SURGE' : 'EBB', color: '#1d7a8c' });
    log(s, `${u.name} ${delta > 0 ? 'raises' : 'lowers'} the local tide.`);
  } else return events;
  u.acted = true;
  checkEnd(s);
  return events;
}
export function nearShrine(s, u) {
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
    if (inBounds(u.x + dx, u.y + dy) && terrAt(s, u.x + dx, u.y + dy) === 's') return true;
  return false;
}

// ---- round flow -------------------------------------------------------------
export function startRound(s, first = false) {
  // seize: a unit must still hold the shrine when the next round begins,
  // giving the defence one full round to dislodge them (no diver cheese)
  if (!first && s.objective === 'seize' &&
      alive(s).some(u => u.side === 'player' && terrAt(s, u.x, u.y) === 's')) s.seizeHeld = true;
  if (!first) {
    s.round++;
    s.tide = Math.min(7, s.tide + 1); // even the sunspire floods eventually: no stalemates
    log(s, `Round ${s.round} — the tide rises to level ${s.tide}.`);
    detonateTelegraphs(s);
    // drowning + shrine healing at the moment the water arrives
    for (const u of alive(s)) {
      if (isDeep(s, u.x, u.y) && !canSwim(u)) {
        const dmg = 4 + depthAt(s, u.x, u.y) * 2; // deeper = faster drowning, no heal-loop stalemates
        hurt(s, u, dmg, 'drowning'); log(s, `${u.name} is drowning (-${dmg}).`);
      }
      if (s.round >= 15 && depthAt(s, u.x, u.y) === 0 && !canSwim(u)) hurt(s, u, 4, 'exhaustion');
      if (s.round >= 20) hurt(s, u, 3, 'the sea takes all'); // hard anti-stalemate clock
      if (terrAt(s, u.x, u.y) === 's' && u.side !== 'enemy') u.hp = Math.min(u.maxHp, u.hp + 6);
    }
    moveKeeper(s);
    if (s.mode === 'laststand' && s.round % 2 === 0) spawnWave(s);
  }
  for (const u of s.units) { u.moved = false; u.acted = false; u.movedTiles = 0; }
  // initiative: SPD descending, player wins ties, then id for determinism
  s.queue = alive(s).filter(u => u.side !== 'escort')
    .sort((a, b) => stats(b).spd - stats(a).spd || (a.side === 'player' ? -1 : 1) || a.id - b.id)
    .map(u => u.id);
  s.qi = 0;
  checkEnd(s);
}

function detonateTelegraphs(s) {
  for (const t of s.telegraph) {
    for (const u of alive(s)) if (u.side !== 'enemy' && t.cells.some(c => c.x === u.x && c.y === u.y)) {
      hurt(s, u, t.dmg, t.name); log(s, `${t.name} crashes down on ${u.name} (-${t.dmg}).`);
    }
  }
  s.telegraph = [];
}

// Bosses telegraph their area pattern when they act; it lands next round,
// so the red zone is always a fair, readable warning.
export function bossTelegraph(s, boss) {
  const players = alive(s).filter(u => u.side === 'player');
  if (!players.length) return;
  let cells = [], name = 'Tidal Slam', dmg = 10;
  if (boss.cls === 'leviathan') {
    const c = players.reduce((best, p) => {
      const n = players.filter(q => Math.abs(q.x - p.x) <= 1 && Math.abs(q.y - p.y) <= 1).length;
      return n > best.n ? { p, n } : best;
    }, { p: players[0], n: 0 }).p;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
      if (inBounds(c.x + dx, c.y + dy)) cells.push({ x: c.x + dx, y: c.y + dy });
  } else if (boss.cls === 'reefking') {
    name = 'Coral Eruption'; dmg = 11;
    cells = [{ x: boss.x, y: boss.y }];
    for (let i = 1; i <= 3; i++) for (const [dx, dy] of [[i,0],[-i,0],[0,i],[0,-i]])
      if (inBounds(boss.x + dx, boss.y + dy)) cells.push({ x: boss.x + dx, y: boss.y + dy });
  } else if (boss.cls === 'mangrove') {
    name = 'Thorn Ring'; dmg = 10;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++)
      if (Math.abs(dx) + Math.abs(dy) === 2 && inBounds(boss.x + dx, boss.y + dy)) cells.push({ x: boss.x + dx, y: boss.y + dy });
  } else { // sunspire warden: a 2-wide column of noon light
    name = 'Noonfall'; dmg = 13;
    const tx = players[0].x;
    for (let y = 0; y < ROWS; y++) { cells.push({ x: tx, y }); if (tx + 1 < COLS) cells.push({ x: tx + 1, y }); }
  }
  s.telegraph.push({ cells, dmg, name, bossId: boss.id });
  log(s, `${boss.name} telegraphs ${name} — it lands next round.`);
}

function moveKeeper(s) {
  const k = alive(s).find(u => u.keeper);
  if (!k || !s.map.escortGoal) return;
  const [gx, gy] = s.map.escortGoal;
  for (let step = 0; step < 3; step++) {
    const opts = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx, dy]) => ({ x: k.x + dx, y: k.y + dy }))
      .filter(c => inBounds(c.x, c.y) && !unitAt(s, c.x, c.y) && !isDeep(s, c.x, c.y))
      .sort((a, b) => (Math.abs(a.x - gx) + Math.abs(a.y - gy)) - (Math.abs(b.x - gx) + Math.abs(b.y - gy)));
    if (opts.length && Math.abs(opts[0].x - gx) + Math.abs(opts[0].y - gy) < Math.abs(k.x - gx) + Math.abs(k.y - gy)) {
      k.x = opts[0].x; k.y = opts[0].y;
    }
  }
}

export function spawnWave(s) {
  s.wave++;
  const pool = ['diver', 'reefguard', 'stormbow', 'embermage', 'sunlancer', 'tidecaller'];
  const n = Math.min(3 + s.wave, 7);
  const edges = [];
  for (let x = 0; x < COLS; x++) { edges.push([x, 0]); edges.push([x, ROWS - 1]); }
  for (let i = 0; i < n; i++) {
    const spot = edges[Math.floor(rngNext(s) * edges.length)];
    if (unitAt(s, spot[0], spot[1])) continue;
    const cls = s.wave % 4 === 0 && i === 0 ? 'reefking' : pool[Math.floor(rngNext(s) * pool.length)];
    s.units.push(makeUnit(cls, 'enemy', spot[0], spot[1], 1 + s.wave * 0.06));
  }
  log(s, `Wave ${s.wave} rides the tide in.`);
}

export function advance(s) { // finish current activation, move down the order
  if (s.result) return;
  do { s.qi++; } while (s.qi < s.queue.length && !alive(s).some(u => u.id === s.queue[s.qi]));
  if (s.qi >= s.queue.length) startRound(s);
  checkEnd(s);
}

export function checkEnd(s) {
  if (s.result) return s.result;
  const players = alive(s).filter(u => u.side === 'player');
  const enemies = alive(s).filter(u => u.side === 'enemy');
  const keeper = s.units.find(u => u.keeper);
  if (!players.length) s.result = { win: false, reason: 'The squad is lost to the tide.' };
  else if (keeper && keeper.dead) s.result = { win: false, reason: 'The shrine-keeper fell.' };
  else if (s.objective === 'boss' && !enemies.some(u => u.boss)) s.result = { win: true, reason: 'The boss is defeated.' };
  else if ((s.objective === 'rout' || s.objective === 'seize' || s.objective === 'escort') && !enemies.length)
    s.result = { win: true, reason: 'Enemy force routed.' };
  else if (s.objective === 'seize' && s.seizeHeld)
    s.result = { win: true, reason: 'The shrine is seized and held.' };
  else if (s.objective === 'escort' && keeper && s.map.escortGoal &&
           keeper.x === s.map.escortGoal[0] && keeper.y === s.map.escortGoal[1])
    s.result = { win: true, reason: 'The keeper reached the shrine.' };
  else if (s.objective === 'survive' && s.round > s.surviveRounds)
    s.result = { win: true, reason: `Held for ${s.surviveRounds} rounds.` };
  if (s.result) { s.score += s.result.win ? 1000 + players.reduce((a, u) => a + u.hp, 0) * 10 : s.round * 50; log(s, s.result.reason); }
  return s.result;
}

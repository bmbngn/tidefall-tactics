// TIDEFALL main: input, turn flow and animation around the pure engine.
// Player activation: teal movement overlay -> click a tile (undoable) ->
// click a coral-ringed enemy to open the exact forecast -> ATTACK confirms.
// Enemy activations run the same evaluator the balance simulator uses, one
// readable step at a time. ?shot=cover|maps|boss|roster freezes a real
// mid-game state (app.frozen) for screenshots; nothing animates or advances.
import { MAPS, SQUAD, CLASSES, COLS, ROWS } from './data.js';
import { createBattle, current, reachable, targetsFrom, forecast, doMove, doAttack,
         doSkill, skillTargets, advance, alive, unitAt, depthAt, key } from './engine.js';
import { choosePlanForDifficulty, applyPlan, threatTiles } from './ai.js';
import { draw, L } from './render.js';
import { sfx, toggleMute, muted, startAmbience } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const app = {
  screen: 'title', mode: 'campaign', difficulty: 1, battle: null, buttons: [],
  mouse: null, cursor: { x: 5, y: 4 }, moveCells: null, targets: [], path: null,
  forecast: null, inspect: null, skillMode: false, threatOn: false, threat: null,
  floats: [], busy: false, frozen: false, time: 0, muted,
  progress: load('tidefall-progress', 0),
  squad: (() => { const s = load('tidefall-squad', SQUAD);
    return Array.isArray(s) && s.length === 6 && s.every(c => CLASSES[c]) ? s : [...SQUAD]; })(),
  message: '', nextMap: null, undoSnap: null, resultHandled: false, lastTide: 1,
};
window.app = app;

function refresh() {
  const s = app.battle; if (!s) return;
  const cur = current(s);
  app.moveCells = null; app.targets = []; app.path = null;
  if (cur && cur.side === 'player' && !s.result && !app.busy) {
    if (!cur.moved) app.moveCells = reachable(s, cur);
    if (!cur.acted) app.targets = app.skillMode ? skillTargets(s, cur) : targetsFrom(s, cur);
    app.cursor = { x: cur.x, y: cur.y };
  }
  if (app.threatOn) app.threat = threatTiles(s);
  const idx = MAPS.findIndex(m => m.id === s.map.id);
  app.nextMap = app.mode === 'campaign' && idx >= 0 && idx < MAPS.length - 1 ? MAPS[idx + 1].id : null;
}

function startBattle(mapId) {
  app.battle = createBattle(mapId, { mode: app.mode, difficulty: app.difficulty, squad: app.squad, seed: 7 });
  app.screen = 'battle'; app.forecast = null; app.inspect = null; app.skillMode = false;
  app.floats = []; app.busy = false; app.resultHandled = false; app.lastTide = 1; app.undoSnap = null;
  app.message = `${app.battle.map.blurb} Tide rises +1 every round — elevation is life.`;
  refresh();
}

function addFloats(events) {
  for (const e of events) app.floats.push({ ...e, age: 0 });
  if (events.some(e => e.text.startsWith('-'))) sfx.hit();
  if (events.some(e => e.text === 'MISS')) sfx.miss();
  if (events.some(e => e.text.startsWith('+'))) sfx.heal();
}

function afterActivation() {
  const s = app.battle;
  app.forecast = null; app.skillMode = false; app.undoSnap = null;
  advance(s);
  if (s.tide > app.lastTide) { app.lastTide = s.tide; sfx.tide();
    app.message = `🌊 Round ${s.round}: tide level ${s.tide}. Elevation ${s.tide} is shallow, below it drowns.`; }
  if (s.telegraph.length) sfx.telegraph();
  refresh();
  maybeEnemyTurn();
}

function maybeEnemyTurn() {
  const s = app.battle; if (!s || s.result || app.busy || app.frozen) return;
  const cur = current(s);
  if (!cur || cur.side !== 'enemy') { refresh(); return; }
  app.busy = true; refresh();
  setTimeout(() => {
    const plan = choosePlanForDifficulty(s, cur, app.difficulty);
    addFloats(applyPlan(s, cur, plan));
    app.busy = false;
    afterActivation();
  }, 720);
}

function confirmAttack() {
  const s = app.battle, cur = current(s);
  if (!app.forecast || !cur || cur.side !== 'player' || app.busy) return;
  const def = app.forecast.def;
  app.busy = true;
  addFloats(doAttack(s, cur, def));
  app.forecast = null;
  setTimeout(() => { app.busy = false; afterActivation(); }, 520);
}

function useSkillAt(x, y) {
  const s = app.battle, cur = current(s);
  if (!cur || cur.side !== 'player' || cur.acted) return false;
  let events = null;
  if (cur.cls === 'mender' || cur.cls === 'warden') {
    const t = skillTargets(s, cur).find(v => v.x === x && v.y === y);
    if (t) events = doSkill(s, cur, t);
  } else if (cur.cls === 'embermage') {
    if (Math.abs(x - cur.x) + Math.abs(y - cur.y) <= 2) events = doSkill(s, cur, { x, y });
  } else if (cur.cls === 'tidecaller') {
    if (Math.abs(x - cur.x) + Math.abs(y - cur.y) <= 2) {
      const delta = depthAt(s, x, y) >= 0 ? -2 : 2; // ebb wet ground, surge dry ground
      events = doSkill(s, cur, { x, y, delta });
    }
  }
  if (!events) { app.message = 'That skill cannot reach there.'; return true; }
  addFloats(events); app.busy = true;
  setTimeout(() => { app.busy = false; afterActivation(); }, 520);
  return true;
}

function clickTile(x, y) {
  const s = app.battle; if (!s || s.result || app.busy) return;
  const cur = current(s);
  app.cursor = { x, y };
  const clicked = unitAt(s, x, y);
  if (cur && cur.side === 'player' && !cur.acted) {
    if (app.skillMode) { useSkillAt(x, y); return; }
    if (clicked && clicked.side === 'enemy' && app.targets.some(t => t.id === clicked.id)) {
      app.forecast = { att: cur, def: clicked, f: forecast(s, cur, clicked) };
      app.inspect = clicked; sfx.click();
      app.message = 'Forecast is exact. Click ATTACK ✓ to commit — or move first, the forecast updates.';
      return;
    }
    if (!cur.moved && app.moveCells?.has(key(x, y)) && !(x === cur.x && y === cur.y)) {
      app.undoSnap = { id: cur.id, x: cur.x, y: cur.y };
      if (doMove(s, cur, x, y)) {
        sfx.move(); app.forecast = null;
        app.message = depthAt(s, x, y) >= 1 ? 'Deep water! You will take drowning damage next round.'
          : depthAt(s, x, y) === 0 ? 'Shallow water — Reefguard thrives here, others pay double movement.'
          : 'Moved. Now attack a coral-ringed enemy, use a skill, or WAIT. Undo is free until you act.';
        refresh();
        return;
      }
    }
  }
  app.inspect = clicked || null;
  if (clicked) sfx.click();
}

// ---- actions / input --------------------------------------------------------
function act(action, data) {
  sfx.click(); startAmbience();
  if (action === 'mode') {
    app.mode = data;
    if (data === 'laststand') startBattle('m10');
    else app.screen = 'maps';
  } else if (action === 'title') app.screen = 'title';
  else if (action === 'maps') app.screen = app.battle && app.screen === 'battle' ? 'maps' : 'maps';
  else if (action === 'roster') app.screen = 'roster';
  else if (action === 'difficulty') app.difficulty = data;
  else if (action === 'map') startBattle(data);
  else if (action === 'squad') {
    const i = app.squad.indexOf(data);
    if (i >= 0) app.message = '';
    else { app.squad[app.squad.length - 1] = data; save('tidefall-squad', app.squad); }
    // swap the clicked bench class in for the last squad slot; click again after
    // reordering is unnecessary for a 6-of-8 roster, and progress persists.
  } else if (action === 'confirm-attack') confirmAttack();
  else if (action === 'skill') {
    const cur = app.battle && current(app.battle);
    if (cur && cur.side === 'player' && ['mender', 'warden', 'embermage', 'tidecaller'].includes(cur.cls)) {
      app.skillMode = !app.skillMode; app.forecast = null; refresh();
      app.message = app.skillMode ? CLASSES[cur.cls].skill + ' Click a target.' : '';
    } else if (cur) app.message = `${cur.name}'s skill is passive: ${CLASSES[cur.cls]?.passive || ''}`;
  } else if (action === 'end-turn') {
    const cur = app.battle && current(app.battle);
    if (cur && cur.side === 'player' && !app.busy) afterActivation();
  } else if (action === 'undo') {
    const s = app.battle, cur = s && current(s);
    if (cur && app.undoSnap && app.undoSnap.id === cur.id && !cur.acted) {
      cur.x = app.undoSnap.x; cur.y = app.undoSnap.y; cur.moved = false; cur.movedTiles = 0;
      app.undoSnap = null; app.forecast = null; refresh();
    }
  } else if (action === 'threat') { app.threatOn = !app.threatOn; refresh(); }
  else if (action === 'mute') { app.muted = toggleMute(); }
  else if (action === 'replay') startBattle(app.battle.map.id);
  else if (action === 'next-map' && app.nextMap) startBattle(app.nextMap);
}

function toCanvas(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * L.W / r.width, y: (ev.clientY - r.top) * L.H / r.height };
}
canvas.addEventListener('mousemove', ev => {
  app.mouse = toCanvas(ev);
  const s = app.battle;
  if (app.screen !== 'battle' || !s) return;
  const tx = Math.floor((app.mouse.x - L.bx) / L.tile), ty = Math.floor((app.mouse.y - L.by) / L.tile);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) { app.path = null; return; }
  app.cursor = { x: tx, y: ty };
  const cur = current(s);
  app.path = app.moveCells?.get(key(tx, ty))?.path || null;
  if (cur && cur.side === 'player' && !cur.acted && !app.skillMode) {
    const foe = unitAt(s, tx, ty);
    if (foe && foe.side === 'enemy' && app.targets.some(t => t.id === foe.id))
      app.forecast = { att: cur, def: foe, f: forecast(s, cur, foe) };
  }
});
canvas.addEventListener('click', ev => {
  const p = toCanvas(ev); startAmbience();
  const b = [...app.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (b) { act(b.action, b.data); return; }
  if (app.screen === 'battle') {
    const tx = Math.floor((p.x - L.bx) / L.tile), ty = Math.floor((p.y - L.by) / L.tile);
    if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) clickTile(tx, ty);
  }
});
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { app.muted = toggleMute(); return; }
  if (app.screen !== 'battle') { if (k === 'escape') app.screen = 'title'; return; }
  const move = { arrowleft: [-1,0], a: [-1,0], arrowright: [1,0], d: [1,0], arrowup: [0,-1], w: [0,-1], arrowdown: [0,1], s: [0,1] }[k];
  if (move) { app.cursor.x = Math.max(0, Math.min(COLS - 1, app.cursor.x + move[0]));
              app.cursor.y = Math.max(0, Math.min(ROWS - 1, app.cursor.y + move[1])); ev.preventDefault(); }
  else if (k === 'enter') clickTile(app.cursor.x, app.cursor.y);
  else if (k === ' ') { ev.preventDefault(); act('end-turn'); }
  else if (k === 'escape') { app.skillMode = false; app.forecast = null; app.inspect = null; refresh(); }
  else if (k === 't') act('threat');
  else if (k === 'tab') {
    ev.preventDefault();
    const s = app.battle, players = alive(s).filter(u => u.side === 'player');
    const i = players.findIndex(u => app.inspect && u.id === app.inspect.id);
    const next = players[(i + 1) % players.length];
    if (next) { app.inspect = next; app.cursor = { x: next.x, y: next.y }; }
  }
});

// ---- frozen screenshot states (?shot=, L43) --------------------------------
function setupShot(name) {
  app.frozen = true;
  if (name === 'maps') { app.mode = 'campaign'; app.progress = 5; app.screen = 'maps'; return; }
  if (name === 'roster') { app.screen = 'roster'; return; }
  if (name === 'boss') {
    app.mode = 'campaign'; startBattle('m12');
    const s = app.battle; s.tide = 3; s.round = 5; app.lastTide = 3;
    const boss = alive(s).find(u => u.boss); boss.x = boss.px = 7; boss.y = boss.py = 3; boss.hp = 42;
    const players = alive(s).filter(u => u.side === 'player');
    const spots = [[6,3],[5,4],[4,3],[4,4],[3,3],[3,4]];
    players.forEach((u, i) => { u.x = u.px = spots[i][0]; u.y = u.py = spots[i][1]; u.hp = Math.round(u.maxHp * (0.55 + i * 0.07)); });
    s.telegraph = [{ name: 'Tidal Slam', dmg: 10, bossId: boss.id,
      cells: [4,5,6].flatMap(x => [2,3,4].map(y => ({ x, y }))) }];
    const sun = players[0];
    s.queue = [sun.id, boss.id, ...s.queue.filter(id => id !== sun.id && id !== boss.id)]; s.qi = 0;
    app.inspect = boss; app.forecast = { att: sun, def: boss, f: forecast(s, sun, boss) };
    s.log = ['MOTHER OF TIDES telegraphs Tidal Slam — it lands next round.',
             'Round 5 — the tide rises to level 3. Elevation 2 drowns.',
             'Stormbow holds elevation 6: +1 range, +2 damage.'];
    app.message = '💦 The Mother of Tides telegraphs her splash a round ahead — coral means move!';
    refresh(); app.inspect = boss; app.forecast = { att: sun, def: boss, f: forecast(s, sun, boss) };
    app.moveCells = null; app.targets = targetsFrom(s, sun);
    return;
  }
  // cover (v3 BRIGHT hook): the finale moment in sunshine — the friendly
  // Mother of Tides splashing in beside the last golden peak at tide 4,
  // candy squad holding the high tiles, foam-badge tiles sinking around
  // them, splash telegraphed down the south slope, hero forecast open.
  // First screenshot must read in 2s: "sunny tactics, the tide is rising!"
  app.mode = 'campaign'; startBattle('m12');
  const s = app.battle; s.tide = 4; s.round = 6; app.lastTide = 4;
  const boss = alive(s).find(u => u.boss); boss.x = boss.px = 7; boss.y = boss.py = 3; boss.hp = 31;
  const players = alive(s).filter(u => u.side === 'player');
  const spots = [[6,3],[5,3],[6,2],[5,4],[4,3],[6,5]];
  players.forEach((u, i) => { u.x = u.px = spots[i][0]; u.y = u.py = spots[i][1]; u.hp = Math.round(u.maxHp * (0.5 + i * 0.08)); });
  s.telegraph = [{ name: 'Tidal Slam', dmg: 10, bossId: boss.id,
    cells: [5,6,7].flatMap(x => [5,6,7].map(y => ({ x, y }))) }];
  const sun = players[0];
  s.log = ['Round 6 — tide level 4. Coral ① tiles sink next round!',
           'MOTHER OF TIDES splashes in — coral tiles get slammed!',
           'Sunlancer holds the golden peak. Downhill: +3 damage.'];
  s.queue = [sun.id, boss.id, ...s.queue.filter(id => id !== sun.id && id !== boss.id)]; s.qi = 0;
  app.message = '🌊 Tide 4: tiles with a coral ① badge sink next round. Splash her from the gold peak!';
  refresh();
  app.forecast = { att: sun, def: boss, f: forecast(s, sun, boss) };
  app.inspect = null;
  app.moveCells = null; app.targets = targetsFrom(s, sun);
}

// ---- main loop ---------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!app.frozen) {
    app.time += dt;
    const s = app.battle;
    if (s) for (const u of s.units) {
      u.px += (u.x - u.px) * Math.min(1, dt * 9);
      u.py += (u.y - u.py) * Math.min(1, dt * 9);
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    }
    for (const f of app.floats) f.age += dt;
    app.floats = app.floats.filter(f => f.age < 1.15);
    if (s?.result && !app.resultHandled) {
      app.resultHandled = true;
      if (s.result.win) { sfx.win();
        if (app.mode === 'campaign') {
          const idx = MAPS.findIndex(m => m.id === s.map.id);
          app.progress = Math.max(app.progress, idx + 1); save('tidefall-progress', app.progress);
        }
      } else sfx.lose();
    }
    if (s && !s.result) maybeEnemyTurn();
  }
  draw(ctx, app);
  requestAnimationFrame(frame);
}
const shot = params.get('shot');
if (shot) setupShot(shot);
requestAnimationFrame(frame);

// TIDEFALL render: dawn archipelago on parchment — teal water, coral danger,
// gold high ground. Deliberately the opposite of the dark-dungeon tactics
// field: the first screenshot must read in two seconds as "the board is
// drowning", so elevation numbers, translucent flood water, coloured move /
// attack overlays, the initiative bar and the combat forecast are all drawn
// large and labelled, never hidden behind menus.
import { CLASSES, BOSSES, BIOMES, MAPS, MODES, OBJECTIVE_TEXT, COLS, ROWS } from './data.js';
import { elevAt, terrAt, depthAt, current, alive, stats, key } from './engine.js';

export const L = { W: 1280, H: 800, bx: 24, by: 96, tile: 72, px: 832, pw: 424 };
L.bw = COLS * L.tile; L.bh = ROWS * L.tile;
const INK = '#173f3a', PAPER = '#f6ead2', TEAL = '#1d7a8c', CORAL = '#e4572e', GOLD = '#d98e04';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(ctx, s, x, y, size = 16, color = INK, align = 'left', weight = 600, font = 'Georgia, serif') {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size = 14, color = INK, lh = 18, weight = 500) {
  ctx.font = `${weight} ${size}px Georgia, serif`; ctx.fillStyle = color;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '', yy = y;
  for (const word of String(s).split(' ')) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), x, yy);
  return yy + lh;
}
function button(app, ctx, x, y, w, h, label, action, data, opts = {}) {
  const hover = app.mouse && app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  ctx.fillStyle = opts.fill || (hover ? '#ffe9b8' : '#fff8e7');
  ctx.strokeStyle = opts.stroke || TEAL; ctx.lineWidth = hover ? 3 : 2;
  rr(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2, opts.size || 17, opts.color || INK, 'center', 800);
  app.buttons.push({ x, y, w, h, action, data });
}
function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, L.H);
  g.addColorStop(0, '#fdeed3'); g.addColorStop(0.55, PAPER); g.addColorStop(1, '#cfe8dd');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
  // dawn sun + sea band, the postcard frame every screen shares
  ctx.fillStyle = '#f4b942'; ctx.beginPath(); ctx.arc(1150, 92, 46, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(244,185,66,.25)'; ctx.beginPath(); ctx.arc(1150, 92, 72, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(29,122,140,.16)'; ctx.fillRect(0, L.H - 54, L.W, 54);
  ctx.strokeStyle = 'rgba(29,122,140,.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 53 + (t * 14) % 53), y = L.H - 38 + (i % 3) * 13;
    ctx.beginPath(); ctx.arc(x, y, 13, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
}

export function draw(ctx, app) {
  app.buttons = [];
  backdrop(ctx, app.frozen ? 0 : app.time);
  if (app.screen === 'title') drawTitle(ctx, app);
  else if (app.screen === 'maps') drawMaps(ctx, app);
  else if (app.screen === 'roster') drawRoster(ctx, app);
  else drawBattle(ctx, app);
}

function drawTitle(ctx, app) {
  txt(ctx, 'TIDEFALL', 640, 118, 92, INK, 'center', 900);
  txt(ctx, 'turn-based tactics on a drowning board', 640, 176, 27, TEAL, 'center', 700);
  txt(ctx, 'The tide rises every round. Low tiles flood, bridges break, and the last gold hill is worth a war.', 640, 214, 18, INK, 'center', 500);
  const chips = ['12 drowning maps', '8 classes · real synergies', '4 leviathan bosses', '3 modes', 'forecast + counterattacks'];
  let cx = 640 - chips.reduce((a, c) => a + c.length * 9.4 + 26, 0) / 2;
  for (const c of chips) {
    const w = c.length * 9.4 + 18;
    ctx.fillStyle = 'rgba(255,248,231,.92)'; ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    rr(ctx, cx, 238, w, 34, 17); ctx.fill(); ctx.stroke();
    txt(ctx, c, cx + w / 2, 256, 15, INK, 'center', 700); cx += w + 10;
  }
  // decorative drowning archipelago strip: elevation islands, water creeping in
  const demo = MAPS[11];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const e = Number(demo.elev[y][x]), px = 352 + x * 52, py = 292 + y * 30;
    ctx.fillStyle = BIOMES.sunspire.dry[e]; ctx.fillRect(px, py, 50, 28);
    if (e <= 3) { ctx.fillStyle = 'rgba(29,122,204,.55)'; ctx.fillRect(px, py, 50, 28); }
    txt(ctx, String(e), px + 25, py + 15, 13, e <= 3 ? '#fff' : INK, 'center', 800);
  }
  txt(ctx, 'elevation numbers vs rising tide — that is the whole war', 640, 548, 16, TEAL, 'center', 700);
  MODES.forEach((m, i) => {
    const x = 150 + i * 340;
    button(app, ctx, x, 578, 320, 86, '', 'mode', m.id, { fill: '#fff8e7' });
    txt(ctx, m.name, x + 160, 604, 25, INK, 'center', 900);
    wrap(ctx, m.desc, x + 18, 634, 284, 13.5, '#44605a', 16, 600);
  });
  button(app, ctx, 470, 684, 340, 52, 'ROSTER — 8 CLASSES & SYNERGIES', 'roster', null, { size: 16 });
  txt(ctx, 'Mouse + keyboard: arrows/WASD cursor · Enter select · Tab next unit · Space end turn · Esc cancel · T threat · M mute', 640, 762, 14.5, '#44605a', 'center', 600);
}

function drawMaps(ctx, app) {
  txt(ctx, app.mode === 'skirmish' ? 'SKIRMISH — pick any map' : 'CAMPAIGN — 12 drowning maps', 48, 52, 36, INK, 'left', 900);
  txt(ctx, 'Lagoon · Reef · Mangrove · Sunspire — rout, seize, survive, escort, and four bosses', 48, 88, 17, TEAL, 'left', 600);
  button(app, ctx, 1096, 28, 136, 46, '← TITLE', 'title', null, { size: 16 });
  if (app.mode === 'skirmish') {
    ['Gentle', 'Standard', 'Brutal'].forEach((d, i) =>
      button(app, ctx, 700 + i * 128, 28, 118, 46, d, 'difficulty', i,
        { fill: app.difficulty === i ? '#ffe9b8' : '#fff8e7', stroke: app.difficulty === i ? CORAL : TEAL, size: 15 }));
  }
  MAPS.forEach((m, i) => {
    const x = 48 + (i % 4) * 302, y = 118 + Math.floor(i / 4) * 196, w = 284, h = 178;
    const locked = app.mode === 'campaign' && i > app.progress;
    ctx.fillStyle = locked ? 'rgba(220,214,196,.85)' : '#fff8e7';
    ctx.strokeStyle = BIOMES[m.biome].accent; ctx.lineWidth = 2.5;
    rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
    // mini elevation preview, tide line at 3 so the flood reads instantly
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const e = Number(m.elev[ty][tx]) || 0;
      ctx.fillStyle = BIOMES[m.biome].dry[e];
      ctx.fillRect(x + 14 + tx * 15, y + 44 + ty * 11, 14, 10);
      if (e <= 3) { ctx.fillStyle = 'rgba(29,122,204,.5)'; ctx.fillRect(x + 14 + tx * 15, y + 44 + ty * 11, 14, 10); }
    }
    txt(ctx, `${i + 1}. ${m.name}`, x + 14, y + 24, 17, locked ? '#8a8474' : INK, 'left', 900);
    txt(ctx, m.boss ? 'BOSS' : m.objective.toUpperCase(), x + w - 14, y + 24, 13, m.boss ? CORAL : TEAL, 'right', 900);
    txt(ctx, BIOMES[m.biome].name, x + 190, y + 58, 14, BIOMES[m.biome].accent, 'left', 800);
    wrap(ctx, OBJECTIVE_TEXT[m.objective], x + 190, y + 80, 84, 12, '#44605a', 14, 600);
    if (app.progress > i) txt(ctx, '✓ cleared', x + 190, y + 106, 13, '#2a9d5f', 'left', 800);
    wrap(ctx, locked ? 'Clear the previous map to unlock.' : m.blurb, x + 14, y + 146, w - 28, 12.5, '#44605a', 15, 500);
    if (!locked) app.buttons.push({ x, y, w, h, action: 'map', data: m.id });
  });
  txt(ctx, `Campaign progress: ${Math.min(app.progress, 12)}/12 maps cleared · saved locally`, 48, 724, 15, TEAL, 'left', 700);
}

function drawRoster(ctx, app) {
  txt(ctx, 'THE TIDEFALL ROSTER — 8 classes, built to combo', 48, 50, 34, INK, 'left', 900);
  txt(ctx, 'Gold ring = in your squad of 6 · click a card to swap · synergies are rules, not flavour', 48, 84, 16.5, TEAL, 'left', 600);
  button(app, ctx, 1096, 26, 136, 46, '← TITLE', 'title', null, { size: 16 });
  Object.entries(CLASSES).forEach(([id, c], i) => {
    const x = 48 + (i % 4) * 302, y = 108 + Math.floor(i / 4) * 252, w = 284, h = 236;
    const inSquad = app.squad.includes(id);
    ctx.fillStyle = '#fff8e7'; ctx.strokeStyle = inSquad ? GOLD : c.color; ctx.lineWidth = inSquad ? 4 : 2.5;
    rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 36, y + 38, 24, 0, 7); ctx.fill();
    txt(ctx, c.glyph, x + 36, y + 39, 24, '#fff', 'center', 900);
    txt(ctx, c.name, x + 70, y + 28, 20, INK, 'left', 900);
    txt(ctx, c.role, x + 70, y + 50, 13, TEAL, 'left', 700);
    txt(ctx, `HP${c.hp} ATK${c.atk} DEF${c.def} MOV${c.move} RNG${c.range[0]}-${c.range[1]} SPD${c.spd}`,
      x + 14, y + 80, 13, INK, 'left', 800, 'monospace');
    let yy = wrap(ctx, c.passive, x + 14, y + 104, w - 28, 13, '#33473f', 16, 600);
    yy = wrap(ctx, c.skill, x + 14, yy + 2, w - 28, 13, CORAL, 16, 700);
    wrap(ctx, '↔ ' + c.synergy, x + 14, yy + 2, w - 28, 12.5, '#44605a', 15, 500);
    app.buttons.push({ x, y, w, h, action: 'squad', data: id });
  });
  txt(ctx, 'BOSSES:  Mother of Tides (3×3 slam) · Reef King (coral cross) · Mangrove Heart (thorn ring) · Sunspire Warden (noon column) — every pattern telegraphed a round ahead',
    640, 640, 15.5, CORAL, 'center', 800);
  MODES.forEach((m, i) => button(app, ctx, 150 + i * 340, 668, 320, 54, m.name, 'mode', m.id, { size: 19 }));
}

// ---- battle ---------------------------------------------------------------
function drawBattle(ctx, app) {
  const s = app.battle; if (!s) return;
  const cur = current(s);
  // header: title hook + map + the tide clock, readable at thumbnail size
  txt(ctx, 'TIDEFALL', 24, 30, 30, INK, 'left', 900);
  txt(ctx, `${s.map.name} · ${BIOMES[s.map.biome].name}`, 196, 30, 19, TEAL, 'left', 800);
  ctx.fillStyle = TEAL; rr(ctx, 560, 8, 256, 44, 10); ctx.fill();
  txt(ctx, `🌊 TIDE ${s.tide} · ROUND ${s.round}`, 688, 30, 20, '#fff', 'center', 900);
  txt(ctx, s.tide >= 6 ? 'tide at its peak' : `next round: elevation ≤ ${s.tide + 1} floods`, 688, 66, 13, CORAL, 'center', 800);
  txt(ctx, OBJECTIVE_TEXT[s.objective] + (s.objective === 'survive' ? ` (${s.surviveRounds})` : ''), 1256, 24, 15.5, INK, 'right', 800);
  txt(ctx, `score ${s.score} · kills ${s.kills}${s.mode === 'laststand' ? ' · wave ' + s.wave : ''}`, 1256, 48, 14, '#44605a', 'right', 700);
  drawTurnOrder(ctx, app, s, cur);
  drawBoard(ctx, app, s, cur);
  drawPanel(ctx, app, s, cur);
  // bottom log strip
  ctx.fillStyle = 'rgba(255,248,231,.9)'; ctx.strokeStyle = 'rgba(23,63,58,.35)'; ctx.lineWidth = 1.5;
  rr(ctx, 24, 684, L.bw, 72, 10); ctx.fill(); ctx.stroke();
  s.log.slice(0, 3).forEach((line, i) => txt(ctx, '· ' + line, 40, 702 + i * 20, 14.5, i ? '#5a7268' : INK, 'left', i ? 500 : 700));
  if (s.result) drawResult(ctx, app, s);
}

function drawTurnOrder(ctx, app, s, cur) {
  txt(ctx, 'TURN ORDER →', 24, 76, 13, TEAL, 'left', 900);
  let x = 128;
  for (let i = s.qi; i < s.queue.length && x < 800; i++) {
    const u = alive(s).find(v => v.id === s.queue[i]); if (!u) continue;
    const isCur = cur && u.id === cur.id;
    ctx.fillStyle = stats(u).color; ctx.beginPath(); ctx.arc(x + 13, 76, isCur ? 15 : 12, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? GOLD : CORAL; ctx.lineWidth = isCur ? 4 : 2.5; ctx.stroke();
    txt(ctx, stats(u).glyph, x + 13, 77, isCur ? 15 : 12, '#fff', 'center', 900);
    if (isCur) txt(ctx, '▼', x + 13, 56, 13, CORAL, 'center', 900);
    x += isCur ? 40 : 33;
  }
  txt(ctx, 'gold = yours · coral = enemy · SPD order', 816, 76, 12.5, '#5a7268', 'right', 600);
}

function drawBoard(ctx, app, s, cur) {
  const { bx, by, tile } = L;
  ctx.fillStyle = '#8a6d3b'; rr(ctx, bx - 6, by - 6, L.bw + 12, L.bh + 12, 12); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tile, py = by + y * tile, e = elevAt(s, x, y), d = depthAt(s, x, y), terr = terrAt(s, x, y);
    ctx.fillStyle = BIOMES[s.map.biome].dry[e]; ctx.fillRect(px, py, tile, tile);
    // contour shading: higher ground catches the dawn
    ctx.fillStyle = `rgba(255,240,200,${e * 0.045})`; ctx.fillRect(px, py, tile, tile * 0.42);
    if (d === 0) { ctx.fillStyle = 'rgba(64,164,214,.52)'; ctx.fillRect(px, py, tile, tile); }
    if (d >= 1) { ctx.fillStyle = 'rgba(20,96,160,.78)'; ctx.fillRect(px, py, tile, tile); }
    if (d >= 0) { // wavelets + foam lip on flooded tiles
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
      const wob = app.frozen ? 0 : Math.sin(app.time * 2 + x + y) * 2;
      ctx.beginPath(); ctx.arc(px + 18 + wob, py + 52, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 50 - wob, py + 60, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    drawTerrain(ctx, terr, px, py, tile, d);
    txt(ctx, String(e), px + 11, py + 12, 14, d >= 0 ? '#fff' : 'rgba(23,63,58,.75)', 'center', 900, 'monospace');
    ctx.strokeStyle = 'rgba(23,63,58,.22)'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, tile - 1, tile - 1);
  }
  // escort goal flag
  if (s.map.escortGoal && s.objective === 'escort') {
    const [gx, gy] = s.map.escortGoal, px = bx + gx * tile, py = by + gy * tile;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
    txt(ctx, '⚑ GOAL', px + tile / 2, py + 14, 13, GOLD, 'center', 900);
  }
  // overlays: threat, telegraph, move range, attack/skill targets, cursor
  if (app.threatOn && app.threat) for (const k of app.threat) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(228,87,46,.16)'; ctx.fillRect(bx + x * tile, by + y * tile, tile, tile);
  }
  for (const t of s.telegraph) for (const c of t.cells) {
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(192,30,30,.34)'; ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(160,20,20,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py + tile); ctx.lineTo(px + tile, py); ctx.stroke();
  }
  if (s.telegraph.length) {
    const t = s.telegraph[0];
    ctx.fillStyle = 'rgba(160,20,20,.92)'; rr(ctx, bx + 150, by + L.bh - 40, L.bw - 300, 34, 8); ctx.fill();
    txt(ctx, `⚠ ${t.name.toUpperCase()} LANDS NEXT ROUND (-${t.dmg})`, bx + L.bw / 2, by + L.bh - 23, 16, '#fff', 'center', 900);
  }
  if (app.moveCells) for (const c of app.moveCells.values()) {
    if (cur && c.x === cur.x && c.y === cur.y) continue;
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(64,220,110,.48)'; ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = 'rgba(16,120,60,.9)'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
  }
  for (const v of app.targets || []) {
    const px = bx + v.x * tile, py = by + v.y * tile;
    ctx.strokeStyle = app.skillMode ? '#2a9d5f' : CORAL; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, 30, 0, 7); ctx.stroke();
    txt(ctx, app.skillMode ? '✚' : '⚔', px + tile - 12, py + 13, 16, app.skillMode ? '#2a9d5f' : CORAL, 'center', 900);
  }
  if (app.path) for (const c of app.path) {
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath();
    ctx.arc(bx + c.x * tile + tile / 2, by + c.y * tile + tile / 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2; ctx.stroke();
  }
  if (app.cursor) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.strokeRect(bx + app.cursor.x * tile + 2, by + app.cursor.y * tile + 2, tile - 4, tile - 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + app.cursor.x * tile + 5, by + app.cursor.y * tile + 5, tile - 10, tile - 10);
  }
  for (const u of alive(s)) drawUnit(ctx, app, s, u, cur);
  for (const f of app.floats) {
    txt(ctx, f.text, bx + f.x * tile + tile / 2, by + f.y * tile + 8 - f.age * 34, 21, f.color, 'center', 900);
  }
}

function drawTerrain(ctx, terr, px, py, tile, depth) {
  if (terr === 'f') { // mangrove canopy
    for (const [ox, oy, r] of [[22, 30, 15], [46, 24, 13], [36, 46, 16]]) {
      ctx.fillStyle = depth >= 1 ? 'rgba(58,110,60,.55)' : '#4a7c3a';
      ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(px + ox - 4, py + oy - 5, r * .45, 0, 7); ctx.fill();
    }
  } else if (terr === 'r') { // reef coral
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const ox of [22, 38, 52]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + 56); ctx.lineTo(px + ox - 4, py + 34);
      ctx.moveTo(px + ox - 4, py + 40); ctx.lineTo(px + ox - 12, py + 30); ctx.stroke();
    }
  } else if (terr === 's') { // shrine gate
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(px + 16, py + 18, 7, 38); ctx.fillRect(px + 49, py + 18, 7, 38);
    ctx.fillRect(px + 10, py + 12, 52, 8); ctx.fillRect(px + 16, py + 28, 40, 6);
    txt(ctx, '✚', px + 36, py + 62, 15, '#2a9d5f', 'center', 900);
  } else if (terr === 'b') { // bridge planks, gone once the tide tops them
    if (depth < 1) {
      ctx.fillStyle = '#a9743f';
      for (let i = 0; i < 5; i++) ctx.fillRect(px + 4, py + 12 + i * 11, tile - 8, 7);
      ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 4, py + 10); ctx.lineTo(px + tile - 4, py + 10);
      ctx.moveTo(px + 4, py + tile - 10); ctx.lineTo(px + tile - 4, py + tile - 10); ctx.stroke();
    } else txt(ctx, '✕ bridge', px + tile / 2, py + tile / 2, 13, '#fff', 'center', 900);
  }
}

function drawUnit(ctx, app, s, u, cur) {
  const { bx, by, tile } = L;
  const cx = bx + u.px * tile + tile / 2, cy = by + u.py * tile + tile / 2;
  const r = u.boss ? 31 : 25;
  ctx.fillStyle = 'rgba(23,63,58,.28)'; ctx.beginPath(); ctx.ellipse(cx, cy + r - 2, r * .85, 8, 0, 0, 7); ctx.fill();
  if (cur && u.id === cur.id && !s.result) {
    const pulse = app.frozen ? 4 : 4 + Math.sin(app.time * 5) * 2.5;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + pulse, 0, 7); ctx.stroke();
    txt(ctx, '▼', cx, cy - r - 13, 16, CORAL, 'center', 900);
  }
  ctx.globalAlpha = u.acted && u.side !== 'escort' ? 0.55 : 1;
  ctx.fillStyle = stats(u).color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? GOLD : u.side === 'escort' ? '#f4b942' : CORAL;
  ctx.lineWidth = u.boss ? 5 : 4; ctx.stroke();
  if (u.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${u.flash * .7})`; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  if (u.boss) { // crown spikes so the boss reads at thumbnail size
    ctx.fillStyle = GOLD;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 11 - 5, cy - r + 4); ctx.lineTo(cx + i * 11, cy - r - 11); ctx.lineTo(cx + i * 11 + 5, cy - r + 4); ctx.fill();
    }
  }
  txt(ctx, u.keeper ? '★' : stats(u).glyph, cx, cy + 1, u.boss ? 27 : 22, '#fff', 'center', 900);
  ctx.globalAlpha = 1;
  // HP bar + shield pips
  const w = 52, frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(23,63,58,.75)'; rr(ctx, cx - w / 2, cy + r + 3, w, 9, 4); ctx.fill();
  ctx.fillStyle = frac > .5 ? '#2a9d5f' : frac > .25 ? '#e8a33d' : '#c0392b';
  if (frac > 0) { rr(ctx, cx - w / 2 + 1, cy + r + 4, (w - 2) * frac, 7, 3); ctx.fill(); }
  txt(ctx, `${u.hp}`, cx, cy + r + 8, 10.5, '#fff', 'center', 900, 'monospace');
  if (u.shield > 0) txt(ctx, `🛡${u.shield}`, cx + r - 2, cy - r + 4, 12, '#7a5c9e', 'center', 900);
  if (depthAt(s, u.x, u.y) >= 1 && !['diver', 'tidecaller', 'leviathan'].includes(u.cls))
    txt(ctx, 'DROWNING', cx, cy - r - 12, 11, '#c0392b', 'center', 900);
}

function unitCard(ctx, app, u, x, y, w, label) {
  const c = stats(u);
  ctx.fillStyle = '#fff8e7'; ctx.strokeStyle = c.color; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, 118, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 34, y + 36, 23, 0, 7); ctx.fill();
  txt(ctx, u.keeper ? '★' : c.glyph, x + 34, y + 37, 22, '#fff', 'center', 900);
  txt(ctx, label, x + 66, y + 18, 12, TEAL, 'left', 900);
  txt(ctx, u.name, x + 66, y + 40, 19, INK, 'left', 900);
  txt(ctx, `HP ${u.hp}/${u.maxHp}${u.shield ? ' +' + u.shield + ' shield' : ''} · ATK ${c.atk} · DEF ${c.def} · MOVE ${c.move} · RNG ${c.range[0]}-${c.range[1]} · SPD ${c.spd}`,
    x + 14, y + 72, 13, INK, 'left', 800, 'monospace');
  wrap(ctx, c.passive || c.pattern, x + 14, y + 94, w - 28, 12.5, '#44605a', 15, 600);
}

function drawPanel(ctx, app, s, cur) {
  const x = L.px, w = L.pw;
  const focus = app.inspect || cur;
  if (focus) unitCard(ctx, app, focus, x, 96, w,
    focus === cur ? (cur.side === 'player' ? 'YOUR MOVE — click a green tile, then a target' : 'ENEMY TURN') : 'INSPECTING');
  // forecast card: the decision panel, always labelled with exact numbers
  let y = 226;
  ctx.fillStyle = app.forecast ? '#fff3d6' : 'rgba(255,248,231,.75)';
  ctx.strokeStyle = app.forecast ? CORAL : 'rgba(23,63,58,.3)'; ctx.lineWidth = app.forecast ? 3 : 1.5;
  rr(ctx, x, y, w, 128, 12); ctx.fill(); ctx.stroke();
  txt(ctx, '⚔ COMBAT FORECAST', x + 16, y + 22, 16, CORAL, 'left', 900);
  if (app.forecast) {
    const { att, def, f } = app.forecast;
    txt(ctx, `${att.name}  →  ${def.name}`, x + 16, y + 48, 17, INK, 'left', 900);
    txt(ctx, `${f.dmg} dmg · ${f.hit}% hit${f.lethal ? ' · LETHAL' : ''}`, x + 16, y + 74, 19, f.lethal ? CORAL : INK, 'left', 900, 'monospace');
    txt(ctx, f.counter ? `counter: ${f.counter} dmg · ${f.counterHit}%` : 'no counterattack', x + 16, y + 98, 15, '#7a5c9e', 'left', 800, 'monospace');
    txt(ctx, f.eDiff > 0 ? `high ground +${f.eDiff} elev` : f.eDiff < 0 ? `uphill ${f.eDiff} elev` : 'level ground',
      x + w - 16, y + 74, 14, TEAL, 'right', 800);
    button(app, ctx, x + w - 150, y + 84, 134, 36, 'ATTACK ✓', 'confirm-attack', null, { fill: '#ffd9c9', stroke: CORAL, size: 16 });
  } else {
    wrap(ctx, 'Hover or click an enemy in range (coral ring) to see exact damage, hit chance and counterattack before you commit. Green tiles = movement range. Elevation difference swings damage by 2 per level.',
      x + 16, y + 52, w - 32, 13.5, '#44605a', 17, 600);
  }
  // action buttons
  y = 366;
  const playerTurn = cur && cur.side === 'player' && !s.result && !app.busy;
  const skillName = cur && CLASSES[cur.cls] ? CLASSES[cur.cls].skill.split('—')[0].trim() : 'Skill';
  button(app, ctx, x, y, 204, 48, app.skillMode ? '✚ PICK TARGET…' : `✦ ${skillName}`, 'skill', null,
    { fill: playerTurn ? '#e3f2e8' : '#eee7d4', stroke: '#2a9d5f', size: 15 });
  button(app, ctx, x + 220, y, 204, 48, 'WAIT / END TURN ⏭', 'end-turn', null,
    { fill: playerTurn ? '#ffe9b8' : '#eee7d4', stroke: GOLD, size: 15 });
  button(app, ctx, x, y + 60, 132, 42, '↩ UNDO MOVE', 'undo', null, { size: 13.5 });
  button(app, ctx, x + 146, y + 60, 132, 42, app.threatOn ? 'THREAT: ON' : 'THREAT (T)', 'threat', null, { size: 13.5 });
  button(app, ctx, x + 292, y + 60, 132, 42, app.muted ? '🔇 MUTED (M)' : '🔊 SOUND (M)', 'mute', null, { size: 13.5 });
  // tide forecast mini-map legend: what floods next, in words
  y = 492;
  ctx.fillStyle = 'rgba(29,122,140,.12)'; ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 92, 12); ctx.fill(); ctx.stroke();
  txt(ctx, '🌊 TIDE TABLE', x + 16, y + 20, 15, TEAL, 'left', 900);
  wrap(ctx, `Now: elevation ${s.tide} is shallow, below it deep (drowning damage grows with depth). ` +
    (s.tide >= 6 ? 'The tide has peaked — hold the gold.' :
      `Round ${s.round + 1}: elevation ${s.tide + 1} turns shallow, elevation ${s.tide} drowns. Bridges break one level later.`),
    x + 16, y + 44, w - 32, 13.5, INK, 17, 600);
  button(app, ctx, x, 600, 204, 44, 'ROSTER', 'roster', null, { size: 15 });
  button(app, ctx, x + 220, 600, 204, 44, '← MAPS / MENU', 'maps', null, { size: 15 });
  txt(ctx, 'Arrows/WASD cursor · Enter act · Tab cycle · Space end · Esc cancel', x + w / 2, 664, 13, '#5a7268', 'center', 600);
  if (app.message) {
    ctx.fillStyle = 'rgba(23,63,58,.92)'; rr(ctx, x, 684, w, 72, 10); ctx.fill();
    wrap(ctx, app.message, x + 16, 706, w - 32, 14.5, '#fff8e7', 18, 700);
  }
}

function drawResult(ctx, app, s) {
  ctx.fillStyle = 'rgba(23,63,58,.55)'; ctx.fillRect(0, 0, L.W, L.H);
  const w = 560, h = 330, x = (L.W - w) / 2, y = (L.H - h) / 2;
  ctx.fillStyle = PAPER; ctx.strokeStyle = s.result.win ? GOLD : CORAL; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 18); ctx.fill(); ctx.stroke();
  txt(ctx, s.result.win ? '☀ THE HILL HOLDS' : '🌊 THE TIDE TAKES IT', L.W / 2, y + 62, 40, INK, 'center', 900);
  txt(ctx, s.result.reason, L.W / 2, y + 108, 19, TEAL, 'center', 700);
  txt(ctx, `${s.map.name} · ${s.round} rounds · tide peaked at ${s.tide} · ${s.kills} defeated · score ${s.score}`,
    L.W / 2, y + 146, 16, INK, 'center', 700);
  const survivors = alive(s).filter(u => u.side === 'player');
  txt(ctx, survivors.length ? 'Survivors: ' + survivors.map(u => `${u.name} ${u.hp}hp`).join(' · ') : 'No survivors.',
    L.W / 2, y + 180, 14, '#44605a', 'center', 600);
  if (s.result.win && app.nextMap) button(app, ctx, x + 50, y + 216, 220, 56, 'NEXT MAP →', 'next-map', null, { fill: '#ffe9b8', stroke: GOLD, size: 18 });
  button(app, ctx, x + (s.result.win && app.nextMap ? 290 : 60), y + 216, 220, 56, '↻ REPLAY', 'replay', null, { size: 18 });
  if (!(s.result.win && app.nextMap)) button(app, ctx, x + 300, y + 216, 220, 56, 'MAPS', 'maps', null, { size: 18 });
  else button(app, ctx, x + 170, y + 284, 220, 40, 'MAPS', 'maps', null, { size: 15 });
}

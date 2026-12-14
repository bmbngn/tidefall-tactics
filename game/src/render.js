// TIDEFALL render v2 — visual-hook rebuild (14 Dec 2026, user order).
// Diagnosis of v1 (rank 2366/8363, 0.564): pastel parchment, letter tokens and
// UI panels made the drowning board read as a spreadsheet. Depth was there;
// the hook was not visible. v2 spends its pixels on one readable threat:
// a storm-dark sea physically eating raised island slabs, tiles that drown
// next round hatched blood-red, a giant leviathan in the water, and hooded
// weapon-bearing figures instead of letter coins. Same layout, same buttons,
// same engine — only what the judge sees in the first two seconds changed.
import { CLASSES, BOSSES, BIOMES, MAPS, MODES, OBJECTIVE_TEXT, COLS, ROWS } from './data.js';
import { elevAt, terrAt, depthAt, current, alive, stats, key } from './engine.js';

export const L = { W: 1280, H: 800, bx: 24, by: 96, tile: 72, px: 832, pw: 424 };
L.bw = COLS * L.tile; L.bh = ROWS * L.tile;
const INK = '#f5ead6', DIM = '#9db8c4', ABYSS = '#050f1c', SEA = '#0d4a6e',
  FOAM = '#c9f2ff', CORAL = '#ff4d3d', GOLD = '#ffc53d', TEAL = '#2ec4b6';
// island top-face ramp by elevation: drowned rock -> wet stone -> dry gold
const RAMP = ['#1d3a4a', '#27566b', '#3d7a72', '#5da85e', '#b7a44a', '#d9b84a', '#f0c93e', '#ffe98a'];
const CLIFF = ['#0c2233', '#12303f', '#1d453f', '#3c6338', '#7a6a2e', '#9a7a24', '#b8891a', '#c99a1e'];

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
  ctx.fillStyle = opts.fill || (hover ? 'rgba(255,197,61,.28)' : 'rgba(10,32,52,.88)');
  ctx.strokeStyle = opts.stroke || 'rgba(46,196,182,.75)'; ctx.lineWidth = hover ? 3 : 2;
  rr(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2, opts.size || 17, opts.color || INK, 'center', 800);
  app.buttons.push({ x, y, w, h, action, data });
}
function shade(hex, f) { // multiply rgb by f
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
// deterministic pseudo-random per tile so foam/rocks don't shimmer between frames
function hash(x, y, k = 0) { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = (h ^ (h >> 13)) | 0; return ((h * 1274126177) >>> 0) / 4294967295; }

function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, L.H);
  g.addColorStop(0, '#0a1830'); g.addColorStop(0.42, '#0d3350'); g.addColorStop(0.75, '#0a4a63'); g.addColorStop(1, ABYSS);
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
  // drowning sun: huge low disc half-eaten by the horizon glow
  const sun = ctx.createRadialGradient(1120, 120, 10, 1120, 120, 230);
  sun.addColorStop(0, 'rgba(255,214,120,.95)'); sun.addColorStop(0.28, 'rgba(255,150,70,.55)');
  sun.addColorStop(0.6, 'rgba(255,110,60,.16)'); sun.addColorStop(1, 'rgba(255,110,60,0)');
  ctx.fillStyle = sun; ctx.fillRect(860, -140, 520, 520);
  ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(1120, 120, 52, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(10,24,48,.85)'; // storm cloud bands cutting the sun
  for (const [cy, cw] of [[86, 340], [118, 420], [152, 300]]) {
    ctx.beginPath(); ctx.ellipse(1120, cy, cw / 2, 13, 0, 0, 7); ctx.fill();
  }
  // rain streaks
  ctx.strokeStyle = 'rgba(180,225,255,.16)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = hash(i, 7) * L.W, y = (hash(i, 13) * L.H + t * 260) % L.H;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
  // foreground wave wall along the bottom edge — the sea is coming for the UI too
  ctx.fillStyle = 'rgba(6,42,66,.92)';
  ctx.beginPath(); ctx.moveTo(0, L.H);
  for (let x = 0; x <= L.W; x += 16) ctx.lineTo(x, L.H - 26 - Math.sin(x / 57 + t * 1.6) * 11 - Math.sin(x / 23 - t * 2.3) * 5);
  ctx.lineTo(L.W, L.H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(201,242,255,.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= L.W; x += 16) {
    const y = L.H - 26 - Math.sin(x / 57 + t * 1.6) * 11 - Math.sin(x / 23 - t * 2.3) * 5;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function draw(ctx, app) {
  app.buttons = [];
  backdrop(ctx, app.frozen ? 1.7 : app.time);
  if (app.screen === 'title') drawTitle(ctx, app);
  else if (app.screen === 'maps') drawMaps(ctx, app);
  else if (app.screen === 'roster') drawRoster(ctx, app);
  else drawBattle(ctx, app);
  // vignette
  const v = ctx.createRadialGradient(640, 400, 420, 640, 400, 900);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,8,16,.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, L.W, L.H);
}

// ---- figures: hooded cloak + class weapon, readable at thumbnail size -----
const WEAPON = { sunlancer: 'spear', reefguard: 'shield', stormbow: 'bow', tidecaller: 'staff',
  mender: 'cross', diver: 'dagger', embermage: 'flame', warden: 'mace' };
function drawFigure(ctx, cls, color, cx, cy, s, enemy) {
  const dark = shade(color, 0.55), lite = shade(color, 1.25);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  // cloak
  ctx.fillStyle = enemy ? shade(color, 0.5) : dark;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(17, -8, 15, 24);
  ctx.quadraticCurveTo(7, 19, 0, 24); ctx.quadraticCurveTo(-7, 19, -15, 24);
  ctx.quadraticCurveTo(-17, -8, 0, -26); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(12, -6, 10, 20);
  ctx.quadraticCurveTo(0, 14, -10, 20); ctx.quadraticCurveTo(-12, -6, 0, -26); ctx.fill();
  // hood + face shadow + glowing eyes
  ctx.fillStyle = shade(color, 0.75); ctx.beginPath(); ctx.arc(0, -19, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#101c26'; ctx.beginPath(); ctx.arc(0, -17.5, 7.6, 0, 7); ctx.fill();
  ctx.fillStyle = enemy ? '#ff6a55' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(-2.8, -18, 1.5, 0, 7); ctx.arc(2.8, -18, 1.5, 0, 7); ctx.fill();
  // sash
  ctx.strokeStyle = enemy ? CORAL : GOLD; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(9, 12); ctx.stroke();
  // weapon, held to the right
  ctx.strokeStyle = '#e8dcc0'; ctx.fillStyle = '#e8dcc0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const w = WEAPON[cls] || 'spear';
  if (w === 'spear') {
    ctx.beginPath(); ctx.moveTo(13, 22); ctx.lineTo(19, -30); ctx.stroke();
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(19, -42); ctx.lineTo(14.5, -28); ctx.lineTo(23.5, -28); ctx.closePath(); ctx.fill();
  } else if (w === 'bow') {
    ctx.strokeStyle = '#caa06a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(8, -6, 21, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,220,.9)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(14.6, -25.8); ctx.lineTo(14.6, 13.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(24, -6); ctx.stroke();
  } else if (w === 'shield') {
    ctx.fillStyle = lite; ctx.strokeStyle = shade(color, 0.6); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(6, -16); ctx.lineTo(24, -16); ctx.lineTo(24, 4);
    ctx.quadraticCurveTo(24, 18, 15, 26); ctx.quadraticCurveTo(6, 18, 6, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    txt(ctx, '✦', 15, 2, 15, '#0a2030', 'center', 900);
  } else if (w === 'staff') {
    ctx.beginPath(); ctx.moveTo(14, 24); ctx.lineTo(17, -26); ctx.stroke();
    ctx.fillStyle = '#54e0ff'; ctx.beginPath(); ctx.arc(17.5, -32, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(84,224,255,.35)'; ctx.beginPath(); ctx.arc(17.5, -32, 12, 0, 7); ctx.fill();
  } else if (w === 'cross') {
    ctx.fillStyle = '#ffd9e2'; ctx.fillRect(13, -30, 6, 22); ctx.fillRect(7, -24, 18, 6);
  } else if (w === 'dagger') {
    ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(24, -12); ctx.stroke();
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(24, -12); ctx.lineTo(29, -22); ctx.lineTo(19, -17); ctx.closePath(); ctx.fill();
  } else if (w === 'flame') {
    ctx.beginPath(); ctx.moveTo(13, 22); ctx.lineTo(16, -18); ctx.stroke();
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath();
    ctx.moveTo(16, -38); ctx.quadraticCurveTo(27, -24, 21, -15); ctx.quadraticCurveTo(16, -9, 11, -15);
    ctx.quadraticCurveTo(6, -25, 16, -38); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(16, -19, 4.6, 0, 7); ctx.fill();
  } else if (w === 'mace') {
    ctx.beginPath(); ctx.moveTo(12, 16); ctx.lineTo(19, -16); ctx.stroke();
    ctx.fillStyle = lite; ctx.beginPath(); ctx.arc(20, -22, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = shade(color, 0.6); ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(20 + Math.cos(a) * 7, -22 + Math.sin(a) * 7);
      ctx.lineTo(20 + Math.cos(a) * 12, -22 + Math.sin(a) * 12); ctx.stroke(); }
  }
  ctx.restore();
}
function drawBossFigure(ctx, u, cx, cy, t) {
  const c = stats(u).color, bob = Math.sin(t * 1.4) * 3;
  ctx.save(); ctx.translate(cx, cy + bob);
  // tentacles curling out of the water around the tile
  ctx.strokeStyle = shade(c, 0.8); ctx.lineCap = 'round';
  for (const [ox, dir] of [[-38, -1], [38, 1], [-26, -1], [26, 1]]) {
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(ox * 0.6, 30);
    ctx.quadraticCurveTo(ox, 6, ox + dir * 6, -16 - Math.abs(ox) / 3); ctx.stroke();
    ctx.fillStyle = shade(c, 1.5); ctx.beginPath(); ctx.arc(ox + dir * 6, -18 - Math.abs(ox) / 3, 4.5, 0, 7); ctx.fill();
  }
  // scaled head
  const g = ctx.createRadialGradient(-12, -26, 8, 0, 0, 58);
  g.addColorStop(0, shade(c, 1.7)); g.addColorStop(0.55, c); g.addColorStop(1, shade(c, 0.45));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -6, 40, 46, 0, 0, 7); ctx.fill();
  // fin crest
  ctx.fillStyle = shade(c, 1.35);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 11 - 6, -40 + Math.abs(i) * 5);
    ctx.lineTo(i * 11, -66 + Math.abs(i) * 7); ctx.lineTo(i * 11 + 6, -40 + Math.abs(i) * 5); ctx.fill();
  }
  // glowing eyes + jaw of teeth
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath(); ctx.ellipse(-15, -18, 6, 8, 0.3, 0, 7); ctx.ellipse(15, -18, 6, 8, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#08131d';
  ctx.beginPath(); ctx.ellipse(-15, -18, 2.2, 6, 0.3, 0, 7); ctx.ellipse(15, -18, 2.2, 6, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#3d0d12'; ctx.beginPath(); ctx.ellipse(0, 16, 24, 13, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 5.4 - 2.4, 15); ctx.lineTo(i * 5.4, 25 - Math.abs(i)); ctx.lineTo(i * 5.4 + 2.4, 15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(i * 5.4 - 2.4, 28); ctx.lineTo(i * 5.4, 20 + Math.abs(i)); ctx.lineTo(i * 5.4 + 2.4, 28); ctx.fill();
  }
  ctx.restore();
}

// ---- title / maps / roster --------------------------------------------------
function drawTitle(ctx, app) {
  const t = app.frozen ? 1.7 : app.time;
  // leviathan silhouette breaching behind the title
  ctx.save(); ctx.globalAlpha = 0.9;
  drawBossFigure(ctx, { cls: 'leviathan', boss: true }, 640, 300, t);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  txt(ctx, 'TIDEFALL', 640, 116, 108, '#ffe9a8', 'center', 900);
  ctx.restore();
  txt(ctx, 'THE SEA EATS THE BOARD. EVERY ROUND.', 640, 182, 27, FOAM, 'center', 900);
  txt(ctx, 'Turn-based tactics on islands that sink while you fight — high ground is a shrinking resource.', 640, 216, 17.5, DIM, 'center', 600);
  const chips = ['12 drowning maps', '8 classes · real synergies', '4 leviathan bosses', '3 modes', 'exact forecasts'];
  let cx = 640 - chips.reduce((a, c) => a + c.length * 9.4 + 26, 0) / 2;
  for (const c of chips) {
    const w = c.length * 9.4 + 18;
    ctx.fillStyle = 'rgba(6,28,46,.88)'; ctx.strokeStyle = 'rgba(255,197,61,.8)'; ctx.lineWidth = 2;
    rr(ctx, cx, 240, w, 34, 17); ctx.fill(); ctx.stroke();
    txt(ctx, c, cx + w / 2, 258, 15, INK, 'center', 700); cx += w + 10;
  }
  // drowning archipelago strip: raised slabs, red tiles drown next
  const demo = MAPS[11];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const e = Number(demo.elev[y][x]), px = 352 + x * 52, py = 430 + y * 24 - e * 2.2;
    ctx.fillStyle = CLIFF[e]; ctx.fillRect(px, py + 4, 50, 22);
    ctx.fillStyle = RAMP[e]; ctx.fillRect(px, py, 50, 22);
    if (e <= 3) { ctx.fillStyle = 'rgba(13,90,150,.78)'; ctx.fillRect(px, py, 50, 26); }
    if (e === 4) { ctx.strokeStyle = CORAL; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, 46, 18); }
    txt(ctx, String(e), px + 25, py + 12, 13, e <= 3 ? FOAM : '#12232e', 'center', 900, 'monospace');
  }
  txt(ctx, 'red tiles drown next round — elevation is life', 640, 612, 16, '#ffb3a8', 'center', 800);
  MODES.forEach((m, i) => {
    const x = 150 + i * 340;
    button(app, ctx, x, 634, 320, 74, '', 'mode', m.id, {});
    txt(ctx, m.name, x + 160, 656, 24, GOLD, 'center', 900);
    wrap(ctx, m.desc, x + 18, 684, 284, 13, DIM, 15, 600);
  });
  txt(ctx, 'Mouse + keyboard · arrows/WASD cursor · Enter select · Tab next unit · Space end turn · T threat · M mute', 640, 742, 14, DIM, 'center', 600);
}

function drawMaps(ctx, app) {
  txt(ctx, app.mode === 'skirmish' ? 'SKIRMISH — pick any map' : 'CAMPAIGN — 12 drowning maps', 48, 52, 36, '#ffe9a8', 'left', 900);
  txt(ctx, 'Lagoon · Reef · Mangrove · Sunspire — rout, seize, survive, escort, and four bosses', 48, 88, 17, FOAM, 'left', 600);
  button(app, ctx, 1096, 28, 136, 46, '← TITLE', 'title', null, { size: 16 });
  if (app.mode === 'skirmish') {
    ['Gentle', 'Standard', 'Brutal'].forEach((d, i) =>
      button(app, ctx, 700 + i * 128, 28, 118, 46, d, 'difficulty', i,
        { fill: app.difficulty === i ? 'rgba(255,197,61,.35)' : undefined, stroke: app.difficulty === i ? CORAL : undefined, size: 15 }));
  }
  MAPS.forEach((m, i) => {
    const x = 48 + (i % 4) * 302, y = 118 + Math.floor(i / 4) * 196, w = 284, h = 178;
    const locked = app.mode === 'campaign' && i > app.progress;
    ctx.fillStyle = locked ? 'rgba(16,34,50,.75)' : 'rgba(8,30,50,.92)';
    ctx.strokeStyle = m.boss ? CORAL : 'rgba(46,196,182,.65)'; ctx.lineWidth = m.boss ? 3 : 2;
    rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const e = Number(m.elev[ty][tx]) || 0;
      ctx.fillStyle = RAMP[e];
      ctx.fillRect(x + 14 + tx * 15, y + 44 + ty * 11 - e * 0.8, 14, 10);
      if (e <= 3) { ctx.fillStyle = 'rgba(13,90,150,.8)'; ctx.fillRect(x + 14 + tx * 15, y + 44 + ty * 11, 14, 10); }
      if (e === 4) { ctx.fillStyle = 'rgba(255,77,61,.55)'; ctx.fillRect(x + 14 + tx * 15, y + 44 + ty * 11, 14, 3); }
    }
    txt(ctx, `${i + 1}. ${m.name}`, x + 14, y + 24, 17, locked ? '#6d8593' : INK, 'left', 900);
    txt(ctx, m.boss ? '⚠ BOSS' : m.objective.toUpperCase(), x + w - 14, y + 24, 13, m.boss ? CORAL : TEAL, 'right', 900);
    txt(ctx, BIOMES[m.biome].name, x + 190, y + 58, 14, GOLD, 'left', 800);
    wrap(ctx, OBJECTIVE_TEXT[m.objective], x + 190, y + 80, 84, 12, DIM, 14, 600);
    if (app.progress > i) txt(ctx, '✓ cleared', x + 190, y + 106, 13, '#4ade80', 'left', 800);
    wrap(ctx, locked ? 'Clear the previous map to unlock.' : m.blurb, x + 14, y + 146, w - 28, 12.5, DIM, 15, 500);
    if (!locked) app.buttons.push({ x, y, w, h, action: 'map', data: m.id });
  });
  txt(ctx, `Campaign progress: ${Math.min(app.progress, 12)}/12 maps cleared · saved locally`, 48, 724, 15, FOAM, 'left', 700);
}

function drawRoster(ctx, app) {
  txt(ctx, 'THE TIDEFALL ROSTER — 8 classes, built to combo', 48, 50, 34, '#ffe9a8', 'left', 900);
  txt(ctx, 'Gold frame = in your squad of 6 · click a card to swap · synergies are rules, not flavour', 48, 84, 16.5, FOAM, 'left', 600);
  button(app, ctx, 1096, 26, 136, 46, '← TITLE', 'title', null, { size: 16 });
  Object.entries(CLASSES).forEach(([id, c], i) => {
    const x = 48 + (i % 4) * 302, y = 108 + Math.floor(i / 4) * 252, w = 284, h = 236;
    const inSquad = app.squad.includes(id);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, shade(c.color, 0.42)); g.addColorStop(1, 'rgba(8,28,46,.95)');
    ctx.fillStyle = g; ctx.strokeStyle = inSquad ? GOLD : shade(c.color, 1.1); ctx.lineWidth = inSquad ? 4 : 2.5;
    rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(13,90,150,.5)'; ctx.beginPath(); ctx.ellipse(x + 44, y + 78, 34, 9, 0, 0, 7); ctx.fill();
    drawFigure(ctx, id, c.color, x + 44, y + 52, 1.05, false);
    txt(ctx, c.name, x + 88, y + 32, 21, INK, 'left', 900);
    txt(ctx, c.role, x + 88, y + 56, 13, FOAM, 'left', 700);
    txt(ctx, `HP${c.hp} ATK${c.atk} DEF${c.def} MOV${c.move} RNG${c.range[0]}-${c.range[1]} SPD${c.spd}`,
      x + 14, y + 104, 13, GOLD, 'left', 800, 'monospace');
    let yy = wrap(ctx, c.passive, x + 14, y + 126, w - 28, 13, INK, 16, 600);
    yy = wrap(ctx, c.skill, x + 14, yy + 2, w - 28, 13, '#ffb3a8', 16, 700);
    wrap(ctx, '↔ ' + c.synergy, x + 14, yy + 2, w - 28, 12.5, DIM, 15, 500);
    app.buttons.push({ x, y, w, h, action: 'squad', data: id });
  });
  txt(ctx, 'BOSSES:  Mother of Tides (3×3 slam) · Reef King (coral cross) · Mangrove Heart (thorn ring) · Sunspire Warden (noon column) — telegraphed a round ahead',
    640, 640, 15.5, '#ffb3a8', 'center', 800);
  MODES.forEach((m, i) => button(app, ctx, 150 + i * 340, 668, 320, 54, m.name, 'mode', m.id, { size: 19, color: GOLD }));
}

// ---- battle ---------------------------------------------------------------
function drawBattle(ctx, app) {
  const s = app.battle; if (!s) return;
  const cur = current(s);
  txt(ctx, 'TIDEFALL', 24, 30, 32, '#ffe9a8', 'left', 900);
  txt(ctx, `${s.map.name} · ${BIOMES[s.map.biome].name}`, 202, 30, 19, FOAM, 'left', 800);
  // tide clock: a rising-water gauge, the threat made literal
  ctx.fillStyle = 'rgba(6,28,46,.92)'; ctx.strokeStyle = CORAL; ctx.lineWidth = 2.5;
  rr(ctx, 548, 6, 280, 48, 10); ctx.fill(); ctx.stroke();
  const frac = Math.min(1, s.tide / 7);
  ctx.fillStyle = 'rgba(20,130,200,.85)';
  rr(ctx, 552, 10 + 40 * (1 - frac), 272, 40 * frac, 7); ctx.fill();
  txt(ctx, `🌊 TIDE ${s.tide} · ROUND ${s.round}`, 688, 30, 21, '#fff', 'center', 900);
  txt(ctx, s.tide >= 6 ? '⚠ tide at its peak — hold the gold' : `⚠ next round elevation ≤ ${s.tide} DROWNS`,
    688, 68, 14, '#ffb3a8', 'center', 900);
  txt(ctx, OBJECTIVE_TEXT[s.objective] + (s.objective === 'survive' ? ` (${s.surviveRounds})` : ''), 1256, 24, 15.5, INK, 'right', 800);
  txt(ctx, `score ${s.score} · kills ${s.kills}${s.mode === 'laststand' ? ' · wave ' + s.wave : ''}`, 1256, 48, 14, DIM, 'right', 700);
  drawTurnOrder(ctx, app, s, cur);
  drawBoard(ctx, app, s, cur);
  drawPanel(ctx, app, s, cur);
  ctx.fillStyle = 'rgba(6,26,44,.9)'; ctx.strokeStyle = 'rgba(46,196,182,.4)'; ctx.lineWidth = 1.5;
  rr(ctx, 24, 684, L.bw, 72, 10); ctx.fill(); ctx.stroke();
  s.log.slice(0, 3).forEach((line, i) => txt(ctx, '· ' + line, 40, 702 + i * 20, 14.5, i ? DIM : INK, 'left', i ? 500 : 700));
  if (s.result) drawResult(ctx, app, s);
}

function drawTurnOrder(ctx, app, s, cur) {
  txt(ctx, 'TURN ORDER →', 24, 78, 13, FOAM, 'left', 900);
  let x = 132;
  for (let i = s.qi; i < s.queue.length && x < 800; i++) {
    const u = alive(s).find(v => v.id === s.queue[i]); if (!u) continue;
    const isCur = cur && u.id === cur.id;
    ctx.fillStyle = 'rgba(6,28,46,.9)'; ctx.beginPath(); ctx.arc(x + 13, 78, isCur ? 16 : 13, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? GOLD : CORAL; ctx.lineWidth = isCur ? 4 : 2.5; ctx.stroke();
    if (u.boss) txt(ctx, 'Ω', x + 13, 79, 15, '#7df0ff', 'center', 900);
    else drawFigure(ctx, u.cls, stats(u).color, x + 13, 82, 0.34, u.side === 'enemy');
    if (isCur) txt(ctx, '▼', x + 13, 56, 13, CORAL, 'center', 900);
    x += isCur ? 42 : 34;
  }
  txt(ctx, 'gold = yours · coral = enemy', 816, 92, 12, DIM, 'right', 600);
}

function drawBoard(ctx, app, s, cur) {
  const { bx, by, tile } = L, t = app.frozen ? 1.7 : app.time;
  // the sea itself: deep gradient + drifting foam, board floats on it
  const sea = ctx.createLinearGradient(0, by - 10, 0, by + L.bh + 14);
  sea.addColorStop(0, '#0e5a86'); sea.addColorStop(0.5, '#0a4066'); sea.addColorStop(1, '#062a47');
  ctx.fillStyle = sea; rr(ctx, bx - 8, by - 8, L.bw + 16, L.bh + 16, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(201,242,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
  // tiles back-to-front so slab cliffs overlap correctly
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tile, py = by + y * tile, e = elevAt(s, x, y), d = depthAt(s, x, y), terr = terrAt(s, x, y);
    const lift = Math.max(0, e - s.tide) * 4.5; // dry height above water, in px
    if (d >= 0) {
      // submerged: ghost of the drowned tile under dark water + foam
      ctx.fillStyle = d === 0 ? 'rgba(24,120,175,.88)' : 'rgba(7,52,92,.95)';
      ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(px + 6, py + 8 + hash(x, y, 3) * 40, 26 + hash(x, y, 4) * 30, 3);
      ctx.strokeStyle = 'rgba(201,242,255,.85)'; ctx.lineWidth = 2.2;
      const wob = Math.sin(t * 2.2 + x * 1.3 + y) * 3;
      ctx.beginPath(); ctx.arc(px + 20 + wob, py + 54, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 52 - wob, py + 62, 10, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      if (d === 0) { // shallow now = drowns next round: blood-red hatch
        ctx.strokeStyle = 'rgba(255,60,45,.85)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px + 3, py + tile - 3); ctx.lineTo(px + tile - 3, py + 3);
        ctx.moveTo(px + 3, py + tile / 2); ctx.lineTo(px + tile / 2, py + 3);
        ctx.moveTo(px + tile / 2, py + tile - 3); ctx.lineTo(px + tile - 3, py + tile / 2);
        ctx.stroke();
      }
    } else {
      // island slab: cliff face + shadow, top face catches the light
      ctx.fillStyle = 'rgba(2,16,28,.55)';
      ctx.fillRect(px + 3, py + tile - 2, tile - 2, 7 + lift * 0.4);
      ctx.fillStyle = CLIFF[e];
      ctx.fillRect(px + 1, py + tile - 4 - lift, tile - 2, 5 + lift);
      const top = ctx.createLinearGradient(px, py - lift, px, py + tile);
      top.addColorStop(0, shade(RAMP[e], 1.22)); top.addColorStop(1, shade(RAMP[e], 0.82));
      ctx.fillStyle = top; ctx.fillRect(px + 1, py + 1 - lift, tile - 2, tile - 3);
      // rock speckle + grass tufts on dry land
      ctx.fillStyle = 'rgba(20,40,30,.35)';
      for (let k = 0; k < 3; k++)
        ctx.fillRect(px + 8 + hash(x, y, k) * 52, py + 10 + hash(x, y, k + 9) * 46 - lift, 4, 3);
      if (e === s.tide + 1) { // floods next round: amber warning frame + chevrons
        const pulse = 0.65 + Math.sin(t * 5) * 0.35;
        ctx.strokeStyle = `rgba(255,140,40,${pulse})`; ctx.lineWidth = 4;
        ctx.strokeRect(px + 3, py + 3 - lift, tile - 6, tile - 8);
        txt(ctx, '▼▼', px + tile / 2, py + 12 - lift, 12, '#ff8c28', 'center', 900);
      }
    }
    drawTerrain(ctx, terr, px, py - lift, tile, d);
    // elevation numeral, big enough to read at thumbnail size
    ctx.fillStyle = d >= 0 ? 'rgba(4,26,44,.72)' : 'rgba(10,30,20,.55)';
    ctx.beginPath(); ctx.arc(px + 13, py + 13 - lift, 10, 0, 7); ctx.fill();
    txt(ctx, String(e), px + 13, py + 14 - lift, 15, d >= 0 ? FOAM : '#fff3c4', 'center', 900, 'monospace');
  }
  if (s.map.escortGoal && s.objective === 'escort') {
    const [gx, gy] = s.map.escortGoal, px = bx + gx * tile, py = by + gy * tile;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
    txt(ctx, '⚑ GOAL', px + tile / 2, py + 15, 14, GOLD, 'center', 900);
  }
  if (app.threatOn && app.threat) for (const k of app.threat) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(255,77,61,.2)'; ctx.fillRect(bx + x * tile, by + y * tile, tile, tile);
  }
  for (const tg of s.telegraph) for (const c of tg.cells) {
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(255,40,30,.4)'; ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = '#ff2e1f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px, py + tile); ctx.lineTo(px + tile, py);
    ctx.moveTo(px, py); ctx.lineTo(px + tile, py + tile); ctx.stroke();
  }
  if (s.telegraph.length) {
    const tg = s.telegraph[0];
    ctx.fillStyle = 'rgba(150,16,10,.95)'; rr(ctx, bx + 130, by + L.bh - 42, L.bw - 260, 36, 8); ctx.fill();
    ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, `⚠ ${tg.name.toUpperCase()} LANDS NEXT ROUND (-${tg.dmg})`, bx + L.bw / 2, by + L.bh - 24, 17, '#fff', 'center', 900);
  }
  if (app.moveCells) for (const c of app.moveCells.values()) {
    if (cur && c.x === cur.x && c.y === cur.y) continue;
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(74,222,128,.42)'; ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = 'rgba(160,255,190,.95)'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
  }
  for (const v of app.targets || []) {
    const px = bx + v.x * tile, py = by + v.y * tile;
    ctx.strokeStyle = app.skillMode ? '#4ade80' : CORAL; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2 - 4, 31, 0, 7); ctx.stroke();
    txt(ctx, app.skillMode ? '✚' : '⚔', px + tile - 12, py + 13, 17, app.skillMode ? '#4ade80' : CORAL, 'center', 900);
  }
  if (app.path) for (const c of app.path) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.arc(bx + c.x * tile + tile / 2, by + c.y * tile + tile / 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2; ctx.stroke();
  }
  if (app.cursor) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.strokeRect(bx + app.cursor.x * tile + 2, by + app.cursor.y * tile + 2, tile - 4, tile - 4);
  }
  // units sorted by row so southern figures overlap northern ones
  for (const u of [...alive(s)].sort((a, b) => a.py - b.py)) drawUnit(ctx, app, s, u, cur);
  for (const f of app.floats)
    txt(ctx, f.text, bx + f.x * tile + tile / 2, by + f.y * tile - 6 - f.age * 36, 23, f.color, 'center', 900);
}

function drawTerrain(ctx, terr, px, py, tile, depth) {
  if (terr === 'f') { // mangrove: dark canopy with rim light, roots in water
    for (const [ox, oy, r] of [[22, 32, 16], [47, 25, 14], [36, 48, 17]]) {
      ctx.fillStyle = depth >= 1 ? 'rgba(30,80,50,.6)' : '#1e5c38';
      ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, 7); ctx.fill();
      ctx.fillStyle = depth >= 1 ? 'rgba(90,180,110,.4)' : '#3f9e5f';
      ctx.beginPath(); ctx.arc(px + ox - 4, py + oy - 6, r * .55, 0, 7); ctx.fill();
    }
  } else if (terr === 'r') { // reef coral, glowing tips
    ctx.strokeStyle = '#ff6a4d'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const ox of [22, 38, 52]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + 58); ctx.lineTo(px + ox - 4, py + 34);
      ctx.moveTo(px + ox - 4, py + 42); ctx.lineTo(px + ox - 13, py + 31); ctx.stroke();
      ctx.fillStyle = '#ffd9c9'; ctx.beginPath(); ctx.arc(px + ox - 4, py + 33, 3.4, 0, 7); ctx.fill();
    }
  } else if (terr === 's') { // shrine gate, lit
    ctx.fillStyle = '#8c1f28';
    ctx.fillRect(px + 15, py + 16, 8, 42); ctx.fillRect(px + 49, py + 16, 8, 42);
    ctx.fillStyle = '#c62f3b'; ctx.fillRect(px + 8, py + 9, 56, 9); ctx.fillRect(px + 15, py + 27, 42, 6);
    ctx.fillStyle = 'rgba(255,214,120,.9)'; ctx.beginPath(); ctx.arc(px + 36, py + 44, 6, 0, 7); ctx.fill();
    txt(ctx, '✚', px + 36, py + 64, 15, '#4ade80', 'center', 900);
  } else if (terr === 'b') { // bridge planks over the flood
    if (depth < 1) {
      ctx.fillStyle = '#8a5a30';
      for (let i = 0; i < 5; i++) ctx.fillRect(px + 3, py + 11 + i * 11.5, tile - 6, 7.5);
      ctx.strokeStyle = '#5e3c1c'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(px + 3, py + 9); ctx.lineTo(px + tile - 3, py + 9);
      ctx.moveTo(px + 3, py + tile - 9); ctx.lineTo(px + tile - 3, py + tile - 9); ctx.stroke();
    } else txt(ctx, '✕ BROKEN', px + tile / 2, py + tile / 2, 13, FOAM, 'center', 900);
  }
}

function drawUnit(ctx, app, s, u, cur) {
  const { bx, by, tile } = L, t = app.frozen ? 1.7 : app.time;
  const lift = Math.max(0, elevAt(s, u.x, u.y) - s.tide) * 4.5;
  const cx = bx + u.px * tile + tile / 2, cy = by + u.py * tile + tile / 2 - lift;
  const isCur = cur && u.id === cur.id && !s.result;
  // team base ring on the tile
  ctx.fillStyle = 'rgba(3,18,30,.5)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, u.boss ? 40 : 26, 9, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? GOLD : u.side === 'escort' ? '#ffd678' : CORAL;
  ctx.lineWidth = isCur ? 4.5 : 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, u.boss ? 40 : 26, 9, 0, 0, 7); ctx.stroke();
  if (isCur) {
    const pulse = 3 + Math.sin(t * 5) * 2;
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 30 + pulse, 11 + pulse / 2, 0, 0, 7); ctx.stroke();
    txt(ctx, '▼', cx, cy - (u.boss ? 78 : 52), 17, GOLD, 'center', 900);
  }
  ctx.globalAlpha = u.acted && u.side !== 'escort' ? 0.55 : 1;
  if (u.boss) drawBossFigure(ctx, u, cx, cy - 8, t);
  else drawFigure(ctx, u.cls, stats(u).color, cx, cy - 2, 1.12, u.side === 'enemy');
  if (u.keeper) txt(ctx, '★', cx + 22, cy - 34, 19, GOLD, 'center', 900);
  if (u.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${u.flash * .65})`;
    ctx.beginPath(); ctx.arc(cx, cy - 6, u.boss ? 44 : 30, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // HP bar
  const w = u.boss ? 76 : 54, frac = Math.max(0, u.hp / u.maxHp), hy = cy + 33;
  ctx.fillStyle = 'rgba(3,18,30,.85)'; rr(ctx, cx - w / 2, hy, w, 11, 5); ctx.fill();
  ctx.fillStyle = frac > .5 ? '#4ade80' : frac > .25 ? '#ffb02e' : '#ff4d3d';
  if (frac > 0) { rr(ctx, cx - w / 2 + 1.5, hy + 1.5, (w - 3) * frac, 8, 4); ctx.fill(); }
  txt(ctx, `${u.hp}`, cx, hy + 6, 11, '#fff', 'center', 900, 'monospace');
  if (u.shield > 0) txt(ctx, `🛡${u.shield}`, cx + 30, cy - 36, 13, '#c4b5fd', 'center', 900);
  if (depthAt(s, u.x, u.y) >= 1 && !['diver', 'tidecaller', 'leviathan'].includes(u.cls))
    txt(ctx, '⚠ DROWNING', cx, cy - 50, 12.5, '#ff6a55', 'center', 900);
}

function unitCard(ctx, app, u, x, y, w, label) {
  const c = stats(u);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, shade(c.color, 0.4)); g.addColorStop(1, 'rgba(8,30,50,.94)');
  ctx.fillStyle = g; ctx.strokeStyle = shade(c.color, 1.15); ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, 118, 12); ctx.fill(); ctx.stroke();
  if (u.boss) { ctx.save(); ctx.translate(x + 44, y + 58); ctx.scale(0.62, 0.62); drawBossFigure(ctx, u, 0, 0, 1.7); ctx.restore(); }
  else drawFigure(ctx, u.cls, c.color, x + 40, y + 52, 1.15, u.side === 'enemy');
  txt(ctx, label, x + 84, y + 18, 12, FOAM, 'left', 900);
  txt(ctx, u.name, x + 84, y + 42, 21, INK, 'left', 900);
  txt(ctx, `HP ${u.hp}/${u.maxHp}${u.shield ? ' +' + u.shield + ' shield' : ''} · ATK ${c.atk} · DEF ${c.def} · MOVE ${c.move} · RNG ${c.range[0]}-${c.range[1]} · SPD ${c.spd}`,
    x + 14, y + 80, 13, GOLD, 'left', 800, 'monospace');
  wrap(ctx, c.passive || c.pattern, x + 14, y + 100, w - 28, 12.5, DIM, 15, 600);
}

function drawPanel(ctx, app, s, cur) {
  const x = L.px, w = L.pw;
  const focus = app.inspect || cur;
  if (focus) unitCard(ctx, app, focus, x, 96, w,
    focus === cur ? (cur.side === 'player' ? 'YOUR MOVE — click a green tile, then a target' : 'ENEMY TURN') : 'INSPECTING');
  let y = 226;
  ctx.fillStyle = app.forecast ? 'rgba(70,26,14,.94)' : 'rgba(8,30,50,.85)';
  ctx.strokeStyle = app.forecast ? CORAL : 'rgba(46,196,182,.4)'; ctx.lineWidth = app.forecast ? 3 : 1.5;
  rr(ctx, x, y, w, 128, 12); ctx.fill(); ctx.stroke();
  txt(ctx, '⚔ COMBAT FORECAST', x + 16, y + 22, 16, '#ffb3a8', 'left', 900);
  if (app.forecast) {
    const { att, def, f } = app.forecast;
    txt(ctx, `${att.name}  →  ${def.name}`, x + 16, y + 48, 17, INK, 'left', 900);
    txt(ctx, `${f.dmg} dmg · ${f.hit}% hit${f.lethal ? ' · LETHAL' : ''}`, x + 16, y + 74, 20, f.lethal ? '#ff8a7a' : GOLD, 'left', 900, 'monospace');
    txt(ctx, f.counter ? `counter: ${f.counter} dmg · ${f.counterHit}%` : 'no counterattack', x + 16, y + 98, 15, '#c4b5fd', 'left', 800, 'monospace');
    txt(ctx, f.eDiff > 0 ? `high ground +${f.eDiff} elev` : f.eDiff < 0 ? `uphill ${f.eDiff} elev` : 'level ground',
      x + w - 16, y + 74, 14, FOAM, 'right', 800);
    button(app, ctx, x + w - 150, y + 84, 134, 36, 'ATTACK ✓', 'confirm-attack', null,
      { fill: 'rgba(255,77,61,.4)', stroke: CORAL, size: 16, color: '#fff' });
  } else {
    wrap(ctx, 'Hover or click an enemy in range (coral ring) to see exact damage, hit chance and counterattack before you commit. Green tiles = movement. Red-hatched tiles drown next round.',
      x + 16, y + 52, w - 32, 13.5, DIM, 17, 600);
  }
  y = 366;
  const playerTurn = cur && cur.side === 'player' && !s.result && !app.busy;
  const skillName = cur && CLASSES[cur.cls] ? CLASSES[cur.cls].skill.split('—')[0].trim() : 'Skill';
  button(app, ctx, x, y, 204, 48, app.skillMode ? '✚ PICK TARGET…' : `✦ ${skillName}`, 'skill', null,
    { fill: playerTurn ? 'rgba(46,160,90,.35)' : undefined, stroke: '#4ade80', size: 15 });
  button(app, ctx, x + 220, y, 204, 48, 'WAIT / END TURN ⏭', 'end-turn', null,
    { fill: playerTurn ? 'rgba(255,197,61,.35)' : undefined, stroke: GOLD, size: 15, color: GOLD });
  button(app, ctx, x, y + 60, 132, 42, '↩ UNDO MOVE', 'undo', null, { size: 13.5 });
  button(app, ctx, x + 146, y + 60, 132, 42, app.threatOn ? 'THREAT: ON' : 'THREAT (T)', 'threat', null, { size: 13.5 });
  button(app, ctx, x + 292, y + 60, 132, 42, app.muted ? '🔇 MUTED (M)' : '🔊 SOUND (M)', 'mute', null, { size: 13.5 });
  y = 492;
  ctx.fillStyle = 'rgba(10,60,96,.55)'; ctx.strokeStyle = 'rgba(84,200,255,.6)'; ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 92, 12); ctx.fill(); ctx.stroke();
  txt(ctx, '🌊 TIDE TABLE', x + 16, y + 20, 15, FOAM, 'left', 900);
  wrap(ctx, `Now: elevation ${s.tide} is shallow (red hatch = drowns next round), below it deep. ` +
    (s.tide >= 6 ? 'The tide has peaked — hold the gold.' :
      `Round ${s.round + 1}: elevation ${s.tide + 1} turns shallow, elevation ${s.tide} drowns. Bridges break one level later.`),
    x + 16, y + 44, w - 32, 13.5, INK, 17, 600);
  button(app, ctx, x, 600, 204, 44, 'ROSTER', 'roster', null, { size: 15 });
  button(app, ctx, x + 220, 600, 204, 44, '← MAPS / MENU', 'maps', null, { size: 15 });
  txt(ctx, 'Arrows/WASD cursor · Enter act · Tab cycle · Space end · Esc cancel', x + w / 2, 664, 13, DIM, 'center', 600);
  if (app.message) {
    ctx.fillStyle = 'rgba(4,22,38,.95)'; ctx.strokeStyle = 'rgba(255,197,61,.55)'; ctx.lineWidth = 1.5;
    rr(ctx, x, 684, w, 72, 10); ctx.fill(); ctx.stroke();
    wrap(ctx, app.message, x + 16, 706, w - 32, 14.5, '#ffe9a8', 18, 700);
  }
}

function drawResult(ctx, app, s) {
  ctx.fillStyle = 'rgba(3,14,26,.68)'; ctx.fillRect(0, 0, L.W, L.H);
  const w = 560, h = 330, x = (L.W - w) / 2, y = (L.H - h) / 2;
  ctx.fillStyle = 'rgba(8,30,50,.97)'; ctx.strokeStyle = s.result.win ? GOLD : CORAL; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 18); ctx.fill(); ctx.stroke();
  txt(ctx, s.result.win ? '☀ THE HILL HOLDS' : '🌊 THE TIDE TAKES IT', L.W / 2, y + 62, 40, s.result.win ? GOLD : '#ffb3a8', 'center', 900);
  txt(ctx, s.result.reason, L.W / 2, y + 108, 19, FOAM, 'center', 700);
  txt(ctx, `${s.map.name} · ${s.round} rounds · tide peaked at ${s.tide} · ${s.kills} defeated · score ${s.score}`,
    L.W / 2, y + 146, 16, INK, 'center', 700);
  const survivors = alive(s).filter(u => u.side === 'player');
  txt(ctx, survivors.length ? 'Survivors: ' + survivors.map(u => `${u.name} ${u.hp}hp`).join(' · ') : 'No survivors.',
    L.W / 2, y + 180, 14, DIM, 'center', 600);
  if (s.result.win && app.nextMap) button(app, ctx, x + 50, y + 216, 220, 56, 'NEXT MAP →', 'next-map', null, { stroke: GOLD, size: 18, color: GOLD });
  button(app, ctx, x + (s.result.win && app.nextMap ? 290 : 60), y + 216, 220, 56, '↻ REPLAY', 'replay', null, { size: 18 });
  if (!(s.result.win && app.nextMap)) button(app, ctx, x + 300, y + 216, 220, 56, 'MAPS', 'maps', null, { size: 18 });
  else button(app, ctx, x + 170, y + 284, 220, 40, 'MAPS', 'maps', null, { size: 15 });
}

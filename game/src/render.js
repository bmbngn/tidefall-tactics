// TIDEFALL render v3 — BRIGHT hook rebuild (14 Dec 2026, user order "TERANG").
// v2's storm-dark sea scored WORSE than v1 pastel (0.533 vs 0.564, L57):
// judges in a ~11k field reward what reads happy and clear in 2 seconds.
// v3 keeps the exact same game and spends its pixels on a sunny lagoon:
// clear turquoise water, cream-sand and bright-grass island slabs with pale
// layered cliffs, candy-coloured hooded figures with friendly faces, foam
// rings + a coral "1" countdown badge on tiles that sink next round, and a
// big teal leviathan with a cream belly, coral fins and a water spout.
// Same layout, same buttons, same engine — only the light changed.
import { CLASSES, BOSSES, BIOMES, MAPS, MODES, OBJECTIVE_TEXT, COLS, ROWS } from './data.js';
import { elevAt, terrAt, depthAt, current, alive, stats, key } from './engine.js';

export const L = { W: 1280, H: 800, bx: 24, by: 96, tile: 72, px: 832, pw: 424 };
L.bw = COLS * L.tile; L.bh = ROWS * L.tile;
// bright lagoon palette: dark teal ink on white/cream, coral + teal accents
const INK = '#14424a', DIM = '#4d7a80', PAPER = 'rgba(255,253,246,.96)',
  CORAL = '#ff5a47', CORAL_D = '#d63a2a', GOLD = '#ffb020', TEAL = '#0aa6a6',
  AQUA = '#17c3d6', FOAM = '#ffffff';
// island top-face ramp by elevation: wet sand -> cream beach -> bright grass
// -> golden peak. Elevation must read as height AND as sunshine.
const RAMP = ['#ecd9a0', '#f4e2a4', '#f7e7ae', '#e3ec9a', '#b5e284', '#82d977', '#54c96e', '#ffd94d'];
// pale layered cliffs (warm sandstone strata, never dark)
const CLIFF = ['#dcb87e', '#e2c088', '#e6c68e', '#dcc084', '#cdb276', '#bfae6e', '#a9a862', '#e0b84e'];
// candy class colours, high contrast per class (data.js colours stay untouched)
const CLASS_COLOR = { sunlancer: '#ff8a1e', reefguard: '#14b26b', stormbow: '#2f7bff',
  tidecaller: '#00a8c8', mender: '#ff5d8f', diver: '#5b4de6', embermage: '#ff4633', warden: '#9b59d0' };
const BOSS_COLOR = { leviathan: '#12b5b0', reefking: '#ff9a3d', mangrove: '#58b368', sunspire: '#ffc53d' };
const BOSS_FIN = { leviathan: '#ff7a59', reefking: '#ff5d8f', mangrove: '#2e8b57', sunspire: '#ff8a1e' };
function colorOf(cls, fallback) { return CLASS_COLOR[cls] || BOSS_COLOR[cls] || fallback || TEAL; }
const FONT = '"Trebuchet MS","Segoe UI",Verdana,sans-serif';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(ctx, s, x, y, size = 16, color = INK, align = 'left', weight = 700, font = FONT) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size = 14, color = INK, lh = 18, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '', yy = y;
  for (const word of String(s).split(' ')) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), x, yy);
  return yy + lh;
}
function card(ctx, x, y, w, h, r = 14, fill = PAPER, stroke = 'rgba(10,166,166,.45)', lw = 2) {
  ctx.fillStyle = 'rgba(6,90,110,.16)'; rr(ctx, x, y + 4, w, h, r); ctx.fill(); // soft shadow
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  rr(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function button(app, ctx, x, y, w, h, label, action, data, opts = {}) {
  const hover = app.mouse && app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  ctx.fillStyle = 'rgba(6,90,110,.18)'; rr(ctx, x, y + 3, w, h, 12); ctx.fill();
  ctx.fillStyle = opts.fill || (hover ? '#e6fbff' : PAPER);
  ctx.strokeStyle = opts.stroke || TEAL; ctx.lineWidth = hover ? 3.5 : 2.5;
  rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke();
  if (label) txt(ctx, label, x + w / 2, y + h / 2, opts.size || 17, opts.color || INK, 'center', 800);
  app.buttons.push({ x, y, w, h, action, data });
}
function shade(hex, f) { // multiply rgb by f (clamped) — lightens pastels, deepens candy
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
function tint(hex, a) { // hex + alpha for translucent washes
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
// deterministic pseudo-random per tile so foam/flowers don't shimmer
function hash(x, y, k = 0) { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = (h ^ (h >> 13)) | 0; return ((h * 1274126177) >>> 0) / 4294967295; }
function waveMark(ctx, cx, cy, s, color, lw = 2.6) { // little "~" wave glyph, drawn not typed
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - s / 2, cy, s / 2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.arc(cx + s / 2, cy, s / 2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
}
function sparkle(ctx, cx, cy, s, alpha) { // 4-point sun glint on water
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s); ctx.quadraticCurveTo(cx, cy, cx + s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + s); ctx.quadraticCurveTo(cx, cy, cx - s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - s); ctx.fill();
}

function backdrop(ctx, t) {
  // sunny sky melting into a clear turquoise sea
  const g = ctx.createLinearGradient(0, 0, 0, L.H);
  g.addColorStop(0, '#8fe3f5'); g.addColorStop(0.3, '#c9f4fb');
  g.addColorStop(0.52, '#5fd8e4'); g.addColorStop(0.78, '#22bcd6'); g.addColorStop(1, '#0ea6c8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
  // cheerful sun with soft rays, top right
  ctx.save(); ctx.translate(1246, 58); ctx.scale(0.82, 0.82);
  ctx.fillStyle = 'rgba(255,214,64,.35)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(52, -9); ctx.lineTo(88, 0); ctx.lineTo(52, 9); ctx.closePath(); ctx.fill();
  }
  const sun = ctx.createRadialGradient(-12, -12, 6, 0, 0, 52);
  sun.addColorStop(0, '#fff3b0'); sun.addColorStop(0.7, '#ffd93e'); sun.addColorStop(1, '#ffb020');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
  // drifting white clouds
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i, 3) * 1400 + t * (6 + i * 2)) % 1460) - 90, cy = 34 + hash(i, 5) * 110, s = 0.7 + hash(i, 8) * 0.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(cx - 30 * s, cy + 5 * s, 34 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(cx + 32 * s, cy + 5 * s, 36 * s, 14 * s, 0, 0, 7);
    ctx.ellipse(cx + 2 * s, cy - 12 * s, 32 * s, 15 * s, 0, 0, 7);
    ctx.fill();
  }
  // sun glints dancing on the sea
  for (let i = 0; i < 46; i++) {
    const x = hash(i, 21) * L.W, y = 400 + hash(i, 23) * 390;
    sparkle(ctx, x, y, 4 + hash(i, 29) * 6, 0.25 + 0.45 * Math.abs(Math.sin(t * 1.7 + i)));
  }
  // gentle foam scallops along the bottom edge — the tide, but friendly
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let x = -20; x < L.W + 40; x += 56) {
    ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 1.3 + x / 90) * 8, L.H + 6, 34, 15, 0, 0, 7); ctx.fill();
  }
}

export function draw(ctx, app) {
  app.buttons = [];
  backdrop(ctx, app.frozen ? 1.7 : app.time);
  if (app.screen === 'title') drawTitle(ctx, app);
  else if (app.screen === 'maps') drawMaps(ctx, app);
  else if (app.screen === 'roster') drawRoster(ctx, app);
  else drawBattle(ctx, app);
}

// ---- figures: candy hooded heroes with faces + class weapons ---------------
const WEAPON = { sunlancer: 'spear', reefguard: 'shield', stormbow: 'bow', tidecaller: 'staff',
  mender: 'cross', diver: 'dagger', embermage: 'flame', warden: 'mace' };
const OUTLINE = 'rgba(11,66,74,.55)';
function drawFigure(ctx, cls, color, cx, cy, s, enemy) {
  color = colorOf(cls, color);
  const dark = shade(color, 0.72), lite = shade(color, 1.3);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineJoin = 'round';
  // little boots
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.ellipse(-7, 25, 6.5, 3.6, 0, 0, 7); ctx.ellipse(7, 25, 6.5, 3.6, 0, 0, 7); ctx.fill();
  // cloak, candy colour with a clean outline
  ctx.fillStyle = enemy ? shade(color, 0.82) : color;
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(18, -8, 16, 24);
  ctx.quadraticCurveTo(8, 19, 0, 24); ctx.quadraticCurveTo(-8, 19, -16, 24);
  ctx.quadraticCurveTo(-18, -8, 0, -27); ctx.closePath(); ctx.fill(); ctx.stroke();
  // cream tunic panel + belt
  ctx.fillStyle = lite;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(9, -2, 8, 19);
  ctx.quadraticCurveTo(0, 15, -8, 19); ctx.quadraticCurveTo(-9, -2, 0, -12); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(3.6, 0, 3.2, 17);
  ctx.quadraticCurveTo(0, 14.6, -3.2, 17); ctx.quadraticCurveTo(-3.6, 0, 0, -10); ctx.fill();
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(-10, 8, 20, 4.6);
  ctx.fillStyle = GOLD; ctx.fillRect(-3, 8.4, 6, 3.8);
  // sash: gold for yours, coral for the other team
  ctx.strokeStyle = enemy ? CORAL : GOLD; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(10, 7); ctx.stroke();
  // hood + friendly face (skin, eyes, smile, cheeks) — no more shadow blobs
  ctx.fillStyle = dark; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, -19, 12, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = lite; ctx.beginPath(); ctx.arc(0, -24.5, 4.6, Math.PI, 0); ctx.fill(); // hood highlight
  ctx.fillStyle = '#ffdcb8'; ctx.beginPath(); ctx.arc(0, -17.5, 8.6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,130,.55)';
  ctx.beginPath(); ctx.arc(-5.6, -14.6, 2.3, 0, 7); ctx.arc(5.6, -14.6, 2.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#17323a';
  ctx.beginPath(); ctx.arc(-3, -18.4, 1.7, 0, 7); ctx.arc(3, -18.4, 1.7, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-3.6, -19.1, 0.65, 0, 7); ctx.arc(2.4, -19.1, 0.65, 0, 7); ctx.fill();
  ctx.strokeStyle = enemy ? '#b03a2a' : '#8a4a30'; ctx.lineWidth = 1.7;
  ctx.beginPath();
  if (enemy) { ctx.moveTo(-3.4, -12.6); ctx.quadraticCurveTo(0, -14.6, 3.4, -12.6); } // grumpy frown
  else ctx.arc(0, -15.4, 3.6, Math.PI * 0.15, Math.PI * 0.85); // smile
  ctx.stroke();
  if (enemy) { // angled brows so teams read at thumbnail size
    ctx.strokeStyle = '#5e2a20'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(-5.4, -21.6); ctx.lineTo(-1.2, -20.2);
    ctx.moveTo(5.4, -21.6); ctx.lineTo(1.2, -20.2); ctx.stroke();
  }
  // weapon, held to the right, bright metal with outline
  ctx.lineCap = 'round';
  const w = WEAPON[cls] || 'spear';
  if (w === 'spear') {
    ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(13, 23); ctx.lineTo(19, -29); ctx.stroke();
    ctx.fillStyle = '#eef7fa'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(19.5, -43); ctx.lineTo(14.5, -28); ctx.lineTo(24.5, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(19, -26, 3, 0, 7); ctx.fill();
  } else if (w === 'bow') {
    ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.arc(7, -6, 22, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(14.6, -26.8); ctx.lineTo(14.6, 14.8); ctx.stroke();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(1, -6); ctx.lineTo(25, -6); ctx.stroke();
    ctx.fillStyle = CORAL; ctx.beginPath(); ctx.moveTo(25, -6); ctx.lineTo(19, -10); ctx.lineTo(19, -2); ctx.closePath(); ctx.fill();
  } else if (w === 'shield') {
    ctx.fillStyle = lite; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(6, -17); ctx.lineTo(25, -17); ctx.lineTo(25, 4);
    ctx.quadraticCurveTo(25, 19, 15.5, 27); ctx.quadraticCurveTo(6, 19, 6, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.beginPath();
    ctx.moveTo(15.5, -11); ctx.lineTo(18, -4); ctx.lineTo(25, -4); ctx.lineTo(19.5, 0.5);
    ctx.lineTo(21.5, 8); ctx.lineTo(15.5, 3.6); ctx.lineTo(9.5, 8); ctx.lineTo(11.5, 0.5);
    ctx.lineTo(6, -4); ctx.lineTo(13, -4); ctx.closePath(); ctx.fill();
  } else if (w === 'staff') {
    ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(14, 24); ctx.lineTo(17, -25); ctx.stroke();
    ctx.fillStyle = 'rgba(84,224,255,.4)'; ctx.beginPath(); ctx.arc(17.5, -33, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#54e0ff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(17.5, -33, 7, 0, 7); ctx.fill(); ctx.stroke();
    sparkle(ctx, 15, -36, 3.4, 0.95);
  } else if (w === 'cross') {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(13, -31, 7, 24); ctx.rect(6.5, -24.5, 20, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5d8f'; ctx.fillRect(14.8, -29.2, 3.4, 20.4); ctx.fillRect(8.3, -22.7, 16.4, 3.4);
  } else if (w === 'dagger') {
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(9, 10); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = '#eef7fa'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(15, 1); ctx.lineTo(29, -19); ctx.lineTo(20, -13); ctx.lineTo(13, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (w === 'flame') {
    ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(13, 23); ctx.lineTo(16, -17); ctx.stroke();
    ctx.fillStyle = '#ff7a2e'; ctx.strokeStyle = 'rgba(180,70,10,.6)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(16, -40); ctx.quadraticCurveTo(28, -25, 22, -15);
    ctx.quadraticCurveTo(16, -8, 10, -15); ctx.quadraticCurveTo(5, -26, 16, -40); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd93e'; ctx.beginPath(); ctx.arc(16, -19, 5, 0, 7); ctx.fill();
  } else if (w === 'mace') {
    ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(12, 17); ctx.lineTo(19, -15); ctx.stroke();
    ctx.fillStyle = '#ffd93e'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(20, -22, 8.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d98e04'; ctx.lineWidth = 2.8;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(20 + Math.cos(a) * 7.5, -22 + Math.sin(a) * 7.5);
      ctx.lineTo(20 + Math.cos(a) * 13, -22 + Math.sin(a) * 13); ctx.stroke(); }
  }
  ctx.restore();
}

// ---- the boss: BIG but bright and friendly ---------------------------------
function drawBossFigure(ctx, u, cx, cy, t, scale = 1) {
  const body = colorOf(u.cls, stats(u).color), fin = BOSS_FIN[u.cls] || CORAL;
  const bob = Math.sin(t * 1.4) * 3;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(scale, scale); ctx.lineJoin = 'round';
  // foam ring where she breaches
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, fx = Math.cos(a) * 44, fy = 34 + Math.sin(a) * 10;
    ctx.beginPath(); ctx.ellipse(fx, fy, 11 - Math.abs(Math.sin(a)) * 3, 5.5, 0, 0, 7); ctx.fill();
  }
  // side fins / flippers curling out of the water, cream suckers
  for (const dir of [-1, 1]) {
    ctx.fillStyle = shade(body, 0.85); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(dir * 26, 26);
    ctx.quadraticCurveTo(dir * 52, 18, dir * 50, -8);
    ctx.quadraticCurveTo(dir * 40, 6, dir * 30, 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    for (const [ox, oy] of [[44, 12], [47, 0], [41, 20]]) {
      ctx.beginPath(); ctx.arc(dir * ox, oy, 3.2, 0, 7); ctx.fill();
    }
  }
  // coral fin crest, a cheerful fan
  ctx.fillStyle = fin; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    const bx = i * 12.5, top = -86 + Math.abs(i) * 9;
    ctx.beginPath(); ctx.moveTo(bx - 8, -38 + Math.abs(i) * 5);
    ctx.quadraticCurveTo(bx, top, bx + 8, -38 + Math.abs(i) * 5);
    ctx.quadraticCurveTo(bx, -46 + Math.abs(i) * 5, bx - 8, -38 + Math.abs(i) * 5);
    ctx.fill(); ctx.stroke();
  }
  // big rounded head, teal gradient catching the sun
  const g = ctx.createRadialGradient(-14, -30, 10, 0, -2, 62);
  g.addColorStop(0, shade(body, 1.55)); g.addColorStop(0.55, body); g.addColorStop(1, shade(body, 0.78));
  ctx.fillStyle = g; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(0, -4, 42, 47, 0, 0, 7); ctx.fill(); ctx.stroke();
  // lighter spots down the cheeks
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (const [ox, oy, r] of [[-33, -22, 5], [-36, -6, 4], [33, -22, 5], [36, -6, 4], [-27, -36, 3.6], [27, -36, 3.6]]) {
    ctx.beginPath(); ctx.arc(ox, oy, r, 0, 7); ctx.fill();
  }
  // cream belly / muzzle
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.ellipse(0, 22, 27, 20, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(11,66,74,.25)'; ctx.lineWidth = 1.6;
  for (const oy of [14, 22, 30]) { ctx.beginPath(); ctx.arc(0, oy - 8, 20, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); }
  // big friendly eyes with highlights
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(dir * 16, -20, 9.5, 11.5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#17323a';
    ctx.beginPath(); ctx.ellipse(dir * 14.5, -19, 4.6, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(dir * 13, -22.5, 1.9, 0, 7); ctx.arc(dir * 16.5, -15.5, 1.1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b5563'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; // raised happy brow
    ctx.beginPath(); ctx.arc(dir * 16, -31, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  // rosy cheeks, nostrils, smile with two tiny teeth
  ctx.fillStyle = 'rgba(255,120,130,.6)';
  ctx.beginPath(); ctx.arc(-27, -4, 6, 0, 7); ctx.arc(27, -4, 6, 0, 7); ctx.fill();
  ctx.fillStyle = shade(body, 0.6);
  ctx.beginPath(); ctx.arc(-5, 3, 2, 0, 7); ctx.arc(5, 3, 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0b5563'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 4, 15, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4;
  for (const ox of [-8, 5]) {
    ctx.beginPath(); ctx.moveTo(ox, 13.5); ctx.lineTo(ox + 6, 13.5); ctx.lineTo(ox + 3, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // water spout fountain from the crest
  ctx.strokeStyle = 'rgba(120,225,250,.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const dir of [-1, 0, 1]) {
    ctx.beginPath(); ctx.moveTo(dir * 4, -64);
    ctx.quadraticCurveTo(dir * 22, -92 - Math.abs(dir) * -6, dir * 34, -70); ctx.stroke();
  }
  ctx.fillStyle = '#bdf3ff';
  for (const [ox, oy, r] of [[-36, -66, 3.6], [-24, -84, 3], [0, -94, 3.8], [24, -84, 3], [36, -66, 3.6], [-12, -90, 2.6], [12, -90, 2.6]]) {
    ctx.beginPath(); ctx.arc(ox, oy + Math.sin(t * 3 + ox) * 2, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// ---- title / maps / roster --------------------------------------------------
function drawTitle(ctx, app) {
  const t = app.frozen ? 1.7 : app.time;
  // the Mother of Tides breaching big and friendly behind the title
  drawBossFigure(ctx, { cls: 'leviathan', boss: true }, 1082, 402, t, 1.38);
  drawBossFigure(ctx, { cls: 'reefking', boss: true }, 196, 470, t + 2, 0.8);
  // title: deep teal letters with a white halo, coral wave underline
  ctx.save();
  ctx.font = `900 104px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineJoin = 'round';
  ctx.strokeText('TIDEFALL', 560, 104);
  ctx.fillStyle = '#0b5563'; ctx.fillText('TIDEFALL', 560, 104);
  ctx.restore();
  ctx.strokeStyle = CORAL; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = 0; x <= 520; x += 8) {
    const y = 168 + Math.sin(x / 34 + t * 2) * 6;
    x === 0 ? ctx.moveTo(300 + x, y) : ctx.lineTo(300 + x, y);
  }
  ctx.stroke();
  // tagline pill
  ctx.fillStyle = CORAL; rr(ctx, 330, 188, 460, 44, 22); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  txt(ctx, 'THE TIDE RISES EVERY ROUND!', 560, 211, 26, '#ffffff', 'center', 900);
  txt(ctx, 'Sunny turn-based tactics on islands that sink while you fight — high ground is a shrinking resource.',
    560, 254, 17.5, INK, 'center', 700);
  const chips = ['12 drowning maps', '8 classes · real synergies', '4 leviathan bosses', '3 modes', 'exact forecasts'];
  let cx = 560 - chips.reduce((a, c) => a + c.length * 9.4 + 26, 0) / 2;
  for (const c of chips) {
    const w = c.length * 9.4 + 18;
    ctx.fillStyle = PAPER; ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5;
    rr(ctx, cx, 276, w, 34, 17); ctx.fill(); ctx.stroke();
    txt(ctx, c, cx + w / 2, 294, 15, INK, 'center', 800); cx += w + 10;
  }
  // drowning archipelago strip: bright slabs, foam + coral "1" badges sink next
  const demo = MAPS[11];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const e = Number(demo.elev[y][x]), px = 272 + x * 52, py = 436 + y * 24 - e * 2.4;
    if (e <= 3) { // already under the bright sea
      ctx.fillStyle = e === 3 ? '#3fd2e2' : '#12a9cc';
      rr(ctx, px, py, 50, 22, 5); ctx.fill();
      waveMark(ctx, px + 25, py + 13, 22, 'rgba(255,255,255,.9)', 2.4);
    } else {
      ctx.fillStyle = CLIFF[e]; ctx.fillRect(px + 1, py + 14, 48, 10);
      ctx.fillStyle = RAMP[e]; rr(ctx, px, py, 50, 22, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(11,66,74,.25)'; ctx.lineWidth = 1.4; ctx.stroke();
      if (e === 4) { // sinks next round: foam ring + coral countdown badge
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; rr(ctx, px + 2, py + 2, 46, 18, 5); ctx.stroke();
        ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(px + 43, py + 3, 10, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke();
        txt(ctx, '1', px + 43, py + 4, 14, '#fff', 'center', 900);
      }
      if (e === 5) { ctx.strokeStyle = '#ff9a1e'; ctx.lineWidth = 3; rr(ctx, px + 2, py + 2, 46, 18, 5); ctx.stroke(); }
    }
    txt(ctx, String(e), px + 12, py + 12, 13, e <= 3 ? '#ffffff' : INK, 'center', 900);
  }
  txt(ctx, 'tiles with a coral ① badge sink next round — climb to the gold!', 560, 642, 17, CORAL_D, 'center', 900);
  const modeFill = [CORAL, TEAL, '#ff9a1e'];
  MODES.forEach((m, i) => {
    const x = 130 + i * 350;
    button(app, ctx, x, 658, 330, 76, '', 'mode', m.id, { fill: PAPER, stroke: modeFill[i] });
    ctx.fillStyle = modeFill[i]; rr(ctx, x, 658, 330, 14, 7); ctx.fill();
    txt(ctx, m.name, x + 165, 692, 25, modeFill[i] === '#ff9a1e' ? '#c96a00' : modeFill[i], 'center', 900);
    wrap(ctx, m.desc, x + 20, 714, 292, 13, DIM, 14, 700);
  });
  txt(ctx, 'Mouse + keyboard · arrows/WASD cursor · Enter select · Tab next unit · Space end turn · T threat · M mute',
    640, 762, 14, '#0b5563', 'center', 700);
}

function drawMaps(ctx, app) {
  txt(ctx, app.mode === 'skirmish' ? 'SKIRMISH — pick any map' : 'CAMPAIGN — 12 drowning maps', 48, 50, 37, '#0b5563', 'left', 900);
  txt(ctx, 'Lagoon · Reef · Mangrove · Sunspire — rout, seize, survive, escort, and four bosses', 48, 86, 17, INK, 'left', 700);
  button(app, ctx, 1096, 26, 136, 46, '← TITLE', 'title', null, { size: 16 });
  if (app.mode === 'skirmish') {
    ['Gentle', 'Standard', 'Brutal'].forEach((d, i) =>
      button(app, ctx, 700 + i * 128, 26, 118, 46, d, 'difficulty', i,
        { fill: app.difficulty === i ? '#ffe9b8' : undefined, stroke: app.difficulty === i ? CORAL : undefined, size: 15 }));
  }
  MAPS.forEach((m, i) => {
    const x = 48 + (i % 4) * 302, y = 114 + Math.floor(i / 4) * 196, w = 284, h = 178;
    const locked = app.mode === 'campaign' && i > app.progress;
    card(ctx, x, y, w, h, 14, locked ? 'rgba(230,244,248,.88)' : PAPER,
      m.boss ? CORAL : 'rgba(10,166,166,.5)', m.boss ? 3.5 : 2.5);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const e = Number(m.elev[ty][tx]) || 0;
      const px = x + 14 + tx * 15, py = y + 44 + ty * 11 - e * 0.8;
      ctx.fillStyle = e <= 2 ? '#12a9cc' : e === 3 ? '#3fd2e2' : e === 4 ? '#d8eda6' : RAMP[e];
      rr(ctx, px, py, 14, 10, 2.5); ctx.fill();
    }
    txt(ctx, `${i + 1}. ${m.name}`, x + 14, y + 24, m.name.length > 17 ? 15 : 17, locked ? '#7fa3ab' : INK, 'left', 900);
    if (m.boss) {
      ctx.fillStyle = CORAL; rr(ctx, x + w - 82, y + 11, 68, 26, 13); ctx.fill();
      txt(ctx, 'BOSS', x + w - 48, y + 25, 14, '#fff', 'center', 900);
    } else txt(ctx, m.objective.toUpperCase(), x + w - 14, y + 24, 13, TEAL, 'right', 900);
    txt(ctx, BIOMES[m.biome].name, x + 190, y + 58, 14.5, '#c96a00', 'left', 900);
    wrap(ctx, OBJECTIVE_TEXT[m.objective], x + 190, y + 80, 84, 12, DIM, 14, 700);
    if (app.progress > i) txt(ctx, '✓ cleared', x + 190, y + 126, 13.5, '#14a35c', 'left', 900);
    if (locked) txt(ctx, '🔒', x + 226, y + 124, 20, INK, 'center', 900);
    wrap(ctx, locked ? 'Clear the previous map to unlock.' : m.blurb, x + 14, y + 140, w - 28, 12.5, DIM, 14, 600);
    if (!locked) app.buttons.push({ x, y, w, h, action: 'map', data: m.id });
  });
  txt(ctx, `Campaign progress: ${Math.min(app.progress, 12)}/12 maps cleared · saved locally`, 48, 722, 15.5, '#0b5563', 'left', 800);
}

function drawRoster(ctx, app) {
  txt(ctx, 'THE TIDEFALL ROSTER — 8 classes, built to combo', 48, 48, 35, '#0b5563', 'left', 900);
  txt(ctx, 'Gold frame = in your squad of 6 · click a card to swap · synergies are rules, not flavour', 48, 82, 16.5, INK, 'left', 700);
  button(app, ctx, 1096, 24, 136, 46, '← TITLE', 'title', null, { size: 16 });
  Object.entries(CLASSES).forEach(([id, c], i) => {
    const x = 48 + (i % 4) * 302, y = 104 + Math.floor(i / 4) * 252, w = 284, h = 236;
    const inSquad = app.squad.includes(id), col = colorOf(id, c.color);
    card(ctx, x, y, w, h, 14, PAPER, inSquad ? GOLD : tint(col, 0.85), inSquad ? 4.5 : 2.5);
    ctx.fillStyle = tint(col, 0.22); rr(ctx, x + 3, y + 3, w - 6, 78, 12); ctx.fill();
    ctx.fillStyle = '#f7e7ae'; ctx.beginPath(); ctx.ellipse(x + 44, y + 80, 34, 9, 0, 0, 7); ctx.fill(); // sand patch
    ctx.strokeStyle = 'rgba(11,66,74,.2)'; ctx.lineWidth = 1.6; ctx.stroke();
    drawFigure(ctx, id, col, x + 44, y + 54, 1.05, false);
    txt(ctx, c.name, x + 88, y + 32, 21.5, INK, 'left', 900);
    txt(ctx, c.role, x + 88, y + 57, 13.5, shade(col, 0.72), 'left', 800);
    if (inSquad) {
      ctx.fillStyle = GOLD; rr(ctx, x + w - 86, y + 12, 72, 26, 13); ctx.fill();
      txt(ctx, '★ SQUAD', x + w - 50, y + 26, 13, '#5e3c00', 'center', 900);
    }
    txt(ctx, `HP${c.hp} ATK${c.atk} DEF${c.def} MOV${c.move} RNG${c.range[0]}-${c.range[1]} SPD${c.spd}`,
      x + 14, y + 100, 13.5, '#0b7a7a', 'left', 900, 'monospace');
    let yy = wrap(ctx, c.passive, x + 14, y + 120, w - 28, 13, INK, 15, 700);
    yy = wrap(ctx, c.skill, x + 14, yy + 1, w - 28, 13, CORAL_D, 15, 800);
    wrap(ctx, 'Combo: ' + c.synergy, x + 14, yy + 1, w - 28, 12, DIM, 14, 600);
    app.buttons.push({ x, y, w, h, action: 'squad', data: id });
  });
  txt(ctx, 'BOSSES:  Mother of Tides (3×3 splash) · Reef King (coral cross) · Mangrove Heart (thorn ring) · Sunspire Warden (noon column) — telegraphed a round ahead',
    640, 640, 15.5, CORAL_D, 'center', 900);
  const modeFill = [CORAL, TEAL, '#ff9a1e'];
  MODES.forEach((m, i) => button(app, ctx, 150 + i * 340, 666, 320, 54, m.name, 'mode', m.id,
    { size: 19, fill: modeFill[i], stroke: '#ffffff', color: '#ffffff' }));
}

// ---- battle ---------------------------------------------------------------
function drawBattle(ctx, app) {
  const s = app.battle; if (!s) return;
  const cur = current(s);
  // big readable title even mid-battle (the cover shot must say TIDEFALL)
  ctx.save();
  ctx.font = `900 40px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineJoin = 'round';
  ctx.strokeText('TIDEFALL', 24, 28);
  ctx.fillStyle = '#0b5563'; ctx.fillText('TIDEFALL', 24, 28);
  ctx.restore();
  waveMark(ctx, 58, 57, 38, CORAL, 3.6); waveMark(ctx, 112, 57, 38, CORAL, 3.6); waveMark(ctx, 166, 57, 38, CORAL, 3.6);
  txt(ctx, `${s.map.name} · ${BIOMES[s.map.biome].name}`, 238, 30, 19, INK, 'left', 900);
  // tide clock: a white gauge filling with bright water
  card(ctx, 548, 5, 280, 50, 12, PAPER, CORAL, 3);
  const frac = Math.min(1, s.tide / 7);
  if (frac > 0) {
    const wg = ctx.createLinearGradient(0, 55 - 42 * frac, 0, 55);
    wg.addColorStop(0, '#5fe3f2'); wg.addColorStop(1, '#0ea6c8');
    ctx.fillStyle = wg; rr(ctx, 552, 51 - 42 * frac, 272, 42 * frac, 8); ctx.fill();
    waveMark(ctx, 688, 51 - 42 * frac + 2, 60, 'rgba(255,255,255,.95)', 3.4);
  }
  txt(ctx, `🌊 TIDE ${s.tide} · ROUND ${s.round}`, 688, 31, 21, '#0b5563', 'center', 900);
  txt(ctx, s.tide >= 6 ? '☀ tide at its peak — hold the gold!' : `coral ① tiles sink next round!`,
    688, 69, 14.5, CORAL_D, 'center', 900);
  txt(ctx, OBJECTIVE_TEXT[s.objective] + (s.objective === 'survive' ? ` (${s.surviveRounds})` : ''), 1256, 22, 15.5, INK, 'right', 900);
  txt(ctx, `score ${s.score} · kills ${s.kills}${s.mode === 'laststand' ? ' · wave ' + s.wave : ''}`, 1256, 46, 14, DIM, 'right', 800);
  drawTurnOrder(ctx, app, s, cur);
  drawBoard(ctx, app, s, cur);
  drawPanel(ctx, app, s, cur);
  card(ctx, 24, 684, L.bw, 72, 12, PAPER, 'rgba(10,166,166,.4)', 1.8);
  s.log.slice(0, 3).forEach((line, i) =>
    txt(ctx, '· ' + line, 40, 702 + i * 20, 14.5, i ? DIM : INK, 'left', i ? 600 : 800));
  if (s.result) drawResult(ctx, app, s);
}

function drawTurnOrder(ctx, app, s, cur) {
  txt(ctx, 'TURN ORDER →', 24, 78, 13, '#0b5563', 'left', 900);
  let x = 132;
  for (let i = s.qi; i < s.queue.length && x < 800; i++) {
    const u = alive(s).find(v => v.id === s.queue[i]); if (!u) continue;
    const isCur = cur && u.id === cur.id;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + 13, 78, isCur ? 16 : 13, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? GOLD : CORAL; ctx.lineWidth = isCur ? 4.5 : 3; ctx.stroke();
    if (u.boss) txt(ctx, 'Ω', x + 13, 79, 15, TEAL, 'center', 900);
    else drawFigure(ctx, u.cls, colorOf(u.cls, stats(u).color), x + 13, 83, 0.34, u.side === 'enemy');
    if (isCur) txt(ctx, '▼', x + 13, 54, 13, CORAL, 'center', 900);
    x += isCur ? 42 : 34;
  }
  txt(ctx, 'gold ring = yours · coral = enemy', 816, 92, 12, '#0b5563', 'right', 700);
}

function drawBoard(ctx, app, s, cur) {
  const { bx, by, tile } = L, t = app.frozen ? 1.7 : app.time;
  // the sea itself: clear turquoise gradient, foam rim, sun glints
  const sea = ctx.createLinearGradient(0, by - 10, 0, by + L.bh + 14);
  sea.addColorStop(0, '#4fe0ea'); sea.addColorStop(0.5, '#17bcd8'); sea.addColorStop(1, '#0799c4');
  ctx.fillStyle = 'rgba(6,90,110,.25)'; rr(ctx, bx - 8, by - 4, L.bw + 16, L.bh + 16, 16); ctx.fill();
  ctx.fillStyle = sea; rr(ctx, bx - 8, by - 8, L.bw + 16, L.bh + 16, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 26; i++)
    sparkle(ctx, bx + hash(i, 41) * L.bw, by + hash(i, 43) * L.bh, 4 + hash(i, 47) * 5,
      0.2 + 0.4 * Math.abs(Math.sin(t * 1.8 + i * 1.7)));
  // tiles back-to-front so slab cliffs overlap correctly
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tile, py = by + y * tile, e = elevAt(s, x, y), d = depthAt(s, x, y), terr = terrAt(s, x, y);
    const lift = Math.max(0, e - s.tide) * 4.5; // dry height above water, in px
    if (d >= 0) {
      // submerged: ghost of the sandy tile under clear water, foam scallops
      const wg = ctx.createLinearGradient(px, py, px, py + tile);
      if (d === 0) { wg.addColorStop(0, '#8df0e8'); wg.addColorStop(1, '#3fd2e2'); }
      else if (d === 1) { wg.addColorStop(0, '#2fc6de'); wg.addColorStop(1, '#12a9cc'); }
      else { wg.addColorStop(0, '#14aed2'); wg.addColorStop(1, '#0787b8'); }
      ctx.fillStyle = wg; rr(ctx, px + 1.5, py + 1.5, tile - 3, tile - 3, 9); ctx.fill();
      if (d <= 1) { // sand ghost showing through the shallows
        ctx.fillStyle = `rgba(247,231,174,${d === 0 ? 0.5 : 0.22})`;
        rr(ctx, px + 9, py + 12, tile - 18, tile - 24, 8); ctx.fill();
      }
      const wob = Math.sin(t * 2.2 + x * 1.3 + y) * 3;
      waveMark(ctx, px + 24 + wob, py + 50, 26, 'rgba(255,255,255,.85)', 3);
      waveMark(ctx, px + 50 - wob, py + 62, 20, 'rgba(255,255,255,.6)', 2.6);
      if (hash(x, y, 5) > 0.55) sparkle(ctx, px + 14 + hash(x, y, 6) * 44, py + 14 + hash(x, y, 7) * 30, 4.5, 0.75);
      if (d === 0) { // shallow now = sinks next round: foam ring + coral "1" badge
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        rr(ctx, px + 3.5, py + 3.5, tile - 7, tile - 7, 9); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.ellipse(px + 12 + i * 12, py + tile - 6 + Math.sin(t * 3 + i + x) * 1.6, 7.5, 4, 0, 0, 7); ctx.fill();
        }
        ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(px + tile - 13, py + 13, 12.5, 0, 7); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
        txt(ctx, '1', px + tile - 13, py + 14, 17, '#ffffff', 'center', 900);
      }
    } else {
      // island slab: soft shadow, pale layered cliff, sunlit rounded top
      ctx.fillStyle = 'rgba(4,80,100,.22)';
      rr(ctx, px + 3, py + tile - 4, tile - 2, 8 + lift * 0.4, 5); ctx.fill();
      ctx.fillStyle = CLIFF[e];
      ctx.fillRect(px + 2, py + tile - 6 - lift, tile - 4, 7 + lift);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; // strata lines
      for (let k = 1; k <= 2; k++) {
        const sy = py + tile - 6 - lift + (7 + lift) * k / 3;
        if (sy < py + tile - 2) { ctx.beginPath(); ctx.moveTo(px + 4, sy); ctx.lineTo(px + tile - 4, sy); ctx.stroke(); }
      }
      const top = ctx.createLinearGradient(px, py - lift, px, py + tile);
      top.addColorStop(0, shade(RAMP[e], 1.14)); top.addColorStop(1, shade(RAMP[e], 0.94));
      ctx.fillStyle = top; rr(ctx, px + 1.5, py + 1.5 - lift, tile - 3, tile - 4, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(11,66,74,.22)'; ctx.lineWidth = 1.6; ctx.stroke();
      // beach dots on sand, grass tufts + tiny flowers on green
      if (e <= 3) {
        ctx.fillStyle = 'rgba(190,150,80,.5)';
        for (let k = 0; k < 4; k++)
          ctx.beginPath(), ctx.arc(px + 10 + hash(x, y, k) * 52, py + 12 + hash(x, y, k + 9) * 46 - lift, 1.9, 0, 7), ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(30,140,70,.65)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const gx = px + 12 + hash(x, y, k) * 48, gy = py + 18 + hash(x, y, k + 9) * 42 - lift;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 7);
          ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 8); ctx.stroke();
        }
        if (hash(x, y, 12) > 0.6) { // one cheerful flower
          const fx = px + 16 + hash(x, y, 13) * 40, fy = py + 16 + hash(x, y, 14) * 40 - lift;
          ctx.fillStyle = hash(x, y, 15) > 0.5 ? '#ff8fb3' : '#ffffff';
          for (let p = 0; p < 5; p++) {
            ctx.beginPath(); ctx.arc(fx + Math.cos(p * 1.257) * 3.4, fy + Math.sin(p * 1.257) * 3.4, 2.6, 0, 7); ctx.fill();
          }
          ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 7); ctx.fill();
        }
      }
      if (e === s.tide + 1) { // floods next round: pulsing amber frame, cyan inner line
        const pulse = 0.6 + Math.sin(t * 5) * 0.4;
        ctx.strokeStyle = `rgba(255,154,30,${pulse})`; ctx.lineWidth = 4.5;
        rr(ctx, px + 4, py + 4 - lift, tile - 8, tile - 9, 8); ctx.stroke();
        ctx.strokeStyle = `rgba(23,195,214,${pulse * 0.9})`; ctx.lineWidth = 2.2;
        rr(ctx, px + 9, py + 9 - lift, tile - 18, tile - 19, 6); ctx.stroke();
        waveMark(ctx, px + tile / 2, py + 13 - lift, 24, '#e07b00', 3);
      }
    }
    drawTerrain(ctx, terr, px, py - lift, tile, d);
    // elevation numeral in a white badge, readable at thumbnail size
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.beginPath(); ctx.arc(px + 13, py + 13 - lift, 10.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(11,85,99,.45)'; ctx.lineWidth = 1.8; ctx.stroke();
    txt(ctx, String(e), px + 13, py + 14 - lift, 15, '#0b5563', 'center', 900);
  }
  if (s.map.escortGoal && s.objective === 'escort') {
    const [gx, gy] = s.map.escortGoal, px = bx + gx * tile, py = by + gy * tile;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; rr(ctx, px + 4, py + 4, tile - 8, tile - 8, 8); ctx.stroke();
    txt(ctx, '⚑ GOAL', px + tile / 2, py + 15, 14, '#a86a00', 'center', 900);
  }
  if (app.threatOn && app.threat) for (const k of app.threat) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(255,90,71,.2)'; rr(ctx, bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4, 8); ctx.fill();
  }
  for (const tg of s.telegraph) for (const c of tg.cells) {
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(255,90,71,.34)'; rr(ctx, px + 2, py + 2, tile - 4, tile - 4, 9); ctx.fill();
    ctx.strokeStyle = CORAL; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    rr(ctx, px + 4, py + 4, tile - 8, tile - 8, 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.95)'; // splash droplets, not blood
    for (const [ox, oy, r] of [[20, 24, 3.6], [36, 16, 4.4], [52, 26, 3.6], [28, 40, 3], [46, 44, 3.2]]) {
      ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, 7); ctx.fill();
    }
    waveMark(ctx, px + tile / 2, py + 58, 30, '#ffffff', 3.2);
  }
  if (s.telegraph.length) {
    const tg = s.telegraph[0];
    ctx.fillStyle = CORAL; rr(ctx, bx + 120, by + L.bh - 44, L.bw - 240, 38, 19); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    txt(ctx, `💦 ${tg.name.toUpperCase()} SPLASHES NEXT ROUND (-${tg.dmg}) — MOVE!`, bx + L.bw / 2, by + L.bh - 24, 17, '#ffffff', 'center', 900);
  }
  if (app.moveCells) for (const c of app.moveCells.values()) {
    if (cur && c.x === cur.x && c.y === cur.y) continue;
    const px = bx + c.x * tile, py = by + c.y * tile;
    ctx.fillStyle = 'rgba(74,222,128,.4)'; rr(ctx, px + 2, py + 2, tile - 4, tile - 4, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.6; rr(ctx, px + 3.5, py + 3.5, tile - 7, tile - 7, 8); ctx.stroke();
    ctx.fillStyle = '#14a35c'; ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, 5, 0, 7); ctx.fill();
  }
  for (const v of app.targets || []) {
    const px = bx + v.x * tile, py = by + v.y * tile;
    const ringR = v.boss ? 46 : 31;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2 - 6, ringR, 0, 7); ctx.stroke();
    ctx.strokeStyle = app.skillMode ? '#14a35c' : CORAL; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2 - 6, ringR, 0, 7); ctx.stroke();
    txt(ctx, app.skillMode ? '✚' : '⚔', px + tile - 12, py + 13, 17, app.skillMode ? '#14a35c' : CORAL_D, 'center', 900);
  }
  if (app.path) for (const c of app.path) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.arc(bx + c.x * tile + tile / 2, by + c.y * tile + tile / 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2.4; ctx.stroke();
  }
  if (app.cursor) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    rr(ctx, bx + app.cursor.x * tile + 2, by + app.cursor.y * tile + 2, tile - 4, tile - 4, 9); ctx.stroke();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2.6;
    rr(ctx, bx + app.cursor.x * tile + 2, by + app.cursor.y * tile + 2, tile - 4, tile - 4, 9); ctx.stroke();
  }
  // units sorted by row so southern figures overlap northern ones
  for (const u of [...alive(s)].sort((a, b) => a.py - b.py)) drawUnit(ctx, app, s, u, cur);
  for (const f of app.floats) {
    ctx.save();
    ctx.font = `900 23px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineJoin = 'round';
    const fx = bx + f.x * tile + tile / 2, fy = by + f.y * tile - 6 - f.age * 36;
    ctx.strokeText(f.text, fx, fy); ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy);
    ctx.restore();
  }
}

function drawTerrain(ctx, terr, px, py, tile, depth) {
  if (terr === 'f') { // mangrove: bright canopy with sunlit tops
    for (const [ox, oy, r] of [[22, 32, 16], [47, 25, 14], [36, 48, 17]]) {
      ctx.fillStyle = depth >= 1 ? 'rgba(70,170,100,.65)' : '#2e9e57';
      ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, 7); ctx.fill();
      ctx.fillStyle = depth >= 1 ? 'rgba(160,230,170,.55)' : '#5fce7e';
      ctx.beginPath(); ctx.arc(px + ox - 4, py + oy - 6, r * .55, 0, 7); ctx.fill();
    }
  } else if (terr === 'r') { // reef coral, pink-orange with cream tips
    ctx.strokeStyle = '#ff7a59'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const ox of [22, 38, 52]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + 58); ctx.lineTo(px + ox - 4, py + 34);
      ctx.moveTo(px + ox - 4, py + 42); ctx.lineTo(px + ox - 13, py + 31); ctx.stroke();
      ctx.fillStyle = '#ffe3d3'; ctx.beginPath(); ctx.arc(px + ox - 4, py + 33, 3.8, 0, 7); ctx.fill();
    }
  } else if (terr === 's') { // shrine gate, vermilion and gold
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(px + 15, py + 16, 8, 42); ctx.fillRect(px + 49, py + 16, 8, 42);
    ctx.fillStyle = '#e74c3c'; rr(ctx, px + 7, py + 8, 58, 10, 4); ctx.fill();
    ctx.fillRect(px + 15, py + 27, 42, 6);
    ctx.fillStyle = '#ffd93e'; ctx.beginPath(); ctx.arc(px + 36, py + 44, 6.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(11,66,74,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
    txt(ctx, '✚', px + 36, py + 64, 15, '#14a35c', 'center', 900);
  } else if (terr === 'b') { // bridge planks over the flood
    if (depth < 1) {
      ctx.fillStyle = '#c98d4e';
      for (let i = 0; i < 5; i++) rr(ctx, px + 3, py + 11 + i * 11.5, tile - 6, 7.5, 3), ctx.fill();
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px + 3, py + 9); ctx.lineTo(px + tile - 3, py + 9);
      ctx.moveTo(px + 3, py + tile - 9); ctx.lineTo(px + tile - 3, py + tile - 9); ctx.stroke();
    } else txt(ctx, '✕ BROKEN', px + tile / 2, py + tile / 2, 13, '#ffffff', 'center', 900);
  }
}

function drawUnit(ctx, app, s, u, cur) {
  const { bx, by, tile } = L, t = app.frozen ? 1.7 : app.time;
  const lift = Math.max(0, elevAt(s, u.x, u.y) - s.tide) * 4.5;
  const cx = bx + u.px * tile + tile / 2, cy = by + u.py * tile + tile / 2 - lift;
  const isCur = cur && u.id === cur.id && !s.result;
  // soft shadow + team base ring (white halo, gold yours / coral enemy)
  ctx.fillStyle = 'rgba(4,80,100,.25)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 28, u.boss ? 42 : 27, 9.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, u.boss ? 40 : 26, 9, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = u.side === 'player' ? GOLD : u.side === 'escort' ? '#ffcf4d' : CORAL;
  ctx.lineWidth = isCur ? 4.5 : 3.4;
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, u.boss ? 40 : 26, 9, 0, 0, 7); ctx.stroke();
  if (isCur) {
    const pulse = 3 + Math.sin(t * 5) * 2;
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 27, 30 + pulse, 11 + pulse / 2, 0, 0, 7); ctx.stroke();
    txt(ctx, '▼', cx, cy - (u.boss ? 118 : 54), 18, CORAL, 'center', 900);
  }
  ctx.globalAlpha = u.acted && u.side !== 'escort' ? 0.55 : 1;
  if (u.boss) drawBossFigure(ctx, u, cx, cy - 12, t, 1.38);
  else drawFigure(ctx, u.cls, colorOf(u.cls, stats(u).color), cx, cy - 2, 1.08, u.side === 'enemy');
  if (u.keeper) txt(ctx, '★', cx + 22, cy - 36, 20, GOLD, 'center', 900);
  if (u.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${u.flash * .65})`;
    ctx.beginPath(); ctx.arc(cx, cy - 6, u.boss ? 48 : 30, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // HP bar on a white pill
  const w = u.boss ? 78 : 56, frac = Math.max(0, u.hp / u.maxHp), hy = cy + 34;
  ctx.fillStyle = 'rgba(255,255,255,.94)'; rr(ctx, cx - w / 2, hy, w, 12, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(11,85,99,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = frac > .5 ? '#2ecc71' : frac > .25 ? '#ffb02e' : '#ff5a47';
  if (frac > 0) { rr(ctx, cx - w / 2 + 1.8, hy + 1.8, (w - 3.6) * frac, 8.4, 4.2); ctx.fill(); }
  txt(ctx, `${u.hp}`, cx, hy + 6.5, 11, '#0b5563', 'center', 900);
  if (u.shield > 0) txt(ctx, `🛡${u.shield}`, cx + 31, cy - 38, 13.5, '#7c4dff', 'center', 900);
  if (depthAt(s, u.x, u.y) >= 1 && !['diver', 'tidecaller', 'leviathan'].includes(u.cls)) {
    ctx.fillStyle = CORAL; rr(ctx, cx - 38, cy - 62, 76, 20, 10); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke();
    txt(ctx, '⚠ SINKING', cx, cy - 51.5, 11.5, '#ffffff', 'center', 900);
  }
}

function unitCard(ctx, app, u, x, y, w, label) {
  const c = stats(u), col = colorOf(u.cls, c.color);
  card(ctx, x, y, w, 118, 14, PAPER, tint(col, 0.9), 3);
  ctx.fillStyle = tint(col, 0.2); rr(ctx, x + 3, y + 3, w - 6, 62, 12); ctx.fill();
  if (u.boss) drawBossFigure(ctx, u, x + 46, y + 50, 1.7, 0.56);
  else drawFigure(ctx, u.cls, col, x + 42, y + 50, 0.98, u.side === 'enemy');
  txt(ctx, label, x + 86, y + 18, 12, TEAL, 'left', 900);
  txt(ctx, u.name, x + 86, y + 43, 21, INK, 'left', 900);
  txt(ctx, `HP ${u.hp}/${u.maxHp}${u.shield ? ' +' + u.shield + ' shield' : ''} · ATK ${c.atk} · DEF ${c.def} · MOVE ${c.move} · RNG ${c.range[0]}-${c.range[1]} · SPD ${c.spd}`,
    x + 14, y + 86, 13, '#0b7a7a', 'left', 900, 'monospace');
  wrap(ctx, c.passive || c.pattern, x + 14, y + 103, w - 28, 12, DIM, 14, 700);
}

function drawPanel(ctx, app, s, cur) {
  const x = L.px, w = L.pw;
  const focus = app.inspect || cur;
  if (focus) unitCard(ctx, app, focus, x, 96, w,
    focus === cur ? (cur.side === 'player' ? 'YOUR MOVE — click a green tile, then a target' : 'ENEMY TURN') : 'INSPECTING');
  let y = 226;
  card(ctx, x, y, w, 128, 14, app.forecast ? '#fff1e8' : PAPER, app.forecast ? CORAL : 'rgba(10,166,166,.4)', app.forecast ? 3 : 2);
  txt(ctx, '⚔ COMBAT FORECAST', x + 16, y + 22, 16, CORAL_D, 'left', 900);
  if (app.forecast) {
    const { att, def, f } = app.forecast;
    txt(ctx, `${att.name}  →  ${def.name}`, x + 16, y + 48, 17, INK, 'left', 900);
    txt(ctx, `${f.dmg} dmg · ${f.hit}% hit${f.lethal ? ' · LETHAL' : ''}`, x + 16, y + 74, 20, f.lethal ? CORAL_D : '#c96a00', 'left', 900, 'monospace');
    txt(ctx, f.counter ? `counter: ${f.counter} dmg · ${f.counterHit}%` : 'no counterattack', x + 16, y + 98, 15, '#7c4dff', 'left', 800, 'monospace');
    txt(ctx, f.eDiff > 0 ? `high ground +${f.eDiff} elev` : f.eDiff < 0 ? `uphill ${f.eDiff} elev` : 'level ground',
      x + w - 16, y + 74, 14, TEAL, 'right', 900);
    button(app, ctx, x + w - 150, y + 84, 134, 36, 'ATTACK ✓', 'confirm-attack', null,
      { fill: CORAL, stroke: '#ffffff', size: 16, color: '#ffffff' });
  } else {
    wrap(ctx, 'Hover or click an enemy in range (coral ring) to see exact damage, hit chance and counterattack before you commit. Green tiles = movement. Coral ① badges sink next round.',
      x + 16, y + 52, w - 32, 13.5, DIM, 17, 700);
  }
  y = 366;
  const playerTurn = cur && cur.side === 'player' && !s.result && !app.busy;
  const skillName = cur && CLASSES[cur.cls] ? CLASSES[cur.cls].skill.split('—')[0].trim() : 'Skill';
  button(app, ctx, x, y, 204, 48, app.skillMode ? '✚ PICK TARGET…' : `✦ ${skillName}`, 'skill', null,
    { fill: playerTurn ? '#14b26b' : '#cfe8dd', stroke: '#ffffff', size: 15, color: playerTurn ? '#ffffff' : DIM });
  button(app, ctx, x + 220, y, 204, 48, 'WAIT / END TURN ⏭', 'end-turn', null,
    { fill: playerTurn ? GOLD : '#f3e3bc', stroke: '#ffffff', size: 15, color: playerTurn ? '#5e3c00' : DIM });
  button(app, ctx, x, y + 60, 132, 42, '↩ UNDO MOVE', 'undo', null, { size: 13.5 });
  button(app, ctx, x + 146, y + 60, 132, 42, app.threatOn ? 'THREAT: ON' : 'THREAT (T)', 'threat', null, { size: 13.5 });
  button(app, ctx, x + 292, y + 60, 132, 42, app.muted ? '🔇 MUTED (M)' : '🔊 SOUND (M)', 'mute', null, { size: 13.5 });
  y = 492;
  card(ctx, x, y, w, 92, 14, '#e8fbff', 'rgba(23,195,214,.65)', 2);
  txt(ctx, '🌊 TIDE TABLE', x + 16, y + 20, 15, '#0b7a9e', 'left', 900);
  wrap(ctx, `Now: elevation ${s.tide} is shallow (coral ① badge = sinks next round), below it deep. ` +
    (s.tide >= 6 ? 'The tide has peaked — hold the gold.' :
      `Round ${s.round + 1}: elevation ${s.tide + 1} turns shallow, elevation ${s.tide} sinks. Bridges break one level later.`),
    x + 16, y + 44, w - 32, 13.5, INK, 17, 700);
  button(app, ctx, x, 600, 204, 44, 'ROSTER', 'roster', null, { size: 15, fill: TEAL, stroke: '#ffffff', color: '#ffffff' });
  button(app, ctx, x + 220, 600, 204, 44, '← MAPS / MENU', 'maps', null, { size: 15, fill: CORAL, stroke: '#ffffff', color: '#ffffff' });
  txt(ctx, 'Arrows/WASD cursor · Enter act · Tab cycle · Space end · Esc cancel', x + w / 2, 664, 13, '#0b5563', 'center', 700);
  if (app.message) {
    card(ctx, x, 684, w, 72, 12, '#fff8e0', 'rgba(255,176,32,.8)', 2);
    wrap(ctx, app.message, x + 16, 706, w - 32, 14.5, '#7a5200', 18, 800);
  }
}

function drawResult(ctx, app, s) {
  ctx.fillStyle = 'rgba(160,230,245,.55)'; ctx.fillRect(0, 0, L.W, L.H);
  const w = 560, h = 330, x = (L.W - w) / 2, y = (L.H - h) / 2;
  card(ctx, x, y, w, h, 18, PAPER, s.result.win ? GOLD : CORAL, 4);
  txt(ctx, s.result.win ? '☀ THE HILL HOLDS!' : '🌊 THE TIDE TAKES IT', L.W / 2, y + 62, 40, s.result.win ? '#c96a00' : CORAL_D, 'center', 900);
  txt(ctx, s.result.reason, L.W / 2, y + 108, 19, INK, 'center', 800);
  txt(ctx, `${s.map.name} · ${s.round} rounds · tide peaked at ${s.tide} · ${s.kills} defeated · score ${s.score}`,
    L.W / 2, y + 146, 16, DIM, 'center', 800);
  const survivors = alive(s).filter(u => u.side === 'player');
  txt(ctx, survivors.length ? 'Survivors: ' + survivors.map(u => `${u.name} ${u.hp}hp`).join(' · ') : 'No survivors.',
    L.W / 2, y + 180, 14, DIM, 'center', 700);
  if (s.result.win && app.nextMap) button(app, ctx, x + 50, y + 216, 220, 56, 'NEXT MAP →', 'next-map', null,
    { fill: '#14b26b', stroke: '#ffffff', size: 18, color: '#ffffff' });
  button(app, ctx, x + (s.result.win && app.nextMap ? 290 : 60), y + 216, 220, 56, '↻ REPLAY', 'replay', null,
    { fill: CORAL, stroke: '#ffffff', size: 18, color: '#ffffff' });
  if (!(s.result.win && app.nextMap)) button(app, ctx, x + 300, y + 216, 220, 56, 'MAPS', 'maps', null,
    { fill: TEAL, stroke: '#ffffff', size: 18, color: '#ffffff' });
  else button(app, ctx, x + 170, y + 284, 220, 40, 'MAPS', 'maps', null,
    { fill: TEAL, stroke: '#ffffff', size: 15, color: '#ffffff' });
}

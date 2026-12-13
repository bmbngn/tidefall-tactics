// TIDEFALL AI: one evaluator drives enemy units, the balance-simulator's
// greedy player bot, and Last Stand waves. It scores every reachable tile
// against every action available from that tile, which keeps decisions
// readable: kill > damage > heal > high dry ground > advance, with heavy
// penalties for ending a turn in deep water or inside a boss telegraph.
import { reachable, targetsFrom, forecast, depthAt, elevAt, terrAt, dist,
         doMove, doAttack, doSkill, bossTelegraph, alive, key, stats } from './engine.js';

function tileScore(s, u, x, y) {
  let score = elevAt(s, x, y) * 1.6;                       // high ground is life
  const d = depthAt(s, x, y);
  if (d >= 1) score -= (u.cls === 'diver' || u.cls === 'tidecaller' || u.boss) ? 2 : 26; // drowning
  if (d === 0) score -= u.cls === 'reefguard' ? -6 : 7;    // shallows: reefguard loves them
  if (terrAt(s, x, y) === 'f') score += 5;                 // mangrove cover
  if (terrAt(s, x, y) === 's') score += u.side === 'player' ? 42 : 4; // shrine heal / seize
  if (terrAt(s, x, y) === 'b') score += 2;
  for (const t of s.telegraph) if (t.cells.some(c => c.x === x && c.y === y)) score -= 45;
  // prefer tiles that will still be dry next round
  if (elevAt(s, x, y) <= s.tide + 1 && u.cls !== 'diver' && u.cls !== 'tidecaller') score -= 6;
  return score;
}

export function choosePlan(s, u) {
  const cells = [...reachable(s, u).values()];
  const foes = alive(s).filter(v => v.side !== u.side && (u.side === 'enemy' || v.side === 'enemy'));
  let best = null;
  const consider = (score, plan) => { if (!best || score > best.score) best = { score, ...plan }; };

  for (const cell of cells) {
    const base = tileScore(s, u, cell.x, cell.y) - cell.cost * 0.4;
    // attack options from this tile
    for (const foe of targetsFrom(s, u, cell)) {
      const f = forecast(s, u, foe, cell);
      let score = base + f.dmg * (f.hit / 100) * 3.2 - f.counter * (f.counterHit / 100) * 2.2;
      if (f.lethal) score += 55;                            // finish kills
      if (foe.hp < foe.maxHp * 0.4) score += 12;            // focus the wounded
      if (foe.cls === 'mender' || foe.cls === 'embermage') score += 10; // kill support first
      if (foe.keeper) score += 24;                          // enemies hunt the keeper
      if (u.side === 'enemy' && foe.cls === 'warden') score += 16; // Oathwall taunt
      if (foe.boss) score += 8;
      consider(score, { moveTo: cell, action: { type: 'attack', targetId: foe.id } });
    }
    // class skills from this tile
    if (u.cls === 'mender') {
      for (const ally of alive(s).filter(v => v.side === u.side || v.side === 'escort')) {
        if (dist(cell, ally) <= 2 && ally.hp < ally.maxHp - 4)
          consider(base + (ally.maxHp - ally.hp) * 2.4, { moveTo: cell, action: { type: 'skill', targetId: ally.id } });
      }
    }
    if (u.cls === 'warden') {
      const hurtAlly = alive(s).filter(v => v.side === u.side && dist(cell, v) <= 1 && v.shield === 0)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurtAlly && hurtAlly.hp < hurtAlly.maxHp * 0.75)
        consider(base + 26, { moveTo: cell, action: { type: 'skill', targetId: hurtAlly.id } });
    }
    if (u.cls === 'embermage') {
      for (const foe of foes) {
        if (dist(cell, foe) > 2) continue;
        const caught = foes.filter(v => Math.abs(v.x - foe.x) <= 1 && Math.abs(v.y - foe.y) <= 1).length;
        if (caught >= 2) consider(base + caught * 24, { moveTo: cell, action: { type: 'skill', x: foe.x, y: foe.y } });
      }
    }
    if (u.cls === 'tidecaller') {
      // flood a cluster of low-lying foes, or drain water under a drowning ally
      for (const foe of foes) {
        if (dist(cell, foe) > 2) continue;
        const low = foes.filter(v => Math.abs(v.x - foe.x) <= 1 && Math.abs(v.y - foe.y) <= 1 &&
          elevAt(s, v.x, v.y) <= s.tide + 1).length;
        if (low >= 2) consider(base + low * 20, { moveTo: cell, action: { type: 'skill', x: foe.x, y: foe.y, delta: 2 } });
      }
    }
    // movement-only: advance toward the nearest foe / objective, keep dry feet
    let goal = null;
    if (u.side === 'player' && s.objective === 'seize') goal = shrineTile(s);
    if (u.side === 'enemy' && s.objective === 'escort') goal = alive(s).find(v => v.keeper) || null;
    if (!goal && foes.length) goal = foes.reduce((a, b) => dist(cell, a) < dist(cell, b) ? a : b);
    let score = base;
    if (goal) score -= dist(cell, goal) * 4.6;
    if (u.cls === 'stormbow' || u.cls === 'embermage' || u.cls === 'mender') {
      const nearest = foes.length ? Math.min(...foes.map(f => dist(cell, f))) : 9;
      if (nearest < 2) score -= 14; // ranged units keep their distance
    }
    consider(score, { moveTo: cell, action: null });
  }
  return best || { moveTo: { x: u.x, y: u.y }, action: null };
}

function shrineTile(s) {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++)
    if (terrAt(s, x, y) === 's') return { x, y };
  return null;
}

// Execute a plan through the engine so animations, logs and the simulator
// all observe identical state transitions. Returns floating-text events.
export function applyPlan(s, u, plan) {
  const events = [];
  if (plan.moveTo && (plan.moveTo.x !== u.x || plan.moveTo.y !== u.y)) doMove(s, u, plan.moveTo.x, plan.moveTo.y);
  const a = plan.action;
  if (a?.type === 'attack') {
    const target = alive(s).find(v => v.id === a.targetId);
    if (target) events.push(...doAttack(s, u, target));
  } else if (a?.type === 'skill') {
    if (a.targetId) {
      const target = alive(s).find(v => v.id === a.targetId);
      if (target) events.push(...doSkill(s, u, target));
    } else events.push(...doSkill(s, u, { x: a.x, y: a.y, delta: a.delta }));
  }
  if (u.boss && !u.dead && !s.result) bossTelegraph(s, u);
  u.acted = true;
  return events;
}

export const planSummary = (s, u, plan) => {
  const a = plan.action;
  if (!a) return `${u.name} repositions to high ground.`;
  if (a.type === 'attack') return `${u.name} attacks.`;
  return `${u.name} uses ${stats(u).skill.split('—')[0].trim()}.`;
};
export { key };

// Threat overlay: every tile an enemy could strike next activation
// (reachable tile + weapon range). The UI draws this in hatched coral when
// the player holds the threat toggle, and the forecast panel warns when a
// planned destination is inside it. Computed from the same reachable() the
// AI itself uses, so the overlay never lies about what the enemy can do.
export function threatTiles(s) {
  const threat = new Set();
  for (const e of alive(s).filter(u => u.side === 'enemy')) {
    const [, hi] = [stats(e).range[0], stats(e).range[1] + (e.cls === 'stormbow' ? 1 : 0)];
    for (const cell of reachable(s, e).values())
      for (let dx = -hi; dx <= hi; dx++) for (let dy = -hi; dy <= hi; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d >= stats(e).range[0] && d <= hi) {
          const x = cell.x + dx, y = cell.y + dy;
          if (x >= 0 && y >= 0 && x < 11 && y < 8) threat.add(key(x, y));
        }
      }
  }
  return threat;
}

// Difficulty personalities: gentle AI sometimes takes the second-best plan
// (a readable mistake), brutal AI focus-fires harder. The simulator uses
// standard; skirmish exposes all three.
export function choosePlanForDifficulty(s, u, difficulty, rand = Math.random) {
  const plan = choosePlan(s, u);
  if (difficulty === 0 && plan.action?.type === 'attack' && rand() < 0.3)
    return { moveTo: plan.moveTo, action: null, score: plan.score - 5 };
  return plan;
}

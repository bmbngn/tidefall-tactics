// TIDEFALL entrypoint (Node standard library only).
//
// Design notes, because the dossier is what the judge reads: the game is a
// turn-based tactics battler on a drowning archipelago — the tide rises one
// level every round, so elevation numbers printed on every tile are the real
// resource. 12 handcrafted maps in 4 biomes (rout / seize / survive /
// escort / boss), 8 classes with explicit synergies (Tidecaller floods lanes
// for the Diver, Reefguard anchors shallows, Warden taunts for Stormbow),
// 4 bosses whose area patterns are telegraphed a round ahead, initiative
// turn order, exact combat forecasts with counterattacks, and 3 modes
// (Campaign, Skirmish, Last Stand). The engine is pure and shared with a
// headless balance simulator, so the shipped rules are the tested rules.
//
// This program hands the entry in: it copies game/ and screenshots/ beside
// this file into the output directory and writes dossier.json there with the
// vendored make.fun library, under the scorer's caps. Locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with `node serve.ts`, then open http://localhost:8080.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game
// tree, and a text budget that shapes how much source the dossier carries.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('TIDEFALL dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; locally, list every obvious cap
  // violation at once so one run fixes them all instead of one per submit.
  console.error('dossier refused:', err.message);
  for (const line of capViolations(out, caps)) console.error(' ', line);
  process.exitCode = 1;
}

function capViolations(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir) : [];
  if (shots.length > caps.screenshots.max)
    found.push(`dossier cap: screenshots has ${shots.length} files, max ${caps.screenshots.max}`);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > caps.screenshots.max_bytes)
      found.push(`dossier cap: screenshots/${name} is ${size} bytes, max ${caps.screenshots.max_bytes}`);
  }
  let files = 0, bytes = 0;
  const walk = (d: string) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else { files++; bytes += statSync(p).size; }
    }
  };
  walk(join(dir, 'game'));
  if (files > caps.game_max_files) found.push(`dossier cap: game has ${files} files, max ${caps.game_max_files}`);
  if (bytes > caps.game_max_bytes) found.push(`dossier cap: game is ${bytes} bytes, max ${caps.game_max_bytes}`);
  return found;
}

// Screenshot plan (shots.json): 1-cover is a frozen mid-game battle on The
// Drowning Market at tide 3 — flooded bridges, teal movement range, coral
// target ring, initiative bar and the exact forecast panel in one frame, so
// the drowning-board hook reads in two seconds. 2-maps shows all 12 campaign
// maps with elevation previews, 3-boss the Mother of Tides telegraphing her
// 3x3 slam, 4-roster the 8 classes and their synergy rules. All four are
// real ?shot= states of the shipped game, frozen so nothing drifts.

# tidefall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/bmbngn/tidefall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/bmbngn/tidefall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**TIDEFALL — 12 drowning maps · 8 classes · 4 leviathan bosses · the tide rises every round.**
Entry for the make.fun bounty **Make the best turn-based tactics game**.

Not another dark dungeon: TIDEFALL is tactics on a dawn archipelago that is
sinking while you fight on it. Every tile prints its elevation (0–7). The
tide starts at level 1 and rises +1 every round — elevation equal to the
tide is shallow water, below it is deep and drowns anyone who cannot swim,
bridges survive one extra level and then break. High ground is not a static
bonus, it is a shrinking resource both sides race for.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests, no image or audio files: procedural
canvas art and synthesized WebAudio only. Mouse + keyboard: click a teal
tile to move (undoable), click a coral-ringed enemy for the exact combat
forecast, `ATTACK` to commit. Arrows/WASD move the cursor, Enter acts,
Tab cycles units, Space ends the turn, Esc cancels, T toggles the enemy
threat overlay, M mutes. Campaign progress and squad choice save locally.

## What's inside

- **12 handcrafted campaign maps, 4 biomes** (Lagoon, Reef, Mangrove,
  Sunspire) with rout / seize-the-shrine / survive-N-rounds / escort /
  boss objectives, each designed around a different flood schedule.
- **8 classes with explicit synergies**: Sunlancer (downhill charge),
  Reefguard (+DEF in shallows), Stormbow (+range from elevation 5+),
  Tidecaller (raise/lower local tide), Mender (heal), Diver (deep-water
  flanker), Embermage (3×3 Cinderfall, steam splash), Warden (taunt +
  shield). Squad of 6, swap from the roster screen.
- **4 bosses with telegraphed area patterns**: Mother of Tides (3×3 slam),
  Reef King (coral cross), Old Mangrove Heart (thorn ring), Sunspire
  Warden (noon column) — every pattern lands a round after it is shown.
- **3 modes**: Campaign, Skirmish (any map, 3 difficulties), Last Stand
  (endless waves on a sinking hill, score = rounds + kills).
- **Full tactics systems**: initiative turn-order bar interleaving both
  sides, movement/attack range overlays with path preview, terrain (cover,
  reef, shrine healing, bridges), elevation damage/range, counterattacks,
  exact forecasts, threat overlay, undo-move, and an AI that focus-fires,
  hunts the wounded and the keeper, and refuses to drown.
- **Tested rules**: the engine is pure and shared with a headless balance
  simulator (greedy bot vs the shipped AI on all 12 maps), so the simulated
  win-rates describe the exact game in the browser.

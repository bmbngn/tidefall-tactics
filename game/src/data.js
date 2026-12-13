// TIDEFALL data: 8 unit classes with explicit synergies, 4 leviathan bosses,
// and 12 handcrafted campaign maps across 4 biomes. Pure data, no DOM, so the
// Node balance simulator imports the exact same tables the browser plays with.
//
// The board is an archipelago drawn at dawn. Every tile carries an elevation
// number (0..7). The tide starts at 1 and rises +1 every round: a tile whose
// elevation equals the tide is shallow water, below it is deep and drowning.
// High ground is therefore not a static bonus, it is a shrinking resource.

export const CLASSES = {
  sunlancer: { name: 'Sunlancer', glyph: 'S', color: '#e8a33d', hp: 26, atk: 11, def: 4, move: 5, range: [1, 1], spd: 7,
    role: 'High-ground spearhead',
    passive: 'Dawnspire: +3 damage when attacking downhill.',
    skill: 'Solar Charge — strike after moving 3+ tiles for +4 damage.',
    synergy: 'Stormbow spots from the same ridge; Tidecaller floods the low road behind them.' },
  reefguard: { name: 'Reefguard', glyph: 'R', color: '#2a9d8f', hp: 34, atk: 9, def: 7, move: 4, range: [1, 1], spd: 4,
    role: 'Shallows anchor',
    passive: 'Reefskin: +4 DEF and +2 ATK while standing in shallow water.',
    skill: 'Breakwater — adjacent allies take 3 less damage.',
    synergy: 'Tidecaller raises local water to switch Reefskin on; Mender keeps the anchor alive.' },
  stormbow: { name: 'Stormbow', glyph: 'B', color: '#457b9d', hp: 20, atk: 10, def: 3, move: 5, range: [2, 3], spd: 8,
    role: 'Ridge artillery',
    passive: 'Long Sight: +1 range and +2 damage from elevation 5 or higher.',
    skill: 'Squall Shot — ignores mangrove cover.',
    synergy: 'Warden taunts divers away; Sunlancer holds the ridge foot so the bow keeps its perch.' },
  tidecaller: { name: 'Tidecaller', glyph: 'T', color: '#1d7a8c', hp: 21, atk: 9, def: 3, move: 5, range: [1, 2], spd: 6,
    role: 'Water shaper',
    passive: 'Amphibious: shallow water costs 1 movement, deep water never drowns her.',
    skill: 'Surge / Ebb — raise or lower the tide in a 3x3 area for 2 rounds.',
    synergy: 'Floods enemies off low tiles, drains a bridge for the squad, feeds Reefguard and Diver.' },
  mender: { name: 'Mender', glyph: 'M', color: '#e76f8a', hp: 20, atk: 6, def: 3, move: 5, range: [1, 2], spd: 7,
    role: 'Field healer',
    passive: 'Shrine-kin: heals +4 when beside a shrine; shrines heal her too.',
    skill: 'Mend — restore 12 HP to an ally within range 2.',
    synergy: 'Pairs with Warden shield and Reefguard bulk; Diver ferries her across deep channels.' },
  diver: { name: 'Diver', glyph: 'D', color: '#3a6ea5', hp: 24, atk: 10, def: 4, move: 6, range: [1, 1], spd: 9,
    role: 'Deep-water flanker',
    passive: 'Pressure Hull: moves through deep water at cost 1, +3 damage striking from deep water.',
    skill: 'Undertow — bonus damage against targets standing in water.',
    synergy: 'Tidecaller floods a lane and the Diver owns it; Embermage dries nothing, he boils it.' },
  embermage: { name: 'Embermage', glyph: 'E', color: '#e4572e', hp: 19, atk: 12, def: 2, move: 4, range: [1, 2], spd: 5,
    role: 'Area denial',
    passive: 'Steam Veil: attacks on wet tiles splash 3 damage to adjacent enemies.',
    skill: 'Cinderfall — 3x3 area blast, telegraphed by the forecast panel.',
    synergy: 'Punishes squads crowded onto the last dry ridge; Warden gathers them first.' },
  warden: { name: 'Warden', glyph: 'W', color: '#7a5c9e', hp: 32, atk: 8, def: 8, move: 4, range: [1, 1], spd: 3,
    role: 'Shield and taunt',
    passive: 'Oathwall: enemies in range prefer attacking the Warden.',
    skill: 'Aegis — grant self or an ally an 10-point shield.',
    synergy: 'Buys Stormbow and Mender their turns; shrine + Aegis makes a one-tile fortress.' },
};

export const BOSSES = {
  leviathan: { name: 'MOTHER OF TIDES', glyph: 'Ω', color: '#14666b', hp: 50, atk: 12, def: 6, move: 4, range: [1, 2], spd: 5,
    pattern: 'Tidal Slam: telegraphs a 3x3 slam that detonates next round; swims deep water freely.' },
  reefking: { name: 'THE REEF KING', glyph: 'K', color: '#b5651d', hp: 58, atk: 12, def: 6, move: 3, range: [1, 1], spd: 4,
    pattern: 'Coral Court: armoured on reef, telegraphs a cross-shaped coral eruption.' },
  mangrove: { name: 'OLD MANGROVE HEART', glyph: 'H', color: '#4a7c3a', hp: 84, atk: 12, def: 5, move: 2, range: [1, 3], spd: 3,
    pattern: 'Root Snare: long roots through cover, telegraphs a ring of thorns around itself.' },
  sunspire: { name: 'WARDEN OF THE SUNSPIRE', glyph: '☀', color: '#d98e04', hp: 72, atk: 15, def: 6, move: 4, range: [1, 2], spd: 6,
    pattern: 'Noonfall: holds the highest tile, telegraphs a column of sunlight 2 tiles wide.' },
};

export const BIOMES = {
  lagoon:   { name: 'Lagoon',   dry: ['#bfe3d0', '#a5d8b8', '#8fca9e', '#79ba86', '#e8d9a0', '#e5c878', '#e0b558', '#d9a441'], accent: '#2a9d8f' },
  reef:     { name: 'Reef',     dry: ['#f6d7c3', '#f2c4a7', '#edae8b', '#e89a72', '#e8d9a0', '#e5c878', '#e0b558', '#d9a441'], accent: '#e4572e' },
  mangrove: { name: 'Mangrove', dry: ['#cfe0b8', '#b3cf96', '#97bd78', '#7ca85f', '#e8d9a0', '#e5c878', '#e0b558', '#d9a441'], accent: '#4a7c3a' },
  sunspire: { name: 'Sunspire', dry: ['#f3e2b8', '#eed49c', '#e8c67e', '#e2b862', '#e8d9a0', '#e5c878', '#e0b558', '#d9a441'], accent: '#d98e04' },
};

// Elevation rows: 8 rows x 11 cols, one digit per tile (0 drowned channel ..
// 7 sunspire peak). Terrain codes: f mangrove/forest cover, r reef, s shrine,
// b bridge (passable until the tide tops it), '.' open. Spawns are [x,y].
export const MAPS = [
  { id: 'm01', name: 'First Water', biome: 'lagoon', objective: 'rout', rounds: 0,
    blurb: 'A teaching lagoon. The tide takes the south flats by round 3 — climb or swim.',
    elev: ['22333433222','23445554332','23456654332','12345654321','12345554321','11233433211','01122332110','00112221100'],
    terr: ['......f....','..f.....f..','....f......','..r.....r..','.....s.....','..f.....f..','...........','...........'],
    player: [[1,6],[2,7],[4,6],[6,6],[8,7],[9,6]],
    enemy: [['reefguard',2,2],['diver',5,1],['stormbow',8,2],['sunlancer',5,3],['mender',9,3]] },
  { id: 'm02', name: 'Shrine of Ebb', biome: 'lagoon', objective: 'seize', rounds: 0,
    blurb: 'Seize the shrine on the middle island before the causeway drowns.',
    elev: ['11223333211','12334444321','23445555432','23456665432','23455655432','12344554432','11233443321','01122332210'],
    terr: ['...........','..f.....f..','....r.r....','.....s.....','....r.r....','..f.....f..','...........','...........'],
    player: [[0,7],[1,6],[3,7],[7,7],[9,6],[10,7]],
    enemy: [['warden',5,2],['stormbow',3,2],['reefguard',4,4],['reefguard',6,4],['tidecaller',5,1]] },
  { id: 'm03', name: 'Coral Stair', biome: 'reef', objective: 'rout', rounds: 0,
    blurb: 'A reef staircase: every step up is range for your Stormbow, every step down is a bath.',
    elev: ['11122223344','11223334455','12233445566','12344556677','12344556666','12233445555','11223334444','11122223333'],
    terr: ['..r...r....','....r...f..','..f...r....','.....s...r.','..r.....f..','....r......','..f...r....','...........'],
    player: [[0,3],[0,4],[1,2],[1,5],[0,6],[2,4]],
    enemy: [['sunlancer',8,3],['stormbow',9,2],['reefguard',7,4],['embermage',9,5]] },
  { id: 'm04', name: 'Hold the Causeway', biome: 'reef', objective: 'survive', rounds: 7,
    blurb: 'Survive 7 rounds on a reef causeway while the sea edits the map under you.',
    elev: ['00011221100','00122332210','11234444321','22345665432','22345665432','11234444321','00122332210','00011221100'],
    terr: ['...........','...r...r...','..f.....f..','....s......','......s....','..f.....f..','...r...r...','...........'],
    player: [[4,3],[5,4],[6,3],[4,4],[6,4],[5,3]],
    enemy: [['diver',1,1],['diver',9,6],['reefguard',2,3],['reefguard',8,4],['stormbow',1,6],['embermage',9,1],['tidecaller',5,0]] },
];

MAPS.push(
  { id: 'm05', name: 'The Drowning Market', biome: 'lagoon', objective: 'rout', rounds: 0,
    blurb: 'Market isles linked by bridges. Bridges hold one tide longer than the land — then they do not.',
    elev: ['33443333443','34554334554','34554334554','33443333443','22233222322','33443333443','34554334554','33443333443'],
    terr: ['..f....f...','....s......','..f....f...','...........','...bb...b..','..f....f...','......s....','...........'],
    player: [[1,6],[2,5],[5,6],[8,5],[9,6],[5,5]],
    enemy: [['embermage',2,1],['stormbow',8,1],['warden',5,2],['diver',1,4],['mender',8,2]] },
  { id: 'm06', name: 'Mangrove Teeth', biome: 'mangrove', objective: 'escort', rounds: 0,
    blurb: 'Escort the shrine-keeper (gold M) to the far shrine through cover that hides both sides.',
    elev: ['22332222332','23443223443','23454334543','12345434532','12345434532','23454334543','23443223443','22332222332'],
    terr: ['.f.f...f.f.','f.f.f.f.f.f','..f..s..f..','.f.f...f.fs','....f.f....','..f.....f..','f.f.f.f.f.f','.f.f...f.f.'],
    player: [[0,3],[0,4],[1,2],[1,5],[2,3],[2,4]], escort: [1,3], escortGoal: [9,3],
    enemy: [['diver',6,1],['diver',6,6],['stormbow',9,5],['reefguard',7,3],['tidecaller',9,1]] },
  { id: 'm07', name: 'Two Rivers Up', biome: 'mangrove', objective: 'seize', rounds: 0,
    blurb: 'Twin channels cut the board. Only Diver and Tidecaller cross deep water early — or wait and nobody crosses.',
    elev: ['44550055445','45560065546','45560065546','44551155445','33451154334','33450054334','22340043223','22340043223'],
    terr: ['..f..s..f..','.f..r.r..f.','....r.r....','..f.....f..','...f...f...','....r.r....','..f.....f..','...........'],
    player: [[0,6],[1,7],[2,6],[8,6],[9,7],[10,6]],
    enemy: [['warden',4,3],['warden',6,3],['stormbow',2,1],['stormbow',8,1],['embermage',5,0],['mender',5,1],['diver',5,5]] },
  { id: 'm08', name: 'Heart of the Mangrove', biome: 'mangrove', objective: 'boss', rounds: 0, boss: 'mangrove',
    blurb: 'BOSS: Old Mangrove Heart roots through cover and rings itself with thorns. Bring fire.',
    elev: ['22333333322','23444444432','23455555432','23455655432','23455655432','23455555432','23444444432','22333333322'],
    terr: ['.f.f.f.f.f.','f...f...f..','..f.....f..','....fsf....','....f.f....','..f.....f..','f...f...f..','.f.f.f.f.f.'],
    player: [[0,3],[0,4],[1,2],[1,5],[2,3],[2,4]],
    enemy: [['diver',8,2],['diver',8,5],['mender',9,3]] },
  { id: 'm09', name: 'Reef King\'s Court', biome: 'reef', objective: 'boss', rounds: 0, boss: 'reefking',
    blurb: 'BOSS: The Reef King is armoured on his reef and erupts coral in a cross. Lure him into deep water.',
    elev: ['11222222211','12333333321','12344444321','12344544321','12344544321','12344444321','12333333321','11222222211'],
    terr: ['..r..r..r..','.r..r.r..r.','..r.....r..','....rsr....','....r.r....','..r.....r..','.r..r.r..r.','..r..r..r..'],
    player: [[0,3],[0,4],[1,2],[1,5],[2,4],[2,3]],
    enemy: [['reefguard',8,2],['reefguard',8,5],['stormbow',9,3]] },
  { id: 'm10', name: 'The Long Shallows', biome: 'lagoon', objective: 'survive', rounds: 8,
    blurb: 'Survive 8 rounds as a whole lagoon becomes a lake with one gold hill. Plan the hill early.',
    elev: ['11122222111','12233333221','12344444321','12345554321','12345554321','12344444321','12233333221','11122222111'],
    terr: ['...........','..f.....f..','....r.r....','.....s.....','....r.r....','..f.....f..','...........','...........'],
    player: [[3,3],[4,4],[6,3],[7,4],[5,2],[5,5]],
    enemy: [['diver',0,0],['diver',10,7],['embermage',0,7],['tidecaller',5,0],['stormbow',0,3],['reefguard',5,7]] },
  { id: 'm11', name: 'Sunspire Ascent', biome: 'sunspire', objective: 'seize', rounds: 0,
    blurb: 'A golden stair to a shrine at elevation 7. The tide chases you up every step.',
    elev: ['00001111122','00012222233','00123333344','01234444455','01234445566','00123334455','00012223344','00001112233'],
    terr: ['...........','....f......','..f....f...','.....f..s..','....f......','..f....f...','...........','...........'],
    player: [[0,3],[0,4],[1,2],[1,5],[2,3],[2,4]],
    enemy: [['sunlancer',8,3],['sunlancer',8,4],['stormbow',9,2],['embermage',9,5],['warden',7,3],['mender',10,4]] },
  { id: 'm12', name: 'TIDEFALL', biome: 'sunspire', objective: 'boss', rounds: 0, boss: 'leviathan',
    blurb: 'FINAL BOSS: the Mother of Tides herself. Her slam is telegraphed — be somewhere else, on high ground.',
    elev: ['22344444432','23455555543','34566666654','34566776654','34566776654','34566666654','23455555543','22344444432'],
    terr: ['...........','..f.....f..','....r.r....','.....s.....','....r.r....','..f.....f..','...........','...........'],
    player: [[3,3],[3,4],[2,2],[2,5],[4,3],[4,4]],
    enemy: [['diver',9,1],['diver',9,6]] },
);
// The Sunspire Warden guards the ascent in skirmish / last stand rotations.
export const BOSS_MAP = { leviathan: 'm12', reefking: 'm09', mangrove: 'm08', sunspire: 'm11' };

export const SQUAD = ['sunlancer', 'reefguard', 'stormbow', 'tidecaller', 'mender', 'diver'];
export const BENCH = ['embermage', 'warden']; // swap-in classes shown on the roster screen
export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', desc: '12 drowning maps · 4 biomes · rout / seize / survive / escort / 4 bosses' },
  { id: 'skirmish', name: 'SKIRMISH', desc: 'Any map, three difficulties, full 8-class roster vs the tide AI' },
  { id: 'laststand', name: 'LAST STAND', desc: 'Endless waves on a sinking hill — score is rounds survived + kills' },
];
export const OBJECTIVE_TEXT = {
  rout: 'Rout the enemy force', seize: 'Seize the shrine (hold it a full round)',
  survive: 'Survive until the tide clock runs out', escort: 'Escort the keeper to the far shrine',
  boss: 'Defeat the boss', laststand: 'Survive the waves — how long can the hill hold?',
};
export const COLS = 11, ROWS = 8;

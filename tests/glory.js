'use strict';

const fs = require('fs');
const path = require('path');

eval(fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../js/sim.js'), 'utf8'));

const CW = global.CastleWar;
const TILE = CW.TILE;
const COLS = CW.COLS;
const ROWS = CW.ROWS;

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed++;
    console.error('FAIL: ' + msg);
  }
}

function dump(g) {
  const keep = g.keep ? Math.ceil(g.keep.hp) : 'none';
  return 'phase=' + g.phase + ' day=' + (g.day + 1) + ' gold=' + g.gold +
    ' keep=' + keep + ' ally=' + g.liveAlly + ' foe=' + g.liveFoe +
    ' slain=' + g.slain + ' fallen=' + g.fallen + ' clock=' + g.clock.toFixed(1) +
    ' defeat=' + g.defeat + ' mats=' + g.liveMats;
}

CW.validateData();
assert(CW.ALLY_ORDER.length === 18, 'ally roster');
assert(CW.ENEMY_ORDER.length === 17, 'enemy roster');
assert(CW.MATERIAL_ORDER.length === 16, 'materials');
assert(CW.DAYS.length === 10, '10 days');

// Placement, refund, spacing.
{
  const g = CW.createGame({ bare: true, seed: 1, gold: 500 });
  const wall = CW.placeBuilding(g, 4, 4, 'palisade');
  assert(wall.ok, 'place palisade');
  assert(g.gold === 500 - 12, 'gold after wall ' + g.gold);
  const sold = CW.sellAt(g, 4.5 * TILE, 4.5 * TILE);
  assert(sold.ok, 'sell wall');
  const expect = 500 - 12 + Math.floor(12 * CW.PREP_REFUND);
  assert(g.gold === expect, 'refund gold ' + g.gold + ' expected ' + expect);

  g.gold = 500;
  const hired = CW.placeUnits(g, 8, 8, 'peasant', 10);
  assert(hired.placed === 10, 'hired ' + hired.placed + ' ' + hired.reason);
  assert(g.gold === 500 - 60, 'peasant gold ' + g.gold);
  let min = 999;
  const peasants = g.units.filter(function (u) { return u.def.id === 'peasant'; });
  for (let i = 0; i < peasants.length; i++) {
    for (let j = i + 1; j < peasants.length; j++) {
      const d = Math.hypot(peasants[i].x - peasants[j].x, peasants[i].y - peasants[j].y);
      if (d < min) min = d;
    }
  }
  assert(min >= 10, 'spacing ' + min.toFixed(2));
  const unique = CW.placeUnits(g, 10, 10, 'arthur', 1);
  assert(unique.ok, 'arthur place');
  const second = CW.placeUnits(g, 12, 10, 'arthur', 1);
  assert(!second.ok && second.reason === 'unique', 'one arthur');
}

function pathCells(g, x, y, which) {
  const cells = [];
  const seen = new Set();
  for (let n = 0; n < 900; n++) {
    const i = y * COLS + x;
    if (seen.has(i)) return { cells: cells, loop: true };
    seen.add(i);
    cells.push([x, y]);
    const dist = which === 'app' ? g.appDist[i] : g.flowDist[i];
    if (which !== 'app' && dist === 0) return { cells: cells, done: true };
    if (which === 'app' && dist === 0) return { cells: cells, done: true };
    const dx = which === 'app' ? g.appDx[i] : g.flowDx[i];
    const dy = which === 'app' ? g.appDy[i] : g.flowDy[i];
    if (!dx && !dy) return { cells: cells, stuck: true, dist: dist };
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return { cells: cells, oob: true };
  }
  return { cells: cells, long: true };
}

// Funnel: a gap is the only way in, so the west path walks through it.
{
  const g = CW.createGame({ bare: true, seed: 2, gold: 5000 });
  for (let y = 0; y < ROWS; y++) {
    if (y === 11) continue;
    const r = CW.placeBuilding(g, 15, y, 'stone');
    assert(r.ok, 'funnel wall ' + y + ' ' + (r && r.reason));
  }
  CW.rebuildFlow(g);
  const walked = pathCells(g, 2, 2, 'flow');
  const through = walked.cells.some(function (c) { return c[0] === 15 && c[1] === 11; });
  assert(walked.done && through, 'funnel path done=' + !!walked.done + ' through=' + through + ' last=' + JSON.stringify(walked.cells[walked.cells.length - 1]));
  let solidStep = false;
  for (let i = 0; i < walked.cells.length; i++) {
    const c = walked.cells[i];
    const b = g.grid[c[1] * COLS + c[0]];
    if (b && b.def.solid) solidStep = true;
  }
  assert(!solidStep, 'path stays off walls');
}

// Sealed wall: west is outside the keep flow and walks up to the wall.
{
  const g = CW.createGame({ bare: true, seed: 3, gold: 5000 });
  for (let y = 0; y < ROWS; y++) CW.placeBuilding(g, 15, y, 'stone');
  CW.rebuildFlow(g);
  assert(g.flowDist[2 * COLS + 2] < 0, 'outside flow');
  assert(g.appDist[2 * COLS + 2] >= 0, 'approach exists');
  const walked = pathCells(g, 2, 2, 'app');
  const end = walked.cells[walked.cells.length - 1];
  const near = Math.abs(end[0] - 15) <= 1;
  assert(walked.done && near, 'approach ends at wall ' + JSON.stringify(end) + ' done=' + !!walked.done);
}

// Archers shoot a raiding party.
{
  const g = CW.createGame({ bare: true, seed: 4, battle: true, gold: 0 });
  for (let i = 0; i < 24; i++) CW.spawnUnit(g, 'archer', 520, 280 + (i % 8) * 16, 'ally');
  for (let i = 0; i < 10; i++) CW.spawnUnit(g, 'raider', 300, 300 + i * 12, 'enemy');
  CW.recount(g);
  CW.update(g, 8);
  assert(g.liveFoe === 0, 'raiders dead ' + dump(g));
  assert(g.liveAlly >= 18, 'archers remain ' + dump(g));
  assert(!g.defeat, 'keep stands ' + dump(g));
}

// Tar burns once lit.
{
  const g = CW.createGame({ bare: true, seed: 5, battle: true, gold: 100 });
  CW.placeBuilding(g, 6, 6, 'tar');
  const tar = g.buildings.filter(function (b) { return b.def.id === 'tar'; })[0];
  tar.burn = 6;
  const foe = CW.spawnUnit(g, 'mob', (6.5) * TILE, (6.5) * TILE, 'enemy');
  foe.def = Object.assign({}, foe.def, { speed: 0 });
  const hp = foe.hp;
  CW.update(g, 2);
  assert(foe.hp < hp - 20 || !foe.alive, 'tar damage ' + foe.hp + ' from ' + hp);
}

// Starter fort and Arthur exist in a normal game.
{
  const g = CW.createGame({ seed: 6 });
  assert(g.keep && g.keep.alive, 'keep');
  assert(g.roster.arthur === 1, 'arthur fielded');
  assert(g.roster.archer === 8, 'starter archers ' + g.roster.archer);
  assert(g.phase === 'prep', 'starts in prep');
  assert(g.gold === 900, 'start gold');
}

function runDay(g, limit) {
  CW.startDay(g);
  let t = 0;
  while (g.phase === 'battle' && t < limit) {
    CW.update(g, 0.5);
    t += 0.5;
  }
  return t;
}

function reinforce(g) {
  if (g.keep && g.keep.hp < g.keep.maxHp - 1) {
    CW.repairAt(g, (g.keep.tx + 1.5) * TILE, (g.keep.ty + 1.5) * TILE);
  }
  for (let y = 0; y < ROWS; y++) {
    if (y === 10 || y === 11) continue;
    const b = g.grid[y * COLS + 16];
    if (b && b.def.id === 'palisade' && g.day >= 5 && g.gold > 40) {
      CW.sellAt(g, (16.5) * TILE, (y + 0.5) * TILE);
    }
    const now = g.grid[y * COLS + 16];
    const wall = g.day >= 5 ? 'stone' : 'palisade';
    if (!now) CW.placeBuilding(g, 16, y, wall);
    else if (now.maxHp > 0 && now.hp < now.maxHp * 0.75) CW.repairAt(g, (16.5) * TILE, (y + 0.5) * TILE);
  }
  // Gap teeth: spikes on the approach, pikes and shields just inside.
  if (!g.grid[10 * COLS + 15]) CW.placeBuilding(g, 15, 10, 'spikes');
  if (!g.grid[11 * COLS + 15]) CW.placeBuilding(g, 15, 11, 'spikes');
  if (!g.grid[9 * COLS + 14]) CW.placeBuilding(g, 14, 9, 'tar');
  if (!g.grid[10 * COLS + 14]) CW.placeBuilding(g, 14, 10, 'tar');
  if (!g.grid[11 * COLS + 14]) CW.placeBuilding(g, 14, 11, 'tar');
  if (!g.grid[12 * COLS + 14]) CW.placeBuilding(g, 14, 12, 'tar');

  const towerSpots = [2, 5, 8, 13, 16, 19];
  for (let i = 0; i < towerSpots.length; i++) {
    const y = towerSpots[i];
    if (g.grid[y * COLS + 18]) continue;
    const id = g.day >= 6 ? 'crossbowtower' : 'watch';
    if (g.gold >= CW.MATERIALS[id].cost + 40) CW.placeBuilding(g, 18, y, id);
  }
  if (g.day >= 6 && g.gold >= CW.MATERIALS.ballista.cost + 80 && !g.grid[10 * COLS + 19]) {
    CW.placeBuilding(g, 19, 10, 'ballista');
  }
  if (g.day >= 8 && g.gold >= CW.MATERIALS.ballista.cost + 80 && !g.grid[11 * COLS + 19]) {
    CW.placeBuilding(g, 19, 11, 'ballista');
  }
  const pikes = g.roster.pike || 0;
  if (pikes < 8 && g.gold >= 20 * 4) CW.placeUnits(g, 17, 10, 'pike', Math.min(8, 8 - pikes));
  const shields = g.roster.shield || 0;
  if (shields < 6 && g.gold >= 22 * 3) CW.placeUnits(g, 17, 11, 'shield', Math.min(6, 6 - shields));
  let guard = 0;
  while (g.gold > 160 && guard++ < 40) {
    const y = 3 + (guard % 14);
    const r = CW.placeUnits(g, 17, y, 'archer', 1);
    if (!r.ok) break;
  }
}

// A plain defensive line should survive day 1 and preferably the campaign.
{
  const g = CW.createGame({ seed: 7 });
  const t0 = Date.now();
  let daysHeld = 0;
  for (let d = 0; d < 10 && g.phase === 'prep'; d++) {
    reinforce(g);
    const before = g.day;
    const elapsed = runDay(g, 160);
    console.log('day', before + 1, 'sim', elapsed.toFixed(1) + 's', dump(g));
    if (g.phase === 'battle') {
      const left = {};
      for (let i = 0; i < g.units.length; i++) {
        const u = g.units[i];
        if (!u.alive || u.team !== 'enemy') continue;
        const key = u.def.id;
        if (!left[key]) left[key] = [];
        left[key].push(Math.floor(u.x / TILE) + ',' + Math.floor(u.y / TILE) + ' hp' + Math.ceil(u.hp));
      }
      console.log('  still up', JSON.stringify(left));
    }
    if (g.phase === 'lose') break;
    if (g.phase === 'win' || g.day > before) daysHeld = g.phase === 'win' ? 10 : g.day;
  }
  console.log('campaign', dump(g), 'ms', Date.now() - t0);
  assert(daysHeld >= 1 && g.defeat !== 'keep', 'strategy holds day 1 ' + dump(g));
  assert(daysHeld >= 10 && g.phase === 'win', 'strategy clears glory ' + dump(g));
}

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('all checks passed');

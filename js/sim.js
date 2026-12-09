'use strict';

(function (root) {
  const DATA = root.CastleData;
  const TILE = DATA.TILE;
  const COLS = DATA.COLS;
  const ROWS = DATA.ROWS;
  const UNITS = DATA.UNITS;
  const MATERIALS = DATA.MATERIALS;
  const PREP_REFUND = 0.85;
  const BATTLE_REFUND = 0.4;
  const UNIT_CAP = 1600;
  const HASH = 48;
  const DIRS = [[1, 0], [0, 1], [0, -1], [-1, 0]];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function idx(tx, ty) {
    return ty * COLS + tx;
  }

  function inMap(tx, ty) {
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS;
  }

  function dist2(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  function hkey(ix, iy) {
    return Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663);
  }

  function createGame(modeId, opts) {
    if (typeof modeId === 'object') {
      opts = modeId;
      modeId = 'glory';
    }
    opts = opts || {};
    const mode = DATA.MODES[modeId] || DATA.MODES.glory;
    const game = {
      mode: mode,
      days: mode.days,
      rand: mulberry32(opts.seed != null ? opts.seed : (Date.now() % 1000000)),
      grid: new Array(COLS * ROWS).fill(null),
      units: [],
      buildings: [],
      shots: [],
      floaters: [],
      hash: new Map(),
      buf: [],
      seq: 1,
      gold: opts.gold != null ? opts.gold : mode.startGold,
      day: 0,
      phase: 'prep',
      clock: 0,
      schedule: [],
      spawnI: 0,
      lastSpawn: 0,
      clearHold: 0,
      enrage: false,
      defeat: null,
      message: 'Paint a wall, then hire a host. Arthur must live, and so must the keep.',
      slain: 0,
      fallen: 0,
      peakAlly: 0,
      peakFoe: 0,
      liveAlly: 0,
      liveFoe: 0,
      liveMats: 0,
      roster: {},
      built: {},
      flowDirty: true,
      banner: null,
      keep: null
    };
    ensureFlow(game);
    placeKeep(game);
    if (!opts.bare) addStarter(game);
    if (opts.battle) {
      game.phase = 'battle';
      game.schedule = [];
      game.spawnI = 0;
      game.lastSpawn = 9999;
    }
    recount(game);
    return game;
  }

  function ensureFlow(game) {
    const n = COLS * ROWS;
    if (game.flowDist && game.flowDist.length === n) return;
    game.flowDist = new Int16Array(n);
    game.flowDx = new Int8Array(n);
    game.flowDy = new Int8Array(n);
    game.appDist = new Int16Array(n);
    game.appDx = new Int8Array(n);
    game.appDy = new Int8Array(n);
  }

  function placeKeep(game) {
    spawnBuilding(game, 'keep', 31, 9, true);
  }

  function addStarter(game) {
    const x0 = 28;
    const x1 = 34;
    const y0 = 7;
    const y1 = 15;
    for (let y = y0; y <= y1; y++) {
      const left = (y === 10 || y === 11) ? 'woodgate' : 'stone';
      spawnBuilding(game, left, x0, y, true);
      spawnBuilding(game, 'stone', x1, y, true);
    }
    for (let x = x0 + 1; x < x1; x++) {
      spawnBuilding(game, 'stone', x, y0, true);
      spawnBuilding(game, 'stone', x, y1, true);
    }
    const archers = [[29, 8], [29, 12], [29, 13], [29, 14], [30, 8], [30, 12], [30, 13], [30, 14]];
    for (let i = 0; i < archers.length; i++) {
      const p = archers[i];
      spawnUnit(game, 'archer', (p[0] + 0.5) * TILE, (p[1] + 0.5) * TILE, 'ally');
    }
    spawnUnit(game, 'arthur', (30.5) * TILE, (11.5) * TILE, 'ally');
  }

  function canPlay(game) {
    return game.phase === 'prep' || game.phase === 'battle';
  }

  function buildingAt(game, tx, ty) {
    if (!inMap(tx, ty)) return null;
    return game.grid[idx(tx, ty)];
  }

  function solidAt(game, tx, ty) {
    const b = buildingAt(game, tx, ty);
    if (b && b.alive && b.def.solid) return b;
    return null;
  }

  function overlapsSolid(game, x, y, rad) {
    const pts = [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad]];
    for (let i = 0; i < pts.length; i++) {
      const px = x + pts[i][0];
      const py = y + pts[i][1];
      const tx = Math.floor(px / TILE);
      const ty = Math.floor(py / TILE);
      if (!inMap(tx, ty)) return true;
      if (solidAt(game, tx, ty)) return true;
    }
    return false;
  }

  function spawnBuilding(game, id, tx, ty, free) {
    const def = MATERIALS[id];
    if (!def) return null;
    const w = def.w || 1;
    const h = def.h || 1;
    if (tx < 0 || ty < 0 || tx + w > COLS || ty + h > ROWS) return null;
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        if (game.grid[idx(x, y)]) return null;
      }
    }
    if (!free && game.gold < def.cost) return null;
    const b = {
      id: game.seq++,
      def: def,
      tx: tx,
      ty: ty,
      w: w,
      h: h,
      hp: def.hp || 0,
      maxHp: def.hp || 0,
      cd: game.rand() * (def.interval || 1),
      alive: true,
      hitFlash: 0,
      burn: 0,
      spread: 1,
      charges: def.charges || 0
    };
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) game.grid[idx(x, y)] = b;
    }
    game.buildings.push(b);
    game.flowDirty = true;
    if (def.kind === 'keep') game.keep = b;
    if (!free) game.gold -= def.cost;
    return b;
  }

  function placeBuilding(game, tx, ty, id) {
    if (!canPlay(game)) return { ok: false, reason: 'phase' };
    const def = MATERIALS[id];
    if (!def || def.kind === 'keep') return { ok: false, reason: 'bad' };
    const w = def.w || 1;
    const h = def.h || 1;
    if (tx < 0 || ty < 0 || tx + w > COLS || ty + h > ROWS) return { ok: false, reason: 'bounds' };
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        if (game.grid[idx(x, y)]) return { ok: false, reason: 'occupied' };
      }
    }
    if (game.gold < def.cost) return { ok: false, reason: 'gold' };
    const b = spawnBuilding(game, id, tx, ty, false);
    recount(game);
    return { ok: !!b, building: b, reason: b ? 'ok' : 'blocked' };
  }

  function shapeOf(def) {
    if (def.cavalry) return 'triangle';
    if (def.role === 'ranged' || def.role === 'artillery') return 'diamond';
    if (def.role === 'ram' || def.boss) return 'square';
    return 'circle';
  }

  function spawnUnit(game, defId, x, y, team) {
    const def = UNITS[defId];
    if (!def) return null;
    const u = {
      uid: game.seq++,
      def: def,
      team: team || def.team,
      x: x,
      y: y,
      hp: def.hp,
      cd: game.rand() * def.interval,
      think: game.rand() * 0.3,
      anchorX: x,
      anchorY: y,
      target: null,
      bTarget: null,
      alive: true,
      hitFlash: 0,
      swing: 0,
      swingKind: 'hit',
      guard: 0,
      trapId: 0,
      shape: shapeOf(def)
    };
    game.units.push(u);
    return u;
  }

  function livingOf(game, defId) {
    let n = 0;
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (u.alive && u.def.id === defId) n++;
    }
    return n;
  }

  function placeUnits(game, tx, ty, defId, count) {
    if (!canPlay(game)) return { ok: false, reason: 'phase', placed: 0 };
    const def = UNITS[defId];
    if (!def || def.team !== 'ally') return { ok: false, reason: 'bad', placed: 0 };
    if (def.unique && livingOf(game, defId) >= 1) return { ok: false, reason: 'unique', placed: 0 };
    if (def.cost > 0 && game.gold < def.cost) return { ok: false, reason: 'gold', placed: 0 };
    if (game.units.length >= UNIT_CAP) return { ok: false, reason: 'cap', placed: 0 };
    rebuildHash(game);
    let placed = 0;
    const want = Math.max(0, count | 0);
    for (let rad = 0; placed < want && rad < 26; rad++) {
      const tiles = ring(tx, ty, rad);
      for (let t = 0; t < tiles.length && placed < want; t++) {
        const spots = anchors(tiles[t].x, tiles[t].y);
        for (let s = 0; s < spots.length && placed < want; s++) {
          if (game.units.length >= UNIT_CAP) break;
          if (def.unique && placed + livingOf(game, defId) >= 1) break;
          if (def.cost > 0 && game.gold < def.cost) {
            recount(game);
            return { ok: placed > 0, reason: placed ? 'ok' : 'gold', placed: placed };
          }
          const spot = spots[s];
          if (overlapsSolid(game, spot.x, spot.y, def.radius)) continue;
          if (tooClose(game, spot.x, spot.y, 11)) continue;
          const u = spawnUnit(game, defId, spot.x, spot.y, 'ally');
          if (!u) continue;
          if (def.cost > 0) game.gold -= def.cost;
          hashInsert(game, u);
          placed++;
        }
      }
    }
    recount(game);
    if (!placed) return { ok: false, reason: 'blocked', placed: 0 };
    return { ok: true, reason: 'ok', placed: placed };
  }

  function ring(tx, ty, rad) {
    if (rad === 0) return [{ x: tx, y: ty }];
    const out = [];
    for (let i = -rad; i <= rad; i++) {
      out.push({ x: tx + i, y: ty - rad });
      out.push({ x: tx + i, y: ty + rad });
    }
    for (let i = -rad + 1; i <= rad - 1; i++) {
      out.push({ x: tx - rad, y: ty + i });
      out.push({ x: tx + rad, y: ty + i });
    }
    return out;
  }

  function anchors(tx, ty) {
    if (!inMap(tx, ty)) return [];
    const pts = [];
    const fr = [0.28, 0.72];
    for (let a = 0; a < 2; a++) {
      for (let b = 0; b < 2; b++) {
        pts.push({ x: (tx + fr[a]) * TILE, y: (ty + fr[b]) * TILE });
      }
    }
    return pts;
  }

  function tooClose(game, x, y, min) {
    const buf = query(game, x, y, min);
    const min2 = min * min;
    for (let i = 0; i < buf.length; i++) {
      const o = buf[i];
      if (!o.alive) continue;
      if (dist2(o.x, o.y, x, y) < min2) return true;
    }
    return false;
  }

  function refundAmount(game, cost, frac) {
    const rate = game.phase === 'prep' ? PREP_REFUND : BATTLE_REFUND;
    return Math.floor(cost * frac * rate);
  }

  function clearBuilding(game, b) {
    if (!b) return;
    b.alive = false;
    b.hp = 0;
    for (let y = b.ty; y < b.ty + b.h; y++) {
      for (let x = b.tx; x < b.tx + b.w; x++) {
        if (game.grid[idx(x, y)] === b) game.grid[idx(x, y)] = null;
      }
    }
    game.flowDirty = true;
  }

  function buryUnit(game, u) {
    u.alive = false;
    u.hp = 0;
    const i = game.units.indexOf(u);
    if (i >= 0) game.units.splice(i, 1);
  }

  function sellAt(game, px, py) {
    if (!canPlay(game)) return { ok: false, reason: 'phase' };
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    const b = buildingAt(game, tx, ty);
    if (b && b.alive && b.def.kind !== 'keep') {
      let frac = 1;
      if (b.maxHp > 0) frac = Math.max(0, b.hp / b.maxHp);
      else if (b.def.charges) frac = b.charges / b.def.charges;
      const gold = refundAmount(game, b.def.cost, frac);
      clearBuilding(game, b);
      const bi = game.buildings.indexOf(b);
      if (bi >= 0) game.buildings.splice(bi, 1);
      game.gold += gold;
      recount(game);
      return { ok: true, gold: gold, kind: 'building' };
    }
    let best = null;
    let bestD = 22 * 22;
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (!u.alive || u.team !== 'ally' || u.def.hero) continue;
      const d = dist2(u.x, u.y, px, py);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    if (!best) return { ok: false, reason: 'empty' };
    const frac = Math.max(0, best.hp / best.def.hp);
    const gold = best.def.cost > 0 ? refundAmount(game, best.def.cost, frac) : 0;
    buryUnit(game, best);
    game.gold += gold;
    recount(game);
    return { ok: true, gold: gold, kind: 'unit' };
  }

  function repairAt(game, px, py) {
    if (!canPlay(game)) return { ok: false, reason: 'phase' };
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    const b = buildingAt(game, tx, ty);
    if (b && b.alive && b.maxHp > 0 && b.hp < b.maxHp - 0.5 && b.def.kind !== 'trap') {
      const missing = 1 - b.hp / b.maxHp;
      const base = b.def.cost > 0 ? b.def.cost : Math.max(90, Math.round(b.maxHp * 0.08));
      const cost = Math.max(1, Math.ceil(base * missing * 0.55));
      if (game.gold < cost) return { ok: false, reason: 'gold' };
      game.gold -= cost;
      b.hp = b.maxHp;
      b.burn = 0;
      return { ok: true, cost: cost, kind: 'building' };
    }
    let best = null;
    let bestD = 24 * 24;
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (!u.alive || u.team !== 'ally') continue;
      if (u.hp >= u.def.hp - 0.5) continue;
      const d = dist2(u.x, u.y, px, py);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    if (!best) return { ok: false, reason: 'empty' };
    const missing = 1 - best.hp / best.def.hp;
    const cost = Math.max(1, Math.ceil((best.def.cost || 8) * missing * 0.6));
    if (game.gold < cost) return { ok: false, reason: 'gold' };
    game.gold -= cost;
    best.hp = best.def.hp;
    return { ok: true, cost: cost, kind: 'unit' };
  }

  function startDay(game) {
    if (game.phase !== 'prep') return { ok: false };
    const day = game.days[game.day];
    game.phase = 'battle';
    game.clock = 0;
    game.spawnI = 0;
    game.clearHold = 0;
    game.enrage = false;
    game.defeat = null;
    game.schedule = buildSchedule(day);
    game.lastSpawn = game.schedule.length ? game.schedule[game.schedule.length - 1].t : 0;
    game.flowDirty = true;
    game.banner = { text: 'Day ' + (game.day + 1), sub: day.name, t: 2.8 };
    game.message = day.hint;
    return { ok: true };
  }

  function buildSchedule(day) {
    const ev = [];
    for (let g = 0; g < day.groups.length; g++) {
      const group = day.groups[g];
      const delay = group.delay || 0;
      for (let i = 0; i < group.count; i++) {
        ev.push({ t: delay + i * group.every, id: group.id, side: group.side || 'west' });
      }
    }
    ev.sort(function (a, b) { return a.t - b.t; });
    return ev;
  }

  function rebuildFlow(game) {
    ensureFlow(game);
    const dist = game.flowDist;
    const dxa = game.flowDx;
    const dya = game.flowDy;
    const ad = game.appDist;
    const adx = game.appDx;
    const ady = game.appDy;
    dist.fill(-1);
    dxa.fill(0);
    dya.fill(0);
    ad.fill(-1);
    adx.fill(0);
    ady.fill(0);

    const qx = [];
    const qy = [];
    let qh = 0;
    const keep = game.keep;
    if (!keep) {
      game.flowDirty = false;
      return;
    }
    for (let y = keep.ty; y < keep.ty + keep.h; y++) {
      for (let x = keep.tx; x < keep.tx + keep.w; x++) {
        for (let d = 0; d < DIRS.length; d++) {
          const nx = x + DIRS[d][0];
          const ny = y + DIRS[d][1];
          if (!inMap(nx, ny) || solidAt(game, nx, ny)) continue;
          const i = idx(nx, ny);
          if (dist[i] >= 0) continue;
          dist[i] = 0;
          qx.push(nx);
          qy.push(ny);
        }
      }
    }
    while (qh < qx.length) {
      const x = qx[qh];
      const y = qy[qh];
      qh++;
      const base = dist[idx(x, y)];
      for (let d = 0; d < DIRS.length; d++) {
        const nx = x + DIRS[d][0];
        const ny = y + DIRS[d][1];
        if (!inMap(nx, ny) || solidAt(game, nx, ny)) continue;
        const i = idx(nx, ny);
        if (dist[i] >= 0) continue;
        dist[i] = base + 1;
        qx.push(nx);
        qy.push(ny);
      }
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (dist[i] <= 0) continue;
        const want = dist[i] - 1;
        for (let d = 0; d < DIRS.length; d++) {
          const nx = x + DIRS[d][0];
          const ny = y + DIRS[d][1];
          if (!inMap(nx, ny)) continue;
          if (dist[idx(nx, ny)] === want) {
            dxa[i] = DIRS[d][0];
            dya[i] = DIRS[d][1];
            break;
          }
        }
      }
    }

    const ax = [];
    const ay = [];
    let ah = 0;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!solidAt(game, x, y)) continue;
        let touch = false;
        for (let d = 0; d < DIRS.length; d++) {
          const nx = x + DIRS[d][0];
          const ny = y + DIRS[d][1];
          if (inMap(nx, ny) && dist[idx(nx, ny)] >= 0) touch = true;
        }
        if (!touch) continue;
        for (let d = 0; d < DIRS.length; d++) {
          const nx = x + DIRS[d][0];
          const ny = y + DIRS[d][1];
          if (!inMap(nx, ny) || solidAt(game, nx, ny)) continue;
          if (dist[idx(nx, ny)] >= 0) continue;
          const i = idx(nx, ny);
          if (ad[i] >= 0) continue;
          ad[i] = 0;
          ax.push(nx);
          ay.push(ny);
        }
      }
    }
    while (ah < ax.length) {
      const x = ax[ah];
      const y = ay[ah];
      ah++;
      const base = ad[idx(x, y)];
      for (let d = 0; d < DIRS.length; d++) {
        const nx = x + DIRS[d][0];
        const ny = y + DIRS[d][1];
        if (!inMap(nx, ny) || solidAt(game, nx, ny)) continue;
        if (dist[idx(nx, ny)] >= 0) continue;
        const i = idx(nx, ny);
        if (ad[i] >= 0) continue;
        ad[i] = base + 1;
        ax.push(nx);
        ay.push(ny);
      }
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = idx(x, y);
        if (ad[i] <= 0) continue;
        const want = ad[i] - 1;
        for (let d = 0; d < DIRS.length; d++) {
          const nx = x + DIRS[d][0];
          const ny = y + DIRS[d][1];
          if (!inMap(nx, ny)) continue;
          if (ad[idx(nx, ny)] === want) {
            adx[i] = DIRS[d][0];
            ady[i] = DIRS[d][1];
            break;
          }
        }
      }
    }
    game.flowDirty = false;
  }

  function hashInsert(game, u) {
    const ix = Math.floor(u.x / HASH);
    const iy = Math.floor(u.y / HASH);
    const key = hkey(ix, iy);
    let cell = game.hash.get(key);
    if (!cell) {
      cell = [];
      game.hash.set(key, cell);
    }
    cell.push(u);
  }

  function rebuildHash(game) {
    game.hash.forEach(function (cell) { cell.length = 0; });
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (u.alive) hashInsert(game, u);
    }
  }

  function query(game, x, y, r) {
    const buf = game.buf;
    buf.length = 0;
    const x0 = Math.floor((x - r) / HASH);
    const x1 = Math.floor((x + r) / HASH);
    const y0 = Math.floor((y - r) / HASH);
    const y1 = Math.floor((y + r) / HASH);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iy = y0; iy <= y1; iy++) {
        const cell = game.hash.get(hkey(ix, iy));
        if (!cell) continue;
        for (let k = 0; k < cell.length; k++) buf.push(cell[k]);
      }
    }
    return buf;
  }

  function computeDamage(atk, target) {
    const td = target.def;
    const building = !!td.kind;
    let raw = atk.dmg || 0;
    if (!building && atk.antiCav && td.cavalry) raw *= atk.antiCav;
    if (!building && atk.antiArmor && (td.armor || 0) >= 4) raw *= atk.antiArmor;
    let armor = (td.armor || 0) + (target.guard || 0);
    if (atk.pierce != null) armor *= atk.pierce;
    let dealt = raw - armor;
    if (building) {
      if (atk.bonusSiege) dealt = raw * atk.bonusSiege;
      else if (atk.role === 'ranged' || atk.role === 'artillery') dealt = Math.max(0, raw - armor) * 0.22;
      else dealt = Math.max(0, raw - armor) * 0.42;
      if (dealt < 0.25) dealt = 0.25;
    } else if (dealt < 1) {
      dealt = 1;
    }
    return dealt;
  }

  function hurtUnit(game, u, dmg) {
    if (!u || !u.alive || dmg <= 0) return;
    u.hp -= dmg;
    u.hitFlash = 0.08;
    if (u.hp > 0) return;
    u.hp = 0;
    u.alive = false;
    if (u.team === 'enemy') {
      game.slain++;
      const bounty = u.def.bounty || 0;
      game.gold += bounty;
      if (bounty >= 14 && game.floaters.length < 24) {
        game.floaters.push({ x: u.x, y: u.y - 10, text: '+' + bounty, t: 0.9 });
      }
    } else {
      game.fallen++;
      if (u.def.hero) game.defeat = 'arthur';
    }
  }

  function hurtBuilding(game, b, dmg) {
    if (!b || !b.alive || !(b.maxHp > 0) || dmg <= 0) return;
    b.hp -= dmg;
    b.hitFlash = 0.1;
    if (b.hp > 0) return;
    b.hp = 0;
    clearBuilding(game, b);
    if (b.def.kind === 'keep') game.defeat = 'keep';
  }

  function igniteAt(game, x, y, chance) {
    if (!(chance > 0)) return;
    if (chance < 1 && game.rand() > chance) return;
    const b = buildingAt(game, Math.floor(x / TILE), Math.floor(y / TILE));
    if (b && b.alive && b.def.tar) {
      b.burn = Math.max(b.burn || 0, 6);
      if (!b.spread || b.spread > 0.8) b.spread = 0.35;
    }
  }

  function igniteRadius(game, x, y, rad) {
    const x0 = Math.floor((x - rad) / TILE);
    const x1 = Math.floor((x + rad) / TILE);
    const y0 = Math.floor((y - rad) / TILE);
    const y1 = Math.floor((y + rad) / TILE);
    const r2 = rad * rad;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const b = buildingAt(game, tx, ty);
        if (!b || !b.alive || !b.def.tar) continue;
        const cx = (tx + 0.5) * TILE;
        const cy = (ty + 0.5) * TILE;
        if (dist2(cx, cy, x, y) <= r2) {
          b.burn = Math.max(b.burn || 0, 6);
          if (!b.spread || b.spread > 0.8) b.spread = 0.35;
        }
      }
    }
  }

  function fire(game, src, x, y, extra) {
    extra = extra || {};
    if (game.shots.length > 900) return;
    const dx = x - src.x;
    const dy = y - src.y;
    const len = Math.hypot(dx, dy) || 1;
    const aoe = extra.aoe != null ? extra.aoe : (src.def.aoe || 0);
    const speed = extra.speed || src.def.shotSpeed || (aoe ? 240 : 460);
    const target = extra.target || null;
    game.shots.push({
      x: src.x,
      y: src.y,
      vx: dx / len * speed,
      vy: dy / len * speed,
      left: len + (target ? 140 : 24),
      team: src.team,
      attacker: src.def,
      aoe: aoe,
      ignite: src.def.ignite || 0,
      pierce: src.def.shotPierce || 0,
      aim: extra.aim || null,
      target: target,
      hitBuildings: !!extra.hitBuildings,
      kind: aoe ? 'blast' : 'bolt',
      seen: [],
      alive: true
    });
  }

  function explode(game, shot, x, y) {
    const rad = shot.aoe || 0;
    if (rad > 0) {
      const buf = query(game, x, y, rad);
      const n = buf.length;
      const r2 = rad * rad;
      for (let i = 0; i < n; i++) {
        const u = buf[i];
        if (!u.alive || u.team === shot.team) continue;
        const d2 = dist2(u.x, u.y, x, y);
        if (d2 > r2) continue;
        const fall = 1 - Math.sqrt(d2) / rad * 0.65;
        hurtUnit(game, u, computeDamage(shot.attacker, u) * fall);
      }
    }
    if (shot.hitBuildings) {
      for (let i = 0; i < game.buildings.length; i++) {
        const b = game.buildings[i];
        if (!b.alive || !(b.maxHp > 0)) continue;
        const cx = (b.tx + b.w / 2) * TILE;
        const cy = (b.ty + b.h / 2) * TILE;
        const d = Math.hypot(cx - x, cy - y);
        const reach = rad + TILE * 0.45;
        if (d > reach) continue;
        const fall = 1 - d / reach * 0.45;
        hurtBuilding(game, b, computeDamage(shot.attacker, b) * fall);
      }
    }
    if (shot.ignite) igniteRadius(game, x, y, Math.max(rad, TILE * 0.6));
  }

  function updateShot(game, shot, dt) {
    if (!shot.alive) return;
    const sp = Math.hypot(shot.vx, shot.vy) || 1;
    if (shot.kind === 'blast') {
      const step = Math.min(shot.left, sp * dt);
      shot.x += shot.vx / sp * step;
      shot.y += shot.vy / sp * step;
      shot.left -= step;
      if (shot.left <= 0.5) {
        explode(game, shot, shot.x, shot.y);
        shot.alive = false;
      }
      return;
    }
    if (shot.target && shot.target.alive) {
      const dx = shot.target.x - shot.x;
      const dy = shot.target.y - shot.y;
      const len = Math.hypot(dx, dy) || 1;
      const speedNow = Math.hypot(shot.vx, shot.vy) || sp;
      shot.vx = shot.vx * 0.62 + (dx / len * speedNow) * 0.38;
      shot.vy = shot.vy * 0.62 + (dy / len * speedNow) * 0.38;
    }
    const speedNow = Math.hypot(shot.vx, shot.vy) || sp;
    let remain = speedNow * dt;
    while (remain > 0 && shot.alive) {
      const step = Math.min(12, remain, Math.max(shot.left, 0));
      const move = Math.hypot(shot.vx, shot.vy) || 1;
      shot.x += shot.vx / move * step;
      shot.y += shot.vy / move * step;
      shot.left -= step;
      remain -= step;
      const buf = query(game, shot.x, shot.y, 18);
      const n = buf.length;
      for (let i = 0; i < n && shot.alive; i++) {
        const u = buf[i];
        if (!u.alive || u.team === shot.team) continue;
        if (seenHas(shot.seen, u.uid)) continue;
        const hitR = 12 + u.def.radius;
        if (dist2(u.x, u.y, shot.x, shot.y) > hitR * hitR) continue;
        hurtUnit(game, u, computeDamage(shot.attacker, u));
        igniteAt(game, u.x, u.y, shot.ignite);
        shot.seen.push(u.uid);
        if (shot.pierce > 0) shot.pierce--;
        else shot.alive = false;
      }
      if (shot.left <= 0) {
        if (shot.aim && shot.aim.alive) {
          let dmg = computeDamage(shot.attacker, shot.aim);
          if (game.enrage && shot.team === 'enemy') dmg *= 1.45;
          hurtBuilding(game, shot.aim, dmg);
          igniteAt(game, shot.x, shot.y, shot.ignite);
        }
        shot.alive = false;
      }
    }
  }

  function seenHas(arr, uid) {
    for (let i = 0; i < arr.length; i++) if (arr[i] === uid) return true;
    return false;
  }

  function los(game, ax, ay, bx, by) {
    let x0 = Math.floor(ax / TILE);
    let y0 = Math.floor(ay / TILE);
    const x1 = Math.floor(bx / TILE);
    const y1 = Math.floor(by / TILE);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (x0 !== x1 || y0 !== y1) {
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
      if (x0 === x1 && y0 === y1) break;
      if (solidAt(game, x0, y0)) return false;
    }
    return true;
  }

  function nearestFoe(game, u, rad, needLos) {
    const buf = query(game, u.x, u.y, rad);
    const n = buf.length;
    let best = null;
    let bestD = rad * rad;
    for (let i = 0; i < n; i++) {
      const o = buf[i];
      if (!o.alive || o.team === u.team) continue;
      const d = dist2(o.x, o.y, u.x, u.y);
      if (d >= bestD) continue;
      if (needLos && d > 36 * 36 && !los(game, u.x, u.y, o.x, o.y)) continue;
      best = o;
      bestD = d;
    }
    return best;
  }

  function nearestBuilding(game, u) {
    let best = null;
    let bestScore = Infinity;
    const range = u.def.range || 0;
    if (range <= 0) return null;
    const r2 = range * range;
    for (let i = 0; i < game.buildings.length; i++) {
      const b = game.buildings[i];
      if (!b.alive || !(b.maxHp > 0) || !b.def.solid) continue;
      const cx = (b.tx + b.w / 2) * TILE;
      const cy = (b.ty + b.h / 2) * TILE;
      const d = dist2(cx, cy, u.x, u.y);
      if (d > r2) continue;
      // Shoot the stone in front of them. A small bias pulls fire onto towers
      // without every archer on the field picking the same one.
      let score = d;
      if (b.def.kind === 'tower') score *= 0.82;
      if (b.def.kind === 'keep') score += 500 * 500;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
    return best;
  }

  function buildingCenter(b) {
    return { x: (b.tx + b.w / 2) * TILE, y: (b.ty + b.h / 2) * TILE };
  }

  function keepCenter(game) {
    return buildingCenter(game.keep);
  }

  function readSlow(game, u) {
    const b = buildingAt(game, Math.floor(u.x / TILE), Math.floor(u.y / TILE));
    if (!b || !b.alive || !b.def.slow) return 1;
    if (u.def.cavalry && b.def.cavalrySlow) return b.def.cavalrySlow;
    return b.def.slow;
  }

  function tryStep(game, u, nx, ny) {
    if (u.team === 'ally') {
      const leash = u.def.leash || 120;
      if (dist2(nx, ny, u.anchorX, u.anchorY) > leash * leash) return false;
    }
    const block = blocker(game, u, nx, ny);
    if (block) {
      u.target = block;
      u.bTarget = null;
      return false;
    }
    const r = u.def.radius;
    let x = u.x;
    let y = u.y;
    if (!overlapsSolid(game, nx, y, r)) x = nx;
    if (!overlapsSolid(game, x, ny, r)) y = ny;
    if (x === u.x && y === u.y) return false;
    u.x = x;
    u.y = y;
    return true;
  }

  function blocker(game, u, x, y) {
    if (u.def.trample) return null;
    const buf = query(game, x, y, 22);
    const n = buf.length;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      const o = buf[i];
      if (!o.alive || o === u || o.team === u.team) continue;
      const need = u.def.radius + o.def.radius + 4;
      const d = dist2(o.x, o.y, x, y);
      if (d < need * need && d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  }

  function stepToward(game, u, x, y, dt) {
    const dx = x - u.x;
    const dy = y - u.y;
    const len = Math.hypot(dx, dy) || 1;
    let spd = u.def.speed * readSlow(game, u);
    if (game.enrage && u.team === 'enemy') spd *= 1.16;
    const step = Math.min(len, spd * dt);
    return tryStep(game, u, u.x + dx / len * step, u.y + dy / len * step);
  }

  function adjacentSolid(game, tx, ty) {
    let best = null;
    let bestD = Infinity;
    for (let d = 0; d < DIRS.length; d++) {
      const b = solidAt(game, tx + DIRS[d][0], ty + DIRS[d][1]);
      if (!b || !(b.maxHp > 0)) continue;
      const c = buildingCenter(b);
      const dist = dist2(c.x, c.y, (tx + 0.5) * TILE, (ty + 0.5) * TILE);
      if (dist < bestD) {
        bestD = dist;
        best = b;
      }
    }
    return best;
  }

  function meleeBuilding(game, u, b, dt) {
    u.bTarget = b;
    u.target = null;
    if (u.cd > 0) return;
    let dmg = computeDamage(u.def, b);
    if (game.enrage && u.team === 'enemy') dmg *= 1.55;
    hurtBuilding(game, b, dmg);
    if (b.alive && b.def.thorns && u.def.cavalry) hurtUnit(game, u, b.def.thorns);
    u.cd = u.def.interval;
    cueStrike(u, 'hit');
  }

  function followFlow(game, u, dt) {
    let tx = Math.floor(u.x / TILE);
    let ty = Math.floor(u.y / TILE);
    if (!inMap(tx, ty)) {
      u.x = Math.max(10, Math.min(COLS * TILE - 10, u.x));
      u.y = Math.max(10, Math.min(ROWS * TILE - 10, u.y));
      return;
    }
    const i = idx(tx, ty);
    const dist = game.flowDist[i];
    if (dist === 0) {
      meleeBuilding(game, u, game.keep, dt);
      return;
    }
    if (dist > 0) {
      const nx = tx + game.flowDx[i];
      const ny = ty + game.flowDy[i];
      const b = solidAt(game, nx, ny);
      if (b && b.maxHp > 0) {
        meleeBuilding(game, u, b, dt);
        return;
      }
      stepToward(game, u, (nx + 0.5) * TILE, (ny + 0.5) * TILE, dt);
      return;
    }
    const ad = game.appDist[i];
    if (ad === 0) {
      const b = adjacentSolid(game, tx, ty);
      if (b) meleeBuilding(game, u, b, dt);
      else stepToward(game, u, keepCenter(game).x, keepCenter(game).y, dt);
      return;
    }
    if (ad > 0) {
      const nx = tx + game.appDx[i];
      const ny = ty + game.appDy[i];
      const b = solidAt(game, nx, ny);
      if (b && b.maxHp > 0) {
        meleeBuilding(game, u, b, dt);
        return;
      }
      if (game.appDx[i] || game.appDy[i]) {
        stepToward(game, u, (nx + 0.5) * TILE, (ny + 0.5) * TILE, dt);
      } else {
        const wall = adjacentSolid(game, tx, ty);
        if (wall) meleeBuilding(game, u, wall, dt);
      }
      return;
    }
    const wall = adjacentSolid(game, tx, ty);
    if (wall) meleeBuilding(game, u, wall, dt);
    else stepToward(game, u, keepCenter(game).x, keepCenter(game).y, dt);
  }

  function tryShoot(game, u, x, y, extra) {
    if (u.cd > 0 || !(u.def.dmg > 0)) return;
    extra = extra || {};
    if (!extra.aim && !extra.target) extra.target = u.target;
    fire(game, u, x, y, extra);
    u.cd = u.def.interval;
    cueStrike(u, 'shot');
  }

  function tryMelee(game, u, target) {
    if (u.cd > 0) return;
    hurtUnit(game, target, computeDamage(u.def, target));
    u.cd = u.def.interval;
    cueStrike(u, 'hit');
  }

  function cueStrike(u, kind) {
    if (u) {
      u.swing = 0.28;
      u.swingKind = kind;
    }
    const audio = root.CastleAudio;
    if (audio && audio.play) audio.play(kind);
  }

  function reachOf(a, b) {
    return Math.max(a.def.range || 0, a.def.radius + b.def.radius + 4);
  }

  function actHealer(game, u, dt) {
    const buf = query(game, u.x, u.y, u.def.leash || 120);
    const n = buf.length;
    let inRange = null;
    let inScore = 2;
    let far = null;
    let farScore = 2;
    for (let i = 0; i < n; i++) {
      const o = buf[i];
      if (!o.alive || o.team !== 'ally' || o === u) continue;
      const ratio = o.hp / o.def.hp;
      if (ratio >= 0.995) continue;
      if (dist2(o.x, o.y, u.anchorX, u.anchorY) > (u.def.leash || 120) * (u.def.leash || 120)) continue;
      const d2 = dist2(o.x, o.y, u.x, u.y);
      if (d2 <= (u.def.range || 80) * (u.def.range || 80) && ratio < inScore) {
        inRange = o;
        inScore = ratio;
      }
      if (ratio < farScore) {
        far = o;
        farScore = ratio;
      }
    }
    if (inRange && u.cd <= 0) {
      inRange.hp = Math.min(inRange.def.hp, inRange.hp + u.def.heal);
      u.cd = u.def.interval;
    } else if (far && inRange !== far) {
      stepToward(game, u, far.x, far.y, dt);
    } else if (!inRange) {
      if (dist2(u.x, u.y, u.anchorX, u.anchorY) > 16 * 16) stepToward(game, u, u.anchorX, u.anchorY, dt);
    }
  }

  function actArtillery(game, u, dt) {
    const range = u.def.range || 200;
    const threat = nearestFoe(game, u, 70, true);
    if (threat && dist2(u.x, u.y, threat.x, threat.y) <= 70 * 70) {
      tryShoot(game, u, threat.x, threat.y, { hitBuildings: false, aoe: u.def.aoe || 28 });
      return;
    }
    const k = keepCenter(game);
    if (dist2(u.x, u.y, k.x, k.y) <= range * range) {
      tryShoot(game, u, k.x, k.y, { aim: game.keep, hitBuildings: true, aoe: u.def.aoe || 36 });
      return;
    }
    const b = nearestBuilding(game, u);
    if (b) {
      const c = buildingCenter(b);
      if (dist2(u.x, u.y, c.x, c.y) <= range * range) {
        tryShoot(game, u, c.x, c.y, { aim: b, hitBuildings: true, aoe: u.def.aoe || 36 });
        return;
      }
    }
    followFlow(game, u, dt);
  }

  function actUnit(game, u, dt) {
    if (!u.alive) return;
    u.cd -= dt;
    if (u.hitFlash > 0) u.hitFlash -= dt;
    if (u.swing > 0) u.swing = Math.max(0, u.swing - dt);
    const inside = solidAt(game, Math.floor(u.x / TILE), Math.floor(u.y / TILE));
    if (inside && u.team === 'enemy' && inside.maxHp > 0) {
      meleeBuilding(game, u, inside, dt);
      hazard(game, u, dt);
      return;
    }
    if (u.def.role === 'healer') {
      actHealer(game, u, dt);
      hazard(game, u, dt);
      return;
    }
    if (u.team === 'enemy' && u.def.role === 'artillery') {
      actArtillery(game, u, dt);
      hazard(game, u, dt);
      return;
    }

    const ranged = u.def.role === 'ranged';
    let target = u.target && u.target.alive ? u.target : null;
    if (target && u.team === 'ally') {
      const leash = (u.def.leash || 120) + 30;
      if (!ranged && dist2(target.x, target.y, u.anchorX, u.anchorY) > leash * leash) target = null;
    }
    const reach = target ? reachOf(u, target) : 0;
    const engaged = target && dist2(u.x, u.y, target.x, target.y) <= reach * reach;
    u.think -= dt;
    if ((!target || !engaged) && u.think <= 0) {
      u.think = 0.28 + (u.uid % 5) * 0.02;
      if (u.team === 'enemy') {
        if (u.def.role === 'ram') {
          target = nearestFoe(game, u, u.def.aggro || 26, true);
        } else if (ranged) {
          target = nearestFoe(game, u, u.def.range, false);
        } else {
          target = nearestFoe(game, u, u.def.aggro || 78, true);
        }
        u.bTarget = null;
      } else if (ranged) {
        target = nearestFoe(game, u, u.def.range, false);
      } else {
        target = null;
        const leash = u.def.leash || 140;
        const buf = query(game, u.anchorX, u.anchorY, leash);
        const n = buf.length;
        let bestD = Infinity;
        for (let i = 0; i < n; i++) {
          const o = buf[i];
          if (!o.alive || o.team === u.team) continue;
          if (dist2(o.x, o.y, u.anchorX, u.anchorY) > leash * leash) continue;
          const d = dist2(o.x, o.y, u.x, u.y);
          if (d < bestD) {
            bestD = d;
            target = o;
          }
        }
      }
      u.target = target;
    } else {
      u.target = target;
    }

    target = u.target && u.target.alive ? u.target : null;
    if (target) {
      const d2 = dist2(u.x, u.y, target.x, target.y);
      if (ranged) {
        const r2 = u.def.range * u.def.range;
        if (d2 <= r2) tryShoot(game, u, target.x, target.y, {});
        else if (u.team === 'enemy') stepToward(game, u, target.x, target.y, dt);
        else {
          const leash = u.def.leash || 100;
          if (dist2(target.x, target.y, u.anchorX, u.anchorY) <= leash * leash) {
            stepToward(game, u, target.x, target.y, dt);
          } else if (dist2(u.x, u.y, u.anchorX, u.anchorY) > 16 * 16) {
            stepToward(game, u, u.anchorX, u.anchorY, dt);
          }
        }
      } else {
        const rch = reachOf(u, target);
        if (d2 <= rch * rch) tryMelee(game, u, target);
        else stepToward(game, u, target.x, target.y, dt);
      }
    } else if (u.team === 'enemy' && ranged) {
      const b = nearestBuilding(game, u);
      if (b) {
        const c = buildingCenter(b);
        const stand = (u.def.range || 100) * 0.74;
        if (dist2(u.x, u.y, c.x, c.y) <= stand * stand) tryShoot(game, u, c.x, c.y, { aim: b });
        else followFlow(game, u, dt);
      } else {
        followFlow(game, u, dt);
      }
    } else if (u.team === 'enemy') {
      followFlow(game, u, dt);
    } else if (dist2(u.x, u.y, u.anchorX, u.anchorY) > 16 * 16) {
      stepToward(game, u, u.anchorX, u.anchorY, dt);
    }
    hazard(game, u, dt);
  }

  function hazard(game, u, dt) {
    if (!u.alive) return;
    const b = buildingAt(game, Math.floor(u.x / TILE), Math.floor(u.y / TILE));
    if (!b || !b.alive || u.team !== 'enemy') return;
    let hz = 0;
    if (b.def.hazard) {
      hz += b.def.hazard * (u.def.cavalry && b.def.cavalryMul ? b.def.cavalryMul : 1);
    }
    if (b.def.tar && b.burn > 0) hz += 18;
    if (hz) hurtUnit(game, u, hz * dt);
    if (b.def.charges && b.def.spike && u.trapId !== b.id) {
      u.trapId = b.id;
      hurtUnit(game, u, b.def.spike * (u.def.cavalry ? 1.4 : 1));
      b.charges--;
      if (b.charges <= 0) clearBuilding(game, b);
    }
  }

  function applyAuras(game) {
    for (let i = 0; i < game.units.length; i++) game.units[i].guard = 0;
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (!u.alive || !(u.def.aura > 0)) continue;
      const rad = u.def.auraRange || 70;
      const buf = query(game, u.x, u.y, rad);
      const n = buf.length;
      const r2 = rad * rad;
      for (let k = 0; k < n; k++) {
        const o = buf[k];
        if (!o.alive || o.team !== u.team) continue;
        if (dist2(o.x, o.y, u.x, u.y) <= r2) o.guard += u.def.aura;
      }
    }
  }

  function separate(game, dt) {
    const units = game.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.alive) continue;
      const buf = query(game, u.x, u.y, 16);
      let px = 0;
      let py = 0;
      let n = 0;
      for (let k = 0; k < buf.length && n < 8; k++) {
        const o = buf[k];
        if (o === u || !o.alive || o.team !== u.team) continue;
        let dx = u.x - o.x;
        let dy = u.y - o.y;
        let d = Math.hypot(dx, dy);
        const min = u.def.radius + o.def.radius + 2;
        if (d < 0.001) {
          dx = game.rand() - 0.5;
          dy = game.rand() - 0.5;
          d = Math.hypot(dx, dy) || 1;
        }
        if (d >= min) continue;
        const push = (min - d) * 10 * dt;
        px += dx / d * push;
        py += dy / d * push;
        n++;
      }
      if (!n) continue;
      if (px > 5) px = 5;
      else if (px < -5) px = -5;
      if (py > 5) py = 5;
      else if (py < -5) py = -5;
      const nx = u.x + px;
      const ny = u.y + py;
      if (!overlapsSolid(game, nx, u.y, u.def.radius)) u.x = nx;
      if (!overlapsSolid(game, u.x, ny, u.def.radius)) u.y = ny;
      if (u.team === 'ally') {
        const leash = u.def.leash || 120;
        const ddx = u.x - u.anchorX;
        const ddy = u.y - u.anchorY;
        const ld = Math.hypot(ddx, ddy);
        if (ld > leash) {
          u.x = u.anchorX + ddx / ld * leash;
          u.y = u.anchorY + ddy / ld * leash;
        }
      }
    }
  }

  function bestTowerTarget(game, b) {
    const cx = (b.tx + b.w / 2) * TILE;
    const cy = (b.ty + b.h / 2) * TILE;
    const range = b.def.range;
    const buf = query(game, cx, cy, range);
    const n = buf.length;
    let best = null;
    let score = Infinity;
    const r2 = range * range;
    for (let i = 0; i < n; i++) {
      const u = buf[i];
      if (!u.alive || u.team !== 'enemy') continue;
      const d = dist2(u.x, u.y, cx, cy);
      if (d > r2) continue;
      const tx = Math.floor(u.x / TILE);
      const ty = Math.floor(u.y / TILE);
      let fd = 5000;
      if (inMap(tx, ty)) {
        const flow = game.flowDist[idx(tx, ty)];
        if (flow >= 0) fd = flow;
        else {
          const ap = game.appDist[idx(tx, ty)];
          if (ap >= 0) fd = 800 + ap;
        }
      }
      const s = fd - (u.def.threat || 0);
      if (s < score) {
        score = s;
        best = u;
      }
    }
    return best;
  }

  function actBuilding(game, b, dt) {
    if (!b.alive) return;
    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.burn > 0) {
      b.burn -= dt;
      b.spread -= dt;
      if (b.spread <= 0) {
        b.spread = 0.7;
        for (let d = 0; d < DIRS.length; d++) {
          const n = buildingAt(game, b.tx + DIRS[d][0], b.ty + DIRS[d][1]);
          if (n && n.alive && n.def.tar && !(n.burn > 0)) {
            n.burn = 5.5;
            n.spread = 0.45;
          }
        }
      }
    }
    if (!(b.def.range > 0) || !(b.def.dmg > 0)) return;
    b.cd -= dt;
    if (b.cd > 0) return;
    const target = bestTowerTarget(game, b);
    if (!target) return;
    fire(game, {
      x: (b.tx + b.w / 2) * TILE,
      y: (b.ty + b.h / 2) * TILE,
      team: 'ally',
      def: b.def
    }, target.x, target.y, {});
    b.cd = b.def.interval;
    cueStrike(null, 'shot');
  }

  function spawnPoint(game, side) {
    for (let attempt = 0; attempt < 24; attempt++) {
      let x = 0;
      let y = 0;
      // Every approach starts on the outer rim, west of a normal defensive line.
      // North and south still walk around a keep that was never given a full wall.
      if (side === 'north') {
        y = 10 + game.rand() * 16;
        x = 16 + game.rand() * (7.2 * TILE);
      } else if (side === 'south') {
        y = ROWS * TILE - 10 - game.rand() * 16;
        x = 16 + game.rand() * (7.2 * TILE);
      } else {
        x = 10 + game.rand() * 20;
        const mid = ROWS * TILE * 0.5;
        y = game.rand() < 0.62
          ? mid + (game.rand() - 0.5) * TILE * 12
          : 24 + game.rand() * (ROWS * TILE - 48);
      }
      if (!overlapsSolid(game, x, y, 6)) return { x: x, y: y };
    }
    return { x: 18, y: ROWS * TILE * 0.5 };
  }

  function recount(game) {
    const roster = {};
    const built = {};
    let ally = 0;
    let foe = 0;
    let mats = 0;
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (!u.alive) continue;
      if (u.team === 'ally') ally++;
      else foe++;
      roster[u.def.id] = (roster[u.def.id] || 0) + 1;
    }
    for (let i = 0; i < game.buildings.length; i++) {
      const b = game.buildings[i];
      if (!b.alive) continue;
      built[b.def.id] = (built[b.def.id] || 0) + 1;
      if (b.def.kind !== 'keep') mats++;
    }
    game.liveAlly = ally;
    game.liveFoe = foe;
    game.liveMats = mats;
    game.roster = roster;
    game.built = built;
    if (ally > game.peakAlly) game.peakAlly = ally;
    if (foe > game.peakFoe) game.peakFoe = foe;
  }

  function compact(arr) {
    let w = 0;
    for (let i = 0; i < arr.length; i++) if (arr[i].alive) arr[w++] = arr[i];
    arr.length = w;
  }

  function rest(game) {
    for (let i = 0; i < game.units.length; i++) {
      const u = game.units[i];
      if (!u.alive || u.team !== 'ally') continue;
      u.hp = Math.min(u.def.hp, u.hp + (u.def.hp - u.hp) * 0.72);
      u.target = null;
      u.cd = game.rand() * u.def.interval;
      if (!overlapsSolid(game, u.anchorX, u.anchorY, u.def.radius)) {
        u.x = u.anchorX;
        u.y = u.anchorY;
      }
    }
    for (let i = 0; i < game.buildings.length; i++) {
      const b = game.buildings[i];
      if (!b.alive) continue;
      if (b.maxHp > 0) b.hp = Math.min(b.maxHp, b.hp + (b.maxHp - b.hp) * 0.35);
      b.burn = 0;
    }
  }

  function advance(game) {
    const day = game.days[game.day];
    game.gold += day.bonus;
    rest(game);
    const held = game.day + 1;
    if (game.day >= game.days.length - 1) {
      game.phase = 'win';
      game.banner = null;
      game.message = 'Ten dawns held. The host outside the wall is spent.';
      recount(game);
      return;
    }
    game.day++;
    game.phase = 'prep';
    game.enrage = false;
    game.schedule = [];
    game.banner = null;
    game.message = 'Day ' + held + ' held. +' + day.bonus + ' gold. The living catch their breath.';
    recount(game);
  }

  function finishDefeat(game) {
    game.phase = 'lose';
    game.banner = null;
    game.message = game.defeat === 'arthur'
      ? 'Arthur has fallen. The defense breaks with him.'
      : 'The keep has fallen.';
  }

  function tick(game, dt) {
    if (game.phase !== 'battle') return;
    game.clock += dt;
    if (game.banner && game.banner.t > 0) game.banner.t -= dt;

    let spawned = 0;
    while (game.spawnI < game.schedule.length && game.schedule[game.spawnI].t <= game.clock + 1e-4 && spawned < 40) {
      const ev = game.schedule[game.spawnI++];
      if (game.units.length < UNIT_CAP) {
        const p = spawnPoint(game, ev.side);
        spawnUnit(game, ev.id, p.x, p.y, 'enemy');
      }
      spawned++;
    }
    if (game.flowDirty) rebuildFlow(game);

    rebuildHash(game);
    applyAuras(game);

    for (let i = 0; i < game.units.length; i++) {
      if (game.units[i].alive) actUnit(game, game.units[i], dt);
    }

    rebuildHash(game);
    separate(game, dt);
    rebuildHash(game);

    const shotN = game.shots.length;
    for (let i = 0; i < shotN; i++) updateShot(game, game.shots[i], dt);
    for (let i = 0; i < game.buildings.length; i++) actBuilding(game, game.buildings[i], dt);

    let fw = 0;
    for (let i = 0; i < game.floaters.length; i++) {
      const f = game.floaters[i];
      f.t -= dt;
      f.y -= 18 * dt;
      if (f.t > 0) game.floaters[fw++] = f;
    }
    game.floaters.length = fw;

    compact(game.units);
    compact(game.buildings);
    compact(game.shots);
    recount(game);

    if (game.defeat) {
      finishDefeat(game);
      return;
    }
    if (!game.enrage && game.schedule.length && game.clock > game.lastSpawn + 80) {
      game.enrage = true;
      game.banner = { text: 'Desperate assault', sub: 'Kill them. The walls will not hold forever.', t: 3 };
    }
    const spawning = game.spawnI < game.schedule.length;
    if (!spawning && game.liveFoe === 0) game.clearHold += dt;
    else game.clearHold = 0;
    if (game.clearHold > 0.45) advance(game);
  }

  function update(game, dt) {
    if (!game || game.phase !== 'battle') return;
    let left = dt;
    while (left > 1e-5 && game.phase === 'battle') {
      const step = Math.min(1 / 30, left);
      tick(game, step);
      left -= step;
    }
  }

  root.CastleWar = {
    TILE: TILE,
    COLS: COLS,
    ROWS: ROWS,
    UNITS: UNITS,
    MATERIALS: MATERIALS,
    MODES: DATA.MODES,
    DAYS: DATA.DAYS,
    ALLY_ORDER: DATA.ALLY_ORDER,
    ENEMY_ORDER: DATA.ENEMY_ORDER,
    MATERIAL_ORDER: DATA.MATERIAL_ORDER,
    PREP_REFUND: PREP_REFUND,
    BATTLE_REFUND: BATTLE_REFUND,
    createGame: createGame,
    update: update,
    placeBuilding: placeBuilding,
    placeUnits: placeUnits,
    sellAt: sellAt,
    repairAt: repairAt,
    startDay: startDay,
    spawnUnit: spawnUnit,
    rebuildFlow: rebuildFlow,
    recount: recount,
    validateData: DATA.validateData
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

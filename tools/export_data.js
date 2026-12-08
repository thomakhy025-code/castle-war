'use strict';

// data.js is the authored roster. Godot reads data/castle.json.
const fs = require('fs');
const path = require('path');

eval(fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8'));
const d = global.CastleData;
const modes = JSON.parse(JSON.stringify(d.MODES));
modes.glory.days = null;
const out = {
  units: d.UNITS,
  materials: d.MATERIALS,
  allyOrder: d.ALLY_ORDER,
  enemyOrder: d.ENEMY_ORDER,
  materialOrder: d.MATERIAL_ORDER,
  days: d.DAYS,
  modes: modes,
  tile: d.TILE,
  cols: d.COLS,
  rows: d.ROWS
};
const dest = path.join(__dirname, '../data/castle.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out));
console.log('wrote', dest);

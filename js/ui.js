'use strict';

(function (root) {
  const SIDES = { west: 'west', north: 'north', south: 'south' };

  function statLine(def) {
    const bits = [];
    if (def.hp) bits.push('HP ' + def.hp);
    if (def.armor) bits.push('armor ' + def.armor);
    if (def.dmg) bits.push('damage ' + def.dmg);
    if (def.interval && def.dmg) bits.push('every ' + def.interval + 's');
    if (def.range > 30) bits.push('range ' + def.range);
    if (def.speed) bits.push('speed ' + def.speed);
    if (def.bonusSiege) bits.push('siege ×' + def.bonusSiege);
    if (def.antiCav) bits.push('vs horse ×' + def.antiCav);
    if (def.antiArmor) bits.push('vs armor ×' + def.antiArmor);
    if (def.heal) bits.push('heals ' + def.heal);
    if (def.aura) bits.push('aura +' + def.aura + ' armor');
    if (def.cost > 0) bits.push(def.cost + ' gold');
    if (def.squad > 1) bits.push('squad ' + def.squad);
    return bits.join(' · ');
  }

  function create(CW) {
    const ui = {
      CW: CW,
      screen: 'menu',
      game: null,
      tool: { type: 'build', id: 'palisade' },
      mult: 1,
      speed: 1,
      paused: false,
      hover: null,
      painting: false,
      lastKey: '',
      tab: 'hire',
      buttons: [],
      endShown: false
    };

    const menu = document.getElementById('menu');
    const play = document.getElementById('play');
    const canvas = document.getElementById('field');
    const ctx = canvas.getContext('2d');
    canvas.width = CW.COLS * CW.TILE;
    canvas.height = CW.ROWS * CW.TILE;

    document.getElementById('roster-line').textContent =
      CW.ALLY_ORDER.length + ' soldiers · ' +
      CW.ENEMY_ORDER.length + ' foes · ' +
      CW.MATERIAL_ORDER.length + ' defenses';

    const catalog = document.getElementById('catalog');
    const detailName = document.getElementById('detail-name');
    const detailNote = document.getElementById('detail-note');
    const detailStats = document.getElementById('detail-stats');

    function addGroup(label) {
      const h = document.createElement('div');
      h.className = 'group';
      h.textContent = label;
      catalog.appendChild(h);
    }

    function paintMark(canvas, def, css, scale) {
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = css + 'px';
      canvas.style.height = css + 'px';
      canvas.width = Math.round(css * dpr);
      canvas.height = Math.round(css * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, css, css);
      if (def && root.CastleFigures.known(def.id)) {
        root.CastleFigures.draw(ctx, def, css * 0.28, css * 0.64, scale, 1, 0);
      } else if (def && def.color) {
        ctx.fillStyle = def.color;
        ctx.fillRect(css * 0.28, css * 0.28, css * 0.44, css * 0.44);
      }
    }

    function paintPortrait(def) {
      const canvas = document.getElementById('detail-figure');
      if (!def || !root.CastleFigures.known(def.id)) {
        canvas.hidden = true;
        return;
      }
      canvas.hidden = false;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(180 * dpr);
      canvas.height = Math.round(112 * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#7eaf4a';
      ctx.fillRect(0, 0, 180, 112);
      ctx.fillStyle = '#6a9840';
      ctx.fillRect(0, 90, 180, 22);
      root.CastleFigures.draw(ctx, def, 62, 68, 4.6, 1, 0);
    }

    function addTool(kind, id, def) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool';
      btn.dataset.kind = kind;
      btn.dataset.id = id;
      const cost = (kind === 'repair' || kind === 'sell')
        ? ''
        : (def.cost > 0 ? String(def.cost) : (def.unique ? '—' : '0'));
      const mark = document.createElement('canvas');
      mark.className = 'mark';
      const name = document.createElement('span');
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = def.name;
      const zh = document.createElement('span');
      zh.className = 'zh';
      zh.textContent = def.zh || '';
      name.appendChild(nm);
      name.appendChild(zh);
      const costEl = document.createElement('span');
      costEl.className = 'cost';
      costEl.textContent = cost;
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = '0';
      btn.appendChild(mark);
      btn.appendChild(name);
      btn.appendChild(costEl);
      btn.appendChild(badge);
      paintMark(mark, def, 28, 1.85);
      btn.addEventListener('click', function () {
        ui.tool = { type: kind, id: id };
        showDetail(def);
        markTools();
      });
      catalog.appendChild(btn);
      ui.buttons.push({ btn: btn, kind: kind, id: id, def: def, badge: badge });
    }

    function addFoe(def) {
      const row = document.createElement('div');
      row.className = 'tool';
      const mark = document.createElement('canvas');
      mark.className = 'mark';
      const name = document.createElement('span');
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = def.name;
      const zh = document.createElement('span');
      zh.className = 'zh';
      zh.textContent = def.zh || '';
      name.appendChild(nm);
      name.appendChild(zh);
      const costEl = document.createElement('span');
      costEl.className = 'cost';
      costEl.textContent = def.hp + ' hp';
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = ' ';
      row.appendChild(mark);
      row.appendChild(name);
      row.appendChild(costEl);
      row.appendChild(badge);
      paintMark(mark, def, 28, 1.85);
      row.addEventListener('click', function () { showDetail(def); });
      catalog.appendChild(row);
    }

    function buildCatalog() {
      catalog.innerHTML = '';
      ui.buttons = [];
      if (ui.tab === 'hire') {
        let group = '';
        CW.ALLY_ORDER.forEach(function (id) {
          const def = CW.UNITS[id];
          if (def.group !== group) {
            group = def.group;
            addGroup(group);
          }
          addTool('unit', id, def);
        });
      } else if (ui.tab === 'defend') {
        let group = '';
        CW.MATERIAL_ORDER.forEach(function (id) {
          const def = CW.MATERIALS[id];
          if (def.group !== group) {
            group = def.group;
            addGroup(group);
          }
          addTool('build', id, def);
        });
        addGroup('Orders');
        addOrder('repair', 'Repair', '修補', '#d7b15a');
        addOrder('sell', 'Sell', '賣出', '#c47a5a');
      } else {
        let group = '';
        CW.ENEMY_ORDER.forEach(function (id) {
          const def = CW.UNITS[id];
          if (def.group !== group) {
            group = def.group;
            addGroup(group);
          }
          addFoe(def);
        });
      }
      markTools();
    }

    function addOrder(id, name, zh, color) {
      const def = {
        name: name,
        zh: zh,
        color: color,
        note: id === 'repair'
          ? 'Spend gold to restore a damaged wall, tower, or soldier. The keep can be repaired too.'
          : 'Sell a defense or dismiss a soldier. Prep refunds most of the price. Battle refunds less. Arthur stays.'
      };
      addTool(id, id, def);
    }

    function showDetail(def) {
      detailName.textContent = def.name + '  ' + (def.zh || '');
      detailNote.textContent = def.note || '';
      detailStats.textContent = statLine(def);
      paintPortrait(def);
    }

    function markTools() {
      ui.buttons.forEach(function (entry) {
        const on = ui.tool && entry.kind === ui.tool.type && entry.id === ui.tool.id;
        entry.btn.classList.toggle('on', !!on);
      });
    }

    function toast(text) {
      const el = document.getElementById('hint');
      el.dataset.toast = text;
      el.textContent = text;
      clearTimeout(ui.toastTimer);
      ui.toastTimer = setTimeout(function () {
        delete el.dataset.toast;
        writeHint();
      }, 1400);
    }

    function writeHint() {
      const el = document.getElementById('hint');
      if (el.dataset.toast || !ui.game) return;
      const day = ui.game.days[ui.game.day];
      el.textContent = 'Day ' + (ui.game.day + 1) + ' · ' + day.name + '. ' + day.hint;
    }

    function writePreview() {
      const box = document.getElementById('preview');
      if (!ui.game) return;
      const day = ui.game.days[ui.game.day];
      box.innerHTML = '';
      day.groups.forEach(function (g) {
        const def = CW.UNITS[g.id];
        const row = document.createElement('div');
        row.className = 'wave';
        const left = document.createElement('span');
        const mark = document.createElement('canvas');
        mark.className = 'mark';
        paintMark(mark, def, 22, 1.45);
        left.appendChild(mark);
        left.appendChild(document.createTextNode(g.count + ' ' + def.name + ' ' + def.zh));
        const right = document.createElement('span');
        right.textContent = (SIDES[g.side] || g.side) + (g.delay ? ' +' + g.delay + 's' : '');
        row.appendChild(left);
        row.appendChild(right);
        box.appendChild(row);
      });
    }

    function point(e) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      return { x: x, y: y, tx: Math.floor(x / CW.TILE), ty: Math.floor(y / CW.TILE) };
    }

    function applyTool(p, fromDown) {
      const game = ui.game;
      if (!game || (game.phase !== 'prep' && game.phase !== 'battle')) return;
      const key = p.tx + ',' + p.ty;
      const tool = ui.tool;
      if (!fromDown && tool.type === 'build' && key === ui.lastKey) return;
      if (!fromDown && tool.type !== 'build') return;
      ui.lastKey = key;
      if (tool.type === 'build') {
        const result = CW.placeBuilding(game, p.tx, p.ty, tool.id);
        if (!result.ok && result.reason === 'gold') toast('Not enough gold.');
      } else if (tool.type === 'unit') {
        const def = CW.UNITS[tool.id];
        const count = Math.max(1, (def.squad || 1) * ui.mult);
        const result = CW.placeUnits(game, p.tx, p.ty, tool.id, count);
        if (!result.ok && result.reason === 'gold') toast('Not enough gold.');
        else if (!result.ok && result.reason === 'unique') toast('Arthur is already on the field.');
        else if (!result.ok && result.reason === 'cap') toast('The field is full.');
        else if (result.placed) toast('Hired ' + result.placed + ' ' + def.name + (result.placed === 1 ? '' : 's') + '.');
      } else if (tool.type === 'sell') {
        const result = CW.sellAt(game, p.x, p.y);
        if (result.ok) toast('Sold for ' + result.gold + ' gold.');
      } else if (tool.type === 'repair') {
        const result = CW.repairAt(game, p.x, p.y);
        if (result.ok) toast('Repaired for ' + result.cost + ' gold.');
        else if (result.reason === 'gold') toast('Not enough gold.');
      }
    }

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('pointerdown', function (e) {
      if (!ui.game) return;
      if (e.button === 2) {
        const p = point(e);
        const result = CW.sellAt(ui.game, p.x, p.y);
        if (result.ok) toast('Sold for ' + result.gold + ' gold.');
        return;
      }
      if (e.button !== 0) return;
      ui.painting = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events have no pointer lock */ }
      applyTool(point(e), true);
    });
    canvas.addEventListener('pointermove', function (e) {
      ui.hover = point(e);
      if (ui.painting && (e.buttons & 1)) applyTool(ui.hover, false);
    });
    canvas.addEventListener('pointerup', function () { ui.painting = false; ui.lastKey = ''; });
    canvas.addEventListener('pointerleave', function () { ui.hover = null; });

    document.getElementById('play-glory').addEventListener('click', function () { ui.startGame(); });
    document.getElementById('btn-menu').addEventListener('click', function () { ui.showMenu(); });
    document.getElementById('btn-start').addEventListener('click', function () { ui.beginDay(); });
    document.getElementById('btn-pause').addEventListener('click', function () {
      if (ui.game && ui.game.phase === 'battle') ui.paused = !ui.paused;
    });
    document.getElementById('end-again').addEventListener('click', function () { ui.startGame(); });
    document.getElementById('end-menu').addEventListener('click', function () { ui.showMenu(); });

    document.querySelectorAll('[data-speed]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.speed = Number(btn.dataset.speed);
        ui.paused = false;
      });
    });
    document.querySelectorAll('[data-mult]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.mult = Number(btn.dataset.mult);
        document.querySelectorAll('[data-mult]').forEach(function (other) {
          other.classList.toggle('on', other === btn);
        });
      });
    });
    document.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.tab = btn.dataset.tab;
        document.querySelectorAll('[data-tab]').forEach(function (other) {
          other.classList.toggle('on', other === btn);
        });
        buildCatalog();
      });
    });

    window.addEventListener('keydown', function (e) {
      if (!ui.game || ui.screen !== 'play') return;
      if (e.target && e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (ui.game.phase === 'prep') ui.beginDay();
        else if (ui.game.phase === 'battle' && e.code === 'Space') ui.paused = !ui.paused;
      } else if (e.code === 'Digit1') ui.speed = 1;
      else if (e.code === 'Digit2') ui.speed = 2;
      else if (e.code === 'Digit3') ui.speed = 3;
    });

    ui.startGame = function () {
      ui.game = CW.createGame('glory');
      ui.paused = false;
      ui.speed = 1;
      ui.endShown = false;
      ui.screen = 'play';
      document.getElementById('end').classList.add('hidden');
      menu.classList.add('hidden');
      play.classList.remove('hidden');
      showDetail(CW.MATERIALS.palisade);
      ui.tool = { type: 'build', id: 'palisade' };
      buildCatalog();
      writeHint();
      writePreview();
    };

    ui.showMenu = function () {
      ui.screen = 'menu';
      ui.game = null;
      play.classList.add('hidden');
      document.getElementById('end').classList.add('hidden');
      menu.classList.remove('hidden');
    };

    ui.beginDay = function () {
      if (!ui.game || ui.game.phase !== 'prep') return;
      CW.startDay(ui.game);
      ui.paused = false;
      writeHint();
    };

    function syncEnd() {
      const game = ui.game;
      if (!game || ui.endShown) return;
      if (game.phase !== 'win' && game.phase !== 'lose') return;
      ui.endShown = true;
      const held = game.phase === 'win' ? game.days.length : game.day;
      document.getElementById('end-title').textContent = game.phase === 'win'
        ? 'The siege breaks'
        : 'The defense fails';
      document.getElementById('end-copy').textContent = game.message;
      document.getElementById('end-stats').innerHTML =
        '<li>' + (game.phase === 'win' ? 'Held all 10 days' : 'Fell on day ' + (game.day + 1) + ' · ' + held + ' held') + '</li>' +
        '<li>' + game.slain + ' attackers slain</li>' +
        '<li>' + game.fallen + ' defenders fallen · ' + game.liveAlly + ' still standing</li>' +
        '<li>Largest host: ' + game.peakAlly + ' defenders, ' + game.peakFoe + ' attackers</li>' +
        '<li>' + game.gold + ' gold left</li>';
      document.getElementById('end').classList.remove('hidden');
    }

    ui.frame = function (dt) {
      if (ui.screen !== 'play' || !ui.game) return;
      if (ui.game.phase === 'battle' && !ui.paused && !document.hidden) {
        CW.update(ui.game, dt * ui.speed);
      }
      root.CastleRender.draw(ctx, ui.game, {
        hover: ui.hover,
        tool: ui.tool,
        paused: ui.paused
      });
      const game = ui.game;
      document.getElementById('hud-day').textContent = (game.day + 1) + '/' + game.days.length;
      document.getElementById('hud-gold').textContent = String(game.gold);
      document.getElementById('hud-keep').textContent = game.keep ? String(Math.ceil(game.keep.hp)) : '0';
      document.getElementById('hud-ally').textContent = String(game.liveAlly);
      document.getElementById('hud-foe').textContent = String(game.liveFoe);
      document.getElementById('hud-mats').textContent = String(game.liveMats);
      const start = document.getElementById('btn-start');
      start.disabled = game.phase !== 'prep';
      start.textContent = game.phase === 'prep' ? 'Start day' : (game.phase === 'battle' ? 'Fighting' : 'Done');
      const pause = document.getElementById('btn-pause');
      pause.disabled = game.phase !== 'battle';
      pause.classList.toggle('on', ui.paused && game.phase === 'battle');
      pause.textContent = ui.paused ? 'Resume' : 'Pause';
      document.querySelectorAll('[data-speed]').forEach(function (btn) {
        btn.classList.toggle('on', Number(btn.dataset.speed) === ui.speed);
      });
      ui.buttons.forEach(function (entry) {
        if (entry.kind === 'repair' || entry.kind === 'sell') {
          entry.badge.textContent = '';
        } else if (entry.kind === 'unit') {
          entry.badge.textContent = String(game.roster[entry.id] || 0);
          entry.btn.classList.toggle('poor', entry.def.cost > 0 && game.gold < entry.def.cost);
        } else if (entry.kind === 'build') {
          entry.badge.textContent = String(game.built[entry.id] || 0);
          entry.btn.classList.toggle('poor', game.gold < entry.def.cost);
        }
      });
      if (!document.getElementById('hint').dataset.toast) writeHint();
      if (game.phase === 'prep' && ui.previewDay !== game.day) {
        ui.previewDay = game.day;
        writePreview();
      }
      syncEnd();
    };

    buildCatalog();
    showDetail(CW.MATERIALS.palisade);
    return ui;
  }

  root.CastleUI = { create: create };
})(typeof globalThis !== 'undefined' ? globalThis : this);

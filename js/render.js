'use strict';

(function (root) {
  const TILE = root.CastleWar.TILE;
  const COLS = root.CastleWar.COLS;
  const ROWS = root.CastleWar.ROWS;

  function addToken(ctx, u) {
    const r = u.def.radius + (u.def.hero ? 3 : 0) + (u.def.boss ? 4 : 0);
    const x = u.x;
    const y = u.y;
    if (u.shape === 'diamond') {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
    } else if (u.shape === 'triangle') {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y + r * 0.85);
      ctx.lineTo(x - r, y + r * 0.85);
      ctx.closePath();
    } else if (u.shape === 'square') {
      ctx.rect(x - r, y - r, r * 2, r * 2);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }

  function drawBuildings(ctx, game) {
    for (let i = 0; i < game.buildings.length; i++) {
      const b = game.buildings[i];
      if (!b.alive) continue;
      const x = b.tx * TILE;
      const y = b.ty * TILE;
      const w = b.w * TILE;
      const h = b.h * TILE;
      const def = b.def;
      if (def.kind === 'keep') {
        ctx.fillStyle = '#6d5840';
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
        ctx.fillStyle = def.color;
        ctx.fillRect(x + 8, y + 10, w - 16, h - 16);
        ctx.fillStyle = '#8d7352';
        for (let c = 0; c < 3; c++) ctx.fillRect(x + 10 + c * 26, y + 4, 16, 10);
        ctx.fillStyle = '#f3e6cf';
        ctx.font = '600 14px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('KEEP', x + w / 2, y + h / 2 + 4);
        const frac = b.hp / b.maxHp;
        ctx.fillStyle = '#1a120e';
        ctx.fillRect(x + 10, y + h - 14, w - 20, 6);
        ctx.fillStyle = frac > 0.4 ? '#d7b15a' : '#c4473a';
        ctx.fillRect(x + 10, y + h - 14, (w - 20) * Math.max(0, frac), 6);
        continue;
      }
      if (def.tar) {
        ctx.fillStyle = b.burn > 0 ? '#c45520' : def.color;
        ctx.beginPath();
        ctx.ellipse(x + TILE / 2, y + TILE / 2, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        if (b.burn > 0) {
          ctx.fillStyle = 'rgba(255, 210, 80, 0.85)';
          ctx.fillRect(x + 12, y + 8, 3, 8);
          ctx.fillRect(x + 18, y + 6, 3, 10);
        }
        continue;
      }
      if (def.id === 'spikes' || def.id === 'caltrops') {
        ctx.fillStyle = def.color;
        ctx.beginPath();
        for (let s = 0; s < 3; s++) {
          const sx = x + 6 + s * 8;
          ctx.moveTo(sx, y + 22);
          ctx.lineTo(sx + 4, y + 8);
          ctx.lineTo(sx + 8, y + 22);
        }
        ctx.fill();
        continue;
      }
      ctx.fillStyle = def.color;
      ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      if (def.kind === 'gate') {
        ctx.fillStyle = '#1b1612';
        ctx.beginPath();
        ctx.arc(x + TILE / 2, y + TILE / 2 + 2, 7, Math.PI, 0);
        ctx.fill();
      } else if (def.kind === 'tower') {
        ctx.fillStyle = '#241c16';
        ctx.fillRect(x + 11, y + 6, TILE - 22, 8);
        ctx.fillStyle = '#f0e2c4';
        ctx.fillRect(x + TILE / 2 - 1, y + 4, 2, 8);
      } else if (def.kind === 'wall' || def.id === 'stakes' || def.id === 'barricade') {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
      }
      if (b.maxHp > 0 && b.hp < b.maxHp - 0.5) {
        const frac = Math.max(0, b.hp / b.maxHp);
        ctx.fillStyle = '#1a120e';
        ctx.fillRect(x + 3, y + TILE - 5, TILE - 6, 3);
        ctx.fillStyle = frac > 0.35 ? '#d7b15a' : '#c4473a';
        ctx.fillRect(x + 3, y + TILE - 5, (TILE - 6) * frac, 3);
      }
      if (b.hitFlash > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      }
    }
  }

  function drawUnits(ctx, units) {
    const buckets = Object.create(null);
    const flashes = [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.alive) continue;
      const key = u.shape + '|' + u.def.color + '|' + u.team;
      let list = buckets[key];
      if (!list) buckets[key] = list = [];
      list.push(u);
      if (u.hitFlash > 0) flashes.push(u);
    }
    const keys = Object.keys(buckets);
    for (let k = 0; k < keys.length; k++) {
      const list = buckets[keys[k]];
      const sample = list[0];
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) addToken(ctx, list[i]);
      ctx.fillStyle = sample.def.color;
      ctx.fill();
      ctx.lineWidth = sample.def.hero || sample.def.boss ? 2 : 1;
      ctx.strokeStyle = sample.team === 'ally' ? '#e7f2ff' : '#4a120e';
      ctx.stroke();
    }
    if (flashes.length) {
      ctx.beginPath();
      for (let i = 0; i < flashes.length; i++) addToken(ctx, flashes[i]);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fill();
    }
  }

  function drawShots(ctx, shots) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (!s.alive) continue;
      if (s.kind === 'blast') {
        ctx.fillStyle = s.team === 'ally' ? '#f0d78c' : '#e07a3a';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sp = Math.hypot(s.vx, s.vy) || 1;
        ctx.strokeStyle = s.team === 'ally' ? '#f7f1d4' : '#ffb089';
        ctx.lineWidth = s.pierce > 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx / sp * 10, s.y - s.vy / sp * 10);
        ctx.stroke();
      }
    }
  }

  function draw(ctx, game, view) {
    const w = COLS * TILE;
    const h = ROWS * TILE;
    for (let ty = 0; ty < ROWS; ty++) {
      for (let tx = 0; tx < COLS; tx++) {
        const edge = tx < 8 || ty === 0 || ty === ROWS - 1;
        const n = (tx * 13 + ty * 7) % 5;
        let color = n === 0 ? '#3e4b34' : '#364232';
        if (edge && tx < 8) color = n % 2 ? '#4a342c' : '#433028';
        ctx.fillStyle = color;
        ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let tx = 0; tx <= COLS; tx++) {
      ctx.moveTo(tx * TILE + 0.5, 0);
      ctx.lineTo(tx * TILE + 0.5, h);
    }
    for (let ty = 0; ty <= ROWS; ty++) {
      ctx.moveTo(0, ty * TILE + 0.5);
      ctx.lineTo(w, ty * TILE + 0.5);
    }
    ctx.stroke();

    drawBuildings(ctx, game);
    drawUnits(ctx, game.units);
    drawShots(ctx, game.shots);

    if (view && view.hover && game.phase !== 'win' && game.phase !== 'lose') {
      const tx = view.hover.tx;
      const ty = view.hover.ty;
      if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) {
        const hoverX = tx * TILE;
        const hoverY = ty * TILE;
        ctx.strokeStyle = '#e6c36a';
        ctx.lineWidth = 2;
        ctx.strokeRect(hoverX + 1, hoverY + 1, TILE - 2, TILE - 2);
        const tool = view.tool;
        if (tool && tool.type === 'build') {
          const def = root.CastleWar.MATERIALS[tool.id];
          if (def && def.range > 0) {
            ctx.beginPath();
            ctx.arc(hoverX + TILE / 2, hoverY + TILE / 2, def.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(230, 195, 106, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        } else if (tool && tool.type === 'unit') {
          const def = root.CastleWar.UNITS[tool.id];
          if (def && def.range > 40) {
            ctx.beginPath();
            ctx.arc(hoverX + TILE / 2, hoverY + TILE / 2, def.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(158, 199, 234, 0.35)';
            ctx.stroke();
          }
        }
      }
    }

    for (let i = 0; i < game.floaters.length; i++) {
      const f = game.floaters[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.t));
      ctx.fillStyle = '#f0d78c';
      ctx.font = '700 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    if (game.banner && game.banner.t > 0) {
      ctx.globalAlpha = Math.max(0, Math.min(1, game.banner.t));
      ctx.fillStyle = 'rgba(16, 12, 9, 0.72)';
      ctx.fillRect(w / 2 - 230, 16, 460, 62);
      ctx.fillStyle = '#f3e6cf';
      ctx.font = '600 26px Georgia, Times New Roman, serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.banner.text, w / 2, 46);
      ctx.fillStyle = '#e6c36a';
      ctx.font = '14px Segoe UI, Microsoft JhengHei, sans-serif';
      ctx.fillText(game.banner.sub, w / 2, 66);
      ctx.globalAlpha = 1;
    }

    if (view && view.paused && game.phase === 'battle') {
      ctx.fillStyle = 'rgba(16,12,9,0.8)';
      ctx.fillRect(12, h - 36, 92, 24);
      ctx.fillStyle = '#f3e6cf';
      ctx.font = '600 13px Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Paused', 24, h - 19);
    }

    ctx.fillStyle = 'rgba(243, 230, 207, 0.55)';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('approach', 8, 14);
  }

  root.CastleRender = { draw: draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);

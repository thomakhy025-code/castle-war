'use strict';

(function (root) {
  const TILE = root.CastleWar.TILE;
  const COLS = root.CastleWar.COLS;
  const ROWS = root.CastleWar.ROWS;

  function tileIndex(game) {
    const map = Object.create(null);
    for (let i = 0; i < game.buildings.length; i++) {
      const b = game.buildings[i];
      if (!b.alive) continue;
      for (let dy = 0; dy < b.h; dy++) {
        for (let dx = 0; dx < b.w; dx++) map[(b.tx + dx) + ',' + (b.ty + dy)] = b;
      }
    }
    return map;
  }

  function linked(map, b) {
    function solid(tx, ty) {
      const o = map[tx + ',' + ty];
      if (!o) return false;
      const k = o.def.kind;
      return k === 'wall' || k === 'gate' || k === 'keep' || k === 'tower';
    }
    return {
      N: solid(b.tx, b.ty - 1),
      S: solid(b.tx, b.ty + 1),
      W: solid(b.tx - 1, b.ty),
      E: solid(b.tx + 1, b.ty)
    };
  }

  function merlons(ctx, x, y, links, color) {
    ctx.fillStyle = color;
    if (!links.N) {
      ctx.fillRect(x + 1, y - 2, 7, 7);
      ctx.fillRect(x + 12, y - 2, 7, 7);
      ctx.fillRect(x + 22, y - 2, 7, 7);
    }
    if (!links.S) {
      ctx.fillRect(x + 1, y + TILE - 5, 7, 7);
      ctx.fillRect(x + 12, y + TILE - 5, 7, 7);
      ctx.fillRect(x + 22, y + TILE - 5, 7, 7);
    }
    if (!links.W) {
      ctx.fillRect(x - 2, y + 4, 7, 7);
      ctx.fillRect(x - 2, y + 16, 7, 7);
    }
    if (!links.E) {
      ctx.fillRect(x + TILE - 5, y + 4, 7, 7);
      ctx.fillRect(x + TILE - 5, y + 16, 7, 7);
    }
  }

  function drawPalisade(ctx, x, y) {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x, y + 4, TILE, TILE - 8);
    for (let i = 0; i < 5; i++) {
      const lx = x + 2 + i * 5.5;
      ctx.fillStyle = i % 2 ? '#c48448' : '#8d5a2e';
      ctx.beginPath();
      ctx.moveTo(lx, y + TILE - 4);
      ctx.lineTo(lx, y + 8);
      ctx.lineTo(lx + 2.2, y + 3);
      ctx.lineTo(lx + 4.4, y + 8);
      ctx.lineTo(lx + 4.4, y + TILE - 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,236,200,0.28)';
      ctx.fillRect(lx + 1, y + 11, 1.2, 10);
    }
    ctx.strokeStyle = '#e6d2a8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 15);
    ctx.lineTo(x + TILE - 1, y + 15);
    ctx.stroke();
  }

  function drawStone(ctx, x, y, links, iron) {
    ctx.fillStyle = iron ? '#3a424a' : '#6d767c';
    ctx.fillRect(x, y + 6, TILE, TILE - 4);
    ctx.fillStyle = iron ? '#8e99a4' : '#e7eef2';
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 12);
    ctx.fillStyle = iron ? '#2c333a' : '#566066';
    ctx.fillRect(x, y + TILE - 6, TILE, 8);
    merlons(ctx, x, y, links, iron ? '#d5dde4' : '#f7f8f6');
    ctx.fillStyle = iron ? 'rgba(255,255,255,0.35)' : 'rgba(90,98,104,0.28)';
    ctx.fillRect(x + 8, y + 9, 7, 5);
    ctx.fillRect(x + 17, y + 14, 7, 5);
  }

  function drawGate(ctx, x, y, iron) {
    ctx.fillStyle = iron ? '#5c6770' : '#8d6b3c';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = iron ? '#2c241c' : '#6b4428';
    ctx.fillRect(x + 5, y + 7, 9, 19);
    ctx.fillRect(x + 16, y + 7, 9, 19);
    ctx.fillStyle = iron ? '#c5ccd4' : '#e6d2a8';
    ctx.fillRect(x + 5, y + 15, 20, 2);
    ctx.fillRect(x + 13, y + 10, 4, 12);
    ctx.fillStyle = '#d7dee4';
    ctx.beginPath();
    ctx.arc(x + 8, y + 18, 1.1, 0, Math.PI * 2);
    ctx.arc(x + 22, y + 18, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTower(ctx, x, y, id) {
    const wood = id === 'watch';
    const magic = id === 'spire';
    ctx.fillStyle = 'rgba(40,30,10,0.22)';
    ctx.beginPath();
    ctx.ellipse(x + TILE / 2, y + TILE - 3, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = wood ? '#6b4428' : magic ? '#4a3c68' : '#66727a';
    ctx.fillRect(x + 5, y + 7, TILE - 10, TILE - 11);
    ctx.fillStyle = wood ? '#c4925a' : magic ? '#8d74b4' : '#d7dee3';
    ctx.fillRect(x + 7, y + 9, TILE - 14, TILE - 16);
    ctx.fillStyle = wood ? '#4e3018' : magic ? '#2e2448' : '#3e474e';
    ctx.fillRect(x + 4, y + 4, 6, 5);
    ctx.fillRect(x + 12, y + 3, 6, 5);
    ctx.fillRect(x + 20, y + 4, 6, 5);
    if (id === 'ballista') {
      ctx.strokeStyle = '#6b432c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 18);
      ctx.lineTo(x + 22, y + 12);
      ctx.moveTo(x + 15, y + 10);
      ctx.lineTo(x + 15, y + 20);
      ctx.stroke();
    } else if (id === 'catapult') {
      ctx.strokeStyle = '#6b432c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 18);
      ctx.lineTo(x + 22, y + 8);
      ctx.stroke();
      ctx.fillStyle = '#c8c2b4';
      ctx.beginPath();
      ctx.arc(x + 22, y + 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (magic) {
      ctx.fillStyle = '#9ad7ff';
      ctx.beginPath();
      ctx.arc(x + TILE / 2, y + 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'crossbowtower') {
      ctx.strokeStyle = '#241c16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 14);
      ctx.lineTo(x + 22, y + 14);
      ctx.moveTo(x + 14, y + 10);
      ctx.lineTo(x + 14, y + 18);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#6b4428';
      ctx.fillRect(x + TILE / 2 - 0.6, y + 6, 1.4, 8);
      ctx.fillStyle = '#c4473a';
      ctx.beginPath();
      ctx.moveTo(x + TILE / 2, y + 6);
      ctx.lineTo(x + TILE / 2 + 6, y + 8);
      ctx.lineTo(x + TILE / 2, y + 10);
      ctx.fill();
    }
  }

  function drawKeep(ctx, b) {
    const x = b.tx * TILE;
    const y = b.ty * TILE;
    const w = b.w * TILE;
    const h = b.h * TILE;
    ctx.fillStyle = '#5e686e';
    ctx.fillRect(x, y + 6, w, h - 2);
    ctx.fillStyle = '#e4ecef';
    ctx.fillRect(x + 6, y + 4, w - 12, 10);
    ctx.fillStyle = '#d9c7a4';
    ctx.fillRect(x + 8, y + 14, w - 16, h - 22);
    ctx.fillStyle = '#f7f8f6';
    for (let i = 0; i < 8; i++) ctx.fillRect(x + 4 + i * 11, y - 1, 7, 8);
    for (let i = 0; i < 8; i++) ctx.fillRect(x + 4 + i * 11, y + h - 8, 7, 8);
    ctx.fillStyle = '#8d3a32';
    ctx.beginPath();
    ctx.moveTo(x + 24, y + 48);
    ctx.lineTo(x + w / 2, y + 18);
    ctx.lineTo(x + w - 24, y + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c45a48';
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 18);
    ctx.lineTo(x + w - 24, y + 48);
    ctx.lineTo(x + w - 30, y + 54);
    ctx.lineTo(x + w / 2, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f0d78c';
    ctx.fillRect(x + w / 2 - 8, y + 50, 16, 22);
    ctx.fillStyle = '#6b4428';
    ctx.fillRect(x + w / 2 - 3, y + 58, 6, 14);
    ctx.fillStyle = '#6b4428';
    ctx.fillRect(x + w / 2 - 1, y + 10, 2, 12);
    ctx.fillStyle = '#c4473a';
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 10);
    ctx.lineTo(x + w / 2 + 12, y + 14);
    ctx.lineTo(x + w / 2, y + 18);
    ctx.fill();
    const frac = b.hp / b.maxHp;
    ctx.fillStyle = '#1a120e';
    ctx.fillRect(x + 14, y + h - 16, w - 28, 5);
    ctx.fillStyle = frac > 0.4 ? '#d7b15a' : '#c4473a';
    ctx.fillRect(x + 14, y + h - 16, (w - 28) * Math.max(0, frac), 5);
  }

  function drawDamage(ctx, b, x, y) {
    if (b.maxHp > 0 && b.hp < b.maxHp - 0.5 && b.def.kind !== 'keep') {
      const frac = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = '#1a120e';
      ctx.fillRect(x + 3, y + TILE - 4, TILE - 6, 3);
      ctx.fillStyle = frac > 0.35 ? '#d7b15a' : '#c4473a';
      ctx.fillRect(x + 3, y + TILE - 4, (TILE - 6) * frac, 3);
    }
    if (b.hitFlash > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    }
  }

  function drawBuildings(ctx, game) {
    const map = tileIndex(game);
    const list = [];
    for (let i = 0; i < game.buildings.length; i++) {
      if (game.buildings[i].alive) list.push(game.buildings[i]);
    }
    const rank = { trap: 0, wall: 1, gate: 2, tower: 3, keep: 4 };
    list.sort(function (a, b) {
      return (rank[a.def.kind] || 1) - (rank[b.def.kind] || 1);
    });
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const x = b.tx * TILE;
      const y = b.ty * TILE;
      const def = b.def;
      const links = linked(map, b);
      if (def.kind === 'keep') {
        drawKeep(ctx, b);
        continue;
      }
      if (def.tar) {
        ctx.fillStyle = b.burn > 0 ? '#2a140c' : '#241c16';
        ctx.beginPath();
        ctx.ellipse(x + TILE / 2, y + TILE / 2, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.burn > 0 ? '#5a3018' : '#3a3228';
        ctx.beginPath();
        ctx.ellipse(x + TILE / 2 - 2, y + TILE / 2 - 1, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (b.burn > 0) {
          ctx.fillStyle = '#e07020';
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 18);
          ctx.lineTo(x + 14, y + 6);
          ctx.lineTo(x + 17, y + 16);
          ctx.fill();
          ctx.fillStyle = '#f6d15a';
          ctx.beginPath();
          ctx.moveTo(x + 18, y + 18);
          ctx.lineTo(x + 20, y + 8);
          ctx.lineTo(x + 23, y + 17);
          ctx.fill();
        }
        continue;
      }
      if (def.id === 'spikes' || def.id === 'caltrops') {
        ctx.fillStyle = '#b08958';
        ctx.beginPath();
        ctx.ellipse(x + TILE / 2, y + TILE / 2 + 2, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.id === 'caltrops' ? '#d7dee4' : '#c5ccd1';
        for (let s = 0; s < 3; s++) {
          const sx = x + 6 + s * 8;
          ctx.beginPath();
          ctx.moveTo(sx, y + 20);
          ctx.lineTo(sx + 3, y + 8);
          ctx.lineTo(sx + 6, y + 20);
          ctx.fill();
        }
        continue;
      }
      if (def.id === 'stakes') {
        ctx.fillStyle = '#6b4428';
        for (let s = 0; s < 4; s++) {
          const sx = x + 3 + s * 7;
          ctx.beginPath();
          ctx.moveTo(sx, y + 22);
          ctx.lineTo(sx + 8, y + 6);
          ctx.lineTo(sx + 4, y + 22);
          ctx.fill();
        }
        drawDamage(ctx, b, x, y);
        continue;
      }
      if (def.id === 'barricade') {
        ctx.strokeStyle = '#6b4428';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 6);
        ctx.lineTo(x + TILE - 4, y + TILE - 6);
        ctx.moveTo(x + TILE - 4, y + 6);
        ctx.lineTo(x + 4, y + TILE - 6);
        ctx.stroke();
        drawDamage(ctx, b, x, y);
        continue;
      }
      if (def.id === 'palisade') drawPalisade(ctx, x, y);
      else if (def.kind === 'gate') drawGate(ctx, x, y, def.id === 'irongate');
      else if (def.kind === 'tower') drawTower(ctx, x, y, def.id);
      else drawStone(ctx, x, y, links, def.id === 'iron');
      drawDamage(ctx, b, x, y);
    }
  }

  function drawUnits(ctx, units) {
    const list = [];
    for (let i = 0; i < units.length; i++) {
      if (units[i].alive) list.push(units[i]);
    }
    list.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < list.length; i++) {
      const u = list[i];
      let scale = u.def.radius / 1.7;
      if (u.def.hero) scale *= 1.08;
      if (u.def.boss) scale *= 1.05;
      const face = u.team === 'ally' ? -1 : 1;
      root.CastleFigures.draw(ctx, u.def, u.x, u.y, scale, face, u.hitFlash > 0 ? 0.62 : 0, u.swing, u.swingKind);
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
        const dirt = tx < 8;
        const x = tx * TILE;
        const y = ty * TILE;
        ctx.fillStyle = dirt ? '#c6a36c' : '#7eaf4a';
        ctx.fillRect(x, y, TILE, TILE);
        for (let s = 0; s < 4; s++) {
          const hsh = ((tx * 13 + s * 7) * 17 + (ty * 31 + s * 3) * 13) % 97;
          const sx = x + (hsh % 26);
          const sy = y + ((hsh * 3) % 26);
          if (dirt) {
            ctx.fillStyle = hsh % 2 ? '#b8925c' : '#d8bc86';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 3 + (hsh % 3), 2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = hsh % 3 === 0 ? '#6da244' : hsh % 3 === 1 ? '#93c45c' : '#8fbe58';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 4 + (hsh % 4), 2.4, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const speck = (tx * 17 + ty * 31) % 29;
        if (!dirt && speck % 5 === 0) {
          const fx = x + 6 + (speck % 14);
          const fy = y + 8 + ((speck * 2) % 12);
          ctx.fillStyle = speck % 2 ? '#f4f0c8' : '#f2d15a';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e07aa0';
          ctx.beginPath();
          ctx.arc(fx + 5, fy + 3, 1.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (!dirt && speck % 7 === 1) {
          ctx.fillStyle = '#5e8a38';
          ctx.fillRect(x + 8 + (speck % 8), y + 16, 6, 2);
        } else if (dirt && speck % 4 === 0) {
          ctx.fillStyle = '#8d7352';
          ctx.beginPath();
          ctx.arc(x + 8 + (speck % 12), y + 16, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a89070';
          ctx.beginPath();
          ctx.arc(x + 16, y + 10, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const treeHere = (tx <= 2 && (tx * 3 + ty) % 5 === 0) || ((ty === 0 || ty === ROWS - 1) && tx > 3 && tx < 28 && (tx + ty) % 6 === 0);
        if (treeHere) {
          const cx = x + TILE / 2;
          const cy = y + TILE / 2;
          ctx.fillStyle = 'rgba(40,30,10,0.18)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 8, 7, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6a4328';
          ctx.fillRect(cx - 1.6, cy + 3, 3.2, 8);
          ctx.fillStyle = (tx + ty) % 2 ? '#3d7a32' : '#2f6830';
          ctx.beginPath();
          ctx.arc(cx - 5, cy - 1, 7, 0, Math.PI * 2);
          ctx.arc(cx + 5, cy, 7, 0, Math.PI * 2);
          ctx.arc(cx, cy - 6, 8, 0, Math.PI * 2);
          ctx.arc(cx + 1, cy - 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8ed15a';
          ctx.beginPath();
          ctx.arc(cx - 2, cy - 7, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(50, 70, 30, 0.045)';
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

  }

  root.CastleRender = { draw: draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);

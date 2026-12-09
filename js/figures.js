'use strict';

// Top-down figures for every soldier and foe, in the style of a painted siege map.
// Combat never reads this file.
(function (root) {
  const LOOK = {
    peasant: { helm: 'cap', weapon: 'fork' },
    spear: { helm: 'kettle', weapon: 'spear', shield: 'round' },
    sword: { helm: 'nasal', weapon: 'sword' },
    axe: { helm: 'nasal', weapon: 'axe' },
    pike: { helm: 'kettle', weapon: 'pike' },
    halberd: { helm: 'sallet', weapon: 'halberd' },
    shield: { helm: 'nasal', weapon: 'shortsword', shield: 'kite' },
    hammer: { helm: 'great', weapon: 'hammer' },
    archer: { helm: 'hood', weapon: 'bow', quiver: true },
    longbow: { helm: 'cap', weapon: 'longbow', quiver: true },
    crossbow: { helm: 'kettle', weapon: 'arbalest' },
    outrider: { helm: 'cap', weapon: 'bow', mount: 'light', quiver: true },
    knight: { helm: 'great', weapon: 'lance', shield: 'heater', mount: 'caparison' },
    lancer: { helm: 'sallet', weapon: 'lance', mount: 'light' },
    paladin: { helm: 'great', weapon: 'sword', shield: 'cross', mount: 'caparison', cape: true },
    monk: { helm: 'tonsure', weapon: 'staff', robe: true },
    mage: { helm: 'wizard', weapon: 'orb', robe: true },
    arthur: { helm: 'crown', weapon: 'sword', shield: 'sun', cape: true },
    mob: { helm: 'hair', weapon: 'club' },
    raider: { helm: 'hood', weapon: 'handaxe' },
    bandit: { helm: 'hood', weapon: 'dagger', shield: 'buckler' },
    rebel: { helm: 'cap', weapon: 'spear', scarf: true },
    footman: { helm: 'nasal', weapon: 'sword', shield: 'round' },
    shieldman: { helm: 'great', weapon: 'spear', shield: 'tower' },
    berserker: { helm: 'hair', weapon: 'dual', bare: true },
    earcher: { helm: 'nasal', weapon: 'bow', quiver: true },
    poacher: { helm: 'hood', weapon: 'shortbow', quiver: true },
    ecross: { helm: 'hood', weapon: 'crossbow' },
    wolf: { beast: 'wolf' },
    eknight: { helm: 'great', weapon: 'lance', mount: 'light' },
    doom: { helm: 'horns', weapon: 'lance', mount: 'caparison', cape: true },
    ram: { siege: 'ram' },
    ecatapult: { siege: 'catapult' },
    ogre: { helm: 'hair', weapon: 'tree', bare: true, bulk: 1.45, tusks: true },
    warlord: { helm: 'horns', weapon: 'greataxe', cape: true, bulk: 1.18 }
  };

  const OPEN_FACE = {
    cap: true, hair: true, hood: true, tonsure: true, crown: true,
    kettle: true, wizard: true, nasal: true
  };

  function known(id) {
    return Object.prototype.hasOwnProperty.call(LOOK, id);
  }

  function makeTone(flash) {
    return function tone(hex, amt) {
      let h = hex && hex.charAt(0) === '#' ? hex : '#888888';
      const n = parseInt(h.slice(1), 16);
      let r = (n >> 16) & 255;
      let g = (n >> 8) & 255;
      let b = n & 255;
      const dark = amt || 0;
      r = Math.round(r * (1 - dark));
      g = Math.round(g * (1 - dark));
      b = Math.round(b * (1 - dark));
      if (flash) {
        r = Math.round(r + (255 - r) * flash);
        g = Math.round(g + (255 - g) * flash);
        b = Math.round(b + (255 - b) * flash);
      }
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    };
  }

  function poly(ctx, pts, fill, edge, rim) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    if (edge) {
      ctx.strokeStyle = '#1a1410';
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
  }

  function circ(ctx, x, y, r, fill, edge) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = '#1a1410';
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
  }

  function shadow(ctx, wide) {
    ctx.beginPath();
    ctx.ellipse(0.9, 3.7, wide ? 6.6 : 3.5, 1.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 30, 10, 0.28)';
    ctx.fill();
  }

  function head(ctx, kind, hex, tone) {
    ctx.save();
    ctx.translate(0.15, -4.35);
    ctx.scale(1.45, 1.45);
    const metal = tone('#d7dee6', 0);
    const metalDark = tone('#7f8b98', 0.05);
    const dark = tone('#241c16', 0);
    const gold = tone('#e6c36a', 0);
    const hair = tone('#6a3b24', 0);
    const skin = tone('#f0c7a0', 0);
    const dyed = tone(hex, 0);
    circ(ctx, 0, 0, 1.7, skin, true);
    if (kind === 'great' || kind === 'horns') {
      circ(ctx, 0, 0, 1.9, metal, true);
      poly(ctx, [[-0.85, -0.15], [0.9, -0.15], [0.9, 0.4], [-0.85, 0.4]], dark, false);
      if (kind === 'horns') {
        poly(ctx, [[-0.9, -1.15], [-2.2, -3.1], [-0.2, -1.2]], tone('#e7d3a4', 0), true);
        poly(ctx, [[0.7, -1.15], [2.0, -3.15], [1.35, -1.05]], tone('#e7d3a4', 0), true);
      }
    } else if (kind === 'kettle') {
      circ(ctx, 0, -0.45, 1.25, metal, true);
      poly(ctx, [[-2.45, -0.15], [2.45, -0.15], [2.2, 0.5], [-2.2, 0.5]], metalDark, true);
    } else if (kind === 'nasal') {
      circ(ctx, 0, -0.35, 1.4, metal, true);
      poly(ctx, [[-0.28, -0.2], [0.32, -0.2], [0.32, 1.35], [-0.28, 1.35]], metal, true);
    } else if (kind === 'sallet') {
      poly(ctx, [[-1.7, 0.15], [1.05, 0.05], [1.45, -0.7], [-0.2, -2.15], [-1.85, -0.55]], metal, true);
      poly(ctx, [[0.15, -0.35], [1.15, -0.35], [1.15, 0.1], [0.15, 0.1]], dark, false);
    } else if (kind === 'crown') {
      poly(ctx, [[-1.7, -0.85], [1.7, -0.85], [1.7, 0.15], [-1.7, 0.15]], gold, true);
      poly(ctx, [[-1.7, -0.85], [-1.05, -2.35], [-0.4, -0.85]], gold, true);
      poly(ctx, [[-0.4, -0.85], [0, -2.65], [0.4, -0.85]], gold, true);
      poly(ctx, [[0.4, -0.85], [1.05, -2.35], [1.7, -0.85]], gold, true);
    } else if (kind === 'wizard') {
      poly(ctx, [[-2.2, -0.55], [2.2, -0.55], [2.0, 0.1], [-2.0, 0.1]], tone(hex, 0.2), true);
      poly(ctx, [[-1.35, -0.6], [1.35, -0.6], [0.1, -4.4]], dyed, true);
    } else if (kind === 'hood') {
      poly(ctx, [[-1.9, 0.35], [-1.7, -1.7], [0.15, -2.45], [1.85, -1.45], [1.75, 0.25], [0.85, -0.35], [-0.75, -0.35]], dyed, true);
    } else if (kind === 'cap') {
      poly(ctx, [[-1.55, -0.7], [1.45, -0.6], [0.1, -2.2]], dyed, true);
    } else if (kind === 'tonsure') {
      circ(ctx, -0.35, -1.15, 0.9, hair, false);
      circ(ctx, 0.1, -0.25, 0.7, skin, false);
    } else if (kind === 'hair') {
      poly(ctx, [[-1.5, -0.55], [-2.0, -2.15], [-0.7, -0.9]], hair, true);
      poly(ctx, [[-0.45, -1.15], [0.05, -2.7], [0.6, -1.0]], hair, true);
      poly(ctx, [[0.45, -0.9], [1.25, -2.45], [1.6, -0.6]], hair, true);
    }
    if (OPEN_FACE[kind]) {
      const eyeY = (kind === 'hood' || kind === 'kettle' || kind === 'wizard') ? 0.35 : 0.15;
      circ(ctx, 0.55, eyeY, 0.26, '#241810', false);
    }
    ctx.restore();
  }

  function shield(ctx, kind, hex, tone) {
    if (!kind) return;
    ctx.save();
    ctx.translate(0.35, -2.55);
    const plate = tone(hex, 0.12);
    const metal = tone('#d7dee6', 0);
    const gold = tone('#e6c36a', 0);
    if (kind === 'round') {
      circ(ctx, 0.35, 2.15, 1.65, plate, true);
      circ(ctx, 0.35, 2.15, 0.45, metal, true);
    } else if (kind === 'buckler') {
      circ(ctx, 0.7, 1.85, 1.05, metal, true);
    } else if (kind === 'kite') {
      poly(ctx, [[-0.7, 0.7], [1.7, 1.15], [1.15, 3.7], [-0.85, 2.7]], plate, true);
      circ(ctx, 0.35, 2.0, 0.4, metal, true);
    } else if (kind === 'tower') {
      poly(ctx, [[-0.85, 0.35], [1.55, 0.35], [1.55, 3.85], [-0.85, 3.85]], plate, true);
      poly(ctx, [[-0.85, 1.9], [1.55, 1.9], [1.55, 2.25], [-0.85, 2.25]], metal, false);
    } else {
      poly(ctx, [[-0.55, 0.85], [1.85, 1.05], [1.65, 2.85], [0.7, 3.55], [-0.55, 2.55]], plate, true);
      if (kind === 'cross') {
        poly(ctx, [[0.35, 1.15], [0.85, 1.15], [0.85, 3.05], [0.35, 3.05]], gold, false);
        poly(ctx, [[-0.15, 1.85], [1.4, 1.85], [1.4, 2.3], [-0.15, 2.3]], gold, false);
      } else if (kind === 'sun') {
        circ(ctx, 0.55, 2.05, 0.72, gold, false);
        circ(ctx, 0.55, 2.05, 0.28, tone('#fff4c8', 0), false);
      } else {
        circ(ctx, 0.6, 2.05, 0.38, metal, false);
      }
    }
    ctx.restore();
  }

  function pole(ctx, reach, tone) {
    const wood = tone('#6b432c', 0);
    const metal = tone('#d7dee6', 0);
    poly(ctx, [[2.3, -0.32], [2.3, 0.32], [reach - 1.1, 0.22], [reach - 1.1, -0.22]], wood, true);
    poly(ctx, [[reach - 1.35, -0.62], [reach + 0.55, 0], [reach - 1.35, 0.62]], metal, true);
  }

  function bow(ctx, len, tone) {
    const wood = tone('#6b432c', 0);
    const string = tone('#f3e6cf', 0);
    const mid = 1.4;
    function curve(x0, xm, y0, y1, n) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const u = 1 - t;
        pts.push([u * u * x0 + 2 * u * t * xm + t * t * x0, u * u * y0 + 2 * u * t * 0 + t * t * y1]);
      }
      return pts;
    }
    const y0 = -len;
    const y1 = len * 0.85;
    const outer = curve(mid, mid + 1.7, y0, y1, 6);
    const inner = curve(mid + 0.7, mid + 1.15, y0 + 0.35, y1 - 0.35, 6);
    poly(ctx, outer.concat(inner.reverse()), wood, true);
    poly(ctx, [[mid + 0.15, y0 + 0.2], [mid + 0.45, y0 + 0.15], [mid + 0.45, y1 - 0.15], [mid + 0.15, y1 - 0.2]], string, false);
    poly(ctx, [[mid + 0.3, -0.22], [mid + len * 1.35, -0.28], [mid + len * 1.35, 0.18], [mid + 0.3, 0.22]], tone('#c4a46a', 0), false);
    poly(ctx, [[mid + len * 1.15, -0.55], [mid + len * 1.7, -0.05], [mid + len * 1.15, 0.45]], tone('#d7dee6', 0), true);
  }

  function weapon(ctx, kind, tone) {
    const wood = tone('#6b432c', 0);
    const metal = tone('#d7dee6', 0);
    const gold = tone('#e6c36a', 0);
    if (kind === 'spear') pole(ctx, 10.2, tone);
    else if (kind === 'pike') pole(ctx, 13.6, tone);
    else if (kind === 'fork') {
      poly(ctx, [[2.2, -0.3], [2.2, 0.35], [6.4, 0.2], [6.4, -0.25]], wood, true);
      poly(ctx, [[5.5, -1.15], [6.9, -1.15], [6.7, -0.15], [5.5, -0.15]], metal, true);
      poly(ctx, [[5.7, -0.45], [7.5, -0.15], [5.7, 0.2]], metal, true);
      poly(ctx, [[5.5, 0.15], [6.9, 0.15], [6.7, 1.15], [5.5, 1.05]], metal, true);
    } else if (kind === 'sword') {
      poly(ctx, [[2.5, -0.15], [3.05, -0.55], [6.6, -1.35], [6.05, -0.75]], metal, true);
      poly(ctx, [[2.15, 0.45], [3.7, -0.55], [3.25, -0.95], [1.85, 0.05]], gold, true);
    } else if (kind === 'shortsword') {
      poly(ctx, [[2.3, -0.7], [2.85, -1.05], [4.2, -3.4], [3.6, -3.5]], metal, true);
      poly(ctx, [[1.9, -0.15], [3.05, -0.85], [2.6, -1.2], [1.55, -0.45]], gold, true);
    } else if (kind === 'axe') {
      poly(ctx, [[2.3, -0.15], [2.9, 0.2], [5.3, -1.5], [4.7, -1.75]], wood, true);
      poly(ctx, [[4.4, -0.7], [7.2, -2.2], [6.7, 0.15], [4.5, -0.15]], metal, true);
    } else if (kind === 'handaxe') {
      poly(ctx, [[2.2, 0.1], [2.8, 0.35], [4.3, -0.8], [3.7, -1.0]], wood, true);
      poly(ctx, [[3.6, -0.2], [5.6, -1.35], [5.25, 0.35], [3.7, 0.15]], metal, true);
    } else if (kind === 'halberd') {
      pole(ctx, 11.4, tone);
      poly(ctx, [[7.2, -0.85], [9.6, -1.7], [9.1, 0.15], [7.3, -0.15]], metal, true);
      poly(ctx, [[7.4, 0.15], [6.2, 1.15], [7.6, 0.7]], metal, true);
    } else if (kind === 'hammer') {
      poly(ctx, [[2.3, -0.1], [2.9, 0.25], [5.1, -1.2], [4.5, -1.45]], wood, true);
      poly(ctx, [[4.1, -2.35], [6.7, -2.7], [6.85, -0.35], [4.25, -0.15]], metal, true);
    } else if (kind === 'club') {
      poly(ctx, [[2.2, -0.35], [2.9, 0.25], [5.4, -1.15], [6.2, -0.55], [5.6, 0.35], [3.0, 0.55]], wood, true);
    } else if (kind === 'tree') {
      poly(ctx, [[1.8, -0.7], [3.2, 0.5], [6.6, -1.8], [8.2, -0.6], [7.2, 0.8], [3.4, 1.0]], wood, true);
    } else if (kind === 'dual') {
      poly(ctx, [[1.6, -1.2], [2.3, -1.45], [3.5, -3.3], [2.8, -3.4]], wood, true);
      poly(ctx, [[2.8, -2.5], [4.8, -3.6], [4.5, -1.7], [2.9, -1.9]], metal, true);
      poly(ctx, [[2.4, 0.4], [3.1, 0.15], [5.2, -1.1], [4.6, -1.35]], wood, true);
      poly(ctx, [[4.4, -0.45], [6.4, -1.45], [6.1, 0.15], [4.45, 0.2]], metal, true);
    } else if (kind === 'dagger') {
      poly(ctx, [[2.3, 0.15], [2.8, -0.15], [4.6, -0.85], [4.15, -1.05]], metal, true);
      poly(ctx, [[1.9, 0.45], [3.2, -0.15], [2.85, -0.45], [1.65, 0.15]], gold, true);
    } else if (kind === 'bow') bow(ctx, 2.6, tone);
    else if (kind === 'longbow') bow(ctx, 3.5, tone);
    else if (kind === 'shortbow') bow(ctx, 1.7, tone);
    else if (kind === 'crossbow' || kind === 'arbalest') {
      const long = kind === 'arbalest';
      const tip = long ? 8.4 : 6.8;
      poly(ctx, [[2.0, -0.35], [tip - 1.4, -0.5], [tip - 1.2, 0.45], [2.1, 0.55]], wood, true);
      poly(ctx, [[3.3, long ? -1.8 : -1.35], [4.15, long ? -1.65 : -1.2], [4.2, long ? 1.7 : 1.3], [3.35, long ? 1.55 : 1.15]], wood, true);
      poly(ctx, [[3.5, 0.05], [tip, -0.05], [tip, 0.4], [3.5, 0.45]], tone('#c4a46a', 0), false);
      poly(ctx, [[tip - 0.45, -0.4], [tip + 0.7, 0.18], [tip - 0.45, 0.75]], metal, true);
    } else if (kind === 'staff') {
      poly(ctx, [[2.15, -0.28], [2.15, 0.32], [2.55, -4.6], [1.85, -4.65]], wood, true);
      circ(ctx, 2.2, -5.25, 0.7, tone('#8d6b3c', 0), true);
    } else if (kind === 'orb') {
      poly(ctx, [[2.15, -0.28], [2.15, 0.32], [2.45, -4.2], [1.8, -4.25]], wood, true);
      circ(ctx, 2.15, -5.15, 1.05, tone('#8fd0ff', 0), true);
      circ(ctx, 1.95, -5.4, 0.38, tone('#f7fbff', 0), false);
    } else if (kind === 'lance') {
      poly(ctx, [[0.4, -0.22], [0.4, 0.32], [12.2, 0.05], [12.2, -0.28]], wood, true);
      poly(ctx, [[11.4, -0.7], [13.6, -0.05], [11.4, 0.55]], metal, true);
    } else if (kind === 'greataxe') {
      poly(ctx, [[2.2, -0.2], [2.9, 0.25], [5.6, -1.8], [4.9, -2.05]], wood, true);
      poly(ctx, [[4.5, -0.8], [8.2, -2.6], [7.6, 0.35], [4.7, -0.15], [5.8, -1.5]], metal, true);
    }
  }


  function horse(ctx, look, hex, tone) {
    const cap = look.mount === 'caparison';
    const body = cap ? tone(hex, 0) : tone('#8d5a34', 0);
    const dark = tone('#3a2618', 0);
    const metal = tone('#d7dee6', 0);
    [[-3.1, -0.9], [-3.1, 1.15], [1.8, -0.9], [1.8, 1.15]].forEach(function (p) {
      poly(ctx, [[p[0], p[1]], [p[0] + 0.9, p[1] - 0.05], [p[0] + 1.05, p[1] + 2.55], [p[0] + 0.1, p[1] + 2.6]], dark, true);
    });
    poly(ctx, [[-4.6, -0.35], [-6.6, -1.15], [-6.3, 0.35], [-4.5, 0.55]], dark, true);
    poly(ctx, [[-4.8, -1.55], [3.2, -1.4], [3.8, 0], [3.2, 1.5], [-4.8, 1.4], [-5.4, 0]], body, true);
    if (cap) poly(ctx, [[-4.2, -0.35], [2.6, -0.25], [2.6, 0.35], [-4.2, 0.28]], tone('#241810', 0), false);
    poly(ctx, [[2.4, -0.9], [5.6, -0.55], [6.3, -1.7], [4.6, -1.85]], body, true);
    poly(ctx, [[4.5, -1.7], [7.4, -1.15], [7.2, -0.15], [4.7, -0.45]], body, true);
    poly(ctx, [[5.3, -1.75], [5.7, -2.7], [6.3, -1.55]], body, true);
    circ(ctx, 6.35, -0.85, 0.26, '#1a1410', false);
    if (cap) poly(ctx, [[4.9, -1.55], [6.9, -1.15], [6.7, -0.65], [5.0, -0.95]], metal, true);
  }

  function wolf(ctx, hex, tone) {
    const fur = tone(hex, 0);
    const dark = tone(hex, 0.38);
    [[-3.2, -0.7], [-3.2, 0.95], [1.4, -0.6], [1.4, 1.0]].forEach(function (p) {
      poly(ctx, [[p[0], p[1]], [p[0] + 0.75, p[1]], [p[0] + 0.85, p[1] + 2.35], [p[0] + 0.05, p[1] + 2.4]], dark, true);
    });
    poly(ctx, [[-4.2, -0.2], [-6.4, -1.35], [-5.8, 0.15], [-4.0, 0.45]], dark, true);
    poly(ctx, [[-4.4, -1.25], [2.6, -1.1], [3.3, 0], [2.5, 1.2], [-4.4, 1.15]], fur, true);
    poly(ctx, [[2.2, -0.7], [5.6, -0.35], [6.1, 0.55], [2.8, 0.85]], fur, true);
    poly(ctx, [[3.4, -0.75], [3.8, -1.9], [4.5, -0.55]], dark, true);
    poly(ctx, [[4.3, -0.55], [5.0, -1.7], [5.5, -0.35]], fur, true);
    circ(ctx, 4.7, 0.05, 0.24, '#1a1410', false);
    poly(ctx, [[5.2, 0.45], [5.5, 1.15], [5.85, 0.45]], tone('#f4efe4', 0), false);
  }

  function ram(ctx, hex, tone) {
    const wood = tone('#6b432c', 0);
    const frame = tone(hex, 0);
    const metal = tone('#d7dee6', 0);
    const dark = tone('#241c16', 0);
    circ(ctx, -3.2, 1.7, 1.15, dark, true);
    circ(ctx, 2.4, 1.7, 1.15, dark, true);
    circ(ctx, -3.2, -1.55, 1.15, dark, true);
    circ(ctx, 2.4, -1.55, 1.15, dark, true);
    poly(ctx, [[-4.6, -2.15], [4.2, -2.15], [4.6, 2.05], [-4.8, 2.05]], frame, true);
    poly(ctx, [[-1.2, -0.55], [7.6, -0.55], [7.6, 0.7], [-1.2, 0.7]], wood, true);
    poly(ctx, [[6.6, -1.15], [9.4, -0.85], [9.4, 1.05], [6.6, 1.25]], metal, true);
  }

  function catapult(ctx, hex, tone) {
    const wood = tone(hex, 0);
    const dark = tone('#241c16', 0);
    const stone = tone('#c8c2b4', 0);
    circ(ctx, -3.4, 1.55, 1.05, dark, true);
    circ(ctx, 2.2, 1.55, 1.05, dark, true);
    circ(ctx, -3.4, -1.45, 1.05, dark, true);
    circ(ctx, 2.2, -1.45, 1.05, dark, true);
    poly(ctx, [[-4.4, -1.9], [3.4, -1.9], [3.4, 1.9], [-4.4, 1.9]], wood, true);
    poly(ctx, [[-0.8, -1.5], [0.5, -1.5], [0.2, 1.5], [-1.1, 1.5]], wood, true);
    poly(ctx, [[-0.2, -0.4], [6.4, -2.6], [6.8, -1.7], [0.3, 0.35]], wood, true);
    circ(ctx, 6.6, -2.55, 0.85, stone, true);
  }

  function person(ctx, look, hex, tone, mounted) {
    ctx.save();
    if (mounted) {
      ctx.translate(-1.1, -3.15);
      ctx.scale(0.62, 0.62);
    }
    const cloth = tone(hex, 0);
    const shade = tone(hex, 0.22);
    const boot = tone('#3a2a20', 0);
    const skin = tone('#f0c7a0', 0);
    const wood = tone('#6b432c', 0);
    if (look.cape) poly(ctx, [[-0.3, -2.6], [-3.5, -0.8], [-3.0, 2.2], [-0.1, 1.1]], tone(hex, 0.42), true);
    if (look.quiver) {
      poly(ctx, [[-2.35, -0.6], [-1.2, -0.7], [-1.05, 1.5], [-2.45, 1.4]], wood, true);
      poly(ctx, [[-2.15, -0.7], [-1.7, -0.75], [-1.9, -1.7]], tone('#d7dee6', 0), false);
    }
    if (!look.robe) {
      poly(ctx, [[-1.45, 0.85], [-0.2, 0.75], [-0.4, 3.45], [-1.75, 3.5]], shade, true);
      poly(ctx, [[0.15, 0.8], [1.35, 0.95], [1.5, 3.55], [0.15, 3.4]], cloth, true);
      poly(ctx, [[-1.8, 2.95], [-0.3, 2.9], [-0.35, 3.65], [-1.9, 3.7]], boot, false);
      poly(ctx, [[0.1, 3.05], [1.55, 3.15], [1.6, 3.8], [0.05, 3.7]], boot, false);
    }
    if (look.robe) {
      poly(ctx, [[-2.35, -2.5], [1.75, -2.25], [2.05, 3.35], [-2.6, 3.55]], cloth, true);
      poly(ctx, [[-0.3, -2.2], [0.55, -2.15], [0.4, 2.4], [-0.45, 2.45]], tone(hex, 0.28), false);
    } else if (look.bare) {
      poly(ctx, [[-1.85, -2.35], [1.6, -2.1], [1.45, 1.15], [-1.95, 1.3]], skin, true);
      poly(ctx, [[-1.95, 0.45], [1.5, 0.35], [1.6, 2.7], [-2.05, 2.8]], cloth, true);
    } else {
      poly(ctx, [[-2.05, -2.45], [1.65, -2.2], [1.8, 1.2], [-2.2, 1.4]], cloth, true);
      poly(ctx, [[-1.7, 0.15], [1.4, 0.05], [1.35, 0.7], [-1.75, 0.8]], tone('#241c16', 0), false);
      poly(ctx, [[-1.7, -2.25], [0.3, -2.15], [0.15, -1.15], [-1.55, -1.05]], tone(hex, 0), false);
    }
    if (look.scarf) poly(ctx, [[0.5, -1.7], [2.4, -0.9], [1.5, 0.15]], tone('#c4473a', 0), true);
    if (look.helm === 'crown') {
      const gold = tone('#e6c36a', 0);
      poly(ctx, [[-1.85, -2.55], [-0.55, -2.15], [-0.75, -1.15], [-2.0, -1.4]], gold, true);
      poly(ctx, [[0.35, -2.25], [1.75, -2.7], [1.6, -1.25], [0.3, -1.05]], gold, true);
    }
    shield(ctx, look.shield, hex, tone);
    head(ctx, look.helm, hex, tone);
    ctx.save();
    ctx.translate(0.6, -1.25);
    if (look.tusks) {
      const ivory = tone('#f6f1e4', 0);
      poly(ctx, [[1.5, -1.7], [1.9, -0.55], [2.25, -1.65]], ivory, true);
      poly(ctx, [[2.2, -1.85], [2.7, -0.65], [3.05, -1.75]], ivory, true);
    }
    weapon(ctx, look.weapon, tone);
    ctx.restore();
    ctx.restore();
  }

  function paint(ctx, def, look, flash) {
    const tone = makeTone(flash);
    const hex = def.color || '#888888';
    ctx.save();
    ctx.scale(look.bulk || 1, look.bulk || 1);
    shadow(ctx, !!(look.mount || look.siege || look.beast));
    if (look.beast === 'wolf') wolf(ctx, hex, tone);
    else if (look.siege === 'ram') ram(ctx, hex, tone);
    else if (look.siege === 'catapult') catapult(ctx, hex, tone);
    else {
      if (look.mount) horse(ctx, look, hex, tone);
      person(ctx, look, hex, tone, !!look.mount);
    }
    ctx.restore();
  }

  // face: 1 looks toward +x (the keep), -1 looks toward the western approach.
  function draw(ctx, def, x, y, scale, face, flash, swing, swingKind) {
    if (!def || !known(def.id)) return false;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((face < 0 ? -1 : 1) * scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const wind = swing > 0 ? Math.sin(Math.min(1, swing / 0.28) * Math.PI * 0.5) : 0;
    if (wind > 0) {
      if (swingKind === 'shot') {
        ctx.translate(-wind * 1.15, wind * 0.15);
        ctx.rotate(-wind * 0.35);
      } else {
        ctx.translate(wind * 2.0, -wind * 0.4);
        ctx.rotate(wind * 0.55);
      }
    }
    paint(ctx, def, LOOK[def.id], flash || 0);
    if (wind > 0.2 && swingKind !== 'shot') {
      ctx.beginPath();
      ctx.moveTo(1.0, 1.1);
      ctx.quadraticCurveTo(3.2, -0.4, 5.6, -2.6);
      ctx.strokeStyle = 'rgba(255, 236, 196, ' + (0.25 + wind * 0.6) + ')';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  root.CastleFigures = { draw: draw, known: known };
})(typeof globalThis !== 'undefined' ? globalThis : this);

'use strict';

// Side-view figures for every soldier and foe. Combat never reads this file.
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
    ctx.ellipse(0, 6.6, wide ? 8.4 : 4.5, 1.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
  }

  function head(ctx, kind, cloth, tone) {
    const metal = tone('#d7dee6', 0);
    const metalDark = tone('#7f8b98', 0.05);
    const dark = tone('#241c16', 0);
    const gold = tone('#e6c36a', 0);
    const hair = tone('#6a3b24', 0);
    const skin = tone('#f0c7a0', 0);
    const dyed = tone(cloth, 0);
    const closed = kind === 'great' || kind === 'horns';
    circ(ctx, 0, -4.7, 2.2, skin, true);
    if (kind === 'great' || kind === 'horns') {
      circ(ctx, 0, -4.7, 2.45, metal, true);
      poly(ctx, [[-1.35, -5.2], [1.4, -5.2], [1.4, -4.45], [-1.35, -4.45]], dark, false);
      if (kind === 'horns') {
        poly(ctx, [[-1.45, -6.5], [-3.7, -9.8], [-2.15, -6.2]], tone('#e7d3a4', 0), true);
        poly(ctx, [[1.45, -6.5], [3.7, -9.8], [2.15, -6.2]], tone('#e7d3a4', 0), true);
      }
    } else if (kind === 'kettle') {
      circ(ctx, 0, -5.55, 1.65, metal, true);
      poly(ctx, [[-3.6, -5.05], [3.6, -5.05], [3.25, -4.15], [-3.25, -4.15]], metalDark, true);
    } else if (kind === 'nasal') {
      circ(ctx, 0, -5.4, 1.85, metal, true);
      poly(ctx, [[-0.38, -5.2], [0.42, -5.2], [0.42, -2.85], [-0.38, -2.85]], metal, true);
    } else if (kind === 'sallet') {
      poly(ctx, [[-2.55, -4.25], [1.45, -4.45], [2.25, -5.7], [-0.35, -7.6], [-2.75, -5.55]], metal, true);
      poly(ctx, [[-2.2, -3.7], [-4.7, -2.7], [-4.25, -1.85], [-2.15, -2.85]], metalDark, true);
      poly(ctx, [[0.35, -5.15], [1.7, -5.15], [1.7, -4.55], [0.35, -4.55]], dark, false);
    } else if (kind === 'crown') {
      poly(ctx, [[-2.35, -6.05], [2.35, -6.05], [2.35, -4.7], [-2.35, -4.7]], gold, true);
      poly(ctx, [[-2.35, -6.05], [-1.5, -8.15], [-0.65, -6.05]], gold, true);
      poly(ctx, [[-0.55, -6.05], [0, -8.55], [0.55, -6.05]], gold, true);
      poly(ctx, [[0.7, -6.05], [1.55, -8.15], [2.35, -6.05]], gold, true);
    } else if (kind === 'wizard') {
      poly(ctx, [[-3.35, -5.2], [3.35, -5.2], [3.05, -4.35], [-3.05, -4.35]], tone(cloth, 0.2), true);
      poly(ctx, [[-2.15, -5.25], [2.15, -5.25], [0.15, -11.5]], dyed, true);
    } else if (kind === 'hood') {
      poly(ctx, [[-2.95, -3.45], [-2.55, -6.9], [0.25, -8.15], [2.75, -6.35], [2.55, -3.55], [1.2, -4.5], [-1.2, -4.5]], dyed, true);
    } else if (kind === 'cap') {
      poly(ctx, [[-2.3, -5.75], [2.1, -5.6], [0.15, -7.85]], dyed, true);
    } else if (kind === 'tonsure') {
      circ(ctx, -0.55, -6.25, 1.2, hair, false);
      circ(ctx, 0.15, -5.15, 0.85, skin, false);
    } else if (kind === 'hair') {
      poly(ctx, [[-2.25, -5.3], [-2.9, -7.6], [-1.15, -5.9]], hair, true);
      poly(ctx, [[-0.85, -6.25], [-0.15, -8.45], [0.75, -6.05]], hair, true);
      poly(ctx, [[0.55, -5.9], [1.65, -8.15], [2.25, -5.45]], hair, true);
      poly(ctx, [[1.75, -5.05], [3.05, -6.75], [2.55, -4.35]], hair, true);
    }
    if (OPEN_FACE[kind]) {
      const eyeY = (kind === 'hood' || kind === 'kettle' || kind === 'wizard') ? -4.05 : -4.85;
      circ(ctx, 0.9, eyeY, 0.32, '#241810', false);
    }
    if (closed) return;
  }

  function shield(ctx, kind, cloth, tone) {
    if (!kind) return;
    const plate = tone(cloth, 0.14);
    const metal = tone('#d7dee6', 0);
    const gold = tone('#e6c36a', 0);
    if (kind === 'round') {
      circ(ctx, 3.55, 0.45, 2.55, plate, true);
      circ(ctx, 3.55, 0.45, 0.7, metal, true);
    } else if (kind === 'buckler') {
      circ(ctx, 3.7, 1.15, 1.55, metal, true);
    } else if (kind === 'kite') {
      poly(ctx, [[0.35, -3.6], [5.0, -1.15], [3.45, 5.6], [0.15, 2.05]], plate, true);
      circ(ctx, 2.35, 0.35, 0.62, metal, true);
    } else if (kind === 'tower') {
      poly(ctx, [[0.1, -4.7], [4.95, -4.7], [4.95, 5.9], [0.1, 5.9]], plate, true);
      poly(ctx, [[0.1, -0.15], [4.95, -0.15], [4.95, 0.55], [0.1, 0.55]], metal, false);
    } else {
      poly(ctx, [[0.85, -2.75], [4.75, -2.2], [4.35, 2.05], [2.55, 3.75], [0.85, 1.95]], plate, true);
      if (kind === 'cross') {
        poly(ctx, [[2.15, -1.75], [2.95, -1.75], [2.95, 2.35], [2.15, 2.35]], gold, false);
        poly(ctx, [[1.1, -0.4], [4.0, -0.4], [4.0, 0.45], [1.1, 0.45]], gold, false);
      } else if (kind === 'sun') {
        circ(ctx, 2.7, 0.05, 1.08, gold, false);
        circ(ctx, 2.7, 0.05, 0.4, tone('#fff4c8', 0), false);
      } else {
        circ(ctx, 2.75, 0.15, 0.55, metal, false);
      }
    }
  }

  function pole(ctx, reach, tone) {
    const wood = tone('#6b432c', 0);
    const metal = tone('#d7dee6', 0);
    poly(ctx, [[1.45, 3.4], [2.55, 3.15], [3.15, reach + 1.35], [2.05, reach + 1.5]], wood, true);
    poly(ctx, [[1.85, reach + 1.55], [2.6, reach - 1.55], [3.55, reach + 1.45]], metal, true);
  }

  function bow(ctx, y0, y1, bend, tone) {
    const wood = tone('#6b432c', 0);
    const string = tone('#f3e6cf', 0);
    const mid = (y0 + y1) / 2;
    function curve(x0, xm, n) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const u = 1 - t;
        pts.push([u * u * x0 + 2 * u * t * xm + t * t * x0, u * u * y0 + 2 * u * t * mid + t * t * y1]);
      }
      return pts;
    }
    const outer = curve(2.15, bend, 7);
    const inner = curve(3.15, bend - 1.15, 7);
    inner[0][1] += 0.45;
    inner[inner.length - 1][1] -= 0.45;
    poly(ctx, outer.concat(inner.reverse()), wood, true);
    poly(ctx, [[2.05, y0 + 0.2], [2.45, y0 + 0.15], [2.45, y1 - 0.15], [2.05, y1 - 0.2]], string, false);
    poly(ctx, [[2.3, mid - 0.35], [bend + 0.8, mid - 0.55], [bend + 0.8, mid + 0.15], [2.3, mid + 0.35]], tone('#c4a46a', 0), false);
    poly(ctx, [[bend + 0.45, mid - 0.85], [bend + 1.7, mid - 0.15], [bend + 0.45, mid + 0.45]], tone('#d7dee6', 0), true);
  }

  function weapon(ctx, kind, tone) {
    const wood = tone('#6b432c', 0);
    const metal = tone('#d7dee6', 0);
    const gold = tone('#e6c36a', 0);
    if (kind === 'spear') pole(ctx, -11.6, tone);
    else if (kind === 'pike') pole(ctx, -16.2, tone);
    else if (kind === 'fork') {
      poly(ctx, [[1.7, 3.2], [2.7, 3.0], [5.15, -5.7], [4.15, -5.85]], wood, true);
      poly(ctx, [[3.15, -5.7], [3.45, -8.3], [4.15, -8.15], [3.85, -5.6]], metal, true);
      poly(ctx, [[4.35, -5.85], [4.7, -8.7], [5.4, -8.5], [5.05, -5.7]], metal, true);
      poly(ctx, [[5.5, -5.6], [6.15, -8.05], [6.8, -7.8], [6.15, -5.4]], metal, true);
    } else if (kind === 'sword') {
      poly(ctx, [[2.35, 1.05], [3.15, 0.45], [7.15, -5.05], [6.15, -5.45]], metal, true);
      poly(ctx, [[1.45, 1.55], [4.55, -0.85], [3.85, -1.55], [1.05, 0.65]], gold, true);
      circ(ctx, 1.55, 1.55, 0.62, wood, true);
    } else if (kind === 'shortsword') {
      poly(ctx, [[2.2, 0.35], [3.0, -0.35], [4.15, -5.9], [3.25, -6.05]], metal, true);
      poly(ctx, [[1.7, 0.85], [3.5, -0.55], [2.95, -1.1], [1.25, 0.25]], gold, true);
    } else if (kind === 'axe') {
      poly(ctx, [[1.8, 2.8], [2.85, 2.5], [5.7, -3.3], [4.65, -3.55]], wood, true);
      poly(ctx, [[4.55, -2.15], [8.35, -4.15], [7.7, -0.35], [4.7, -1.15]], metal, true);
    } else if (kind === 'handaxe') {
      poly(ctx, [[1.8, 2.2], [2.7, 1.9], [4.6, -1.2], [3.7, -1.45]], wood, true);
      poly(ctx, [[3.7, -0.55], [6.5, -2.15], [6.05, 0.55], [3.85, 0.15]], metal, true);
    } else if (kind === 'halberd') {
      pole(ctx, -13.4, tone);
      poly(ctx, [[2.35, -9.6], [6.35, -11.15], [5.55, -7.85], [2.5, -8.15]], metal, true);
      poly(ctx, [[2.15, -8.2], [0.15, -9.55], [1.85, -7.15]], metal, true);
    } else if (kind === 'hammer') {
      poly(ctx, [[1.9, 3.0], [3.05, 2.65], [5.35, -3.6], [4.2, -3.9]], wood, true);
      poly(ctx, [[3.55, -5.55], [7.55, -6.25], [7.75, -2.85], [3.75, -2.35]], metal, true);
    } else if (kind === 'club') {
      poly(ctx, [[1.55, 2.4], [2.7, 1.9], [4.7, -2.6], [6.15, -2.15], [6.45, -0.85], [3.3, 2.15]], wood, true);
    } else if (kind === 'tree') {
      poly(ctx, [[1.2, 3.2], [3.3, 2.4], [5.4, -4.4], [8.3, -3.5], [8.8, -1.2], [4.2, 2.8]], wood, true);
    } else if (kind === 'dual') {
      poly(ctx, [[0.4, -0.4], [1.3, -0.8], [2.5, -4.4], [1.6, -4.6]], wood, true);
      poly(ctx, [[1.7, -3.5], [4.3, -5.3], [4.0, -2.6], [1.85, -2.7]], metal, true);
      poly(ctx, [[1.6, 1.8], [2.6, 1.4], [5.0, -1.5], [4.1, -1.8]], wood, true);
      poly(ctx, [[4.0, -0.7], [6.7, -2.2], [6.35, 0.15], [4.05, 0.25]], metal, true);
    } else if (kind === 'dagger') {
      poly(ctx, [[2.2, 1.15], [2.9, 0.7], [5.15, -2.15], [4.4, -2.45]], metal, true);
      poly(ctx, [[1.7, 1.5], [3.6, 0.15], [3.15, -0.35], [1.35, 0.9]], gold, true);
    } else if (kind === 'bow') bow(ctx, -3.5, 5.3, 7.1, tone);
    else if (kind === 'longbow') bow(ctx, -6.4, 7.4, 8.3, tone);
    else if (kind === 'shortbow') bow(ctx, -1.3, 3.5, 5.5, tone);
    else if (kind === 'crossbow' || kind === 'arbalest') {
      const long = kind === 'arbalest';
      const tip = long ? 11.2 : 9.2;
      poly(ctx, [[1.3, -0.15], [tip - 2.2, -0.45], [tip - 2.0, 1.35], [1.45, 1.6]], wood, true);
      poly(ctx, [[3.3, long ? -3.3 : -2.5], [4.55, long ? -3.0 : -2.25], [4.7, long ? 3.7 : 3.0], [3.4, long ? 3.45 : 2.8]], wood, true);
      poly(ctx, [[3.7, long ? -2.9 : -2.15], [4.15, long ? -2.7 : -2.0], [7.3, 0.35], [6.9, 0.75]], tone('#f3e6cf', 0), false);
      poly(ctx, [[3.7, long ? 3.15 : 2.55], [4.15, long ? 2.9 : 2.3], [7.3, 0.85], [6.9, 1.25]], tone('#f3e6cf', 0), false);
      poly(ctx, [[4.5, 0.15], [tip, 0.05], [tip, 0.95], [4.5, 1.05]], tone('#c4a46a', 0), false);
      poly(ctx, [[tip - 0.7, -0.45], [tip + 1.15, 0.5], [tip - 0.7, 1.45]], metal, true);
    } else if (kind === 'staff') {
      poly(ctx, [[1.7, 4.0], [2.7, 3.8], [2.95, -8.6], [1.95, -8.7]], wood, true);
      circ(ctx, 2.45, -9.5, 0.95, tone('#8d6b3c', 0), true);
    } else if (kind === 'orb') {
      poly(ctx, [[1.7, 4.0], [2.65, 3.8], [2.85, -8.4], [1.9, -8.5]], wood, true);
      circ(ctx, 2.4, -10.0, 1.45, tone('#8fd0ff', 0), true);
      circ(ctx, 2.15, -10.35, 0.5, tone('#f7fbff', 0), false);
    } else if (kind === 'lance') {
      poly(ctx, [[-0.4, 0.55], [0.45, 0.15], [14.6, -1.15], [13.9, -0.45]], wood, true);
      poly(ctx, [[13.3, -1.85], [16.3, -0.85], [13.5, 0.15]], metal, true);
    } else if (kind === 'greataxe') {
      poly(ctx, [[1.7, 3.6], [3.0, 3.15], [6.3, -5.6], [5.0, -6.0]], wood, true);
      poly(ctx, [[4.6, -3.6], [9.8, -6.6], [9.2, -1.2], [5.0, -2.3], [6.4, -4.6]], metal, true);
    }
  }

  function horse(ctx, look, cloth, tone, rim) {
    const cap = look.mount === 'caparison';
    const body = cap ? tone(cloth, 0) : tone('#8d5a34', 0);
    const dark = tone('#3a2618', 0);
    const metal = tone('#d7dee6', 0);
    [[-4.7, 2.5], [-1.7, 2.7], [1.5, 2.7], [3.9, 2.45]].forEach(function (p) {
      poly(ctx, [[p[0], p[1]], [p[0] + 1.05, p[1]], [p[0] + 1.15, 6.75], [p[0] + 0.08, 6.75]], dark, true);
    });
    poly(ctx, [[-5.5, -0.15], [-9.1, 1.7], [-8.15, 3.05], [-5.3, 1.55]], dark, true);
    poly(ctx, [[-6.3, 3.35], [5.05, 3.2], [5.55, 0.35], [3.25, -1.35], [-5.25, -1.2], [-6.9, 0.75]], body, true, rim);
    if (cap) poly(ctx, [[-5.7, 0.5], [4.7, 0.35], [4.8, 1.35], [-5.8, 1.5]], tone('#241810', 0), false);
    poly(ctx, [[3.05, -0.55], [5.05, -0.15], [6.25, -4.45], [4.05, -4.85]], body, true);
    poly(ctx, [[4.35, -4.75], [8.7, -4.15], [8.9, -2.3], [5.05, -2.1]], body, true);
    poly(ctx, [[4.55, -4.65], [5.05, -6.55], [5.95, -4.35]], body, true);
    poly(ctx, [[3.45, -0.95], [4.25, -4.55], [2.65, -3.75], [2.45, -1.35]], dark, true);
    circ(ctx, 7.2, -3.55, 0.32, '#1a1410', false);
    if (cap) poly(ctx, [[5.45, -4.55], [8.25, -4.15], [8.05, -3.4], [5.55, -3.7]], metal, true);
  }

  function wolf(ctx, cloth, tone, rim) {
    const fur = tone(cloth, 0);
    const dark = tone(cloth, 0.38);
    [[-4.2, 1.2], [-1.5, 1.4], [1.2, 1.3], [3.3, 1.1]].forEach(function (p) {
      poly(ctx, [[p[0], p[1]], [p[0] + 0.9, p[1]], [p[0] + 0.95, 6.4], [p[0] + 0.05, 6.4]], dark, true);
    });
    poly(ctx, [[-5.2, 0.2], [-8.6, -1.8], [-7.7, 0.4], [-4.8, 1.2]], dark, true);
    poly(ctx, [[-5.6, 2.15], [4.3, 1.95], [5.3, -0.25], [2.3, -1.65], [-4.7, -1.4], [-6.3, 0.35]], fur, true, rim);
    poly(ctx, [[3.3, -0.7], [8.0, -0.15], [8.7, 1.7], [4.15, 1.85]], fur, true);
    poly(ctx, [[3.7, -0.65], [4.25, -2.85], [5.35, -0.45]], dark, true);
    poly(ctx, [[5.15, -0.45], [6.0, -2.55], [6.85, -0.15]], fur, true);
    poly(ctx, [[6.5, 0.25], [9.35, 0.7], [8.7, 1.65], [6.35, 1.4]], dark, true);
    circ(ctx, 6.35, 0.15, 0.32, '#1a1410', false);
    poly(ctx, [[7.45, 1.35], [7.8, 2.45], [8.2, 1.35]], tone('#f4efe4', 0), false);
  }

  function ram(ctx, cloth, tone, rim) {
    const wood = tone('#6b432c', 0);
    const frame = tone(cloth, 0);
    const metal = tone('#d7dee6', 0);
    const dark = tone('#241c16', 0);
    circ(ctx, -4.1, 4.35, 2.05, dark, true);
    circ(ctx, 3.6, 4.35, 2.05, dark, true);
    circ(ctx, -4.1, 4.35, 0.65, metal, false);
    circ(ctx, 3.6, 4.35, 0.65, metal, false);
    poly(ctx, [[-7.3, -0.7], [-6.15, -4.35], [5.15, -4.35], [6.2, -0.7]], frame, true, rim);
    poly(ctx, [[-6.3, -0.7], [-4.7, -0.7], [-4.7, 3.3], [-6.3, 3.3]], wood, true);
    poly(ctx, [[3.3, -0.7], [4.9, -0.7], [4.9, 3.3], [3.3, 3.3]], wood, true);
    poly(ctx, [[-1.1, 0.15], [9.4, 0.15], [9.4, 2.45], [-1.1, 2.45]], wood, true);
    poly(ctx, [[8.15, -0.85], [12.35, 0.35], [12.35, 2.9], [8.15, 3.45]], metal, true);
  }

  function catapult(ctx, cloth, tone, rim) {
    const wood = tone(cloth, 0);
    const dark = tone('#241c16', 0);
    const stone = tone('#c8c2b4', 0);
    circ(ctx, -3.6, 4.6, 1.8, dark, true);
    circ(ctx, 3.3, 4.6, 1.8, dark, true);
    poly(ctx, [[-5.2, 3.15], [5.2, 3.15], [5.2, 4.25], [-5.2, 4.25]], wood, true, rim);
    poly(ctx, [[-3.3, 3.2], [-1.7, 3.2], [-0.55, -3.7], [-1.9, -3.7]], wood, true);
    poly(ctx, [[1.55, 3.2], [3.15, 3.2], [0.55, -3.7], [-0.25, -3.7]], wood, true);
    circ(ctx, -0.45, -2.7, 0.55, dark, false);
    poly(ctx, [[-1.25, -2.15], [0.35, -3.25], [8.15, -7.35], [6.95, -5.7]], wood, true);
    poly(ctx, [[6.85, -8.55], [10.35, -8.05], [9.45, -5.75], [6.45, -6.35]], wood, true);
    circ(ctx, 8.45, -7.55, 1.15, stone, true);
  }

  function person(ctx, look, hex, tone, rim, mounted) {
    ctx.save();
    if (mounted) ctx.translate(0.35, -4.05);
    const cloth = tone(hex, 0);
    const wood = tone('#6b432c', 0);
    const skin = tone('#f0c7a0', 0);
    const dark = tone('#241c16', 0);
    if (look.cape) poly(ctx, [[-0.15, -2.3], [-5.7, 5.5], [2.25, 4.7]], tone(hex, 0.4), true);
    if (look.quiver) {
      poly(ctx, [[-3.55, -1.15], [-1.95, -1.15], [-1.75, 2.7], [-3.75, 2.7]], wood, true);
      poly(ctx, [[-3.45, -1.15], [-3.05, -1.15], [-3.35, -3.15], [-3.8, -2.95]], tone('#d7dee6', 0), false);
      poly(ctx, [[-2.7, -1.15], [-2.3, -1.15], [-2.15, -3.35], [-2.6, -3.15]], tone('#c4473a', 0), false);
    }
    if (!look.robe && !mounted) {
      poly(ctx, [[-2.15, 2.15], [-0.85, 2.15], [-0.55, 6.7], [-2.0, 6.7]], tone(hex, 0.22), true);
      poly(ctx, [[0.55, 2.15], [1.85, 2.15], [2.15, 6.7], [0.7, 6.7]], tone(hex, 0.08), true);
    }
    if (look.robe) {
      poly(ctx, [[-3.3, -2.5], [3.3, -2.15], [4.15, 6.5], [-4.15, 6.5]], cloth, true, rim);
      poly(ctx, [[0.7, -1.2], [2.5, -1.5], [3.3, 2.4], [1.4, 2.2]], tone(hex, 0.12), true);
    } else if (look.bare) {
      poly(ctx, [[-2.7, -2.45], [2.7, -2.15], [2.25, 1.7], [-2.25, 1.85]], skin, true);
      poly(ctx, [[-2.45, 1.45], [2.45, 1.35], [2.1, 3.15], [-2.15, 3.2]], cloth, true, rim);
    } else {
      poly(ctx, [[-2.9, -2.55], [2.9, -2.2], [2.35, 2.55], [-2.4, 2.65]], cloth, true, rim);
      poly(ctx, [[-2.35, 0.45], [2.35, 0.35], [2.25, 1.25], [-2.25, 1.35]], dark, false);
      poly(ctx, [[0.85, -1.35], [2.35, -1.75], [3.55, 1.05], [1.75, 1.4]], tone(hex, 0.1), true);
    }
    if (look.scarf) poly(ctx, [[-0.2, -2.55], [3.05, -1.45], [2.15, 0.85], [-0.45, -1.35]], tone('#c4473a', 0), true);
    if (look.helm === 'crown') {
      const gold = tone('#e6c36a', 0);
      poly(ctx, [[-3.45, -2.55], [-1.25, -2.05], [-1.45, -0.65], [-3.55, -1.15]], gold, true);
      poly(ctx, [[1.15, -2.05], [3.55, -2.75], [3.65, -1.05], [1.35, -0.55]], gold, true);
    }
    head(ctx, look.helm, hex, tone);
    if (look.tusks) {
      const ivory = tone('#f6f1e4', 0);
      poly(ctx, [[0.15, -3.55], [0.55, -2.15], [0.95, -3.45]], ivory, true);
      poly(ctx, [[1.0, -3.45], [1.45, -1.95], [1.9, -3.3]], ivory, true);
    }
    shield(ctx, look.shield, hex, tone);
    weapon(ctx, look.weapon, tone);
    ctx.restore();
  }

  function paint(ctx, def, look, flash) {
    const tone = makeTone(flash);
    const hex = def.color || '#888888';
    const rim = def.team === 'enemy' ? '#4a120e' : '#e7f2ff';
    ctx.save();
    ctx.scale(look.bulk || 1, look.bulk || 1);
    shadow(ctx, !!(look.mount || look.siege || look.beast));
    if (look.beast === 'wolf') wolf(ctx, hex, tone, rim);
    else if (look.siege === 'ram') ram(ctx, hex, tone, rim);
    else if (look.siege === 'catapult') catapult(ctx, hex, tone, rim);
    else {
      if (look.mount) horse(ctx, look, hex, tone, rim);
      person(ctx, look, hex, tone, rim, !!look.mount);
    }
    ctx.restore();
  }

  // face: 1 looks toward +x (the keep), -1 looks toward the western approach.
  function draw(ctx, def, x, y, scale, face, flash) {
    if (!def || !known(def.id)) return false;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((face < 0 ? -1 : 1) * scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    paint(ctx, def, LOOK[def.id], flash || 0);
    ctx.restore();
    return true;
  }

  root.CastleFigures = { draw: draw, known: known };
})(typeof globalThis !== 'undefined' ? globalThis : this);

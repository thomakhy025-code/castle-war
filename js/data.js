'use strict';

// Glory Siege — first mode of Castle War.
// Hold the keep for 10 days. Troop counts and defense materials do the work.
// Godot reads data/castle.json. Regenerate it with: node tools/export_data.js

(function (root) {
  function U(p) {
    return Object.assign({
      hp: 50, armor: 0, dmg: 8, range: 18, interval: 0.9, speed: 44, radius: 5,
      role: 'melee', leash: 150, bounty: 0, cost: 0, squad: 1, threat: 0,
      team: 'ally', pierce: null, shotPierce: 0, aoe: 0, ignite: 0, heal: 0,
      antiCav: 0, antiArmor: 0, bonusSiege: 0, aura: 0, auraRange: 70,
      cavalry: false, trample: false, unique: false, hero: false, boss: false,
      aggro: 78, shotSpeed: 0, group: 'Infantry'
    }, p);
  }

  function M(p) {
    return Object.assign({
      kind: 'wall', hp: 100, cost: 10, solid: true, armor: 0, w: 1, h: 1,
      range: 0, dmg: 0, interval: 1, aoe: 0, ignite: 0, pierce: null, shotPierce: 0,
      hazard: 0, slow: 0, cavalrySlow: 0, cavalryMul: 0, charges: 0, spike: 0, thorns: 0,
      tar: false, list: true, paint: true, shotSpeed: 0, group: 'Walls'
    }, p);
  }

  const UNITS = {
    peasant: U({
      id: 'peasant', name: 'Peasant', zh: '農民', group: 'Infantry',
      cost: 6, squad: 8, hp: 34, dmg: 5, speed: 48, leash: 130, color: '#e2d0ad',
      note: 'The cheapest body in the kingdom. A crowd still scratches knights.'
    }),
    spear: U({
      id: 'spear', name: 'Spearman', zh: '長矛兵', group: 'Infantry',
      cost: 13, squad: 4, hp: 60, dmg: 9, range: 22, speed: 44, leash: 150, color: '#9dbe78',
      note: 'Stands in a gap and pokes anyone who steps into it.'
    }),
    sword: U({
      id: 'sword', name: 'Swordsman', zh: '劍士', group: 'Infantry',
      cost: 18, squad: 4, hp: 78, armor: 2, dmg: 12, speed: 46, leash: 155, color: '#8eb4d4',
      note: 'Plain heavy infantry. Better steel, longer life than a peasant.'
    }),
    axe: U({
      id: 'axe', name: 'Axeman', zh: '戰斧兵', group: 'Infantry',
      cost: 18, squad: 3, hp: 68, armor: 1, dmg: 16, interval: 1.05, speed: 42, leash: 145, color: '#d09258',
      note: 'Slow swings that hurt. Best when the gap is already plugged.'
    }),
    pike: U({
      id: 'pike', name: 'Pikeman', zh: '戟兵', group: 'Infantry',
      cost: 20, squad: 4, hp: 64, armor: 1, dmg: 11, range: 24, antiCav: 1.9, leash: 140, color: '#6ea38a',
      note: 'Long reach and a hard bonus against cavalry.'
    }),
    halberd: U({
      id: 'halberd', name: 'Halberdier', zh: '長戟兵', group: 'Infantry',
      cost: 26, squad: 3, hp: 86, armor: 2, dmg: 14, range: 28, antiCav: 1.55, leash: 145, color: '#6d93c9',
      note: 'The long pole. Hits horses and the rank behind the first shield.'
    }),
    shield: U({
      id: 'shield', name: 'Shield Guard', zh: '盾衛', group: 'Infantry',
      cost: 22, squad: 3, hp: 128, armor: 7, dmg: 7, range: 16, speed: 36, leash: 90, color: '#c5d0da',
      note: 'A wall that breathes. Short leash, so they hold the ground you give them.'
    }),
    hammer: U({
      id: 'hammer', name: 'Hammer Guard', zh: '鐵錘兵', group: 'Infantry',
      cost: 30, squad: 2, hp: 98, armor: 3, dmg: 16, interval: 1.1, antiArmor: 1.45, bonusSiege: 2.1,
      speed: 36, leash: 130, color: '#d2c48a',
      note: 'Cracks armor, and can break a gate if you ever need the stone moved.'
    }),
    archer: U({
      id: 'archer', name: 'Archer', zh: '弓箭手', group: 'Ranged',
      cost: 15, squad: 4, hp: 40, dmg: 8, range: 220, interval: 0.9, speed: 40, leash: 110,
      ignite: 0.35, role: 'ranged', color: '#7ed0b4',
      note: 'The standard volley. Arrows sometimes set tar alight.'
    }),
    longbow: U({
      id: 'longbow', name: 'Longbowman', zh: '神射手', group: 'Ranged',
      cost: 24, squad: 3, hp: 42, dmg: 12, range: 280, interval: 1.15, speed: 38, leash: 100,
      ignite: 0.2, role: 'ranged', color: '#3eaa98',
      note: 'Outranges enemy bows. Use them to pick off catapult crews.'
    }),
    crossbow: U({
      id: 'crossbow', name: 'Crossbowman', zh: '弩手', group: 'Ranged',
      cost: 28, squad: 2, hp: 52, armor: 1, dmg: 18, range: 195, interval: 1.2, speed: 36, leash: 90,
      pierce: 0.4, role: 'ranged', color: '#3d7ea3',
      note: 'Slow, heavy bolts. Armor stops much less of the shot.'
    }),
    outrider: U({
      id: 'outrider', name: 'Outrider', zh: '輕騎', group: 'Cavalry',
      cost: 34, squad: 2, hp: 90, armor: 2, dmg: 13, interval: 0.8, speed: 102, leash: 300,
      cavalry: true, color: '#efd36a',
      note: 'Fast and far-leashed. Send them at rams and catapults, then they return.'
    }),
    knight: U({
      id: 'knight', name: 'Knight', zh: '騎士', group: 'Cavalry',
      cost: 52, squad: 1, hp: 148, armor: 5, dmg: 18, interval: 0.85, speed: 88, leash: 240,
      cavalry: true, color: '#f3e7b0',
      note: 'The honest charge. Armor holds against arrows better than a horse should.'
    }),
    lancer: U({
      id: 'lancer', name: 'Lancer', zh: '重騎兵', group: 'Cavalry',
      cost: 68, squad: 1, hp: 198, armor: 8, dmg: 22, interval: 0.95, speed: 76, leash: 200,
      cavalry: true, color: '#e0b15e',
      note: 'Slowest horse, thickest plate. Holds a breach that shields would die in.'
    }),
    paladin: U({
      id: 'paladin', name: 'Paladin', zh: '聖騎士', group: 'Special',
      cost: 84, squad: 1, hp: 220, armor: 6, dmg: 18, interval: 0.85, speed: 70, leash: 170,
      aura: 2, auraRange: 72, color: '#f7f3df',
      note: 'Everyone standing near a paladin is harder to kill.'
    }),
    monk: U({
      id: 'monk', name: 'Monk', zh: '僧兵', group: 'Special',
      cost: 36, squad: 1, hp: 72, armor: 1, dmg: 0, range: 88, interval: 0.5, heal: 14,
      speed: 42, leash: 140, role: 'healer', color: '#d5e6c4',
      note: 'Heals the most wounded ally within reach. Bring them behind the shields.'
    }),
    mage: U({
      id: 'mage', name: 'Mage', zh: '法師', group: 'Special',
      cost: 58, squad: 1, hp: 52, dmg: 16, range: 160, interval: 1.15, aoe: 32, ignite: 1,
      speed: 38, leash: 110, role: 'ranged', shotSpeed: 280, color: '#c2a6ea',
      note: 'A bursting bolt. Lights every tar pit inside the blast.'
    }),
    arthur: U({
      id: 'arthur', name: 'Arthur', zh: '亞瑟', group: 'Special',
      cost: 0, squad: 1, hp: 1100, armor: 7, dmg: 30, interval: 0.7, speed: 64, leash: 80,
      unique: true, hero: true, radius: 8, color: '#ffd56a',
      note: 'The captain. He holds the courtyard. If he dies, the siege is lost.'
    }),

    mob: U({
      id: 'mob', name: 'Mob', zh: '暴民', team: 'enemy', group: 'Horde',
      hp: 30, dmg: 5, speed: 50, bounty: 4, color: '#8d5a44', threat: 0,
      note: 'Unarmored and endless. Walls and spikes exist because of them.'
    }),
    raider: U({
      id: 'raider', name: 'Raider', zh: '劫掠者', team: 'enemy', group: 'Horde',
      hp: 48, dmg: 7, speed: 54, bounty: 6, color: '#d25a42', threat: 1,
      note: 'Meaner than a mob, still dies to a steady volley.'
    }),
    bandit: U({
      id: 'bandit', name: 'Bandit', zh: '斧匪', team: 'enemy', group: 'Infantry',
      hp: 56, dmg: 10, interval: 1, speed: 48, bounty: 6, color: '#b14432',
      note: 'Axes. They hurt shields more than spears do.'
    }),
    rebel: U({
      id: 'rebel', name: 'Rebel Spear', zh: '叛矛兵', team: 'enemy', group: 'Infantry',
      hp: 58, dmg: 8, range: 22, speed: 46, bounty: 6, color: '#c46a48',
      note: 'Same idea as your spearmen, pointed the other way.'
    }),
    footman: U({
      id: 'footman', name: 'Footman', zh: '步兵', team: 'enemy', group: 'Infantry',
      hp: 82, armor: 2, dmg: 11, speed: 46, bounty: 8, color: '#e08458', threat: 2,
      note: 'The ranked enemy infantry. They chop gates if nobody shoots them.'
    }),
    shieldman: U({
      id: 'shieldman', name: 'Shieldman', zh: '盾兵', team: 'enemy', group: 'Infantry',
      hp: 136, armor: 6, dmg: 8, range: 16, speed: 36, bounty: 9, color: '#b47868', threat: 2,
      note: 'Soaks arrows. Crossbows and hammers are the answer.'
    }),
    berserker: U({
      id: 'berserker', name: 'Berserker', zh: '狂戰士', team: 'enemy', group: 'Infantry',
      hp: 74, dmg: 15, interval: 0.62, speed: 58, bounty: 8, color: '#ef4540', threat: 3,
      note: 'Fast and fragile. They shred a thin line and then fall over.'
    }),
    earcher: U({
      id: 'earcher', name: 'Enemy Archer', zh: '敵弓', team: 'enemy', group: 'Ranged',
      hp: 38, dmg: 7, range: 175, interval: 0.95, speed: 40, bounty: 7, role: 'ranged',
      ignite: 0.15, color: '#d4924a', threat: 3,
      note: 'Shoots over walls. A screen of bodies soaks the arrows meant for towers.'
    }),
    poacher: U({
      id: 'poacher', name: 'Poacher', zh: '獵弓', team: 'enemy', group: 'Ranged',
      hp: 40, dmg: 11, range: 230, interval: 1.2, speed: 40, bounty: 8, role: 'ranged',
      color: '#a68448', threat: 4,
      note: 'Long shots. They stand off and pick at whatever is tall.'
    }),
    ecross: U({
      id: 'ecross', name: 'Enemy Crossbow', zh: '敵弩', team: 'enemy', group: 'Ranged',
      hp: 54, armor: 1, dmg: 16, range: 185, interval: 1.25, speed: 36, bounty: 9,
      pierce: 0.45, role: 'ranged', color: '#8a5040', threat: 5,
      note: 'Punches plate. Do not leave knights standing in the open.'
    }),
    wolf: U({
      id: 'wolf', name: 'Wolf Rider', zh: '狼騎', team: 'enemy', group: 'Cavalry',
      hp: 96, armor: 2, dmg: 14, interval: 0.75, speed: 104, bounty: 11, cavalry: true,
      color: '#e0a04a', threat: 6,
      note: 'Fast. Pikes, stakes, and tar are how a wall survives them.'
    }),
    eknight: U({
      id: 'eknight', name: 'Enemy Knight', zh: '敵騎士', team: 'enemy', group: 'Cavalry',
      hp: 156, armor: 5, dmg: 18, interval: 0.85, speed: 90, bounty: 14, cavalry: true,
      color: '#f0ddb0', threat: 7,
      note: 'A real charge. Spears alone will not enjoy this.'
    }),
    doom: U({
      id: 'doom', name: 'Doom Knight', zh: '黑騎士', team: 'enemy', group: 'Cavalry',
      hp: 210, armor: 7, dmg: 22, interval: 0.9, speed: 78, bounty: 18, cavalry: true,
      color: '#7a3858', threat: 9,
      note: 'Heavy horse. Crossbow towers should look at them early.'
    }),
    ram: U({
      id: 'ram', name: 'Battering Ram', zh: '衝車', team: 'enemy', group: 'Siege',
      hp: 640, armor: 3, dmg: 12, interval: 1.3, speed: 28, bounty: 30, bonusSiege: 6.5,
      trample: true, role: 'ram', radius: 10, aggro: 26, color: '#6a5344', threat: 16,
      note: 'Ignores your soldiers and breaks stone. Kill it before the gate goes.'
    }),
    ecatapult: U({
      id: 'ecatapult', name: 'Catapult', zh: '投石車', team: 'enemy', group: 'Siege',
      hp: 250, armor: 1, dmg: 26, range: 270, interval: 2.4, speed: 20, bounty: 28,
      aoe: 40, bonusSiege: 1.35, role: 'artillery', radius: 10, color: '#8a7048', threat: 14,
      shotSpeed: 210,
      note: 'Stops far back and throws stones at the keep and the wall in front of it.'
    }),
    ogre: U({
      id: 'ogre', name: 'Ogre', zh: '巨魔', team: 'enemy', group: 'Siege',
      hp: 520, armor: 3, dmg: 22, interval: 1.15, speed: 34, bounty: 32, bonusSiege: 2.5,
      trample: true, radius: 10, color: '#7ea04a', threat: 12,
      note: 'Walks through a line and hits walls like a small ram.'
    }),
    warlord: U({
      id: 'warlord', name: 'Warlord', zh: '攻城將', team: 'enemy', group: 'Siege',
      hp: 2800, armor: 8, dmg: 34, interval: 0.68, speed: 32, bounty: 180, bonusSiege: 1.7,
      boss: true, radius: 12, color: '#f4efe0', threat: 20,
      note: 'The last day. He cuts through a company and then the gate. Focus him.'
    })
  };

  const MATERIALS = {
    palisade: M({
      id: 'palisade', name: 'Palisade', zh: '木柵', cost: 12, hp: 280, color: '#8d6b3c',
      note: 'Fast wood. Enough for the first days if towers are killing the crowd.'
    }),
    stone: M({
      id: 'stone', name: 'Stone Wall', zh: '石牆', cost: 30, hp: 680, color: '#9aa0a6',
      note: 'The real wall. Rams still break it; mobs take a long time.'
    }),
    iron: M({
      id: 'iron', name: 'Iron Wall', zh: '鐵牆', cost: 54, hp: 1200, color: '#6e7884',
      note: 'Slow to raise, miserable to chew. Put it on the gap flanks.'
    }),
    barricade: M({
      id: 'barricade', name: 'Barricade', zh: '拒馬', cost: 8, hp: 150, color: '#6e5340',
      note: 'Cheap delay. Not a plan, a pause.'
    }),
    woodgate: M({
      id: 'woodgate', name: 'Wood Gate', zh: '木門', group: 'Gates', cost: 18, hp: 210, color: '#c4925a',
      kind: 'gate',
      note: 'A door with less health than the wall beside it, so it is where the breach starts.'
    }),
    irongate: M({
      id: 'irongate', name: 'Iron Gate', zh: '鐵門', group: 'Gates', cost: 44, hp: 760, color: '#5c6670',
      kind: 'gate',
      note: 'The kill-gap with a lid. They still have to break it before they walk through.'
    }),
    spikes: M({
      id: 'spikes', name: 'Spikes', zh: '地刺', group: 'Traps', kind: 'trap', cost: 12, hp: 0, solid: false,
      hazard: 8, cavalryMul: 1.85, slow: 0.8, color: '#c8c2b4',
      note: 'Walkable. Anyone who stops on them to chop a wall bleeds the whole time.'
    }),
    stakes: M({
      id: 'stakes', name: 'Stakes', zh: '抗騎樁', group: 'Traps', kind: 'trap', cost: 14, hp: 190, color: '#7d5b34',
      thorns: 9,
      note: 'A solid anti-horse obstacle. Cavalry that strike it take thorns back.'
    }),
    tar: M({
      id: 'tar', name: 'Tar', zh: '瀝青', group: 'Traps', kind: 'trap', cost: 9, hp: 0, solid: false,
      tar: true, slow: 0.46, cavalrySlow: 0.28, color: '#2a2420',
      note: 'Slows everyone who wades through, horses most. Archers and mages set it burning.'
    }),
    caltrops: M({
      id: 'caltrops', name: 'Caltrops', zh: '蒺藜', group: 'Traps', kind: 'trap', cost: 7, hp: 0, solid: false,
      charges: 18, spike: 14, color: '#d2c29a',
      note: 'One bite per soldier, then the pile is gone. Good on the first tiles of the approach.'
    }),
    watch: M({
      id: 'watch', name: 'Watchtower', zh: '木箭塔', group: 'Towers', kind: 'tower', cost: 58, hp: 360,
      range: 260, dmg: 10, interval: 0.46, color: '#7ea05a',
      note: 'Cheap arrows, all day. The first tower you should understand.'
    }),
    stonetower: M({
      id: 'stonetower', name: 'Stone Tower', zh: '石箭塔', group: 'Towers', kind: 'tower', cost: 100, hp: 620,
      range: 290, dmg: 14, interval: 0.44, color: '#b0b6bc',
      note: 'A watchtower that survives the archers shooting back.'
    }),
    crossbowtower: M({
      id: 'crossbowtower', name: 'Crossbow Tower', zh: '弩塔', group: 'Towers', kind: 'tower', cost: 140, hp: 500,
      range: 280, dmg: 24, interval: 0.9, pierce: 0.4, color: '#4e7594',
      note: 'The ram killer you can afford before a ballista line.'
    }),
    ballista: M({
      id: 'ballista', name: 'Ballista', zh: '巨弩塔', group: 'Towers', kind: 'tower', cost: 168, hp: 420,
      range: 340, dmg: 52, interval: 1.55, pierce: 0.15, shotPierce: 3, color: '#9a7a48', shotSpeed: 520,
      note: 'A bolt that keeps going through the file behind the first target.'
    }),
    catapult: M({
      id: 'catapult', name: 'Catapult Tower', zh: '投石塔', group: 'Towers', kind: 'tower', cost: 176, hp: 380,
      range: 320, dmg: 30, interval: 2.15, aoe: 40, color: '#8a6844', shotSpeed: 230,
      note: 'Lobs into the thickest part of the horde. Useless against a single wolf.'
    }),
    spire: M({
      id: 'spire', name: 'Mage Spire', zh: '魔法塔', group: 'Towers', kind: 'tower', cost: 172, hp: 340,
      range: 190, dmg: 18, interval: 1.15, aoe: 34, ignite: 1, color: '#7a68a0', shotSpeed: 300,
      note: 'Splash, and it lights tar. Build it behind a pitch field.'
    }),
    keep: M({
      id: 'keep', name: 'Keep', zh: '主堡', kind: 'keep', list: false, paint: false,
      cost: 0, hp: 3000, w: 3, h: 3, color: '#e0c48a',
      note: 'The thing you are not allowed to lose.'
    })
  };

  const ALLY_ORDER = [
    'peasant', 'spear', 'sword', 'axe', 'pike', 'halberd', 'shield', 'hammer',
    'archer', 'longbow', 'crossbow',
    'outrider', 'knight', 'lancer',
    'paladin', 'monk', 'mage', 'arthur'
  ];

  const ENEMY_ORDER = [
    'mob', 'raider', 'bandit', 'rebel', 'footman', 'shieldman', 'berserker',
    'earcher', 'poacher', 'ecross',
    'wolf', 'eknight', 'doom',
    'ram', 'ecatapult', 'ogre', 'warlord'
  ];

  const MATERIAL_ORDER = [
    'palisade', 'stone', 'iron', 'barricade',
    'woodgate', 'irongate',
    'spikes', 'stakes', 'tar', 'caltrops',
    'watch', 'stonetower', 'crossbowtower', 'ballista', 'catapult', 'spire'
  ];

  const DAYS = [
    {
      name: 'First smoke',
      hint: 'Paint a long wall across the field and leave a gap, or seal it shut. Hire ×10 if you want the ground covered in people. Towers pay for themselves.',
      bonus: 150,
      groups: [
        { side: 'west', id: 'mob', count: 48, every: 0.26 },
        { side: 'west', id: 'raider', count: 28, every: 0.34, delay: 6 }
      ]
    },
    {
      name: 'Spears in the grass',
      hint: 'Put spearmen and shields in the gap. Peasants behind them still add damage, but they should not be the only rank.',
      bonus: 170,
      groups: [
        { side: 'west', id: 'mob', count: 40, every: 0.22 },
        { side: 'west', id: 'rebel', count: 36, every: 0.28, delay: 3 },
        { side: 'west', id: 'bandit', count: 24, every: 0.32, delay: 8 }
      ]
    },
    {
      name: 'Shields and bows',
      hint: 'Enemy archers shoot over walls. Towers live longer than your own archers. A crowd in front of a tower soaks arrows.',
      bonus: 190,
      groups: [
        { side: 'west', id: 'footman', count: 34, every: 0.28 },
        { side: 'west', id: 'shieldman', count: 22, every: 0.36, delay: 4 },
        { side: 'west', id: 'earcher', count: 30, every: 0.3, delay: 2 }
      ]
    },
    {
      name: 'North road',
      hint: 'They are coming from the north as well. A wall only around the keep will be walked around. One line across the field stops every side.',
      bonus: 210,
      groups: [
        { side: 'west', id: 'footman', count: 36, every: 0.26 },
        { side: 'north', id: 'earcher', count: 26, every: 0.32, delay: 2 },
        { side: 'west', id: 'wolf', count: 18, every: 0.4, delay: 7 }
      ]
    },
    {
      name: 'Riders',
      hint: 'Horses hate pikes, stakes, and tar. Put the pikes in the gap and the stakes just in front of it.',
      bonus: 240,
      groups: [
        { side: 'west', id: 'wolf', count: 26, every: 0.32 },
        { side: 'north', id: 'eknight', count: 16, every: 0.45, delay: 5 },
        { side: 'west', id: 'footman', count: 32, every: 0.24, delay: 1 },
        { side: 'west', id: 'ecross', count: 18, every: 0.4, delay: 6 }
      ]
    },
    {
      name: 'Three sides',
      hint: 'South opens today. If your line does not reach both map edges, they will find the end of it.',
      bonus: 270,
      groups: [
        { side: 'west', id: 'berserker', count: 36, every: 0.22 },
        { side: 'north', id: 'eknight', count: 18, every: 0.4, delay: 4 },
        { side: 'south', id: 'earcher', count: 28, every: 0.3, delay: 2 },
        { side: 'west', id: 'shieldman', count: 18, every: 0.36, delay: 6 }
      ]
    },
    {
      name: 'The rams',
      hint: 'Rams walk through soldiers and break walls. Crossbow towers and ballistae should be shooting them, not the mob in front.',
      bonus: 310,
      groups: [
        { side: 'west', id: 'footman', count: 40, every: 0.22 },
        { side: 'west', id: 'ram', count: 3, every: 2.2, delay: 8 },
        { side: 'north', id: 'eknight', count: 16, every: 0.42, delay: 5 },
        { side: 'north', id: 'ecross', count: 20, every: 0.34, delay: 3 }
      ]
    },
    {
      name: 'Stones from the hill',
      hint: 'Catapults stop at long range. Outriders placed near the wall will ride out to them and come back if they live.',
      bonus: 350,
      groups: [
        { side: 'north', id: 'ecatapult', count: 3, every: 3, delay: 4 },
        { side: 'west', id: 'ram', count: 3, every: 2.4, delay: 10 },
        { side: 'south', id: 'doom', count: 14, every: 0.55, delay: 8 },
        { side: 'west', id: 'earcher', count: 34, every: 0.24, delay: 1 },
        { side: 'west', id: 'footman', count: 28, every: 0.26, delay: 2 }
      ]
    },
    {
      name: 'Ogres',
      hint: 'Ogres trample a line and hit stone hard. A second wall behind the first is no longer a luxury.',
      bonus: 390,
      groups: [
        { side: 'west', id: 'ogre', count: 3, every: 3.5, delay: 10 },
        { side: 'west', id: 'doom', count: 18, every: 0.48, delay: 6 },
        { side: 'north', id: 'wolf', count: 24, every: 0.3, delay: 2 },
        { side: 'west', id: 'footman', count: 48, every: 0.18 },
        { side: 'south', id: 'poacher', count: 16, every: 0.4, delay: 4 }
      ]
    },
    {
      name: 'The warlord',
      hint: 'He arrives after the army. Kill the rams, keep Arthur inside, and put every crossbow on the warlord once he is in range.',
      bonus: 420,
      groups: [
        { side: 'west', id: 'mob', count: 70, every: 0.16 },
        { side: 'west', id: 'footman', count: 40, every: 0.22, delay: 2 },
        { side: 'north', id: 'wolf', count: 22, every: 0.34, delay: 4 },
        { side: 'south', id: 'earcher', count: 30, every: 0.26, delay: 3 },
        { side: 'west', id: 'doom', count: 16, every: 0.5, delay: 8 },
        { side: 'west', id: 'ram', count: 4, every: 2, delay: 9 },
        { side: 'north', id: 'ecatapult', count: 2, every: 3, delay: 6 },
        { side: 'west', id: 'warlord', count: 1, every: 1, delay: 18 }
      ]
    }
  ];

  const MODES = {
    glory: {
      id: 'glory',
      name: 'Glory Siege',
      zh: '光榮堅守',
      summary: 'Hold the keep for 10 days. Each dawn is a larger army. Spend gold on bodies, walls, towers, and traps.',
      win: 'survive',
      days: DAYS,
      startGold: 900
    }
  };

  function validateData() {
    ALLY_ORDER.forEach(function (id) {
      if (!UNITS[id] || UNITS[id].team !== 'ally') throw new Error('ally ' + id);
    });
    ENEMY_ORDER.forEach(function (id) {
      if (!UNITS[id] || UNITS[id].team !== 'enemy') throw new Error('enemy ' + id);
    });
    MATERIAL_ORDER.forEach(function (id) {
      if (!MATERIALS[id]) throw new Error('material ' + id);
    });
    DAYS.forEach(function (day) {
      if (!day.groups || !day.groups.length) throw new Error('day ' + day.name);
      day.groups.forEach(function (g) {
        if (!UNITS[g.id] || UNITS[g.id].team !== 'enemy') throw new Error(day.name + ' ' + g.id);
        if (!(g.count > 0) || !(g.every > 0)) throw new Error('wave ' + day.name);
      });
    });
  }

  validateData();

  root.CastleData = {
    UNITS: UNITS,
    MATERIALS: MATERIALS,
    ALLY_ORDER: ALLY_ORDER,
    ENEMY_ORDER: ENEMY_ORDER,
    MATERIAL_ORDER: MATERIAL_ORDER,
    DAYS: DAYS,
    MODES: MODES,
    TILE: 30,
    COLS: 36,
    ROWS: 22,
    validateData: validateData
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

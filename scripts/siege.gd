class_name Siege
extends RefCounted

const TILE := 30
const COLS := 36
const ROWS := 22
const PREP_REFUND := 0.85
const BATTLE_REFUND := 0.4
const UNIT_CAP := 1600
const HASH := 48
const DIRS: Array[Vector2i] = [Vector2i(1, 0), Vector2i(0, 1), Vector2i(0, -1), Vector2i(-1, 0)]

var mode: Dictionary
var days: Array
var rng_state: int
var grid: Array
var units: Array
var buildings: Array
var shots: Array
var floaters: Array
var cells: Dictionary
var buf: Array
var seq: int
var gold: int
var day: int
var phase: String
var clock: float
var schedule: Array
var spawn_i: int
var last_spawn: float
var clear_hold: float
var enrage: bool
var defeat: String
var message: String
var slain: int
var fallen: int
var peak_ally: int
var peak_foe: int
var live_ally: int
var live_foe: int
var live_mats: int
var roster: Dictionary
var built: Dictionary
var flow_dirty: bool
var banner
var keep
var flow_dist: Array
var flow_dx: Array
var flow_dy: Array
var app_dist: Array
var app_dx: Array
var app_dy: Array


class Unit:
	var uid: int
	var def: Dictionary
	var team: String
	var x: float
	var y: float
	var hp: float
	var cd: float
	var think: float
	var anchor_x: float
	var anchor_y: float
	var target
	var b_target
	var alive: bool
	var hit_flash: float
	var swing: float
	var swing_kind: String
	var guard: float
	var trap_id: int
	var shape: String


class Building:
	var id: int
	var def: Dictionary
	var tx: int
	var ty: int
	var w: int
	var h: int
	var hp: float
	var max_hp: float
	var cd: float
	var alive: bool
	var hit_flash: float
	var burn: float
	var spread: float
	var charges: int
	var guard: float


class Shot:
	var x: float
	var y: float
	var vx: float
	var vy: float
	var left: float
	var team: String
	var attacker: Dictionary
	var aoe: float
	var ignite: float
	var pierce: int
	var aim
	var target
	var hit_buildings: bool
	var kind: String
	var seen: Array
	var alive: bool


static func _i32(n: int) -> int:
	n = n & 0xFFFFFFFF
	if n >= 0x80000000:
		n -= 0x100000000
	return n


static func _bor(a: int, b: int) -> int:
	return _i32(_i32(a) | _i32(b))


static func _bxor(a: int, b: int) -> int:
	return _i32(_i32(a) ^ _i32(b))


static func _usr(n: int, bits: int) -> int:
	return (n & 0xFFFFFFFF) >> bits


static func _imul(a: int, b: int) -> int:
	return _i32(_i32(a) * _i32(b))


static func _mulberry(state: int) -> Dictionary:
	var a := _i32(state)
	a = _i32(a + 0x6D2B79F5)
	var t := _imul(_bxor(a, _usr(a, 15)), _bor(1, a))
	var inner := _imul(_bxor(t, _usr(t, 7)), _bor(61, t))
	t = _bxor(t + inner, t)
	var bits := _bxor(t, _usr(t, 14)) & 0xFFFFFFFF
	return {"s": a, "v": float(bits) / 4294967296.0}


static func create(opts: Dictionary = {}) -> Siege:
	var game := Siege.new()
	game._boot(opts)
	return game


func _init() -> void:
	grid = []
	units = []
	buildings = []
	shots = []
	floaters = []
	cells = {}
	buf = []
	schedule = []
	roster = {}
	built = {}
	flow_dist = []
	flow_dx = []
	flow_dy = []
	app_dist = []
	app_dx = []
	app_dy = []
	days = []
	mode = {}
	defeat = ""
	message = ""
	phase = "prep"
	banner = null
	keep = null


func roll() -> float:
	var result := _mulberry(rng_state)
	rng_state = int(result.s)
	return float(result.v)


func _boot(opts: Dictionary) -> void:
	var data := CastleData.get_data()
	var mode_id := str(opts.get("mode", "glory"))
	mode = data.modes[mode_id] if data.modes.has(mode_id) else data.modes.glory
	days = mode.days
	var seed := int(Time.get_ticks_msec()) % 1000000
	if opts.has("seed"):
		seed = int(opts.seed)
	rng_state = seed & 0xFFFFFFFF
	seq = 1
	gold = int(mode.startGold)
	if opts.has("gold"):
		gold = int(opts.gold)
	day = 0
	phase = "prep"
	clock = 0.0
	spawn_i = 0
	last_spawn = 0.0
	clear_hold = 0.0
	enrage = false
	defeat = ""
	message = "Paint a wall, then hire a host. Arthur must live, and so must the keep."
	slain = 0
	fallen = 0
	peak_ally = 0
	peak_foe = 0
	live_ally = 0
	live_foe = 0
	live_mats = 0
	flow_dirty = true
	banner = null
	keep = null
	grid = []
	grid.resize(COLS * ROWS)
	units = []
	buildings = []
	shots = []
	floaters = []
	cells = {}
	buf = []
	schedule = []
	roster = {}
	built = {}
	_ensure_flow()
	_place_keep()
	if not bool(opts.get("bare", false)):
		_add_starter()
	if bool(opts.get("battle", false)):
		phase = "battle"
		schedule = []
		spawn_i = 0
		last_spawn = 9999.0
	recount()


func _ensure_flow() -> void:
	var n := COLS * ROWS
	if flow_dist.size() == n:
		return
	flow_dist.resize(n)
	flow_dx.resize(n)
	flow_dy.resize(n)
	app_dist.resize(n)
	app_dx.resize(n)
	app_dy.resize(n)


func _place_keep() -> void:
	_spawn_building("keep", 31, 9, true)


func _add_starter() -> void:
	var x0 := 28
	var x1 := 34
	var y0 := 7
	var y1 := 15
	for y in range(y0, y1 + 1):
		var left := "woodgate" if (y == 10 or y == 11) else "stone"
		_spawn_building(left, x0, y, true)
		_spawn_building("stone", x1, y, true)
	for x in range(x0 + 1, x1):
		_spawn_building("stone", x, y0, true)
		_spawn_building("stone", x, y1, true)
	var archers := [[29, 8], [29, 12], [29, 13], [29, 14], [30, 8], [30, 12], [30, 13], [30, 14]]
	for p in archers:
		spawn_unit("archer", (float(p[0]) + 0.5) * TILE, (float(p[1]) + 0.5) * TILE, "ally")
	spawn_unit("arthur", 30.5 * TILE, 11.5 * TILE, "ally")


func _can_play() -> bool:
	return phase == "prep" or phase == "battle"


func _idx(tx: int, ty: int) -> int:
	return ty * COLS + tx


func _in_map(tx: int, ty: int) -> bool:
	return tx >= 0 and ty >= 0 and tx < COLS and ty < ROWS


func _dist2(ax: float, ay: float, bx: float, by: float) -> float:
	var dx := ax - bx
	var dy := ay - by
	return dx * dx + dy * dy


func _hypot(x: float, y: float) -> float:
	var length := sqrt(x * x + y * y)
	return length if length > 0.0 else 1.0


func _hkey(ix: int, iy: int) -> int:
	return _imul(ix, 73856093) ^ _imul(iy, 19349663)


func _building_at(tx: int, ty: int):
	if not _in_map(tx, ty):
		return null
	return grid[_idx(tx, ty)]


func _solid_at(tx: int, ty: int):
	var b = _building_at(tx, ty)
	if b != null and b.alive and bool(b.def.solid):
		return b
	return null


func _overlaps_solid(x: float, y: float, rad: float) -> bool:
	var pts: Array[Vector2] = [Vector2.ZERO, Vector2(rad, 0), Vector2(-rad, 0), Vector2(0, rad), Vector2(0, -rad)]
	for p in pts:
		var tx := floori((x + p.x) / TILE)
		var ty := floori((y + p.y) / TILE)
		if not _in_map(tx, ty):
			return true
		if _solid_at(tx, ty) != null:
			return true
	return false


func _spawn_building(id: String, tx: int, ty: int, free: bool):
	var def: Dictionary = CastleData.materials().get(id, {})
	if def.is_empty():
		return null
	var w := int(def.w) if def.has("w") else 1
	var h := int(def.h) if def.has("h") else 1
	if tx < 0 or ty < 0 or tx + w > COLS or ty + h > ROWS:
		return null
	for yy in range(ty, ty + h):
		for xx in range(tx, tx + w):
			if grid[_idx(xx, yy)] != null:
				return null
	if not free and gold < int(def.cost):
		return null
	var b := Building.new()
	b.id = seq
	seq += 1
	b.def = def
	b.tx = tx
	b.ty = ty
	b.w = w
	b.h = h
	b.hp = float(def.hp)
	b.max_hp = float(def.hp)
	b.cd = roll() * float(def.interval)
	b.alive = true
	b.hit_flash = 0.0
	b.burn = 0.0
	b.spread = 1.0
	b.charges = int(def.charges)
	b.guard = 0.0
	for yy in range(ty, ty + h):
		for xx in range(tx, tx + w):
			grid[_idx(xx, yy)] = b
	buildings.append(b)
	flow_dirty = true
	if str(def.kind) == "keep":
		keep = b
	if not free:
		gold -= int(def.cost)
	return b


func place_building(tx: int, ty: int, id: String) -> Dictionary:
	if not _can_play():
		return {"ok": false, "reason": "phase"}
	var mats := CastleData.materials()
	if not mats.has(id):
		return {"ok": false, "reason": "bad"}
	var def: Dictionary = mats[id]
	if str(def.kind) == "keep":
		return {"ok": false, "reason": "bad"}
	var w := int(def.w) if def.has("w") else 1
	var h := int(def.h) if def.has("h") else 1
	if tx < 0 or ty < 0 or tx + w > COLS or ty + h > ROWS:
		return {"ok": false, "reason": "bounds"}
	for yy in range(ty, ty + h):
		for xx in range(tx, tx + w):
			if grid[_idx(xx, yy)] != null:
				return {"ok": false, "reason": "occupied"}
	if gold < int(def.cost):
		return {"ok": false, "reason": "gold"}
	var b = _spawn_building(id, tx, ty, false)
	recount()
	return {"ok": b != null, "building": b, "reason": "ok" if b != null else "blocked"}


func _shape_of(def: Dictionary) -> String:
	if bool(def.cavalry):
		return "triangle"
	if str(def.role) == "ranged" or str(def.role) == "artillery":
		return "diamond"
	if str(def.role) == "ram" or bool(def.boss):
		return "square"
	return "circle"


func spawn_unit(def_id: String, x: float, y: float, team: String = ""):
	var table := CastleData.units()
	if not table.has(def_id):
		return null
	var def: Dictionary = table[def_id]
	var u := Unit.new()
	u.uid = seq
	seq += 1
	u.def = def
	u.team = team if team != "" else str(def.team)
	u.x = x
	u.y = y
	u.hp = float(def.hp)
	u.cd = roll() * float(def.interval)
	u.think = roll() * 0.3
	u.anchor_x = x
	u.anchor_y = y
	u.target = null
	u.b_target = null
	u.alive = true
	u.hit_flash = 0.0
	u.swing = 0.0
	u.swing_kind = "hit"
	u.guard = 0.0
	u.trap_id = 0
	u.shape = _shape_of(def)
	units.append(u)
	return u


func _living_of(def_id: String) -> int:
	var n := 0
	for u in units:
		if u.alive and str(u.def.id) == def_id:
			n += 1
	return n


func place_units(tx: int, ty: int, def_id: String, count: int) -> Dictionary:
	if not _can_play():
		return {"ok": false, "reason": "phase", "placed": 0}
	var table := CastleData.units()
	if not table.has(def_id):
		return {"ok": false, "reason": "bad", "placed": 0}
	var def: Dictionary = table[def_id]
	if str(def.team) != "ally":
		return {"ok": false, "reason": "bad", "placed": 0}
	if bool(def.unique) and _living_of(def_id) >= 1:
		return {"ok": false, "reason": "unique", "placed": 0}
	if float(def.cost) > 0.0 and gold < int(def.cost):
		return {"ok": false, "reason": "gold", "placed": 0}
	if units.size() >= UNIT_CAP:
		return {"ok": false, "reason": "cap", "placed": 0}
	_rebuild_hash()
	var placed := 0
	var want := maxi(0, count)
	var rad := 0
	while placed < want and rad < 26:
		var tiles := _ring(tx, ty, rad)
		for tile in tiles:
			if placed >= want:
				break
			var spots := _anchors(int(tile.x), int(tile.y))
			for spot in spots:
				if placed >= want:
					break
				if units.size() >= UNIT_CAP:
					break
				if bool(def.unique) and placed + _living_of(def_id) >= 1:
					break
				if float(def.cost) > 0.0 and gold < int(def.cost):
					recount()
					return {"ok": placed > 0, "reason": "ok" if placed > 0 else "gold", "placed": placed}
				if _overlaps_solid(spot.x, spot.y, float(def.radius)):
					continue
				if _too_close(spot.x, spot.y, 11.0):
					continue
				var u = spawn_unit(def_id, spot.x, spot.y, "ally")
				if u == null:
					continue
				if float(def.cost) > 0.0:
					gold -= int(def.cost)
				_hash_insert(u)
				placed += 1
		rad += 1
	recount()
	if placed == 0:
		return {"ok": false, "reason": "blocked", "placed": 0}
	return {"ok": true, "reason": "ok", "placed": placed}


func _ring(tx: int, ty: int, rad: int) -> Array:
	if rad == 0:
		return [Vector2i(tx, ty)]
	var out: Array = []
	for i in range(-rad, rad + 1):
		out.append(Vector2i(tx + i, ty - rad))
		out.append(Vector2i(tx + i, ty + rad))
	for i in range(-rad + 1, rad):
		out.append(Vector2i(tx - rad, ty + i))
		out.append(Vector2i(tx + rad, ty + i))
	return out


func _anchors(tx: int, ty: int) -> Array:
	if not _in_map(tx, ty):
		return []
	var fr := [0.28, 0.72]
	var pts: Array = []
	for a in fr:
		for b in fr:
			pts.append(Vector2((tx + a) * TILE, (ty + b) * TILE))
	return pts


func _too_close(x: float, y: float, minimum: float) -> bool:
	var found := _query(x, y, minimum)
	var min2 := minimum * minimum
	for o in found:
		if not o.alive:
			continue
		if _dist2(o.x, o.y, x, y) < min2:
			return true
	return false


func _refund(cost: float, frac: float) -> int:
	var rate := PREP_REFUND if phase == "prep" else BATTLE_REFUND
	return int(floor(cost * frac * rate))


func _clear_building(b: Building) -> void:
	if b == null:
		return
	b.alive = false
	b.hp = 0.0
	for yy in range(b.ty, b.ty + b.h):
		for xx in range(b.tx, b.tx + b.w):
			if grid[_idx(xx, yy)] == b:
				grid[_idx(xx, yy)] = null
	flow_dirty = true


func _bury(u: Unit) -> void:
	u.alive = false
	u.hp = 0.0
	units.erase(u)


func sell_at(px: float, py: float) -> Dictionary:
	if not _can_play():
		return {"ok": false, "reason": "phase"}
	var tx := floori(px / TILE)
	var ty := floori(py / TILE)
	var b = _building_at(tx, ty)
	if b != null and b.alive and str(b.def.kind) != "keep":
		var frac := 1.0
		if b.max_hp > 0.0:
			frac = maxf(0.0, b.hp / b.max_hp)
		elif float(b.def.charges) > 0.0:
			frac = float(b.charges) / float(b.def.charges)
		var gained := _refund(float(b.def.cost), frac)
		_clear_building(b)
		buildings.erase(b)
		gold += gained
		recount()
		return {"ok": true, "gold": gained, "kind": "building"}
	var best = null
	var best_d := 22.0 * 22.0
	for u in units:
		if not u.alive or u.team != "ally" or bool(u.def.hero):
			continue
		var d := _dist2(u.x, u.y, px, py)
		if d < best_d:
			best_d = d
			best = u
	if best == null:
		return {"ok": false, "reason": "empty"}
	var unit_frac := maxf(0.0, best.hp / float(best.def.hp))
	var unit_gold := _refund(float(best.def.cost), unit_frac) if float(best.def.cost) > 0.0 else 0
	_bury(best)
	gold += unit_gold
	recount()
	return {"ok": true, "gold": unit_gold, "kind": "unit"}


func repair_at(px: float, py: float) -> Dictionary:
	if not _can_play():
		return {"ok": false, "reason": "phase"}
	var tx := floori(px / TILE)
	var ty := floori(py / TILE)
	var b = _building_at(tx, ty)
	if b != null and b.alive and b.max_hp > 0.0 and b.hp < b.max_hp - 0.5 and str(b.def.kind) != "trap":
		var missing: float = 1.0 - float(b.hp) / float(b.max_hp)
		var base := float(b.def.cost) if float(b.def.cost) > 0.0 else maxf(90.0, float(roundi(b.max_hp * 0.08)))
		var cost := maxi(1, ceili(base * missing * 0.55))
		if gold < cost:
			return {"ok": false, "reason": "gold"}
		gold -= cost
		b.hp = b.max_hp
		b.burn = 0.0
		return {"ok": true, "cost": cost, "kind": "building"}
	var best = null
	var best_d := 24.0 * 24.0
	for u in units:
		if not u.alive or u.team != "ally":
			continue
		if u.hp >= float(u.def.hp) - 0.5:
			continue
		var d := _dist2(u.x, u.y, px, py)
		if d < best_d:
			best_d = d
			best = u
	if best == null:
		return {"ok": false, "reason": "empty"}
	var missing_u: float = 1.0 - float(best.hp) / float(best.def.hp)
	var base_cost := float(best.def.cost)
	if base_cost <= 0.0:
		base_cost = 8.0
	var unit_cost := maxi(1, ceili(base_cost * missing_u * 0.6))
	if gold < unit_cost:
		return {"ok": false, "reason": "gold"}
	gold -= unit_cost
	best.hp = float(best.def.hp)
	return {"ok": true, "cost": unit_cost, "kind": "unit"}


func start_day() -> Dictionary:
	if phase != "prep":
		return {"ok": false}
	var info: Dictionary = days[day]
	phase = "battle"
	clock = 0.0
	spawn_i = 0
	clear_hold = 0.0
	enrage = false
	defeat = ""
	schedule = _build_schedule(info)
	last_spawn = float(schedule[schedule.size() - 1].t) if schedule.size() else 0.0
	flow_dirty = true
	banner = {"text": "Day %d" % (day + 1), "sub": str(info.name), "t": 2.8}
	message = str(info.hint)
	return {"ok": true}


func _build_schedule(info: Dictionary) -> Array:
	var ev: Array = []
	for group in info.groups:
		var delay := float(group.delay) if group.has("delay") and group.delay != null else 0.0
		var every := float(group.every)
		var count := int(group.count)
		for i in count:
			ev.append({
				"t": delay + float(i) * every,
				"id": str(group.id),
				"side": str(group.side) if group.has("side") else "west",
				"n": ev.size()
			})
	# Same-time spawns keep schedule order. Godot's sort does not, and the browser one does.
	ev.sort_custom(func(a, b):
		if float(a.t) == float(b.t):
			return int(a.n) < int(b.n)
		return float(a.t) < float(b.t)
	)
	return ev


func rebuild_flow() -> void:
	_ensure_flow()
	flow_dist.fill(-1)
	flow_dx.fill(0)
	flow_dy.fill(0)
	app_dist.fill(-1)
	app_dx.fill(0)
	app_dy.fill(0)
	if keep == null:
		flow_dirty = false
		return
	var qx: Array[int] = []
	var qy: Array[int] = []
	for y in range(keep.ty, keep.ty + keep.h):
		for x in range(keep.tx, keep.tx + keep.w):
			for d in DIRS:
				var nx := x + d.x
				var ny := y + d.y
				if not _in_map(nx, ny) or _solid_at(nx, ny) != null:
					continue
				var i := _idx(nx, ny)
				if int(flow_dist[i]) >= 0:
					continue
				flow_dist[i] = 0
				qx.append(nx)
				qy.append(ny)
	var qh := 0
	while qh < qx.size():
		var x := qx[qh]
		var y := qy[qh]
		qh += 1
		var base := int(flow_dist[_idx(x, y)])
		for d in DIRS:
			var nx := x + d.x
			var ny := y + d.y
			if not _in_map(nx, ny) or _solid_at(nx, ny) != null:
				continue
			var i := _idx(nx, ny)
			if int(flow_dist[i]) >= 0:
				continue
			flow_dist[i] = base + 1
			qx.append(nx)
			qy.append(ny)
	for y in ROWS:
		for x in COLS:
			var i := _idx(x, y)
			if int(flow_dist[i]) <= 0:
				continue
			var want := int(flow_dist[i]) - 1
			for d in DIRS:
				var nx := x + d.x
				var ny := y + d.y
				if not _in_map(nx, ny):
					continue
				if int(flow_dist[_idx(nx, ny)]) == want:
					flow_dx[i] = d.x
					flow_dy[i] = d.y
					break
	var ax: Array[int] = []
	var ay: Array[int] = []
	for y in ROWS:
		for x in COLS:
			if _solid_at(x, y) == null:
				continue
			var touch := false
			for d in DIRS:
				var nx := x + d.x
				var ny := y + d.y
				if _in_map(nx, ny) and int(flow_dist[_idx(nx, ny)]) >= 0:
					touch = true
			if not touch:
				continue
			for d in DIRS:
				var nx2 := x + d.x
				var ny2 := y + d.y
				if not _in_map(nx2, ny2) or _solid_at(nx2, ny2) != null:
					continue
				if int(flow_dist[_idx(nx2, ny2)]) >= 0:
					continue
				var i2 := _idx(nx2, ny2)
				if int(app_dist[i2]) >= 0:
					continue
				app_dist[i2] = 0
				ax.append(nx2)
				ay.append(ny2)
	var ah := 0
	while ah < ax.size():
		var x2 := ax[ah]
		var y2 := ay[ah]
		ah += 1
		var base2 := int(app_dist[_idx(x2, y2)])
		for d in DIRS:
			var nx := x2 + d.x
			var ny := y2 + d.y
			if not _in_map(nx, ny) or _solid_at(nx, ny) != null:
				continue
			if int(flow_dist[_idx(nx, ny)]) >= 0:
				continue
			var i := _idx(nx, ny)
			if int(app_dist[i]) >= 0:
				continue
			app_dist[i] = base2 + 1
			ax.append(nx)
			ay.append(ny)
	for y in ROWS:
		for x in COLS:
			var i := _idx(x, y)
			if int(app_dist[i]) <= 0:
				continue
			var want := int(app_dist[i]) - 1
			for d in DIRS:
				var nx := x + d.x
				var ny := y + d.y
				if not _in_map(nx, ny):
					continue
				if int(app_dist[_idx(nx, ny)]) == want:
					app_dx[i] = d.x
					app_dy[i] = d.y
					break
	flow_dirty = false


func _hash_insert(u: Unit) -> void:
	var ix := floori(u.x / HASH)
	var iy := floori(u.y / HASH)
	var key := _hkey(ix, iy)
	if not cells.has(key):
		cells[key] = []
	cells[key].append(u)


func _rebuild_hash() -> void:
	for cell in cells.values():
		cell.clear()
	for u in units:
		if u.alive:
			_hash_insert(u)


func _query(x: float, y: float, r: float) -> Array:
	buf = []
	var x0 := floori((x - r) / HASH)
	var x1 := floori((x + r) / HASH)
	var y0 := floori((y - r) / HASH)
	var y1 := floori((y + r) / HASH)
	for ix in range(x0, x1 + 1):
		for iy in range(y0, y1 + 1):
			var key := _hkey(ix, iy)
			if not cells.has(key):
				continue
			for item in cells[key]:
				buf.append(item)
	return buf


func _compute_damage(atk: Dictionary, target) -> float:
	var td: Dictionary = target.def
	var building := td.has("kind")
	var raw := float(atk.dmg) if atk.has("dmg") else 0.0
	if not building and float(atk.get("antiCav", 0)) > 0.0 and bool(td.cavalry):
		raw *= float(atk.antiCav)
	if not building and float(atk.get("antiArmor", 0)) > 0.0 and float(td.get("armor", 0)) >= 4.0:
		raw *= float(atk.antiArmor)
	var armor := float(td.get("armor", 0)) + float(target.guard)
	if atk.get("pierce", null) != null:
		armor *= float(atk.pierce)
	var dealt := raw - armor
	if building:
		if float(atk.get("bonusSiege", 0)) > 0.0:
			dealt = raw * float(atk.bonusSiege)
		elif str(atk.get("role", "")) == "ranged" or str(atk.get("role", "")) == "artillery":
			dealt = maxf(0.0, raw - armor) * 0.22
		else:
			dealt = maxf(0.0, raw - armor) * 0.42
		if dealt < 0.25:
			dealt = 0.25
	elif dealt < 1.0:
		dealt = 1.0
	return dealt


func _hurt_unit(u, dmg: float) -> void:
	if u == null or not u.alive or dmg <= 0.0:
		return
	u.hp -= dmg
	u.hit_flash = 0.08
	if u.hp > 0.0:
		return
	u.hp = 0.0
	u.alive = false
	if u.team == "enemy":
		slain += 1
		var bounty := int(u.def.bounty) if u.def.has("bounty") else 0
		gold += bounty
		if bounty >= 14 and floaters.size() < 24:
			floaters.append({"x": u.x, "y": u.y - 10.0, "text": "+%d" % bounty, "t": 0.9})
	else:
		fallen += 1
		if bool(u.def.hero):
			defeat = "arthur"


func _hurt_building(b, dmg: float) -> void:
	if b == null or not b.alive or not (b.max_hp > 0.0) or dmg <= 0.0:
		return
	b.hp -= dmg
	b.hit_flash = 0.1
	if b.hp > 0.0:
		return
	b.hp = 0.0
	_clear_building(b)
	if str(b.def.kind) == "keep":
		defeat = "keep"


func _ignite_at(x: float, y: float, chance: float) -> void:
	if not (chance > 0.0):
		return
	if chance < 1.0 and roll() > chance:
		return
	var b = _building_at(floori(x / TILE), floori(y / TILE))
	if b != null and b.alive and bool(b.def.tar):
		b.burn = maxf(b.burn, 6.0)
		if b.spread <= 0.0 or b.spread > 0.8:
			b.spread = 0.35


func _ignite_radius(x: float, y: float, rad: float) -> void:
	var x0 := floori((x - rad) / TILE)
	var x1 := floori((x + rad) / TILE)
	var y0 := floori((y - rad) / TILE)
	var y1 := floori((y + rad) / TILE)
	var r2 := rad * rad
	for ty in range(y0, y1 + 1):
		for tx in range(x0, x1 + 1):
			var b = _building_at(tx, ty)
			if b == null or not b.alive or not bool(b.def.tar):
				continue
			var cx := (float(tx) + 0.5) * TILE
			var cy := (float(ty) + 0.5) * TILE
			if _dist2(cx, cy, x, y) <= r2:
				b.burn = maxf(b.burn, 6.0)
				if b.spread <= 0.0 or b.spread > 0.8:
					b.spread = 0.35


func _fire(src, x: float, y: float, extra: Dictionary) -> void:
	if shots.size() > 900:
		return
	var dx := x - float(src.x)
	var dy := y - float(src.y)
	var length := _hypot(dx, dy)
	var aoe := float(extra.aoe) if extra.has("aoe") and extra.aoe != null else float(src.def.aoe)
	var speed := 0.0
	if extra.has("speed") and float(extra.speed) > 0.0:
		speed = float(extra.speed)
	elif float(src.def.shotSpeed) > 0.0:
		speed = float(src.def.shotSpeed)
	elif aoe > 0.0:
		speed = 240.0
	else:
		speed = 460.0
	var target = extra.target if extra.has("target") else null
	var shot := Shot.new()
	shot.x = float(src.x)
	shot.y = float(src.y)
	shot.vx = dx / length * speed
	shot.vy = dy / length * speed
	shot.left = length + (140.0 if target != null else 24.0)
	shot.team = str(src.team)
	shot.attacker = src.def
	shot.aoe = aoe
	shot.ignite = float(src.def.ignite)
	shot.pierce = int(src.def.shotPierce)
	shot.aim = extra.aim if extra.has("aim") else null
	shot.target = target
	shot.hit_buildings = bool(extra.get("hitBuildings", false))
	shot.kind = "blast" if aoe > 0.0 else "bolt"
	shot.seen = []
	shot.alive = true
	shots.append(shot)


func _explode(shot: Shot, x: float, y: float) -> void:
	var rad := shot.aoe
	if rad > 0.0:
		var found := _query(x, y, rad)
		var n := found.size()
		var r2 := rad * rad
		for i in n:
			var u = found[i]
			if not u.alive or u.team == shot.team:
				continue
			var d2 := _dist2(u.x, u.y, x, y)
			if d2 > r2:
				continue
			var fall := 1.0 - sqrt(d2) / rad * 0.65
			_hurt_unit(u, _compute_damage(shot.attacker, u) * fall)
	if shot.hit_buildings:
		for b in buildings:
			if not b.alive or not (b.max_hp > 0.0):
				continue
			var cx := (float(b.tx) + float(b.w) / 2.0) * TILE
			var cy := (float(b.ty) + float(b.h) / 2.0) * TILE
			var d := sqrt(_dist2(cx, cy, x, y))
			var reach := rad + TILE * 0.45
			if d > reach:
				continue
			var fall := 1.0 - d / reach * 0.45
			_hurt_building(b, _compute_damage(shot.attacker, b) * fall)
	if shot.ignite > 0.0:
		_ignite_radius(x, y, maxf(rad, TILE * 0.6))


func _update_shot(shot: Shot, dt: float) -> void:
	if not shot.alive:
		return
	var sp := _hypot(shot.vx, shot.vy)
	if shot.kind == "blast":
		var step := minf(shot.left, sp * dt)
		shot.x += shot.vx / sp * step
		shot.y += shot.vy / sp * step
		shot.left -= step
		if shot.left <= 0.5:
			_explode(shot, shot.x, shot.y)
			shot.alive = false
		return
	if shot.target != null and shot.target.alive:
		var dx: float = float(shot.target.x) - shot.x
		var dy: float = float(shot.target.y) - shot.y
		var length := _hypot(dx, dy)
		var speed_now := _hypot(shot.vx, shot.vy)
		shot.vx = shot.vx * 0.62 + (dx / length * speed_now) * 0.38
		shot.vy = shot.vy * 0.62 + (dy / length * speed_now) * 0.38
	var speed_now2 := _hypot(shot.vx, shot.vy)
	var remain := speed_now2 * dt
	while remain > 0.0 and shot.alive:
		var step2 := minf(12.0, minf(remain, maxf(shot.left, 0.0)))
		var move := _hypot(shot.vx, shot.vy)
		shot.x += shot.vx / move * step2
		shot.y += shot.vy / move * step2
		shot.left -= step2
		remain -= step2
		var found := _query(shot.x, shot.y, 18.0)
		var n := found.size()
		for i in n:
			if not shot.alive:
				break
			var u = found[i]
			if not u.alive or u.team == shot.team:
				continue
			if _seen_has(shot.seen, u.uid):
				continue
			var hit_r := 12.0 + float(u.def.radius)
			if _dist2(u.x, u.y, shot.x, shot.y) > hit_r * hit_r:
				continue
			_hurt_unit(u, _compute_damage(shot.attacker, u))
			_ignite_at(u.x, u.y, shot.ignite)
			shot.seen.append(u.uid)
			if shot.pierce > 0:
				shot.pierce -= 1
			else:
				shot.alive = false
		if shot.left <= 0.0:
			if shot.aim != null and shot.aim.alive:
				var dmg := _compute_damage(shot.attacker, shot.aim)
				if enrage and shot.team == "enemy":
					dmg *= 1.45
				_hurt_building(shot.aim, dmg)
				_ignite_at(shot.x, shot.y, shot.ignite)
			shot.alive = false


func _seen_has(arr: Array, uid: int) -> bool:
	for item in arr:
		if int(item) == uid:
			return true
	return false


func _los(ax: float, ay: float, bx: float, by: float) -> bool:
	var x0 := floori(ax / TILE)
	var y0 := floori(ay / TILE)
	var x1 := floori(bx / TILE)
	var y1 := floori(by / TILE)
	var dx := absi(x1 - x0)
	var dy := absi(y1 - y0)
	var sx := 1 if x0 < x1 else -1
	var sy := 1 if y0 < y1 else -1
	var err := dx - dy
	while x0 != x1 or y0 != y1:
		var e2 := 2 * err
		if e2 > -dy:
			err -= dy
			x0 += sx
		if e2 < dx:
			err += dx
			y0 += sy
		if x0 == x1 and y0 == y1:
			break
		if _solid_at(x0, y0) != null:
			return false
	return true


func _nearest_foe(u: Unit, rad: float, need_los: bool):
	var found := _query(u.x, u.y, rad)
	var best = null
	var best_d := rad * rad
	for o in found:
		if not o.alive or o.team == u.team:
			continue
		var d := _dist2(o.x, o.y, u.x, u.y)
		if d >= best_d:
			continue
		if need_los and d > 36.0 * 36.0 and not _los(u.x, u.y, o.x, o.y):
			continue
		best = o
		best_d = d
	return best


func _nearest_building(u: Unit):
	var best = null
	var best_score := INF
	var weapon := float(u.def.range)
	if weapon <= 0.0:
		return null
	var r2 := weapon * weapon
	for b in buildings:
		if not b.alive or not (b.max_hp > 0.0) or not bool(b.def.solid):
			continue
		var cx := (float(b.tx) + float(b.w) / 2.0) * TILE
		var cy := (float(b.ty) + float(b.h) / 2.0) * TILE
		var d := _dist2(cx, cy, u.x, u.y)
		if d > r2:
			continue
		var score := d
		if str(b.def.kind) == "tower":
			score *= 0.82
		if str(b.def.kind) == "keep":
			score += 500.0 * 500.0
		if score < best_score:
			best_score = score
			best = b
	return best


func _building_center(b: Building) -> Vector2:
	return Vector2((float(b.tx) + float(b.w) / 2.0) * TILE, (float(b.ty) + float(b.h) / 2.0) * TILE)


func _keep_center() -> Vector2:
	if keep == null:
		return Vector2.ZERO
	return _building_center(keep)


func _read_slow(u: Unit) -> float:
	var b = _building_at(floori(u.x / TILE), floori(u.y / TILE))
	if b == null or not b.alive or float(b.def.slow) <= 0.0:
		return 1.0
	if bool(u.def.cavalry) and float(b.def.cavalrySlow) > 0.0:
		return float(b.def.cavalrySlow)
	return float(b.def.slow)


func _try_step(u: Unit, nx: float, ny: float) -> bool:
	if u.team == "ally":
		var leash := float(u.def.leash) if float(u.def.leash) > 0.0 else 120.0
		if _dist2(nx, ny, u.anchor_x, u.anchor_y) > leash * leash:
			return false
	var block = _blocker(u, nx, ny)
	if block != null:
		u.target = block
		u.b_target = null
		return false
	var r := float(u.def.radius)
	var x := u.x
	var y := u.y
	if not _overlaps_solid(nx, y, r):
		x = nx
	if not _overlaps_solid(x, ny, r):
		y = ny
	if x == u.x and y == u.y:
		return false
	u.x = x
	u.y = y
	return true


func _blocker(u: Unit, x: float, y: float):
	if bool(u.def.trample):
		return null
	var found := _query(x, y, 22.0)
	var best = null
	var best_d := INF
	for o in found:
		if not o.alive or o == u or o.team == u.team:
			continue
		var need := float(u.def.radius) + float(o.def.radius) + 4.0
		var d := _dist2(o.x, o.y, x, y)
		if d < need * need and d < best_d:
			best = o
			best_d = d
	return best


func _step_toward(u: Unit, x: float, y: float, dt: float) -> bool:
	var dx := x - u.x
	var dy := y - u.y
	var length := _hypot(dx, dy)
	var spd := float(u.def.speed) * _read_slow(u)
	if enrage and u.team == "enemy":
		spd *= 1.16
	var step := minf(length, spd * dt)
	return _try_step(u, u.x + dx / length * step, u.y + dy / length * step)


func _adjacent_solid(tx: int, ty: int):
	var best = null
	var best_d := INF
	for d in DIRS:
		var b = _solid_at(tx + d.x, ty + d.y)
		if b == null or not (b.max_hp > 0.0):
			continue
		var c := _building_center(b)
		var dist := _dist2(c.x, c.y, (float(tx) + 0.5) * TILE, (float(ty) + 0.5) * TILE)
		if dist < best_d:
			best_d = dist
			best = b
	return best


func _melee_building(u: Unit, b: Building, _dt: float) -> void:
	u.b_target = b
	u.target = null
	if u.cd > 0.0:
		return
	var dmg := _compute_damage(u.def, b)
	if enrage and u.team == "enemy":
		dmg *= 1.55
	_hurt_building(b, dmg)
	if b.alive and float(b.def.thorns) > 0.0 and bool(u.def.cavalry):
		_hurt_unit(u, float(b.def.thorns))
	u.cd = float(u.def.interval)
	_cue_strike(u, "hit")


func _follow_flow(u: Unit, dt: float) -> void:
	var tx := floori(u.x / TILE)
	var ty := floori(u.y / TILE)
	if not _in_map(tx, ty):
		u.x = clampf(u.x, 10.0, COLS * TILE - 10.0)
		u.y = clampf(u.y, 10.0, ROWS * TILE - 10.0)
		return
	var i := _idx(tx, ty)
	var dist := int(flow_dist[i])
	if dist == 0:
		_melee_building(u, keep, dt)
		return
	if dist > 0:
		var nx := tx + int(flow_dx[i])
		var ny := ty + int(flow_dy[i])
		var b = _solid_at(nx, ny)
		if b != null and b.max_hp > 0.0:
			_melee_building(u, b, dt)
			return
		_step_toward(u, (float(nx) + 0.5) * TILE, (float(ny) + 0.5) * TILE, dt)
		return
	var ad := int(app_dist[i])
	if ad == 0:
		var wall = _adjacent_solid(tx, ty)
		if wall != null:
			_melee_building(u, wall, dt)
		else:
			var kc := _keep_center()
			_step_toward(u, kc.x, kc.y, dt)
		return
	if ad > 0:
		var nx2 := tx + int(app_dx[i])
		var ny2 := ty + int(app_dy[i])
		var b2 = _solid_at(nx2, ny2)
		if b2 != null and b2.max_hp > 0.0:
			_melee_building(u, b2, dt)
			return
		if int(app_dx[i]) != 0 or int(app_dy[i]) != 0:
			_step_toward(u, (float(nx2) + 0.5) * TILE, (float(ny2) + 0.5) * TILE, dt)
		else:
			var wall2 = _adjacent_solid(tx, ty)
			if wall2 != null:
				_melee_building(u, wall2, dt)
		return
	var wall3 = _adjacent_solid(tx, ty)
	if wall3 != null:
		_melee_building(u, wall3, dt)
	else:
		var kc2 := _keep_center()
		_step_toward(u, kc2.x, kc2.y, dt)


func _try_shoot(u: Unit, x: float, y: float, extra: Dictionary) -> void:
	if u.cd > 0.0 or not (float(u.def.dmg) > 0.0):
		return
	if extra.get("aim", null) == null and extra.get("target", null) == null:
		extra.target = u.target
	_fire(u, x, y, extra)
	u.cd = float(u.def.interval)
	_cue_strike(u, "shot")


func _try_melee(u: Unit, target) -> void:
	if u.cd > 0.0:
		return
	_hurt_unit(target, _compute_damage(u.def, target))
	u.cd = float(u.def.interval)
	_cue_strike(u, "hit")


func _cue_strike(u: Unit, kind: String) -> void:
	if u != null:
		u.swing = 0.28
		u.swing_kind = kind
	CastleAudio.play(kind)


func _reach_of(a: Unit, b: Unit) -> float:
	return maxf(float(a.def.range), float(a.def.radius) + float(b.def.radius) + 4.0)


func _act_healer(u: Unit, dt: float) -> void:
	var leash := float(u.def.leash) if float(u.def.leash) > 0.0 else 120.0
	var found := _query(u.x, u.y, leash)
	var in_range = null
	var in_score := 2.0
	var far = null
	var far_score := 2.0
	var weapon := float(u.def.range) if float(u.def.range) > 0.0 else 80.0
	for o in found:
		if not o.alive or o.team != "ally" or o == u:
			continue
		var ratio: float = float(o.hp) / float(o.def.hp)
		if ratio >= 0.995:
			continue
		if _dist2(o.x, o.y, u.anchor_x, u.anchor_y) > leash * leash:
			continue
		var d2 := _dist2(o.x, o.y, u.x, u.y)
		if d2 <= weapon * weapon and ratio < in_score:
			in_range = o
			in_score = ratio
		if ratio < far_score:
			far = o
			far_score = ratio
	if in_range != null and u.cd <= 0.0:
		in_range.hp = minf(float(in_range.def.hp), in_range.hp + float(u.def.heal))
		u.cd = float(u.def.interval)
	elif far != null and in_range != far:
		_step_toward(u, far.x, far.y, dt)
	elif in_range == null:
		if _dist2(u.x, u.y, u.anchor_x, u.anchor_y) > 16.0 * 16.0:
			_step_toward(u, u.anchor_x, u.anchor_y, dt)


func _act_artillery(u: Unit, dt: float) -> void:
	var weapon := float(u.def.range) if float(u.def.range) > 0.0 else 200.0
	var threat = _nearest_foe(u, 70.0, true)
	if threat != null and _dist2(u.x, u.y, threat.x, threat.y) <= 70.0 * 70.0:
		_try_shoot(u, threat.x, threat.y, {"hitBuildings": false, "aoe": float(u.def.aoe) if float(u.def.aoe) > 0.0 else 28.0})
		return
	var k := _keep_center()
	if _dist2(u.x, u.y, k.x, k.y) <= weapon * weapon:
		_try_shoot(u, k.x, k.y, {"aim": keep, "hitBuildings": true, "aoe": float(u.def.aoe) if float(u.def.aoe) > 0.0 else 36.0})
		return
	var b = _nearest_building(u)
	if b != null:
		var c := _building_center(b)
		if _dist2(u.x, u.y, c.x, c.y) <= weapon * weapon:
			_try_shoot(u, c.x, c.y, {"aim": b, "hitBuildings": true, "aoe": float(u.def.aoe) if float(u.def.aoe) > 0.0 else 36.0})
			return
	_follow_flow(u, dt)


func _act_unit(u: Unit, dt: float) -> void:
	if not u.alive:
		return
	u.cd -= dt
	if u.hit_flash > 0.0:
		u.hit_flash -= dt
	if u.swing > 0.0:
		u.swing = maxf(0.0, u.swing - dt)
	var inside = _solid_at(floori(u.x / TILE), floori(u.y / TILE))
	if inside != null and u.team == "enemy" and inside.max_hp > 0.0:
		_melee_building(u, inside, dt)
		_hazard(u, dt)
		return
	if str(u.def.role) == "healer":
		_act_healer(u, dt)
		_hazard(u, dt)
		return
	if u.team == "enemy" and str(u.def.role) == "artillery":
		_act_artillery(u, dt)
		_hazard(u, dt)
		return
	var ranged := str(u.def.role) == "ranged"
	var target = u.target if u.target != null and u.target.alive else null
	if target != null and u.team == "ally":
		var leash := (float(u.def.leash) if float(u.def.leash) > 0.0 else 120.0) + 30.0
		if not ranged and _dist2(target.x, target.y, u.anchor_x, u.anchor_y) > leash * leash:
			target = null
	var reach := _reach_of(u, target) if target != null else 0.0
	var engaged := target != null and _dist2(u.x, u.y, target.x, target.y) <= reach * reach
	u.think -= dt
	if (target == null or not engaged) and u.think <= 0.0:
		u.think = 0.28 + float(u.uid % 5) * 0.02
		if u.team == "enemy":
			if str(u.def.role) == "ram":
				target = _nearest_foe(u, float(u.def.aggro) if float(u.def.aggro) > 0.0 else 26.0, true)
			elif ranged:
				target = _nearest_foe(u, float(u.def.range), false)
			else:
				target = _nearest_foe(u, float(u.def.aggro) if float(u.def.aggro) > 0.0 else 78.0, true)
			u.b_target = null
		elif ranged:
			target = _nearest_foe(u, float(u.def.range), false)
		else:
			target = null
			var leash2 := float(u.def.leash) if float(u.def.leash) > 0.0 else 140.0
			var found := _query(u.anchor_x, u.anchor_y, leash2)
			var best_d := INF
			for o in found:
				if not o.alive or o.team == u.team:
					continue
				if _dist2(o.x, o.y, u.anchor_x, u.anchor_y) > leash2 * leash2:
					continue
				var d := _dist2(o.x, o.y, u.x, u.y)
				if d < best_d:
					best_d = d
					target = o
		u.target = target
	else:
		u.target = target
	target = u.target if u.target != null and u.target.alive else null
	if target != null:
		var d2 := _dist2(u.x, u.y, target.x, target.y)
		if ranged:
			var r2 := float(u.def.range) * float(u.def.range)
			if d2 <= r2:
				_try_shoot(u, target.x, target.y, {})
			elif u.team == "enemy":
				_step_toward(u, target.x, target.y, dt)
			else:
				var leash3 := float(u.def.leash) if float(u.def.leash) > 0.0 else 100.0
				if _dist2(target.x, target.y, u.anchor_x, u.anchor_y) <= leash3 * leash3:
					_step_toward(u, target.x, target.y, dt)
				elif _dist2(u.x, u.y, u.anchor_x, u.anchor_y) > 16.0 * 16.0:
					_step_toward(u, u.anchor_x, u.anchor_y, dt)
		else:
			var rch := _reach_of(u, target)
			if d2 <= rch * rch:
				_try_melee(u, target)
			else:
				_step_toward(u, target.x, target.y, dt)
	elif u.team == "enemy" and ranged:
		var b = _nearest_building(u)
		if b != null:
			var c := _building_center(b)
			var stand := float(u.def.range) * 0.74
			if _dist2(u.x, u.y, c.x, c.y) <= stand * stand:
				_try_shoot(u, c.x, c.y, {"aim": b})
			else:
				_follow_flow(u, dt)
		else:
			_follow_flow(u, dt)
	elif u.team == "enemy":
		_follow_flow(u, dt)
	elif _dist2(u.x, u.y, u.anchor_x, u.anchor_y) > 16.0 * 16.0:
		_step_toward(u, u.anchor_x, u.anchor_y, dt)
	_hazard(u, dt)


func _hazard(u: Unit, dt: float) -> void:
	if not u.alive:
		return
	var b = _building_at(floori(u.x / TILE), floori(u.y / TILE))
	if b == null or not b.alive or u.team != "enemy":
		return
	var hz := 0.0
	if float(b.def.hazard) > 0.0:
		hz += float(b.def.hazard) * (float(b.def.cavalryMul) if bool(u.def.cavalry) and float(b.def.cavalryMul) > 0.0 else 1.0)
	if bool(b.def.tar) and b.burn > 0.0:
		hz += 18.0
	if hz > 0.0:
		_hurt_unit(u, hz * dt)
	if float(b.def.charges) > 0.0 and float(b.def.spike) > 0.0 and u.trap_id != b.id:
		u.trap_id = b.id
		_hurt_unit(u, float(b.def.spike) * (1.4 if bool(u.def.cavalry) else 1.0))
		b.charges -= 1
		if b.charges <= 0:
			_clear_building(b)


func _apply_auras() -> void:
	for u in units:
		u.guard = 0.0
	for u in units:
		if not u.alive or not (float(u.def.aura) > 0.0):
			continue
		var rad := float(u.def.auraRange) if float(u.def.auraRange) > 0.0 else 70.0
		var found := _query(u.x, u.y, rad)
		var r2 := rad * rad
		for o in found:
			if not o.alive or o.team != u.team:
				continue
			if _dist2(o.x, o.y, u.x, u.y) <= r2:
				o.guard += float(u.def.aura)


func _separate(dt: float) -> void:
	for u in units:
		if not u.alive:
			continue
		var found := _query(u.x, u.y, 16.0)
		var px := 0.0
		var py := 0.0
		var n := 0
		for o in found:
			if n >= 8:
				break
			if o == u or not o.alive or o.team != u.team:
				continue
			var dx: float = float(u.x) - float(o.x)
			var dy: float = float(u.y) - float(o.y)
			var d := sqrt(dx * dx + dy * dy)
			var minimum := float(u.def.radius) + float(o.def.radius) + 2.0
			if d < 0.001:
				dx = roll() - 0.5
				dy = roll() - 0.5
				d = _hypot(dx, dy)
			if d >= minimum:
				continue
			var push := (minimum - d) * 10.0 * dt
			px += dx / d * push
			py += dy / d * push
			n += 1
		if n == 0:
			continue
		px = clampf(px, -5.0, 5.0)
		py = clampf(py, -5.0, 5.0)
		var nx: float = float(u.x) + px
		var ny: float = float(u.y) + py
		if not _overlaps_solid(nx, u.y, float(u.def.radius)):
			u.x = nx
		if not _overlaps_solid(u.x, ny, float(u.def.radius)):
			u.y = ny
		if u.team == "ally":
			var leash := float(u.def.leash) if float(u.def.leash) > 0.0 else 120.0
			var ddx: float = float(u.x) - float(u.anchor_x)
			var ddy: float = float(u.y) - float(u.anchor_y)
			var ld := sqrt(ddx * ddx + ddy * ddy)
			if ld > leash:
				u.x = u.anchor_x + ddx / ld * leash
				u.y = u.anchor_y + ddy / ld * leash


func _best_tower_target(b: Building):
	var cx := (float(b.tx) + float(b.w) / 2.0) * TILE
	var cy := (float(b.ty) + float(b.h) / 2.0) * TILE
	var weapon := float(b.def.range)
	var found := _query(cx, cy, weapon)
	var best = null
	var score := INF
	var r2 := weapon * weapon
	for u in found:
		if not u.alive or u.team != "enemy":
			continue
		var d := _dist2(u.x, u.y, cx, cy)
		if d > r2:
			continue
		var tx := floori(u.x / TILE)
		var ty := floori(u.y / TILE)
		var fd := 5000
		if _in_map(tx, ty):
			var flow := int(flow_dist[_idx(tx, ty)])
			if flow >= 0:
				fd = flow
			else:
				var ap := int(app_dist[_idx(tx, ty)])
				if ap >= 0:
					fd = 800 + ap
		var s := float(fd - int(u.def.threat))
		if s < score:
			score = s
			best = u
	return best


func _act_building(b: Building, dt: float) -> void:
	if not b.alive:
		return
	if b.hit_flash > 0.0:
		b.hit_flash -= dt
	if b.burn > 0.0:
		b.burn -= dt
		b.spread -= dt
		if b.spread <= 0.0:
			b.spread = 0.7
			for d in DIRS:
				var n = _building_at(b.tx + d.x, b.ty + d.y)
				if n != null and n.alive and bool(n.def.tar) and not (n.burn > 0.0):
					n.burn = 5.5
					n.spread = 0.45
	if not (float(b.def.range) > 0.0) or not (float(b.def.dmg) > 0.0):
		return
	b.cd -= dt
	if b.cd > 0.0:
		return
	var target = _best_tower_target(b)
	if target == null:
		return
	_fire({
		"x": (float(b.tx) + float(b.w) / 2.0) * TILE,
		"y": (float(b.ty) + float(b.h) / 2.0) * TILE,
		"team": "ally",
		"def": b.def
	}, target.x, target.y, {})
	b.cd = float(b.def.interval)
	_cue_strike(null, "shot")


func _spawn_point(side: String) -> Vector2:
	for _attempt in 24:
		var x := 0.0
		var y := 0.0
		if side == "north":
			y = 10.0 + roll() * 16.0
			x = 16.0 + roll() * (7.2 * TILE)
		elif side == "south":
			y = ROWS * TILE - 10.0 - roll() * 16.0
			x = 16.0 + roll() * (7.2 * TILE)
		else:
			x = 10.0 + roll() * 20.0
			var mid := ROWS * TILE * 0.5
			if roll() < 0.62:
				y = mid + (roll() - 0.5) * TILE * 12.0
			else:
				y = 24.0 + roll() * (ROWS * TILE - 48.0)
		if not _overlaps_solid(x, y, 6.0):
			return Vector2(x, y)
	return Vector2(18.0, ROWS * TILE * 0.5)


func recount() -> void:
	var next_roster := {}
	var next_built := {}
	var ally := 0
	var foe := 0
	var mats := 0
	for u in units:
		if not u.alive:
			continue
		if u.team == "ally":
			ally += 1
		else:
			foe += 1
		var id := str(u.def.id)
		next_roster[id] = int(next_roster.get(id, 0)) + 1
	for b in buildings:
		if not b.alive:
			continue
		var id2 := str(b.def.id)
		next_built[id2] = int(next_built.get(id2, 0)) + 1
		if str(b.def.kind) != "keep":
			mats += 1
	live_ally = ally
	live_foe = foe
	live_mats = mats
	roster = next_roster
	built = next_built
	if ally > peak_ally:
		peak_ally = ally
	if foe > peak_foe:
		peak_foe = foe


func _compact(arr: Array) -> void:
	var w := 0
	for i in arr.size():
		if arr[i].alive:
			arr[w] = arr[i]
			w += 1
	arr.resize(w)


func _rest() -> void:
	for u in units:
		if not u.alive or u.team != "ally":
			continue
		u.hp = minf(float(u.def.hp), u.hp + (float(u.def.hp) - u.hp) * 0.72)
		u.target = null
		u.cd = roll() * float(u.def.interval)
		if not _overlaps_solid(u.anchor_x, u.anchor_y, float(u.def.radius)):
			u.x = u.anchor_x
			u.y = u.anchor_y
	for b in buildings:
		if not b.alive:
			continue
		if b.max_hp > 0.0:
			b.hp = minf(b.max_hp, b.hp + (b.max_hp - b.hp) * 0.35)
		b.burn = 0.0


func _advance() -> void:
	var info: Dictionary = days[day]
	gold += int(info.bonus)
	_rest()
	var held := day + 1
	if day >= days.size() - 1:
		phase = "win"
		banner = null
		message = "Ten dawns held. The host outside the wall is spent."
		recount()
		return
	day += 1
	phase = "prep"
	enrage = false
	schedule = []
	banner = null
	message = "Day %d held. +%d gold. The living catch their breath." % [held, int(info.bonus)]
	recount()


func _finish_defeat() -> void:
	phase = "lose"
	banner = null
	message = "Arthur has fallen. The defense breaks with him." if defeat == "arthur" else "The keep has fallen."


func tick(dt: float) -> void:
	if phase != "battle":
		return
	clock += dt
	if banner != null and float(banner.t) > 0.0:
		banner.t = float(banner.t) - dt
	var spawned := 0
	while spawn_i < schedule.size() and float(schedule[spawn_i].t) <= clock + 0.0001 and spawned < 40:
		var ev: Dictionary = schedule[spawn_i]
		spawn_i += 1
		if units.size() < UNIT_CAP:
			var p := _spawn_point(str(ev.side))
			spawn_unit(str(ev.id), p.x, p.y, "enemy")
		spawned += 1
	if flow_dirty:
		rebuild_flow()
	_rebuild_hash()
	_apply_auras()
	for u in units:
		if u.alive:
			_act_unit(u, dt)
	_rebuild_hash()
	_separate(dt)
	_rebuild_hash()
	var shot_n := shots.size()
	for i in shot_n:
		_update_shot(shots[i], dt)
	for b in buildings:
		_act_building(b, dt)
	var fw := 0
	for i in floaters.size():
		var f: Dictionary = floaters[i]
		f.t = float(f.t) - dt
		f.y = float(f.y) - 18.0 * dt
		if float(f.t) > 0.0:
			floaters[fw] = f
			fw += 1
	floaters.resize(fw)
	_compact(units)
	_compact(buildings)
	_compact(shots)
	recount()
	if defeat != "":
		_finish_defeat()
		return
	if not enrage and schedule.size() > 0 and clock > last_spawn + 80.0:
		enrage = true
		banner = {"text": "Desperate assault", "sub": "Kill them. The walls will not hold forever.", "t": 3.0}
	var spawning := spawn_i < schedule.size()
	if not spawning and live_foe == 0:
		clear_hold += dt
	else:
		clear_hold = 0.0
	if clear_hold > 0.45:
		_advance()


func update(dt: float) -> void:
	if phase != "battle":
		return
	var left := dt
	while left > 0.00001 and phase == "battle":
		var step := minf(1.0 / 30.0, left)
		tick(step)
		left -= step

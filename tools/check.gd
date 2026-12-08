extends SceneTree

var failed := 0


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	_checks()
	if failed == 0:
		print("all checks passed")
	else:
		print("FAILED ", failed)
	quit(failed)


func expect(cond: bool, msg: String) -> void:
	if not cond:
		failed += 1
		print("FAIL: ", msg)


func dump(g: Siege) -> String:
	var keep := str(ceili(g.keep.hp)) if g.keep != null else "none"
	return "phase=%s day=%d gold=%d keep=%s ally=%d foe=%d slain=%d fallen=%d clock=%.1f defeat=%s mats=%d" % [g.phase, g.day + 1, g.gold, keep, g.live_ally, g.live_foe, g.slain, g.fallen, g.clock, g.defeat, g.live_mats]


func _checks() -> void:
	var sample := Siege._mulberry(1)
	var state := int(sample.s)
	var rolls: Array = [float(sample.v)]
	for _i in 2:
		sample = Siege._mulberry(state)
		state = int(sample.s)
		rolls.append(float(sample.v))
	expect(absf(float(rolls[0]) - 0.6270739405881613) < 0.0000001, "rng0 %s" % str(rolls[0]))
	expect(absf(float(rolls[1]) - 0.002735721180215478) < 0.0000001, "rng1 %s" % str(rolls[1]))
	expect(absf(float(rolls[2]) - 0.5274470399599522) < 0.0000001, "rng2 %s" % str(rolls[2]))

	var data := CastleData.get_data()
	expect(data.allyOrder.size() == 18, "ally roster")
	expect(data.enemyOrder.size() == 17, "enemy roster")
	expect(data.materialOrder.size() == 16, "materials")
	expect(data.days.size() == 10, "10 days")

	var g := Siege.create({"bare": true, "seed": 1, "gold": 500})
	var wall := g.place_building(4, 4, "palisade")
	expect(bool(wall.ok), "place palisade")
	expect(g.gold == 500 - 12, "gold after wall %d" % g.gold)
	var sold := g.sell_at(4.5 * Siege.TILE, 4.5 * Siege.TILE)
	expect(bool(sold.ok), "sell wall")
	var refund := 500 - 12 + int(floor(12 * Siege.PREP_REFUND))
	expect(g.gold == refund, "refund gold %d expected %d" % [g.gold, refund])
	g.gold = 500
	var hired := g.place_units(8, 8, "peasant", 10)
	expect(int(hired.placed) == 10, "hired %s %s" % [str(hired.placed), str(hired.reason)])
	expect(g.gold == 440, "peasant gold %d" % g.gold)
	var peasants: Array = []
	for u in g.units:
		if str(u.def.id) == "peasant":
			peasants.append(u)
	var spacing := 999.0
	for i in peasants.size():
		for j in range(i + 1, peasants.size()):
			var d := Vector2(peasants[i].x, peasants[i].y).distance_to(Vector2(peasants[j].x, peasants[j].y))
			spacing = minf(spacing, d)
	expect(spacing >= 10.0, "spacing %.2f" % spacing)
	var unique := g.place_units(10, 10, "arthur", 1)
	expect(bool(unique.ok), "arthur place")
	var second := g.place_units(12, 10, "arthur", 1)
	expect(not bool(second.ok) and str(second.reason) == "unique", "one arthur")

	g = Siege.create({"bare": true, "seed": 2, "gold": 5000})
	for y in Siege.ROWS:
		if y == 11:
			continue
		var placed := g.place_building(15, y, "stone")
		expect(bool(placed.ok), "funnel wall %d %s" % [y, str(placed.reason)])
	g.rebuild_flow()
	var walked := _path(g, 2, 2, "flow")
	var through := false
	for cell in walked.cells:
		if int(cell.x) == 15 and int(cell.y) == 11:
			through = true
	expect(bool(walked.done) and through, "funnel path")
	var solid_step := false
	for cell in walked.cells:
		var b = g.grid[int(cell.y) * Siege.COLS + int(cell.x)]
		if b != null and bool(b.def.solid):
			solid_step = true
	expect(not solid_step, "path stays off walls")

	g = Siege.create({"bare": true, "seed": 3, "gold": 5000})
	for y in Siege.ROWS:
		g.place_building(15, y, "stone")
	g.rebuild_flow()
	expect(int(g.flow_dist[2 * Siege.COLS + 2]) < 0, "outside flow")
	expect(int(g.app_dist[2 * Siege.COLS + 2]) >= 0, "approach exists")
	walked = _path(g, 2, 2, "app")
	var end: Vector2i = walked.cells[walked.cells.size() - 1]
	expect(bool(walked.done) and absi(end.x - 15) <= 1, "approach ends at wall %s" % str(end))

	g = Siege.create({"bare": true, "seed": 4, "battle": true, "gold": 0})
	for i in 24:
		g.spawn_unit("archer", 520, 280 + (i % 8) * 16, "ally")
	for i in 10:
		g.spawn_unit("raider", 300, 300 + i * 12, "enemy")
	g.recount()
	g.update(8)
	expect(g.live_foe == 0, "raiders dead " + dump(g))
	expect(g.live_ally >= 18, "archers remain " + dump(g))
	expect(g.defeat == "", "keep stands " + dump(g))

	g = Siege.create({"bare": true, "seed": 5, "battle": true, "gold": 100})
	g.place_building(6, 6, "tar")
	var tar = null
	for b in g.buildings:
		if str(b.def.id) == "tar":
			tar = b
	tar.burn = 6.0
	var foe = g.spawn_unit("mob", 6.5 * Siege.TILE, 6.5 * Siege.TILE, "enemy")
	foe.def = foe.def.duplicate()
	foe.def.speed = 0
	var hp: float = float(foe.hp)
	g.update(2)
	expect(foe.hp < hp - 20.0 or not foe.alive, "tar damage %s from %s" % [str(foe.hp), str(hp)])

	g = Siege.create({"seed": 6})
	expect(g.keep != null and g.keep.alive, "keep")
	expect(int(g.roster.get("arthur", 0)) == 1, "arthur fielded")
	expect(int(g.roster.get("archer", 0)) == 8, "starter archers")
	expect(g.phase == "prep", "starts in prep")
	expect(g.gold == 900, "start gold")

	g = Siege.create({"seed": 7})
	var t0 := Time.get_ticks_msec()
	for _d in 10:
		if g.phase != "prep":
			break
		_reinforce(g)
		var before := g.day
		var elapsed := _run_day(g, 220.0)
		print("day ", before + 1, " sim ", snappedf(elapsed, 0.1), "s ", dump(g))
		if g.phase == "battle":
			for u in g.units:
				if u.alive and u.team == "enemy":
					print("left ", u.def.id, " hp ", snappedf(u.hp, 0.1), " at ", snappedf(u.x, 1), ",", snappedf(u.y, 1))
		if g.phase == "lose":
			break
	expect(g.phase == "win", "campaign " + dump(g))
	expect(g.keep != null and g.keep.hp > 0.0, "keep survived")
	print("campaign ms ", Time.get_ticks_msec() - t0)


func _path(g: Siege, x: int, y: int, which: String) -> Dictionary:
	var cells: Array[Vector2i] = []
	var seen := {}
	for _n in 900:
		var i := y * Siege.COLS + x
		if seen.has(i):
			return {"cells": cells, "loop": true}
		seen[i] = true
		cells.append(Vector2i(x, y))
		var dist := int(g.app_dist[i] if which == "app" else g.flow_dist[i])
		if dist == 0:
			return {"cells": cells, "done": true}
		var dx := int(g.app_dx[i] if which == "app" else g.flow_dx[i])
		var dy := int(g.app_dy[i] if which == "app" else g.flow_dy[i])
		if dx == 0 and dy == 0:
			return {"cells": cells, "stuck": true}
		x += dx
		y += dy
		if x < 0 or y < 0 or x >= Siege.COLS or y >= Siege.ROWS:
			return {"cells": cells, "oob": true}
	return {"cells": cells, "long": true}


func _run_day(g: Siege, limit: float) -> float:
	g.start_day()
	var t := 0.0
	while g.phase == "battle" and t < limit:
		g.update(0.5)
		t += 0.5
	return t


func _reinforce(g: Siege) -> void:
	if g.keep != null and g.keep.hp < g.keep.max_hp - 1.0:
		g.repair_at((g.keep.tx + 1.5) * Siege.TILE, (g.keep.ty + 1.5) * Siege.TILE)
	for y in Siege.ROWS:
		if y == 10 or y == 11:
			pass
		else:
			var b = g.grid[y * Siege.COLS + 16]
			if b != null and str(b.def.id) == "palisade" and g.day >= 5 and g.gold > 40:
				g.sell_at(16.5 * Siege.TILE, (y + 0.5) * Siege.TILE)
			var now = g.grid[y * Siege.COLS + 16]
			var wall := "stone" if g.day >= 5 else "palisade"
			if now == null:
				g.place_building(16, y, wall)
			elif now.max_hp > 0.0 and now.hp < now.max_hp * 0.75:
				g.repair_at(16.5 * Siege.TILE, (y + 0.5) * Siege.TILE)
	if g.grid[10 * Siege.COLS + 15] == null:
		g.place_building(15, 10, "spikes")
	if g.grid[11 * Siege.COLS + 15] == null:
		g.place_building(15, 11, "spikes")
	for y in [9, 10, 11, 12]:
		if g.grid[y * Siege.COLS + 14] == null:
			g.place_building(14, y, "tar")
	var mats: Dictionary = CastleData.materials()
	for y in [2, 5, 8, 13, 16, 19]:
		if g.grid[y * Siege.COLS + 18] != null:
			continue
		var id := "crossbowtower" if g.day >= 6 else "watch"
		if g.gold >= int(mats[id].cost) + 40:
			g.place_building(18, y, id)
	if g.day >= 6 and g.gold >= int(mats.ballista.cost) + 80 and g.grid[10 * Siege.COLS + 19] == null:
		g.place_building(19, 10, "ballista")
	if g.day >= 8 and g.gold >= int(mats.ballista.cost) + 80 and g.grid[11 * Siege.COLS + 19] == null:
		g.place_building(19, 11, "ballista")
	var pikes := int(g.roster.get("pike", 0))
	if pikes < 8 and g.gold >= 80:
		g.place_units(17, 10, "pike", mini(8, 8 - pikes))
	var shields := int(g.roster.get("shield", 0))
	if shields < 6 and g.gold >= 66:
		g.place_units(17, 11, "shield", mini(6, 6 - shields))
	var guard := 0
	while g.gold > 160 and guard < 40:
		guard += 1
		var y := 3 + (guard % 14)
		var hired := g.place_units(17, y, "archer", 1)
		if not hired.ok:
			break

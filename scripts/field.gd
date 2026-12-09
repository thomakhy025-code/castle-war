class_name CastleField
extends Control

const TILE := 30
const COLS := 36
const ROWS := 22
const WORLD := Vector2(COLS * TILE, ROWS * TILE)

signal paint_at(world: Vector2, from_down: bool)
signal sell_at(world: Vector2)
signal paint_ended

var game
var hover := Vector2(-1, -1)
var hover_on := false
var tool := {}
var show_paused := false
var font: Font
var _colors := {}


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(720, 440)
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Georgia", "Microsoft JhengHei", "Segoe UI"])
	mouse_exited.connect(func():
		hover_on = false
		queue_redraw()
	)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		hover = _world(event.position)
		hover_on = true
		if event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			paint_at.emit(hover, false)
		queue_redraw()
	elif event is InputEventMouseButton and event.pressed:
		hover = _world(event.position)
		hover_on = true
		if event.button_index == MOUSE_BUTTON_RIGHT:
			sell_at.emit(hover)
		elif event.button_index == MOUSE_BUTTON_LEFT:
			paint_at.emit(hover, true)
		accept_event()
		queue_redraw()
	elif event is InputEventMouseButton and not event.pressed:
		paint_ended.emit()
		accept_event()


func _world(p: Vector2) -> Vector2:
	var s := size
	if s.x < 2.0 or s.y < 2.0:
		return p
	return Vector2(p.x / s.x * WORLD.x, p.y / s.y * WORLD.y)


func _col(hex) -> Color:
	var key := str(hex)
	if not _colors.has(key):
		_colors[key] = Color.html(key)
	return _colors[key]


func _draw() -> void:
	var sx := size.x / WORLD.x
	var sy := size.y / WORLD.y
	draw_set_transform(Vector2.ZERO, 0.0, Vector2(sx, sy))
	_draw_world()
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_world() -> void:
	for ty in ROWS:
		for tx in COLS:
			var dirt := tx < 8
			var x := float(tx * TILE)
			var y := float(ty * TILE)
			draw_rect(Rect2(x, y, TILE, TILE), Color("c6a36c") if dirt else Color("7eaf4a"))
			for s in 4:
				var hsh := ((tx * 13 + s * 7) * 17 + (ty * 31 + s * 3) * 13) % 97
				var sx := x + float(hsh % 26)
				var sy := y + float((hsh * 3) % 26)
				if dirt:
					draw_circle(Vector2(sx, sy), 2.4 + float(hsh % 3), Color("b8925c") if hsh % 2 else Color("d8bc86"))
				else:
					var green := Color("6da244")
					if hsh % 3 == 1:
						green = Color("93c45c")
					elif hsh % 3 == 2:
						green = Color("8fbe58")
					draw_circle(Vector2(sx, sy), 3.0 + float(hsh % 4), green)
			var speck := (tx * 17 + ty * 31) % 29
			if not dirt and speck % 5 == 0:
				var fx := x + 6.0 + float(speck % 14)
				var fy := y + 8.0 + float((speck * 2) % 12)
				draw_circle(Vector2(fx, fy), 1.5, Color("f4f0c8") if speck % 2 else Color("f2d15a"))
				draw_circle(Vector2(fx + 5.0, fy + 3.0), 1.3, Color("e07aa0"))
			elif not dirt and speck % 7 == 1:
				draw_rect(Rect2(x + 8.0 + float(speck % 8), y + 16.0, 6.0, 2.0), Color("5e8a38"))
			elif dirt and speck % 4 == 0:
				draw_circle(Vector2(x + 8.0 + float(speck % 12), y + 16.0), 2.2, Color("8d7352"))
				draw_circle(Vector2(x + 16.0, y + 10.0), 1.6, Color("a89070"))
			var tree_here := (tx <= 2 and (tx * 3 + ty) % 5 == 0) or ((ty == 0 or ty == ROWS - 1) and tx > 3 and tx < 28 and (tx + ty) % 6 == 0)
			if tree_here:
				_draw_tree(x + float(TILE) * 0.5, y + float(TILE) * 0.5, (tx + ty) % 2 == 0)
	var grid := Color(0.2, 0.27, 0.12, 0.045)
	for tx in COLS + 1:
		draw_line(Vector2(tx * TILE, 0), Vector2(tx * TILE, WORLD.y), grid)
	for ty in ROWS + 1:
		draw_line(Vector2(0, ty * TILE), Vector2(WORLD.x, ty * TILE), grid)
	if game == null:
		return
	var order := ["trap", "wall", "gate", "tower", "keep"]
	for kind in order:
		for b in game.buildings:
			if b.alive and str(b.def.get("kind", "")) == kind:
				_draw_building(b)
	var living: Array = []
	for u in game.units:
		if u.alive:
			living.append(u)
	living.sort_custom(func(a, b): return a.y < b.y)
	for u in living:
		_draw_unit(u)
	for s in game.shots:
		if s.alive:
			_draw_shot(s)
	_draw_hover()
	for f in game.floaters:
		var alpha := clampf(float(f.t), 0.0, 1.0)
		var c := Color("f0d78c")
		c.a = alpha
		draw_string(font, Vector2(float(f.x) - 20, float(f.y)), str(f.text), HORIZONTAL_ALIGNMENT_CENTER, 40, 12, c)
	if game.banner != null and float(game.banner.t) > 0.0:
		_draw_banner()
	if show_paused and game.phase == "battle":
		draw_rect(Rect2(12, WORLD.y - 36, 92, 24), Color(0.06, 0.05, 0.035, 0.8))
		draw_string(font, Vector2(24, WORLD.y - 19), "Paused", HORIZONTAL_ALIGNMENT_LEFT, 70, 13, Color("f3e6cf"))
func _draw_tree(cx: float, cy: float, light: bool) -> void:
	draw_circle(Vector2(cx, cy + 8.0), 6.0, Color(0.16, 0.12, 0.04, 0.18))
	draw_rect(Rect2(cx - 1.6, cy + 3.0, 3.2, 8.0), Color("6a4328"))
	var leaf := Color("3d7a32") if light else Color("2f6830")
	draw_circle(Vector2(cx - 5.0, cy - 1.0), 7.0, leaf)
	draw_circle(Vector2(cx + 5.0, cy), 7.0, leaf)
	draw_circle(Vector2(cx, cy - 6.0), 8.0, leaf)
	draw_circle(Vector2(cx + 1.0, cy - 2.0), 6.0, leaf)
	draw_circle(Vector2(cx - 2.0, cy - 7.0), 3.2, Color("8ed15a"))


func _solid_at(tx: int, ty: int) -> bool:
	for b in game.buildings:
		if not b.alive:
			continue
		if tx < b.tx or ty < b.ty or tx >= b.tx + b.w or ty >= b.ty + b.h:
			continue
		var kind := str(b.def.get("kind", ""))
		if kind == "wall" or kind == "gate" or kind == "keep" or kind == "tower":
			return true
	return false


func _merlon(x: float, y: float, color: Color) -> void:
	draw_rect(Rect2(x, y, 7.0, 7.0), color)


func _draw_building(b) -> void:
	var x := float(b.tx * TILE)
	var y := float(b.ty * TILE)
	var w := float(b.w * TILE)
	var h := float(b.h * TILE)
	var def: Dictionary = b.def
	var id := str(def.get("id", ""))
	var kind := str(def.get("kind", ""))
	if kind == "keep":
		_draw_keep(b, x, y, w, h)
		return
	if bool(def.get("tar", false)):
		var pit := Color("2a140c") if b.burn > 0.0 else Color("241c16")
		draw_circle(Vector2(x + TILE * 0.5, y + TILE * 0.5), 11.0, pit)
		draw_circle(Vector2(x + TILE * 0.5 - 2.0, y + TILE * 0.5 - 1.0), 5.0, Color("5a3018") if b.burn > 0.0 else Color("3a3228"))
		if b.burn > 0.0:
			var flame := PackedVector2Array([Vector2(x + 12, y + 18), Vector2(x + 14, y + 6), Vector2(x + 17, y + 16)])
			draw_colored_polygon(flame, Color("e07020"))
			var flame2 := PackedVector2Array([Vector2(x + 18, y + 18), Vector2(x + 20, y + 8), Vector2(x + 23, y + 17)])
			draw_colored_polygon(flame2, Color("f6d15a"))
		return
	if id == "spikes" or id == "caltrops":
		draw_circle(Vector2(x + TILE * 0.5, y + TILE * 0.5 + 2.0), 9.0, Color("b08958"))
		var spike := Color("d7dee4") if id == "caltrops" else Color("c5ccd1")
		for s in 3:
			var sx := x + 6.0 + float(s) * 8.0
			var pts := PackedVector2Array([Vector2(sx, y + 20), Vector2(sx + 3, y + 8), Vector2(sx + 6, y + 20)])
			draw_colored_polygon(pts, spike)
		return
	if id == "stakes":
		for s in 4:
			var sx := x + 3.0 + float(s) * 7.0
			var pts := PackedVector2Array([Vector2(sx, y + 22), Vector2(sx + 8, y + 6), Vector2(sx + 4, y + 22)])
			draw_colored_polygon(pts, Color("6b4428"))
		_damage(b, x, y)
		return
	if id == "barricade":
		draw_line(Vector2(x + 4, y + 6), Vector2(x + TILE - 4, y + TILE - 6), Color("6b4428"), 4.0)
		draw_line(Vector2(x + TILE - 4, y + 6), Vector2(x + 4, y + TILE - 6), Color("6b4428"), 4.0)
		_damage(b, x, y)
		return
	if id == "palisade":
		_draw_palisade(x, y)
	elif kind == "gate":
		_draw_gate(x, y, id == "irongate")
	elif kind == "tower":
		_draw_tower(x, y, id)
	else:
		_draw_stone(b, x, y, id == "iron")
	_damage(b, x, y)


func _draw_palisade(x: float, y: float) -> void:
	draw_rect(Rect2(x, y + 4, TILE, TILE - 8), Color("5a3a22"))
	for i in 5:
		var lx := x + 2.0 + float(i) * 5.5
		var wood := Color("c48448") if i % 2 else Color("8d5a2e")
		var log := PackedVector2Array([
			Vector2(lx, y + TILE - 4),
			Vector2(lx, y + 8),
			Vector2(lx + 2.2, y + 3),
			Vector2(lx + 4.4, y + 8),
			Vector2(lx + 4.4, y + TILE - 4)
		])
		draw_colored_polygon(log, wood)
		draw_rect(Rect2(lx + 1.0, y + 11.0, 1.2, 10.0), Color(1, 0.93, 0.78, 0.28))
	draw_line(Vector2(x + 1, y + 15), Vector2(x + TILE - 1, y + 15), Color("e6d2a8"), 1.2)


func _draw_stone(b, x: float, y: float, iron: bool) -> void:
	draw_rect(Rect2(x, y + 6, TILE, TILE - 4), Color("3a424a") if iron else Color("6d767c"))
	draw_rect(Rect2(x + 2, y + 2, TILE - 4, TILE - 12), Color("8e99a4") if iron else Color("e7eef2"))
	draw_rect(Rect2(x, y + TILE - 6, TILE, 8), Color("2c333a") if iron else Color("566066"))
	var tooth := Color("d5dde4") if iron else Color("f7f8f6")
	var north := not _solid_at(b.tx, b.ty - 1)
	var south := not _solid_at(b.tx, b.ty + 1)
	var west := not _solid_at(b.tx - 1, b.ty)
	var east := not _solid_at(b.tx + 1, b.ty)
	if north:
		_merlon(x + 1, y - 2, tooth)
		_merlon(x + 12, y - 2, tooth)
		_merlon(x + 22, y - 2, tooth)
	if south:
		_merlon(x + 1, y + TILE - 5, tooth)
		_merlon(x + 12, y + TILE - 5, tooth)
		_merlon(x + 22, y + TILE - 5, tooth)
	if west:
		_merlon(x - 2, y + 4, tooth)
		_merlon(x - 2, y + 16, tooth)
	if east:
		_merlon(x + TILE - 5, y + 4, tooth)
		_merlon(x + TILE - 5, y + 16, tooth)
	var mortar := Color(1, 1, 1, 0.35) if iron else Color(0.35, 0.38, 0.41, 0.28)
	draw_rect(Rect2(x + 8, y + 9, 7, 5), mortar)
	draw_rect(Rect2(x + 17, y + 14, 7, 5), mortar)


func _draw_gate(x: float, y: float, iron: bool) -> void:
	draw_rect(Rect2(x, y, TILE, TILE), Color("5c6770") if iron else Color("8d6b3c"))
	var door := Color("2c241c") if iron else Color("6b4428")
	draw_rect(Rect2(x + 5, y + 7, 9, 19), door)
	draw_rect(Rect2(x + 16, y + 7, 9, 19), door)
	var bar := Color("c5ccd4") if iron else Color("e6d2a8")
	draw_rect(Rect2(x + 5, y + 15, 20, 2), bar)
	draw_rect(Rect2(x + 13, y + 10, 4, 12), bar)
	draw_circle(Vector2(x + 8, y + 18), 1.1, Color("d7dee4"))
	draw_circle(Vector2(x + 22, y + 18), 1.1, Color("d7dee4"))


func _draw_tower(x: float, y: float, id: String) -> void:
	var wood := id == "watch"
	var magic := id == "spire"
	draw_circle(Vector2(x + TILE * 0.5, y + TILE - 3), 8.0, Color(0.16, 0.12, 0.04, 0.22))
	var wall := Color("6b4428") if wood else (Color("4a3c68") if magic else Color("66727a"))
	var top := Color("c4925a") if wood else (Color("8d74b4") if magic else Color("d7dee3"))
	var lip := Color("4e3018") if wood else (Color("2e2448") if magic else Color("3e474e"))
	draw_rect(Rect2(x + 5, y + 7, TILE - 10, TILE - 11), wall)
	draw_rect(Rect2(x + 7, y + 9, TILE - 14, TILE - 16), top)
	draw_rect(Rect2(x + 4, y + 4, 6, 5), lip)
	draw_rect(Rect2(x + 12, y + 3, 6, 5), lip)
	draw_rect(Rect2(x + 20, y + 4, 6, 5), lip)
	if id == "ballista":
		draw_line(Vector2(x + 8, y + 18), Vector2(x + 22, y + 12), Color("6b432c"), 2.0)
		draw_line(Vector2(x + 15, y + 10), Vector2(x + 15, y + 20), Color("6b432c"), 2.0)
	elif id == "catapult":
		draw_line(Vector2(x + 10, y + 18), Vector2(x + 22, y + 8), Color("6b432c"), 2.0)
		draw_circle(Vector2(x + 22, y + 8), 2.4, Color("c8c2b4"))
	elif magic:
		draw_circle(Vector2(x + TILE * 0.5, y + 8), 3.2, Color("9ad7ff"))
	elif id == "crossbowtower":
		draw_line(Vector2(x + 9, y + 14), Vector2(x + 22, y + 14), Color("241c16"), 2.0)
		draw_line(Vector2(x + 14, y + 10), Vector2(x + 14, y + 18), Color("241c16"), 2.0)
	else:
		draw_rect(Rect2(x + TILE * 0.5 - 0.6, y + 6, 1.4, 8), Color("6b4428"))
		var flag := PackedVector2Array([
			Vector2(x + TILE * 0.5, y + 6),
			Vector2(x + TILE * 0.5 + 6, y + 8),
			Vector2(x + TILE * 0.5, y + 10)
		])
		draw_colored_polygon(flag, Color("c4473a"))


func _draw_keep(b, x: float, y: float, w: float, h: float) -> void:
	draw_rect(Rect2(x, y + 6, w, h - 2), Color("5e686e"))
	draw_rect(Rect2(x + 6, y + 4, w - 12, 10), Color("e4ecef"))
	draw_rect(Rect2(x + 8, y + 14, w - 16, h - 22), Color("d9c7a4"))
	for i in 8:
		draw_rect(Rect2(x + 4 + i * 11, y - 1, 7, 8), Color("f7f8f6"))
		draw_rect(Rect2(x + 4 + i * 11, y + h - 8, 7, 8), Color("f7f8f6"))
	var roof := PackedVector2Array([Vector2(x + 24, y + 48), Vector2(x + w * 0.5, y + 18), Vector2(x + w - 24, y + 48)])
	draw_colored_polygon(roof, Color("8d3a32"))
	var roof2 := PackedVector2Array([
		Vector2(x + w * 0.5, y + 18),
		Vector2(x + w - 24, y + 48),
		Vector2(x + w - 30, y + 54),
		Vector2(x + w * 0.5, y + 26)
	])
	draw_colored_polygon(roof2, Color("c45a48"))
	draw_rect(Rect2(x + w * 0.5 - 8, y + 50, 16, 22), Color("f0d78c"))
	draw_rect(Rect2(x + w * 0.5 - 3, y + 58, 6, 14), Color("6b4428"))
	draw_rect(Rect2(x + w * 0.5 - 1, y + 10, 2, 12), Color("6b4428"))
	var flag := PackedVector2Array([
		Vector2(x + w * 0.5, y + 10),
		Vector2(x + w * 0.5 + 12, y + 14),
		Vector2(x + w * 0.5, y + 18)
	])
	draw_colored_polygon(flag, Color("c4473a"))
	_bar(x + 14, y + h - 16, w - 28, 5, b.hp / b.max_hp)


func _damage(b, x: float, y: float) -> void:
	if b.max_hp > 0.0 and b.hp < b.max_hp - 0.5 and str(b.def.get("kind", "")) != "keep":
		_bar(x + 3, y + TILE - 4, TILE - 6, 3, b.hp / b.max_hp)
	if b.hit_flash > 0.0:
		draw_rect(Rect2(x + 1, y + 1, TILE - 2, TILE - 2), Color(1, 1, 1, 0.8), false, 1.0)


func _bar(x: float, y: float, w: float, h: float, frac: float) -> void:
	draw_rect(Rect2(x, y, w, h), Color("1a120e"))
	var fill := Color("d7b15a") if frac > 0.4 else Color("c4473a")
	draw_rect(Rect2(x, y, w * maxf(0.0, frac), h), fill)


func _draw_unit(u) -> void:
	var scale := float(u.def.radius) / 1.7
	if bool(u.def.get("hero", false)):
		scale *= 1.08
	if bool(u.def.get("boss", false)):
		scale *= 1.05
	var face := -1.0 if str(u.team) == "ally" else 1.0
	var flash := 0.62 if u.hit_flash > 0.0 else 0.0
	CastleFigures.draw_on(self, u.def, Vector2(u.x, u.y), scale, face, flash, u.swing, u.swing_kind)


func _draw_shot(s) -> void:
	if s.kind == "blast":
		draw_circle(Vector2(s.x, s.y), 4, Color("f0d78c") if s.team == "ally" else Color("e07a3a"))
	else:
		var sp := sqrt(s.vx * s.vx + s.vy * s.vy)
		if sp < 0.001:
			sp = 1.0
		var a := Vector2(s.x, s.y)
		var b := a - Vector2(s.vx, s.vy) / sp * 10.0
		draw_line(a, b, Color("f7f1d4") if s.team == "ally" else Color("ffb089"), 2.0 if s.pierce > 0 else 1.0)


func _draw_hover() -> void:
	if game == null or not hover_on:
		return
	if game.phase == "win" or game.phase == "lose":
		return
	var tx := floori(hover.x / TILE)
	var ty := floori(hover.y / TILE)
	if tx < 0 or ty < 0 or tx >= COLS or ty >= ROWS:
		return
	draw_rect(Rect2(tx * TILE + 1, ty * TILE + 1, TILE - 2, TILE - 2), Color("e6c36a"), false, 2.0)
	if tool.is_empty():
		return
	var reach := 0.0
	var tint := Color(0.9, 0.76, 0.42, 0.45)
	if str(tool.get("type", "")) == "build":
		var def: Dictionary = CastleData.materials().get(str(tool.id), {})
		reach = float(def.get("range", 0))
	elif str(tool.get("type", "")) == "unit":
		var def2: Dictionary = CastleData.units().get(str(tool.id), {})
		reach = float(def2.get("range", 0))
		tint = Color(0.62, 0.78, 0.92, 0.45)
		if reach <= 40.0:
			reach = 0.0
	if reach > 0.0:
		draw_arc(Vector2(tx * TILE + TILE * 0.5, ty * TILE + TILE * 0.5), reach, 0, TAU, 48, tint, 1.0)


func _draw_banner() -> void:
	var alpha := clampf(float(game.banner.t), 0.0, 1.0)
	var bg := Color(0.06, 0.05, 0.035, 0.72 * alpha)
	draw_rect(Rect2(WORLD.x * 0.5 - 230, 16, 460, 62), bg)
	var title := Color("f3e6cf")
	title.a = alpha
	var sub := Color("e6c36a")
	sub.a = alpha
	draw_string(font, Vector2(WORLD.x * 0.5 - 220, 46), str(game.banner.text), HORIZONTAL_ALIGNMENT_CENTER, 440, 26, title)
	draw_string(font, Vector2(WORLD.x * 0.5 - 220, 66), str(game.banner.sub), HORIZONTAL_ALIGNMENT_CENTER, 440, 14, sub)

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
			var edge := tx < 8
			var n := (tx * 13 + ty * 7) % 5
			var color := Color("364232")
			if n == 0:
				color = Color("3e4b34")
			if edge:
				color = Color("4a342c") if n % 2 else Color("433028")
			draw_rect(Rect2(tx * TILE, ty * TILE, TILE, TILE), color)
	var grid := Color(0, 0, 0, 0.18)
	for tx in COLS + 1:
		draw_line(Vector2(tx * TILE, 0), Vector2(tx * TILE, WORLD.y), grid)
	for ty in ROWS + 1:
		draw_line(Vector2(0, ty * TILE), Vector2(WORLD.x, ty * TILE), grid)
	if game == null:
		return
	for b in game.buildings:
		if b.alive:
			_draw_building(b)
	for u in game.units:
		if u.alive:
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
	draw_string(font, Vector2(8, 14), "approach", HORIZONTAL_ALIGNMENT_LEFT, 80, 11, Color(0.95, 0.9, 0.81, 0.55))


func _draw_building(b) -> void:
	var x := float(b.tx * TILE)
	var y := float(b.ty * TILE)
	var w := float(b.w * TILE)
	var h := float(b.h * TILE)
	var def: Dictionary = b.def
	if str(def.kind) == "keep":
		draw_rect(Rect2(x + 2, y + 2, w - 4, h - 4), Color("6d5840"))
		draw_rect(Rect2(x + 8, y + 10, w - 16, h - 16), _col(def.color))
		for c in 3:
			draw_rect(Rect2(x + 10 + c * 26, y + 4, 16, 10), Color("8d7352"))
		draw_string(font, Vector2(x, y + h / 2.0 + 4.0), "KEEP", HORIZONTAL_ALIGNMENT_CENTER, w, 14, Color("f3e6cf"))
		_bar(x + 10, y + h - 14, w - 20, 6, b.hp / b.max_hp)
		return
	if bool(def.tar):
		draw_circle(Vector2(x + TILE * 0.5, y + TILE * 0.5), 10, Color("c45520") if b.burn > 0.0 else _col(def.color))
		return
	if str(def.id) == "spikes" or str(def.id) == "caltrops":
		var pts := PackedVector2Array()
		for s in 3:
			var sx := x + 6 + s * 8
			pts.append(Vector2(sx, y + 22))
			pts.append(Vector2(sx + 4, y + 8))
			pts.append(Vector2(sx + 8, y + 22))
		if pts.size() >= 3:
			draw_colored_polygon(pts.slice(0, 3), _col(def.color))
			draw_colored_polygon(pts.slice(3, 6), _col(def.color))
			draw_colored_polygon(pts.slice(6, 9), _col(def.color))
		return
	draw_rect(Rect2(x + 1, y + 1, TILE - 2, TILE - 2), _col(def.color))
	if str(def.kind) == "gate":
		draw_arc(Vector2(x + TILE * 0.5, y + TILE * 0.5 + 2), 7, PI, TAU, 12, Color("1b1612"), 3.0)
	elif str(def.kind) == "tower":
		draw_rect(Rect2(x + 11, y + 6, TILE - 22, 8), Color("241c16"))
		draw_rect(Rect2(x + TILE * 0.5 - 1, y + 4, 2, 8), Color("f0e2c4"))
	elif str(def.kind) == "wall" or str(def.id) == "stakes" or str(def.id) == "barricade":
		draw_rect(Rect2(x + 3, y + 3, TILE - 6, TILE - 6), Color(0, 0, 0, 0.28), false, 1.0)
	if b.max_hp > 0.0 and b.hp < b.max_hp - 0.5:
		_bar(x + 3, y + TILE - 5, TILE - 6, 3, b.hp / b.max_hp)
	if b.hit_flash > 0.0:
		draw_rect(Rect2(x + 1, y + 1, TILE - 2, TILE - 2), Color(1, 1, 1, 0.8), false, 1.0)


func _bar(x: float, y: float, w: float, h: float, frac: float) -> void:
	draw_rect(Rect2(x, y, w, h), Color("1a120e"))
	var fill := Color("d7b15a") if frac > 0.4 else Color("c4473a")
	draw_rect(Rect2(x, y, w * maxf(0.0, frac), h), fill)


func _draw_unit(u) -> void:
	var r := float(u.def.radius)
	if bool(u.def.hero):
		r += 3.0
	if bool(u.def.boss):
		r += 4.0
	var p := Vector2(u.x, u.y)
	var col := _col(u.def.color)
	if u.hit_flash > 0.0:
		col = col.lerp(Color.WHITE, 0.65)
	var pts := PackedVector2Array()
	if u.shape == "diamond":
		pts = PackedVector2Array([p + Vector2(0, -r), p + Vector2(r, 0), p + Vector2(0, r), p + Vector2(-r, 0)])
	elif u.shape == "triangle":
		pts = PackedVector2Array([p + Vector2(0, -r), p + Vector2(r, r * 0.85), p + Vector2(-r, r * 0.85)])
	elif u.shape == "square":
		draw_rect(Rect2(p.x - r, p.y - r, r * 2, r * 2), col)
		draw_rect(Rect2(p.x - r, p.y - r, r * 2, r * 2), Color("e7f2ff") if u.team == "ally" else Color("4a120e"), false, 1.0)
		return
	else:
		draw_circle(p, r, col)
		draw_arc(p, r, 0, TAU, 16, Color("e7f2ff") if u.team == "ally" else Color("4a120e"), 1.0)
		return
	draw_colored_polygon(pts, col)
	var outline := Color("e7f2ff") if u.team == "ally" else Color("4a120e")
	for i in pts.size():
		draw_line(pts[i], pts[(i + 1) % pts.size()], outline, 1.2 if bool(u.def.hero) or bool(u.def.boss) else 1.0)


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

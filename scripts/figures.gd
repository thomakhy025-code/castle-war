extends RefCounted
class_name CastleFigures

# Same standing figures as js/figures.js. Combat never reads this.

const LOOK := {
	"peasant": {"helm": "cap", "weapon": "fork"},
	"spear": {"helm": "kettle", "weapon": "spear", "shield": "round"},
	"sword": {"helm": "nasal", "weapon": "sword"},
	"axe": {"helm": "nasal", "weapon": "axe"},
	"pike": {"helm": "kettle", "weapon": "pike"},
	"halberd": {"helm": "sallet", "weapon": "halberd"},
	"shield": {"helm": "nasal", "weapon": "shortsword", "shield": "kite"},
	"hammer": {"helm": "great", "weapon": "hammer"},
	"archer": {"helm": "hood", "weapon": "bow", "quiver": true},
	"longbow": {"helm": "cap", "weapon": "longbow", "quiver": true},
	"crossbow": {"helm": "kettle", "weapon": "arbalest"},
	"outrider": {"helm": "cap", "weapon": "bow", "mount": "light", "quiver": true},
	"knight": {"helm": "great", "weapon": "lance", "shield": "heater", "mount": "caparison"},
	"lancer": {"helm": "sallet", "weapon": "lance", "mount": "light"},
	"paladin": {"helm": "great", "weapon": "sword", "shield": "cross", "mount": "caparison", "cape": true},
	"monk": {"helm": "tonsure", "weapon": "staff", "robe": true},
	"mage": {"helm": "wizard", "weapon": "orb", "robe": true},
	"arthur": {"helm": "crown", "weapon": "sword", "shield": "sun", "cape": true},
	"mob": {"helm": "hair", "weapon": "club"},
	"raider": {"helm": "hood", "weapon": "handaxe"},
	"bandit": {"helm": "hood", "weapon": "dagger", "shield": "buckler"},
	"rebel": {"helm": "cap", "weapon": "spear", "scarf": true},
	"footman": {"helm": "nasal", "weapon": "sword", "shield": "round"},
	"shieldman": {"helm": "great", "weapon": "spear", "shield": "tower"},
	"berserker": {"helm": "hair", "weapon": "dual", "bare": true},
	"earcher": {"helm": "nasal", "weapon": "bow", "quiver": true},
	"poacher": {"helm": "hood", "weapon": "shortbow", "quiver": true},
	"ecross": {"helm": "hood", "weapon": "crossbow"},
	"wolf": {"beast": "wolf"},
	"eknight": {"helm": "great", "weapon": "lance", "mount": "light"},
	"doom": {"helm": "horns", "weapon": "lance", "mount": "caparison", "cape": true},
	"ram": {"siege": "ram"},
	"ecatapult": {"siege": "catapult"},
	"ogre": {"helm": "hair", "weapon": "tree", "bare": true, "bulk": 1.45, "tusks": true},
	"warlord": {"helm": "horns", "weapon": "greataxe", "cape": true, "bulk": 1.18}
}

const OPEN_FACE := {
	"cap": true, "hair": true, "hood": true, "tonsure": true, "crown": true,
	"kettle": true, "wizard": true, "nasal": true
}

static var _pen = null
const INK := Color("1a1410")


static func known(id: String) -> bool:
	return LOOK.has(id)


static func draw_on(node: CanvasItem, def: Dictionary, at: Vector2, figure_scale: float, face: float, hit: float, swing: float = 0.0, swing_kind: String = "") -> void:
	var id := str(def.get("id", ""))
	if not LOOK.has(id):
		return
	if _pen == null:
		_pen = Pen.new()
	_pen.setup(node, at, figure_scale, face, hit, swing, swing_kind)
	_pen.paint(def, LOOK[id])


class Pen:
	var item: CanvasItem
	var origin := Vector2.ZERO
	var scale := 1.0
	var face := 1.0
	var flash := 0.0
	var ox := 0.0
	var oy := 0.0
	var sx := 1.0
	var sy := 1.0
	var rot := 0.0
	var jab := 0.0
	var strike := ""
	var stack: Array = []

	func setup(node: CanvasItem, at: Vector2, figure_scale: float, face_dir: float, hit: float, swing: float = 0.0, swing_kind: String = "") -> void:
		item = node
		origin = at
		scale = figure_scale
		face = -1.0 if face_dir < 0.0 else 1.0
		flash = hit
		sx = face * figure_scale
		sy = figure_scale
		jab = sin(clampf(swing / 0.28, 0.0, 1.0) * PI * 0.5) if swing > 0.0 else 0.0
		strike = swing_kind
		var local_x := 0.0
		var local_y := 0.0
		rot = 0.0
		if jab > 0.0:
			if swing_kind == "shot":
				local_x = -jab * 1.15
				local_y = jab * 0.15
				rot = -jab * 0.35
			else:
				local_x = jab * 2.0
				local_y = -jab * 0.4
				rot = jab * 0.55
		ox = local_x * sx
		oy = local_y * sy
		stack.clear()

	func pt(x: float, y: float) -> Vector2:
		var lx := x
		var ly := y
		if rot != 0.0:
			var c := cos(rot)
			var s := sin(rot)
			lx = x * c - y * s
			ly = x * s + y * c
		return origin + Vector2(ox + lx * sx, oy + ly * sy)

	func lw(local_w: float) -> float:
		return local_w * absf(sy)

	func push() -> void:
		stack.append([ox, oy, sx, sy])

	func pop() -> void:
		var frame: Array = stack.pop_back()
		ox = float(frame[0])
		oy = float(frame[1])
		sx = float(frame[2])
		sy = float(frame[3])

	func translate(dx: float, dy: float) -> void:
		ox += dx * sx
		oy += dy * sy

	func zoom(k: float) -> void:
		sx *= k
		sy *= k

	func tone(hex: String, amt: float) -> Color:
		var c := Color.html(hex)
		if amt > 0.0:
			c = c.lerp(Color.BLACK, amt)
		if flash > 0.0:
			c = c.lerp(Color.WHITE, flash)
		return c

	func poly(pts: Array, color: Color, edge: bool = true, rim: Color = Color(0, 0, 0, 0)) -> void:
		var p := PackedVector2Array()
		p.resize(pts.size())
		for i in pts.size():
			var pair: Array = pts[i]
			p[i] = pt(float(pair[0]), float(pair[1]))
		if p.size() >= 3:
			item.draw_colored_polygon(p, color)
		if p.size() < 2:
			return
		var closed := PackedVector2Array()
		closed.resize(p.size() + 1)
		for i in p.size():
			closed[i] = p[i]
		closed[p.size()] = p[0]
		if rim.a > 0.0:
			item.draw_polyline(closed, rim, lw(1.2), true)
		if edge:
			item.draw_polyline(closed, INK, lw(0.55), true)

	func circ(x: float, y: float, r: float, color: Color, edge: bool = true) -> void:
		var c := pt(x, y)
		item.draw_circle(c, r * absf(sy), color)
		if edge:
			item.draw_arc(c, r * absf(sy), 0.0, TAU, 16, INK, lw(0.55), true)

	func blob(x: float, y: float, rx: float, ry: float, color: Color) -> void:
		var p := PackedVector2Array()
		p.resize(14)
		for i in 14:
			var a := TAU * float(i) / 14.0
			p[i] = pt(x + cos(a) * rx, y + sin(a) * ry)
		item.draw_colored_polygon(p, color)

	func shadow(wide: bool) -> void:
		blob(0.9, 3.7, 6.6 if wide else 3.5, 1.35, Color(0.16, 0.12, 0.04, 0.28))

	func head(kind: String, hex: String) -> void:
		push()
		translate(0.15, -4.35)
		zoom(1.45)
		var metal := tone("#d7dee6", 0.0)
		var metal_dark := tone("#7f8b98", 0.05)
		var dark := tone("#241c16", 0.0)
		var gold := tone("#e6c36a", 0.0)
		var hair := tone("#6a3b24", 0.0)
		var skin := tone("#f0c7a0", 0.0)
		var dyed := tone(hex, 0.0)
		circ(0.0, 0.0, 1.7, skin, true)
		if kind == "great" or kind == "horns":
			circ(0.0, 0.0, 1.9, metal, true)
			poly([[-0.85, -0.15], [0.9, -0.15], [0.9, 0.4], [-0.85, 0.4]], dark, false)
			if kind == "horns":
				var horn := tone("#e7d3a4", 0.0)
				poly([[-0.9, -1.15], [-2.2, -3.1], [-0.2, -1.2]], horn, true)
				poly([[0.7, -1.15], [2.0, -3.15], [1.35, -1.05]], horn, true)
		elif kind == "kettle":
			circ(0.0, -0.45, 1.25, metal, true)
			poly([[-2.45, -0.15], [2.45, -0.15], [2.2, 0.5], [-2.2, 0.5]], metal_dark, true)
		elif kind == "nasal":
			circ(0.0, -0.35, 1.4, metal, true)
			poly([[-0.28, -0.2], [0.32, -0.2], [0.32, 1.35], [-0.28, 1.35]], metal, true)
		elif kind == "sallet":
			poly([[-1.7, 0.15], [1.05, 0.05], [1.45, -0.7], [-0.2, -2.15], [-1.85, -0.55]], metal, true)
			poly([[0.15, -0.35], [1.15, -0.35], [1.15, 0.1], [0.15, 0.1]], dark, false)
		elif kind == "crown":
			poly([[-1.7, -0.85], [1.7, -0.85], [1.7, 0.15], [-1.7, 0.15]], gold, true)
			poly([[-1.7, -0.85], [-1.05, -2.35], [-0.4, -0.85]], gold, true)
			poly([[-0.4, -0.85], [0.0, -2.65], [0.4, -0.85]], gold, true)
			poly([[0.4, -0.85], [1.05, -2.35], [1.7, -0.85]], gold, true)
		elif kind == "wizard":
			poly([[-2.2, -0.55], [2.2, -0.55], [2.0, 0.1], [-2.0, 0.1]], tone(hex, 0.2), true)
			poly([[-1.35, -0.6], [1.35, -0.6], [0.1, -4.4]], dyed, true)
		elif kind == "hood":
			poly([[-1.9, 0.35], [-1.7, -1.7], [0.15, -2.45], [1.85, -1.45], [1.75, 0.25], [0.85, -0.35], [-0.75, -0.35]], dyed, true)
		elif kind == "cap":
			poly([[-1.55, -0.7], [1.45, -0.6], [0.1, -2.2]], dyed, true)
		elif kind == "tonsure":
			circ(-0.35, -1.15, 0.9, hair, false)
			circ(0.1, -0.25, 0.7, skin, false)
		elif kind == "hair":
			poly([[-1.5, -0.55], [-2.0, -2.15], [-0.7, -0.9]], hair, true)
			poly([[-0.45, -1.15], [0.05, -2.7], [0.6, -1.0]], hair, true)
			poly([[0.45, -0.9], [1.25, -2.45], [1.6, -0.6]], hair, true)
		if CastleFigures.OPEN_FACE.has(kind):
			var eye_y := 0.35 if (kind == "hood" or kind == "kettle" or kind == "wizard") else 0.15
			circ(0.55, eye_y, 0.26, Color("241810"), false)
		pop()

	func shield(kind: String, hex: String) -> void:
		if kind == "":
			return
		push()
		translate(0.35, -2.55)
		var plate := tone(hex, 0.12)
		var metal := tone("#d7dee6", 0.0)
		var gold := tone("#e6c36a", 0.0)
		if kind == "round":
			circ(0.35, 2.15, 1.65, plate, true)
			circ(0.35, 2.15, 0.45, metal, true)
		elif kind == "buckler":
			circ(0.7, 1.85, 1.05, metal, true)
		elif kind == "kite":
			poly([[-0.7, 0.7], [1.7, 1.15], [1.15, 3.7], [-0.85, 2.7]], plate, true)
			circ(0.35, 2.0, 0.4, metal, true)
		elif kind == "tower":
			poly([[-0.85, 0.35], [1.55, 0.35], [1.55, 3.85], [-0.85, 3.85]], plate, true)
			poly([[-0.85, 1.9], [1.55, 1.9], [1.55, 2.25], [-0.85, 2.25]], metal, false)
		else:
			poly([[-0.55, 0.85], [1.85, 1.05], [1.65, 2.85], [0.7, 3.55], [-0.55, 2.55]], plate, true)
			if kind == "cross":
				poly([[0.35, 1.15], [0.85, 1.15], [0.85, 3.05], [0.35, 3.05]], gold, false)
				poly([[-0.15, 1.85], [1.4, 1.85], [1.4, 2.3], [-0.15, 2.3]], gold, false)
			elif kind == "sun":
				circ(0.55, 2.05, 0.72, gold, false)
				circ(0.55, 2.05, 0.28, tone("#fff4c8", 0.0), false)
			else:
				circ(0.6, 2.05, 0.38, metal, false)
		pop()

	func pole(reach: float) -> void:
		var wood := tone("#6b432c", 0.0)
		var metal := tone("#d7dee6", 0.0)
		poly([[2.3, -0.32], [2.3, 0.32], [reach - 1.1, 0.22], [reach - 1.1, -0.22]], wood, true)
		poly([[reach - 1.35, -0.62], [reach + 0.55, 0.0], [reach - 1.35, 0.62]], metal, true)

	func _curve(x0: float, xm: float, y0: float, y1: float, n: int) -> Array:
		var pts: Array = []
		for i in n + 1:
			var t := float(i) / float(n)
			var u := 1.0 - t
			pts.append([u * u * x0 + 2.0 * u * t * xm + t * t * x0, u * u * y0 + t * t * y1])
		return pts

	func bow(length: float) -> void:
		var wood := tone("#6b432c", 0.0)
		var string := tone("#f3e6cf", 0.0)
		var mid := 1.4
		var y0 := -length
		var y1 := length * 0.85
		var outer: Array = _curve(mid, mid + 1.7, y0, y1, 6)
		var inner: Array = _curve(mid + 0.7, mid + 1.15, y0 + 0.35, y1 - 0.35, 6)
		inner.reverse()
		var ring: Array = outer.duplicate()
		ring.append_array(inner)
		poly(ring, wood, true)
		poly([[mid + 0.15, y0 + 0.2], [mid + 0.45, y0 + 0.15], [mid + 0.45, y1 - 0.15], [mid + 0.15, y1 - 0.2]], string, false)
		var shaft := tone("#c4a46a", 0.0)
		poly([[mid + 0.3, -0.22], [mid + length * 1.35, -0.28], [mid + length * 1.35, 0.18], [mid + 0.3, 0.22]], shaft, false)
		poly([[mid + length * 1.15, -0.55], [mid + length * 1.7, -0.05], [mid + length * 1.15, 0.45]], tone("#d7dee6", 0.0), true)

	func weapon(kind: String) -> void:
		var wood := tone("#6b432c", 0.0)
		var metal := tone("#d7dee6", 0.0)
		var gold := tone("#e6c36a", 0.0)
		if kind == "spear":
			pole(10.2)
		elif kind == "pike":
			pole(13.6)
		elif kind == "fork":
			poly([[2.2, -0.3], [2.2, 0.35], [6.4, 0.2], [6.4, -0.25]], wood, true)
			poly([[5.5, -1.15], [6.9, -1.15], [6.7, -0.15], [5.5, -0.15]], metal, true)
			poly([[5.7, -0.45], [7.5, -0.15], [5.7, 0.2]], metal, true)
			poly([[5.5, 0.15], [6.9, 0.15], [6.7, 1.15], [5.5, 1.05]], metal, true)
		elif kind == "sword":
			poly([[2.5, -0.15], [3.05, -0.55], [6.6, -1.35], [6.05, -0.75]], metal, true)
			poly([[2.15, 0.45], [3.7, -0.55], [3.25, -0.95], [1.85, 0.05]], gold, true)
		elif kind == "shortsword":
			poly([[2.3, -0.7], [2.85, -1.05], [4.2, -3.4], [3.6, -3.5]], metal, true)
			poly([[1.9, -0.15], [3.05, -0.85], [2.6, -1.2], [1.55, -0.45]], gold, true)
		elif kind == "axe":
			poly([[2.3, -0.15], [2.9, 0.2], [5.3, -1.5], [4.7, -1.75]], wood, true)
			poly([[4.4, -0.7], [7.2, -2.2], [6.7, 0.15], [4.5, -0.15]], metal, true)
		elif kind == "handaxe":
			poly([[2.2, 0.1], [2.8, 0.35], [4.3, -0.8], [3.7, -1.0]], wood, true)
			poly([[3.6, -0.2], [5.6, -1.35], [5.25, 0.35], [3.7, 0.15]], metal, true)
		elif kind == "halberd":
			pole(11.4)
			poly([[7.2, -0.85], [9.6, -1.7], [9.1, 0.15], [7.3, -0.15]], metal, true)
			poly([[7.4, 0.15], [6.2, 1.15], [7.6, 0.7]], metal, true)
		elif kind == "hammer":
			poly([[2.3, -0.1], [2.9, 0.25], [5.1, -1.2], [4.5, -1.45]], wood, true)
			poly([[4.1, -2.35], [6.7, -2.7], [6.85, -0.35], [4.25, -0.15]], metal, true)
		elif kind == "club":
			poly([[2.2, -0.35], [2.9, 0.25], [5.4, -1.15], [6.2, -0.55], [5.6, 0.35], [3.0, 0.55]], wood, true)
		elif kind == "tree":
			poly([[1.8, -0.7], [3.2, 0.5], [6.6, -1.8], [8.2, -0.6], [7.2, 0.8], [3.4, 1.0]], wood, true)
		elif kind == "dual":
			poly([[1.6, -1.2], [2.3, -1.45], [3.5, -3.3], [2.8, -3.4]], wood, true)
			poly([[2.8, -2.5], [4.8, -3.6], [4.5, -1.7], [2.9, -1.9]], metal, true)
			poly([[2.4, 0.4], [3.1, 0.15], [5.2, -1.1], [4.6, -1.35]], wood, true)
			poly([[4.4, -0.45], [6.4, -1.45], [6.1, 0.15], [4.45, 0.2]], metal, true)
		elif kind == "dagger":
			poly([[2.3, 0.15], [2.8, -0.15], [4.6, -0.85], [4.15, -1.05]], metal, true)
			poly([[1.9, 0.45], [3.2, -0.15], [2.85, -0.45], [1.65, 0.15]], gold, true)
		elif kind == "bow":
			bow(2.6)
		elif kind == "longbow":
			bow(3.5)
		elif kind == "shortbow":
			bow(1.7)
		elif kind == "crossbow" or kind == "arbalest":
			var long := kind == "arbalest"
			var tip := 8.4 if long else 6.8
			var bow_y := -1.8 if long else -1.35
			var bow_y2 := 1.7 if long else 1.3
			poly([[2.0, -0.35], [tip - 1.4, -0.5], [tip - 1.2, 0.45], [2.1, 0.55]], wood, true)
			poly([[3.3, bow_y], [4.15, bow_y + 0.15], [4.2, bow_y2], [3.35, bow_y2 - 0.15]], wood, true)
			poly([[3.5, 0.05], [tip, -0.05], [tip, 0.4], [3.5, 0.45]], tone("#c4a46a", 0.0), false)
			poly([[tip - 0.45, -0.4], [tip + 0.7, 0.18], [tip - 0.45, 0.75]], metal, true)
		elif kind == "staff":
			poly([[2.15, -0.28], [2.15, 0.32], [2.55, -4.6], [1.85, -4.65]], wood, true)
			circ(2.2, -5.25, 0.7, tone("#8d6b3c", 0.0), true)
		elif kind == "orb":
			poly([[2.15, -0.28], [2.15, 0.32], [2.45, -4.2], [1.8, -4.25]], wood, true)
			circ(2.15, -5.15, 1.05, tone("#8fd0ff", 0.0), true)
			circ(1.95, -5.4, 0.38, tone("#f7fbff", 0.0), false)
		elif kind == "lance":
			poly([[0.4, -0.22], [0.4, 0.32], [12.2, 0.05], [12.2, -0.28]], wood, true)
			poly([[11.4, -0.7], [13.6, -0.05], [11.4, 0.55]], metal, true)
		elif kind == "greataxe":
			poly([[2.2, -0.2], [2.9, 0.25], [5.6, -1.8], [4.9, -2.05]], wood, true)
			poly([[4.5, -0.8], [8.2, -2.6], [7.6, 0.35], [4.7, -0.15], [5.8, -1.5]], metal, true)

	func _legs(spots: Array, dark: Color) -> void:
		for p in spots:
			var px := float(p[0])
			var py := float(p[1])
			poly([[px, py], [px + 0.9, py - 0.05], [px + 1.05, py + 2.55], [px + 0.1, py + 2.6]], dark, true)

	func horse(look: Dictionary, hex: String) -> void:
		var cap := str(look.get("mount", "")) == "caparison"
		var body := tone(hex, 0.0) if cap else tone("#8d5a34", 0.0)
		var dark := tone("#3a2618", 0.0)
		var metal := tone("#d7dee6", 0.0)
		_legs([[-3.1, -0.9], [-3.1, 1.15], [1.8, -0.9], [1.8, 1.15]], dark)
		poly([[-4.6, -0.35], [-6.6, -1.15], [-6.3, 0.35], [-4.5, 0.55]], dark, true)
		poly([[-4.8, -1.55], [3.2, -1.4], [3.8, 0.0], [3.2, 1.5], [-4.8, 1.4], [-5.4, 0.0]], body, true)
		if cap:
			poly([[-4.2, -0.35], [2.6, -0.25], [2.6, 0.35], [-4.2, 0.28]], tone("#241810", 0.0), false)
		poly([[2.4, -0.9], [5.6, -0.55], [6.3, -1.7], [4.6, -1.85]], body, true)
		poly([[4.5, -1.7], [7.4, -1.15], [7.2, -0.15], [4.7, -0.45]], body, true)
		poly([[5.3, -1.75], [5.7, -2.7], [6.3, -1.55]], body, true)
		circ(6.35, -0.85, 0.26, Color("1a1410"), false)
		if cap:
			poly([[4.9, -1.55], [6.9, -1.15], [6.7, -0.65], [5.0, -0.95]], metal, true)

	func wolf(hex: String) -> void:
		var fur := tone(hex, 0.0)
		var dark := tone(hex, 0.38)
		for p in [[-3.2, -0.7], [-3.2, 0.95], [1.4, -0.6], [1.4, 1.0]]:
			var px := float(p[0])
			var py := float(p[1])
			poly([[px, py], [px + 0.75, py], [px + 0.85, py + 2.35], [px + 0.05, py + 2.4]], dark, true)
		poly([[-4.2, -0.2], [-6.4, -1.35], [-5.8, 0.15], [-4.0, 0.45]], dark, true)
		poly([[-4.4, -1.25], [2.6, -1.1], [3.3, 0.0], [2.5, 1.2], [-4.4, 1.15]], fur, true)
		poly([[2.2, -0.7], [5.6, -0.35], [6.1, 0.55], [2.8, 0.85]], fur, true)
		poly([[3.4, -0.75], [3.8, -1.9], [4.5, -0.55]], dark, true)
		poly([[4.3, -0.55], [5.0, -1.7], [5.5, -0.35]], fur, true)
		circ(4.7, 0.05, 0.24, Color("1a1410"), false)
		poly([[5.2, 0.45], [5.5, 1.15], [5.85, 0.45]], tone("#f4efe4", 0.0), false)

	func ram(hex: String) -> void:
		var wood := tone("#6b432c", 0.0)
		var frame := tone(hex, 0.0)
		var metal := tone("#d7dee6", 0.0)
		var dark := tone("#241c16", 0.0)
		circ(-3.2, 1.7, 1.15, dark, true)
		circ(2.4, 1.7, 1.15, dark, true)
		circ(-3.2, -1.55, 1.15, dark, true)
		circ(2.4, -1.55, 1.15, dark, true)
		poly([[-4.6, -2.15], [4.2, -2.15], [4.6, 2.05], [-4.8, 2.05]], frame, true)
		poly([[-1.2, -0.55], [7.6, -0.55], [7.6, 0.7], [-1.2, 0.7]], wood, true)
		poly([[6.6, -1.15], [9.4, -0.85], [9.4, 1.05], [6.6, 1.25]], metal, true)

	func catapult(hex: String) -> void:
		var wood := tone(hex, 0.0)
		var dark := tone("#241c16", 0.0)
		var stone := tone("#c8c2b4", 0.0)
		circ(-3.4, 1.55, 1.05, dark, true)
		circ(2.2, 1.55, 1.05, dark, true)
		circ(-3.4, -1.45, 1.05, dark, true)
		circ(2.2, -1.45, 1.05, dark, true)
		poly([[-4.4, -1.9], [3.4, -1.9], [3.4, 1.9], [-4.4, 1.9]], wood, true)
		poly([[-0.8, -1.5], [0.5, -1.5], [0.2, 1.5], [-1.1, 1.5]], wood, true)
		poly([[-0.2, -0.4], [6.4, -2.6], [6.8, -1.7], [0.3, 0.35]], wood, true)
		circ(6.6, -2.55, 0.85, stone, true)

	func person(look: Dictionary, hex: String, mounted: bool) -> void:
		push()
		if mounted:
			translate(-1.1, -3.15)
			zoom(0.62)
		var cloth := tone(hex, 0.0)
		var shade := tone(hex, 0.22)
		var boot := tone("#3a2a20", 0.0)
		var skin := tone("#f0c7a0", 0.0)
		var wood := tone("#6b432c", 0.0)
		if bool(look.get("cape", false)):
			poly([[-0.3, -2.6], [-3.5, -0.8], [-3.0, 2.2], [-0.1, 1.1]], tone(hex, 0.42), true)
		if bool(look.get("quiver", false)):
			poly([[-2.35, -0.6], [-1.2, -0.7], [-1.05, 1.5], [-2.45, 1.4]], wood, true)
			poly([[-2.15, -0.7], [-1.7, -0.75], [-1.9, -1.7]], tone("#d7dee6", 0.0), false)
		if not bool(look.get("robe", false)):
			poly([[-1.45, 0.85], [-0.2, 0.75], [-0.4, 3.45], [-1.75, 3.5]], shade, true)
			poly([[0.15, 0.8], [1.35, 0.95], [1.5, 3.55], [0.15, 3.4]], cloth, true)
			poly([[-1.8, 2.95], [-0.3, 2.9], [-0.35, 3.65], [-1.9, 3.7]], boot, false)
			poly([[0.1, 3.05], [1.55, 3.15], [1.6, 3.8], [0.05, 3.7]], boot, false)
		if bool(look.get("robe", false)):
			poly([[-2.35, -2.5], [1.75, -2.25], [2.05, 3.35], [-2.6, 3.55]], cloth, true)
			poly([[-0.3, -2.2], [0.55, -2.15], [0.4, 2.4], [-0.45, 2.45]], tone(hex, 0.28), false)
		elif bool(look.get("bare", false)):
			poly([[-1.85, -2.35], [1.6, -2.1], [1.45, 1.15], [-1.95, 1.3]], skin, true)
			poly([[-1.95, 0.45], [1.5, 0.35], [1.6, 2.7], [-2.05, 2.8]], cloth, true)
		else:
			poly([[-2.05, -2.45], [1.65, -2.2], [1.8, 1.2], [-2.2, 1.4]], cloth, true)
			poly([[-1.7, 0.15], [1.4, 0.05], [1.35, 0.7], [-1.75, 0.8]], tone("#241c16", 0.0), false)
			poly([[-1.7, -2.25], [0.3, -2.15], [0.15, -1.15], [-1.55, -1.05]], cloth, false)
		if bool(look.get("scarf", false)):
			poly([[0.5, -1.7], [2.4, -0.9], [1.5, 0.15]], tone("#c4473a", 0.0), true)
		if str(look.get("helm", "")) == "crown":
			var gold := tone("#e6c36a", 0.0)
			poly([[-1.85, -2.55], [-0.55, -2.15], [-0.75, -1.15], [-2.0, -1.4]], gold, true)
			poly([[0.35, -2.25], [1.75, -2.7], [1.6, -1.25], [0.3, -1.05]], gold, true)
		shield(str(look.get("shield", "")), hex)
		head(str(look.get("helm", "")), hex)
		push()
		translate(0.6, -1.25)
		if bool(look.get("tusks", false)):
			var ivory := tone("#f6f1e4", 0.0)
			poly([[1.5, -1.7], [1.9, -0.55], [2.25, -1.65]], ivory, true)
			poly([[2.2, -1.85], [2.7, -0.65], [3.05, -1.75]], ivory, true)
		weapon(str(look.get("weapon", "")))
		pop()
		pop()

	func paint(def: Dictionary, look: Dictionary) -> void:
		var hex := str(def.get("color", "#888888"))
		push()
		zoom(float(look.get("bulk", 1.0)))
		var beast := str(look.get("beast", ""))
		var siege := str(look.get("siege", ""))
		var mount := str(look.get("mount", ""))
		shadow(mount != "" or siege != "" or beast != "")
		if beast == "wolf":
			wolf(hex)
		elif siege == "ram":
			ram(hex)
		elif siege == "catapult":
			catapult(hex)
		else:
			if mount != "":
				horse(look, hex)
			person(look, hex, mount != "")
		pop()
		if jab > 0.2 and strike != "shot":
			var slash := PackedVector2Array([pt(1.0, 1.1), pt(3.2, -0.4), pt(5.6, -2.6)])
			item.draw_polyline(slash, Color(1.0, 0.925, 0.77, 0.25 + jab * 0.6), lw(0.75), true)


class Mark extends Control:
	var def: Dictionary = {}
	var facing := 1.0
	var draw_scale := 1.85
	var box := Vector2(28, 28)

	func _ready() -> void:
		custom_minimum_size = box
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		size_flags_vertical = Control.SIZE_SHRINK_CENTER

	func _draw() -> void:
		var area := size
		if area.x < 8.0:
			area = custom_minimum_size
		var id := str(def.get("id", ""))
		if not CastleFigures.known(id):
			if def.has("color"):
				draw_rect(Rect2((area.x - 12.0) * 0.5, (area.y - 12.0) * 0.5, 12.0, 12.0), Color.html(str(def.color)))
			return
		CastleFigures.draw_on(self, def, Vector2(area.x * 0.28, area.y * 0.64), draw_scale, facing, 0.0)


class Portrait extends Control:
	var def: Dictionary = {}

	func _ready() -> void:
		custom_minimum_size = Vector2(180, 112)
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func show_def(next: Dictionary) -> void:
		def = next
		visible = CastleFigures.known(str(next.get("id", "")))
		queue_redraw()

	func _draw() -> void:
		var area := size
		if area.y < 8.0:
			area = custom_minimum_size
		draw_rect(Rect2(Vector2.ZERO, area), Color("7eaf4a"))
		draw_rect(Rect2(0, area.y - area.y * 22.0 / 112.0, area.x, area.y * 22.0 / 112.0), Color("6a9840"))
		if not CastleFigures.known(str(def.get("id", ""))):
			return
		var foot := Vector2(area.x * 62.0 / 180.0, area.y * 68.0 / 112.0)
		CastleFigures.draw_on(self, def, foot, 4.6 * area.y / 112.0, 1.0, 0.0)

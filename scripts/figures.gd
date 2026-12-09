extends RefCounted
class_name CastleFigures

# Same side-view figures as js/figures.js. Combat never reads this.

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


static func draw_on(node: CanvasItem, def: Dictionary, at: Vector2, figure_scale: float, face: float, hit: float) -> void:
	var id := str(def.get("id", ""))
	if not LOOK.has(id):
		return
	if _pen == null:
		_pen = Pen.new()
	_pen.setup(node, at, figure_scale, face, hit)
	_pen.paint(def, LOOK[id])


class Pen:
	var item: CanvasItem
	var origin := Vector2.ZERO
	var scale := 1.0
	var face := 1.0
	var flash := 0.0
	var ox := 0.0
	var oy := 0.0

	func setup(node: CanvasItem, at: Vector2, figure_scale: float, face_dir: float, hit: float) -> void:
		item = node
		origin = at
		scale = figure_scale
		face = -1.0 if face_dir < 0.0 else 1.0
		flash = hit
		ox = 0.0
		oy = 0.0

	func pt(x: float, y: float) -> Vector2:
		return origin + Vector2((x + ox) * face * scale, (y + oy) * scale)

	func lw(local_w: float) -> float:
		return local_w * scale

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
		item.draw_circle(c, r * scale, color)
		if edge:
			item.draw_arc(c, r * scale, 0.0, TAU, 16, INK, lw(0.55), true)

	func blob(x: float, y: float, rx: float, ry: float, color: Color) -> void:
		var p := PackedVector2Array()
		p.resize(14)
		for i in 14:
			var a := TAU * float(i) / 14.0
			p[i] = pt(x + cos(a) * rx, y + sin(a) * ry)
		item.draw_colored_polygon(p, color)

	func shadow(wide: bool) -> void:
		blob(0.0, 6.6, 8.4 if wide else 4.5, 1.45, Color(0, 0, 0, 0.28))

	func head(kind: String, hex: String) -> void:
		var metal := tone("#d7dee6", 0.0)
		var metal_dark := tone("#7f8b98", 0.05)
		var dark := tone("#241c16", 0.0)
		var gold := tone("#e6c36a", 0.0)
		var hair := tone("#6a3b24", 0.0)
		var skin := tone("#f0c7a0", 0.0)
		var dyed := tone(hex, 0.0)
		circ(0.0, -4.7, 2.2, skin, true)
		if kind == "great" or kind == "horns":
			circ(0.0, -4.7, 2.45, metal, true)
			poly([[-1.35, -5.2], [1.4, -5.2], [1.4, -4.45], [-1.35, -4.45]], dark, false)
			if kind == "horns":
				poly([[-1.45, -6.5], [-3.7, -9.8], [-2.15, -6.2]], tone("#e7d3a4", 0.0), true)
				poly([[1.45, -6.5], [3.7, -9.8], [2.15, -6.2]], tone("#e7d3a4", 0.0), true)
		elif kind == "kettle":
			circ(0.0, -5.55, 1.65, metal, true)
			poly([[-3.6, -5.05], [3.6, -5.05], [3.25, -4.15], [-3.25, -4.15]], metal_dark, true)
		elif kind == "nasal":
			circ(0.0, -5.4, 1.85, metal, true)
			poly([[-0.38, -5.2], [0.42, -5.2], [0.42, -2.85], [-0.38, -2.85]], metal, true)
		elif kind == "sallet":
			poly([[-2.55, -4.25], [1.45, -4.45], [2.25, -5.7], [-0.35, -7.6], [-2.75, -5.55]], metal, true)
			poly([[-2.2, -3.7], [-4.7, -2.7], [-4.25, -1.85], [-2.15, -2.85]], metal_dark, true)
			poly([[0.35, -5.15], [1.7, -5.15], [1.7, -4.55], [0.35, -4.55]], dark, false)
		elif kind == "crown":
			poly([[-2.35, -6.05], [2.35, -6.05], [2.35, -4.7], [-2.35, -4.7]], gold, true)
			poly([[-2.35, -6.05], [-1.5, -8.15], [-0.65, -6.05]], gold, true)
			poly([[-0.55, -6.05], [0.0, -8.55], [0.55, -6.05]], gold, true)
			poly([[0.7, -6.05], [1.55, -8.15], [2.35, -6.05]], gold, true)
		elif kind == "wizard":
			poly([[-3.35, -5.2], [3.35, -5.2], [3.05, -4.35], [-3.05, -4.35]], tone(hex, 0.2), true)
			poly([[-2.15, -5.25], [2.15, -5.25], [0.15, -11.5]], dyed, true)
		elif kind == "hood":
			poly([[-2.95, -3.45], [-2.55, -6.9], [0.25, -8.15], [2.75, -6.35], [2.55, -3.55], [1.2, -4.5], [-1.2, -4.5]], dyed, true)
		elif kind == "cap":
			poly([[-2.3, -5.75], [2.1, -5.6], [0.15, -7.85]], dyed, true)
		elif kind == "tonsure":
			circ(-0.55, -6.25, 1.2, hair, false)
			circ(0.15, -5.15, 0.85, skin, false)
		elif kind == "hair":
			poly([[-2.25, -5.3], [-2.9, -7.6], [-1.15, -5.9]], hair, true)
			poly([[-0.85, -6.25], [-0.15, -8.45], [0.75, -6.05]], hair, true)
			poly([[0.55, -5.9], [1.65, -8.15], [2.25, -5.45]], hair, true)
			poly([[1.75, -5.05], [3.05, -6.75], [2.55, -4.35]], hair, true)
		if OPEN_FACE.has(kind):
			var eye_y := -4.05 if (kind == "hood" or kind == "kettle" or kind == "wizard") else -4.85
			circ(0.9, eye_y, 0.32, Color("241810"), false)

	func shield(kind: String, hex: String) -> void:
		if kind == "":
			return
		var plate := tone(hex, 0.14)
		var metal := tone("#d7dee6", 0.0)
		var gold := tone("#e6c36a", 0.0)
		if kind == "round":
			circ(3.55, 0.45, 2.55, plate, true)
			circ(3.55, 0.45, 0.7, metal, true)
		elif kind == "buckler":
			circ(3.7, 1.15, 1.55, metal, true)
		elif kind == "kite":
			poly([[0.35, -3.6], [5.0, -1.15], [3.45, 5.6], [0.15, 2.05]], plate, true)
			circ(2.35, 0.35, 0.62, metal, true)
		elif kind == "tower":
			poly([[0.1, -4.7], [4.95, -4.7], [4.95, 5.9], [0.1, 5.9]], plate, true)
			poly([[0.1, -0.15], [4.95, -0.15], [4.95, 0.55], [0.1, 0.55]], metal, false)
		else:
			poly([[0.85, -2.75], [4.75, -2.2], [4.35, 2.05], [2.55, 3.75], [0.85, 1.95]], plate, true)
			if kind == "cross":
				poly([[2.15, -1.75], [2.95, -1.75], [2.95, 2.35], [2.15, 2.35]], gold, false)
				poly([[1.1, -0.4], [4.0, -0.4], [4.0, 0.45], [1.1, 0.45]], gold, false)
			elif kind == "sun":
				circ(2.7, 0.05, 1.08, gold, false)
				circ(2.7, 0.05, 0.4, tone("#fff4c8", 0.0), false)
			else:
				circ(2.75, 0.15, 0.55, metal, false)

	func pole(reach: float) -> void:
		var wood := tone("#6b432c", 0.0)
		var metal := tone("#d7dee6", 0.0)
		poly([[1.45, 3.4], [2.55, 3.15], [3.15, reach + 1.35], [2.05, reach + 1.5]], wood, true)
		poly([[1.85, reach + 1.55], [2.6, reach - 1.55], [3.55, reach + 1.45]], metal, true)

	func _curve(x0: float, xm: float, y0: float, mid: float, y1: float, n: int) -> Array:
		var pts: Array = []
		for i in n + 1:
			var t := float(i) / float(n)
			var u := 1.0 - t
			pts.append([u * u * x0 + 2.0 * u * t * xm + t * t * x0, u * u * y0 + 2.0 * u * t * mid + t * t * y1])
		return pts

	func bow(y0: float, y1: float, bend: float) -> void:
		var wood := tone("#6b432c", 0.0)
		var string := tone("#f3e6cf", 0.0)
		var mid := (y0 + y1) * 0.5
		var outer := _curve(2.15, bend, y0, mid, y1, 7)
		var inner := _curve(3.15, bend - 1.15, y0, mid, y1, 7)
		var first: Array = inner[0]
		first[1] = float(first[1]) + 0.45
		var last: Array = inner[inner.size() - 1]
		last[1] = float(last[1]) - 0.45
		var band: Array = []
		for p in outer:
			band.append(p)
		for i in range(inner.size() - 1, -1, -1):
			band.append(inner[i])
		poly(band, wood, true)
		poly([[2.05, y0 + 0.2], [2.45, y0 + 0.15], [2.45, y1 - 0.15], [2.05, y1 - 0.2]], string, false)
		poly([[2.3, mid - 0.35], [bend + 0.8, mid - 0.55], [bend + 0.8, mid + 0.15], [2.3, mid + 0.35]], tone("#c4a46a", 0.0), false)
		poly([[bend + 0.45, mid - 0.85], [bend + 1.7, mid - 0.15], [bend + 0.45, mid + 0.45]], tone("#d7dee6", 0.0), true)

	func weapon(kind: String) -> void:
		var wood := tone("#6b432c", 0.0)
		var metal := tone("#d7dee6", 0.0)
		var gold := tone("#e6c36a", 0.0)
		if kind == "spear":
			pole(-11.6)
		elif kind == "pike":
			pole(-16.2)
		elif kind == "fork":
			poly([[1.7, 3.2], [2.7, 3.0], [5.15, -5.7], [4.15, -5.85]], wood, true)
			poly([[3.15, -5.7], [3.45, -8.3], [4.15, -8.15], [3.85, -5.6]], metal, true)
			poly([[4.35, -5.85], [4.7, -8.7], [5.4, -8.5], [5.05, -5.7]], metal, true)
			poly([[5.5, -5.6], [6.15, -8.05], [6.8, -7.8], [6.15, -5.4]], metal, true)
		elif kind == "sword":
			poly([[2.35, 1.05], [3.15, 0.45], [7.15, -5.05], [6.15, -5.45]], metal, true)
			poly([[1.45, 1.55], [4.55, -0.85], [3.85, -1.55], [1.05, 0.65]], gold, true)
			circ(1.55, 1.55, 0.62, wood, true)
		elif kind == "shortsword":
			poly([[2.2, 0.35], [3.0, -0.35], [4.15, -5.9], [3.25, -6.05]], metal, true)
			poly([[1.7, 0.85], [3.5, -0.55], [2.95, -1.1], [1.25, 0.25]], gold, true)
		elif kind == "axe":
			poly([[1.8, 2.8], [2.85, 2.5], [5.7, -3.3], [4.65, -3.55]], wood, true)
			poly([[4.55, -2.15], [8.35, -4.15], [7.7, -0.35], [4.7, -1.15]], metal, true)
		elif kind == "handaxe":
			poly([[1.8, 2.2], [2.7, 1.9], [4.6, -1.2], [3.7, -1.45]], wood, true)
			poly([[3.7, -0.55], [6.5, -2.15], [6.05, 0.55], [3.85, 0.15]], metal, true)
		elif kind == "halberd":
			pole(-13.4)
			poly([[2.35, -9.6], [6.35, -11.15], [5.55, -7.85], [2.5, -8.15]], metal, true)
			poly([[2.15, -8.2], [0.15, -9.55], [1.85, -7.15]], metal, true)
		elif kind == "hammer":
			poly([[1.9, 3.0], [3.05, 2.65], [5.35, -3.6], [4.2, -3.9]], wood, true)
			poly([[3.55, -5.55], [7.55, -6.25], [7.75, -2.85], [3.75, -2.35]], metal, true)
		elif kind == "club":
			poly([[1.55, 2.4], [2.7, 1.9], [4.7, -2.6], [6.15, -2.15], [6.45, -0.85], [3.3, 2.15]], wood, true)
		elif kind == "tree":
			poly([[1.2, 3.2], [3.3, 2.4], [5.4, -4.4], [8.3, -3.5], [8.8, -1.2], [4.2, 2.8]], wood, true)
		elif kind == "dual":
			poly([[0.4, -0.4], [1.3, -0.8], [2.5, -4.4], [1.6, -4.6]], wood, true)
			poly([[1.7, -3.5], [4.3, -5.3], [4.0, -2.6], [1.85, -2.7]], metal, true)
			poly([[1.6, 1.8], [2.6, 1.4], [5.0, -1.5], [4.1, -1.8]], wood, true)
			poly([[4.0, -0.7], [6.7, -2.2], [6.35, 0.15], [4.05, 0.25]], metal, true)
		elif kind == "dagger":
			poly([[2.2, 1.15], [2.9, 0.7], [5.15, -2.15], [4.4, -2.45]], metal, true)
			poly([[1.7, 1.5], [3.6, 0.15], [3.15, -0.35], [1.35, 0.9]], gold, true)
		elif kind == "bow":
			bow(-3.5, 5.3, 7.1)
		elif kind == "longbow":
			bow(-6.4, 7.4, 8.3)
		elif kind == "shortbow":
			bow(-1.3, 3.5, 5.5)
		elif kind == "crossbow" or kind == "arbalest":
			var long := kind == "arbalest"
			var tip := 11.2 if long else 9.2
			var prod_top := -3.3 if long else -2.5
			var prod_top2 := -3.0 if long else -2.25
			var prod_bot := 3.7 if long else 3.0
			var prod_bot2 := 3.45 if long else 2.8
			var s_top := -2.9 if long else -2.15
			var s_top2 := -2.7 if long else -2.0
			var s_bot := 3.15 if long else 2.55
			var s_bot2 := 2.9 if long else 2.3
			poly([[1.3, -0.15], [tip - 2.2, -0.45], [tip - 2.0, 1.35], [1.45, 1.6]], wood, true)
			poly([[3.3, prod_top], [4.55, prod_top2], [4.7, prod_bot], [3.4, prod_bot2]], wood, true)
			poly([[3.7, s_top], [4.15, s_top2], [7.3, 0.35], [6.9, 0.75]], tone("#f3e6cf", 0.0), false)
			poly([[3.7, s_bot], [4.15, s_bot2], [7.3, 0.85], [6.9, 1.25]], tone("#f3e6cf", 0.0), false)
			poly([[4.5, 0.15], [tip, 0.05], [tip, 0.95], [4.5, 1.05]], tone("#c4a46a", 0.0), false)
			poly([[tip - 0.7, -0.45], [tip + 1.15, 0.5], [tip - 0.7, 1.45]], metal, true)
		elif kind == "staff":
			poly([[1.7, 4.0], [2.7, 3.8], [2.95, -8.6], [1.95, -8.7]], wood, true)
			circ(2.45, -9.5, 0.95, tone("#8d6b3c", 0.0), true)
		elif kind == "orb":
			poly([[1.7, 4.0], [2.65, 3.8], [2.85, -8.4], [1.9, -8.5]], wood, true)
			circ(2.4, -10.0, 1.45, tone("#8fd0ff", 0.0), true)
			circ(2.15, -10.35, 0.5, tone("#f7fbff", 0.0), false)
		elif kind == "lance":
			poly([[-0.4, 0.55], [0.45, 0.15], [14.6, -1.15], [13.9, -0.45]], wood, true)
			poly([[13.3, -1.85], [16.3, -0.85], [13.5, 0.15]], metal, true)
		elif kind == "greataxe":
			poly([[1.7, 3.6], [3.0, 3.15], [6.3, -5.6], [5.0, -6.0]], wood, true)
			poly([[4.6, -3.6], [9.8, -6.6], [9.2, -1.2], [5.0, -2.3], [6.4, -4.6]], metal, true)

	func horse(look: Dictionary, hex: String, rim: Color) -> void:
		var cap := str(look.get("mount", "")) == "caparison"
		var body := tone(hex, 0.0) if cap else tone("#8d5a34", 0.0)
		var dark := tone("#3a2618", 0.0)
		var metal := tone("#d7dee6", 0.0)
		for p in [[-4.7, 2.5], [-1.7, 2.7], [1.5, 2.7], [3.9, 2.45]]:
			var x: float = float(p[0])
			var y: float = float(p[1])
			poly([[x, y], [x + 1.05, y], [x + 1.15, 6.75], [x + 0.08, 6.75]], dark, true)
		poly([[-5.5, -0.15], [-9.1, 1.7], [-8.15, 3.05], [-5.3, 1.55]], dark, true)
		poly([[-6.3, 3.35], [5.05, 3.2], [5.55, 0.35], [3.25, -1.35], [-5.25, -1.2], [-6.9, 0.75]], body, true, rim)
		if cap:
			poly([[-5.7, 0.5], [4.7, 0.35], [4.8, 1.35], [-5.8, 1.5]], tone("#241810", 0.0), false)
		poly([[3.05, -0.55], [5.05, -0.15], [6.25, -4.45], [4.05, -4.85]], body, true)
		poly([[4.35, -4.75], [8.7, -4.15], [8.9, -2.3], [5.05, -2.1]], body, true)
		poly([[4.55, -4.65], [5.05, -6.55], [5.95, -4.35]], body, true)
		poly([[3.45, -0.95], [4.25, -4.55], [2.65, -3.75], [2.45, -1.35]], dark, true)
		circ(7.2, -3.55, 0.32, Color("1a1410"), false)
		if cap:
			poly([[5.45, -4.55], [8.25, -4.15], [8.05, -3.4], [5.55, -3.7]], metal, true)

	func wolf(hex: String, rim: Color) -> void:
		var fur := tone(hex, 0.0)
		var dark := tone(hex, 0.38)
		for p in [[-4.2, 1.2], [-1.5, 1.4], [1.2, 1.3], [3.3, 1.1]]:
			var x: float = float(p[0])
			var y: float = float(p[1])
			poly([[x, y], [x + 0.9, y], [x + 0.95, 6.4], [x + 0.05, 6.4]], dark, true)
		poly([[-5.2, 0.2], [-8.6, -1.8], [-7.7, 0.4], [-4.8, 1.2]], dark, true)
		poly([[-5.6, 2.15], [4.3, 1.95], [5.3, -0.25], [2.3, -1.65], [-4.7, -1.4], [-6.3, 0.35]], fur, true, rim)
		poly([[3.3, -0.7], [8.0, -0.15], [8.7, 1.7], [4.15, 1.85]], fur, true)
		poly([[3.7, -0.65], [4.25, -2.85], [5.35, -0.45]], dark, true)
		poly([[5.15, -0.45], [6.0, -2.55], [6.85, -0.15]], fur, true)
		poly([[6.5, 0.25], [9.35, 0.7], [8.7, 1.65], [6.35, 1.4]], dark, true)
		circ(6.35, 0.15, 0.32, Color("1a1410"), false)
		poly([[7.45, 1.35], [7.8, 2.45], [8.2, 1.35]], tone("#f4efe4", 0.0), false)

	func ram(hex: String, rim: Color) -> void:
		var wood := tone("#6b432c", 0.0)
		var frame := tone(hex, 0.0)
		var metal := tone("#d7dee6", 0.0)
		var dark := tone("#241c16", 0.0)
		circ(-4.1, 4.35, 2.05, dark, true)
		circ(3.6, 4.35, 2.05, dark, true)
		circ(-4.1, 4.35, 0.65, metal, false)
		circ(3.6, 4.35, 0.65, metal, false)
		poly([[-7.3, -0.7], [-6.15, -4.35], [5.15, -4.35], [6.2, -0.7]], frame, true, rim)
		poly([[-6.3, -0.7], [-4.7, -0.7], [-4.7, 3.3], [-6.3, 3.3]], wood, true)
		poly([[3.3, -0.7], [4.9, -0.7], [4.9, 3.3], [3.3, 3.3]], wood, true)
		poly([[-1.1, 0.15], [9.4, 0.15], [9.4, 2.45], [-1.1, 2.45]], wood, true)
		poly([[8.15, -0.85], [12.35, 0.35], [12.35, 2.9], [8.15, 3.45]], metal, true)

	func catapult(hex: String, rim: Color) -> void:
		var wood := tone(hex, 0.0)
		var dark := tone("#241c16", 0.0)
		var stone := tone("#c8c2b4", 0.0)
		circ(-3.6, 4.6, 1.8, dark, true)
		circ(3.3, 4.6, 1.8, dark, true)
		poly([[-5.2, 3.15], [5.2, 3.15], [5.2, 4.25], [-5.2, 4.25]], wood, true, rim)
		poly([[-3.3, 3.2], [-1.7, 3.2], [-0.55, -3.7], [-1.9, -3.7]], wood, true)
		poly([[1.55, 3.2], [3.15, 3.2], [0.55, -3.7], [-0.25, -3.7]], wood, true)
		circ(-0.45, -2.7, 0.55, dark, false)
		poly([[-1.25, -2.15], [0.35, -3.25], [8.15, -7.35], [6.95, -5.7]], wood, true)
		poly([[6.85, -8.55], [10.35, -8.05], [9.45, -5.75], [6.45, -6.35]], wood, true)
		circ(8.45, -7.55, 1.15, stone, true)

	func person(look: Dictionary, hex: String, rim: Color, mounted: bool) -> void:
		var saved_x := ox
		var saved_y := oy
		if mounted:
			ox += 0.35
			oy += -4.05
		var cloth := tone(hex, 0.0)
		var wood := tone("#6b432c", 0.0)
		var skin := tone("#f0c7a0", 0.0)
		var dark := tone("#241c16", 0.0)
		if bool(look.get("cape", false)):
			poly([[-0.15, -2.3], [-5.7, 5.5], [2.25, 4.7]], tone(hex, 0.4), true)
		if bool(look.get("quiver", false)):
			poly([[-3.55, -1.15], [-1.95, -1.15], [-1.75, 2.7], [-3.75, 2.7]], wood, true)
			poly([[-3.45, -1.15], [-3.05, -1.15], [-3.35, -3.15], [-3.8, -2.95]], tone("#d7dee6", 0.0), false)
			poly([[-2.7, -1.15], [-2.3, -1.15], [-2.15, -3.35], [-2.6, -3.15]], tone("#c4473a", 0.0), false)
		var robe := bool(look.get("robe", false))
		if not robe and not mounted:
			poly([[-2.15, 2.15], [-0.85, 2.15], [-0.55, 6.7], [-2.0, 6.7]], tone(hex, 0.22), true)
			poly([[0.55, 2.15], [1.85, 2.15], [2.15, 6.7], [0.7, 6.7]], tone(hex, 0.08), true)
		if robe:
			poly([[-3.3, -2.5], [3.3, -2.15], [4.15, 6.5], [-4.15, 6.5]], cloth, true, rim)
			poly([[0.7, -1.2], [2.5, -1.5], [3.3, 2.4], [1.4, 2.2]], tone(hex, 0.12), true)
		elif bool(look.get("bare", false)):
			poly([[-2.7, -2.45], [2.7, -2.15], [2.25, 1.7], [-2.25, 1.85]], skin, true)
			poly([[-2.45, 1.45], [2.45, 1.35], [2.1, 3.15], [-2.15, 3.2]], cloth, true, rim)
		else:
			poly([[-2.9, -2.55], [2.9, -2.2], [2.35, 2.55], [-2.4, 2.65]], cloth, true, rim)
			poly([[-2.35, 0.45], [2.35, 0.35], [2.25, 1.25], [-2.25, 1.35]], dark, false)
			poly([[0.85, -1.35], [2.35, -1.75], [3.55, 1.05], [1.75, 1.4]], tone(hex, 0.1), true)
		if bool(look.get("scarf", false)):
			poly([[-0.2, -2.55], [3.05, -1.45], [2.15, 0.85], [-0.45, -1.35]], tone("#c4473a", 0.0), true)
		if str(look.get("helm", "")) == "crown":
			var gold := tone("#e6c36a", 0.0)
			poly([[-3.45, -2.55], [-1.25, -2.05], [-1.45, -0.65], [-3.55, -1.15]], gold, true)
			poly([[1.15, -2.05], [3.55, -2.75], [3.65, -1.05], [1.35, -0.55]], gold, true)
		head(str(look.get("helm", "")), hex)
		if bool(look.get("tusks", false)):
			var ivory := tone("#f6f1e4", 0.0)
			poly([[0.15, -3.55], [0.55, -2.15], [0.95, -3.45]], ivory, true)
			poly([[1.0, -3.45], [1.45, -1.95], [1.9, -3.3]], ivory, true)
		shield(str(look.get("shield", "")), hex)
		weapon(str(look.get("weapon", "")))
		ox = saved_x
		oy = saved_y

	func paint(def: Dictionary, look: Dictionary) -> void:
		var hex := str(def.get("color", "#888888"))
		var team := str(def.get("team", "ally"))
		var rim := Color.html("#4a120e") if team == "enemy" else Color.html("#e7f2ff")
		var saved: float = scale
		scale = saved * float(look.get("bulk", 1.0))
		var beast := str(look.get("beast", ""))
		var siege := str(look.get("siege", ""))
		var mount := str(look.get("mount", ""))
		shadow(mount != "" or siege != "" or beast != "")
		if beast == "wolf":
			wolf(hex, rim)
		elif siege == "ram":
			ram(hex, rim)
		elif siege == "catapult":
			catapult(hex, rim)
		else:
			if mount != "":
				horse(look, hex, rim)
			person(look, hex, rim, mount != "")
		scale = saved


class Mark extends Control:
	var def: Dictionary = {}
	var facing := 1.0
	var draw_scale := 0.8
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
		CastleFigures.draw_on(self, def, Vector2(area.x * 0.5, area.y * 0.6), draw_scale, facing, 0.0)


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
		draw_rect(Rect2(Vector2.ZERO, area), Color("12100d"))
		draw_rect(Rect2(0, area.y - 16.0, area.x, 16.0), Color("243028"))
		if not CastleFigures.known(str(def.get("id", ""))):
			return
		var foot := Vector2(clampf(area.x * 0.34, 56.0, 78.0), area.y * 0.70)
		CastleFigures.draw_on(self, def, foot, 3.35, 1.0, 0.0)

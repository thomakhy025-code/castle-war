extends Control

var game: Siege
var tool := {"type": "build", "id": "palisade"}
var mult := 1
var speed := 1.0
var paused := false
var painting := false
var last_key := ""
var tab := "hire"
var toast_left := 0.0
var preview_day := -1
var last_message := ""
var end_shown := false
var entries: Array = []

var menu: Control
var play: Control
var field: CastleField
var hint: Label
var preview: VBoxContainer
var catalog: VBoxContainer
var detail_portrait: CastleFigures.Portrait
var detail_name: Label
var detail_note: Label
var detail_stats: Label
var day_label: Label
var gold_label: Label
var keep_label: Label
var ally_label: Label
var foe_label: Label
var mats_label: Label
var start_button: Button
var pause_button: Button
var speed_buttons: Array = []
var mult_buttons: Array = []
var end_layer: Control
var end_title: Label
var end_copy: Label
var end_stats: Label
var font: SystemFont


func _ready() -> void:
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Microsoft JhengHei", "Segoe UI"])
	theme = Theme.new()
	theme.default_font = font
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_build_menu()
	_build_play()
	_build_end()
	play.hide()
	end_layer.hide()


func _process(delta: float) -> void:
	if toast_left > 0.0:
		toast_left -= delta
	if game != null and game.phase == "battle" and not paused:
		game.update(minf(delta, 0.05) * speed)
	if game != null and play.visible:
		_sync()
		field.queue_redraw()


func _unhandled_input(event: InputEvent) -> void:
	if not play.visible or game == null:
		return
	if not (event is InputEventKey) or not event.pressed or event.echo:
		return
	var key := event as InputEventKey
	if key.keycode == KEY_SPACE or key.keycode == KEY_ENTER:
		if game.phase == "prep":
			_begin_day()
		elif game.phase == "battle" and key.keycode == KEY_SPACE:
			paused = not paused
		get_viewport().set_input_as_handled()
	elif key.keycode == KEY_1:
		speed = 1.0
		paused = false
	elif key.keycode == KEY_2:
		speed = 2.0
		paused = false
	elif key.keycode == KEY_3:
		speed = 3.0
		paused = false


func _build_menu() -> void:
	menu = Control.new()
	menu.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(menu)
	var bg := ColorRect.new()
	bg.color = Color("14110e")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	menu.add_child(bg)
	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_FULL_RECT)
	box.offset_left = 48
	box.offset_top = 36
	box.offset_right = -48
	box.offset_bottom = -24
	box.add_theme_constant_override("separation", 10)
	menu.add_child(box)
	box.add_child(_label("Mode 1 of 3", 13, Color("b5a48c")))
	box.add_child(_label("Castle War", 42, Color("f3e6cf")))
	box.add_child(_label("光榮堅守 · 要塞圍城式守城", 18, Color("e6c36a")))
	var lead := _label("Hold the keep for ten days. Hire companies and spend the rest on walls, gates, tar, stakes, and towers. A crowd is a tactic. So is a gap with pikes standing in it.", 16, Color("f3e6cf"))
	lead.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(lead)
	var data := CastleData.get_data()
	box.add_child(_label("%d soldiers · %d foes · %d defenses" % [data.allyOrder.size(), data.enemyOrder.size(), data.materialOrder.size()], 14, Color("b5a48c")))
	var row := HBoxContainer.new()
	row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	row.add_theme_constant_override("separation", 12)
	box.add_child(row)
	row.add_child(_mode_card("Glory Siege", "光榮堅守", "Ten dawns. Each one sends a larger army from the west, then the north, then the south. You win if the keep and Arthur are both standing at the end.", "Enter the siege", true))
	row.add_child(_mode_card("Story Campaign", "", "Scripted maps, one siege at a time. It uses this same field once Glory Siege is the mode you already know.", "After this mode", false))
	row.add_child(_mode_card("Crusade", "", "Leave the fortress and fight on the road. Same soldiers, no keep to hide behind.", "After this mode", false))


func _mode_card(title: String, zh: String, body: String, button_text: String, enabled: bool) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	panel.add_theme_stylebox_override("panel", _panel_box(Color("221c16"), Color("e6c36a") if enabled else Color("3f3428")))
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 8)
	panel.add_child(col)
	var heading := title if zh == "" else "%s  %s" % [title, zh]
	col.add_child(_label(heading, 22, Color("f3e6cf")))
	var copy := _label(body, 14, Color("b5a48c"))
	copy.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	copy.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col.add_child(copy)
	var button := Button.new()
	button.text = button_text
	button.disabled = not enabled
	_paint(button)
	if enabled:
		button.pressed.connect(_start_game)
	col.add_child(button)
	return panel


func _build_play() -> void:
	play = Control.new()
	play.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(play)
	var bg := ColorRect.new()
	bg.color = Color("14110e")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	play.add_child(bg)
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 0)
	play.add_child(root)
	root.add_child(_build_bar())
	var body := HBoxContainer.new()
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 0)
	root.add_child(body)
	field = CastleField.new()
	field.paint_at.connect(_on_paint)
	field.sell_at.connect(sell_at_world)
	field.paint_ended.connect(end_paint)
	body.add_child(field)
	body.add_child(_build_side())


func _build_bar() -> HBoxContainer:
	var bar := HBoxContainer.new()
	bar.custom_minimum_size = Vector2(0, 48)
	bar.add_theme_constant_override("separation", 14)
	bar.alignment = BoxContainer.ALIGNMENT_CENTER
	var brand := _label("Castle War", 16, Color("f3e6cf"))
	bar.add_child(brand)
	day_label = _stat(bar, "day")
	gold_label = _stat(bar, "gold")
	keep_label = _stat(bar, "keep")
	ally_label = _stat(bar, "defenders")
	foe_label = _stat(bar, "attackers")
	mats_label = _stat(bar, "defenses")
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.add_child(spacer)
	start_button = Button.new()
	start_button.text = "Start day"
	_paint(start_button)
	start_button.pressed.connect(_begin_day)
	bar.add_child(start_button)
	pause_button = Button.new()
	pause_button.text = "Pause"
	_paint(pause_button)
	pause_button.pressed.connect(func():
		if game != null and game.phase == "battle":
			paused = not paused
	)
	bar.add_child(pause_button)
	for value in [1, 2, 3]:
		var button := Button.new()
		button.text = "%d×" % value
		_paint(button)
		button.pressed.connect(_set_speed.bind(float(value)))
		bar.add_child(button)
		speed_buttons.append(button)
	var modes := Button.new()
	modes.text = "Modes"
	_paint(modes)
	modes.pressed.connect(_show_menu)
	bar.add_child(modes)
	return bar


func _stat(bar: HBoxContainer, caption: String) -> Label:
	var box := VBoxContainer.new()
	box.alignment = BoxContainer.ALIGNMENT_CENTER
	var value := _label("0", 16, Color("f3e6cf"))
	value.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var cap := _label(caption, 11, Color("b5a48c"))
	cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(value)
	box.add_child(cap)
	bar.add_child(box)
	return value


func _build_side() -> Control:
	var side := VBoxContainer.new()
	side.custom_minimum_size = Vector2(340, 0)
	side.add_theme_constant_override("separation", 6)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	margin.add_theme_constant_override("margin_top", 8)
	margin.add_theme_constant_override("margin_bottom", 8)
	margin.add_child(side)
	hint = _label("", 14, Color("f3e6cf"))
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.custom_minimum_size = Vector2(0, 72)
	side.add_child(hint)
	preview = VBoxContainer.new()
	side.add_child(preview)
	var mult_row := HBoxContainer.new()
	mult_row.add_theme_constant_override("separation", 6)
	side.add_child(mult_row)
	for value in [1, 5, 10]:
		var button := Button.new()
		button.text = "Hire ×%d" % value
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_paint(button)
		button.pressed.connect(_set_mult.bind(value))
		mult_row.add_child(button)
		mult_buttons.append(button)
	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 6)
	side.add_child(tabs)
	for pair in [["hire", "Soldiers"], ["defend", "Defenses"], ["foes", "Foes"]]:
		var button := Button.new()
		button.text = pair[1]
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_paint(button)
		button.pressed.connect(_set_tab.bind(pair[0]))
		tabs.add_child(button)
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	side.add_child(scroll)
	catalog = VBoxContainer.new()
	catalog.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(catalog)
	detail_portrait = CastleFigures.Portrait.new()
	detail_portrait.visible = false
	side.add_child(detail_portrait)
	detail_name = _label("Palisade", 16, Color("f3e6cf"))
	detail_note = _label("", 13, Color("b5a48c"))
	detail_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	detail_stats = _label("", 12, Color("e6c36a"))
	detail_stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	side.add_child(detail_name)
	side.add_child(detail_note)
	side.add_child(detail_stats)
	var help := _label("Drag walls, tar, and traps. Click to hire the company under the cursor. Right-click sells. Space starts the day, and pauses once it has started. You can still build while time is stopped.", 12, Color("b5a48c"))
	help.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	side.add_child(help)
	return margin


func _build_end() -> void:
	end_layer = ColorRect.new()
	end_layer.color = Color(0, 0, 0, 0.62)
	end_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(end_layer)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	end_layer.add_child(center)
	var sheet := PanelContainer.new()
	sheet.custom_minimum_size = Vector2(420, 280)
	sheet.add_theme_stylebox_override("panel", _panel_box(Color("221c16"), Color("e6c36a")))
	center.add_child(sheet)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 8)
	sheet.add_child(col)
	end_title = _label("The defense fails", 28, Color("f3e6cf"))
	end_copy = _label("", 15, Color("f3e6cf"))
	end_copy.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	end_stats = _label("", 14, Color("e6c36a"))
	end_stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	col.add_child(end_title)
	col.add_child(end_copy)
	col.add_child(end_stats)
	var again := Button.new()
	again.text = "Defend again"
	_paint(again)
	again.pressed.connect(_start_game)
	var back := Button.new()
	back.text = "Modes"
	_paint(back)
	back.pressed.connect(_show_menu)
	col.add_child(again)
	col.add_child(back)


func _start_game() -> void:
	game = Siege.create({"mode": "glory"})
	paused = false
	speed = 1.0
	mult = 1
	end_shown = false
	preview_day = -1
	last_message = ""
	toast_left = 0.0
	tool = {"type": "build", "id": "palisade"}
	tab = "hire"
	menu.hide()
	end_layer.hide()
	play.show()
	_show_detail(CastleData.materials().palisade)
	_build_catalog()
	_sync()


func _show_menu() -> void:
	game = null
	play.hide()
	end_layer.hide()
	menu.show()


func _begin_day() -> void:
	if game == null or game.phase != "prep":
		return
	game.start_day()
	paused = false


func _set_speed(value: float) -> void:
	speed = value
	paused = false


func _set_mult(value: int) -> void:
	mult = value


func _set_tab(next: String) -> void:
	tab = next
	_build_catalog()


func _on_paint(world: Vector2, from_down: bool) -> void:
	painting = true
	apply_tool(world, from_down)


func end_paint() -> void:
	painting = false
	last_key = ""


func apply_tool(world: Vector2, from_down: bool) -> void:
	if game == null or (game.phase != "prep" and game.phase != "battle"):
		return
	var tx := floori(world.x / Siege.TILE)
	var ty := floori(world.y / Siege.TILE)
	var key := "%d,%d" % [tx, ty]
	var kind := str(tool.get("type", ""))
	if not from_down and kind == "build" and key == last_key:
		return
	if not from_down and kind != "build":
		return
	last_key = key
	if kind == "build":
		var result := game.place_building(tx, ty, str(tool.id))
		if not result.ok and str(result.reason) == "gold":
			_toast("Not enough gold.")
	elif kind == "unit":
		var def: Dictionary = CastleData.units()[str(tool.id)]
		var count := maxi(1, int(def.squad) * mult)
		var hired := game.place_units(tx, ty, str(tool.id), count)
		if not hired.ok and str(hired.reason) == "gold":
			_toast("Not enough gold.")
		elif not hired.ok and str(hired.reason) == "unique":
			_toast("Arthur is already on the field.")
		elif not hired.ok and str(hired.reason) == "cap":
			_toast("The field is full.")
		elif int(hired.placed) > 0:
			var noun := str(def.name) if int(hired.placed) == 1 else "%ss" % str(def.name)
			_toast("Hired %d %s." % [int(hired.placed), noun])
	elif kind == "sell":
		sell_at_world(world)
	elif kind == "repair":
		var fixed := game.repair_at(world.x, world.y)
		if fixed.ok:
			_toast("Repaired for %d gold." % int(fixed.cost))
		elif str(fixed.get("reason", "")) == "gold":
			_toast("Not enough gold.")


func sell_at_world(world: Vector2) -> void:
	if game == null:
		return
	var result := game.sell_at(world.x, world.y)
	if result.ok:
		_toast("Sold for %d gold." % int(result.gold))


func _toast(text: String) -> void:
	hint.text = text
	toast_left = 1.4


func _sync() -> void:
	if game == null:
		return
	field.game = game
	field.tool = tool
	field.show_paused = paused
	var info: Dictionary = game.days[game.day]
	day_label.text = "%d/%d" % [game.day + 1, game.days.size()]
	gold_label.text = str(game.gold)
	keep_label.text = str(ceili(game.keep.hp)) if game.keep != null else "0"
	ally_label.text = str(game.live_ally)
	foe_label.text = str(game.live_foe)
	mats_label.text = str(game.live_mats)
	start_button.disabled = game.phase != "prep"
	start_button.text = "Start day" if game.phase == "prep" else ("Fighting" if game.phase == "battle" else "Done")
	pause_button.disabled = game.phase != "battle"
	pause_button.text = "Resume" if paused else "Pause"
	for i in speed_buttons.size():
		_mark(speed_buttons[i], int(speed) == i + 1)
	for i in mult_buttons.size():
		_mark(mult_buttons[i], mult == [1, 5, 10][i])
	for entry in entries:
		var badge: String = ""
		var poor := false
		if entry.kind == "unit":
			badge = str(int(game.roster.get(entry.id, 0)))
			poor = float(entry.def.cost) > 0.0 and game.gold < int(entry.def.cost)
		elif entry.kind == "build":
			badge = str(int(game.built.get(entry.id, 0)))
			poor = game.gold < int(entry.def.cost)
		var selected: bool = str(tool.get("type", "")) == str(entry.kind) and str(tool.get("id", "")) == str(entry.id)
		entry.button.text = _row_text(entry.def, entry.cost, badge)
		_mark(entry.button, selected)
		if poor and not selected:
			entry.button.add_theme_color_override("font_color", Color("7c6d58"))
	if toast_left <= 0.0:
		hint.text = "Day %d · %s. %s" % [game.day + 1, str(info.name), str(info.hint)]
	if game.phase == "prep" and preview_day != game.day:
		preview_day = game.day
		_write_preview()
	if game.message != last_message:
		var prior := last_message
		last_message = game.message
		if prior != "" and game.phase == "prep" and game.message != str(info.hint):
			_toast(game.message)
	if (game.phase == "win" or game.phase == "lose") and not end_shown:
		_show_end()


func _show_end() -> void:
	end_shown = true
	var won := game.phase == "win"
	end_title.text = "The siege breaks" if won else "The defense fails"
	end_copy.text = game.message
	var held := "Held all 10 days" if won else "Fell on day %d" % (game.day + 1)
	end_stats.text = "%s\n%d attackers slain\n%d defenders fallen · %d still standing\nLargest host: %d defenders, %d attackers\n%d gold left" % [held, game.slain, game.fallen, game.live_ally, game.peak_ally, game.peak_foe, game.gold]
	end_layer.show()


func _write_preview() -> void:
	for child in preview.get_children():
		child.queue_free()
	var info: Dictionary = game.days[game.day]
	for group in info.groups:
		var def: Dictionary = CastleData.units()[str(group.id)]
		var delay := ""
		if group.has("delay") and group.delay != null and float(group.delay) > 0.0:
			delay = " +%ss" % str(group.delay)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		var mark := CastleFigures.Mark.new()
		mark.def = def
		mark.facing = 1.0
		mark.draw_scale = 0.58
		mark.box = Vector2(22, 22)
		row.add_child(mark)
		var line := _label("%d %s %s    %s%s" % [int(group.count), str(def.name), str(def.zh), str(group.side), delay], 12, Color("f3e6cf"))
		line.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(line)
		preview.add_child(row)


func _build_catalog() -> void:
	for child in catalog.get_children():
		child.queue_free()
	entries = []
	var data := CastleData.get_data()
	if tab == "hire":
		var group := ""
		for id in data.allyOrder:
			var def: Dictionary = data.units[id]
			if str(def.group) != group:
				group = str(def.group)
				catalog.add_child(_label(group, 12, Color("e6c36a")))
			_add_entry("unit", str(id), def, str(int(def.cost)) if float(def.cost) > 0.0 else ("—" if bool(def.unique) else "0"))
	elif tab == "defend":
		var group2 := ""
		for id in data.materialOrder:
			var def2: Dictionary = data.materials[id]
			if str(def2.group) != group2:
				group2 = str(def2.group)
				catalog.add_child(_label(group2, 12, Color("e6c36a")))
			_add_entry("build", str(id), def2, str(int(def2.cost)))
		var repair := {"name": "Repair", "zh": "修復", "note": "Pay to restore a damaged wall, tower, or soldier.", "color": "#d7b15a"}
		var sell := {"name": "Sell", "zh": "出售", "note": "Refund 85% before the day starts, 40% during the fight.", "color": "#d15a48"}
		_add_entry("repair", "repair", repair, "")
		_add_entry("sell", "sell", sell, "")
	else:
		var group3 := ""
		for id in data.enemyOrder:
			var def3: Dictionary = data.units[id]
			if str(def3.group) != group3:
				group3 = str(def3.group)
				catalog.add_child(_label(group3, 12, Color("e6c36a")))
			var row := HBoxContainer.new()
			row.add_theme_constant_override("separation", 4)
			row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			row.add_child(_figure(def3))
			var button := Button.new()
			button.text = _row_text(def3, "%d hp" % int(def3.hp), "")
			button.alignment = HORIZONTAL_ALIGNMENT_LEFT
			button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			_paint(button)
			button.pressed.connect(_show_detail.bind(def3))
			row.add_child(button)
			catalog.add_child(row)


func _figure(def: Dictionary) -> Control:
	var mark := CastleFigures.Mark.new()
	mark.def = def
	mark.facing = 1.0
	return mark


func _add_entry(kind: String, id: String, def: Dictionary, cost: String) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 4)
	row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(_figure(def))
	var button := Button.new()
	button.alignment = HORIZONTAL_ALIGNMENT_LEFT
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	button.text = _row_text(def, cost, "")
	_paint(button)
	button.pressed.connect(_select_tool.bind(kind, id, def))
	row.add_child(button)
	catalog.add_child(row)
	entries.append({"button": button, "kind": kind, "id": id, "def": def, "cost": cost})


func _row_text(def: Dictionary, cost: String, badge: String) -> String:
	var tail := cost
	if badge != "":
		tail = "%s    %s" % [cost, badge]
	return "%s  %s    %s" % [str(def.name), str(def.zh), tail]


func _select_tool(kind: String, id: String, def: Dictionary) -> void:
	tool = {"type": kind, "id": id}
	_show_detail(def)


func _show_detail(def: Dictionary) -> void:
	detail_name.text = "%s  %s" % [str(def.name), str(def.get("zh", ""))]
	detail_note.text = str(def.get("note", ""))
	detail_stats.text = _stat_line(def)
	if detail_portrait != null:
		detail_portrait.show_def(def)


func _stat_line(def: Dictionary) -> String:
	var bits: PackedStringArray = []
	if float(def.get("hp", 0)) > 0.0:
		bits.append("HP %s" % str(def.hp))
	if float(def.get("armor", 0)) > 0.0:
		bits.append("armor %s" % str(def.armor))
	if float(def.get("dmg", 0)) > 0.0:
		bits.append("damage %s" % str(def.dmg))
	if float(def.get("interval", 0)) > 0.0 and float(def.get("dmg", 0)) > 0.0:
		bits.append("every %ss" % str(def.interval))
	if float(def.get("range", 0)) > 30.0:
		bits.append("range %s" % str(def.range))
	if float(def.get("speed", 0)) > 0.0:
		bits.append("speed %s" % str(def.speed))
	if float(def.get("bonusSiege", 0)) > 0.0:
		bits.append("siege ×%s" % str(def.bonusSiege))
	if float(def.get("antiCav", 0)) > 0.0:
		bits.append("vs horse ×%s" % str(def.antiCav))
	if float(def.get("antiArmor", 0)) > 0.0:
		bits.append("vs armor ×%s" % str(def.antiArmor))
	if float(def.get("heal", 0)) > 0.0:
		bits.append("heals %s" % str(def.heal))
	if float(def.get("aura", 0)) > 0.0:
		bits.append("aura +%s armor" % str(def.aura))
	if float(def.get("cost", 0)) > 0.0:
		bits.append("%s gold" % str(int(def.cost)))
	if int(def.get("squad", 1)) > 1:
		bits.append("squad %s" % str(int(def.squad)))
	return " · ".join(bits)


func _label(text: String, size: int, color: Color) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	return label


func _panel_box(bg: Color, border: Color) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = bg
	box.border_color = border
	box.set_border_width_all(1)
	box.set_corner_radius_all(8)
	box.set_content_margin_all(14)
	return box


func _paint(button: Button) -> void:
	button.focus_mode = Control.FOCUS_NONE
	button.add_theme_color_override("font_color", Color("f3e6cf"))
	button.add_theme_color_override("font_hover_color", Color("fff6e4"))
	button.add_theme_color_override("font_disabled_color", Color("7c6d58"))
	var normal := StyleBoxFlat.new()
	normal.bg_color = Color("2b241c")
	normal.border_color = Color("3f3428")
	normal.set_border_width_all(1)
	normal.set_corner_radius_all(6)
	normal.content_margin_left = 8
	normal.content_margin_right = 8
	normal.content_margin_top = 6
	normal.content_margin_bottom = 6
	button.add_theme_stylebox_override("normal", normal)
	var hover := normal.duplicate()
	hover.border_color = Color("6d5b40")
	button.add_theme_stylebox_override("hover", hover)
	var pressed := normal.duplicate()
	pressed.bg_color = Color("3a3126")
	button.add_theme_stylebox_override("pressed", pressed)
	var disabled := normal.duplicate()
	disabled.bg_color = Color("1a1612")
	button.add_theme_stylebox_override("disabled", disabled)


func _mark(button: Button, on: bool) -> void:
	button.add_theme_color_override("font_color", Color("e6c36a") if on else Color("f3e6cf"))

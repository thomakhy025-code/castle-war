class_name CastleData
extends Object

const TILE := 30
const COLS := 36
const ROWS := 22

static var data: Dictionary = {}


static func get_data() -> Dictionary:
	if not data.is_empty():
		return data
	var text := FileAccess.get_file_as_string("res://data/castle.json")
	if text.is_empty():
		push_error("Castle War could not read res://data/castle.json")
		return {}
	data = JSON.parse_string(text)
	data.modes.glory.days = data.days
	if int(data.tile) != TILE or int(data.cols) != COLS or int(data.rows) != ROWS:
		push_error("castle.json map size does not match CastleData constants")
	return data


static func units() -> Dictionary:
	return get_data().units


static func materials() -> Dictionary:
	return get_data().materials

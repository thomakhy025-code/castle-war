extends RefCounted
class_name CastleAudio

# Same synthesized strike and shot as js/audio.js. Combat never reads the samples.

const RATE := 22050
const HIT_GAP := 0.055
const SHOT_GAP := 0.07

static var _hit_players: Array = []
static var _shot_players: Array = []
static var _hit_i := 0
static var _shot_i := 0
static var _last_hit := 0.0
static var _last_shot := 0.0


static func play(kind: String) -> void:
	_ensure()
	if _hit_players.is_empty():
		return
	var now := Time.get_ticks_msec() / 1000.0
	if kind == "shot":
		if now - _last_shot < SHOT_GAP:
			return
		_last_shot = now
		var shot: AudioStreamPlayer = _shot_players[_shot_i % _shot_players.size()]
		_shot_i += 1
		shot.pitch_scale = randf_range(0.94, 1.08)
		shot.play()
	else:
		if now - _last_hit < HIT_GAP:
			return
		_last_hit = now
		var hit: AudioStreamPlayer = _hit_players[_hit_i % _hit_players.size()]
		_hit_i += 1
		hit.pitch_scale = randf_range(0.9, 1.08)
		hit.play()


static func _ensure() -> void:
	if not _hit_players.is_empty():
		return
	var tree := Engine.get_main_loop() as SceneTree
	if tree == null:
		return
	var hit_stream := _hit_stream()
	var shot_stream := _shot_stream()
	for _i in 3:
		_hit_players.append(_player(tree.root, hit_stream))
		_shot_players.append(_player(tree.root, shot_stream))


static func _player(parent: Node, stream: AudioStream) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.stream = stream
	player.volume_db = -8.0
	parent.add_child(player)
	return player


static func _write(pcm: PackedByteArray, i: int, sample: float) -> void:
	var v := clampi(int(sample * 32767.0), -32767, 32767)
	pcm[i * 2] = v & 255
	pcm[i * 2 + 1] = (v >> 8) & 255


static func _wav(seconds: float, fill: Callable) -> AudioStreamWAV:
	var n := int(seconds * RATE)
	var pcm := PackedByteArray()
	pcm.resize(n * 2)
	for i in n:
		_write(pcm, i, fill.call(float(i) / float(RATE)))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.stereo = false
	stream.data = pcm
	return stream


static func _noise(t: float, salt: float) -> float:
	var s := sin(t * 1783.0 + salt * 19.0) * 43758.5453
	return fmod(s, 1.0) * 2.0 - 1.0


static func _hit_stream() -> AudioStreamWAV:
	return _wav(0.12, func(t: float) -> float:
		var click := _noise(t, 1.0) * exp(-t * 70.0)
		var body := sin(TAU * 170.0 * t) * exp(-t * 16.0)
		var ring := sin(TAU * 860.0 * t) * exp(-t * 42.0)
		return (click * 0.42 + body * 0.48 + ring * 0.22) * 0.9
	)


static func _shot_stream() -> AudioStreamWAV:
	return _wav(0.09, func(t: float) -> float:
		var air := _noise(t, 4.0) * exp(-t * 55.0)
		var freq := lerpf(920.0, 340.0, clampf(t / 0.08, 0.0, 1.0))
		var string := sin(TAU * freq * t) * exp(-t * 14.0)
		return (air * 0.28 + string * 0.55) * 0.9
	)

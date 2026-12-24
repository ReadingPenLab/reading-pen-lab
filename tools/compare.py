"""Reference model for synthetic manifests. No device or media I/O."""
import json
import re
import sys
from pathlib import Path


def require(ok, field):
    if not ok:
        raise ValueError(field)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'duplicate key ' + key)
        result[key] = value
    return result


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'), object_pairs_hook=unique)


def normalize(data):
    require(isinstance(data, dict) and set(data) == {'book','assets','cover','points','play_all'}, 'fields')
    require(isinstance(data['book'], str) and data['book'], 'book')
    assets = data['assets']
    require(isinstance(assets, dict) and all(isinstance(x, str) and x for pair in assets.items() for x in pair), 'assets')
    points = data['points']
    require(isinstance(points, dict) and len(points) >= 1, 'points')

    def sequence(ids):
        require(isinstance(ids, list), 'sequence')
        require(all(isinstance(x, str) and x in assets for x in ids), 'reference')
        return tuple(assets[x] for x in ids)

    mapped = {}
    for code, channels in points.items():
        require(isinstance(code, str) and re.fullmatch('[1-9][0-9]*', code), 'point id')
        require(isinstance(channels, list) and 1 <= len(channels) <= 2, 'channels')
        mapped[code] = tuple(sequence(ch) for ch in channels)
    return dict(book=data['book'], cover=sequence(data['cover']), points=mapped, play_all=sequence(data['play_all']))


class Player:
    def __init__(self, capacity=None):
        require(capacity is None or (type(capacity) is int and capacity > 0), 'capacity')
        self.capacity = capacity
        self.active = {'points': {}}

    def select(self, data):
        candidate = normalize(data)
        require(self.capacity is None or len(candidate['points']) <= self.capacity, 'capacity')
        self.active = candidate
        return self.active['cover']

    def tap(self, code, channel=0):
        tracks = self.active['points'].get(str(code), ())
        return tracks[channel] if 0 <= channel < len(tracks) else None


def differences(a, b):
    left, right = normalize(a), normalize(b)
    for name in ('book', 'cover', 'play_all'):
        if left[name] != right[name]:
            yield name, left[name], right[name]
    for code in sorted(set(left['points']) | set(right['points'])):
        x, y = left['points'].get(code), right['points'].get(code)
        if x != y:
            yield 'points.' + code, x, y


def main(paths):
    if len(paths) != 2:
        print('usage: compare.py LEFT.json RIGHT.json', file=sys.stderr)
        return 2
    try:
        diff = list(differences(*(load(p) for p in paths)))
    except (ValueError, OSError) as exc:
        print('INVALID', exc, file=sys.stderr)
        return 2
    for field, x, y in diff:
        print(field, repr(x), '!=', repr(y))
    if not diff:
        print('MATCH')
    return int(bool(diff))


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

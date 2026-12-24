"""Classify metadata for listening tests only. No access to real audio."""
import json
import sys
from pathlib import Path


def classify(rows):
    if not isinstance(rows, list):
        raise ValueError('expected a list')
    result = {}
    for row in rows:
        key = row.get('id') if isinstance(row, dict) else None
        if not isinstance(key, str) or not key.strip() or key in result:
            raise ValueError('missing or duplicate id')
        hz, kbps, mode = (row.get(k) for k in ('hz', 'kbps', 'mode'))
        if (any(type(v) is not int or v <= 0 for v in (hz, kbps))
                or mode not in ('stereo', 'joint_stereo')):
            result[key] = 'unknown'
        elif (hz, kbps, mode) == (44100, 192, 'stereo'):
            result[key] = 'listen'
        else:
            result[key] = 'unmatched'
    return result


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('usage: python3 tools/audio_check.py FILE.json')
    try:
        print(json.dumps(classify(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))),
                         ensure_ascii=False, indent=2))
    except (OSError, ValueError) as exc:
        sys.exit(str(exc))

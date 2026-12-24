import unittest
import json
from pathlib import Path
from tools.audio_check import classify


class Listening(unittest.TestCase):
    def test_examples(self):
        path = Path(__file__).resolve().parents[1] / 'fixtures/audio-cases.json'
        self.assertEqual(classify(json.loads(path.read_text())), {
            'cover': 'unmatched', 'story': 'listen', 'short': 'listen',
            'effect': 'unmatched', 'control': 'unmatched', 'incomplete': 'unknown'})

    def test_single_variable(self):
        base = dict(id='a', hz=44100, kbps=192, mode='stereo')
        for change in [dict(hz=48000), dict(kbps=128), dict(mode='joint_stereo')]:
            self.assertEqual(classify([{**base, **change}])['a'], 'unmatched')

    def test_invalid_parameters(self):
        for value in [True, None, 0, '192', -5]:
            row = dict(id='a', hz=44100, kbps=value, mode='stereo')
            self.assertEqual(classify([row])['a'], 'unknown')

    def test_duplicate_and_missing_id(self):
        for invalid in [[{'id':'a'}, {'id':'a'}], [{}], None]:
            with self.assertRaises(ValueError):
                classify(invalid)

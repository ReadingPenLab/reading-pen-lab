import unittest
from pathlib import Path
from tools.compare import Player, differences, load, normalize, unique

FIX = Path(__file__).resolve().parents[1] / 'fixtures'


def book(n):
    data = load(FIX / 'book.json')
    data['book'] = str(n)
    data['points'] = {str(i): [['a']] for i in range(1, n + 1)}
    return data


class Behavior(unittest.TestCase):
    def setUp(self):
        self.p = Player()
        self.d = load(FIX / 'book.json')

    def test_equivalent(self):
        self.assertEqual(list(differences(self.d, load(FIX / 'equivalent.json'))), [])

    def test_boundaries(self):
        for n in (1, 12, 137):
            self.p = Player(capacity=n)
            with self.subTest(n=n):
                self.p.select(book(n))
                self.assertEqual(self.p.tap(n), ('leaf',))
                self.assertIsNone(self.p.tap(n+1))

    def test_reject_preserves_book(self):
        self.p = Player(capacity=15)
        self.p.select(book(15))
        with self.assertRaises(ValueError):
            self.p.select(book(16))
        self.assertEqual(self.p.tap(15), ('leaf',))
        self.assertEqual(self.p.active['book'], '15')

    def test_switch(self):
        self.p.select(book(137))
        self.p.select(book(10))
        for i in (11, 80, 136, 137):
            self.assertIsNone(self.p.tap(i))
        self.assertEqual(self.p.tap(10), ('leaf',))

    def test_channels(self):
        self.assertEqual(self.p.select(self.d), ('cover',))
        self.assertEqual(self.p.tap(7, 1), ('rain',))
        self.assertEqual(self.p.tap(7), self.p.tap(71))
        self.assertIsNone(self.p.tap(71, 1))

    def test_silence(self):
        self.p.select(self.d)
        self.assertEqual(self.p.tap(20), ())
        self.assertEqual(self.p.tap(9001), ('pause', 'rain'))
        self.assertIsNone(self.p.tap(9002))

    def test_order(self):
        self.assertEqual(normalize(self.d)['play_all'], ('leaf','pause','rain','leaf'))

    def test_report(self):
        other = load(FIX / 'book.json')
        del other['points']['71']
        other['points']['7'][0] = ['b']
        other['play_all'].reverse()
        self.assertEqual([x[0] for x in differences(self.d, other)], ['play_all','points.7','points.71'])

    def test_unknown_asset(self):
        self.d['cover'] = ['missing']
        with self.assertRaises(ValueError):
            normalize(self.d)

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            unique([('7', []), ('7', [])])

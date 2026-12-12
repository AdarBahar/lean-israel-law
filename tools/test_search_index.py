import json
from pathlib import Path
import tempfile
import unittest

from search_index import bucket, build, occurrences, validate


class BodyIndex(unittest.TestCase):
    def test_words_and_provenance(self):
        source = """<שם> חוק לדוגמה
<מאגר 10>
<!-- הערה -->
@ 2א. הַצוואה
: [[מוסתר|צוואה]] בכתב-יד
= תוספת =
: מזונות
"""
        hits = list(occurrences(source))
        self.assertEqual(hits, [('הצוואה','2א'), ('צוואה','2א'), ('בכתב','2א'),
                                ('תוספת',''), ('מזונות','')])
        self.assertEqual(bucket('והצוואה'), bucket('צוואה'))

    def test_catalog_binding(self):
        with tempfile.TemporaryDirectory() as dirname:
            base = Path(dirname)
            out = base / 'search'
            (base / 'pages').mkdir()
            (base / 'manifest.json').write_text(json.dumps([
                dict(pageid=12, title='מקור:חוק הירושה', revid=99, timestamp='2026-12-01')
            ]))
            (base / 'pages/12.txt').write_text('@ 2. צוואה\n: צוואה', encoding='utf-8')
            laws = [['חוק הירושה']]
            build(laws, out, base)
            validate(laws, out)
            path = out / (bucket('צוואה') + '.json')
            self.assertEqual(json.loads(path.read_text())['צוואה'], [0, 2, '2'])
            with self.assertRaises(ValueError):
                validate([['another law']], out)
            path.write_text('{}')
            with self.assertRaises(ValueError):
                validate(laws, out)

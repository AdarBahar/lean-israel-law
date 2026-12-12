import unittest
from validation import compile_law


class Progress(unittest.TestCase):
    def setUp(self):
        self.record = dict(id=1, title='Test', total=2, edition='v1', source='https://source',
                           comparison='https://copy', sections=[dict(id='1', theorem='A.one', comparisonNote='checked')],
                           reviews=[])
        self.record['ai'] = {k: self.record[k] for k in ('source','comparison','edition')}
        self.code = 'theorem one : True := trivial'

    def build(self):
        return compile_law(self.record, 2, self.code, lambda code, names: self.assertEqual(names, ['A.one']))

    def test_progress(self):
        p = self.build()
        self.assertEqual((p['compared'], p['modeled'], p['human'], p['total']), (1,1,0,2))
        decision = dict(kind='human', automated=False, issue=4, date='2026-12-12', evidence='source',
                        section='1', revision=p['sections'][0]['revision'], decision='accepted')
        self.record['reviews'] = [decision, dict(decision, issue=5)]
        self.assertEqual(self.build()['human'], 1)
        self.code += '\n-- revised'
        self.assertEqual(self.build()['human'], 0)
        self.code = self.code.splitlines()[0]
        self.record['reviews'].append(dict(decision, decision='reopen'))
        self.assertEqual(self.build()['human'], 0)
        self.record['reviews'].pop()
        self.record['edition'] = 'v2'
        self.assertEqual((self.build()['human'], self.build()['compared']), (0,0))
        decision['automated'] = True
        with self.assertRaises(ValueError):
            self.build()

    def test_invalid(self):
        self.record['sections'].append(dict(id='1'))
        with self.assertRaises(ValueError):
            self.build()
        self.record['sections'].pop()
        self.code = ''
        with self.assertRaises(ValueError):
            self.build()


class Corpus(unittest.TestCase):
    def test_published_theorems(self):
        import json
        import shutil
        from validation import progress, ROOT
        if not shutil.which('lake'):
            self.skipTest('Lean toolchain needed to replay the proofs')
        records = json.loads(progress(json.loads((ROOT/'docs/data/laws.json').read_text())))
        self.assertEqual(records['2073986']['modeled'], 11)

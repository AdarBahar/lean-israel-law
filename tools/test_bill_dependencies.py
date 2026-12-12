import shutil
import unittest
from unittest.mock import patch
from bill_dependencies import inbound, replay, enrich


class BillChecks(unittest.TestCase):
    def test_known_incoming(self):
        baseline = {}
        refs = inbound({2000944, 2000002, -1}, baseline=baseline)
        self.assertTrue(baseline[2000002][2])
        self.assertNotIn(-1, refs)
        self.assertTrue(refs[2000944])
        self.assertTrue(all(r['theorem'].endswith('_external') for r in refs[2000944]))

    @unittest.skipUnless(shutil.which('lake'), 'Requires Lean')
    def test_lean_body_replay(self):
        pairs = [['7','2'], ['7','4א']]
        self.assertEqual(replay([dict(sections=['2','4א'], citations=pairs),
                                 dict(sections=['2'], citations=pairs)]), [[],[['7','4א']]])

    @patch('bill_dependencies.inbound')
    @patch('bill_dependencies.replay', return_value=[[], [], [['1','2']]])
    def test_removed_target_impacts_only_retained_sites(self, run, refs):
        def sample(ids, baseline):
            baseline[55] = ('i10_internal','shard-01.lean',[('1','2'),('3','2'),('2','2'),('1','9')])
            return {55: []}
        refs.side_effect = sample
        law = dict(id=55, before=dict(sections=['1','2','3'], citations=[]),
                   after=dict(sections=['1','3'], citations=[]), changed=['3'], new_missing=[], resolved=[])
        summary = enrich(dict(pulls=[dict(number=1, status='compared',laws=[law])]))
        self.assertIn('i10_internal',summary)
        self.assertEqual(run.call_args.args[0][-1]['citations'], [['1','2']])
        self.assertEqual(law['lean']['baseline']['lost_targets'], [['1','2']])

    @patch('bill_dependencies.inbound', return_value={})
    @patch('bill_dependencies.replay', return_value=[[], [['1','2']]])
    def test_disagreement(self, run, refs):
        s = dict(sections=['1','2'], citations=[['1','2']])
        law = dict(id=123, before=s, after=dict(s, sections=['1']), new_missing=[], resolved=[])
        data = dict(pulls=[dict(number=9,status='incomplete',laws=[law])])
        enrich(data)
        run.assert_not_called()
        data['pulls'][0]['status'] = 'compared'
        with self.assertRaises(ValueError):
            enrich(data)
        law['new_missing'] = [['1','2']]
        self.assertIn('1 newly missing',enrich(data))
        self.assertIsNone(law['lean']['incoming_sites'])

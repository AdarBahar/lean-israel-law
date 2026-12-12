import unittest

from live_knesset import compare_pull, markdown


BILL = '---\nproposed_applied: "1/1"\nproposed_not_applied: []\n---\n'
LAW = '---\nisrael_law_id: 2073986\ntext:\n  status: "current"\n---\n'
BASE = LAW + '### 1. A\nבסעיף 2(א) וסעיף 9 לחוק אחר\n### 2. B\n'


def fixture(new, bill=BILL, old=BASE):
    files = {'laws/2073986-x.md': [old,new], 'bills/10.md': [None,bill]}
    return compare_pull(1, 'base', 'head', files, lambda ref,p: files[p][ref == 'head'])


class LiveKnesset(unittest.TestCase):
    def test_target_deleted_and_restored(self):
        deleted = BASE.split('### 2')[0]
        pr = fixture(deleted)
        self.assertEqual(pr['status'], 'compared')
        change = pr['laws'][0]
        self.assertEqual(change['new_missing'], [('1','2')])
        self.assertEqual(change['recheck'][0]['section'], '2')
        self.assertEqual(fixture(BASE, old=deleted)['laws'][0]['resolved'], [('1','2')])

    def test_partial_manual_or_unknown(self):
        for bill in (BILL.replace('1/1','0/3'), BILL.replace('1/1','1/3'),
                     BILL.replace('[]','\n  - missing'), BILL.replace('[]','[]\nmanual_apply: needed'),
                     '---\nbill_id: 10\n---\n'):
            pr = fixture(BASE.split('### 2')[0], bill)
            self.assertEqual(pr['status'], 'incomplete')
            self.assertIn('unknown', markdown(dict(pulls=[pr])))

    def test_no_diff_is_never_success(self):
        pr = compare_pull(1,'base','head',['bills/10.md'],lambda *_: BILL)
        self.assertEqual(pr['status'], 'incomplete')
        self.assertEqual(fixture(BASE)['status'], 'incomplete')

    def test_schedule_cannot_supply_body_target(self):
        new = BASE.split('### 2')[0] + '## תוספת\n### 2. C\n'
        pr = fixture(new)
        self.assertEqual(pr['status'], 'incomplete')
        self.assertEqual(pr['laws'][0]['new_missing'], [('1','2')])

    def test_duplicate_away_from_change(self):
        old = BASE+'### 3. C\n### 3. D\n'
        self.assertEqual(fixture(old+'### 4. E\n', old=old)['status'], 'compared')
        self.assertEqual(fixture(old+'### 4. E\nסעיף 3\n', old=old)['status'], 'incomplete')

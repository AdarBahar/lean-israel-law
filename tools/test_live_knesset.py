import unittest

from live_knesset import compare_pull, markdown, totals, body_citations, pension_rechecks


BILL = '---\nproposed_applied: "1/1"\nproposed_not_applied: []\n---\n'
LAW = '---\nisrael_law_id: 2073986\ntext:\n  status: "current"\n---\n'
BASE = LAW + '### 1. A\nבסעיף 2(א) וסעיף 9 לחוק אחר\n### 2. B\n'


def fixture(new, bill=BILL, old=BASE):
    files = {'laws/2073986-x.md': [old,new], 'bills/10.md': [None,bill]}
    return compare_pull(1, 'base', 'head', files, lambda ref,p: files[p][ref == 'head'])


class LiveKnesset(unittest.TestCase):
    def test_pension_revision_changes_and_scan_scope(self):
        catalog = dict(bills=[dict(pr=601, billId=2246035, sourceHead='pinned')])
        self.assertEqual(pension_rechecks([], False, catalog), [])
        self.assertEqual(pension_rechecks([dict(number=601, head='pinned')], True, catalog), [])
        missing = pension_rechecks([], True, catalog)
        self.assertIsNone(missing[0]['observed'])
        changed = pension_rechecks([dict(number=601, head='new')], False, catalog)
        self.assertEqual(changed[0]['observed'], 'new')
        self.assertIn('2246035', markdown(dict(pulls=[], pension_rechecks=changed)))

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

    def test_totals_by_proposal_and_scope(self):
        pr = fixture(BASE.split('### 2')[0])
        pr['laws'][0]['recheck'] *= 2
        partial = dict(pr, number=2, status='incomplete')
        result = totals(dict(pulls=[pr, partial]))
        self.assertEqual(result, dict(compared=1, incomplete=1, error=0,
                                      new_missing=1, resolved=0, new_skipped=0, model_rechecks=1, section_rechecks=1))

    def test_ambiguous_or_external_citations_remain_unknown(self):
        for line in ['סעיפים 144א עד 144ה לחוק האמור','סעיף 214(ב) עד (ב3) לחוק העונשין',
                     'סעיף 352 שבו','סעיף 7א באותו החוק','בסעיפים 345, 346',
                     'סעיף 345 ו-348', 'סעיף 75א לחוק בתי המשפט', 'סעיף 77 לאותו חוק']:
            refs = list(body_citations([line]))
            self.assertEqual(len(refs), 1, line)
            self.assertTrue(refs[0][1], line)
        prior = list(body_citations(['סעיפים 68 עד 81 לחוק בתי המשפט יחולו בשינויים למעט סעיף 72.']))
        self.assertIn(('72', 'incorporated provision'), prior)
        pr = fixture(BASE+'סעיפים 68 עד 81 לחוק בתי המשפט יחולו בשינויים אלה:\n'
                     '(2) לפי סעיף 75א(ב) יחול האמור.\nסעיף 83 לחוק זה\n')
        law = pr['laws'][0]
        self.assertIn(('2','75א','incorporated provision'), law['new_skipped'])
        self.assertEqual(law['new_missing'], [('2','83')])

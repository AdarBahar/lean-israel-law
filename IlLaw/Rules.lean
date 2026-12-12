import IlLaw.OldAge

/-!
Arithmetic for selected 2026 rules, conditional on the supplied facts.
Amounts are whole shekels. The sources and exclusions are in site-src/rules.html.
-/
namespace IlLaw.Rules

/-- National Insurance Law §68(a),(c). The count is of eligible children.
    The supplement flag represents prior qualification for the additional payment. -/
def childAllowance (children : Nat) (supplement : Bool) : Nat :=
  let middle := min (children - 1) 3
  let extra := if supplement then 113 * min (children - 2) 2 else 0
  173 * (children - middle) + 219 * middle + extra

theorem childSupplementBound (n : Nat) :
    childAllowance n false ≤ childAllowance n true ∧
    childAllowance n true ≤ childAllowance n false + 226 := by
  simp [childAllowance]
  omega

theorem childAfterFourth (n : Nat) (h : n ≥ 4) (extra : Bool) :
    childAllowance (n + 1) extra = childAllowance n extra + 173 := by
  cases extra <;> simp [childAllowance] <;> omega

/-- National Insurance Law §248. Percentage of the base old-age pension. -/
def seniorityPct (fullYears : Nat) : Nat := OldAge.seniorityPct fullYears

theorem seniorityCap (years : Nat) :
    seniorityPct years = 50 ↔ 25 ≤ years := by
  unfold seniorityPct OldAge.seniorityPct
  omega

theorem seniorityMonotone {a b : Nat} (h : a ≤ b) :
    seniorityPct a ≤ seniorityPct b := by
  unfold seniorityPct OldAge.seniorityPct
  omega

/-- Income Support Law §§5–6. Standard couple rates before income tests,
    deductions and supplements. Each partner is 25 or older and below retirement. -/
def coupleRate (olderBand : Bool) (children : Nat) : Nat :=
  match olderBand, children with
  | false, 0 => 2855
  | false, 1 => 3115
  | false, _ => 3478
  | true, 0 => 3893
  | true, 1 => 4516
  | true, _ => 5139

def coupleSupport (firstOlder secondOlder : Bool) (children : Nat) : Nat :=
  max (coupleRate firstOlder children) (coupleRate secondOlder children)

theorem coupleOrder (a b : Bool) (n : Nat) :
    coupleSupport a b n = coupleSupport b a n := by
  exact Nat.max_comm _ _

theorem coupleChildCap (a b : Bool) (n : Nat) :
    coupleSupport a b (n + 2) = coupleSupport a b 2 := by
  cases a <;> cases b <;> rfl

/-- Income Tax Ordinance §§33א, 34, 36 and 36א. Basic resident points in
    quarters and their annual face value before applying the tax-liability limit. -/
def residentQuarters (womanCredit : Bool) : Nat := if womanCredit then 11 else 9

def annualCredit (womanCredit : Bool) : Nat := residentQuarters womanCredit * 2904 / 4

theorem halfPointDifference : annualCredit true = annualCredit false + 1452 := by
  decide +kernel

example : childAllowance 0 true = 0 ∧ childAllowance 2 true = 392 ∧
    childAllowance 3 true = 724 ∧ childAllowance 4 true = 1056 ∧
    childAllowance 5 true = 1229 := by decide +kernel
example : seniorityPct 24 = 48 ∧ seniorityPct 25 = 50 ∧ seniorityPct 26 = 50 := by
  decide +kernel
example : coupleSupport false false 0 = 2855 ∧ coupleSupport true false 1 = 4516 ∧
    coupleSupport false true 3 = 5139 := by decide +kernel
example : annualCredit false = 6534 ∧ annualCredit true = 7986 := by decide +kernel

end IlLaw.Rules

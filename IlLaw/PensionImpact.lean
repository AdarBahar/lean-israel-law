import IlLaw.OldAge

/-! Exact monthly comparisons for the simulator. Uses Reading.default.
The age-80 option either preserves the old supplement or floors the
difference at zero after the rate exceeds 18.7%. Eligibility is assumed.
Round the personal amount (including age), spouse and each eligible child's
amount to whole ILS first. Apply seniority to all three components under
the pilot reading of §248. Deferral provisionally excludes dependants.
Rates are thousandths, output is in 10⁻⁷ ILS before final display rounding. -/
namespace IlLaw.OldAge.Impact

structure Policy where
  base : Nat
  own : Nat
  spouse : Nat
  child : Nat
  extra : Nat
  cap : Nat

def today (p : Params) : Policy := ⟨p.basic, 177, 89, 56, 10 * p.basic, 50⟩

def extra80 (p : Params) (keep : Bool) := if keep then 10 * p.basic else 0

-- Live Knesset PR numbers. Bill IDs 2245935, 2246155 and 2246035.
def pr359 (p : Params) (keep : Bool) : Policy := ⟨p.wage, 250, 89, 56, extra80 p keep, 50⟩
def pr402 (p : Params) (keep : Bool) : Policy := ⟨p.wage, 250, 130, 120, extra80 p keep, 50⟩
def pr601 (p : Params) (keep : Bool) : Policy := ⟨p.wage, 200, 100, 70, extra80 p keep, 50⟩

/-- Round thousandths of a shekel to whole shekels, halves up, retaining the unit. -/
def roundBase (x : Nat) := ((x + 500) / 1000) * 1000

def calculate (component : Nat → Nat) (q : Policy) (f : Facts) : Nat :=
  let senior := 100 + min (2 * f.insuredYears) q.cap
  let personal := component (q.own * q.base + (if f.age80 then q.extra else 0))
  let spouse := if f.spouse then component (q.spouse * q.base) else 0
  let children := min f.children 2 * component (q.child * q.base)
  personal * (senior * deferral f) + (spouse + children) * (senior * 100)

def monthly := calculate roundBase

-- The reference model isolates the legal reading from the rounding decision.
theorem unroundedMatchesLaw (p : Params) (f : Facts) :
    calculate id (today p) f = exact .default .law p f := by
  cases h : f.age80 <;>
    simp [calculate, today, exact, Reading.default, seniority, seniorityPct, h,
      pensionBase, age80Base, dependantsBase, Nat.add_mul]

theorem unroundedMatches601 (p : Params) (f : Facts) (keep : Bool) :
    calculate id (pr601 p keep) f =
      exact .default (.bill (if keep then .keepBasic else .nothing)) p f := by
  cases keep <;> cases h : f.age80 <;>
    simp [calculate, pr601, extra80, exact, Reading.default, seniority, seniorityPct, h,
      pensionBase, age80Base, dependantsBase, Nat.add_mul]

def Covers (a b : Policy) : Prop :=
  a.own * a.base ≤ b.own * b.base ∧
  a.own * a.base + a.extra ≤ b.own * b.base + b.extra ∧
  a.spouse * a.base ≤ b.spouse * b.base ∧ a.child * a.base ≤ b.child * b.base ∧
  a.cap ≤ b.cap

private theorem roundBase_mono {x y : Nat} (h : x ≤ y) : roundBase x ≤ roundBase y := by
  unfold roundBase
  omega

theorem noLoss (a b : Policy) (h : Covers a b) (f : Facts) :
    monthly a f ≤ monthly b f := by
  obtain ⟨own, older, spouse, child, cap⟩ := h
  have senior : 100 + min (2 * f.insuredYears) a.cap ≤
      100 + min (2 * f.insuredYears) b.cap := by omega
  apply Nat.add_le_add
  · apply Nat.mul_le_mul _ (Nat.mul_le_mul_right _ senior)
    apply roundBase_mono
    cases f.age80 <;> simp [own, older]
  · apply Nat.mul_le_mul _ (Nat.mul_le_mul_right _ senior)
    apply Nat.add_le_add
    · cases f.spouse <;> simp [roundBase_mono spouse]
    · exact Nat.mul_le_mul_left _ (roundBase_mono child)

theorem bills2026 (high keep : Bool) (f : Facts) :
    let p := if high then high2026 else low2026
    monthly (today p) f ≤ monthly (pr359 p keep) f ∧
    monthly (today p) f ≤ monthly (pr402 p keep) f ∧
    monthly (today p) f ≤ monthly (pr601 p keep) f := by
  cases high <;> cases keep <;>
    exact ⟨noLoss _ _ (by unfold Covers; decide) f,
           noLoss _ _ (by unfold Covers; decide) f,
           noLoss _ _ (by unfold Covers; decide) f⟩

-- Published single and couple benchmarks. The child cases are model checks,
-- not independent payment examples. The third child does not change the amount.
example :
    monthly (today high2026) ⟨false, false, 0, 25, 0⟩ = 27570000000 ∧
    monthly (today high2026) ⟨false, true, 0, 25, 0⟩ = 41430000000 ∧
    monthly (today high2026) ⟨false, false, 1, 25, 0⟩ = 36285000000 ∧
    monthly (today high2026) ⟨false, true, 3, 25, 0⟩ = 58860000000 ∧
    monthly (today high2026) ⟨false, true, 2, 25, 1⟩ = 60238500000 := by
  decide +kernel

end IlLaw.OldAge.Impact

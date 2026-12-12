import IlLaw.OldAge

/-! Exact monthly comparisons for the simulator. Uses Reading.default.
The age-80 option either preserves the old supplement or floors the
difference at zero after the rate exceeds 18.7%. Eligibility is assumed.
All rates are thousandths, amounts are in 10⁻⁷ ILS. -/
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

def monthly (q : Policy) (f : Facts) : Nat :=
  (q.own * q.base + (if f.age80 then q.extra else 0)) *
    ((100 + min (2 * f.insuredYears) q.cap) * deferral f) +
  ((if f.spouse then q.spouse * q.base else 0) + min f.children 2 * (q.child * q.base)) * 10000

theorem matchesLaw (p : Params) (f : Facts) :
    monthly (today p) f = exact .default .law p f := by
  cases h : f.age80 <;>
    simp [monthly, today, exact, Reading.default, seniority, seniorityPct, h,
      pensionBase, age80Base, dependantsBase, Nat.add_mul]

theorem matches601 (p : Params) (f : Facts) (keep : Bool) :
    monthly (pr601 p keep) f =
      exact .default (.bill (if keep then .keepBasic else .nothing)) p f := by
  cases keep <;> cases h : f.age80 <;>
    simp [monthly, pr601, extra80, exact, Reading.default, seniority, seniorityPct, h,
      pensionBase, age80Base, dependantsBase, Nat.add_mul]

def Covers (a b : Policy) : Prop :=
  a.own * a.base ≤ b.own * b.base ∧
  a.own * a.base + a.extra ≤ b.own * b.base + b.extra ∧
  a.spouse * a.base ≤ b.spouse * b.base ∧ a.child * a.base ≤ b.child * b.base ∧
  a.cap ≤ b.cap

theorem noLoss (a b : Policy) (h : Covers a b) (f : Facts) :
    monthly a f ≤ monthly b f := by
  obtain ⟨own, older, spouse, child, cap⟩ := h
  apply Nat.add_le_add
  · apply Nat.mul_le_mul
    · cases f.age80 <;> simp [own, older]
    · apply Nat.mul_le_mul_right
      apply Nat.add_le_add_left
      omega
  · apply Nat.mul_le_mul_right
    apply Nat.add_le_add
    · cases f.spouse <;> simp [spouse]
    · exact Nat.mul_le_mul_left _ child

theorem bills2026 (high keep : Bool) (f : Facts) :
    let p := if high then high2026 else low2026
    monthly (today p) f ≤ monthly (pr359 p keep) f ∧
    monthly (today p) f ≤ monthly (pr402 p keep) f ∧
    monthly (today p) f ≤ monthly (pr601 p keep) f := by
  cases high <;> cases keep <;>
    exact ⟨noLoss _ _ (by unfold Covers; decide) f,
           noLoss _ _ (by unfold Covers; decide) f,
           noLoss _ _ (by unfold Covers; decide) f⟩

end IlLaw.OldAge.Impact

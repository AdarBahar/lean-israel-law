import IlLaw.PensionImpact

/-! Claims about the three private bills in the dashboard. Numbers in
theorem names refer to Knesset 26 private bill numbers. PR numbers in
policy names refer to sefer-hachukim/laws. Eligibility is assumed. -/
namespace IlLaw.OldAge.Impact

-- If all three bills were compared with the same household and reading,
-- 381 would pay at least as much as either alternative. Ties are possible.
theorem bill381WeaklyHighest (high keep : Bool) (f : Facts) :
    let p := if high then high2026 else low2026
    monthly (pr359 p keep) f ≤ monthly (pr402 p keep) f ∧
    monthly (pr601 p keep) f ≤ monthly (pr402 p keep) f := by
  cases high <;> cases keep <;>
    exact ⟨noLoss _ _ (by unfold Covers; decide) f,
           noLoss _ _ (by unfold Covers; decide) f⟩

def familyExample : Facts := ⟨false, true, 2, 0, 0⟩
def soloExample : Facts := ⟨false, false, 0, 0, 0⟩

theorem familyAmounts :
    monthly (pr359 high2026 false) familyExample = 62090000000 ∧
    monthly (pr402 high2026 false) familyExample = 85360000000 ∧
    monthly (pr601 high2026 false) familyExample = 60590000000 := by
  decide +kernel

theorem billsDiffer :
    ¬ (∀ f, monthly (pr359 high2026 false) f = monthly (pr402 high2026 false) f) := by
  intro h
  have equality := h familyExample
  rw [familyAmounts.1, familyAmounts.2.1] at equality
  contradiction

theorem soloTie :
    monthly (pr359 high2026 false) soloExample = 34420000000 ∧
    monthly (pr402 high2026 false) soloExample = 34420000000 := by
  decide +kernel

end IlLaw.OldAge.Impact

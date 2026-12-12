import IlLaw.PensionImpact

open IlLaw.OldAge IlLaw.OldAge.Impact

-- Enumerate the calculator domain, including both readings of the draft age supplement.
def main : IO Unit := do
  for p in [low2026, high2026] do
    for keep in [false, true] do
      let plans := [today p, pr359 p keep, pr402 p keep, pr601 p keep]
      for older in [false, true] do
        for partner in [false, true] do
          for kids in [:3] do
            for years in [:61] do
              for delay in [:11] do
                let f : Facts := ⟨older, partner, kids, years, delay⟩
                let inputs := [p.wage, keep.toNat, older.toNat, partner.toNat, kids, years, delay]
                let amounts := plans.map fun q => monthly q f
                IO.println (String.intercalate "," ((inputs ++ amounts).map toString))

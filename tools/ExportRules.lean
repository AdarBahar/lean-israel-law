import IlLaw.Rules
import Lean.Data.Json

open IlLaw.Rules Lean

/-- The browser selects an entry from these evaluations of the Lean definitions. -/
def main : IO Unit := do
  let flags := [false, true]
  let children := (List.range 31).map fun n => flags.map (childAllowance n)
  let pension := (List.range 26).map seniorityPct
  let support := flags.map fun a => flags.map fun b =>
    (List.range 3).map (coupleSupport a b)
  let tax := flags.map fun w => [residentQuarters w, annualCredit w]
  IO.println (Json.mkObj [
    ("children", toJson children), ("pension", toJson pension),
    ("support", toJson support), ("tax", toJson tax)]).compress

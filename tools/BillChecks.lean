import Lean
import IlLaw.Basic

/- The proposal is untrusted data. Decode JSON only, without evaluating
   any text from an upstream branch as Lean or shell commands. -/
open Lean IlLaw

structure Snapshot where
  sections : List String
  citations : List (String × String)
  deriving FromJson

def checkBody (s : Snapshot) : List (String × String) :=
  let sections := s.sections.map fun label => Section.mk "body" label []
  let refs := s.citations.map fun (site, label) =>
    SectionRef.mk site "body" label (s.sections.idxOf label)
  let instrument := Instr.mk "" "" sections refs []
  (internalFaults instrument).map fun (site, _, target) => (site, target)

def main : IO Unit := do
  let line ← (← IO.getStdin).getLine
  match Json.parse line >>= (fromJson? (α := List Snapshot)) with
  | .error e => throw (IO.userError e)
  | .ok snapshots => IO.println (toJson (snapshots.map checkBody)).compress

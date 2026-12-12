/-!
# IlLaw.Basic: core types for formalised Israeli law

The law as plain Lean values, faults as data, checks as decidable
functions whose results are proved in the generated shards.
Core Lean only, no Mathlib.

Shape follows `CaLaw.Basic` in richardsondx/lean-canadian-law, which
in turn follows Lexifina's `lean-us-law`.
-/

namespace IlLaw

/-- One numbered subdivision inside a section, as a path of labels
    joined by `/`, for example `"(א)"` for a subsection (סעיף קטן)
    and `"(א)/(1)"` for a paragraph (פסקה) inside it. -/
abbrev Sub := String

/-- One section (סעיף) of an instrument.
    `ctx` is `"body"` or `"schN"` for the Nth schedule (תוספת).
    `label` is the section number as printed, for example `"1"`,
    `"1א"`, `"34כד"`. -/
structure Section where
  ctx : String
  label : String
  subs : List Sub
  deriving DecidableEq, Repr

/-- A decoded reference to a section of this instrument. The proposed
    position is a witness into the original section list. -/
structure SectionRef where
  site : String
  targetCtx : String
  label : String
  position : Nat
  deriving DecidableEq, Repr

/-- One consolidated instrument (a law, ordinance, regulation or
    order) as structural data.

    Internal references name both a context and a section number.
    External references carry a site, a title and its proposed position
    in the title index. An absent target gets an out-of-range position.

    A site is "ctx:label" of the citing section, "ctx:" for unnumbered
    text, or "front" before the first body section. -/
structure Instr where
  id : String
  title : String
  sections : List Section
  internalRefs : List SectionRef
  externalRefs : List (String × String × Nat)
  deriving DecidableEq, Repr

/-- Return (site, target context, label) for each failed lookup.
    A matching number in another schedule or in the body cannot
    validate a proposed position. -/
def internalFaults (i : Instr) : List (String × String × String) :=
  i.internalRefs.filterMap fun r =>
    let matchesTarget := match i.sections[r.position]? with
      | some s => s.ctx == r.targetCtx && s.label == r.label
      | none => false
    if matchesTarget then none else some (r.site, r.targetCtx, r.label)

-- Exercise correct and incorrect witnesses with identical section numbers.
example : internalFaults
    ⟨"1", "Test", [⟨"body", "7", []⟩, ⟨"sch1", "7", []⟩],
      [⟨"front", "body", "7", 0⟩, ⟨"front", "sch1", "7", 1⟩,
       ⟨"front", "body", "7", 1⟩, ⟨"front", "sch2", "7", 1⟩,
       ⟨"front", "sch1", "8", 1⟩, ⟨"front", "body", "7", 2⟩], []⟩ =
    [("front", "body", "7"), ("front", "sch2", "7"),
     ("front", "sch1", "8"), ("front", "body", "7")] := by decide +kernel

/-- External references that do not resolve against the title
    index: the index position carried by the reference must hold
    exactly the title it names. -/
def externalFaults (index : List String) (i : Instr) : List (String × String) :=
  i.externalRefs.filterMap fun r =>
    if index[r.2.2]? == some r.2.1 then none else some (r.1, r.2.1)

end IlLaw

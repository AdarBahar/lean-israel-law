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

/-- One consolidated instrument (a law, ordinance, regulation or
    order) as structural data.

    References are (site, target, position) triples.
    - `internalRefs`: the target is a section label of this
      instrument, and the position is its place in `labels`.
    - `externalRefs`: the target is the title of another instrument,
      and the position is its place in the title index
      (`IlLaw.titles`).
    A target that is not in its list carries the length of the list
    as its position, which is out of range. The generator assigns
    the position; the checks below prove the assignment right or
    wrong against the list itself.

    A site is `"ctx:label"` of the citing section, or `"front"` for
    text before the first section. -/
structure Instr where
  id : String
  title : String
  sections : List Section
  internalRefs : List (String × String × Nat)
  externalRefs : List (String × String × Nat)
  deriving DecidableEq, Repr

/-- The flat list of section labels of an instrument. -/
def labels (i : Instr) : List String :=
  i.sections.map fun s => s.label

/-- Internal references that point at no section of this instrument:
    the position carried by the reference must hold exactly the
    label it names. An empty list is a pass. -/
def internalFaults (i : Instr) : List (String × String) :=
  let ls := labels i
  i.internalRefs.filterMap fun r =>
    if ls[r.2.2]? == some r.2.1 then none else some (r.1, r.2.1)

/-- External references that do not resolve against the title
    index: the index position carried by the reference must hold
    exactly the title it names. -/
def externalFaults (index : List String) (i : Instr) : List (String × String) :=
  i.externalRefs.filterMap fun r =>
    if index[r.2.2]? == some r.2.1 then none else some (r.1, r.2.1)

end IlLaw

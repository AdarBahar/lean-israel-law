import Std

/- Selected consequences of the 2018 text, Gazette 2743 p.898.
   Inputs describing compliance or a person's situation are hypotheses.
   The theorems establish implications within this reading only. -/
namespace NationState

-- §1(a–c) Limit exclusivity to the national domain in Israel.
inductive Domain where | nationalInIsrael | individual | elsewhere
  deriving DecidableEq

structure Principles where
  historicHomelandAndFounding : Prop
  nationStateAndJewishSelfDetermination : Prop
  exercised : Domain → Bool → Prop

def principles (p : Principles) : Prop :=
  p.historicHomelandAndFounding ∧ p.nationStateAndJewishSelfDetermination ∧
  ∀ jewishPeople, p.exercised .nationalInIsrael jewishPeople → jewishPeople = true

theorem nationalOnly (p : Principles) (h : principles p) :
    ¬ p.exercised .nationalInIsrael false := by
  intro claim
  have impossible := h.2.2 false claim
  cases impossible

example : principles ⟨True, True, fun d j => d ≠ .nationalInIsrael ∨ j = true⟩ := by
  exact ⟨trivial, trivial, fun _ h => h.resolve_left (fun hn => hn rfl)⟩

-- §2(a–e) Test the listed features, leaving detailed specifications to statute.
structure Symbols where
  name : String
  whiteField : Bool
  paleBlueStripesNearEdges : Nat
  centeredPaleBlueStarOfDavid : Bool
  menorahBranches : Nat
  olivesBothSides : Bool
  inscriptionBelow : String
  anthem : String
  detailsByLaw : Bool

def symbols (s : Symbols) : Prop :=
  s.name = "ישראל" ∧ s.whiteField = true ∧ s.paleBlueStripesNearEdges = 2 ∧
  s.centeredPaleBlueStarOfDavid = true ∧ s.menorahBranches = 7 ∧
  s.olivesBothSides = true ∧ s.inscriptionBelow = "ישראל" ∧ s.anthem = "התקווה" ∧
  s.detailsByLaw = true

theorem symbolConsistency (s : Symbols) (h : symbols s) :
    s.name = s.inscriptionBelow ∧ s.menorahBranches ≠ 8 := by
  obtain ⟨hn, _, _, _, hb, _, hi, _, _⟩ := h
  exact ⟨hn.trans hi.symm, by omega⟩

-- §3 No geographic boundary inference.
def capital (city : String) (whole united : Bool) : Prop :=
  city = "ירושלים" ∧ whole = true ∧ united = true

theorem dividedExcluded (city : String) (whole : Bool) : ¬ capital city whole false :=
  fun h => Bool.false_ne_true h.2.2

-- §4(a–c) Use a parameterized set of prior Arabic practices. Compare only
-- effects attributed to this section. Which practices qualify is external.
def languages {α : Type} (hebrewState arabicSpecial regulatedByLaw : Prop)
    (prior retained : α → Prop) : Prop :=
  hebrewState ∧ arabicSpecial ∧ regulatedByLaw ∧ ∀ x, prior x → retained x

theorem practiceLoss {α : Type} {p q r : Prop} {before after : α → Prop}
    (x : α) (old : before x) (lost : ¬ after x) : ¬ languages p q r before after :=
  fun h => lost (h.2.2.2 x old)

-- §5 Openness does not decide individual admission.
def openPolicy (immigration gathering : Prop) := immigration ∧ gathering

theorem gatheringRequired (immigration : Prop) : ¬ openPolicy immigration False :=
  fun h => h.2

-- §6(a–c) Treat the compound danger/captivity trigger as an input.
-- The protection commitment concerns effort. Success is independent.
structure Person where
  jewish : Prop
  citizen : Prop
  predicament : Prop
  dueToJewishness : Prop
  dueToCitizenship : Prop

def covered (p : Person) : Prop :=
  (p.jewish ∨ p.citizen) ∧ p.predicament ∧ (p.dueToJewishness ∨ p.dueToCitizenship)

def ties (effort : Person → Prop) (diasporaLinks cultural historical religious : Prop) :=
  (∀ p, covered p → effort p) ∧ diasporaLinks ∧ cultural ∧ historical ∧ religious

theorem citizenProtection {effort : Person → Prop} {a b c d : Prop}
    (h : ties effort a b c d) (p : Person) (cit : p.citizen)
    (risk : p.predicament) (cause : p.dueToCitizenship) : effort p :=
  h.1 p ⟨Or.inr cit, risk, Or.inr cause⟩

-- §7 No individual allocation criterion follows from this policy model.
def settlement (nationalValue promoteCreation promoteConsolidation : Prop) :=
  nationalValue ∧ promoteCreation ∧ promoteConsolidation

theorem recognitionAloneInsufficient : ¬ settlement True False False :=
  fun h => h.2.1

-- §8 Enumerate the two required calendars without excluding other uses.
inductive Calendar where | hebrew | civil

def calendars (official : Calendar → Prop) (usageByLaw : Prop) :=
  official .hebrew ∧ official .civil ∧ usageByLaw

theorem bothOfficial {official : Calendar → Prop} {law : Prop}
    (h : calendars official law) (c : Calendar) : official c := by
  cases c with
  | hebrew => exact h.1
  | civil => exact h.2.1

-- §9(a–b) Classify the named designations only.
inductive Day where | independence | fallen | holocaust
inductive Role where | nationalHoliday | memorial
  deriving DecidableEq

def designation : Day → Role
  | .independence => .nationalHoliday
  | .fallen | .holocaust => .memorial

theorem memorialCases (d : Day) :
    designation d = .memorial ↔ d = .fallen ∨ d = .holocaust := by
  cases d <;> simp [designation]

-- §10 Distinguish the fixed list from a protected personal observance.
def protectedRest (shabbat jewishFestival nonJewish ownSabbath ownFestival : Prop) :=
  (shabbat ∨ jewishFestival) ∨ (nonJewish ∧ (ownSabbath ∨ ownFestival))

theorem additionalRest {shabbat jewishFestival ownSabbath : Prop} :
    protectedRest shabbat jewishFestival True ownSabbath True :=
  Or.inr ⟨trivial, Or.inr trivial⟩

-- §11 Necessary instrument and vote conditions only. Basic Law: The Knesset §3.
def passesGate (basic : Bool) (yes : Nat) : Bool :=
  basic && decide (yes ≤ 120 ∧ 120 < 2 * yes)

theorem amendmentThreshold (basic : Bool) (yes : Nat) :
    passesGate basic yes = true ↔ basic = true ∧ 61 ≤ yes ∧ yes ≤ 120 := by
  cases basic <;> simp [passesGate] <;> omega

example : passesGate true 60 = false := by decide
example : passesGate true 61 = true := by decide
example : passesGate false 120 = false := by decide
example : passesGate true 120 = true := by decide
example : passesGate true 121 = false := by decide

end NationState

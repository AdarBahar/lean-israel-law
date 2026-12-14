/- Test fixtures only. tools/rule_interactions.py prepends the submitted definitions
   and binds their facts by name. A true result means support under the listed sections
   in this scenario. Issues of interpretation and other grounds remain open. -/

-- Sick Pay §§2, 3 and 10. Use the same covered employee throughout.
structure SickCase where
  covered : Bool := true
  absent : Bool := true
  day : Nat := 4
  withinLimit : Bool := true
  sameIllness : Bool := true
  worked : Bool := false
  wages : Bool := false
  otherPay : Bool := false
  medicalFinding : Bool := false
  partialAbility : Bool := false
  offered : Bool := false
  samePlace : Bool := false
  committee : Bool := false
  consulted : Bool := false

def base (s : SickCase) := dayFour s.covered s.absent s.day s.withinLimit

def workExclusion (s : SickCase) :=
  paidWork s.covered s.sameIllness s.worked s.wages s.otherPay

def offerExclusion (s : SickCase) :=
  suitableOffer s.medicalFinding s.partialAbility s.offered s.samePlace s.committee s.consulted

def sickGate (s : SickCase) := base s && !workExclusion s && !offerExclusion s

-- An overlap is expected at the raw-rule level. A consumer cannot just OR the results.
def paidShift : SickCase := { worked := true, wages := true }
def offeredWork : SickCase :=
  { medicalFinding := true, partialAbility := true, offered := true, samePlace := true,
    committee := true, consulted := true }

example : base paidShift && workExclusion paidShift := by decide +kernel
example : sickGate paidShift = false := by decide +kernel
example : sickGate { paidShift with wages := false, otherPay := true } = false := by decide +kernel
example : sickGate { paidShift with sameIllness := false } = true := by decide +kernel
example : sickGate { paidShift with wages := false } = true := by decide +kernel
example : sickGate { day := 3 } = false := by decide +kernel
example : sickGate {} = true := by decide +kernel
example : sickGate { withinLimit := false } = false := by decide +kernel
example : sickGate offeredWork = false := by decide +kernel
example : sickGate { offeredWork with consulted := false } = true := by decide +kernel
example : sickGate { offeredWork with committee := false, consulted := false } = true := by decide +kernel

theorem sameIllnessPaidWorkBlocks (s : SickCase) (same : s.sameIllness = true)
    (worked : s.worked = true) (remunerated : s.wages = true ∨ s.otherPay = true) :
    sickGate s = false := by
  simp [sickGate, base, workExclusion, dayFour, paidWork, Draft.R2935343L17.supports,
        Draft.R2935343L78.supports, same, worked]
  grind

-- Hours of Work and Rest §§9ג and 9ו. Hotel hospitality is one of several exclusions.
def hiringCase (hotel otherExemption voidNotice : Bool) :=
  refusal true true true true (hotelException hotel true || otherExemption) voidNotice

example : hiringCase false false false = true := by decide +kernel
example : hiringCase false true false = false := by decide +kernel
example : hiringCase false false true = false := by decide +kernel
theorem hotelExempt (otherExemption voidNotice : Bool) :
    hiringCase true otherExemption voidNotice = false := by
  cases otherExemption <;> cases voidNotice <;> decide +kernel

-- Annual Leave §§13 and 17. Having a redemption obligation does not prove payment.
-- Track the obligation trigger and classification of a payment independently.
def leaveCase (stopped : Bool) (days : Nat) (leaveGiven paid : Bool) :=
  (redemptionDue stopped days leaveGiven, wagePayment paid false true false)

example : leaveCase true 1 false false = (true, false) := by decide +kernel
example : leaveCase true 1 false true = (true, true) := by decide +kernel
example : leaveCase true 0 false false = (false, false) := by decide +kernel
example : leaveCase true 1 true false = (false, false) := by decide +kernel
theorem noRedemptionPayment (stopped : Bool) (days : Nat) (leaveGiven : Bool) :
    (leaveCase stopped days leaveGiven false).2 = false := by
  rfl

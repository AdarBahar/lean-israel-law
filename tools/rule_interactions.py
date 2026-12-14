"""Bind named facts to the current drafts for the cross-section Lean tests."""
from pathlib import Path

from rule_drafts import compile_rule, read_draft
from validation import require


# The interface belongs to the tests. Never form Lean identifiers from volunteer text.
# Reordering a JSON object is safe. An added, removed or renamed fact requires review.
RULES = {
    "dayFour": ("R2935343L17", "coveredEmployee absentDueToIllness absenceDay withinMaxEntitlement"),
    "suitableOffer": ("R2935343L32", "doctorFoundLimits onlyPartialAbility offeredSuitableWork "
                      "sameWorkplace workersCommitteeExists committeeConsulted"),
    "paidWork": ("R2935343L78", "statutoryEmployee duringThisIllness actuallyWorked forWages "
                 "forOtherConsideration"),
    "hotelException": ("R3104344L107", "hotelHospitalityWork provisionIs9gOr9d"),
    "refusal": ("R3104344L83", "refusedToHire noticeAtHiring religiousProhibition "
                "refusedSolelyForNotice exemptUnder9vB noticeVoidUnder9vA"),
    "redemptionDue": ("R3037789L95", "employeeStoppedWorking leaveDaysDue dueLeaveGivenInFull"),
    "wagePayment": ("R3037789L113", "paidUnderThisLaw isVacationPay isRedemption isCompensation"),
}


def bind(alias, key, signature, record):
    # compile_rule has already checked that all fact types are Bool or Nat.
    fields = signature.split()
    facts = record["facts"]
    require(set(fields) == facts.keys() and len(facts) == len(fields),
            f"{key}: review the fact mapping for {alias} in tools/rule_interactions.py")
    params = " ".join(f"(a{i} : {facts[f]})" for i, f in enumerate(fields))
    args = " ".join(f"a{fields.index(name)}" for name in facts)
    return f"def {alias} {params} : Bool := Draft.{key}.supports {args}"


def interaction_code(queue, drafts):
    chunks = ["import Std"]
    wrappers = []
    for name, (key, signature) in RULES.items():
        require(key in queue, f"Missing interaction source {key}")
        record = read_draft(drafts / f"{key}.json")
        chunks.append(compile_rule(key, queue[key], record))
        wrappers.append(bind(name, key, signature, record))
    tests = Path(__file__).with_name("RuleInteractions.lean").read_text(encoding="utf-8")
    return "\n\n".join([*chunks, "namespace Interaction", *wrappers, tests, "end Interaction", ""])

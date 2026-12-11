"use strict";
const get = id => document.getElementById(id);
const rates = JSON.parse(get("rates").textContent);
const choices = Array.from(document.querySelectorAll("[data-rule]"));

function translate(he, en) {
  return LIL.lang() === "he" ? he : en;
}

function money(amount) {
  return "₪" + LIL.fmt(amount);
}

function clearResult(message) {
  get("unit").textContent = "";
  get("amount").textContent = "—";
  get("verification").hidden = true;
  get("steps").replaceChildren();
  get("proof").textContent = "";
  get("error").textContent = message;
  get("error").hidden = false;
}

// Recalculate the visible arithmetic and compare it with the kernel-checked table.
function show({unit, expected, calculated, steps, proof, format = money}) {
  if (calculated !== expected || !Number.isFinite(expected)) {
    clearResult(translate("החישוב אינו תואם לתוצאה שנבדקה ב־Lean. נסו לרענן את הדף.",
      "The steps disagree with the Lean result. Refresh the page to try again."));
    return;
  }
  get("error").hidden = true;
  get("unit").textContent = unit;
  get("amount").textContent = format(expected);
  get("steps").replaceChildren();
  for (const [label, value] of steps) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.dir = "ltr";
    description.textContent = value;
    row.append(term, description);
    get("steps").append(row);
  }
  get("proof").textContent = proof;
  get("verification").hidden = false;
}

function showChildren() {
  const input = get("count");
  if (!input.validity.valid) {
    clearResult(translate("יש להזין מספר שלם בין 0 ל־" + input.max,
      "Enter a whole number from 0 to " + input.max + "."));
    return;
  }
  const n = input.valueAsNumber;
  const extra = get("extra").checked;
  const higherCount = Math.max(0, Math.min(n, 4) - 1);
  const standardCount = n - higherCount;
  const supplementCount = extra ? Math.max(0, Math.min(n, 4) - 2) : 0;
  const steps = [];
  const amounts = [];
  function add(label, count, rate) {
    const amount = count * rate;
    amounts.push(amount);
    steps.push([label, count + " × " + money(rate) + " = " + money(amount)]);
  }
  if (n === 0) {
    add(translate("ילדים זכאים", "Eligible children"), 0, 173);
  } else {
    const standard = n > 4 ? translate("הילד הראשון ומהחמישי ואילך", "First and fifth onward") :
      translate("הילד הראשון", "First child");
    add(standard, standardCount, 173);
  }
  if (higherCount > 0) {
    const last = higherCount + 1;
    const label = last === 2 ? translate("הילד השני", "Second child") :
      translate("מהילד השני עד הילד ה־" + last, "Children 2–" + last);
    add(label, higherCount, 219);
  }
  if (extra) {
    const label = n === 3 ? translate("תוספת לילד השלישי", "Third child supplement") :
      translate("תוספת לילדים 3 ו־4", "Supplement for 3rd and 4th");
    add(label, supplementCount, 113);
  } else {
    steps.push([translate("ללא תוספת", "No supplement selected"), money(0)]);
  }
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  steps.push([translate("סך הכול", "Total"), amounts.length === 1 ? money(total) :
    amounts.map(money).join(" + ") + " = " + money(total)]);
  const expected = rates.children[n][Number(extra)];
  const children = translate(n === 1 ? "ילד אחד" : n + " ילדים", n === 1 ? "one child" : n + " children");
  const effect = translate("עבור " + children + (extra ? " עם זכאות לתוספת" : " ללא תוספת") +
    " הקצבה החודשית היא " + money(expected) + ".",
    "For " + children + (extra ? " with the supplement selected" : " without the supplement") +
    ", the monthly amount is " + money(expected) + ".");
  const property = n >= 4 ?
    translate("כל ילד נוסף מהחמישי ואילך מוסיף בדיוק 173 ₪ גם כשיש תוספת.",
      "Every child after the fourth adds exactly ₪173, with or without the supplement.") :
    translate("בכל גודל משפחה התוספת נעה בין 0 ל־226 ₪.", "The supplement always adds between ₪0 and ₪226.");
  show({unit: translate("סכום חודשי", "Monthly amount"), expected,
    calculated: total, steps, proof: effect + " " + property});
}

function showPension() {
  const input = get("years");
  const years = input.valueAsNumber;
  if (!input.validity.valid || !Number.isSafeInteger(years)) {
    clearResult(translate("יש להזין מספר שלם שאינו שלילי.", "Enter a whole number of years, zero or more."));
    return;
  }
  const earned = 2 * years;
  const result = Math.min(earned, 50);
  const threshold = years < 25 ?
    translate("התוספת לפי הוותק שהוזן היא " + result + "%. התקרה של 50% מושגת אחרי 25 שנות ביטוח מלאות.",
      "Your increment is " + result + "%. It reaches 50% at exactly 25 full years.") :
    translate("מ־25 שנות ביטוח מלאות ואילך התוספת היא בדיוק 50%.",
      "Every period of 25 or more full years gives exactly 50%.");
  show({
    unit: translate("תוספת לקצבה הבסיסית", "Increase to the basic pension"),
    expected: rates.pension[Math.min(years, 25)], calculated: result, format: value => value + "%",
    steps: [
      [translate("שנות ביטוח × שיעור שנתי", "Full years × annual rate"), LIL.fmt(years) + " × 2% = " + LIL.fmt(earned) + "%"],
      [translate("תקרה", "Maximum increment"), "50%"],
      [translate("הנמוך מבין השניים", "Lower of the two"), result + "%"]
    ],
    proof: threshold + " " + translate("שנות ביטוח נוספות לעולם אינן מקטינות את התוספת.",
      "More qualifying years can never reduce the increment.")
  });
}

function showSupport() {
  const firstBand = get("first").value;
  const secondBand = get("second").value;
  const n = get("dependents").value;
  const first = rates.support[firstBand][firstBand][n];
  const second = rates.support[secondBand][secondBand][n];
  const age = id => get(id).selectedOptions[0].textContent;
  const household = n === "2" ? "2+" : n;
  const result = Math.max(first, second);
  const selection = first === second ? translate("תעריף זהה לשניהם", "Both rates are equal") :
    translate("התעריף הגבוה מביניהם", "Higher of the two rates");
  show({
    unit: translate("שיעור חודשי לזוג", "Monthly couple rate"),
    expected: rates.support[firstBand][secondBand][n], calculated: result,
    steps: [
      [translate("ילדים זכאים במשפחה", "Qualifying children"), household],
      [translate("גיל בן הזוג הראשון", "First partner") + " · " + age("first"), money(first)],
      [translate("גיל בן הזוג השני", "Second partner") + " · " + age("second"), money(second)],
      [selection, money(result)]
    ],
    proof: translate("החלפת הסדר בין בני הזוג נותנת את אותו הסכום, " + money(result) +
      ". משני ילדים ואילך התעריף קבוע.", "Swapping the two partners still gives " + money(result) +
      ". The rate stays the same for any number of children from two onward.")
  });
}

function showTax() {
  const extra = get("woman").checked;
  const [quarters, annual] = rates.tax[Number(extra)];
  const points = 2 + 0.25 + (extra ? 0.5 : 0);
  const steps = [
    [translate("תושבות ונסיעות", "Residency and travel"), "2 + 0.25 = 2.25"],
    [translate("תוספת לאישה", "Additional half point"), extra ? "2.25 + 0.5 = 2.75" : "+ 0"],
    [translate("שווי שנתי", "Annual value"), points + " × ₪2,904 = " + money(points * 2904)]
  ];
  show({
    unit: translate("שווי שנתי מרבי", "Maximum annual credit"),
    expected: annual, calculated: points === quarters / 4 ? points * 2904 : NaN, steps,
    proof: translate("שוויין של " + points + " נקודות הוא " + money(annual) + " בשנה. " +
      "חצי הנקודה הנוספת שווה בדיוק 1,452 ₪.",
      points + " points are worth " + money(annual) + " a year. The extra half point is worth exactly ₪1,452.")
  });
}

const calculators = {children: showChildren, pension: showPension, support: showSupport, tax: showTax};
function draw() {
  const selected = location.hash.slice(1);
  const active = Object.hasOwn(calculators, selected) ? selected : "children";
  for (const button of choices) {
    const current = button.dataset.rule === active;
    button.setAttribute("aria-pressed", String(current));
    get(button.dataset.rule).hidden = !current;
  }
  calculators[active]();
}

for (const button of choices) {
  button.addEventListener("click", () => {
    history.replaceState(null, "", "#" + button.dataset.rule);
    draw();
  });
}
document.querySelector(".inputs").addEventListener("input", draw);
document.addEventListener("langchange", draw);
window.addEventListener("hashchange", draw);
draw();

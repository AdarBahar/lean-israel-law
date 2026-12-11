"use strict";
const get = id => document.getElementById(id);
const rates = JSON.parse(get("rates").textContent);
const choices = Array.from(document.querySelectorAll("[data-rule]"));
get("count").max = rates.children.length - 1;

function translate(he, en) {
  return LIL.lang() === "he" ? he : en;
}

function show(unit, value, explanation) {
  get("unit").textContent = unit;
  get("amount").textContent = value;
  get("explanation").textContent = explanation;
}

function money(amount) {
  return "₪" + LIL.fmt(amount);
}

function draw() {
  const selected = location.hash.slice(1);
  const active = Object.hasOwn(rates, selected) ? selected : "children";
  for (const button of choices) {
    const current = button.dataset.rule === active;
    button.setAttribute("aria-pressed", String(current));
    get(button.dataset.rule).hidden = !current;
  }
  const monthly = translate("סכום חודשי", "Monthly amount");
  if (active === "children") {
    const input = get("count");
    if (!input.validity.valid) {
      return show("", "—", translate("יש להזין מספר שלם בין 0 ל־" + input.max,
        "Enter a whole number from 0 to " + input.max + "."));
    }
    const row = rates.children[input.valueAsNumber];
    const total = row[Number(get("extra").checked)];
    show(monthly, money(total), translate(
      "קצבה בסיסית " + money(row[0]) + " ותוספת " + money(total - row[0]),
      "Base allowance " + money(row[0]) + " plus " + money(total - row[0]) + " in supplements."));
  } else if (active === "pension") {
    const input = get("years");
    if (!input.validity.valid || !Number.isSafeInteger(input.valueAsNumber)) {
      return show("", "—", translate("יש להזין מספר שלם שאינו שלילי.", "Enter a whole number of years, zero or more."));
    }
    const years = Math.min(input.valueAsNumber, rates.pension.length - 1);
    show(translate("תוספת לקצבה הבסיסית", "Increase to the basic pension"), rates.pension[years] + "%",
      translate("2% לכל שנת ביטוח מלאה, עד 50% בתום 25 שנה.",
        "Each full year adds 2%. The increment reaches its 50% cap at 25 years."));
  } else if (active === "support") {
    const a = get("first").value, b = get("second").value, n = get("dependents").value;
    const first = money(rates.support[a][a][n]), second = money(rates.support[b][b][n]);
    show(translate("שיעור חודשי לזוג", "Monthly couple rate"), money(rates.support[a][b][n]),
      translate("מבין שני התעריפים " + first + " ו־" + second + " נבחר הגבוה.",
        "The higher of the two partner-based rates applies (" + first + " and " + second + ")."));
  } else {
    const [quarters, annual] = rates.tax[Number(get("woman").checked)];
    show(translate("שווי שנתי מרבי", "Maximum annual credit"), money(annual),
      translate(quarters / 4 + " נקודות זיכוי לפי שווי שנתי של 2,904 ₪ לנקודה.",
        quarters / 4 + " points at ₪2,904 per point per year."));
  }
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

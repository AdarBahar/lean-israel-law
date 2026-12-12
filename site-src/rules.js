"use strict";
const get = id => document.getElementById(id);
const fmt = value => value.toLocaleString("en-US");
const reviewRecords = JSON.parse(get("review-data").textContent);
let rates;
try {
  rates = JSON.parse(get("rates").textContent);
} catch {
  // A missing build artifact must never leave a green check on the page.
  rates = null;
}
const choices = Array.from(document.querySelectorAll("[data-rule]"));

function translate(he, en) {
  return document.documentElement.lang === "he" ? he : en;
}

// Keep ranges and trailing plus signs in the same order as their input labels.
function numberLabel(text) {
  return translate("\u2066" + text + "\u2069", text);
}

function money(amount) {
  return "₪" + fmt(amount);
}

function clearResult(message) {
  get("amount").textContent = "—";
  get("verification").hidden = true;
  get("match").hidden = true;
  get("statement").textContent = "";
  get("steps").replaceChildren();
  get("distribution").replaceChildren();
  get("proof").textContent = "";
  get("error").textContent = message;
  get("error").hidden = false;
}

// Recalculate the visible arithmetic and compare it with the kernel-checked table.
function show({expected, calculated, steps, proof, checks, note, format = money}) {
  if (calculated !== expected || !Number.isFinite(expected)) {
    clearResult(translate("החישוב אינו תואם לתוצאה שנבדקה ב־Lean. נסו לרענן את הדף.",
      "The steps disagree with the Lean result. Refresh the page to try again."));
    return;
  }
  get("error").hidden = true;
  const amount = get("amount");
  if (format === money) {
    const symbol = document.createElement("span");
    symbol.textContent = "₪";
    amount.replaceChildren(symbol, fmt(expected));
  } else {
    amount.textContent = format(expected);
  }
  const bar = get("distribution");
  bar.replaceChildren();
  get("steps").replaceChildren();
  for (const [label, value, share] of steps) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.dir = "ltr";
    description.textContent = value;
    if (share > 0) {
      const segment = document.createElement("span");
      segment.style.flexGrow = share;
      bar.append(segment);
      row.classList.add("component");
    }
    row.append(term, description);
    get("steps").append(row);
  }
  bar.hidden = bar.childElementCount < 2;
  get("proof").textContent = proof;
  get("proof-note").textContent = note || translate(
    "אלה הבדיקות שליבת Lean אישרה עבור הבחירה שלך בעת בניית הדף.",
    "The Lean kernel checked these statements for your selection when the page was built.");
  get("statement").textContent = checks.map(([expression, value]) =>
    "example : " + expression + " = " + value + " := by decide +kernel").join("\n");
  get("verification").hidden = false;
  get("match").hidden = false;
}

function showChildren() {
  const input = get("count");
  if (!input.validity.valid || !Number.isInteger(input.valueAsNumber)) {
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
    steps.push([label, count + " × " + money(rate) + " = " + money(amount), amount]);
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
      translate("ילדים ", "Children ") + numberLabel("2–" + last);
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
  const expected = rates.children?.[n]?.[Number(extra)];
  const children = translate(n === 1 ? "ילד אחד" : n + " ילדים", n === 1 ? "one child" : n + " children");
  const effect = translate("עבור " + children + (extra ? " עם זכאות לתוספת" : " ללא תוספת") +
    " הקצבה החודשית היא " + money(total) + ".",
    "For " + children + (extra ? " with the supplement selected" : " without the supplement") +
    ", the monthly amount is " + money(total) + ".");
  const property = n >= 4 ?
    translate("כל ילד נוסף מהחמישי ואילך מוסיף בדיוק 173 ₪ גם כשיש תוספת.",
      "Every child after the fourth adds exactly ₪173, with or without the supplement.") :
    translate("בכל גודל משפחה התוספת נעה בין 0 ל־226 ₪.", "The supplement always adds between ₪0 and ₪226.");
  show({expected,
    calculated: total, steps, proof: effect + " " + property,
    checks: [["childAllowance " + n + " " + extra, expected]]});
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
    expected: rates.pension?.[Math.min(years, 25)], calculated: result, format: value => value + "%",
    checks: [["seniorityPct " + Math.min(years, 25), result]],
    note: years > 25 ? translate(
      "המשפט seniorityCap מוכיח שלכל תקופה של 25 שנים ומעלה התוספת היא 50%. לכן ההשוואה משתמשת בשורה של 25 שנים.",
      "The seniorityCap theorem proves that every period of 25 years or more gives 50%. Your result is compared with the 25-year entry.") : null,
    steps: [
      [translate("שנות ביטוח × שיעור שנתי", "Full years × annual rate"), fmt(years) + " × 2% = " + fmt(earned) + "%"],
      [translate("תקרה", "Maximum increment"), "50%"],
      [translate("הנמוך מבין השניים", "Lower of the two"), result + "%"]
    ],
    proof: threshold + " " + translate("שנות ביטוח נוספות לעולם אינן מקטינות את התוספת.",
      "More qualifying years can never reduce the increment.")
  });
}

function showSupport() {
  const selected = name => document.querySelector('input[name="' + name + '"]:checked').value;
  const firstBand = selected("first");
  const secondBand = selected("second");
  const n = selected("dependents");
  // Read the published couple schedule independently of the exported answers.
  const schedule = [[2855, 3115, 3478], [3893, 4516, 5139]];
  const first = schedule[firstBand][n];
  const second = schedule[secondBand][n];
  const agree = first === rates.support?.[firstBand]?.[firstBand]?.[n] &&
    second === rates.support?.[secondBand]?.[secondBand]?.[n];
  const age = band => numberLabel(band === "0" ? "25–54" : "55+");
  const household = n === "2" ? "2+" : n;
  const result = Math.max(first, second);
  const selection = first === second ? translate("תעריף זהה לשניהם", "Both rates are equal") :
    translate("התעריף הגבוה מביניהם", "Higher of the two rates");
  show({
    expected: rates.support?.[firstBand]?.[secondBand]?.[n], calculated: agree ? result : NaN,
    checks: [["coupleSupport " + (firstBand === "1") + " " + (secondBand === "1") + " " + n, result]],
    note: translate("גיל 55 ומעלה מיוצג בערך true. המספר האחרון מציין את מספר הילדים, עד שניים.",
      "Each true marks a partner in the 55+ band. The last number counts qualifying children, capped at two."),
    steps: [
      [translate("ילדים זכאים במשפחה", "Qualifying children"), household],
      [translate("גיל בן הזוג הראשון", "First partner") + " · " + age(firstBand), money(first)],
      [translate("גיל בן הזוג השני", "Second partner") + " · " + age(secondBand), money(second)],
      [selection, money(result)]
    ],
    proof: translate("החלפת הסדר בין בני הזוג נותנת את אותו הסכום, " + money(result) +
      ". משני ילדים ואילך התעריף קבוע.", "Swapping the two partners still gives " + money(result) +
      ". The rate stays the same for any number of children from two onward.")
  });
}

function showTax() {
  const extra = get("woman").checked;
  const entry = rates.tax?.[Number(extra)];
  const [quarters, annual] = Array.isArray(entry) ? entry : [];
  const points = 2 + 0.25 + (extra ? 0.5 : 0);
  const value = points * 2904;
  const steps = [
    [translate("תושבות ונסיעות", "Residency and travel"), "2 + 0.25 = 2.25"],
    [translate("תוספת לאישה", "Additional half point"), extra ? "2.25 + 0.5 = 2.75" : "+ 0"],
    [translate("שווי שנתי", "Annual value"), points + " × ₪2,904 = " + money(value)]
  ];
  show({
    checks: [["residentQuarters " + extra, quarters], ["annualCredit " + extra, annual]],
    note: translate("Lean מייצגת נקודות זיכוי ברבעים. הערך true מציין שנוספה חצי נקודה לאישה.",
      "Lean counts points in quarters. The value true includes the additional half point."),
    expected: annual, calculated: points * 4 === quarters ? value : NaN, steps,
    proof: translate("שוויין של " + points + " נקודות הוא " + money(value) + " בשנה. " +
      "חצי הנקודה הנוספת שווה בדיוק 1,452 ₪.",
      points + " points are worth " + money(value) + " a year. The extra half point is worth exactly ₪1,452.")
  });
}

const calculators = {children: showChildren, pension: showPension, support: showSupport, tax: showTax};
function draw() {
  const headings = {
    children: translate("קצבת ילדים חודשית", "Monthly child allowance"),
    pension: translate("תוספת ותק לקצבת אזרח ותיק", "Pension seniority increment"),
    support: translate("הבטחת הכנסה חודשית לזוג", "Monthly income support for a couple"),
    tax: translate("זיכוי מס שנתי מרבי לתושב", "Maximum annual resident tax credit")
  };
  const selected = location.hash.slice(1);
  const active = Object.hasOwn(calculators, selected) ? selected : "children";
  get("unit").textContent = headings[active];
  get("review-rule").href = "review.html#" + active;
  const credits = get("rule-credits");
  credits.replaceChildren();
  for (const entry of reviewRecords.accepted.filter(c => c.name && c.block === active)) {
    const row = document.createElement("p");
    const link = document.createElement("a");
    link.href = "review.html#credit-" + entry.issue;
    link.textContent = "#" + entry.issue;
    const name = document.createElement("bdi");
    name.textContent = entry.name;
    const label = entry.automated ? translate("בדיקת AI בלבד · ", "AI-only check · ") :
      translate("תודה על הבדיקה: ", "Review by ");
    row.append(label, name,
      entry.ai && !entry.automated ? translate(" בסיוע AI", " with AI") : "", " · v" + entry.version + " · ", link);
    credits.append(row);
  }
  for (const choice of choices) {
    const rule = choice.dataset.rule;
    const current = rule === active;
    if (current) choice.setAttribute("aria-current", "true");
    else choice.removeAttribute("aria-current");
    get("input-" + rule).hidden = !current;
    get("notes-" + rule).hidden = !current;
  }
  for (const input of document.querySelectorAll(".stepper input")) {
    const buttons = input.parentElement.querySelectorAll("button");
    buttons[0].disabled = input.valueAsNumber <= Number(input.min);
    buttons[1].disabled = input.max !== "" && input.valueAsNumber >= Number(input.max);
  }
  if (!rates) {
    clearResult(translate("נתוני האימות אינם זמינים. יש לרענן את הדף.",
      "Verification data unavailable. Refresh this page to try again."));
    return;
  }
  calculators[active]();
}

function languageChanged() {
  for (const source of document.querySelectorAll("[data-url]")) {
    if (!source.dataset.heUrl) source.dataset.heUrl = source.href;
    source.href = translate(source.dataset.heUrl, source.dataset.url);
  }
  draw();
}

for (const button of document.querySelectorAll("[data-delta]")) {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    if (button.dataset.delta === "1") input.stepUp();
    else input.stepDown();
    draw();
  });
}
get("match").addEventListener("click", () => {
  const target = get("breakdown");
  target.focus({preventScroll: true});
  target.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
});
get("reset").addEventListener("click", () => {
  const active = document.querySelector("[data-rule][aria-current]").dataset.rule;
  for (const field of get("input-" + active).querySelectorAll("input")) {
    if (field.type === "number") field.value = field.defaultValue;
    else field.checked = field.defaultChecked;
  }
  draw();
});
document.querySelector(".inputs").addEventListener("input", draw);
document.addEventListener("langchange", languageChanged);
window.addEventListener("hashchange", () => {
  document.querySelector(".proof-summary details").open = false;
  draw();
});
languageChanged();

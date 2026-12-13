import {monthly, policies, scan, unit} from "./pension-model.js?v=2026-01-01.2";
import {contextLink} from "./pension-links.js";

const $ = id => document.getElementById(id);
const form = $("facts");
const bills = JSON.parse($("pension-catalog").textContent).bills;
const billNumber = q => bills.find(b=>b.billId===q.bill).billNumber;
for (const b of bills) $("preset").add(new Option(b.billNumber,b.pr));
const fields = form.elements;
const tr = (he,en) => document.documentElement.lang === "he" ? he : en;
const fmt = n => n.toLocaleString("en-US");
const cash = n => "₪" + fmt(Math.round(n/unit));
const tabs = [...document.querySelectorAll("#modes button")];
const inputs = [...fields].filter(el=>el.name);
let mode, invalidLink;

function restoreScenario() {
  if (mode && location.hash === "#main") return; // Site-wide skip link.
  const params = new URLSearchParams(location.hash.slice(1));
  form.reset();
  mode = params.get("mode") ?? "bills";
  invalidLink = params.getAll("mode").length > 1 || !tabs.some(tab => tab.dataset.mode === mode);
  if (invalidLink) mode = "bills";
  for (const el of inputs) {
    if (!params.has(el.name)) continue;
    const value = params.get(el.name);
    if (params.getAll(el.name).length !== 1) invalidLink = true;
    if (el.type === "checkbox") {
      if (value !== "0" && value !== "1") invalidLink = true;
      el.checked = value === "1";
    } else {
      el.value = value;
      if (!el.value) invalidLink = true;
    }
  }
  expand(invalidLink || inputs.some(el => !el.validity.valid));
  render();
}
const number = name => Number(fields[name].value);
const checked = name => fields[name].checked;
const rates = ["own","spouse","child"];
function usePolicy(q) {
  for (const name of rates) fields[name].value=q[name]/10;
  fields.cap.value=q.cap;
  fields.basis.value=q.basis;
}
const describe = f => [
  f.older ? "80+" : tr("מתחת ל־80","Under 80"),
  f.partner ? tr("עם בן/בת זוג תלויים","Dependent spouse") : tr("ללא בן/בת זוג תלויים","No dependent spouse"),
  tr("ילדים","Children")+" "+f.kids, tr("שנות ביטוח","Insurance years")+" "+f.years,
  tr("שנות דחייה","Deferral years")+" "+f.delay
].join(" · ");

function render() {
  for (const tab of tabs) tab.setAttribute("aria-pressed",String(mode===tab.dataset.mode));
  $("edit").textContent=mode==="sandbox"?tr("עריכת משק הבית והתיקון","Edit household and amendment"):
    tr("עריכת משק הבית והנחות החישוב","Edit household and assumptions");
  $("assume").hidden=mode==="today";
  $("custom").hidden=mode!=="sandbox";
  $("custom").querySelectorAll("input,select").forEach(el=>el.disabled=mode!=="sandbox");
  $("share").textContent=tr("העתקת קישור לתרחיש","Copy scenario link");
  $("distribution").replaceChildren();
  $("readings").hidden = true;
  $("share").disabled=invalidLink || !form.checkValidity();
  $("comparison-links").hidden=$("share").disabled || mode!=="bills";
  if (invalidLink) {
    $("answer").textContent=tr("הקישור מכיל ערכים לא תקינים. אפסו את הנתונים כדי להתחיל מחדש.",
      "This scenario link contains invalid inputs. Reset the inputs to start again.");
    return;
  }
  if ($("share").disabled) {
    $("answer").textContent=tr("בדקו את השדות המסומנים ואת טווחי הערכים.","Check the highlighted values and their allowed ranges.");
    return;
  }
  const f={older:checked("older"),partner:checked("partner"),kids:number("kids"),
    years:number("years"),delay:number("delay")};
  const wage=number("wage"), keep=checked("keep");
  const context={f,wage,keep};
  $("compare-bills").href=contextLink("bills",context);
  $("readings").hidden = false;
  $("age-note").hidden = mode !== "bills";
  const custom={basis:fields.basis.value,cap:number("cap")};
  for (const name of rates) custom[name]=Math.round(number(name)*10);
  const [law]=policies;
  const list=mode==="today"?[law]:mode==="sandbox"?[law,custom]:policies;
  const amounts=list.map(q=>monthly(q,f,wage,keep));
  const max=Math.max(...amounts);
  const name=q=>q===law?tr("היום","Today"):q===custom?tr("התיקון שלכם","Your amendment"):
    '<a href="'+contextLink("bills",context,"bill-"+billNumber(q))+'">'+tr("הצעה","Bill")+' '+billNumber(q)+'</a>';
  const rows=list.map((q,i)=>{
    const delta=Math.round(amounts[i]/unit)-Math.round(amounts[0]/unit);
    const change=delta===0?"±₪0":(delta>0?"+":"−")+"₪"+fmt(Math.abs(delta));
    const alternatives=[];
    const alternative = (label, amount) =>
      `<small class="alternative">${label} <bdi>${cash(amount)}</bdi></small>`;
    if (f.years && (f.partner || f.kids)) {
      const personalOnly = monthly(q, f, wage, keep, false);
      if (cash(personalOnly) !== cash(amounts[i])) {
        alternatives.push(alternative(tr("ללא ותק על תוספות התלויים","Without seniority on dependant supplements"), personalOnly));
      }
    }
    if (mode === "bills" && i && f.older) {
      alternatives.push(alternative(keep ? tr("ללא תוספת גיל","Without the age supplement") :
        tr("עם שמירת תוספת הגיל","Keeping the age supplement"), monthly(q, f, wage, !keep)));
    }
    return `<div class="amount-row">
      <div class="line"><strong>${name(q)}</strong><bdi>${cash(amounts[i])}</bdi></div>
      <div class="track"><div style="width:${100*amounts[i]/max}%"></div></div>
      <div class="line"><small><bdi dir="ltr">${rates.map(k=>q[k]/10+"%").join(" / ")}</bdi>
      · ${q.basis==="basic"?tr("בסיס","Basic"):tr("שכר","Wage")} · ${tr("תקרה","Cap")} ${q.cap}%</small>
      ${i?`<bdi class="${delta<0?"loss":"gain"}">${change}</bdi>` : ""}</div>${alternatives.join("")}</div>`;
  }).join("");
  const assumptions = mode === "today" ? "" : `<br><small>${tr("שכר ממוצע","Average wage")} <bdi>₪${fmt(wage)}</bdi>${f.older ? " · " + (keep ?
    tr("שמירת תוספת גיל","Age supplement retained") : mode === "bills" ?
    tr("ללא תוספת גיל בהצעות","No age supplement in bill totals") : tr("השלמה עד 18.7%","Top up to 18.7%")) : ""}</small>`;
  $("answer").innerHTML=`<h2>${tr("קצבה חודשית משוערת","Estimated monthly pension")}</h2>
    <small>${describe(f)}</small>${assumptions}<br>
    <small>${tr("אחוזים לפי סדר: מקבל הקצבה / בן או בת זוג / כל ילד","Rates in order of recipient / spouse / each child")}</small>${rows}`;
  if (mode==="today") {
    $("distribution").textContent=tr("סכום בסיסי","Basic amount")+" ₪10,382 · "+
      tr("תוספת ותק","Seniority")+" "+Math.min(2*f.years,50)+"% · "+tr("דחייה","Deferral")+" "+5*f.delay+"%";
  } else if (mode==="bills") {
    $("distribution").innerHTML=`<h2>${tr("האם מישהו מקבל פחות?","Would anyone receive less?")}</h2>
      <p>${tr("בכל שלוש ההצעות הוכח ב־Lean שהסכום לא יורד לכל משק בית במודל, בשתי הנחות השכר ובשתי האפשרויות לתוספת הגיל. הפרשנות המשפטית ממתינה לבדיקה.",
      "Lean proves that all three drafts preserve or raise the amount for every household in this model under either wage and either age supplement option. The legal interpretation awaits review.")}</p>
      <a class="link" href="https://github.com/matanpaul/lean-israel-law/blob/main/IlLaw/PensionImpact.lean">${tr("להוכחה","Read the proof")} ↗</a>`;
  } else {
    const {less,same,more,worst,best}=scan(custom,wage,keep);
    const example=(label,x)=>`<p><strong>${label}</strong> <bdi dir="ltr">${cash(x.before)} → ${cash(x.after)}</bdi><br>${describe(x.f)}</p>`;
    $("distribution").innerHTML=`<h2>${tr("מי מקבל פחות?","Who receives less?")}</h2>
      <p id="loss-count" class="${less?"loss":"gain"}">${fmt(less)} ${tr("מקרים של ירידה","lower")} · ${fmt(same)} ${tr("ללא שינוי","unchanged")} · ${fmt(more)} ${tr("עלייה","higher")}</p>
      <small>${tr("סריקת דוגמאות בלבד, ללא הוכחה כללית או אומדן אוכלוסייה. שני מצבי גיל וזוגיות, 0–2 ילדים, 0–30 שנות ביטוח ו־0–5 שנות דחייה.",
      "Sample grid only. Two age bands and spouse statuses, 0–2 children, 0–30 insurance years and 0–5 deferred years. Counts describe scenarios, not people or a universal proof.")}</small>
      ${less?example(tr("הירידה הגדולה ביותר","Largest drop"),worst):""}
      ${more?example(tr("העלייה הגדולה ביותר","Largest gain"),best):""}`;
  }
}

form.onsubmit=e=>e.preventDefault();
form.oninput=e=>{
  if (e.target.closest("#custom") && e.target.id!=="preset") $("preset").value="";
  render();
};
form.querySelector("[type=reset]").onclick = e => {
  // Native reset fires before controls regain their initial values.
  e.preventDefault();
  form.reset();
  invalidLink = false;
  render();
};
$("preset").onchange=e=>{
  usePolicy(policies.find(q=>q.pr===Number(e.target.value)));
  render();
};
function expand(open) {
  $("edit").setAttribute("aria-expanded",String(open));
  form.classList.toggle("editing",open);
}
$("edit").onclick=()=>expand(!form.classList.contains("editing"));
$("done").onclick=()=>{
  if (invalidLink || !form.reportValidity()) return;
  expand(false);
  $("answer").focus();
  $("modes").scrollIntoView();
};
for (const tab of tabs) tab.onclick=()=>{
  mode=tab.dataset.mode;
  expand(invalidLink || mode==="sandbox");
  render();
};
window.addEventListener("hashchange", restoreScenario);
$("share").onclick=async()=>{
  const data=new URLSearchParams({mode});
  for (const el of inputs) {
    if (el.disabled || el.closest("[hidden]")) continue;
    data.set(el.name,el.type==="checkbox"?Number(el.checked):el.value);
  }
  const url=new URL(location.href);
  url.hash=data.toString();
  try {
    await navigator.clipboard.writeText(url.href);
    $("share").textContent=tr("הקישור הועתק","Link copied");
  } catch { window.prompt(tr("העתיקו את הקישור","Copy this link"),url.href); }
};
document.addEventListener("langchange",render);
restoreScenario();

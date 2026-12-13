import {monthly,policies,unit,modelRevision} from "./pension-model.js?v=2026-01-01.2";
import {sample,contextLink,readContext,describe} from "./pension-links.js";

const $=id=>document.getElementById(id);
const tr=(he,en)=>document.documentElement.lang==="he"?he:en;
const money=n=>"₪"+n.toLocaleString("en-US");
const proofRoot="https://github.com/matanpaul/lean-israel-law/blob/2e0c7de326d3572fe6f1f0ff2224c50550be18d8/IlLaw/";
const catalog=JSON.parse($("pension-catalog").textContent);
// This proof revision is scoped to these three bills, even if the catalog grows.
const numbers=[0,380,381,743];
const plans=numbers.map(n=>{
  if (!n) return policies[0];
  const bill=catalog.bills.find(b=>b.knesset===26 && b.billNumber===n);
  return policies.find(p=>p.bill===bill?.billId);
});
const calculate=({f,wage,keep})=>plans.map(q=>Math.round(monthly(q,f,wage,keep)/unit));

function renderSelection(context) {
  $("back-comparison").href=contextLink("bills",context);
  for (const a of document.querySelectorAll("[data-bill]"))
    a.href=contextLink("bills",context,"bill-"+a.dataset.bill);
  const box=$("selected-scenario");
  box.hidden=!context;
  if (!context) return;
  const amounts=calculate(context);
  box.innerHTML=`<strong>${tr("הבחירה שלכם","Your selection")}</strong>
    <p>${describe(context,tr)}</p>
    <p>${tr("הפרש בין 380 ל־381","380 vs 381 gap")} · <bdi>${money(amounts[2]-amounts[1])}</bdi></p>
    <a href="${contextLink("impact",context)}">${tr("חזרה לסימולטור","Open simulator")}</a>`;
}

function renderChecks() {
  let state;
  try { state=readContext(); } catch (e) {
    if (!(e instanceof RangeError)) throw e;
  }
  if (!state || modelRevision!=="2026-01-01.2" || catalog.modelRevision!==modelRevision || !plans.every(Boolean)) {
    $("checks").replaceChildren();
    renderSelection(null);
    $("evidence").textContent=tr("לא ניתן לשחזר את הבדיקה בקישור הזה.","Cannot reproduce this check from this link.");
    return;
  }
  const {anchor,context}=state;
  renderSelection(context);
  const family=calculate(sample("family")), solo=calculate(sample("solo"));
  const yes=tr("הוכח במודל","Proven in model");
  const checks=[
    {key:"same",status:tr("הופרך בדוגמה","Counterexample"),proof:"billsDiffer",
      title:tr("הצעות 380 ו־381 משלמות אותו סכום לכל משק בית","Bills 380 and 381 pay every household the same amount"),
      note:tr("שתיהן מציעות קצבה אישית של 25% מהשכר הממוצע. בהצעה 381 התוספת לבן או בת זוג עולה מ־8.9% ל־13%, ולכל ילד מ־5.6% ל־12%. די במשק בית אחד עם סכומים שונים כדי להפריך את הטענה.",
        "Both set the personal rate at 25% of the average wage. Bill 381 raises the spouse rate from 8.9% to 13% and the child rate from 5.6% to 12%. One household receiving different amounts disproves the claim."),
      rows:[1,2],figure:money(family[2]-family[1]),caption:tr("הפרש חודשי בדוגמה","Monthly difference in this example")},
    {key:"no-loss",status:yes,proof:"bills2026",
      title:tr("אף אחת מההצעות לא מפחיתה את הקצבה במודל","All three bills preserve or increase every modeled pension"),
      note:tr("עבור כל הצעה נבדקו רכיבי הקצבה מול המצב הקיים, כולל התוספת מגיל 80. ההוכחה מראה שהחלת תוספות הוותק והדחייה שומרת על התוצאה לכל משק בית במודל.",
        "Lean compares each component with the baseline, including the age-80 adjustment. It proves that applying the modeled seniority and deferral increments preserves the inequality for every household."),
      rows:[0,1,2,3],figure:"3 / 3",caption:tr("הצעות שעומדות בתנאי","Bills meeting the guarantee")},
    {key:"highest",status:yes,proof:"bill381WeaklyHighest",
      title:tr("הצעה 381 משלמת לפחות כמו כל חלופה אחרת","Bill 381 pays at least as much as either alternative"),
      note:tr("הצעה 381 משתווה לשתי החלופות או עולה עליהן בכל רכיב. ייתכן שוויון. בדוגמה של יחיד ללא תלויים מתקבלת קצבה זהה בהצעות 380 ו־381.",
        "For each component, bill 381 matches or exceeds the other proposals. Ties are possible. The individual example below receives the same amount under 380 and 381."),
      rows:[1,2,3],figure:money(solo[2]),caption:tr("ליחיד בהצעות 380 ו־381","Individual amount under both 380 and 381")}
  ];
  const c=checks.find(x=>x.key===anchor)||checks[0];
  const badge=x=>`<small class="verdict ${x.key==='same'?'refuted':''}">${x.status}</small>`;
  // Keep the focused anchor alive when its evidence changes.
  for (const [i,x] of checks.entries()) {
    const a=$("checks").children[i] || $("checks").appendChild(document.createElement("a"));
    a.href="#"+contextLink("claims",context,x.key).split("#")[1];
    if (x===c) a.setAttribute("aria-current","true");
    else a.removeAttribute("aria-current");
    a.innerHTML=`${badge(x)}<strong>${x.title}</strong>`;
  }
  const single=c.key==="highest";
  const amounts=single?solo:family;
  const rows=c.rows.map(i=>`<div class="witness"><span>${i?tr("הצעה ","Bill ")+numbers[i]:tr("היום","Today")}</span><bdi>${money(amounts[i])}</bdi></div>`).join("");
  const file=c.key==="no-loss"?"PensionImpact":"PensionClaims";
  const scenario=single?"solo":"family";
  $("evidence").innerHTML=`${badge(c)}
    <h2>${c.title}</h2>
    <div class="stat"><bdi>${c.figure}</bdi><span>${c.caption}</span></div>
    <p>${c.note}</p>
    <h3>${tr("דוגמת ההוכחה","Proof example")} · ${single?tr("יחיד ללא תלויים","Individual without dependants"):tr("בן או בת זוג ושני ילדים זכאים","Eligible spouse and two children")}</h3>
    <p class="scope">${tr("מתחת לגיל 80, ללא ותק או דחייה. שכר ממוצע 13,769 ₪.","Under 80, zero seniority or deferral. Average wage ₪13,769.")}</p>
    ${rows}
    <div class="sources">
      <a href="bills.html?household=${scenario}">${tr("שחזור הדוגמה","Reproduce this example")}</a>
      <a href="${proofRoot}${file}.lean#L${c.key==="no-loss"?79:c.key==="same"?27:10}">Lean · <bdi>${c.proof}</bdi> ↗</a>
      <button id="copy-claim">${tr("העתקת קישור לטענה","Copy claim link")}</button>
    </div>`;
  $("copy-claim").onclick=async e=>{
    const url=new URL(location.href);
    url.search="";
    url.hash=c.key;
    const button=e.currentTarget;
    try {
      await navigator.clipboard.writeText(url.href);
      button.textContent=tr("הקישור הועתק","Link copied");
    } catch { window.prompt(tr("העתיקו את הקישור","Copy link"),url.href); }
  };
}
document.addEventListener("langchange",renderChecks);
window.addEventListener("hashchange",renderChecks);
renderChecks();

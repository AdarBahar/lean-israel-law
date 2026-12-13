import {monthly,policies,unit,modelRevision} from "./pension-model.js?v=2026-01-01.2";
import {sample,readContext,contextLink,describe} from "./pension-links.js";

const $=id=>document.getElementById(id);
const tr=(he,en)=>document.documentElement.lang==="he"?he:en;
const ils=n=>"₪"+n.toLocaleString("en-US");
const catalog=JSON.parse($("pension-catalog").textContent);
const bills=catalog.bills.map(b=>({...b,plan:policies.find(q=>q.bill===b.billId)}));
const buttons=[...document.querySelectorAll("[data-profile]")];
const label=b=>tr("הצעה ","Bill ")+b.billNumber;
const percent=n=>(n/10)+"%";
const basic=policies[0];
const detailsId=b=>"bill-"+b.billNumber;
const selected=anchor=>bills.find(b=>detailsId(b)===anchor);

function documents(context) {
  $("dossiers").innerHTML=bills.map(b=>{
    const {plan:q,scan:s}=b;
    const title=q.spouse!==basic.spouse || q.child!==basic.child ?
      tr("שינוי הקצבה ותוספות התלויים והצמדתן לשכר הממוצע",
        "Change the pension and dependant rates and link them to the average wage"):
      tr("הגדלת קצבת אזרח ותיק והצמדתה לשכר הממוצע","Raise the pension and link it to the average wage");
    const rates=["own","spouse","child"].map((key,i)=>
      `<div>${[tr("קצבה אישית","Personal"),tr("בן או בת זוג","Spouse"),tr("לכל ילד","Per child")][i]}
      <bdi dir="ltr">${percent(basic[key])} → ${percent(q[key])}</bdi></div>`).join("");
    return `<details id="${detailsId(b)}"><summary><b>${label(b)}</b> <span>${title}</span></summary>
      <div class="inside"><p>${tr("בסיס החישוב עובר מהסכום הבסיסי לשכר הממוצע. תוספת הילדים מוגבלת לשני ילדים.",
        "The calculation moves from the basic amount to the average wage. The child supplement covers up to two children.")}</p>
      <div class="rate-grid">${rates}</div>
      <p>${tr(`בסריקה מ־${s.date} סומן סעיף 244 לבדיקה. מתוך ${s.tested} הפניות בנוסח הקיים, ${s.lostTargets} איבדו את היעד. בנוסח המוצע נבדקו ${s.proposedPairs} צמדי הפניות, מהם ${s.missing} ללא יעד. שינוי הנוסחה מצריך בדיקה אנושית.`,
        `The ${s.date} scan flagged §244 for review. Of ${s.tested} baseline citations, ${s.lostTargets} lost their targets. The draft contains ${s.proposedPairs} checked citation pairs with ${s.missing} missing targets. The formula needs human review.`)}</p>
      <div class="sources">
        <a href="${b.pdf}">${tr("נוסח הכנסת","Knesset PDF")} · ${b.billId} ↗</a>
        <a href="https://github.com/sefer-hachukim/laws/pull/${b.pr}">Live Knesset #${b.pr}</a>
        <a href="https://github.com/sefer-hachukim/laws/tree/${b.sourceHead}">${tr("גרסה שנבדקה","Scanned revision")}</a>
        <a href="https://github.com/matanpaul/lean-israel-law/actions/runs/${s.runId}">${tr("דוח הבדיקה","Scan report")}</a>
        <a href="${contextLink("bills",context,detailsId(b))}">${tr("קישור להצעה","Permalink")}</a>
      </div></div></details>`;
  }).join("");
}

function show(context) {
  const {profile,f,wage,keep}=context;
  for(const b of buttons) b.setAttribute("aria-pressed",String(b.dataset.profile===profile));
  $("scenario").textContent=describe(context,tr);
  const value=(q,facts=f)=>Math.round(monthly(q,facts,wage,keep)/unit);
  const max=Math.max(value(basic),...bills.map(b=>value(b.plan)));
  $("comparison").innerHTML=[{plan:basic},...bills].map(b=>{
    const pay=value(b.plan), delta=pay-value(basic);
    const title=b.billId?`<a href="${contextLink("bills",context,detailsId(b))}">${label(b)}</a>`:tr("היום","Today");
    return `<div class="pay"><strong>${title}</strong><bdi>${ils(pay)}</bdi>
      <bdi class="delta">${b.billId?(delta<0?"−":"+")+ils(Math.abs(delta)):tr("בסיס","Baseline")}</bdi>
      <div class="meter"><div style="width:${100*pay/max}%"></div></div></div>`;
  }).join("");
  const gapFor=facts=>[381,380].map(id=>value(bills.find(b=>b.billNumber===id).plan,facts))
    .reduce((a,b)=>a-b);
  const gap=gapFor(f), spouse=gapFor({...f,kids:0});
  $("gap").textContent=ils(gap);
  $("why").textContent=tr("שתי ההצעות קובעות שיעור אישי של 25%. בהצעה 381 התוספות לבני זוג ולילדים גבוהות יותר.",
    "Both bills set the personal rate at 25%. Bill 381 pays higher supplements for a dependent spouse and children.");
  $("split").innerHTML=[[tr("בן או בת זוג","Spouse"),spouse],[tr("ילדים","Children"),gap-spouse]]
    .map(([title,n])=>`<div>${title}<bdi>${ils(n)}</bdi></div>`).join("");
  $("simulator").href=contextLink("impact",context);
}

let lastUrl;
function load(scroll=true) {
  lastUrl=location.href;
  let state;
  try { state=readContext(); } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  const valid=state && catalog.modelRevision===modelRevision && bills.every(b=>b.plan)
    && [380,381].every(id=>bills.some(b=>b.billNumber===id));
  document.querySelector(".brief-grid").hidden=!valid;
  $("checks-link").hidden=!valid;
  if (!valid) {
    $("scenario").textContent=tr("לא ניתן לשחזר את ההשוואה. בחרו דוגמה או טענו מחדש.",
      "Cannot reproduce this comparison. Choose an example or reload.");
    $("dossiers").replaceChildren();
    return;
  }
  const context=state.context || sample("family");
  $("checks-link").href=contextLink("claims",context,"same");
  show(context);
  documents(context);
  const bill=selected(state.anchor);
  if (bill) {
    const details=$(detailsId(bill));
    details.open=true;
    if (scroll) details.scrollIntoView({block:"nearest"});
  }
}
buttons.forEach(b=>b.onclick=()=>{
  const anchor=location.hash.slice(1).split("&")[0];
  const href=contextLink("bills",sample(b.dataset.profile),selected(anchor)?anchor:"");
  if (new URL(href,location.href).href!==location.href) history.pushState(null,"",href);
  load(false);
});
const restore=()=>{if (lastUrl!==location.href) load()};
window.addEventListener("popstate",restore);
window.addEventListener("hashchange",restore);
$("comparison").onclick=e=>{
  const a=e.target.closest("a");
  if (a && a.href===location.href) load();
};
document.addEventListener("langchange",()=>load(false));
load();

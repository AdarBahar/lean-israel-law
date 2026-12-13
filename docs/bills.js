import {monthly,policies,defaultWage,unit} from "./pension-model.js?v=2026-01-01.2";

const $=id=>document.getElementById(id);
const tr=(he,en)=>document.documentElement.lang==="he"?he:en;
const ils=n=>"₪"+n.toLocaleString("en-US");
const meta={
  359:[380,16561917,"5e4c18bb2c43b186dcd044fcfee83b34e4402c89"],
  402:[381,16562148,"a1dce0bdb39176dab71c0e20dba84d498ea1eea7"],
  601:[743,16768234,"9534e87c738e45aa7e2be9e409d871214e87d35c"]
};
const bills=policies.filter(q=>q.pr in meta);
const examples={solo:[false,0],couple:[true,0],family:[true,2]};
const buttons=[...document.querySelectorAll("[data-profile]")];
const label=q=>q.pr?tr("הצעה ","Bill ")+meta[q.pr][0]:tr("היום","Today");
const percent=n=>(n/10)+"%";
const basic=policies[0];

function documents() {
  $("dossiers").innerHTML=bills.map(q=>{
    const [id,pdf,revision]=meta[q.pr];
    const title=q.pr===601?tr("הגדלת קצבת אזרח ותיק ותוספת התלויים והצמדתן לשכר הממוצע",
      "Raise the pension and dependant supplements and link them to the average wage"):
      tr("הגדלת קצבת אזרח ותיק והצמדתה לשכר הממוצע","Raise the pension and link it to the average wage");
    const rates=["own","spouse","child"].map((key,i)=>
      `<div>${[tr("קצבה אישית","Personal"),tr("בן או בת זוג","Spouse"),tr("לכל ילד","Per child")][i]}
      <bdi dir="ltr">${percent(basic[key])} → ${percent(q[key])}</bdi></div>`).join("");
    return `<details id="bill-${id}"><summary><b>${label(q)}</b> <span>${title}</span></summary>
      <div class="inside"><p>${tr("בסיס החישוב עובר מהסכום הבסיסי לשכר הממוצע. תוספת הילדים מוגבלת לשני ילדים.",
        "The calculation moves from the basic amount to the average wage. The child supplement covers up to two children.")}</p>
      <div class="rate-grid">${rates}</div>
      <p>${tr("בסריקה מ־12 בדצמבר 2026 השתנה סעיף 244. כל 956 יעדי ההפניות הפנימיות שנבדקו נשארו זמינים. שינוי הנוסחה מצריך בדיקה אנושית.",
        "The 12 December 2026 scan flagged §244 for calculator review. All 956 checked internal citation pairs retained their targets. The formula needs human review.")}</p>
      <div class="sources">
        <a href="https://fs.knesset.gov.il/26/law/26_lst_${pdf}.pdf">${tr("נוסח הכנסת","Knesset PDF")} ↗</a>
        <a href="https://github.com/sefer-hachukim/laws/pull/${q.pr}">Live Knesset #${q.pr}</a>
        <a href="https://github.com/sefer-hachukim/laws/tree/${revision}">${tr("גרסה שנבדקה","Scanned revision")}</a>
        <a href="https://github.com/matanpaul/lean-israel-law/actions/runs/49006377431">${tr("דוח הבדיקה","Scan report")}</a>
        <a href="#bill-${id}">${tr("קישור להצעה","Permalink")} · ${q.bill}</a>
      </div></div></details>`;
  }).join("");
}

function show(profile) {
  for(const b of buttons) b.setAttribute("aria-pressed",String(b.dataset.profile===profile));
  const [partner,kids]=examples[profile];
  const f={older:false,partner,kids,years:0,delay:0};
  const value=q=>monthly(q,f,defaultWage,false)/unit;
  const max=Math.max(...[basic,...bills].map(value));
  $("comparison").innerHTML=[basic,...bills].map(q=>{
    const pay=value(q), delta=pay-value(basic);
    const title=q.pr?`<a href="#bill-${meta[q.pr][0]}">${label(q)}</a>`:label(q);
    return `<div class="pay"><strong>${title}</strong><bdi>${ils(pay)}</bdi>
      <bdi class="delta">${delta?"+"+ils(delta):tr("בסיס","Baseline")}</bdi>
      <div class="meter"><div style="width:${100*pay/max}%"></div></div></div>`;
  }).join("");
  const gapFor=facts=>[402,359].map(pr=>monthly(bills.find(q=>q.pr===pr),facts,defaultWage,false)/unit)
    .reduce((a,b)=>a-b);
  const gap=gapFor(f), spouse=gapFor({...f,kids:0});
  $("gap").textContent=ils(gap);
  $("why").textContent=tr("שתי ההצעות קובעות שיעור אישי של 25%. בהצעה 381 התוספות לבני זוג ולילדים גבוהות יותר.",
    "Both bills set the personal rate at 25%. Bill 381 pays higher supplements for a dependent spouse and children.");
  $("split").innerHTML=[[tr("בן או בת זוג","Spouse"),spouse],[tr("ילדים","Children"),gap-spouse]]
    .map(([title,n])=>`<div>${title}<bdi>${ils(n)}</bdi></div>`).join("");
  $("simulator").href="impact.html#mode=bills&partner="+Number(partner)+"&kids="+kids+"&years=0&delay=0&older=0&keep=0&wage="+defaultWage;
}

function openBill() {
  const id=location.hash.slice(1);
  if (!/^bill-(380|381|743)$/.test(id)) return;
  $(id).open=true;
  $(id).scrollIntoView({block:"nearest"});
}
function load() {
  documents();
  const key=new URLSearchParams(location.search).get("household");
  show(Object.hasOwn(examples,key)?key:"family");
  openBill();
}
buttons.forEach(b=>b.onclick=()=>{
  history.replaceState(null,"","?household="+b.dataset.profile);
  show(b.dataset.profile);
});
window.addEventListener("hashchange",openBill);
$("comparison").onclick=e=>{
  const link=e.target.closest("a");
  if (link && link.hash===location.hash) openBill();
};
document.addEventListener("langchange",load);
load();

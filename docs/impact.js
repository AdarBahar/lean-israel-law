import {monthly, policies, scan, unit} from "./pension-model.js";

const $ = id => document.getElementById(id);
const form = $("facts");
const fields = form.elements;
const tr = (he,en) => document.documentElement.lang === "he" ? he : en;
const fmt = n => n.toLocaleString("en-US");
const cash = n => "₪" + fmt(Math.round(n/unit));
const params = new URLSearchParams(location.hash.slice(1));
const tabs = [...document.querySelectorAll("#modes button")];
let mode = tabs.find(b=>b.dataset.mode===params.get("mode"))?.dataset.mode || "bills";
const inputs = [...fields].filter(el=>el.name);
for (const el of inputs) {
  if (!params.has(el.name)) continue;
  const value = params.get(el.name);
  if (el.type==="checkbox") el.checked = value==="1";
  else if (el.type==="number" || [...el.options].some(opt=>opt.value===value)) el.value=value;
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
  $("share").disabled=!form.checkValidity();
  if ($("share").disabled) {
    $("answer").textContent=tr("בדקו את השדות המסומנים ואת טווחי הערכים.","Check the highlighted values and their allowed ranges.");
    return;
  }
  const f={older:checked("older"),partner:checked("partner"),kids:number("kids"),
    years:number("years"),delay:number("delay")};
  const wage=number("wage"), keep=checked("keep");
  const custom={basis:fields.basis.value,cap:number("cap")};
  for (const name of rates) custom[name]=Math.round(number(name)*10);
  const [law]=policies;
  const list=mode==="today"?[law]:mode==="sandbox"?[law,custom]:policies;
  const amounts=list.map(q=>monthly(q,f,wage,keep));
  const max=Math.max(...amounts);
  const name=q=>q===law?tr("היום","Today"):q===custom?tr("התיקון שלכם","Your amendment"):
    '<a href="https://github.com/sefer-hachukim/laws/pull/'+q.pr+'">'+tr("הצעה","Bill")+' '+q.bill+' ↗</a>';
  const rows=list.map((q,i)=>{
    const delta=Math.round(amounts[i]/unit)-Math.round(amounts[0]/unit);
    const change=delta===0?"±₪0":(delta>0?"+":"−")+"₪"+fmt(Math.abs(delta));
    return `<div class="amount-row">
      <div class="line"><strong>${name(q)}</strong><bdi>${cash(amounts[i])}</bdi></div>
      <div class="track"><div style="width:${100*amounts[i]/max}%"></div></div>
      <div class="line"><small><bdi dir="ltr">${rates.map(k=>q[k]/10+"%").join(" / ")}</bdi>
      · ${q.basis==="basic"?tr("בסיס","Basic"):tr("שכר","Wage")} · ${tr("תקרה","Cap")} ${q.cap}%</small>
      ${i?`<bdi class="${delta<0?"loss":"gain"}">${change}</bdi>`:""}</div></div>`;
  }).join("");
  $("answer").innerHTML=`<h2>${tr("קצבה חודשית משוערת","Estimated monthly pension")}</h2>
    <small>${describe(f)}</small><br>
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
form.onreset=()=>queueMicrotask(render);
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
  if (!form.reportValidity()) return;
  expand(false);
  $("answer").focus();
  $("modes").scrollIntoView();
};
for (const tab of tabs) tab.onclick=()=>{
  mode=tab.dataset.mode;
  expand(mode==="sandbox");
  render();
};
if (inputs.some(el=>!el.validity.valid)) expand(true);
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
render();

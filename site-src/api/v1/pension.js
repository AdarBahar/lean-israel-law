// Public, dependency-free consumer interface. No network or storage calls.
import {snapshots} from "./pension-sources.js";
import {basic, defaultWage, modelRevision, monthly, policies, unit, wages}
  from "../../pension-model.js?v=2026-01-01.2";

// Reject a differently cached model instead of attaching this revision's proof to it.
if (modelRevision !== "2026-01-01.2") throw new Error("Pension model revision mismatch");

const sources = new Map(snapshots);

function publication(billId) {
  const {knesset,billNumber,document,sourceHead,scan}=sources.get(billId);
  return {knesset,billNumber,sourceHead,scan:{...scan},
    pdf:"https://fs.knesset.gov.il/"+knesset+"/law/"+knesset+"_lst_"+document+".pdf"};
}

const assumptions = Object.freeze({
  seniorityOnSpouse: true,
  seniorityOnChildren: true,
  seniorityNote: "Section 248 does not explicitly name dependant supplements. Kol Zchut includes both. The official worked example covers a spouse. We found no equivalent official child example.",
  deferralOnAge80: true,
  deferralOnDependants: false,
  deferralNote: "Excluding dependants from deferral is provisional.",
  age80Note: "The bills raise the personal rate above 18.7% but leave §247א unchanged. Zero and retaining 1% of the basic amount are alternative readings.",
  rounding: "Round the personal amount including age, spouse and each child separately before increments. Round final totals for display. All ties round up."
});

function policy(billId) {
  if (!sources.has(billId)) throw new RangeError("Unsupported Knesset bill ID");
  return policies.find(p=>p.bill===billId);
}

function context(plan) {
  return {
    version:1, billId:plan.bill, pr:plan.pr, modelRevision, modelDate:"2026-01-01",
    source:"https://github.com/sefer-hachukim/laws/pull/"+plan.pr,
    ...publication(plan.bill), review:"pending",
    scope:"Gross monthly amount assuming full eligibility. No income or eligibility test.",
    assumptions
  };
}

function scenario(plan, household, wage=defaultWage, keep=false) {
  const today=monthly(policies[0],household,wage,keep);
  const proposed=monthly(plan,household,wage,keep);
  const round=n=>Math.round(n/unit);
  const todayILS=round(today), proposedILS=round(proposed);
  const alternatives={};
  if (household.years && (household.partner || household.kids)) {
    alternatives.withoutSeniorityOnDependants={
      todayILS:round(monthly(policies[0],household,wage,keep,false)),
      proposedILS:round(monthly(plan,household,wage,keep,false))
    };
  }
  if (household.older) {
    alternatives.otherAge80Reading={
      keep:!keep, proposedILS:round(monthly(plan,household,wage,!keep))
    };
  }
  return {version:1,billId:plan.bill,pr:plan.pr,review:"pending",wage,keep,household:{...household},
    todayILS,proposedILS,deltaILS:proposedILS-todayILS,alternatives,
    exact:{unitsPerILS:unit,today,proposed,delta:proposed-today}};
}

export function compare(billId, household, wage=defaultWage, keep=false) {
  const plan=policy(billId);
  if (!wages.includes(wage) || typeof keep!=="boolean") throw new RangeError("Invalid wage or age treatment");
  if (!household || typeof household!=="object" || Array.isArray(household) ||
      Object.keys(household).sort().join(",")!=="delay,kids,older,partner,years" ||
      typeof household.older!=="boolean" || typeof household.partner!=="boolean")
    throw new TypeError("Expected older, partner, kids, years and delay");
  for (const [name,max] of [["kids",2],["years",60],["delay",10]]) {
    const n=household[name];
    if (!Number.isInteger(n) || n<0 || n>max) throw new RangeError(name);
  }
  return {...context(plan), ...scenario(plan,household,wage,keep)};
}

export function report(billId) {
  const plan=policy(billId);
  const examples=[];
  for (const older of [false,true]) for (const partner of [false,true])
    for (let kids=0;kids<=2;kids++)
      examples.push(scenario(plan,{older,partner,kids,years:0,delay:0}));
  return {...context(plan),lawId:2000198,section:"244",
    basicILS:basic,defaultWageILS:defaultWage,wageOptionsILS:[...wages],
    rateUnit:"per-thousand",capUnit:"percent",
    today:{...policies[0]},proposed:{...plan},
    evidence:{
      spouseExample:"https://www.btl.gov.il/Publications/booklet/hebrew_booklet/Documents/EzrahVatik.pdf#page=2",
      spouseAndChildrenGuidance:"https://www.kolzchut.org.il/he/תוספת_ותק_לקצבת_זיקנה",
      statute:"https://www.btl.gov.il/Laws1/00_0001_000000.pdf#page=165"
    },
    guarantee:{theorem:"IlLaw.OldAge.Impact.bills2026",kind:"no-decrease",
      scope:"After component rounding and before final display rounding, with seniority on both dependant supplements, either wage and either keep value. The legal interpretation is pending review."},
    examples,
    seniorityExamples:[
      scenario(plan,{older:false,partner:true,kids:0,years:25,delay:0}),
      scenario(plan,{older:false,partner:false,kids:1,years:25,delay:0})
    ]};
}

export function catalog() {
  return {version:1,resource:"old-age-pension",review:"pending",modelRevision,
    bills:Array.from(sources.keys(),billId=>({
      billId,pr:policy(billId).pr,...publication(billId),href:billId+".json"
    }))};
}

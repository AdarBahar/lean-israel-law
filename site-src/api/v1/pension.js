// Public, dependency-free consumer interface. No network or storage calls.
import {basic, monthly, policies, unit, wages} from "../../pension-model.js";

const ids = [2245935,2246155,2246035];
const revisions = [
  "5e4c18bb2c43b186dcd044fcfee83b34e4402c89",
  "a1dce0bdb39176dab71c0e20dba84d498ea1eea7",
  "9534e87c738e45aa7e2be9e409d871214e87d35c"
];

function scenario(billId, household, wage, keep) {
  const plan=policies.find(p=>p.bill===billId);
  const before=monthly(policies[0],household,wage,keep);
  const after=monthly(plan,household,wage,keep);
  const todayILS=Math.round(before/unit), proposedILS=Math.round(after/unit);
  return {version:1,billId,pr:plan.pr,review:"pending",wage,keep,household:{...household},
    todayILS,proposedILS,deltaILS:proposedILS-todayILS,
    exact:{unitsPerILS:unit,today:before,proposed:after,delta:after-before}};
}

export function compare(billId, household, wage=13566, keep=false) {
  if (!ids.includes(billId)) throw new RangeError("Unsupported Knesset bill ID");
  if (!wages.includes(wage) || typeof keep!=="boolean") throw new RangeError("Invalid wage or age treatment");
  if (!household || typeof household!=="object" || Array.isArray(household) ||
      Object.keys(household).sort().join(",")!=="delay,kids,older,partner,years" ||
      typeof household.older!=="boolean" || typeof household.partner!=="boolean")
    throw new TypeError("Expected older, partner, kids, years and delay");
  for (const [name,max] of [["kids",2],["years",60],["delay",10]]) {
    const n=household[name];
    if (!Number.isInteger(n) || n<0 || n>max) throw new RangeError(name);
  }
  return scenario(billId,household,wage,keep);
}

export function report(billId) {
  const index=ids.indexOf(billId);
  if (index<0) throw new RangeError("Unsupported Knesset bill ID");
  const q=policies.find(p=>p.bill===billId);
  const examples=[];
  for (const older of [false,true]) for (const partner of [false,true])
    for (let kids=0;kids<=2;kids++)
      examples.push(compare(billId,{older,partner,kids,years:0,delay:0}));
  return {version:1,billId,pr:q.pr,lawId:2000198,section:"244",
    source:"https://github.com/sefer-hachukim/laws/pull/"+q.pr,
    sourceHead:revisions[index],modelDate:"2026-01-01",review:"pending",
    scope:"Full pension assumed. No eligibility or income test. Default reading only.",
    basicILS:basic,wageOptionsILS:[...wages],rateUnit:"per-thousand",capUnit:"percent",
    today:{...policies[0]},proposed:{...q},
    guarantee:{theorem:"IlLaw.OldAge.Impact.bills2026",kind:"no-decrease",
      scope:"Exact monthly amount, default reading, either listed wage and either keep value."},
    examples};
}

export function catalog() {
  return {version:1,resource:"old-age-pension",review:"pending",
    bills:ids.map(billId=>({billId,pr:policies.find(p=>p.bill===billId).pr,href:billId+".json"}))};
}

// Same units as IlLaw/PensionImpact.lean. All arithmetic before display is
// integral and stays below Number.MAX_SAFE_INTEGER within these bounds.
export const modelRevision = "2026-01-01.2";
export const defaultWage = 13769;
export const unit = 10000000;
export const basic = 10382;
export const wages = [13566,13769];
export const policies = [
  {pr:0, bill:null, basis:"basic", own:177, spouse:89, child:56, cap:50},
  {pr:359, bill:2245935, basis:"wage", own:250, spouse:89, child:56, cap:50},
  {pr:402, bill:2246155, basis:"wage", own:250, spouse:130, child:120, cap:50},
  {pr:601, bill:2246035, basis:"wage", own:200, spouse:100, child:70, cap:50},
];
// Starting components are in thousandths of a shekel, rounded half up.
// Combine personal and age-80 rates first to reproduce the published ₪1,941.
const roundBase = x => Math.floor((x + 500) / 1000);

export function monthly(q, f, wage, keep, seniorityOnDependants = true) {
  const base = q.basis === "basic" ? basic : wage;
  const extra = keep ? 10 * basic : Math.max(187 - q.own, 0) * base;
  const personal = roundBase(q.own * base + (f.older ? extra : 0));
  const spouse = f.partner ? roundBase(q.spouse * base) : 0;
  const children = Math.min(2, f.kids) * roundBase(q.child * base);
  const seniority = 100 + Math.min(2 * f.years, q.cap);
  // §248 is ambiguous about dependants. Deferral provisionally excludes them.
  const dependants = (spouse + children) * (seniorityOnDependants ? seniority : 100);
  return (personal * seniority * (100 + 5 * f.delay) + dependants * 100) * 1000;
}

// Representative scenarios, equally counted. This is not population data.
export function scan(q,wage,keep) {
  let less=0, same=0, more=0, worst=null, best=null;
  for (const older of [false,true]) for (const partner of [false,true])
    for (let kids=0;kids<=2;kids++) for (let years=0;years<=30;years++)
      for (let delay=0;delay<=5;delay++) {
        const f={older,partner,kids,years,delay};
        const before=monthly(policies[0],f,wage,keep), after=monthly(q,f,wage,keep);
        const delta=after-before;
        if (delta<0) less++; else if (delta>0) more++; else same++;
        if (!worst || delta<worst.delta) worst={f,before,after,delta};
        if (!best || delta>best.delta) best={f,before,after,delta};
      }
  return {less,same,more,worst,best};
}

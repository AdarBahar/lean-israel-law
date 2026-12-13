// Run with Node 22.18+ from the repository root. Use --write to regenerate.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {catalog,compare,report} from "../site-src/api/v1/pension.js";

function publish(name,data) {
  const bytes=JSON.stringify(data,null,2)+"\n";
  for (const root of ["site-src","docs"]) {
    const path=root+"/api/v1/"+name;
    if (process.argv.includes("--write")) writeFileSync(path,bytes);
    else assert.equal(readFileSync(path,"utf8"),bytes,path+" needs regeneration");
  }
}
publish("pensions.json",catalog());
const pins=JSON.parse(readFileSync("blocks/pension-sources.json","utf8"));
const keys=new Set();
for (const {billId,href,sourceHead,knesset,billNumber,pdf,scan} of catalog().bills) {
  const doc=report(billId);
  const pin=pins[billId];
  assert.equal(sourceHead,pin.sourceHead);
  assert.equal(billNumber,pin.billNumber);
  assert.equal(knesset,pin.knesset);
  assert.equal(pdf,"https://fs.knesset.gov.il/"+knesset+"/law/"+knesset+"_lst_"+pin.document+".pdf");
  assert.ok(!keys.has(knesset+"/"+billNumber));
  keys.add(knesset+"/"+billNumber);
  assert.deepEqual(scan,doc.scan);
  for (const key of ["tested","lostTargets","proposedPairs","missing"])
    assert.ok(Number.isSafeInteger(scan[key]) && scan[key]>=0);
  assert.match(sourceHead,/^[0-9a-f]{40}$/);
  assert.equal(doc.sourceHead,sourceHead);
  assert.equal(doc.review,"pending");
  assert.equal(doc.examples.length,12);
  assert.equal(doc.defaultWageILS,13769);
  assert.equal(doc.assumptions.seniorityOnSpouse,true);
  assert.equal(doc.assumptions.seniorityOnChildren,true);
  assert.equal(doc.assumptions.deferralOnDependants,false);
  assert.equal(doc.seniorityExamples[0].todayILS,4143);
  assert.equal(doc.seniorityExamples[1].todayILS,3629);
  for (const row of [...doc.examples,...doc.seniorityExamples]) {
    const result=compare(billId,row.household);
    assert.equal(result.sourceHead,sourceHead);
    assert.equal(result.modelRevision,doc.modelRevision);
    assert.equal(result.modelRevision,catalog().modelRevision);
    assert.deepEqual(result.assumptions,doc.assumptions);
    assert.equal(row.wage,13769);
    for (const key of Object.keys(row)) assert.deepEqual(row[key],result[key]);
  }
  publish(href,doc);
}
assert.equal(keys.size,Object.keys(pins).length);

const f={older:true,partner:true,kids:2,years:10,delay:1};
const result=compare(2246035,f);
assert.equal(result.exact.today,49488600000);
assert.equal(result.exact.proposed,74360400000);
assert.deepEqual(result.alternatives.withoutSeniorityOnDependants,{todayILS:4532,proposedILS:6775});
assert.deepEqual(result.alternatives.otherAge80Reading,{keep:true,proposedILS:7567});
assert.equal(compare(2246035,f,13566,true).exact.proposed,74578200000);
const couple=compare(2246035,{older:false,partner:true,kids:0,years:25,delay:0});
assert.equal(couple.todayILS,4143);
assert.equal(couple.alternatives.withoutSeniorityOnDependants.todayILS,3681);
assert.throws(()=>report(601),RangeError);
assert.throws(()=>compare(601,f));
assert.throws(()=>compare(2246035,{...f,kids:3}));
assert.throws(()=>compare(2246035,{...f,partner:"false"}));
assert.throws(()=>compare(2246035,f,10000));
assert.throws(()=>compare(2246035,f,13566,1));
for (const [billId,own,partnerRate,childRate] of [
  [2245935,250,89,56],[2246155,250,130,120],[2246035,200,100,70]
]) {
  for (const wage of [13566,13769]) for (const keep of [false,true])
    for (const older of [false,true]) for (const partner of [false,true])
      for (const kids of [0,1,2]) for (const years of [0,24,25,60]) for (const delay of [0,1,10]) {
        const {exact}=compare(billId,{older,partner,kids,years,delay},wage,keep);
        const senior=100+2*Math.min(years,25);
        const personal=Math.round((own*wage+(older&&keep?103820:0))/1000);
        const dependants=Number(partner)*Math.round(partnerRate*wage/1000)
          +kids*Math.round(childRate*wage/1000);
        assert.equal(exact.proposed,senior*1000*(personal*(100+delay*5)+dependants*100));
        assert.ok(exact.delta>=0);
      }
}

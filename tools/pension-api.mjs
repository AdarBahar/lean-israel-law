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
for (const {billId,href} of catalog().bills) publish(href,report(billId));

const f={older:true,partner:true,kids:2,years:10,delay:1};
assert.equal(compare(2246035,f).exact.today,45329888400);
assert.equal(compare(2246035,f).exact.proposed,66744720000);
assert.equal(compare(2246035,f,13566,true).exact.proposed,68052852000);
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
        const factor=(100+2*Math.min(years,25))*(100+delay*5);
        assert.equal(exact.proposed,(own*wage+(older&&keep?103820:0))*factor+
          (Number(partner)*partnerRate+kids*childRate)*wage*10000);
        assert.ok(exact.delta>=0);
      }
}

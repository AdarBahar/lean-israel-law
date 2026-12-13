// Run after lake build. A matching model still needs independent legal review.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {compare} from "../site-src/api/v1/pension.js";
import {monthly, policies, unit, wages} from "../site-src/pension-model.js";

assert.deepEqual(policies.map(p => [p.pr,p.bill]), [
  [0,null], [359,2245935], [402,2246155], [601,2246035]
]);
assert.equal(unit, 10_000_000);
const rows = execFileSync("lake", ["env", "lean", "--run", "tools/PensionChecks.lean"], {
  encoding: "utf8", maxBuffer: 8 * 1024 * 1024
}).trim().split(/\r?\n/);
const seen = new Set();
for (const row of rows) {
  assert.match(row, /^\d+(,\d+){10}$/);
  const [wage,k,o,p,kids,years,delay,today,...proposals] = row.split(",").map(Number);
  const key = [wage,k,o,p,kids,years,delay].join(",");
  assert.ok(!seen.has(key) && wages.includes(wage), key);
  seen.add(key);
  const keep = Boolean(k);
  const household = {older:Boolean(o), partner:Boolean(p), kids, years, delay};
  assert.equal(monthly(policies[0],household,wage,keep), today, key);
  for (const [i,proposed] of proposals.entries()) {
    const policy = policies[i+1];
    const label = policy.bill + " " + key;
    assert.equal(monthly(policy,household,wage,keep), proposed, label);
    const result = compare(policy.bill,household,wage,keep);
    assert.deepEqual(result.exact, {unitsPerILS:unit,today,proposed,delta:proposed-today}, label);
    const rounded = n => Math.floor((n + unit/2) / unit);
    assert.equal(result.todayILS, rounded(today), label);
    assert.equal(result.proposedILS, rounded(proposed), label);
    assert.equal(result.deltaILS, rounded(proposed)-rounded(today), label);
    assert.ok(proposed >= today, label);
  }
}
assert.equal(seen.size, 2 * 2 * 2 * 2 * 3 * 61 * 11);
console.log(seen.size * 3, "simulator and API comparisons match Lean");

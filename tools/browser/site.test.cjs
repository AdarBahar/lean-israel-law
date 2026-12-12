const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");

const site = path.resolve(__dirname, "../../docs");
const base = "http://preview.test/lean-israel-law/";
const read = name => fs.readFileSync(path.join(site, name), "utf8");
const results = JSON.parse(read("data/results.json"));
const checked = new Set(read("data/CalculatorChecks.lean").trim().split("\n").slice(2));
const money = amount => "₪" + amount.toLocaleString("en-US");
let browser;

before(async () => {
  browser = await chromium.launch({ channel: "chrome" });
});
after(async () => browser?.close());

async function open(t, language, pageName, corrupt = false) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => errors.push(error.message));
  // Use the real published assets under the Pages subdirectory, with no web server.
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(base)) return route.abort();
    const file = url.pathname.slice(new URL(base).pathname.length) || "index.html";
    if (corrupt && file === "rules.html") {
      const body = read(file).replace("[611,724]", "[612,724]");
      return route.fulfill({ contentType: "text/html", body });
    }
    return route.fulfill({ path: path.join(site, file) });
  });
  await page.goto(base + pageName);
  if (language === "en") await page.click("#lang");
  assert.equal(await page.getAttribute("html", "dir"), language === "en" ? "ltr" : "rtl");
  return page;
}

async function verify(page, expected, expressions) {
  const state = await page.evaluate(() => {
    const text = id => document.getElementById(id).textContent;
    return {
      amount: text("amount"), proof: text("proof"), steps: text("steps"),
      statements: text("statement").split("\n"),
      visible: ["match", "verification"].every(id => !document.getElementById(id).hidden)
    };
  });
  assert.ok(state.visible);
  assert.equal(state.amount, expected);
  assert.ok(state.proof.includes(expected), state.proof);
  assert.ok(state.steps.includes(expected), state.steps);
  const lines = expressions.map(expr => "example : " + expr + " := by decide +kernel");
  assert.deepEqual(state.statements, lines);
  for (const line of lines) assert.ok(checked.has(line), line);
}

async function rejects(page) {
  await page.waitForSelector("#error");
  assert.equal(await page.textContent("#amount"), "—");
  for (const id of ["#match", "#verification"]) assert.ok(await page.isHidden(id));
  for (const id of ["#steps", "#proof", "#statement"]) assert.equal(await page.textContent(id), "");
}

async function checkLayout(page) {
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 855, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "Horizontal overflow at " + width);
  }
  if (!await page.evaluate(() => !!window.axe)) {
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  }
  const violations = await page.evaluate(async () => {
    const report = await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } });
    return report.violations.map(v => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
  });
  assert.deepEqual(violations, []);
}

for (const language of ["he", "en"]) {
  test(language + " calculators agree with the replayed Lean statements", async t => {
    const page = await open(t, language, "rules.html");
    const select = async name => {
      await page.click('[data-rule="' + name + '"]');
      await page.waitForSelector("#input-" + name);
      await checkLayout(page);
    };
    await select("children");
    for (const extra of [true, false]) {
      await page.setChecked("#extra", extra);
      for (let n = 0; n <= 30; n++) {
        let sum = 0;
        for (let i = 1; i <= n; i++) {
          sum += (i === 1 || i > 4 ? 173 : 219) + (extra && [3, 4].includes(i) ? 113 : 0);
        }
        await page.fill("#count", String(n));
        await verify(page, money(sum), ["childAllowance " + n + " " + extra + " = " + sum]);
      }
    }
    for (const bad of ["", "-1", "31", "1.5"]) {
      await page.fill("#count", bad);
      await rejects(page);
    }
    await page.click("#reset");
    await verify(page, "₪611", ["childAllowance 3 false = 611"]);
    await page.click("#match");
    await page.waitForSelector("#breakdown:focus");
    await page.click(".proof-summary summary");
    assert.ok(await page.isVisible("#statement"));

    await select("pension");
    for (const years of [...Array(27).keys(), 54, 100]) {
      await page.fill("#years", String(years));
      const capped = Math.min(years, 25);
      await verify(page, capped * 2 + "%", ["seniorityPct " + capped + " = " + capped * 2]);
    }
    await page.fill("#years", "-1");
    await rejects(page);

    await select("support");
    for (const a of [0, 1]) for (const b of [0, 1]) for (const n of [0, 1, 2]) {
      for (const [name, value] of Object.entries({ first: a, second: b, dependents: n })) {
        await page.click('input[name="' + name + '"][value="' + value + '"] + span');
      }
      const amount = (a || b ? [3893, 4516, 5139] : [2855, 3115, 3478])[n];
      await verify(page, money(amount), ["coupleSupport " + !!a + " " + !!b + " " + n + " = " + amount]);
    }

    await select("tax");
    for (const extra of [true, false]) {
      await page.setChecked("#woman", extra);
      const amount = extra ? 7986 : 6534;
      await verify(page, money(amount), [
        "residentQuarters " + extra + " = " + (extra ? 11 : 9),
        "annualCredit " + extra + " = " + amount
      ]);
    }
  });

  test(language + " search and finding tables load from the snapshot", async t => {
    const page = await open(t, language, "");
    await page.fill("#home-q", "חוק יסוד הכנסת");
    await page.press("#home-q", "Enter");
    await page.waitForSelector("tbody tr");
    assert.match(await page.textContent("tbody"), /הכנסת/);
    await checkLayout(page);
    for (const [type, report] of Object.entries(results)) {
      if (!report.head) continue;
      await page.goto(base + "findings.html?type=" + type);
      await page.waitForSelector(".result-line");
      assert.equal(await page.inputValue("#type"), type);
      assert.equal(await page.locator("tbody tr").count(), Math.min(25, report.total));
    }
  });
}

test("a corrupted answer clears verification and recovers after a valid choice", async t => {
  const page = await open(t, "en", "rules.html", true);
  await rejects(page);
  await page.check("#extra");
  await verify(page, "₪724", ["childAllowance 3 true = 724"]);
  await page.uncheck("#extra");
  await rejects(page);
});

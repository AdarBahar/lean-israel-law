"use strict";
const repo = "https://github.com/matanpaul/lean-israel-law";
const blocks = JSON.parse(document.getElementById("contributions").textContent);

function issue(title, body) {
  return repo + "/issues/new?" + new URLSearchParams({title, body});
}

function link(url, text) {
  const a = document.createElement("a");
  a.href = url;
  a.textContent = text;
  return a;
}

function render() {
  const lang = LIL.lang() === "en" ? "en" : "he";
  const label = (he, en) => lang === "en" ? en : he;
  const desk = document.getElementById("blocks");
  const leaders = document.getElementById("leaders");
  desk.replaceChildren();
  leaders.replaceChildren();
  const accepted = new Map();
  for (const block of blocks) {
    if (block.merged) {
      if (!accepted.has(block.owner)) accepted.set(block.owner, []);
      accepted.get(block.owner).push(block);
      continue;
    }
    const row = document.createElement("div");
    row.className = "block";
    const title = document.createElement("strong");
    title.textContent = block[lang];
    row.append(title);
    if (block.owner) {
      row.append(link(repo + "/issues/" + block.issue, "@" + block.owner));
    } else {
      const query = 'is:issue is:open in:title "' + block.id + '"';
      row.append(link(repo + "/issues?q=" + encodeURIComponent(query),
        label("בדיקת בקשות", "Check claims")));
      const body = [block[lang], "", label("מקור וסעיף", "Source and section"),
        "", label("תכנית עבודה ומקרי קצה", "Approach and boundary cases")].join("\n");
      row.append(link(issue("[Claim] " + block.id, body), label("בקשת שיבוץ", "Claim block")));
    }
    desk.append(row);
  }
  for (const [owner, entries] of Array.from(accepted).sort((a, b) =>
    b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    const item = document.createElement("li");
    item.append(link("https://github.com/" + owner, "@" + owner), " · " + entries.length);
    for (const entry of entries) {
      item.append(document.createElement("br"), link(repo + "/commit/" + entry.merged, entry[lang]));
    }
    leaders.append(item);
  }
  document.querySelectorAll("[data-scope]").forEach(a => {
    a.href = issue("[Support] " + a.dataset.scope, a.textContent + "\n\n" +
      label("מה אוכל להציע ומתי", "What I can offer and when"));
  });
}
document.addEventListener("langchange", render);
render();

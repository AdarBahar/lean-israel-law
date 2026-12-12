// Shared navigation, search and pagination for the two data pages.
(() => {
  const $ = selector => document.querySelector(selector);
  const laws = document.body.classList.contains("laws");
  const q = $("#q");
  const results = $("#results");
  const params = new URLSearchParams(location.search);
  const pageSize = 25;
  let page = Number(params.get("page")) || 1;
  let data, rows, columns;
  const tr = (he, en) => document.documentElement.lang === "he" ? he : en;
  const fmt = n => n.toLocaleString("en-US");
  const normalize = text => text.toLowerCase().replace(/["'\u05f3\u05f4“”]/g, "")
    .replace(/[:־–—-]/g, " ").replace(/\s+/g, " ").trim();

  // Common names for amendments or proposals lead to the parent law.
  const lawAliases = new Map([
    [2001386, "חוק הגיוס"], // חוק שירות בטחון
    [2000040, "חוק הנבצרות"], // חוק-יסוד: הממשלה
  ]);

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function link(href, label, cls) {
    const node = el("a", label, cls);
    node.href = href;
    return node;
  }

  function wiki(title) {
    return "https://he.wikisource.org/wiki/" + encodeURIComponent(title.replaceAll(" ", "_"));
  }

  function knesset(id) {
    return "https://main.knesset.gov.il/Activity/Legislation/Laws/Pages/LawPrimary.aspx?t=lawlaws&st=lawlaws&lawitemid=" + encodeURIComponent(id);
  }

  function sources(row) {
    const links = el("span", null, "sources");
    links.append(link(wiki(row[0]), tr("ויקיטקסט", "Wikisource")));
    if (row[2]) links.append(link(knesset(row[2]), tr("כנסת", "Knesset")));
    return links;
  }

  const reports = {
    internal: {
      title: ["סעיף חסר", "Missing section"],
      description: ["בבדיקת Lean נדרשת התאמה למספר הסעיף ולמיקומו בגוף החוק או בתוספת מסוימת. ההפניות הבאות נכשלו בבדיקה.", "Lean checks the section number and its location in the main text or a specific schedule. Each citation below failed that check."],
      proved: true
    },
    external: {
      title: ["שם שלא זוהה", "Unresolved title"],
      description: ["הפניות שלא נמצאה להן התאמה במיקום שנבחר במפתח הכותרות, לפי השם שצוטט והסיבה המשוערת.", "These references failed a lookup in the title index. We group them by cited name and likely cause."],
      proved: true
    },
    ambiguous: {
      title: ["יעד לא חד־משמעי", "Ambiguous section"],
      description: ["אותו מספר סעיף מופיע גם בגוף החוק וגם בתוספת או בנספח שמהם יצאה ההפניה. בלי יעד מפורש, ההפניה מועברת לבדיקה ידנית ואינה נספרת בבדיקות Lean.", "The same number appears in the main text and the citing schedule or annex. These citations need a human decision and are excluded from Lean’s lookup totals."],
      review: true
    },
    cross: {
      title: ["סעיף חסר בחוק אחר", "Missing in another law"],
      description: ["דבר החקיקה המצוטט נמצא במאגר, אך הסעיף שההפניה מצביעה עליו חסר בו.", "The cited instrument appears in the collection, but we could not find the cited section in it."]
    },
    subdivision: {
      title: ["סעיף קטן חסר", "Missing subdivision"],
      description: ["הסעיף קיים, אך הסעיף הקטן או הפסקה שצוטטו אינם מופיעים בו.", "The section exists, but the cited subsection or paragraph is missing from it."]
    },
    duplicates: {
      title: ["מספר סעיף כפול", "Duplicate section"],
      description: ["מספר סעיף שמופיע יותר מפעם אחת תחת אותה כותרת. לפעמים מדובר בנוסח עתידי של הסעיף.", "One section number appears several times under the same heading. This can happen when the text includes a future version."]
    },
    notinforce: {
      title: ["חוק שאינו בתוקף", "No longer in force"],
      description: ["הפניות לפי צמדי חוקים. מאגר הכנסת מסמן את החוק המצוטט כבטל, פקע או נושן. הוראות מעבר עשויות להפנות אליו במכוון.", "Citations grouped by source and target. The registry marks the cited law as repealed, expired or obsolete. Transitional provisions may cite it deliberately."]
    },
    coverage: {
      title: ["חוק ללא נוסח", "Missing text"],
      description: ["חוקים שמאגר הכנסת מסמן כתקפים ואין להם נוסח במאגר זה.", "The Knesset registry marks these laws as in force. This collection lacks their text."]
    }
  };
  const fields = {
    instrument: ["דבר חקיקה", "Instrument"], site: ["מיקום", "Location"],
    cited_section: ["סעיף מצוטט", "Cited section"], reference_text: ["לשון ההפניה", "Citation"],
    source_line: ["שורה", "Line"], cited_instrument: ["דבר החקיקה המצוטט", "Cited instrument"],
    attribution: ["שיוך", "Attribution"], cited_subdivision: ["חלוקה מצוטטת", "Subdivision"],
    context: ["הקשר", "Context"], section: ["סעיף", "Section"], times: ["מופעים", "Occurrences"],
    where: ["מיקום", "Location"], cited_law: ["החוק המצוטט", "Cited law"],
    registry_status: ["מעמד במאגר", "Registry status"], references: ["הפניות", "References"],
    cited_name: ["השם שצוטט", "Cited title"], class: ["סיווג", "Reason"],
    citing_instruments: ["מסמכים מצטטים", "Citing texts"], knesset_id: ["מזהה כנסת", "Knesset ID"],
    name: ["שם החוק", "Law"], status: ["מעמד", "Status"]
  };
  const categories = {
    "same name as a corpus instrument, different year": ["שם זהה, שנה שונה", "Same title, different year"],
    "short name, not resolved": ["שם מקוצר שלא פוענח", "Unresolved short title"],
    "full citation, instrument not in the corpus": ["ציטוט מלא, ללא נוסח במאגר", "Full title absent from collection"],
    "name fits more than one corpus instrument": ["יותר מהתאמה אחת", "Multiple matches"],
    "in the Knesset registry, no text in the corpus": ["במאגר הכנסת בלבד", "Only in the Knesset registry"],
    "same heading": ["תחת אותה כותרת", "Same heading"],
    "body": ["גוף החוק", "Body"],
    "תקף": ["תקף", "In force"], "בטל": ["בטל", "Repealed"],
    "פקע": ["פקע", "Expired"], "נושן": ["נושן", "Obsolete"]
  };

  function locationLabel(value, heading) {
    const [part, section] = value.split(":");
    if (part === "body") return section ? tr("סעיף ", "Section ") + section : tr("גוף החוק", "Body");
    if (part === "front") return tr("פתיח", "Preamble") + (section ? " " + section : "");
    if (/^sch\d+$/.test(part)) return (heading || tr("תוספת", "Schedule")) + (section ? " · " + section : "");
    return value;
  }

  function label(value) {
    return Object.hasOwn(categories, value) ? tr(...categories[value]) : value;
  }

  function findingCell(field, value) {
    if (["instrument", "cited_instrument", "cited_law"].includes(field) && value)
      return link(wiki(value), value);
    if (field === "knesset_id") return link(knesset(value), value);

    if (["registry_status", "status", "context", "class", "where"].includes(field)) return label(value);
    return value || "—";
  }

  function renderReports() {
    const group = $("#categories");
    const select = $("#type");
    const type = select.value || (Object.hasOwn(reports, params.get("type")) ? params.get("type") : "internal");
    group.replaceChildren();
    select.replaceChildren();
    for (const [key, report] of Object.entries(reports)) {
      const name = tr(...report.title);
      const number = fmt(data[key].rows.length);
      const option = new Option(name + " (" + number + ")", key);
      select.add(option);
      const item = link("?type=" + key, name);
      if (key === type) item.setAttribute("aria-current", "page");
      item.append(el("span", number));
      group.append(item);
    }
    select.value = type;
    const report = reports[type];
    $("#heading").textContent = tr(...report.title);
    $("#about").textContent = tr(...report.description);
    const kind = $("#kind");
    kind.className = report.proved && data.verified ? "proved" : "";
    kind.textContent = report.proved
      ? (data.verified ? tr("הוכחת Lean", "Lean proof") : tr("הוכחה לא מאומתת", "Proof unconfirmed"))
      : report.review ? tr("לבדיקה ידנית", "Human review") : tr("בדיקת תוכנה", "Software check");
    const head = data[type].head;
    const details = {site: "source_line", reference_text: "attribution", cited_section: "target_context"};
    const hidden = new Set([...Object.values(details), "site_heading", "target_heading"]);
    columns = head.flatMap((field, i) => hidden.has(field) ? [] : [{
      title: tr(...fields[field]),
      cls: ["times", "references", "citing_instruments"].includes(field) ? "num" : field,
      value: row => {
        const value = field === "site"
          ? locationLabel(row[i], row[head.indexOf("site_heading")])
          : findingCell(field, row[i]);
        const extra = details[field];
        const note = row[head.indexOf(extra)];
        if (!note) return value;
        const combined = el("span");
        let description;
        if (extra === "target_context") {
          if (note.includes("|")) {
            description = row[head.indexOf("site_heading")].startsWith("נספח")
              ? tr("גוף החוק או הנספח", "Body or this annex")
              : tr("גוף החוק או התוספת", "Body or this schedule");
          } else {
            description = locationLabel(note, row[head.indexOf("target_heading")]);
          }
        } else {
          description = tr(...fields[extra]) + " " + note;
        }
        combined.append(value, el("small", description));
        return combined;
      }
    }]);
    rows = data[type].rows;
  }

  function renderLaws() {
    const filters = {
      internal: r => r[5], external: r => r[6], clear: r => !r[5] && !r[6]
    };
    const sorts = {
      name: (a, b) => a[1].localeCompare(b[1], "he"),
      sections: (a, b) => b[3] - a[3],
      flags: (a, b) => (b[5] + b[6]) - (a[5] + a[6])
    };
    columns = [
      { title: tr("דבר חקיקה", "Instrument"), cls: "instrument", value: r => r[1] || r[0] },
      { title: tr("סעיפים", "Sections"), cls: "num", value: r => fmt(r[3]) },
      { title: tr("הפניות שנבדקו", "Refs checked"), cls: "num", value: r => fmt(r[4]) },
      { title: tr("סעיפים חסרים", "Missing sections"), cls: "num flag", value: r => r[5] || "—" },
      { title: tr("שמות שלא זוהו", "Unresolved titles"), cls: "num flag", value: r => r[6] || "—" },
      { title: tr("מקורות", "Sources"), cls: "source", value: sources }
    ];
    rows = data.filter(filters[$("#filter").value] || (() => true));
    rows.sort(sorts[$("#sort").value] || ((a, b) => b[4] - a[4]));
  }

  function urlFor(n) {
    const url = new URL(location.href);
    for (const input of document.querySelectorAll(".browse input, .browse select")) {
      if (input.value) url.searchParams.set(input.id, input.value);
      else url.searchParams.delete(input.id);
    }
    if (n > 1) url.searchParams.set("page", n);
    else url.searchParams.delete("page");
    return url;
  }

  function pager(pages) {
    const bar = el("div", null, "pager");
    bar.setAttribute("role", "navigation");
    bar.setAttribute("aria-label", tr("עמודים", "Pages"));
    function go(n, text) {
      const item = link(urlFor(n), text);
      if (page === n) item.setAttribute("aria-current", "page");
      item.addEventListener("click", e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        page = n;
        draw();
        results.focus({preventScroll: true});
        results.scrollIntoView({block: "start"});
      });
      bar.append(item);
    }
    if (page > 1) go(page - 1, tr("הקודם", "Prev"));
    let previous = 0;
    for (let n = 1; n <= pages; n++) {
      if (n !== 1 && n !== pages && Math.abs(page - n) > 1) continue;
      if (n - previous > 1) bar.append(el("span", "…"));
      go(n, fmt(n));
      previous = n;
    }
    if (page < pages) go(page + 1, tr("הבא", "Next"));
    return bar;
  }

  function tableFor(visible) {
    const table = el("table");
    const head = table.createTHead().insertRow();
    for (const col of columns) {
      const th = el("th", col.title, col.cls);
      th.scope = "col";
      head.append(th);
    }
    const body = table.createTBody();
    for (const row of visible) {
      const line = body.insertRow();
      for (const col of columns) {
        const cell = line.insertCell();
        cell.className = col.cls;
        const value = col.value(row);
        const content = el("bdi");
        content.append(value);
        cell.append(el("span", col.title, "cell-label"), content);
      }
    }
    const box = el("div", null, "panel tablebox");
    box.append(table);
    return box;
  }

  function draw() {
    if (!data) return;
    const query = normalize(q.value);
    const terms = query.split(" ").filter(Boolean);
    const filtered = !terms.length ? rows : rows.filter(row => {
      const index = laws
        ? normalize([row[0], row[1], lawAliases.get(row[2])].join(" "))
        : normalize(row.join(" ") + " " + row.map(label).join(" "));
      return terms.every(term => index.includes(term));
    });
    const pages = Math.ceil(filtered.length / pageSize);
    page = Math.max(1, Math.min(pages, Math.trunc(page)));
    history.replaceState(null, "", urlFor(page));
    const start = (page - 1) * pageSize;
    const visible = filtered.slice(start, start + pageSize);
    const line = el("div", null, "result-line");
    const count = el("span");
    count.setAttribute("role", "status");
    if (visible.length) {
      count.append(el("bdi", fmt(start + 1) + "–" + fmt(start + visible.length)),
        tr(" מתוך ", " of "), fmt(filtered.length), tr(" תוצאות", " results"));
    }
    line.append(count);
    if (q.value || $("#filter")?.value) {
      const clear = el("button", tr("ניקוי סינון", "Clear filters"), "link");
      clear.onclick = () => {
        q.value = "";
        if (laws) $("#filter").value = "";
        reset();
        q.focus();
      };
      line.append(clear);
    }
    results.replaceChildren(line);
    if (visible.length) {
      results.append(tableFor(visible));
      if (pages > 1) results.append(pager(pages));
    } else {
      count.textContent = tr("אין תוצאות", "No results");
      results.append(el("div", tr("נסו שם קצר יותר או הסירו מסננים.", "Try a shorter Hebrew title or clear the filters."), "panel message"));
    }
  }

  function refresh() {
    if (!data) return;
    if (laws) renderLaws();
    else renderReports();
    draw();
  }
  function reset() {
    page = 1;
    refresh();
  }
  q.value = params.get("q") || "";
  q.addEventListener("input", () => { page = 1; draw(); });
  document.querySelectorAll(".browse select").forEach(input => {
    if (laws && params.has(input.id)) {
      input.value = params.get(input.id);
      if (input.selectedIndex < 0) input.selectedIndex = 0;
    }
    input.addEventListener("change", () => {
      if (!laws) q.value = "";
      reset();
    });
  });
  results.textContent = tr("טוען נתונים…", "Loading…");
  document.addEventListener("langchange", refresh);
  const version = new URL(document.currentScript.src).search;
  fetch((laws ? "data/laws.json" : "data/results.json") + version)
    .then(response => {
      if (!response.ok) throw Error(response.status);
      return response.json();
    })
    .then(payload => { data = payload; refresh(); })
    .catch(error => {
      console.error(error);
      results.replaceChildren(link(location.href, tr("טעינת הנתונים נכשלה. נסו שוב", "Unable to load data. Try again"), "link"));
    });
})();

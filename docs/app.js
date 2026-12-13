(() => {
  const root = document.documentElement;
  const toggle = document.querySelector("#lang");
  const menu = document.querySelector("#menu");
  const bar = document.querySelector(".bar");
  // A skip link moves focus without replacing the scenario or claim fragment.
  const main = document.getElementById("main");
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    main.tabIndex = -1;
    main.focus({preventScroll:true});
    main.scrollIntoView();
  });

  function language(lang) {
    root.lang = lang;
    root.dir = lang === "he" ? "rtl" : "ltr";
    document.querySelectorAll("[data-en]").forEach(el => {
      if (!el.dataset.he) el.dataset.he = el.textContent;
      el.textContent = el.dataset[lang];
    });
    document.querySelectorAll("[data-placeholder]").forEach(el => {
      if (!el.dataset.original) el.dataset.original = el.placeholder;
      el.placeholder = lang === "en" ? el.dataset.placeholder : el.dataset.original;
    });
    document.dispatchEvent(new Event("langchange"));
  }

  toggle.addEventListener("click", () => {
    language(root.lang === "he" ? "en" : "he");
    try { localStorage.setItem("lil-lang", root.lang); } catch {}
  });
  try {
    if (localStorage.getItem("lil-lang") === "en") language("en");
  } catch {}

  const invite = document.getElementById("contribute");
  if (invite) {
    const button = invite.querySelector("[data-copy-task]");
    const status = invite.querySelector(".task-feedback");
    const repo = "https://github.com/matanpaul/lean-israel-law";
    const task = () => root.lang === "he"
      ? `עזרו לי לתרום סעיף אחד לפרויקט ${repo}. פתחו עותק נקי, קראו את AGENTS.md ובצעו את משימת ההתנדבות. השתמשו רק בכלים ובמינוי הקיימים שלי. הציגו לי בעברית את הטיוטה ומה נבדק. בקשו אישור לפני כל פרסום ב־GitHub. אם אין גישה, החזירו לי את קובץ הטיוטה.`
      : `Help me contribute one section to ${repo}. Open a clean checkout, read AGENTS.md and follow the volunteer task. Use only my existing tools and subscription. Show me the draft and checks in plain English. Ask before posting anything on GitHub. If access is unavailable, give me the draft file.`;
    document.addEventListener("langchange", () => status.replaceChildren());
    button.addEventListener("click", async () => {
      const text = task();
      try {
        await navigator.clipboard.writeText(text);
        if (text === task()) status.textContent = root.lang === "he"
          ? "המשימה הועתקה. עכשיו הדביקו אותה בשיחה חדשה עם העוזר."
          : "Copied. Paste it into a new chat with your coding assistant.";
      } catch {
        if (text !== task()) return;
        const field = document.createElement("textarea");
        field.readOnly = true;
        field.rows = 5;
        field.value = text;
        field.setAttribute("aria-label", button.textContent);
        status.replaceChildren(root.lang === "he" ? "בחרו ״העתקה״ והדביקו את הטקסט בשיחה עם העוזר."
          : "Copy the selected text and paste it into your coding assistant.", field);
        field.focus();
        field.select();
      }
    });
  }

  function showMenu(show) {
    menu.setAttribute("aria-expanded", String(show));
    bar.classList.toggle("open", show);
  }
  menu.addEventListener("click", () => showMenu(!bar.classList.contains("open")));
  document.addEventListener("click", e => {
    if (!bar.contains(e.target) || e.target.closest("a")) showMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && bar.classList.contains("open")) {
      showMenu(false);
      menu.focus();
    }
  });
})();

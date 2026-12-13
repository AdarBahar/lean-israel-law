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

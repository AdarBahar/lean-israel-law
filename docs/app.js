// Language toggle: Hebrew is the page as written; English lives in data-en.
(function () {
  var KEY = "lil-lang";
  function apply(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
    document.querySelectorAll("[data-en]").forEach(function (el) {
      if (!el.dataset.he) el.dataset.he = el.innerHTML;
      el.innerHTML = lang === "he" ? el.dataset.he : el.dataset.en;
    });
    var b = document.getElementById("lang");
    if (b) b.textContent = lang === "he" ? "English" : "עברית";
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }
  window.LIL = {
    lang: function () { return document.documentElement.lang || "he"; },
    fmt: function (n) { return Number(n).toLocaleString("en-US"); },
    esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  };
  document.addEventListener("DOMContentLoaded", function () {
    var saved = "he";
    try { saved = localStorage.getItem(KEY) || "he"; } catch (e) {}
    var b = document.getElementById("lang");
    if (b) b.addEventListener("click", function () { apply(LIL.lang() === "he" ? "en" : "he"); });
    if (saved !== "he") apply(saved);
  });
})();

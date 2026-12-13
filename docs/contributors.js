// Public pull request attribution is separate from human legal review.
(() => {
  const repo = "matanpaul/lean-israel-law";
  const endpoint = "https://api.github.com/repos/" + repo +
    "/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100";
  const cacheKey = "lil-recent-credits-v1";
  const list = document.querySelector("#community ul");

  function render(rows) {
    const groups = new Map();
    for (const {login,number} of rows) {
      if (typeof login !== "string" || !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(login) ||
          login.toLowerCase() === "matanpaul" || !Number.isSafeInteger(number) || number < 1) continue;
      if (!groups.has(login)) groups.set(login,new Set());
      groups.get(login).add(number);
    }
    list.replaceChildren();
    for (const [login,numbers] of [...groups].slice(0,8)) {
      const item = document.createElement("li");
      item.dir = "ltr";
      const profile = document.createElement("a");
      profile.href = "https://github.com/" + login;
      profile.textContent = "@" + login;
      item.append(profile);
      for (const n of [...numbers].slice(0,4)) {
        const link = document.createElement("a");
        link.href = "https://github.com/" + repo + "/pull/" + n;
        link.textContent = "#" + n;
        item.append(link);
      }
      list.append(item);
    }
    list.hidden = !list.childElementCount;
  }

  async function refresh() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(cacheKey));
      if (saved && saved.until > Date.now() && Array.isArray(saved.rows)) {
        render(saved.rows);
        return;
      }
    } catch { /* Storage can be unavailable. */ }
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),5000);
    try {
      const response = await fetch(endpoint, {
        credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal
      });
      if (!response.ok) return;
      const pulls = await response.json();
      if (!Array.isArray(pulls)) return;
      const rows = pulls.filter(p=>p?.merged_at && p.base?.ref === "main" &&
        p.user?.type === "User" && !p.labels?.some(l=>l.name === "no-homepage-credit"))
        .sort((a,b)=>b.merged_at.localeCompare(a.merged_at))
        .map(p=>({login:p.user.login,number:p.number}));
      render(rows);
      sessionStorage.setItem(cacheKey,JSON.stringify({rows,until:Date.now()+900000}));
    } catch { /* Keep the permanent link to merged contributions. */ }
    finally { clearTimeout(timer); }
  }
  refresh();
})();

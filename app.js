const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const usd = n => n >= 1e6 ? "$" + (n / 1e6).toFixed(n >= 1e8 ? 0 : 2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K" : "$" + Math.round(n || 0);
const num = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");
const age = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? "now" : m < 60 ? Math.round(m) + "m" : m < 2880 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
const buy = c => "https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=" + encodeURIComponent(c.mint);
const pic = c => `${esc([...c.sym].slice(0, 2).join(""))}${/^https:\/\//.test(c.icon) ? `<img src="${esc(c.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" onload="this.parentNode.firstChild.nodeType===3&&this.parentNode.firstChild.remove()">` : ""}`;
const av = c => `<span class="av">${pic(c)}</span>`;
const ARROW = { up: "M2 8.5 6 3l4 5.5", down: "M2 3.5 6 9l4-5.5", flat: "M1.5 6h9" }, WORD = { up: "Growing", down: "Cooling", flat: "Steady" };
const trend = t => `<span class="t ${t.trend}"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARROW[t.trend]}"/></svg>${WORD[t.trend]}</span>`;
const pair = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
let D = null, pick = null, filter = "all";

// Every coin in the theme by launch time and market cap. The original is the one with the orange frame.
function plot(t) {
  const cs = t.coins, now = D.at, o = cs[0], ages = cs.map(c => Math.max(1, (now - c.created) / 6e4)), old = Math.max(...ages) * 1.25;
  const lo = 1e3, hi = Math.max(1e5, ...cs.map(c => c.mcap)) * 1.8, wide = Math.log(old + 6) - Math.log(6);
  const X = c => 100 - (Math.log(Math.max(1, (now - c.created) / 6e4) + 6) - Math.log(6)) / wide * 100, Y = v => 100 - Math.max(0, Math.min(1, Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo))) * 96;
  const gy = [1e4, 1e5, 1e6, 1e7].filter(v => v < hi).map(v => `<div class="g" style="top:${Y(v)}%"><span>${usd(v).replace(/\.0+(?=[KM])/, "")}</span></div>`).join("");
  const gx = [[10, "10m"], [60, "1h"], [360, "6h"], [1440, "1d"], [4320, "3d"]].filter(a => a[0] < old * .8).map(([m, l]) => `<span class="x" style="left:${100 - (Math.log(m + 6) - Math.log(6)) / wide * 100}%">${l} ago</span>`).slice(-4).join("");
  const dots = cs.slice(1).map(c => `<a class="dot ${c.migrated ? "" : "c"}" style="left:${X(c)}%;top:${Y(c.mcap)}%" href="${buy(c)}" target="_blank" rel="noopener" title="${esc(c.name)} · ${usd(c.mcap)} · ${age(c.created)} old" aria-label="Copy ${esc(c.name)}, ${usd(c.mcap)}"></a>`).join("");
  const ox = X(o), oy = Math.max(9, Math.min(90, Y(o.mcap))), left = ox > 42;
  return `<div class="plot" role="img" aria-label="Coins in this theme by launch time and market cap">${gy}${gx}<span class="x" style="left:auto;right:0;transform:none">Now</span>${dots}<span class="dot o" style="left:${ox}%;top:${oy}%">${pic(o)}</span><span class="tag" style="${left ? `right:calc(${100 - ox}% + 30px);text-align:right` : `left:calc(${ox}% + 30px)`};top:${oy}%">${t.sure ? "Original" : "Likely original"}<b class="n">${usd(o.mcap)}</b></span></div>`;
}
function lead() {
  const t = D.themes.find(t => t.id === pick) || D.themes[0], o = t.coins[0]; pick = t.id;
  $("#lead").innerHTML = `<div class="lh"><div><h2>${esc(t.label)}</h2><p>${plural(t.count, "coin")} share this theme. ${t.migrated} migrated, ${t.count - t.migrated} still on the curve.</p></div><dl class="nums">${pair("Vol 1h", usd(t.v1h))}${pair("Vol 24h", usd(t.v24h))}${pair("Trend", trend(t))}</dl></div>${plot(t)}
  <div class="of">${av(o)}<div class="who"><b>${esc(o.name)}</b><span class="mk">${t.sure ? "Original" : "Likely original"}</span></div><dl>${pair("Holders", `<span class="n">${num(o.holders)}</span>`)}${pair("Age", `<span class="n">${age(o.created)}</span>`)}${pair("Status", o.migrated ? "Migrated" : "On the curve")}</dl><a class="buy" href="${buy(o)}" target="_blank" rel="noopener">Buy on Jupiter</a></div>`;
  $$("[data-id]").forEach(b => b.classList.toggle("on", b.dataset.id === pick));
}
function fresh() {
  const l = D.themes.filter(t => t.new1h).sort((a, b) => b.new1h - a.new1h).slice(0, 7);
  $("#newl").innerHTML = l.map(t => `<li><button data-id="${esc(t.id)}">${av(t.coins[0])}<span style="min-width:0"><b>${esc(t.label)}</b><small>${plural(t.count, "coin")} in total</small></span><span class="r"><span class="n">+${t.new1h}</span><small>${trend(t)}</small></span></button></li>`).join("") || `<li class="none" style="padding:18px">No new copies in the last hour.</li>`;
}
function grid() {
  const q = $("#q").value.trim().toLowerCase();
  const l = D.themes.filter(t => (filter === "all" || t.trend === filter) && (!q || t.label.toLowerCase().includes(q) || t.coins.some(c => (c.name + " " + c.sym).toLowerCase().includes(q) || c.mint.toLowerCase() === q)));
  $("#grid").innerHTML = l.map(t => { const o = t.coins[0], cells = [o, ...t.coins.slice(1).sort((a, b) => b.migrated - a.migrated)];
    return `<button class="card" data-id="${esc(t.id)}"><span class="ch"><h3>${esc(t.label)}</h3>${trend(t)}</span><dl class="cv">${pair("Coins", t.count)}${pair("Vol 1h", usd(t.v1h))}${pair("Vol 24h", usd(t.v24h))}</dl><span class="cells" aria-hidden="true">${cells.map((c, i) => `<i class="${i ? c.migrated ? "m" : "c" : "o"}"></i>`).join("")}</span><span class="co">${av(o)}<span class="who"><b>${esc(o.sym)}</b><span class="mk">${t.sure ? "Original" : "Likely original"}</span></span><span class="r"><span class="n">${usd(o.mcap)}</span><small style="display:block">Market cap</small></span></span></button>`; }).join("") || `<p class="none">No theme matches. Try a coin name or paste a CA.</p>`;
}
function paint() {
  const T = D.themes, s = f => T.reduce((n, t) => n + f(t), 0);
  [T.length, num(s(t => t.count)), num(s(t => t.new1h)), usd(s(t => t.v1h))].forEach((v, i) => $$("#stats dd")[i].textContent = v);
  fresh(); grid(); lead();
}
function tick() { if (!D) return; const s = Math.max(0, Math.round((Date.now() - D.at) / 1e3)); $("#live").textContent = s < 90 ? s + "s ago" : age(D.at) + " ago"; $(".live").classList.toggle("off", s > 600); }
async function load() {
  try { const r = await fetch("/api/themes"); if (!r.ok) throw 0; const d = await r.json(); if (d.themes?.length && (!D || d.at > D.at)) { D = d; paint(); } }
  catch { if (!D) { $("#live").textContent = "Retrying"; $("#lead").innerHTML = `<p class="none" style="padding:24px">The data sources are not answering. Trying again in a few seconds.</p>`; } }
  tick(); setTimeout(load, D && Date.now() - D.at < 12e4 ? 30e3 : 8e3);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) { pick = b.dataset.id; lead(); if (scrollY > 200 || innerWidth < 1181) $("#lead").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === f)); D && grid(); } });
$("#q").addEventListener("input", () => D && grid());
setInterval(tick, 1e3); load();

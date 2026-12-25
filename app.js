const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const usd = n => n == null ? "–" : n >= 1e6 ? "$" + (n / 1e6).toFixed(n >= 1e8 ? 0 : 2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K" : "$" + Math.round(n);
const num = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");
const age = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? "now" : m < 60 ? Math.round(m) + "m" : m < 2880 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
const buy = c => "https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=" + encodeURIComponent(c.mint);
const src = c => /^https:\/\//.test(c.icon || "") ? esc(c.icon) : "";
const av = c => `<span class="av">${src(c) ? `<img src="${src(c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith('${esc([...c.sym].slice(0, 2).join("").replace(/[^\p{L}\p{N}]/gu, ""))}')">` : esc([...c.sym].slice(0, 2).join(""))}</span>`;
const wash = c => src(c) ? `<span class="wash" aria-hidden="true"><img src="${src(c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>` : "";
const ARROW = { up: "M2 8.5 6 3l4 5.5", down: "M2 3.5 6 9l4-5.5", flat: "M1.5 6h9" }, WORD = { up: "Heating up", down: "Cooling", flat: "Steady" };
const trend = t => `<span class="t ${t.trend}"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARROW[t.trend]}"/></svg>${WORD[t.trend]}</span>`;
const pair = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
let D = null, pick = null, chosen = false, filter = "all";
const map = ClusterMap($("#map"), id => choose(id));

function side() {
  const t = (chosen && D.themes.find(t => t.id === pick)) || D.themes[0], o = t.coins[0]; pick = t.id; map.pick(pick);
  $("#side").innerHTML = `${wash(o)}<div class="sb"><div class="who">${av(o)}<div><h2>${esc(t.label)}</h2>${trend(t)}</div></div>
  <dl class="big">${pair("Theme volume, 1h", usd(t.v1h))}${pair("Theme volume, 24h", usd(t.v24h))}${pair(t.sure ? "Original’s market cap" : "Likely original’s cap", usd(o.mcap))}${pair("Original’s holders", num(o.holders))}</dl>
  <a class="buy" href="${buy(o)}" target="_blank" rel="noopener">Buy the ${t.sure ? "original" : "likely original"}</a>
  <h3>${t.count - 1} copies<small>${t.migrated - (o.migrated ? 1 : 0)} migrated</small></h3>
  <ol class="cp">${t.coins.slice(1, 13).map(c => `<li><a href="${buy(c)}" target="_blank" rel="noopener">${av(c)}<span style="min-width:0"><b>${esc(c.name)}</b><small>${c.migrated ? "Migrated" : "On the curve"}, ${age(c.created)} old</small></span><span class="r">${usd(c.mcap)}<br><small>${num(c.holders)} holders</small></span></a></li>`).join("")}</ol></div>`;
}
function grid() {
  const q = $("#q").value.trim().toLowerCase();
  const l = D.themes.filter(t => (filter === "all" || t.trend === filter) && (!q || t.label.toLowerCase().includes(q) || t.coins.some(c => (c.name + " " + c.sym).toLowerCase().includes(q) || c.mint.toLowerCase() === q)));
  $("#grid").innerHTML = l.map(t => { const o = t.coins[0], k = t.coins.slice(1).filter(src).slice(0, 6), rest = t.count - 1;
    return `<button class="card" data-id="${esc(t.id)}">${wash(o)}<span class="ct">${av(o)}<span><h3>${esc(t.label)}</h3>${trend(t)}</span></span><dl class="cv">${pair("Volume, 1h", usd(t.v1h))}${pair("Volume, 24h", usd(t.v24h))}${pair(t.sure ? "Original" : "Likely original", usd(o.mcap))}</dl><span class="mini">${k.map(av).join("")}<small${k.length ? "" : ' style="margin:0"'}>${rest} ${rest === 1 ? "copy" : "copies"}${t.new1h ? `, ${Math.min(rest, t.new1h)} new this hour` : ""}</small></span></button>`; }).join("") || `<p class="none">No theme matches. Try a coin name or paste a CA.</p>`;
  if (q && l.length) choose(l[0].id, true);
}
function choose(id, quiet) { pick = id; chosen = true; side(); if (!quiet && innerWidth <= 820) $("#side").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
function paint() {
  const T = D.themes, s = f => T.reduce((n, t) => n + f(t), 0);
  [T.length, num(s(t => t.count)), num(s(t => t.new1h)), usd(s(t => t.v1h))].forEach((v, i) => $$("#stats dd")[i].textContent = v);
  side(); map.set(T); grid();
}
function tick() { if (!D) return; const s = Math.max(0, Math.round((Date.now() - D.at) / 1e3)); $("#live").textContent = s < 90 ? s + "s ago" : age(D.at) + " ago"; $(".live").classList.toggle("off", s > 600); }
const take = d => { if (d.themes?.length && (!D || d.at > D.at)) { D = d; paint(); tick(); } };
async function load() {
  try { const r = await fetch("/api/themes"); if (!r.ok) throw 0; take(await r.json()); }
  catch { if (!D) $("#live").textContent = "Sources not answering, retrying"; }
  setTimeout(load, D && Date.now() - D.at < 12e4 ? 30e3 : 8e3);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) { choose(b.dataset.id); if (innerWidth > 820) scrollTo({ top: 0, behavior: "smooth" }); } const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === f)); D && grid(); } });
$("#q").addEventListener("input", () => D && grid());
// The last saved reading fills the page at once; the live one replaces it as soon as it lands.
fetch("/seed.json").then(r => r.json()).then(take).catch(() => {});
setInterval(tick, 1e3); load();

let D = null, pick = null, chosen = false, filter = "all";
const map = ClusterMap($("#map"), id => choose(id));

function side() {
  const t = (chosen && D.themes.find(t => t.id === pick)) || D.themes[0], o = t.coins[0]; pick = t.id; map.pick(pick);
  $("#side").innerHTML = `${wash(o)}<div class="sb"><div class="who">${av(o)}<div><h2>${esc(t.label)}</h2>${trend(t)}</div></div>
  <dl class="big">${pair("Theme volume, 1h", usd(t.v1h))}${pair("Theme volume, 24h", usd(t.v24h))}${pair(t.sure ? "Original’s market cap" : "Likely original’s cap", usd(o.mcap))}${pair("Original’s holders", num(o.holders))}</dl>
  <a class="buy" href="${buy(o)}" target="_blank" rel="noopener">Buy the ${t.sure ? "original" : "likely original"}</a>
  ${t.rival ? `<p class="note">Another ${esc(o.sym)} has more holders or a bigger market cap, so compare before you buy.</p>` : ""}
  <h3>${copies(t.count - 1)}<small>${t.migrated - (o.migrated ? 1 : 0)} migrated</small></h3>
  <ol class="cp">${t.coins.slice(1, 13).map(c => `<li><a href="${buy(c)}" target="_blank" rel="noopener">${av(c)}<span style="min-width:0"><b>${esc(c.name)}</b><small>${c.migrated ? "Migrated" : "On the curve"}, ${age(c.created)} old</small></span><span class="r">${usd(c.mcap)}<br><small>${num(c.holders)} ${c.holders === 1 ? "holder" : "holders"}</small></span></a></li>`).join("")}</ol><a class="more" href="${themeUrl(t)}">Open the theme</a></div>`;
}
function grid() {
  const q = $("#q").value.trim().toLowerCase();
  const l = D.themes.filter(t => (filter === "all" || t.trend === filter) && (!q || t.label.toLowerCase().includes(q) || t.coins.some(c => (c.name + " " + c.sym).toLowerCase().includes(q) || c.mint.toLowerCase() === q)));
  $("#grid").innerHTML = l.map(t => { const o = t.coins[0], k = t.coins.slice(1).filter(src).slice(0, 6), rest = t.count - 1;
    return `<a class="card" href="${themeUrl(t)}">${wash(o)}<span class="ct">${av(o)}<span><h3>${esc(t.label)}</h3>${trend(t)}</span></span><dl class="cv">${pair("Volume, 1h", usd(t.v1h))}${pair("Volume, 24h", usd(t.v24h))}${pair(t.sure ? "Original" : "Likely original", usd(o.mcap))}</dl><span class="mini">${k.map(av).join("")}<small${k.length ? "" : ' style="margin:0"'}>${copies(rest)}${t.new1h ? `, ${Math.min(rest, t.new1h)} new this hour` : ""}</small></span></a>`; }).join("") || `<p class="none">No theme matches. Try a coin name or paste a CA.</p>`;
  if (q && l.length) choose(l[0].id, true);
}
function choose(id, quiet) { pick = id; chosen = true; side(); if (!quiet && innerWidth <= 820) $("#side").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
function paint() {
  const T = D.themes, s = f => T.reduce((n, t) => n + f(t), 0);
  [T.length, num(s(t => t.count)), num(s(t => t.new1h)), usd(s(t => t.v1h))].forEach((v, i) => $$("#stats dd")[i].textContent = v);
  side(); map.set(T); grid();
}
function tick() { if (D) live(D.at); }
const take = d => { if (d.themes?.length && (!D || d.at > D.at)) { D = d; paint(); tick(); } };
async function load() {
  try { const r = await fetch("/api/themes"); if (!r.ok) throw 0; take(await r.json()); }
  catch { if (!D) $("#live").textContent = "Retrying"; }
  setTimeout(load, D && Date.now() - D.at < 12e4 ? 20e3 : 8e3);
}
document.addEventListener("click", e => { const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; $$("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === f)); D && grid(); } });
$("#q").addEventListener("input", () => D && grid());
setInterval(tick, 1e3); load();

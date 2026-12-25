const id = new URLSearchParams(location.search).get("id") || "";
let T = null, H = [], at = 0, key = "v24h", dir = -1;
const status = c => c.migrated ? "Migrated" : c.curve > 0 ? `<span class="curve"><i style="width:${Math.min(100, c.curve)}%"></i></span>${Math.round(c.curve)}%` : "On the curve";
const mark = i => i ? "Copy" : T.sure ? "Original" : "Likely original";

// Every coin in the theme by launch time and market cap.
function plot() {
  const cs = T.coins.filter(c => c.mcap != null), L = Math.log, old = Math.max(...cs.map(c => (at - c.created) / 6e4), 10) * 1.3, wide = L(old + 6) - L(6), lo = 1e3, hi = Math.max(1e5, ...cs.map(c => c.mcap)) * 2.6;
  const X = m => 97 - (L(Math.max(0, m) + 6) - L(6)) / wide * 97, Y = v => 97 - Math.max(0, L(Math.max(v, lo) / lo) / L(hi / lo)) * 97;
  const gy = [1e4, 1e5, 1e6, 1e7].filter(v => v < hi).map(v => `<div class="g" style="top:${Y(v)}%"><span>${usd(v).replace(/\.0+(?=[KM])/, "")}</span></div>`).join("");
  const gx = [[10, "10m"], [60, "1h"], [360, "6h"], [1440, "1d"], [4320, "3d"]].filter(a => a[0] < old * .85).map(([m, l]) => `<span class="x" style="left:${X(m)}%">${l} ago</span>`).slice(-4).join("");
  return `<div class="plot">${gy}${gx}${cs.map((c, i) => { const o = c.mint === T.original; return `<a class="dot ${o ? "o" + (T.trend === "down" ? " cold" : "") : c.migrated ? "" : "c"}" style="left:${X((at - c.created) / 6e4)}%;top:${Y(c.mcap)}%" href="${buy(c)}" target="_blank" rel="noopener" title="${esc(c.name)}, ${usd(c.mcap)}, ${age(c.created)} old" aria-label="${o ? "Original" : "Copy"}: ${esc(c.name)}, ${usd(c.mcap)}">${av(c)}</a>`; }).join("")}</div>`;
}
function pulse() { // volume per hour since CLUSTER first saw the theme
  if (H.length < 6) return "";
  const m0 = H[0][0], m1 = H.at(-1)[0], top = Math.max(...H.map(p => p[1]), 1), p = H.map(([m, v]) => [(m - m0) / Math.max(1, m1 - m0) * 300, 52 - v / top * 46]), d = "M" + p.map(q => q.map(n => n.toFixed(1)).join(" ")).join("L"), col = T.trend === "down" ? "#8DA2EA" : "#FF8A52";
  return `<div><dt>Hourly volume, last ${m1 - m0 < 90 ? m1 - m0 + " minutes" : Math.round((m1 - m0) / 60) + " hours"}. Peak ${usd(top)}</dt><svg class="pulse" viewBox="0 0 300 56" preserveAspectRatio="none" role="img" aria-label="Hourly volume over time"><path d="${d}L300 56L0 56Z" fill="${col}" opacity=".14"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>`;
}
const COL = [["name", "Coin"], ["mcap", "Market cap"], ["v1h", "Volume, 1h"], ["v24h", "Volume, 24h"], ["holders", "Holders"], ["created", "Age"], ["migrated", "Status"]];
function table() {
  const [o, ...r] = T.coins, val = c => key === "migrated" ? (c.migrated ? 200 : c.curve || 0) : c[key] ?? -1;
  r.sort((a, b) => key === "name" ? dir * a.name.localeCompare(b.name) : dir * (val(a) - val(b)));
  $("#rows").innerHTML = `<table><thead><tr>${COL.map(([k, l]) => `<th${k === key ? ` aria-sort="${dir < 0 ? "descending" : "ascending"}"` : ""}><button data-k="${k}">${l}</button></th>`).join("")}<th></th></tr></thead><tbody>${[o, ...r].map((c, i) => `<tr${i ? "" : ' class="first"'}><td><span class="coin">${av(c)}<span style="min-width:0"><b>${esc(c.name)}</b><small class="badge${i ? "" : " on"}">${mark(i)}</small> <small>${esc(c.sym)}</small></span></span></td><td data-l="Market cap">${usd(c.mcap)}</td><td data-l="Volume, 1h">${usd(c.v1h)}</td><td data-l="Volume, 24h">${usd(c.v24h)}</td><td data-l="Holders">${num(c.holders)}</td><td data-l="Age">${age(c.created)}</td><td data-l="Status">${status(c)}</td><td class="bt"><a class="ghost" href="${buy(c)}" target="_blank" rel="noopener" aria-label="Buy ${esc(c.name)}">Buy</a></td></tr>`).join("")}</tbody></table>`;
}
function paint() {
  const o = T.coins[0], rv = T.rival && T.coins.find(c => c.mint === T.rival); document.title = `${T.label} · CLUSTER`;
  $("#theme").innerHTML = `<a class="back" href="/">Back to the map</a>
  <section class="hero"><div class="who">${av(o)}<div><h1>${esc(T.label)}</h1>${trend(T)}</div></div><dl>${pair("Volume, 1h", usd(T.v1h))}${pair("Volume, 24h", usd(T.v24h))}${pair("Coins", T.count)}${pair("Migrated", T.migrated)}${pair("New, 1h", T.new1h)}</dl></section>
  <div class="duo"><section class="box"><h2>Every launch in the theme</h2><p>Newest to the right, biggest at the top. Faded coins are still on the curve.</p>${plot()}</section>
  <section class="box orig">${wash(o)}<div class="who" style="position:relative">${av(o)}<div style="min-width:0"><h2>${esc(o.name)}</h2><span class="tag">${mark(0)}</span></div></div>
  <dl class="big" style="position:relative">${pair("Market cap", usd(o.mcap))}${pair("Holders", num(o.holders))}${pair("Age", age(o.created))}${pair("Volume, 24h", usd(o.v24h))}</dl>${pulse()}
  ${rv ? `<p class="note" style="margin:0">Close call: ${esc(rv.name)} ${short(rv.mint)} has ${num(rv.holders)} holders and a ${usd(rv.mcap)} market cap. Compare before you buy.</p>` : ""}
  <div class="row"><button class="ghost" data-copy="${esc(o.mint)}">Copy CA</button>${web(o.x) ? `<a class="ghost" href="${web(o.x)}" target="_blank" rel="noopener nofollow">X</a>` : ""}${web(o.web) ? `<a class="ghost" href="${web(o.web)}" target="_blank" rel="noopener nofollow">Website</a>` : ""}</div>
  <a class="buy" href="${buy(o)}" target="_blank" rel="noopener">Buy the ${T.sure ? "original" : "likely original"}</a></section></div>
  <section id="rows"></section>`;
  table();
}
async function load() {
  try {
    const r = await fetch("/api/themes?id=" + encodeURIComponent(id)); if (!r.ok) throw 0; const d = await r.json();
    if (d.theme && d.at > at) { T = d.theme; H = d.history; at = d.at; paint(); }
    else if (!d.theme && !T) $("#theme").innerHTML = `<a class="back" href="/">Back to the map</a><h1 style="font-size:36px">This theme has gone quiet</h1><p class="none">It is no longer trading enough to be tracked. The map shows what is moving now.</p>`;
  } catch { if (!T) $("#live").textContent = "Retrying"; }
  setTimeout(load, T ? 20e3 : 8e3);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) { dir = b.dataset.k === key ? -dir : b.dataset.k === "name" ? 1 : -1; key = b.dataset.k; table(); } });
setInterval(() => at && live(at), 1e3); load();

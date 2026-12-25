// Turns a flat coin list into themes. Prefers few, certain themes over many loose ones.
export const STOP = new Set(("the a an of and or to in on for with by at is it its this that my your our we you i me he she his her they be are was not no yes all one just new get go got from out up will can do dont im " +
  "coin coins token tokens meme memes memecoin crypto sol solana pump pumpfun fun bonk bags official real og cto community inu cat dog frog pepe wif hat baby mini big little super mega king god lord mr dr first last next best good bad world " +
  "ai agent bot app xyz com io net www http https usd usdc btc eth bitcoin ethereum finance capital protocol labs network dao swap trade trader trading market money cash rich moon launch launched live day time man boy girl guy american america china chinese usa " +
  "stock tokenized share shares inc corp test asd merry happy bull bear wolf monkey star classic pulse echo luna neon digital wrapped engine play framework multiplayer brain rail").split(" "));
export const norm = s => (s || "").normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f$]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const words = s => norm(s).split(" ").filter(w => w.length > 3 && !STOP.has(w) && !/^\d{1,3}$/.test(w));
const squash = s => norm(s).replace(/ /g, "");
const img = u => { const m = /(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,})/.exec(u || ""); return m ? m[1] : ""; };
const H = 36e5, sum = (a, f) => a.reduce((n, c) => n + (f(c) || 0), 0);
const hasX = c => /(?:x|twitter)\.com\//i.test(c.x), hasWeb = c => !!c.web && !/(?:x|twitter|t|tiktok|instagram|youtube|reddit)\.(?:com|me)/i.test(c.web);

// Most holders, earliest launch, own site and X, most traded. Holders weigh most: they are the hardest to fake cheaply.
export function rankOriginal(coins) {
  const top = f => Math.max(1, ...coins.map(c => f(c) || 0)), mh = top(c => c.holders), mv = top(c => c.v24h), byAge = [...coins].sort((a, b) => a.created - b.created);
  return coins.map(c => ({ c, s: 0.44 * Math.sqrt((c.holders || 0) / mh) + 0.24 * (1 - byAge.indexOf(c) / Math.max(1, coins.length - 1)) + 0.1 * Math.sqrt((c.v24h || 0) / mv) + (hasWeb(c) ? 0.1 : 0) + (hasX(c) ? 0.07 : 0) + (c.migrated ? 0.05 : 0) - (c.mcap == null || c.mcap < 2000 ? 0.25 : 0) }))
    .sort((a, b) => b.s - a.s);
}
const RUDE = /nigg|faggot|retard|\brape|hitler|\bkkk\b|pedo|\bcunt/i;

// A few holders cannot carry a nine-figure market cap: those prices come from a near-empty pool.
const fakeCap = c => c.mcap > 5e5 && c.holders != null && c.mcap / Math.max(1, c.holders) > 2e4;

export function group(coins, now = Date.now(), min = 3) {
  coins = coins.map(c => fakeCap(c) ? { ...c, mcap: null } : c);
  const live = coins.filter(c => c.name && c.sym && !RUDE.test(c.name + " " + c.sym)), buckets = new Map();
  const put = (k, kind, label, c) => { if (!k || k.length < 3) return; const id = kind + ":" + k; let b = buckets.get(id); if (!b) buckets.set(id, b = { kind, key: k, set: new Set(), labels: new Map() }); b.set.add(c); b.labels.set(label, (b.labels.get(label) || 0) + 1 + Math.log10(1 + (c.holders || 0))); };
  for (const c of live) {
    const n = squash(c.name), s = squash(c.sym);
    if (!STOP.has(n)) put(n, "name", c.name, c);
    if (!STOP.has(s)) put(s, "ticker", c.name, c);
    const w = words(c.name); new Set(w).forEach(x => put(x, "word", x, c));
    for (let i = 0; i + 1 < w.length; i++) put(w[i] + w[i + 1], "name", w[i] + " " + w[i + 1], c);
    put(img(c.icon), "image", c.name, c);
  }
  // Word themes need more evidence than exact names, because a shared word can be chance.
  const list = [...buckets.values()].filter(b => b.set.size >= (b.kind === "word" ? min + 1 : min));
  const weight = { name: 1.25, image: 1.2, ticker: 1.1, word: 1 };
  list.sort((a, b) => b.set.size * weight[b.kind] - a.set.size * weight[a.kind]);
  const themes = [], home = new Map();
  for (const b of list) {
    const free = [...b.set].filter(c => !home.has(c)), taken = new Map();
    b.set.forEach(c => { const t = home.get(c); if (t) taken.set(t, (taken.get(t) || 0) + 1); });
    const top = [...taken].sort((x, y) => y[1] - x[1])[0];
    if (top && top[1] / b.set.size >= 0.4) { if (b.kind !== "word") free.forEach(c => { top[0].coins.push(c); home.set(c, top[0]); }); continue; }
    if (free.length < (b.kind === "word" ? min + 1 : min)) continue;
    const t = { kind: b.kind, key: b.key, coins: free, labels: b.labels }; free.forEach(c => home.set(c, t)); themes.push(t);
  }
  return themes.map(t => shape(t, now)).filter(t => t.v1h > 500 && (t.v24h > 25000 || t.v1h > 5000)).sort((a, b) => b.v1h - a.v1h || b.v24h - a.v24h);
}

function shape(t, now) {
  const rank = rankOriginal(t.coins), o = rank[0].c, known = t.coins.filter(c => c.holders != null).length, sure = o.holders >= 200 && known >= Math.min(3, t.coins.length) && rank[0].s - (rank[1]?.s ?? 0) > 0.1;
  // A copy with clearly more holders, or a far bigger market cap, means the call is open.
  const rival = t.coins.filter(c => c !== o && c.holders >= 100 && ((c.holders > o.holders * 1.1 && (c.mcap || 0) > (o.mcap || 0) * 0.25) || (c.mcap || 0) > (o.mcap || 0) * 2)).sort((a, b) => b.holders - a.holders)[0];
  const v1h = sum(t.coins, c => c.v1h), v6h = sum(t.coins, c => c.v6h), v24h = sum(t.coins, c => c.v24h);
  const born = (a, b) => t.coins.filter(c => now - c.created >= a * H && now - c.created < b * H).length;
  const new1h = born(0, 1), prev = born(1, 6) / 5, age = Math.min(6, Math.max(1, (now - Math.min(...t.coins.map(c => c.created))) / H));
  const pace = v6h > 0 ? v1h / (v6h / age) : 0; // this hour against the average hour of the last six
  const trend = pace >= 1.15 || (pace >= 0.85 && new1h >= 3 && new1h > prev * 1.5) ? "up" : pace < 0.85 ? "down" : "flat";
  // A shared word is named after its original when that name is itself copied, otherwise after the word.
  const twin = t.coins.filter(c => squash(c.name) === squash(o.name)).length > 1;
  const label = t.kind === "word" ? (twin ? o.name : t.key[0].toUpperCase() + t.key.slice(1)) : [...t.labels].sort((a, b) => b[1] - a[1])[0][0];
  const coins = [o, ...t.coins.filter(c => c !== o).sort((a, b) => b.v24h - a.v24h || b.mcap - a.mcap)];
  return { id: t.key.replace(/ /g, "-"), kind: t.kind, label, count: coins.length, migrated: coins.filter(c => c.migrated).length, v1h, v6h, v24h, pace, trend, new1h, new24h: born(0, 24), sure: sure && !rival, rival: rival?.mint || null, original: o.mint, coins };
}

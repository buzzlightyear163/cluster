import { collect } from "./collect.js";
import { group } from "./group.js";
import { read, write } from "./store.js";
const F = ["mint", "name", "sym", "icon", "x", "web", "pad", "created", "migrated", "curve", "holders", "mcap", "v1h", "v24h"];
const slim = c => Object.fromEntries(F.map(k => [k, typeof c[k] === "number" ? Math.round(c[k]) : c[k]]));
export const pack = d => ({ at: d.at, scanned: d.coins.length, themes: group(d.coins, d.at).slice(0, 48).map(t => ({ ...t, coins: t.coins.slice(0, 80).map(slim) })) });

// One point per theme every ten minutes, for a day: when, volume in the hour before, number of coins.
export function remember(old, p) {
  const h = {}, m = Math.round(p.at / 6e4);
  for (const [id, pts] of Object.entries(old || {})) { const keep = pts.filter(x => m - x[0] <= 1440); if (keep.length && m - keep.at(-1)[0] < 360) h[id] = keep; }
  for (const t of p.themes) { const l = h[t.id] ||= [], pt = [m, Math.round(t.v1h), t.count]; if (l.length > 1 && l.at(-1)[0] - l.at(-2)[0] < 10) l[l.length - 1] = pt; else l.push(pt); }
  return h;
}
export async function refresh() {
  const state = await read("state.json") || {};
  if (state.at && Date.now() - state.at < 45e3) return { skipped: true };
  const d = await collect(state), p = pack(d);
  if (d.log.length) console.warn(d.log.length, d.log.slice(0, 8).join("\n"));
  if (!p.themes.length) return { themes: 0, log: d.log.length };
  const history = remember(state.history, p);
  await Promise.all([write("themes.json", p), write("history.json", history), write("state.json", { ...d.state, history })]);
  return { data: p, themes: p.themes.length, scanned: p.scanned, missed: d.log.length, ms: Date.now() - d.at };
}

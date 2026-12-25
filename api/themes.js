import { collect } from "../lib/collect.js";
import { group } from "../lib/group.js";
const F = ["mint", "name", "sym", "icon", "x", "web", "pad", "created", "migrated", "curve", "holders", "mcap", "v1h", "v24h"];
const slim = c => Object.fromEntries(F.map(k => [k, typeof c[k] === "number" && k !== "curve" ? Math.round(c[k]) : c[k]]));
export const pack = d => ({ at: d.at, scanned: d.coins.length, themes: group(d.coins, d.at).slice(0, 48).map(t => ({ ...t, coins: t.coins.slice(0, 60).map(slim) })) });
let last = null;
export default async (req, res) => {
  try {
    const d = await collect();
    if (d.coins.length) { const p = pack(d); if (p.themes.length) last = p; }
    if (d.log.length) console.warn(d.log.slice(0, 12).join("\n"));
  } catch (e) { console.error(e); }
  if (!last) { res.setHeader("Cache-Control", "no-store"); return res.status(503).json({ error: "The sources are not answering" }); }
  // Every visitor gets the cached answer at once while the next one is worked out.
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=86400");
  res.json(last);
};

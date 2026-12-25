import { collect } from "../lib/collect.js";
const KEEP = ["mint", "name", "sym", "icon", "x", "web", "pad", "created", "migrated", "curve", "holders", "mcap", "v1h", "v6h", "v24h"];
export default async (q, r) => { const t = Date.now(), d = await collect(); r.setHeader("Cache-Control", "no-store"); r.json({ ms: Date.now() - t, at: d.at, log: d.log, queries: d.queries, keep: KEEP, rows: d.coins.map(c => KEEP.map(k => typeof c[k] === "number" ? Math.round(c[k]) : typeof c[k] === "string" ? c[k].slice(0, 140) : c[k])) }); };

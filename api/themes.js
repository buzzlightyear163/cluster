import { read } from "../lib/store.js";
import { refresh } from "../lib/refresh.js";
import { norm } from "../lib/group.js";
const key = s => norm(s).replace(/ /g, "");
// All themes, or one theme with its history when ?id= is given.
export default async (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id.slice(0, 80) : "";
  let d = await read("themes.json");
  if (!d && !id) d = (await refresh().catch(e => { console.error(e); return {}; })).data;
  if (!d) { res.setHeader("Cache-Control", "no-store"); return res.status(503).json({ error: "The sources are not answering" }); }
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=15, stale-while-revalidate=60");
  if (!id) return res.json(d);
  // A theme can switch between its name and its ticker as key, so an old link is matched on its coins.
  const want = key(id), hits = t => t.coins.filter(c => key(c.name) === want || key(c.sym) === want).length;
  const theme = d.themes.find(t => t.id === id) || (want && [...d.themes].sort((a, b) => hits(b) - hits(a)).find(t => hits(t) > 0)), h = theme && await read("history.json");
  res.json({ at: d.at, theme: theme || null, history: h?.[theme?.id] || h?.[id] || [] });
};

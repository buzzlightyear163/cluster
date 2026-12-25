import { read } from "../lib/store.js";
import { refresh } from "../lib/refresh.js";
// All themes, or one theme with its history when ?id= is given.
export default async (req, res) => {
  const id = typeof req.query.id === "string" ? req.query.id.slice(0, 80) : "";
  let d = await read("themes.json");
  if (!d && !id) d = (await refresh().catch(e => { console.error(e); return {}; })).data;
  if (!d) { res.setHeader("Cache-Control", "no-store"); return res.status(503).json({ error: "The sources are not answering" }); }
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=15, stale-while-revalidate=60");
  if (!id) return res.json(d);
  const theme = d.themes.find(t => t.id === id), h = theme && await read("history.json");
  res.json({ at: d.at, theme: theme || null, history: h?.[id] || [] });
};

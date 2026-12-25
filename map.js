// The cluster map: one cluster per theme, the original in the middle, its copies in rings around it.
window.ClusterMap = (cv, onPick) => {
  const g = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let W = 0, H = 0, dpr = 1, nodes = [], sel = null, hover = null, raf = 0, seen = true, themes = [];
  const pics = new Map();
  const pic = c => { if (!/^https:\/\//.test(c.icon || "")) return null; let p = pics.get(c.icon); if (!p) { p = { ok: false, img: new Image(), t: 0 }; p.img.referrerPolicy = "no-referrer"; p.img.onload = () => { p.tile = thumb(p.img); p.ok = true; p.t = performance.now(); if (still) draw(); }; p.img.src = c.icon; pics.set(c.icon, p); } return p.ok ? p : null; };
  const thumb = im => { const s = 192, c = document.createElement("canvas"), x = c.getContext("2d"), k = Math.max(s / im.naturalWidth, s / im.naturalHeight) || 1; c.width = c.height = s; x.imageSmoothingQuality = "high"; x.drawImage(im, (s - im.naturalWidth * k) / 2, (s - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); return c; };
  const glow = rgb => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 256; const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, .85], [.22, .5], [.5, .17], [.78, .04], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(${rgb},${a})`)); x.fillStyle = r; x.fillRect(0, 0, 256, 256); return c; };
  const G = { up: glow("255,100,36"), down: glow("84,112,255"), flat: glow("126,112,190") }, C = { up: "255,150,96", down: "146,166,255", flat: "190,188,220" };
  const rr = (x, y, s, r) => { g.beginPath(); g.roundRect(x - s / 2, y - s / 2, s, s, r); };

  const title = (t, R) => { const max = Math.max(11, Math.round(R / (R > 60 ? 4.2 : 3.2))); return t.label.length > max ? t.label.slice(0, max - 1).trim() + "…" : t.label; };
  // Does the name under cluster o run into a circle at x, y?
  const under = (o, x, y, R) => { const dx = Math.max(0, Math.abs(x - o.x) - o.hw), top = o.y + o.R, dy = y < top ? top - y : Math.max(0, y - top - o.lab); return Math.hypot(dx, dy) < R + 7; };
  function area() { // the free part of the stage, clear of the headline and the side panel
    if (innerWidth <= 820) return { x: 8, y: 14, w: W - 16, h: H - 26 };
    const side = document.getElementById("side").getBoundingClientRect().width + 28;
    return { x: 24, y: 96, w: W - side - 60, h: H - 96 - 92 };
  }
  function layout() {
    const a = area(), small = innerWidth <= 820, list = themes.slice(0, small ? 11 : 17), asp = Math.max(.7, Math.min(1.9, a.w / a.h));
    const block = small ? null : { x: a.x, y: a.y - 20, w: Math.min(560, W * .37), h: Math.max(110, W * .098) };
    const size = t => Math.pow(Math.max(3e3, t.v1h), .3) * (.8 + Math.min(.5, t.count / 90));
    let k = Math.sqrt(a.w * a.h * .66 / list.reduce((n, t) => n + size(t) ** 2 * Math.PI, 0)), out;
    const cx = a.x + a.w * (small ? .5 : .54), cy = a.y + a.h * .5;
    for (let tries = 0; tries < 40; tries++, k *= .955) {
      out = [];
      for (const t of list) {
        const R = Math.max(small ? 21 : 27, size(t) * k), lab = R > 38 ? (R > 60 ? 50 : 40) : 26, hw = title(t, R).length * (R > 60 ? 4.9 : 3.9) + 5; let hit = null;
        for (let i = 0; i < 2600 && !hit; i++) {
          const d = Math.sqrt(i) * 11, an = i * 2.39996 + 1.9, x = cx + Math.cos(an) * d * asp ** .5, y = cy + Math.sin(an) * d / asp ** .5;
          const mw = Math.max(R, hw); if (x - mw < a.x || x + mw > a.x + a.w || y - R < a.y - (small ? 0 : 20) || y + R + lab > a.y + a.h) continue;
          if (block && x - R < block.x + block.w && y - R < block.y + block.h) continue;
          if (out.every(o => Math.hypot(o.x - x, o.y - y) > o.R + R + 14 && !under(o, x, y, R) && !under({ x, y, R, lab, hw }, o.x, o.y, o.R) && !(Math.abs(o.x - x) < o.hw + hw + 6 && Math.abs(o.y + o.R + o.lab / 2 - y - R - lab / 2) < (o.lab + lab) / 2))) hit = { x, y };
        }
        if (!hit) break; out.push({ t, R, lab, hw, ...hit });
      }
      if (out.length === list.length) break;
    }
    const old = new Map(nodes.map(n => [n.t.id, n]));
    nodes = out.map((n, i) => {
      const { R, t } = n, cs = t.coins.slice(1); let d = R * .34, rings;
      for (; d > 2.6; d *= .94) { rings = []; let left = cs.length; for (let q = R * .5 + d * .62; q <= R - d * .4 && left > 0; q += d * 1.18) { const m = Math.min(left, Math.floor(2 * Math.PI * q / (d * 1.2))); rings.push({ q, m }); left -= m; } if (left <= 0) break; }
      let at = 0; n.kids = (rings || []).flatMap((r, ri) => Array.from({ length: r.m }, (_, j) => ({ c: cs[at++], q: r.q, a: j / r.m * Math.PI * 2 + ri * .7, w: (ri % 2 ? -1 : 1) * (.05 + .04 / (ri + 1)) }))).filter(k => k.c);
      const o = old.get(t.id); return { ...n, d, seed: i * 1.7, px: o?.px ?? cx, py: o?.py ?? cy, pr: o?.pr ?? 0, born: o?.born ?? performance.now() + i * 45 };
    });
  }
  function tile(c, x, y, s, rgb, big, now) {
    const p = (big || s >= 9) && pic(c), r = s * .27;
    rr(x, y, s, r);
    if (p) { g.save(); g.clip(); g.globalAlpha *= big ? 1 : c.migrated ? 1 : .62; g.drawImage(p.tile, x - s / 2, y - s / 2, s, s); g.restore(); }
    else { g.fillStyle = big ? "#25273d" : c.migrated ? `rgba(${rgb},.95)` : `rgba(${rgb},.3)`; g.fill(); if (big) { g.fillStyle = "#c9cbe0"; g.font = `600 ${s * .3}px Disp,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText([...c.sym].slice(0, 2).join("").toUpperCase(), x, y); } }
  }
  function draw(now = performance.now()) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const T = still ? 0 : now / 1e3;
    for (const n of nodes) { const e = still ? 1 : .09, k = now > n.born || still ? 1 : 0; n.px += (n.x - n.px) * e * k; n.py += (n.y - n.py) * e * k; n.pr += ((k ? 1 : 0) - n.pr) * (still ? 1 : .07); }
    const focus = hover || null, pos = n => [n.px + (still ? 0 : Math.sin(T * .35 + n.seed) * 3), n.py + (still ? 0 : Math.cos(T * .3 + n.seed * 1.3) * 3)];
    g.globalCompositeOperation = "lighter";
    for (const n of nodes) { const [x, y] = pos(n), heat = n.t.trend === "flat" ? .4 : Math.min(1, .5 + Math.abs(Math.log2(Math.max(.2, Math.min(5, n.t.pace || .2)))) * .24), s = n.R * (n.t.trend === "up" ? 4.1 : 3.5) * n.pr * (1 + (still ? 0 : Math.sin(T * .9 + n.seed) * .035)); g.globalAlpha = heat * (focus && focus !== n ? .3 : .8); g.drawImage(G[n.t.trend], x - s / 2, y - s / 2, s, s); }
    g.globalCompositeOperation = "source-over";
    for (const n of nodes) {
      const [x, y] = pos(n), rgb = C[n.t.trend], on = sel === n.t.id, al = (focus && focus !== n ? .35 : 1) * n.pr, R = n.R * n.pr; g.globalAlpha = al;
      if (on || hover === n) { g.beginPath(); g.arc(x, y, R + 6, 0, 7); g.strokeStyle = on ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.stroke(); }
      g.strokeStyle = `rgba(${rgb},.13)`; g.lineWidth = 1; g.beginPath();
      const ks = n.kids.map(k => { const a = k.a + T * k.w; return [k, x + Math.cos(a) * k.q * n.pr, y + Math.sin(a) * k.q * n.pr]; });
      for (const [, kx, ky] of ks) { g.moveTo(x, y); g.lineTo(kx, ky); } g.stroke();
      for (const [k, kx, ky] of ks) { tile(k.c, kx, ky, n.d * n.pr, rgb, false, now); if (!still && Date.now() - k.c.created < 9e5) { const p = (T * .5 + k.a) % 1; g.globalAlpha = al * (1 - p) * .8; rr(kx, ky, n.d * (1 + p * 1.3), n.d * .3 * (1 + p)); g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke(); g.globalAlpha = al; } }
      const s = R * .84; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 18 * dpr; rr(x, y, s, s * .27); g.fillStyle = "#1b1d30"; g.fill(); g.shadowBlur = 0;
      tile(n.t.coins[0], x, y, s, rgb, true, now); rr(x, y, s, s * .27); g.strokeStyle = "rgba(255,255,255,.42)"; g.lineWidth = Math.max(1.2, s * .022); g.stroke();
      const big = n.R > 60; g.textAlign = "center"; g.textBaseline = "top"; g.shadowColor = "#07070E"; g.shadowBlur = 8 * dpr;
      g.fillStyle = "#F1F1FA"; g.font = `500 ${big ? 17 : 13}px Disp,sans-serif`; g.fillText(title(n.t, n.R), x, y + R + (big ? 9 : 7));
      if (n.R > 38) { g.fillStyle = `rgba(${rgb},1)`; g.font = `500 ${big ? 14 : 12}px Sans,sans-serif`; g.fillText(usd(n.t.v1h), x, y + R + (big ? 29 : 22)); } g.shadowBlur = 0;
    }
    g.globalAlpha = 1;
  }
  const loop = now => { draw(now); raf = seen && !still ? requestAnimationFrame(loop) : 0; };
  function size() { const b = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; if (themes.length) { layout(); if (still) draw(); } }
  const find = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return nodes.find(n => Math.hypot(n.px - x, n.py - y) < n.R + 8) || null; };
  cv.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { hover = find(e); cv.style.cursor = hover ? "pointer" : "default"; if (still) draw(); } });
  cv.addEventListener("pointerleave", () => { hover = null; });
  cv.addEventListener("click", e => { const n = find(e); if (n) onPick(n.t.id); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !still) raf = requestAnimationFrame(loop); }).observe(cv);
  let rt, lw = 0; addEventListener("resize", () => { if (innerWidth === lw && innerWidth <= 820) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(size, 120); }); lw = innerWidth;
  document.fonts?.ready.then(() => still && draw());
  return { set(t) { themes = t; size(); }, pick(id) { sel = id; if (still) draw(); } };
};

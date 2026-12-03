/* Skiltgenerator – geometri og eksport (STL / 3MF / STEP).
   Fungerer i nettleser og i Node (for testing). Enheter: mm. */
(function (root) {
'use strict';
const CL = root.ClipperLib || (typeof require !== 'undefined' && require('./lib/clipper.js'));
const QR = root.qrcode || (typeof require !== 'undefined' && (root.qrcode = require('./lib/qrcode.js')));
const EC = root.earcut || (typeof require !== 'undefined' && require('./lib/earcut.min.js'));
const earcut = EC.default || EC;
const S = 1000;              // Clipper-skala: 1 enhet = 1 µm
const ARC_TOL = 0.02 * S;

// ---------- Clipper-hjelpere ----------
function offset(paths, d, join) {
  if (!paths.length) return [];
  const co = new CL.ClipperOffset(2, ARC_TOL);
  co.AddPaths(paths, join === 'miter' ? CL.JoinType.jtMiter : CL.JoinType.jtRound, CL.EndType.etClosedPolygon);
  const out = new CL.Paths(); co.Execute(out, d * S); return out;
}
function bool(type, a, b) {
  const c = new CL.Clipper();
  if (a.length) c.AddPaths(a, CL.PolyType.ptSubject, true);
  if (b && b.length) c.AddPaths(b, CL.PolyType.ptClip, true);
  const out = new CL.Paths();
  const t = { union: CL.ClipType.ctUnion, diff: CL.ClipType.ctDifference, inter: CL.ClipType.ctIntersection }[type];
  c.Execute(t, out, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero); return out;
}
const union = (a, b) => bool('union', a, b || []);
const diff = (a, b) => bool('diff', a, b);
function unionEvenOdd(paths) {
  const c = new CL.Clipper(); c.AddPaths(paths, CL.PolyType.ptSubject, true);
  const out = new CL.Paths(); c.Execute(CL.ClipType.ctUnion, out, CL.PolyFillType.pftEvenOdd, CL.PolyFillType.pftEvenOdd); return out;
}
function clean(paths) { return CL.Clipper.CleanPolygons(paths, 0.01 * S).filter(p => p.length >= 3); }
function bounds(paths) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of paths) for (const q of p) { if (q.X < x0) x0 = q.X; if (q.X > x1) x1 = q.X; if (q.Y < y0) y0 = q.Y; if (q.Y > y1) y1 = q.Y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
function move(paths, dx, dy) { return paths.map(p => p.map(q => ({ X: q.X + dx, Y: q.Y + dy }))); }
function scalePaths(paths, k) { return paths.map(p => p.map(q => ({ X: Math.round(q.X * k), Y: Math.round(q.Y * k) }))); }
function area(p) { return CL.Clipper.Area(p); }
// Polygoner med hull: [{outer:[...], holes:[[...]...]}]  (outer CCW, hull CW)
function toPolys(paths) {
  const c = new CL.Clipper(); c.AddPaths(paths, CL.PolyType.ptSubject, true);
  const tree = new CL.PolyTree();
  c.Execute(CL.ClipType.ctUnion, tree, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
  const res = [];
  (function walk(node) {
    for (const ch of node.Childs()) {         // ytre konturer
      const outer = ch.Contour(); if (!CL.Clipper.Orientation(outer)) outer.reverse();
      const holes = [];
      for (const h of ch.Childs()) { const hc = h.Contour(); if (CL.Clipper.Orientation(hc)) hc.reverse(); holes.push(hc); walk(h); }
      res.push({ outer: stripCollinear(outer), holes: holes.map(stripCollinear).filter(h => h.length >= 3) });
    }
  })(tree);
  return res;
}
// fjerner punkter som ligger nøyaktig på linje (earcut gjør det samme – ellers blir ikke vegger og topp like)
function stripCollinear(r) {
  let pts = r.slice(), changed = true;
  while (changed && pts.length > 3) {
    changed = false; const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      if ((b.X === a.X && b.Y === a.Y) || (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X) === 0) { changed = true; continue; }
      out.push(b);
    }
    pts = out;
  }
  return pts;
}
function polysToPaths(polys) { const r = []; for (const p of polys) { r.push(p.outer); for (const h of p.holes) r.push(h); } return r; }
function circle(cx, cy, r, n) { n = n || 48; const p = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; p.push({ X: Math.round((cx + r * Math.cos(a)) * S), Y: Math.round((cy + r * Math.sin(a)) * S) }); } return p; }
function rect(x0, y0, x1, y1) { return [{ X: x0, Y: y0 }, { X: x1, Y: y0 }, { X: x1, Y: y1 }, { X: x0, Y: y1 }]; }
function pointIn(pt, paths) { let inside = 0; for (const p of paths) { const r = CL.Clipper.PointInPolygon(pt, p); if (r !== 0) inside += CL.Clipper.Orientation(p) ? 1 : -1; } return inside > 0; }

// ---------- Tekst → konturer ----------
function flattenPath(cmds, tol) {
  const paths = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
  const push = (px, py) => cur.push({ X: Math.round(px * S), Y: Math.round(-py * S) }); // y opp
  for (const c of cmds) {
    if (c.type === 'M') { if (cur && cur.length > 2) paths.push(cur); cur = []; x = sx = c.x; y = sy = c.y; push(x, y); }
    else if (c.type === 'L') { x = c.x; y = c.y; push(x, y); }
    else if (c.type === 'Q') {
      const L = Math.hypot(c.x1 - x, c.y1 - y) + Math.hypot(c.x - c.x1, c.y - c.y1); const n = Math.max(2, Math.ceil(L / tol));
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; push(u * u * x + 2 * u * t * c.x1 + t * t * c.x, u * u * y + 2 * u * t * c.y1 + t * t * c.y); }
      x = c.x; y = c.y;
    } else if (c.type === 'C') {
      const L = Math.hypot(c.x1 - x, c.y1 - y) + Math.hypot(c.x2 - c.x1, c.y2 - c.y1) + Math.hypot(c.x - c.x2, c.y - c.y2); const n = Math.max(3, Math.ceil(L / tol));
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; push(u * u * u * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y); }
      x = c.x; y = c.y;
    } else if (c.type === 'Z') { if (cur && cur.length > 2) paths.push(cur); cur = null; x = sx; y = sy; }
  }
  if (cur && cur.length > 2) paths.push(cur);
  return paths;
}
// Lager én linje tekst i mm med gitt skriftstørrelse; returnerer Clipper-paths (y opp, grunnlinje y=0)
function lineGeometry(font, text, size, spacing, fallback) {
  const glyphs = font.stringToGlyphs(text, { features: { liga: false, rlig: false } }); const k = size / font.unitsPerEm;   // uten ligaturer/svungne haler (f.eks. Pricedown «A»), én glyf per tegn
  const chars = Array.from(text);
  let x = 0; const all = [];
  for (let i = 0; i < glyphs.length; i++) {
    let g = glyphs[i], f = font, kk = k;
    // tegn som mangler i fonten (f.eks. kyrillisk) hentes fra reservefonten
    if ((!g || g.index === 0) && fallback && chars[i] && chars[i].trim()) { const fg = fallback.charToGlyph(chars[i]); if (fg && fg.index !== 0) { g = fg; f = fallback; kk = size / fallback.unitsPerEm; } }
    const p = g.getPath(x, 0, f === font ? size : size * (capHeight(font, 1) / capHeight(fallback, 1)));
    for (const q of flattenPath(p.commands, 0.15)) all.push(q);
    x += (g.advanceWidth || 0) * (f === font ? kk : kk * capHeight(font, 1) / capHeight(fallback, 1)) + spacing * size;
    if (f === font && i < glyphs.length - 1 && font.getKerningValue && glyphs[i + 1]) x += font.getKerningValue(g, glyphs[i + 1]) * k;
  }
  return all.length ? union(all) : [];
}
function capHeight(font, size) {
  const os2 = font.tables && font.tables.os2;
  if (os2 && os2.sCapHeight) return os2.sCapHeight / font.unitsPerEm * size;
  const g = font.charToGlyph('H'); const bb = g.getBoundingBox(); return (bb.y2 || font.unitsPerEm * 0.7) / font.unitsPerEm * size;
}
function textGeometry(font, lines, opt) {
  // først i størrelse 10 mm, så skaleres hele blokken
  const size = 10, cap = capHeight(font, size), step = cap * opt.lineSpacing;
  const ls = lines.map(t => lineGeometry(font, t, size, opt.letterSpacing || 0, opt.fallback));
  const widths = ls.map(p => p.length ? bounds(p).w : 0); const maxW = Math.max(1, ...widths);
  let out = [];
  ls.forEach((p, i) => {
    if (!p.length) return; const b = bounds(p);
    let dx = -b.x0 - b.w / 2;                                     // sentrert
    if (opt.align === 'left') dx = -b.x0 - maxW / 2; else if (opt.align === 'right') dx = -b.x0 + maxW / 2 - b.w;
    out = out.concat(move(p, Math.round(dx), Math.round(-i * step * S)));
  });
  return { paths: union(out), capMm: cap };
}

// ---------- Bilde (PNG) → konturer (marching squares) ----------
// mask: Uint8Array w*h (1 = mørk). Returnerer paths i piksel-koordinater (y opp), even-odd.
function traceMask(mask, w, h) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? mask[y * w + x] : 0;
  // kanter mellom piksler, orienterte slik at mørkt er til venstre
  const next = new Map(); const key = (x, y) => x + ',' + y;
  const addEdge = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1]); };
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    const a = at(x, y - 1), b = at(x, y);           // horisontal kant ved y, mellom piksel over og under
    if (x < w && a !== b) { if (b) addEdge(x, y, x + 1, y); else addEdge(x + 1, y, x, y); }
    const c = at(x - 1, y), d = at(x, y);           // vertikal kant ved x
    if (y < h && c !== d) { if (d) addEdge(x, y + 1, x, y); else addEdge(x, y, x, y + 1); }
  }
  const paths = [];
  for (const [k0, lst] of next) {
    while (lst.length) {
      const [sx, sy] = k0.split(',').map(Number); const ring = [[sx, sy]];
      let cur = lst.pop(); let guard = 0;
      while (guard++ < 1e7) {
        ring.push(cur); const kk = key(cur[0], cur[1]); if (kk === k0) break;
        const l = next.get(kk); if (!l || !l.length) break; cur = l.pop();
      }
      if (ring.length > 4) paths.push(ring);
    }
  }
  return paths;
}
function simplifyDP(pts, eps) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b]; const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// Glatter trappetrinn: midtpunkter av kantene, så Douglas-Peucker
function imageGeometry(mask, w, h) {
  const rings = traceMask(mask, w, h).map(r => {
    const m = []; for (let i = 0; i < r.length - 1; i++) m.push([(r[i][0] + r[i + 1][0]) / 2, (r[i][1] + r[i + 1][1]) / 2]);
    // lukket ring: del ved punktet lengst fra start, forenkle hver halvdel
    let fi = 0, fd = -1; for (let i = 1; i < m.length; i++) { const d = Math.hypot(m[i][0] - m[0][0], m[i][1] - m[0][1]); if (d > fd) { fd = d; fi = i; } }
    const s1 = simplifyDP(m.slice(0, fi + 1), 0.35), s2 = simplifyDP(m.slice(fi).concat([m[0]]), 0.35);
    const s = s1.concat(s2.slice(1)); s.pop();
    return s.map(([x, y]) => ({ X: Math.round(x * 100), Y: Math.round(-y * 100) }));   // 1 px = 0.1 mm foreløpig
  }).filter(r => r.length >= 3);
  return unionEvenOdd(rings);
}
// SVG (path-data) → konturer, med enkel parser via nettleserens geometri (kun i nettleser)
function svgGeometry(svgText) {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svg = doc.documentElement; const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden'; document.body.appendChild(host);
  host.appendChild(document.importNode(svg, true)); const live = host.querySelector('svg');
  const rings = [];
  live.querySelectorAll('path,polygon,rect,circle,ellipse').forEach(el => {
    if (el.closest('defs,clipPath,mask')) return;
    const fill = getComputedStyle(el).fill; if (fill === 'none') return;
    let d = el.tagName === 'path' ? el.getAttribute('d') : null;
    const m = el.getCTM();
    const subs = d ? d.split(/(?=[Mm])/) : [null];
    let len, pathEl = el;
    // del opp i delbaner slik at hver ring samples for seg
    let absStart = null;
    if (d) {
      // gjør om relative delbaner ved å sample hele banen og splitte på hopp
      len = el.getTotalLength(); const n = Math.max(50, Math.ceil(len / 0.5)); let ring = []; let prev = null;
      const step = len / n;
      for (let i = 0; i <= n; i++) {
        const p = el.getPointAtLength(Math.min(len, i * step)).matrixTransform(m);
        if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) > step * 3) { if (ring.length > 2) rings.push(ring); ring = []; }
        ring.push({ X: Math.round(p.x * 100), Y: Math.round(-p.y * 100) }); prev = p;
      }
      if (ring.length > 2) rings.push(ring);
    } else {
      len = el.getTotalLength ? el.getTotalLength() : 0; const n = Math.max(32, Math.ceil(len / 0.5)); const ring = [];
      for (let i = 0; i < n; i++) { const p = el.getPointAtLength(len * i / n).matrixTransform(m); ring.push({ X: Math.round(p.x * 100), Y: Math.round(-p.y * 100) }); }
      rings.push(ring);
    }
  });
  host.remove();
  return unionEvenOdd(rings);
}

// Loddrett fritt spenn i et område mellom xa og xb (mm): [nederst, øverst] som er fritt over hele bredden
function vSpan(region, xa, xb, n) {
  n = n || 12; let y0 = -Infinity, y1 = Infinity;
  for (let i = 0; i <= n; i++) {
    const x = xa + (xb - xa) * i / n;
    const pc = bool('inter', region, [rect(Math.round((x - 0.05) * S), -1e9, Math.round((x + 0.05) * S), 1e9)]);
    if (!pc.length) return null;
    const b = bounds(pc); y0 = Math.max(y0, b.y0 / S); y1 = Math.min(y1, b.y1 / S);
  }
  return y1 > y0 ? [y0, y1] : null;
}
// ---------- Selve skiltet ----------
const DEFAULTS = {
  lines: ['Ola Nordmann', 'Osloveien 555'], align: 'center', lineSpacing: 1.45, letterSpacing: 0.02,
  width: 150, shape: 'rect',            // 'rect' | 'contour'
  corner: 6, edge: 2, frame: true, frameW: 2, frameGap: 2, margin: 3, contourMargin: 3,
  letterStyle: 'outline',               // 'outline' (hvite bokstaver, svart kant) | 'solid' (svarte bokstaver)
  outline: 1.3, double: false, doubleGap: 0.8, doubleW: 0.8,
  baseH: 4, reliefH: 0.8,
  holes: 'magnet2',                     // none | magnet2 | magnet4 | screw2 | tape2 (to firkantede teipputer)
  holeD: 5.0, holeDepth: 3.1, screwD: 4.2, holeX: 0.10,
  tape: false, tapeW: 24.5, tapeDepth: 0.8,   // nisje for dobbeltsidig teip på baksiden
  // bakside, første lag (innlagt i farge 2, speilvendt så det leses bakfra)
  backTextOn: false, backText: 'Med kjærlighet fra Roman', backSize: 5, backBold: 0.1,
  qrOn: false, qrText: 'https://', qrSize: 22, qrEcc: 'M', qrSide: 'left', backDepth: 0.4,
  letterFill: false, fillH: 0.4,   // farge 3: bokstavenes innside (bare for «lyse med kant»)
  backFrame: true, backRecessLine: true, backLineW: 1.0, backFrameInset: 1.2,   // svart ramme bak og kant rundt teipnisjer (første lag)
  minFeature: 0.4,
};
// src: {type:'text', font, lines} eller {type:'shape', paths}  (shape = mørke områder fra bilde/SVG, vilkårlig skala)
function buildSign(src, o, extra) {
  o = Object.assign({}, DEFAULTS, o); extra = extra || {};
  let T, capMm = null;
  if (src.type === 'text') { const r = textGeometry(src.font, o.lines, Object.assign({}, o, { fallback: extra.fallback })); T = r.paths; capMm = r.capMm; }
  else T = src.paths;
  if (!T || !T.length) return null;
  const ext = (o.letterStyle === 'outline' ? o.outline : 0) + (o.double ? o.doubleGap + o.doubleW : 0);
  const pad = o.shape === 'rect' ? ext + o.margin + (o.frame ? o.frameW + o.frameGap : o.edge) : ext + o.contourMargin;
  const tb = bounds(T); const k = ((o.width - 2 * pad) * S) / tb.w;
  if (!(k > 0)) return null;
  T = scalePaths(move(T, -tb.x0, -tb.y0), k);
  const b2 = bounds(T);
  const W = o.width, H = b2.h / S + 2 * pad;
  T = clean(move(T, Math.round(pad * S), Math.round(pad * S)));
  // fjern bittesmå biter (støy)
  T = T.filter(p => Math.abs(area(p)) > 0.05 * S * S || !CL.Clipper.Orientation(p));
  // grunnplate
  let base;
  if (o.shape === 'rect') {
    const r = Math.max(0.01, Math.min(o.corner, W / 2 - 0.1, H / 2 - 0.1));
    base = offset([rect(Math.round(r * S), Math.round(r * S), Math.round((W - r) * S), Math.round((H - r) * S))], r);
  } else {
    base = offset(T, ext + o.contourMargin);
    base = union(base.filter(p => CL.Clipper.Orientation(p)));   // fyll hull i konturen
    base = union(offset(offset(base, 4), -4).filter(p => CL.Clipper.Orientation(p)));   // glatt ut innhakk mellom linjer/bokstaver
  }
  base = clean(base);
  // svart relieff
  let black = [];
  if (o.letterStyle === 'outline') black = diff(offset(T, o.outline), T); else black = T.slice();
  const e1 = o.letterStyle === 'outline' ? o.outline : 0;
  if (o.double) black = union(black, diff(offset(T, e1 + o.doubleGap + o.doubleW), offset(T, e1 + o.doubleGap)));
  if (o.frame) black = union(black, diff(offset(base, -o.frameGap), offset(base, -(o.frameGap + o.frameW))));
  // fjern for tynne svarte linjer (åpning) – unngår biter dysen ikke klarer
  if (o.minFeature > 0) black = offset(offset(black, -o.minFeature / 2), o.minFeature / 2);
  black = clean(bool('inter', black, base));
  // farge 3: selve bokstavflatene innenfor den svarte kanten
  let fill = [];
  if (o.letterFill && o.letterStyle === 'outline') fill = clean(diff(bool('inter', T, base), black));
  else if (o.letterFill) {
    // ferdig tegnet bilde/«hele» bokstaver: lukkede hvite felt inne i det svarte (bokstavenes innside),
    // men ikke feltet innenfor rammen som rommer selve teksten
    const polys = toPolys(black), probes = polys.map(p => ({ pt: p.outer[0], a: Math.abs(area(p.outer)) }));
    const inside = [];
    for (const P of polys) for (const h of P.holes) {
      const hp = h.slice().reverse();   // hullet som egen flate (CCW)
      const ha = Math.abs(area(hp));
      // feltet rommer en stor svart figur (f.eks. teksten innenfor rammen) → det er bakgrunn, ikke en bokstav
      const holds = probes.some(q => q.pt !== P.outer[0] && q.a > ha * 0.2 && CL.Clipper.PointInPolygon(q.pt, hp) !== 0);
      if (!holds && Math.abs(area(hp)) > 0.5 * S * S) inside.push(hp);
    }
    fill = inside.length ? clean(diff(union(inside), black)) : [];
  }
  // hull
  const holes = []; const warn = [];
  if (o.holes !== 'none' && o.holes !== 'tape2') {
    const isScrew = o.holes === 'screw2'; const d = isScrew ? o.screwD : o.holeD;
    const pts = [];
    if (o.holes === 'magnet4') { const ix = W * o.holeX, iy = Math.min(H * 0.25, H / 2 - d); pts.push([ix, iy], [W - ix, iy], [ix, H - iy], [W - ix, H - iy]); }
    else pts.push([W * o.holeX, H / 2], [W * (1 - o.holeX), H / 2]);
    const safe = offset(base, -(d / 2 + 1.0));
    for (const [x, y] of pts) {
      if (!pointIn({ X: Math.round(x * S), Y: Math.round(y * S) }, safe)) warn.push('hole');
      holes.push({ x, y, d, depth: isScrew ? Infinity : o.holeDepth });
    }
    if (isScrew) black = clean(diff(black, holes.map(h => circle(h.x, h.y, h.d / 2 + 0.6))));
  }
  if (/^magnet/.test(o.holes) && o.holeDepth > o.baseH - 0.6) warn.push('depth');
  // nisje for dobbeltsidig teip (mellom hullene)
  const recesses = [];
  // nisjen (med svart kant) skal ikke røre rammen bak: minst én dysebredde (0,5 mm) hvitt mellom dem
  const recessMargin = Math.max(1.0, (o.backFrame ? o.backFrameInset + o.backLineW + 0.5 : 0) + (o.backRecessLine ? 0.6 + o.backLineW : 0));
  const inner = offset(base, -recessMargin);
  const mkRing = (x0, x1, y0, y1) => {
    const r = 1;
    let ring = offset([rect(Math.round((x0 + r) * S), Math.round((y0 + r) * S), Math.round((x1 - r) * S), Math.round((y1 - r) * S))], r)[0];
    if (!CL.Clipper.Orientation(ring)) ring = ring.slice().reverse();
    return ring;
  };
  const fits = ring => { const a1 = Math.abs(area(ring)); const a2 = bool('inter', [ring], inner).reduce((t, p) => t + Math.abs(area(p)), 0); return a2 >= a1 * 0.999; };
  let tapeInfo = null;
  if (o.tapeDepth > o.baseH - 0.8 && (o.holes === 'tape2' || o.tape)) warn.push('tape');
  else if (o.holes === 'tape2') {
    // to firkantede teipnisjer; passer ikke full teipbredde (f.eks. form som følger teksten), krympes de så kunden klipper teipen til
    const full = o.tapeW + 0.5; let done = false;
    for (let sz = full; sz >= 6 && !done; sz -= 0.5) {
      for (let xc = Math.max(W * o.holeX, 2.5 + sz / 2); xc <= W * 0.3 && !done; xc += 1) {
        // midt mellom øvre og nedre kant akkurat der nisjen står – lik avstand opp og ned
        const sl = vSpan(inner, xc - sz / 2, xc + sz / 2), sr = vSpan(inner, W - xc - sz / 2, W - xc + sz / 2);
        if (!sl || !sr || sl[1] - sl[0] < sz || sr[1] - sr[0] < sz) continue;
        const yl = (sl[0] + sl[1]) / 2, yr = (sr[0] + sr[1]) / 2;
        const a = mkRing(xc - sz / 2, xc + sz / 2, yl - sz / 2, yl + sz / 2), b = mkRing(W - xc - sz / 2, W - xc + sz / 2, yr - sz / 2, yr + sz / 2);
        if (fits(a) && fits(b)) {
          recesses.push({ ring: a, depth: o.tapeDepth, x0: xc - sz / 2, x1: xc + sz / 2, y0: yl - sz / 2, y1: yl + sz / 2 });
          recesses.push({ ring: b, depth: o.tapeDepth, x0: W - xc - sz / 2, x1: W - xc + sz / 2, y0: yr - sz / 2, y1: yr + sz / 2 });
          tapeInfo = { w: sz - 0.5, h: sz - 0.5, small: sz < full }; done = true;
        }
      }
    }
    if (!done) warn.push('tape'); else if (tapeInfo.small) warn.push('tapeSmall');
  } else if (o.tape) {
    const full = o.tapeW + 0.5, d = o.holes === 'none' ? 0 : (o.holes === 'screw2' ? o.screwD : o.holeD);
    const x0 = o.holes === 'none' ? 6 : W * o.holeX + d / 2 + 2.5, x1 = W - x0; let done = false;
    if (x1 - x0 >= 10) for (let hh = full; hh >= 6 && !done; hh -= 0.5) {
      const a = mkRing(x0, x1, H / 2 - hh / 2, H / 2 + hh / 2);
      if (fits(a)) { recesses.push({ ring: a, depth: o.tapeDepth, x0, x1, y0: H / 2 - hh / 2, y1: H / 2 + hh / 2 }); tapeInfo = { w: x1 - x0 - 0.5, h: hh - 0.5, small: hh < full }; done = true; }
    }
    if (!done) warn.push('tape'); else if (tapeInfo.small) warn.push('tapeSmall');
  }
  // bakside: tekst og QR i første lag
  let back = [], backBox = null;
  const items = [];
  if (o.qrOn && o.qrText && root.qrcode) {
    try {
      const q = root.qrcode(0, o.qrEcc || 'M'); root.qrcode.stringToBytes = root.qrcode.stringToBytesFuncs['UTF-8'];
      q.addData(o.qrText, 'Byte'); q.make(); const n = q.getModuleCount(), m = o.qrSize / n; const sq = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c))
        sq.push(rect(Math.round(c * m * S), Math.round((n - 1 - r) * m * S), Math.round((c + 1) * m * S), Math.round((n - r) * m * S)));
      items.push({ paths: offset(union(sq), -0.05, 'miter'), w: o.qrSize, h: o.qrSize, qr: true, module: m });   // litt smalere: diagonale moduler skilles
      if (m < 0.6) warn.push('qrSmall');
    } catch (e) { warn.push('qrLong'); }
  }
  if (o.backTextOn && o.backText && o.backText.trim() && extra.backFont) {
    const lines = o.backText.split('\n').filter(l => l.trim());
    const r = textGeometry(extra.backFont, lines, { lineSpacing: 1.5, letterSpacing: 0, align: 'center', fallback: extra.fallback });
    let P = r.paths; if (P.length) {
      const kk = o.backSize / r.capMm; P = scalePaths(P, kk);
      if (o.backBold) P = offset(P, o.backBold);
      const b = bounds(P); P = move(P, -b.x0, -b.y0);
      items.push({ paths: P, w: b.w / S, h: b.h / S });
    }
  }
  if (items.length) {
    if (items.length === 2 && o.qrSide === 'right') items.reverse();
    // fritt område mellom hull/teip
    let x0 = 1.5, x1 = W - 1.5;
    if (o.holes !== 'none' && holes.length) { const d = holes[0].d; x0 = W * o.holeX + d / 2 + 2; x1 = W - x0; }
    if (o.holes === 'tape2' && recesses.length === 2) { x0 = recesses[0].x1 + 2.5 + (o.backRecessLine ? 0.6 + o.backLineW : 0); x1 = W - x0; }
    if (o.tape && o.holes !== 'tape2' && recesses.length) { x0 = x1 = W / 2; }   // midtnisje tar plassen
    // ikke klipp: krymp hele blokken jevnt til den passer helt (QR må aldri kuttes)
    const vpad = o.backFrame ? o.backFrameInset + o.backLineW + 1.5 : 2.5;
    let free = offset(base, -(o.backFrame ? o.backFrameInset + o.backLineW + 1.0 : 1.2));
    const rl = o.backRecessLine ? 0.6 + o.backLineW : 0;
    const block = holes.map(h => circle(h.x, h.y, h.d / 2 + 1.5)).concat(recesses.map(r => offset([r.ring], 1.5 + rl)[0]));
    if (block.length) free = diff(free, block);
    const place = (its, f, yc) => {
      const gap = 4 * f, totalW = its.reduce((t, it) => t + it.w * f, 0) + gap * (its.length - 1);
      let x = W / 2 - totalW / 2, grp = [];
      for (const it of its) { grp = grp.concat(move(scalePaths(it.paths, f), Math.round(x * S), Math.round((yc - it.h * f / 2) * S))); x += it.w * f + gap; }
      return union(grp.map(p => p.map(q => ({ X: Math.round(W * S) - q.X, Y: q.Y })).reverse()));   // speilvendt (sett bakfra)
    };
    let its = items.slice(), placed = null, usedF = 0;
    for (let attempt = 0; attempt < 2 && !placed; attempt++) {
      const needW = its.reduce((t, it) => t + it.w, 0) + 4 * (its.length - 1), needH = Math.max(...its.map(it => it.h));
      let f = (x1 - x0) < 8 ? 0 : Math.min(1, (x1 - x0) / needW, (H - 2 * vpad) / needH);
      for (let k = 0; k < 18 && f > 0; k++, f *= 0.92) {
        const qr = its.find(it => it.module); if (qr && qr.module * f < 0.45) break;
        // loddrett midt i det frie feltet der blokken står (ikke midt i hele skiltets ramme)
        const tw = needW * f, sp = vSpan(free, W / 2 - tw / 2, W / 2 + tw / 2);
        if (!sp || sp[1] - sp[0] < needH * f + 1.0) continue;
        const grp = place(its, f, (sp[0] + sp[1]) / 2), want = grp.reduce((t, p) => t + area(p), 0);
        const got = bool('inter', grp, free).reduce((t, p) => t + area(p), 0);
        if (got >= want * 0.995) { placed = grp; usedF = f; break; }
      }
      if (!placed) { const qi = its.findIndex(it => it.module); if (qi >= 0 && its.length > 1) { its.splice(qi, 1); warn.push('qrDropped'); } else break; }
    }
    if (!placed) warn.push(recesses.length ? 'backTape' : 'backFit');
    else {
      if (usedF < 1) warn.push('backShrunk');
      const qr = its.find(it => it.module); if (qr && qr.module * usedF < 0.6 && !warn.includes('qrSmall')) warn.push('qrSmall');
      back = clean(bool('inter', placed, free));
      back = clean(offset(offset(back, -0.03, 'miter'), 0.03));   // fjerner punkter der to biter bare berører hverandre i et hjørne
    }
  }
  // svart ramme langs kanten og kant rundt teipnisjene – samme lag som tekst/QR
  {
    let deco = [];
    const lw = o.backLineW;
    if (o.backFrame) deco = union(deco, diff(offset(base, -o.backFrameInset), offset(base, -(o.backFrameInset + lw))));
    if (o.backRecessLine) for (const r of recesses) deco = union(deco, diff(offset([r.ring], 0.6 + lw), offset([r.ring], 0.6)));
    if (deco.length) {
      const keepOut = holes.map(h => circle(h.x, h.y, h.d / 2 + 0.8)).concat(recesses.map(r => offset([r.ring], 0.6)[0]));
      deco = bool('inter', deco, offset(base, -0.8));
      if (keepOut.length) deco = diff(deco, keepOut);
      back = clean(offset(offset(union(back, deco), -0.03, 'miter'), 0.03));
    }
  }
  return { W, H, base, black, fill, holes, recesses, back, warn, tapeInfo, opt: o,
           letterMm: capMm ? capMm * k : null };
}

// ---------- B-rep (flater) ----------
// Solid = {verts:[[x,y,z]], faces:[{n:[nx,ny,nz], loops:[[vi...]...]}]}; ytre løkke CCW rundt normalen
function Solid(name) { this.name = name; this.verts = []; this.vmap = new Map(); this.faces = []; }
Solid.prototype.v = function (X, Y, z) { const k = X + ',' + Y + ',' + z; let i = this.vmap.get(k); if (i === undefined) { i = this.verts.length; this.verts.push([X / S, Y / S, z]); this.vmap.set(k, i); } return i; };
function wallFaces(sol, ring, z0, z1) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b.X - a.X, dy = b.Y - a.Y, L = Math.hypot(dx, dy); if (!L) continue;
    sol.faces.push({ n: [dy / L, -dx / L, 0], loops: [[sol.v(a.X, a.Y, z0), sol.v(b.X, b.Y, z0), sol.v(b.X, b.Y, z1), sol.v(a.X, a.Y, z1)]] });
  }
}
// Enkelt prisme (relieff, innlegg)
function prismSolids(name, polys, z0, z1) {
  const sols = [];
  for (const P of polys) {
    const sol = new Solid(name);
    sol.faces.push({ n: [0, 0, 1], loops: [P.outer, ...P.holes].map(r => r.map(q => sol.v(q.X, q.Y, z1))) });
    sol.faces.push({ n: [0, 0, -1], loops: [P.outer, ...P.holes].map(r => r.slice().reverse().map(q => sol.v(q.X, q.Y, z0))) });
    for (const r of [P.outer, ...P.holes]) wallFaces(sol, r, z0, z1);
    sols.push(sol);
  }
  return sols;
}
const rev = r => r.slice().reverse();
// Grunnplate med utsparinger fra undersiden. cuts: [{paths (CCW), depth}] – innbyrdes adskilte; thru: gjennomgående hull
function baseSolids(name, basePaths, H, cuts, thru) {
  const sols = [];
  for (const P of toPolys(basePaths)) {
    const Pp = polysToPaths([P]); const inP = path => pointIn(path[0], Pp);
    const myThru = thru.filter(inP);
    const myCuts = cuts.map(c => ({ depth: c.depth, polys: toPolys(c.paths).filter(cp => inP(cp.outer)) })).filter(c => c.polys.length);
    const sol = new Solid(name);
    const body = toPolys(myThru.length ? diff(Pp, myThru) : Pp);
    for (const B of body) {
      sol.faces.push({ n: [0, 0, 1], loops: [B.outer, ...B.holes].map(r => r.map(q => sol.v(q.X, q.Y, H))) });
      for (const r of [B.outer, ...B.holes]) wallFaces(sol, r, 0, H);
    }
    const allCut = []; for (const c of myCuts) for (const cp of c.polys) allCut.push(...polysToPaths([cp]));
    const bottom = toPolys(allCut.length ? diff(polysToPaths(body), allCut) : polysToPaths(body));
    for (const B of bottom) sol.faces.push({ n: [0, 0, -1], loops: [B.outer, ...B.holes].map(r => rev(r).map(q => sol.v(q.X, q.Y, 0))) });
    for (const c of myCuts) for (const cp of c.polys) {
      const zt = Math.min(c.depth, H - 0.2);
      for (const r of [cp.outer, ...cp.holes]) wallFaces(sol, rev(r), 0, zt);
      sol.faces.push({ n: [0, 0, -1], loops: [cp.outer, ...cp.holes].map(r => rev(r).map(q => sol.v(q.X, q.Y, zt))) });
    }
    sols.push(sol);
  }
  return sols;
}
function makeSolids(sign) {
  const o = sign.opt;
  const cuts = sign.holes.filter(h => isFinite(h.depth)).map(h => ({ paths: [circle(h.x, h.y, h.d / 2, 64)], depth: h.depth }));
  for (const r of (sign.recesses || [])) cuts.push({ paths: [r.ring], depth: r.depth });
  if (sign.back && sign.back.length) cuts.push({ paths: sign.back, depth: o.backDepth });
  const thru = sign.holes.filter(h => !isFinite(h.depth)).map(h => circle(h.x, h.y, h.d / 2, 64));
  const base = baseSolids('Farge1_bunn', sign.base, o.baseH, cuts, thru);
  let relief = prismSolids('Farge2_relieff', toPolys(sign.black), o.baseH, o.baseH + o.reliefH);
  if (sign.back && sign.back.length) relief = relief.concat(prismSolids('Farge2_bakside', toPolys(sign.back), 0, o.backDepth));
  const fill = sign.fill && sign.fill.length ? prismSolids('Farge3_bokstaver', toPolys(sign.fill), o.baseH, o.baseH + Math.min(o.fillH, o.reliefH)) : [];
  return { base, relief, fill };
}

// ---------- Triangulering ----------
function triangulate(sol) {
  const tris = [];
  for (const f of sol.faces) {
    if (f.loops.length === 1 && f.loops[0].length === 4 && f.n[2] === 0) { const [a, b, c, d] = f.loops[0]; tris.push([a, b, c], [a, c, d]); continue; }
    const flat = [], holes = [], idx = [];
    f.loops.forEach((l, li) => { if (li) holes.push(idx.length); for (const vi of l) { flat.push(sol.verts[vi][0], sol.verts[vi][1]); idx.push(vi); } });
    const t0 = earcut(flat, holes.length ? holes : null, 2);
    const t = fixTJunctions(t0, idx, sol);
    for (let i = 0; i < t.length; i += 3) {
      let a = t[i], b = t[i + 1], c = t[i + 2];
      const A = sol.verts[a], B = sol.verts[b], C = sol.verts[c];
      const nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if ((nz > 0) !== (f.n[2] > 0)) { const tmp = b; b = c; c = tmp; }
      tris.push([a, b, c]);
    }
  }
  return tris;
}
// earcut kan lage trekanter med kanter som går gjennom andre hjørner (T-kryss) når mange punkter ligger på linje.
// Del slike trekanter ved hjørnet og fjern trekanter med null areal – da passer toppen nøyaktig mot veggene.
function fixTJunctions(t, idx, sol) {
  const P = v => [Math.round(sol.verts[v][0] * S), Math.round(sol.verts[v][1] * S)];
  const uniq = [...new Set(idx)]; const pts = uniq.map(v => [v, ...P(v)]);
  // rutenett for raske oppslag
  const cell = 2 * S, grid = new Map(); const gk = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);
  for (const p of pts) { const k = gk(p[1], p[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const onSeg = (a, b) => {
    const [ax, ay] = P(a), [bx, by] = P(b);
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
    for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
      const L = grid.get(gx + ',' + gy); if (!L) continue;
      for (const [v, px, py] of L) {
        if (v === a || v === b || px < x0 || px > x1 || py < y0 || py > y1) continue;
        if ((bx - ax) * (py - ay) - (by - ay) * (px - ax) === 0 && !(px === ax && py === ay) && !(px === bx && py === by)) return v;
      }
    }
    return -1;
  };
  const out = []; const stack = [];
  for (let i = 0; i < t.length; i += 3) stack.push([idx[t[i]], idx[t[i + 1]], idx[t[i + 2]]]);
  let guard = 0;
  while (stack.length && guard++ < 1e6) {
    const [a, b, c] = stack.pop(); let split = false;
    for (const [u, w, o] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const m = onSeg(u, w); if (m >= 0) { stack.push([u, m, o], [m, w, o]); split = true; break; }
    }
    if (split) continue;
    const [ax, ay] = P(a), [bx, by] = P(b), [cx, cy] = P(c);
    if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) === 0) continue;   // null areal
    out.push(a, b, c);
  }
  return out;
}
function meshOf(sols) { // slår sammen flere solider til én indeksert mesh
  const V = [], T = [];
  for (const s of sols) { const off = V.length; for (const v of s.verts) V.push(v); for (const t of triangulate(s)) T.push([t[0] + off, t[1] + off, t[2] + off]); }
  return { V, T };
}

// ---------- STL ----------
function stlBinary(meshes) {
  let n = 0; for (const m of meshes) n += m.T.length;
  const buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf); dv.setUint32(80, n, true);
  let o = 84;
  for (const m of meshes) for (const t of m.T) {
    const A = m.V[t[0]], B = m.V[t[1]], C = m.V[t[2]];
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    for (const val of [nx / l, ny / l, nz / l, ...A, ...B, ...C]) { dv.setFloat32(o, val, true); o += 4; }
    o += 2;
  }
  return new Uint8Array(buf);
}

// ---------- 3MF (Bambu Studio / OrcaSlicer / Anycubic Slicer Next) ----------
function uuid() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
function meshXml(m) {
  const vs = m.V.map(v => `<vertex x="${v[0].toFixed(4)}" y="${v[1].toFixed(4)}" z="${v[2].toFixed(4)}"/>`).join('');
  const ts = m.T.map(t => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('');
  return `<mesh><vertices>${vs}</vertices><triangles>${ts}</triangles></mesh>`;
}
function threeMF(parts, W, H, colors) {   // parts: [{name, mesh, extruder}]
  const enc = s => new TextEncoder().encode(s);
  const tx = (128 - W / 2).toFixed(3), ty = (128 - H / 2).toFixed(3);
  const objModel = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">
<metadata name="BambuStudio:3mfVersion">1</metadata>
<resources>${parts.map((p, i) => `<object id="${i + 1}" p:UUID="${uuid()}" type="model">${meshXml(p.mesh)}</object>`).join('\n')}</resources>
<build/>
</model>`;
  const oid = parts.length + 1;
  const main = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p">
<metadata name="Application">BambuStudio-01.10.02.76</metadata>
<metadata name="BambuStudio:3mfVersion">1</metadata>
<metadata name="Title">Skilt</metadata>
<resources>
<object id="${oid}" p:UUID="${uuid()}" type="model"><components>
${parts.map((p, i) => `<component p:path="/3D/Objects/object_1.model" objectid="${i + 1}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`).join('\n')}
</components></object>
</resources>
<build p:UUID="${uuid()}"><item objectid="${oid}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 ${tx} ${ty} 0" printable="1"/></build>
</model>`;
  const settings = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="${oid}">
    <metadata key="name" value="Skilt"/>
    <metadata key="extruder" value="1"/>
${parts.map((p, i) => `    <part id="${i + 1}" subtype="normal_part">
      <metadata key="name" value="${p.name}"/>
      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>
      <metadata key="extruder" value="${p.extruder}"/>
    </part>`).join('\n')}
  </object>
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value=""/>
    <metadata key="locked" value="false"/>
    <model_instance>
      <metadata key="object_id" value="${oid}"/>
      <metadata key="instance_id" value="0"/>
      <metadata key="identify_id" value="${100 + oid}"/>
    </model_instance>
  </plate>
  <assemble>
   <assemble_item object_id="${oid}" instance_id="0" transform="1 0 0 0 1 0 0 0 1 ${tx} ${ty} 0" offset="0 0 0" />
  </assemble>
</config>`;
  const ct = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  const mrels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/Objects/object_1.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  const files = {
    '[Content_Types].xml': enc(ct), '_rels/.rels': enc(rels), '3D/3dmodel.model': enc(main),
    '3D/_rels/3dmodel.model.rels': enc(mrels), '3D/Objects/object_1.model': enc(objModel),
    'Metadata/model_settings.config': enc(settings),
  };
  if (colors) files['Metadata/filament_colours.txt'] = enc(colors.join('\n'));
  const FF = root.fflate || require('./lib/fflate.min.js');
  return FF.zipSync(files, { level: 6 });
}

// ---------- STEP (AP214, plane flater) ----------
function stepFile(groups, title) {   // groups: [{name, solids:[Solid]}]
  const L = []; let id = 0; const E = s => { L.push(`#${++id}=${s};`); return '#' + id; };
  const f = x => { let s = (Math.abs(x) < 1e-9 ? 0 : x).toFixed(6).replace(/0+$/, ''); if (s.endsWith('.')) s += ''; return s.indexOf('.') < 0 ? s + '.' : s; };
  const dirCache = new Map(); const D = (x, y, z) => { const k = f(x) + f(y) + f(z); if (!dirCache.has(k)) dirCache.set(k, E(`DIRECTION('',(${f(x)},${f(y)},${f(z)}))`)); return dirCache.get(k); };
  const appCtx = E(`APPLICATION_CONTEXT('core data for automotive mechanical design processes')`);
  E(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${appCtx})`);
  const mm = E(`( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) )`);
  const rad = E(`( NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.) )`);
  const sr = E(`( NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT() )`);
  const unc = E(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${mm},'distance_accuracy_value','confusion accuracy')`);
  const ctx = E(`( GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${unc})) GLOBAL_UNIT_ASSIGNED_CONTEXT((${mm},${rad},${sr})) REPRESENTATION_CONTEXT('Context','3D') )`);
  const prodCtx = E(`PRODUCT_CONTEXT('',${appCtx},'mechanical')`);
  const pdCtx = E(`PRODUCT_DEFINITION_CONTEXT('part definition',${appCtx},'design')`);
  const origin = E(`CARTESIAN_POINT('',(0.,0.,0.))`);
  const ax0 = E(`AXIS2_PLACEMENT_3D('',${origin},${D(0, 0, 1)},${D(1, 0, 0)})`);
  const items = [ax0];
  const colorOf = { 0: [1, 1, 1], 1: [0.08, 0.08, 0.08], 2: [0.85, 0.1, 0.1] }; const styled = [];
  groups.forEach((g, gi) => {
    for (const sol of g.solids) {
      const P = sol.verts.map(v => E(`CARTESIAN_POINT('',(${f(v[0])},${f(v[1])},${f(v[2])}))`));
      const VP = new Array(sol.verts.length); const vp = i => VP[i] || (VP[i] = E(`VERTEX_POINT('',${P[i]})`));
      const edges = new Map();
      const edge = (a, b) => {
        const k = a < b ? a + '_' + b : b + '_' + a; let e = edges.get(k);
        if (!e) {
          const [i, j] = a < b ? [a, b] : [b, a]; const A = sol.verts[i], B = sol.verts[j];
          const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1;
          const vec = E(`VECTOR('',${D(dx / l, dy / l, dz / l)},${f(l)})`); const line = E(`LINE('',${P[i]},${vec})`);
          e = { id: E(`EDGE_CURVE('',${vp(i)},${vp(j)},${line},.T.)`), from: i }; edges.set(k, e);
        }
        return `ORIENTED_EDGE('',*,*,${e.id},${e.from === a ? '.T.' : '.F.'})`;
      };
      const faces = [];
      for (const fc of sol.faces) {
        const bounds = fc.loops.map((loop, li) => {
          const oes = loop.map((a, i) => E(edge(a, loop[(i + 1) % loop.length])));
          const el = E(`EDGE_LOOP('',(${oes.join(',')}))`);
          return E(li === 0 ? `FACE_OUTER_BOUND('',${el},.T.)` : `FACE_BOUND('',${el},.T.)`);
        });
        const n = fc.n; const ref = Math.abs(n[2]) > 0.9 ? D(1, 0, 0) : D(0, 0, 1);
        const pl = E(`PLANE('',${E(`AXIS2_PLACEMENT_3D('',${P[fc.loops[0][0]]},${D(n[0], n[1], n[2])},${ref})`)})`);
        faces.push(E(`ADVANCED_FACE('',(${bounds.join(',')}),${pl},.T.)`));
      }
      const shell = E(`CLOSED_SHELL('',(${faces.join(',')}))`);
      const brep = E(`MANIFOLD_SOLID_BREP('${g.name}',${shell})`);
      items.push(brep); styled.push([brep, colorOf[gi] || [0.5, 0.5, 0.5]]);
    }
  });
  const rep = E(`ADVANCED_BREP_SHAPE_REPRESENTATION('${title}',(${items.join(',')}),${ctx})`);
  const prod = E(`PRODUCT('${title}','${title}','',(${prodCtx}))`);
  const pdf = E(`PRODUCT_DEFINITION_FORMATION('','',${prod})`);
  const pd = E(`PRODUCT_DEFINITION('design','',${pdf},${pdCtx})`);
  const pds = E(`PRODUCT_DEFINITION_SHAPE('','',${pd})`);
  E(`SHAPE_DEFINITION_REPRESENTATION(${pds},${rep})`);
  E(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${prod}))`);
  // farger
  const sitems = styled.map(([b, c]) => {
    const col = E(`COLOUR_RGB('',${f(c[0])},${f(c[1])},${f(c[2])})`);
    const fsa = E(`FILL_AREA_STYLE_COLOUR('',${col})`); const fas = E(`FILL_AREA_STYLE('',(${fsa}))`);
    const sfa = E(`SURFACE_STYLE_FILL_AREA(${fas})`); const ssu = E(`SURFACE_SIDE_STYLE('',(${sfa}))`);
    const usage = E(`SURFACE_STYLE_USAGE(.BOTH.,${ssu})`); const psa = E(`PRESENTATION_STYLE_ASSIGNMENT((${usage}))`);
    return E(`STYLED_ITEM('color',(${psa}),${b})`);
  });
  E(`MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(${sitems.join(',')}),${ctx})`);
  const now = new Date().toISOString().slice(0, 19);
  return `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('Skiltgenerator'),'2;1');
FILE_NAME('${title}.step','${now}',(''),(''),'Skiltgenerator','Skiltgenerator','');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));
ENDSEC;
DATA;
${L.join('\n')}
ENDSEC;
END-ISO-10303-21;
`;
}

// ---------- Høynivå-eksport ----------
function exportAll(sign, kind, colors) {
  const { base, relief, fill } = makeSolids(sign);
  if (kind === 'step') {
    const g = [{ name: 'Farge1_bunn', solids: base }, { name: 'Farge2_relieff', solids: relief }];
    if (fill.length) g.push({ name: 'Farge3_bokstaver', solids: fill });
    return new TextEncoder().encode(stepFile(g, 'Skilt'));
  }
  const mb = meshOf(base), mr = meshOf(relief), mf = fill.length ? meshOf(fill) : null;
  const h = sign.opt.baseH, sink = m => ({ V: m.V.map(v => [v[0], v[1], Math.abs(v[2] - h) < 1e-6 ? v[2] - 0.01 : v[2]]), T: m.T });
  if (kind === 'stl') {   // én fil: deler som står på platen senkes 0,01 mm inn i den så slicere slår dem sammen rent
    return stlBinary([mb, sink(mr)].concat(mf ? [sink(mf)] : []));
  }
  if (kind === 'stl-base') return stlBinary([mb]);
  if (kind === 'stl-relief') return stlBinary([mr]);
  if (kind === 'stl-fill') return mf ? stlBinary([mf]) : null;
  if (kind === '3mf') {
    const parts = [{ name: 'Farge 1 - bunn', mesh: mb, extruder: 1 }, { name: 'Farge 2 - relieff', mesh: mr, extruder: 2 }];
    if (mf) parts.push({ name: 'Farge 3 - bokstaver', mesh: mf, extruder: 3 });
    return threeMF(parts, sign.W, sign.H, colors);
  }
}

const API = { stripCollinear, DEFAULTS, buildSign, imageGeometry, svgGeometry, exportAll, toPolys, makeSolids, meshOf, S };
if (typeof module !== 'undefined') module.exports = API; else root.Skilt = API;
})(typeof window !== 'undefined' ? window : globalThis);

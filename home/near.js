// «Wo isch s nöchste …?»: the nearest things and the real way there on foot, reckoned in the page.
// home/near.json holds the city's footways (OpenStreetMap) and the places; nothing is asked from a server.
export const KINDS = {
  brunne: {say: "De nöchst", word: "Brunne", col: [0, .64, .93]},
  wc: {say: "S nöchste", word: "WC", col: [.15, .15, .90]},
  velo: {say: "S nöchste", word: "PubliBike", col: [0, .70, .49]},
  trotti: {say: "De nöchst", word: "Scooter", art: "trottinett", col: [1, .36, .08]},
  buecherstapel: {say: "De nöchst", word: "Lernplatz", col: [0, .44, .53]},
  kafitasse: {say: "S nöchste", word: "Kafi", col: [1, .30, .69]},
  gedeck: {say: "S nöchste", word: "Zmittag", col: [.95, .75, .05]},
  velopumpe: {say: "Die nöchsti", word: "Velopumpi", col: [.08, .50, .86]},
  alpesicht: {say: "Die nöchsti", word: "Ussicht", col: [.54, .09, .26]},
};
// The app's own pace: 5 km/h, rounded up.
export const minutes = m => Math.max(1, Math.ceil(m / (5000 / 60)));

export function network(buf, places) {
  const a = new Int16Array(buf), n = a[0], m = a[1], cut = (o, l) => a.slice(2 + o, 2 + o + l);
  const sum = q => { for (let i = 1; i < q.length; i++) q[i] += q[i - 1]; return q; };
  const x = sum(cut(0, n)), y = sum(cut(n, n)), A = sum(cut(2 * n, m)), D = cut(2 * n + m, m);
  const deg = new Uint32Array(n + 1), to = new Uint16Array(2 * m), len = new Float32Array(2 * m);
  for (let i = 0; i < m; i++) { deg[A[i] + 1]++; deg[A[i] + D[i] + 1]++; }
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const at = deg.slice();
  for (let i = 0; i < m; i++) { const p = A[i], q = p + D[i], l = Math.hypot(x[p] - x[q], y[p] - y[q]); to[at[p]] = q; len[at[p]++] = l; to[at[q]] = p; len[at[q]++] = l; }
  const node = (px, py) => { let b = 0, bd = 1e12; for (let i = 0; i < n; i++) { const d = (x[i] - px) ** 2 + (y[i] - py) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  // Shortest ways from one corner to all others (Dijkstra with a heap).
  function from(s) {
    const dist = new Float64Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), heap = [[0, s]]; dist[s] = 0;
    while (heap.length) {
      const [d, u] = heap[0], last = heap.pop();
      if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
      if (d > dist[u]) continue;
      for (let k = deg[u]; k < deg[u + 1]; k++) { const v = to[k], e = d + len[k]; if (e < dist[v]) { dist[v] = e; prev[v] = u; let i = heap.length; heap.push([e, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e) break; heap[i] = heap[p]; i = p; } heap[i] = [e, v]; } }
    }
    const way = t => { const P = []; for (let k = t; k >= 0; k = prev[k]) P.push([x[k], y[k]]); return P.reverse(); };
    const near = kind => { const p = places[kind]; let b = -1, bd = 1e9; p.i.forEach((k, j) => { const d = dist[k] + p.d[j]; if (d < bd) { bd = d; b = j; } }); return {kind, metres: bd, name: p.n?.[b] ?? "", way: way(p.i[b])}; };
    return {x: x[s], y: y[s], near};
  }
  return {node, from};
}

const smooth = x => x * x * (3 - 2 * x), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), up = (x, a, b) => smooth(clamp((x - a) / (b - a)));
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const hex = c => "#" + c.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const image = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });

// What stands in the city: you, the ways and the things at their ends. `look` is one of the three directions.
export async function nearby({THREE, look, scene, track, route, at, unpack, load, canvas, section, upright}) {
  const raw = await (await load("home/near.json")).json(), net = network(await unpack(raw.net), raw.places), names = Object.keys(KINDS);
  const art = Object.fromEntries(await Promise.all(names.map(async k => [k, await image(`home/stickers/${KINDS[k].art ?? k}.svg`)])));
  await document.fonts?.load("800 40px UI");
  const labels = new Map();
  // A sticker with its minutes on one picture.
  function label(kind, min) {   // without minutes: the sticker alone
    const id = kind + min; if (labels.has(id)) return labels.get(id);
    const c = Object.assign(document.createElement("canvas"), {width: 256, height: 320}), x = c.getContext("2d");
    if (art[kind]) x.drawImage(art[kind], 20, 0, 216, 216);
    if (min) { x.font = "800 46px UI,system-ui,sans-serif"; const t = `${min} Min`, w = x.measureText(t).width + 44;
    x.fillStyle = "#F6F2E8"; x.beginPath(); x.roundRect(128 - w / 2 - 5, 215, w + 10, 76, 38); x.fill();
    x.fillStyle = hex(KINDS[kind].col); x.beginPath(); x.roundRect(128 - w / 2, 220, w, 66, 33); x.fill();
    x.fillStyle = kind === "gedeck" ? "#0E0E14" : "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 128, 255); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; labels.set(id, tex); return tex;
  }
  const sprite = (map, ratio, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthWrite: false, depthTest: false})); s.renderOrder = order; s.userData.ratio = ratio; s.visible = false; scene.add(s); return s; };
  const me = (() => { const c = Object.assign(document.createElement("canvas"), {width: 192, height: 240}), x = c.getContext("2d");
    x.fillStyle = "#0E0E14"; x.beginPath(); x.moveTo(52, 150); x.lineTo(96, 236); x.lineTo(140, 150); x.fill(); x.beginPath(); x.arc(96, 96, 92, 0, 7); x.fill();
    x.fillStyle = "#F6F2E8"; x.beginPath(); x.arc(96, 96, 78, 0, 7); x.fill(); x.strokeStyle = "#0E0E14"; x.lineWidth = 11; x.lineCap = "round";
    for (const e of [66, 126]) { x.beginPath(); x.arc(e, 82, 13, Math.PI, 0); x.stroke(); }
    x.beginPath(); x.moveTo(68, 108); x.arc(96, 108, 28, Math.PI, 0, true); x.stroke();
    return sprite(new THREE.CanvasTexture(c), 1.25, 9); })();
  me.material.map.colorSpace = THREE.NoColorSpace; me.center.set(.5, 0);

  let you = null, ways = [], old = [], pick = -1, now = 0, since = 0, taps = 0;
  const cam = {x: 0, z: 0, d: 700, a: 0}, vel = {x: 0, z: 0, d: 0, a: 0}; let first = true, needle = 0, nv = 0;
  function stand(px, py, kinds) {
    you = net.from(net.node(px, py)); you.h = at(you.x, you.y);
    old.push(...ways); for (const o of old) o.end ??= now;
    ways = kinds.map((k, i) => { const r = you.near(k), P = r.way.length > 1 ? r.way : [[you.x, you.y], [you.x + 3, you.y + 3]], T = track(P, at), g = route(T, KINDS[k].col, look === "c" ? 6 : 7);
      const e = P[P.length - 1], s = sprite(label(k, minutes(r.metres)), 1.25, 8); s.center.set(.5, 0); scene.add(g); g.visible = false;
      return {...r, T, g, s, min: minutes(r.metres), full: label(k, minutes(r.metres)), bare: label(k, 0), x: e[0], y: e[1], h: at(e[0], e[1]), wait: i * .09, k: 0, v: 0, b: 0}; });
    since = now;
  }
  const drop = w => { scene.remove(w.g, w.s); w.g.children[0].geometry.dispose(); w.g.children.forEach(m => m.material.dispose()); w.s.material.dispose(); };
  const CENTRAL = [240, 200], WALK = [CENTRAL, [470, -640], [-1080, 520]];
  const q = new THREE.Vector3(), W = () => innerWidth, H = () => canvas.clientHeight;
  const ui = Object.fromEntries([...section.querySelectorAll("[data-n]")].map(e => [e.dataset.n, e]));
  const write = (el, t) => { if (el && el.textContent !== t) { el.textContent = t; return true; } };
  const pop = el => { if (el && !matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{transform: "translateY(.5em) rotate(4deg)", opacity: 0}, {transform: "none", opacity: 1}], {duration: 320, easing: "cubic-bezier(.2,1.5,.4,1)"}); };
  const far = m => m === 1 ? "1 Minute" : `${m} Minute`;
  const order = look === "c" ? ["brunne", "wc", "velo", "trotti", "buecherstapel", "kafitasse", "gedeck", "velopumpe"] : ["brunne", "wc", "velo", "trotti", "buecherstapel", "kafitasse", ...(look === "b" ? ["velopumpe", "alpesicht"] : ["gedeck"])];
  function choose(i) {
    if (i === pick && ways[i]) return; pick = i; const w = ways[i], K = KINDS[w.kind]; w.from = now;
    write(ui.say, K.say); if (write(ui.word, K.word)) pop(ui.word); write(ui.min, look === "b" ? `${w.min} Min` : far(w.min)); write(ui.name, w.name);
    section.style.setProperty("--k", hex(K.col)); section.style.setProperty("--on", w.kind === "gedeck" ? "#0E0E14" : "#fff");
    ui.row?.querySelectorAll("i").forEach((e, j) => e.classList.toggle("on", j === i));
  }
  if (ui.row) ui.row.innerHTML = order.map(k => `<i><img src="home/stickers/${KINDS[k].art ?? k}.svg" alt=""></i>`).join("");
  stand(...CENTRAL, order); if (look !== "c") choose(0);

  const spring = (k, to, dt, w) => { const x = cam[k] - to, j = vel[k] + w * x, f = Math.exp(-w * dt); cam[k] = to + (x + j * dt) * f; vel[k] = (vel[k] - w * j * dt) * f; };
  const api = {on: 0, gone: 0,
    // k: how far through the still part of the section, 0 to 1. w: how much of the picture is ours.
    camera(k, w, t, dt, e, ang, fov, calm) {
      if (look === "b") api.size();
      api.on = w; now = t; if (w <= 0) { if (api.lit) document.body.classList.toggle("gelb", api.lit = false); if (ui.dial) ui.dial.style.visibility = "hidden"; first = true; taps = 0; me.visible = false; for (const o of [...ways, ...old]) o.g.visible = o.s.visible = false; return; }
      if (look === "c") { if (!taps) { const s = WALK[Math.min(2, Math.floor(k * 3))]; if (api.spot !== s) { api.spot = s; stand(...s, order); } } }
      else choose(clamp(Math.floor(k * order.length), 0, order.length - 1));
      // Where to look: all ways together, or you and the chosen thing.
      const set = look === "c" ? ways : [ways[pick]]; let x0 = you.x, x1 = x0, y0 = you.y, y1 = y0;
      if (look !== "b") for (const o of set) for (const p of o.way) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const tall = upright(), hv = Math.tan(fov * Math.PI / 360), hh = hv * W() / H();
      let tx = (x0 + x1) / 2, tz = -(y0 + y1) / 2, d, a, tilt;
      if (look === "b") { const o = ways[pick], r = Math.max(110, ...o.way.map(p => Math.hypot(p[0] - you.x, p[1] - you.y))) + 40, R = api.R / (H() / 2) * hv; d = r / (R * .80); a = Math.atan2(o.x - you.x, o.y - you.y); tilt = 1.36; }
      else { const rx = (x1 - x0) / 2 + 60, ry = (y1 - y0) / 2 + 60, r = Math.hypot(rx, ry); d = Math.max(tall ? 300 : 260, tall ? Math.max(rx / (hh * .78), ry / (hv * (look === "c" ? .52 : .40))) : r / (hv * (look === "c" ? .74 : .62)));
        a = look === "a" ? Math.sin(pick * 2.1) * .35 : .12; tilt = look === "c" ? .98 : .80; }
      d = Math.min(d, 2300);
      if (first || calm) { Object.assign(cam, {x: tx, z: tz, d, a}); Object.assign(vel, {x: 0, z: 0, d: 0, a: 0}); first = false; }
      a = cam.a + turn(a - cam.a); const sp = look === "b" ? 4 : 2.8; spring("x", tx, dt, sp); spring("z", tz, dt, sp); spring("d", d, dt, sp); spring("a", a, dt, look === "b" ? 3 : 2.4);
      const cy = at(cam.x, -cam.z), dd = cam.d, ex = cam.x - Math.sin(cam.a) * Math.cos(tilt) * dd, ez = cam.z + Math.cos(cam.a) * Math.cos(tilt) * dd, ey = cy + Math.sin(tilt) * dd;
      // The things sit where the text is not.
      const [sx, sy] = look === "b" ? [(api.cx / W()) * 2 - 1, 1 - api.cy / H() * 2] : tall ? [0, look === "c" ? -.20 : -.36] : [-.42, -.04];
      let ya = cam.a; const pi = -tilt; api.shift = [sx * w, sy * w];
      while (ya - ang.x > Math.PI) ya -= 2 * Math.PI; while (ya - ang.x < -Math.PI) ya += 2 * Math.PI;
      e.x += (ex - e.x) * w; e.y += (ey - e.y) * w; e.z += (ez - e.z) * w; ang.x += (ya - ang.x) * w; ang.y += (pi - ang.y) * w;
    },
    draw(c, dt, calm) {
      const w = api.on; if (w <= 0) return; const px = 2 * Math.tan(c.fov * Math.PI / 360) / H(), size = (s, want) => { const d = q.copy(s.position).sub(c.position).dot(api.f ??= new THREE.Vector3()); s.scale.set(want * d * px, want * d * px * s.userData.ratio, 1); };
      c.getWorldDirection(api.f ??= new THREE.Vector3());
      const show = up(w, .55, .95), tall = upright(), big = tall ? 74 : 104;
      me.visible = show > .01 && look !== "b"; me.position.set(you.x, you.h + 5, -you.y); size(me, (tall ? 40 : 54) * show); me.position.y += calm ? 0 : Math.abs(Math.sin(now * 2.2)) * 3 * (look === "c" ? 1 : 0);
      ways.forEach((o, i) => {
        const chosen = look === "c" || i === pick, t0 = Math.max(0, now - (look === "c" ? since : o.from ?? 0) - (look === "c" ? o.wait + .15 : .05)), grow = calm ? 1 : smooth(clamp(t0 / (look === "c" ? .8 : .95)));
        o.b += ((chosen ? 1 : 0) - o.b) * (calm ? 1 : 1 - Math.exp(-dt * 9)); const u = o.g.u; u.uA.value = -99; u.uB.value = o.T.L * (chosen ? grow : 1) + 1; u.uO.value = o.b * show; o.g.visible = o.b * show > .02;
        const want = (chosen ? up(grow, .8, 1) : look === "a" ? 0 : .52) * show; o.v += (want - o.k) * 130 * dt; o.v *= Math.exp(-dt * 13); o.k = calm ? want : clamp(o.k + o.v * dt, 0, 1.4);
        o.s.visible = o.k > .02; o.s.position.set(o.x, o.h + 8, -o.y); size(o.s, big * o.k * (look === "a" ? 1.35 : 1)); o.s.renderOrder = chosen ? 8.5 : 8; o.s.material.map = chosen ? o.full : o.bare;
      });
      for (let i = old.length - 1; i >= 0; i--) { const o = old[i], f = 1 - clamp((now - o.end) / .28); if (f <= 0) { drop(o); old.splice(i, 1); continue; } o.g.u.uO.value = f * show; o.g.visible = true; size(o.s, big * o.k * f); }
      if (look === "b") api.dial(c, dt, show, calm);
      else api.spread(c);
    },
    // Stickers that would lie on each other step aside, as on the Charte.
    spread(c) {
      const L = ways.filter(o => o.s.visible).map(o => { const v = q.copy(o.s.position).project(c); return {o, x: (v.x + 1) / 2 * W(), y: (1 - v.y) / 2 * H()}; }), gap = upright() ? 68 : 110;
      const v = q.copy(me.position).project(c), F = {x: (v.x + 1) / 2 * W(), y: (1 - v.y) / 2 * H()}, P = L.map(l => ({x: l.x, y: l.y}));
      for (let n = 0; n < 14; n++) for (let i = 0; i < P.length; i++) { for (let j = 0; j <= i; j++) { const b = j === i ? F : P[j], dx = P[i].x - b.x || .1 * (i + 1), dy = (P[i].y - b.y) * .85 || .1, d = Math.hypot(dx, dy); if (d < gap) { const m = (gap - d) / d * (j === i ? .6 : .5); P[i].x += dx * m; P[i].y += dy * m; if (j !== i) { b.x -= dx * m; b.y -= dy * m; } } }
        P[i].x = clamp(P[i].x, gap * .6, W() - gap * .6); }
      L.forEach((l, i) => { const o = l.o; o.dx = (o.dx ?? 0) + (P[i].x - l.x - (o.dx ?? 0)) * .2; o.dy = (o.dy ?? 0) + (P[i].y - l.y - (o.dy ?? 0)) * .2;
        const s = o.s, k = s.scale.x / (upright() ? 74 : 104) / Math.max(.01, o.k); s.center.set(.5 - o.dx * k / Math.max(1, s.scale.x), o.dy * k / Math.max(1, s.scale.y)); });
    },
    // The compass: a hole in the yellow, closing around you like an iris.
    size() { const w = W(), h = section.firstElementChild.clientHeight; upright() ? (api.R = Math.min(w * .43, h * .222), api.cx = w / 2, api.cy = h * .516) : (api.R = Math.min(h * .38, w * .165), api.cx = w * .245, api.cy = h * .5); },
    dial(c, dt, show, calm) {
      const shut = upright() ? 1 - up(api.gone, .14, .42) : 1 - up(api.gone, 0, .22), lit = show > .6; if (lit !== api.lit) document.body.classList.toggle("gelb", api.lit = lit);
      const D = api.R / 100, far = Math.hypot(W(), H()) / api.R; ui.dial.style.visibility = "inherit"; ui.dial.style.transform = `translate3d(${api.cx}px,${api.cy}px,0) scale(${(D * (.55 + .45 * shut) * (1 + (1 - show) * far)).toFixed(4)})`; ui.needle.style.opacity = ui.ring.style.opacity = ui.face.style.opacity = (up(show, .55, .95) * shut).toFixed(3); ui.dial.firstElementChild.style.backgroundColor = `rgba(255,225,26,${(1 - shut).toFixed(3)})`;
      const o = ways[pick], heading = cam.a; let ahead = o.T.get(Math.min(30, o.T.L), new THREE.Vector3()), a = turn(Math.atan2(ahead.x - you.x, -ahead.z - you.y) - heading);
      const x = turn(a - needle); nv += x * 120 * dt; nv *= Math.exp(-dt * 9); needle = calm ? a : needle + nv * dt;
      ui.needle.style.transform = `rotate(${needle}rad)`; ui.ring.style.transform = `rotate(${-heading}rad)`;
    },
    tap(x, y, c) {
      if (api.on < .9 || look === "b") return null; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / W() * 2 - 1, 1 - y / H() * 2), c);
      const hit = r.intersectObjects(ways.filter(o => o.k > .5).map(o => o.s))[0], o = hit && ways.find(o => o.s === hit.object); if (o) { o.v += 9; return {s: o.s, text: KINDS[o.kind].word + (o.name ? " · " + o.name.replace(/ - Zürich$/, "") : "")}; }
      if (look !== "c") return null; const d = r.ray.direction, p = r.ray.origin; if (d.y > -.05) return null;
      let g = you.h; for (let i = 0; i < 4; i++) { const t = (g + 6 - p.y) / d.y; q.copy(p).addScaledVector(d, t); g = at(q.x, -q.z); }
      taps++; stand(clamp(q.x, -1950, 1350), clamp(-q.z, -1550, 1700), order); return true;
    }};
  return api;
}

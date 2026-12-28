// «Wo bisch grad?»: the nearest things and the real way there on foot, reckoned in the page.
// home/near.json holds the city's footways (OpenStreetMap) and the places; nothing is asked from a server.
export const KINDS = {
  brunne: {word: "Brunne", col: [0, .64, .93]},
  wc: {word: "WC", col: [.15, .15, .90]},
  velo: {word: "PubliBike", col: [0, .70, .49]},
  trotti: {word: "Scooter", art: "trottinett", col: [1, .36, .08]},
  buecherstapel: {word: "Lernplatz", col: [0, .44, .53]},
  kafitasse: {word: "Kafi", col: [1, .30, .69]},
  gedeck: {word: "Günstigs Esse", col: [.95, .75, .05]},
  velopumpe: {word: "Velopumpi", col: [.08, .50, .86]},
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
// Degrees to metres from the model's middle (swisstopo's approximate formula, about 1 m).
export function place(lat, lon) {
  const p = (lat * 3600 - 169028.66) / 1e4, l = (lon * 3600 - 26782.5) / 1e4;
  return [2600072.37 + 211455.93 * l - 10938.51 * l * p - .36 * l * p * p - 44.54 * l ** 3 - 2683300, 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3 - 1247500];
}
// The part of the city with footways and things in home/near.json.
const X0 = -1950, X1 = 1350, Y0 = -1550, Y1 = 1700, CENTRAL = [240, 200], WALK = [CENTRAL, [470, -640], [-1080, 520]], ORDER = Object.keys(KINDS);

// What stands in the city: you, the ways and the things at their ends.
export async function nearby({THREE, scene, track, route, at, unpack, load, canvas, section, upright}) {
  const raw = await (await load("home/near.json")).json(), net = network(await unpack(raw.net), raw.places);
  const art = Object.fromEntries(await Promise.all(ORDER.map(async k => [k, await image(`home/stickers/${KINDS[k].art ?? k}.svg`)])));
  await document.fonts?.load("800 40px UI");
  const labels = new Map();
  // A sticker with its minutes on one picture.
  function label(kind, min) {
    const id = kind + min; if (labels.has(id)) return labels.get(id);
    const c = Object.assign(document.createElement("canvas"), {width: 256, height: 320}), x = c.getContext("2d");
    if (art[kind]) x.drawImage(art[kind], 20, 0, 216, 216);
    x.font = "800 46px UI,system-ui,sans-serif"; const t = `${min} Min`, w = x.measureText(t).width + 44;
    const pill = (px, y, w, h) => { x.beginPath(); if (x.roundRect) x.roundRect(px, y, w, h, h / 2); else x.rect(px, y, w, h); x.fill(); };
    x.fillStyle = "#F6F2E8"; pill(128 - w / 2 - 5, 215, w + 10, 76); x.fillStyle = hex(KINDS[kind].col); pill(128 - w / 2, 220, w, 66);
    x.fillStyle = kind === "gedeck" ? "#0E0E14" : "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 128, 255);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; labels.set(id, tex); return tex;
  }
  const sprite = (map, order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthWrite: false, depthTest: false})); s.renderOrder = order; s.center.set(.5, 0); s.visible = false; scene.add(s); return s; };
  const me = (() => { const c = Object.assign(document.createElement("canvas"), {width: 192, height: 240}), x = c.getContext("2d");
    x.fillStyle = "#0E0E14"; x.beginPath(); x.moveTo(52, 150); x.lineTo(96, 236); x.lineTo(140, 150); x.fill(); x.beginPath(); x.arc(96, 96, 92, 0, 7); x.fill();
    x.fillStyle = "#F6F2E8"; x.beginPath(); x.arc(96, 96, 78, 0, 7); x.fill(); x.strokeStyle = "#0E0E14"; x.lineWidth = 11; x.lineCap = "round";
    for (const e of [66, 126]) { x.beginPath(); x.arc(e, 82, 13, Math.PI, 0); x.stroke(); }
    x.beginPath(); x.moveTo(68, 108); x.arc(96, 108, 28, Math.PI, 0, true); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return sprite(t, 9); })();

  let you = null, ways = [], old = [], now = 0, since = 0, chosen = false, spot = null, first = true;
  const cam = {x: 0, z: 0, d: 700}, vel = {x: 0, z: 0, d: 0}, q = new THREE.Vector3(), f = new THREE.Vector3(), W = () => innerWidth, H = () => canvas.clientHeight;
  function stand(px, py) {
    you = net.from(net.node(px, py)); you.h = at(you.x, you.y);
    old.push(...ways); for (const o of old) o.end ??= now;
    ways = ORDER.map((k, i) => { const r = you.near(k), P = r.way.length > 1 ? r.way : [[you.x, you.y], [you.x + 3, you.y + 3]], T = track(P, at), g = route(T, KINDS[k].col, 6);
      const e = P[P.length - 1], s = sprite(label(k, minutes(r.metres)), 8.5); scene.add(g); g.visible = false;
      return {...r, T, g, s, x: e[0], y: e[1], h: at(e[0], e[1]), wait: .15 + i * .09, k: 0, v: 0}; });
    since = now;
  }
  const drop = w => { scene.remove(w.g, w.s); w.g.children[0].geometry.dispose(); w.g.children.forEach(m => m.material.dispose()); w.s.material.dispose(); };
  stand(...CENTRAL);

  // «Min Standort»: asked for only on a tap, used only here in the page.
  // The button looks busy but is never switched off: that would throw out the keyboard, and a question that the
  // browser closed without an answer would leave it dead. A second tap asks again.
  const btn = section.querySelector("#locate"), say = section.querySelector("#say"), tell = t => { say.textContent = t; };
  if (btn && navigator.geolocation) { btn.hidden = false; btn.addEventListener("click", () => {
    btn.setAttribute("aria-disabled", "true"); tell("Ich lueg, wo du bisch …");
    navigator.geolocation.getCurrentPosition(p => { btn.removeAttribute("aria-disabled"); const [x, y] = place(p.coords.latitude, p.coords.longitude);
      if (x < X0 - 150 || x > X1 + 150 || y < Y0 - 150 || y > Y1 + 150) return tell("Du bisch grad nöd i dem Teil vo de Stadt. Tipp eifach i d Stadt.");
      chosen = true; stand(x, y); tell("Da bisch du. Das isch alles i de Nöchi."); },
    e => { btn.removeAttribute("aria-disabled"); tell(e.code === 1 ? "De Standort isch uus. Tipp eifach i d Stadt." : "Ich find dich grad nöd. Tipp eifach i d Stadt."); }, {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000}); }); }

  const spring = (k, to, dt) => { const w = 2.8, x = cam[k] - to, j = vel[k] + w * x, f = Math.exp(-w * dt); cam[k] = to + (x + j * dt) * f; vel[k] = (vel[k] - w * j * dt) * f; };
  const api = {on: 0, shift: [0, 0],
    // k: how far through the still part of the section, 0 to 1. w: how much of the picture is ours.
    camera(k, w, t, dt, e, ang, fov, calm) {
      api.on = w; now = t; if (w <= 0) { first = true; me.visible = false; for (const o of [...ways, ...old]) o.g.visible = o.s.visible = false; return; }
      // Until someone says where they are, the figure moves on with the scrolling.
      if (!chosen) { const s = WALK[Math.min(2, Math.floor(k * 3))]; if (spot !== s) { spot = s; stand(...s); } }
      let x0 = you.x, x1 = x0, y0 = you.y, y1 = y0;
      for (const o of ways) for (const p of o.way) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const tall = upright(), hv = Math.tan(fov * Math.PI / 360), hh = hv * W() / H(), rx = (x1 - x0) / 2 + 60, ry = (y1 - y0) / 2 + 60, tilt = .98, a = .12;
      const to = {x: (x0 + x1) / 2, z: -(y0 + y1) / 2, d: Math.min(2300, tall ? Math.max(300, rx / (hh * .78), ry / (hv * .48)) : Math.max(260, Math.hypot(rx, ry) / (hv * .74)))};
      if (first || calm) { Object.assign(cam, to); Object.assign(vel, {x: 0, z: 0, d: 0}); first = false; } else for (const c in to) spring(c, to[c], dt);
      const flat = Math.cos(tilt) * cam.d, ya = ang.x + turn(a - ang.x);
      e.x += (cam.x - Math.sin(a) * flat - e.x) * w; e.y += (at(cam.x, -cam.z) + Math.sin(tilt) * cam.d - e.y) * w; e.z += (cam.z + Math.cos(a) * flat - e.z) * w; ang.x += (ya - ang.x) * w; ang.y += (-tilt - ang.y) * w;
      api.shift = tall ? [0, -.14 * w] : [-.42 * w, -.04 * w];   // the things sit where the text is not
    },
    draw(c, dt, calm) {
      const w = api.on; if (w <= 0) return; const px = 2 * Math.tan(c.fov * Math.PI / 360) / H(), show = up(w, .55, .95), tall = upright(), big = tall ? 74 : 104; c.getWorldDirection(f);
      const size = (s, want) => { const d = q.copy(s.position).sub(c.position).dot(f) * px * want; s.scale.set(d, d * 1.25, 1); };
      me.visible = show > .01; me.position.set(you.x, you.h + 5, -you.y); size(me, (tall ? 40 : 54) * show); if (!calm) me.position.y += Math.abs(Math.sin(now * 2.2)) * 3;
      for (const o of ways) { const grow = calm ? 1 : smooth(clamp((now - since - o.wait) / .8)), u = o.g.u, want = up(grow, .8, 1) * show;
        u.uA.value = -99; u.uB.value = o.T.L * grow + 1; u.uO.value = show; o.g.visible = show > .02;
        o.v += (want - o.k) * 130 * dt; o.v *= Math.exp(-dt * 13); o.k = calm ? want : clamp(o.k + o.v * dt, 0, 1.4);
        o.s.visible = o.k > .02; o.s.position.set(o.x, o.h + 8, -o.y); size(o.s, big * o.k); }
      for (let i = old.length - 1; i >= 0; i--) { const o = old[i], l = 1 - clamp((now - o.end) / .28); if (l <= 0) { drop(o); old.splice(i, 1); continue; } o.g.u.uO.value = l * show; o.g.visible = true; size(o.s, big * o.k * l); }
      spread(c, big);
    },
    // A tap on a sticker says what it is, a tap on the city puts you there.
    tap(x, y, c) {
      if (api.on < .9) return null; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / W() * 2 - 1, 1 - y / H() * 2), c);
      const hit = r.intersectObjects(ways.filter(o => o.k > .5).map(o => o.s))[0], o = hit && ways.find(o => o.s === hit.object); if (o) { o.v += 9; return {s: o.s, text: KINDS[o.kind].word + (o.name ? " · " + o.name.replace(/ - Zürich$/, "") : "")}; }
      const d = r.ray.direction, p = r.ray.origin; if (d.y > -.05) return null;
      let g = you.h; for (let i = 0; i < 4; i++) { q.copy(p).addScaledVector(d, (g + 6 - p.y) / d.y); g = at(q.x, -q.z); }
      chosen = true; stand(clamp(q.x, X0, X1), clamp(-q.z, Y0, Y1)); return {};
    }};
  // Stickers that would lie on each other step aside, as on the Charte.
  function spread(c, big) {
    const on = (p, o) => { const v = q.copy(p).project(c); return {o, x: (v.x + 1) / 2 * W(), y: (1 - v.y) / 2 * H()}; }, L = ways.filter(o => o.s.visible).map(o => on(o.s.position, o)), F = on(me.position), P = L.map(l => ({x: l.x, y: l.y})), gap = upright() ? 68 : 110;
    for (let n = 0; n < 14; n++) for (let i = 0; i < P.length; i++) {
      for (let j = 0; j <= i; j++) { const own = j === i, b = own ? F : P[j], dx = P[i].x - b.x || .1 * (i + 1), dy = (P[i].y - b.y) * .85 || .1, d = Math.hypot(dx, dy); if (d >= gap) continue;
        const m = (gap - d) / d * (own ? .6 : .5); P[i].x += dx * m; P[i].y += dy * m; if (!own) { b.x -= dx * m; b.y -= dy * m; } }
      P[i].x = clamp(P[i].x, gap * .6, upright() ? W() - gap * .6 : W() * .41); }
    L.forEach(({o, x, y}, i) => { o.dx = (o.dx ?? 0) + (P[i].x - x - (o.dx ?? 0)) * .2; o.dy = (o.dy ?? 0) + (P[i].y - y - (o.dy ?? 0)) * .2;
      const s = o.s, px = big * Math.max(.01, o.k); s.center.set(.5 - o.dx / px, o.dy / (px * 1.25)); });
  }
  return api;
}

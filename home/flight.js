// Flight through Zürich. Buildings: swissBUILDINGS3D roofs, walls are built here from the roof edges.
// Axes: x east, z south, y up, in metres, origin 2683300/1247500 (LV95), y 0 = lake level.
import * as THREE from "three";
import {nearby} from "./near.js";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = Math.min(innerWidth, innerHeight) < 761;
const canvas = document.getElementById("gl");
const SZENE = ["rap", "drag", "techno", "jazz", "comedy", "oper", "punk", "flohmi"];
const secs = [...document.querySelectorAll("main>section")];
const deck = document.getElementById("deck");
deck.innerHTML = SZENE.map((s, i) => `<img data-src="home/scenes/${s}.webp" alt="" style="--i:${i}">`).join("");
const cards = [...deck.children];
// The cards come later in the flight, so they wait until the city is here.
const dress = () => cards.forEach(c => { if (c.dataset.src) { c.src = c.dataset.src; delete c.dataset.src; c.decode?.().catch(() => {}); } });
setTimeout(dress, 9000); (self.early?.["home/city.txt"] ?? Promise.resolve()).then(r => r?.clone().arrayBuffer()).then(dress, dress);

// Camera stops: [eye x, y, z, look x, y, z, light: -1 day, 0 dusk, 1 night], one per section, z = -north.
// Stop 5 is only a start value: there the camera follows the last tram. At the last stop the sun comes up again.
const STOPS = [
  [  40,  64,  800,  110,  44,  300, -1],
  [ -10,  66,  640,  130,  48, -420, -0.95],
  [  70, 215,  640,   44,  10,  120, -0.5],
  [ 150, 270,  240,  290,  20, -900, -0.05],
  [-640, 130, -330,-1180,  30, -590, 0.6],
  [-1130, 60, 200,-1830,  30,  380, 1],
  [ 820, 860, -1500, -560,  0,  260, 1],
  [ 330, 225, -1560, 1440, 128,  900, -0.42],
];
// A phone held upright has its own flight: closer and lower, with one clear motif in the lower half and calm sky for the headline.
const TALL = [
  [ 100, 104,  665,   90,  34,  290, -1],
  [-130, 112,  430,  180,  34,  300, -0.95],
  [ 112, 196,  490,    0,   4,  150, -0.5],
  [ 250, 124,  -95,  152,  34, -700, -0.05],
  [-960, 118,  -40,-1150,  84, -640, 0.6],
  [-1130, 60,  200,-1830,  30,  380, 1],
  [ 400, 470, -850, -215,  56,  210, 1],
  [  60, 150, -420,  800, 116,  480, -0.42],
];
const STICKERS = [
  ["gluehwii",330,-740],["vorhang",393,-892],["billet",560,-560],["kafitasse",-150,-300],["brunne",-43,-20],["buecherstapel",280,129],["floss",-90,-560],["cocktail",190,-500],
  ["alpesicht",397,387],["velo",-160,470],["sprungbrett",78,-541],["bilderrahme",498,-301],["gedeck",470,470],["zwei-ue",330,-60],
  ["discochugle",-1108,532],["kebab",-1010,470],["longdrink",-1040,650],["popcorn",-1175,998],["karaoke",-930,420],["ghettoblaster",-1200,640],
  ["buecherwage",330,330],["leselampe",120,620],["baenkli",60,980],["kebab",20,1500],["ballon",420,1150],["saxofon",-1690,1640],["skateboard",-1310,1240],["pingpong",-651,283],["schwimmsack",-818,1393],["marktstand",-822,58],["plattespieler",-1560,1330],
];

const NAMES = {gluehwii: "Wiehnachtsmärt", vorhang: "Theater", billet: "Konzert", kafitasse: "Kafi", brunne: "Trinkbrunne", buecherstapel: "Lernplatz", floss: "Uf em Wasser", cocktail: "Bar", alpesicht: "Ussicht", velo: "Züri Velo", sprungbrett: "Badi",
  bilderrahme: "Museum", gedeck: "Mensa", "zwei-ue": "Date-Spot", buecherwage: "Bibliothek", leselampe: "Lernplatz", baenkli: "Bänkli", kebab: "Kebab", ballon: "Fäscht", discochugle: "Party", longdrink: "Bar", popcorn: "Kino", karaoke: "Karaoke",
  ghettoblaster: "Rap", saxofon: "Jazz", skateboard: "Skatepark", pingpong: "Pingpong", schwimmsack: "Limmatschwumm", marktstand: "Märt", plattespieler: "Clubnacht"};

let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: "high-performance"}); }
catch { renderer = null; }

const U = {uT:{value:0}, uGrow:{value:0}, uNight:{value:0}, uDay:{value:1}, uTop:{value:new THREE.Color()}, uMid:{value:new THREE.Color()}, uHor:{value:new THREE.Color()}, uSnow:{value:0}, uHeat:{value:0}, uSun:{value:new THREE.Vector3(-.82,.34,.42).normalize()}, uDawn:{value:0}};
const FOG = `uniform float uNight,uDay,uT,uGrow,uSnow,uHeat,uDawn;uniform vec3 uTop,uMid,uHor,uSun;
vec3 skyc(float h){h=clamp(h,0.,1.);return h<.16?mix(uHor,uMid,h/.16):mix(uMid,uTop,smoothstep(.16,.62,h));}
vec3 fog(vec3 c,float d,float y){float f=1.-exp(-pow(d/(2300.+cameraPosition.y*2.6),2.1));f*=mix(1.,.72,clamp(y/140.,0.,1.));f*=1.-.35*uDay;return mix(c,mix(uHor,uMid,.35)*mix(1.,.8,uNight),clamp(f,0.,1.));}
vec3 lit(float s){vec3 d=mix(vec3(.895,.885,.90),vec3(1.05,1.03,1.),s),k=mix(vec3(.50,.40,.62),vec3(1.02,.72,.64),s),n=mix(vec3(.165,.18,.31),vec3(.235,.255,.43),s);return mix(mix(k,n,uNight),d,uDay);}
float rim(vec2 p){vec2 q=vec2(min(p.x+2850.,2050.-p.x),min(p.y+2750.,2250.-p.y));return 1.-smoothstep(60.,800.,820.-length(max(820.-q,0.)));}
vec3 hills(){return mix(mix(uMid,uTop,.42)*mix(.95,.75,uNight),mix(vec3(.44,.60,.90),vec3(.40,.36,.72),uDawn),uDay);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;

// The page's head starts both downloads, long before this script is there.
const load = url => (self.early?.[url] ?? fetch(url)).then(r => { if (!r.ok) throw new Error(url + " " + r.status); return r; });
function unpack(b64) {
  return new Response(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
}

function cityData(buf) {
  const dv = new DataView(buf), nb = dv.getUint32(0, true), nv = dv.getUint32(4, true), nt = dv.getUint32(8, true);
  let o = 12;
  const take = (T, n) => { const a = new T(buf.slice(o, o + n * 2)); o += n * 2; return a; };
  const cv = take(Uint16Array, nb), ct = take(Uint16Array, nb), base = take(Int16Array, nb);
  const X = take(Int16Array, nv), Y = take(Int16Array, nv), Z = take(Int16Array, nv);
  const A = take(Uint16Array, nt), B = take(Uint16Array, nt), C = take(Uint16Array, nt);
  for (const a of [X, Y, Z]) for (let i = 1; i < nv; i++) a[i] += a[i - 1];
  // Chunks of 500 m so that what is behind the camera is not drawn.
  const chunks = new Map(); let v = 0, t = 0;
  const heat = (x, y) => HEAT.reduce((m, [a, b, r, h]) => Math.max(m, h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r))), 0);
  for (let b = 0; b < nb; b++) {
    const key = Math.floor(X[v] / 1000) + "," + Math.floor(Y[v] / 1000);
    let c = chunks.get(key); if (!c) chunks.set(key, c = {p: [], i: [], w: [], bp: [], bi: [], bw: []});
    const off = c.p.length / 3, n = cv[b], bz = base[b] / 2, r = ((b * 2654435761) >>> 0) % 997 / 997;
    // landmarks that are lit at night
    let lit = 0; const mx = X[v] / 2, my = Y[v] / 2, ht = heat(Math.round(mx / 90) * 90, Math.round(my / 90) * 90) * (.72 + .28 * r);
    for (const [lx, ly, rad, kind] of [[196,-328,38,1],[-8,-375,34,2],[-55,-220,26,1],[259,18,22,2]]) if (Math.hypot(mx - lx, my - ly) < rad) lit = kind;
    let top = 0; for (let k = 0; k < n; k++) top = Math.max(top, Z[v + k] / 2); if (top - bz > 78 && !lit) lit = 3;
    for (let k = 0; k < n; k++) { c.p.push(X[v + k] / 2, Z[v + k] / 2, -Y[v + k] / 2); c.w.push(bz, r, lit, ht); }
    const edge = new Map();
    for (let k = 0; k < ct[b]; k++) {
      const q = [A[t + k], B[t + k], C[t + k]]; c.i.push(off + q[0], off + q[1], off + q[2]);
      for (let e = 0; e < 3; e++) { const a = q[e], d = q[(e + 1) % 3], id = a < d ? a * 65536 + d : d * 65536 + a; edge.set(id, edge.has(id) ? null : [a, d]); }
    }
    const low = new Map();
    const down = k => { if (!low.has(k)) { low.set(k, c.p.length / 3); c.p.push(X[v + k] / 2, bz, -Y[v + k] / 2); c.w.push(bz, r, lit, ht); } return low.get(k); };
    for (const e of edge.values()) if (e) { const [a, d] = e, a2 = down(a), d2 = down(d); c.i.push(off + a, a2, off + d, off + d, a2, d2); }
    // The same house as a plain box, for when it is far away: turned like its longest roof edge.
    { let bx = 1, by = 0, bl = 0; for (const e of edge.values()) if (e) { const x = X[v + e[1]] - X[v + e[0]], y = Y[v + e[1]] - Y[v + e[0]], l = x * x + y * y; if (l > bl) { bl = l; bx = x; by = y; } }
      const l = Math.hypot(bx, by) || 1; bx /= l; by /= l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, zs = 0;
      for (let k = 0; k < n; k++) { const x = X[v + k] / 2, y = Y[v + k] / 2, a = x * bx + y * by, q = -x * by + y * bx; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, q); b1 = Math.max(b1, q); zs += Z[v + k] / 2; }
      const z = Math.max(bz + 3, zs / n * .7 + top * .3), o = c.bp.length / 3, add = (a, q, y) => { c.bp.push(a * bx - q * by, y, -(a * by + q * bx)); c.bw.push(bz, r, lit, ht); };
      for (const y of [z, bz]) { add(a0, b0, y); add(a1, b0, y); add(a1, b1, y); add(a0, b1, y); }
      c.bi.push(o, o + 1, o + 2, o, o + 2, o + 3); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; c.bi.push(o + k, o + 4 + k, o + m, o + m, o + 4 + k, o + 4 + m); } }
    v += n; t += ct[b];
  }
  return [...chunks.values()].map(c => ({p: new Float32Array(c.p), w: new Float32Array(c.w), i: new Uint32Array(c.i), bp: new Float32Array(c.bp), bw: new Float32Array(c.bw), bi: new Uint32Array(c.bi)}));
}
// Unpacking the city takes a phone about a second: a worker does it, so that text and scrolling stay free.
async function loadCity() {
  const raw = await (await load("home/city.txt")).arrayBuffer(), here = () => unpack(new TextDecoder().decode(raw)).then(cityData);
  return new Promise((ok, no) => {
    const src = `const HEAT=${JSON.stringify(HEAT)};${unpack};${cityData};onmessage=e=>unpack(new TextDecoder().decode(e.data)).then(cityData).then(r=>postMessage(r,r.flatMap(c=>Object.values(c).map(a=>a.buffer))),()=>postMessage(null))`;
    const w = new Worker(URL.createObjectURL(new Blob([src], {type: "text/javascript"}))); w.onerror = () => no(new Error("worker"));
    w.onmessage = e => { w.terminate(); e.data ? ok(e.data) : no(new Error("city")); }; w.postMessage(raw);
  }).catch(here);
}
function cityMeshes(data) {
  const mat = new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec4 w;varying vec3 P,V;varying vec4 W;${FOG}
    void main(){W=w;vec3 p=position;float g=clamp(uGrow*1.7-length(p.xz-vec2(100.,250.))/2900.,0.,1.);g=1.-pow(1.-g,3.);g*=1.+.12*sin(g*3.1416);
    p.y=mix(w.x-2.,p.y,g*(1.-.8*rim(p.xz)));if(p.y>w.x+2.)p.y+=w.w*uHeat*300.;P=p;vec4 m=viewMatrix*vec4(p,1.);V=m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `precision highp float;varying vec3 P,V;varying vec4 W;${FOG}
    void main(){vec3 n=normalize(cross(dFdx(V),dFdy(V)));if(dot(n,V)>0.)n=-n;n=n*mat3(viewMatrix);
    float d=length(V);bool roof=abs(n.y)>.3;
    float s=max(dot(n,uSun),0.);
    // Materials of the app's map: cream houses, some with a rose roof; the light of the hour does the rest.
    vec3 m=roof?(W.y>.52?vec3(.965,.79,.71):vec3(.965,.925,.885)):vec3(.945,.885,.835);
    if(W.z>1.5&&W.z<2.5&&P.y-W.x>16.)m=vec3(.50,.80,.68);if(W.z>2.5)m=vec3(.62,.84,.86);
    vec3 c=m*lit(s)*(.95+.10*W.y)*mix(.80,1.,clamp((P.y-W.x)/14.,0.,1.));
    if(W.z>.5&&W.z<2.5){float up=1.-clamp((P.y-W.x)/70.,0.,1.);c=mix(c,vec3(1.,.72,.36)*(.30+.75*up)*(roof?.5:.72+.3*s),(.22+.62*uNight)*(1.-uDay));}
    if(!roof&&(W.z<.5||W.z>2.5)){float far=smoothstep(900.,1500.,d);if(far<1.){vec2 t=normalize(vec2(n.z,-n.x)+1e-5);vec2 q=vec2(dot(P.xz-floor(P.xz/62.)*62.,t)/3.1,(P.y-W.x)/3.3);vec2 id=floor(q),f=fract(q);
      vec2 aa=fwidth(q);float k=max(aa.x,aa.y);vec2 e=clamp(aa*.75,.001,.5);
      float win=smoothstep(.27-e.x,.27+e.x,f.x)*(1.-smoothstep(.73-e.x,.73+e.x,f.x))*smoothstep(.26-e.y,.26+e.y,f.y)*(1.-smoothstep(.78-e.y,.78+e.y,f.y));
      float h=hash(id+floor(W.y*917.)),on=step(.84-.24*uNight+.4*uDay,h);
      vec3 wc=h>.965?vec3(.55,.92,1.):mix(vec3(1.,.66,.24),vec3(1.,.88,.45),fract(h*31.));
      float vis=1.-smoothstep(.45,1.3,k);
      c=mix(c,c*mix(.74,.86,uDay),win*(1.-on)*vis*.8);c=mix(c,wc*1.12,win*on*vis);c+=vec3(1.,.62,.25)*(1.-vis)*.10*(.4+uNight)*(1.-uDay)*step(.5,fract(W.y*7.));}}
    if(uSnow>.001&&roof){float k=smoothstep(.0,.35,uSnow*1.35-hash(floor(P.xz/2.2))*.3-.05);c=mix(c,mix(vec3(.74,.83,.98),vec3(1.),s*.9+.1),k*(.94-.1*uNight));}
    if(uHeat>.001){float a=clamp((P.y-W.x)/290.,0.,1.);vec3 hc=a<.33?mix(vec3(.30,.12,.62),vec3(.86,.18,.62),a*3.):a<.66?mix(vec3(.86,.18,.62),vec3(1.,.46,.16),a*3.-1.):mix(vec3(1.,.46,.16),vec3(1.,.90,.22),a*3.-2.);
      float sd=roof?1.12:.66+.34*abs(n.x);c=mix(c,hc*sd,uHeat*smoothstep(.05,.16,W.w));c=mix(c,c*.72,uHeat*(1.-smoothstep(.05,.16,W.w)));}
    c=mix(fog(c,d,P.y),hills(),rim(P.xz)*.9);gl_FragColor=vec4(c,1.);}`, });
  const g = new THREE.Group();
  const mesh = (p, w, i) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(p, 3)); geo.setAttribute("w", new THREE.BufferAttribute(w, 4));
    geo.setIndex(new THREE.BufferAttribute(i, 1)); geo.computeBoundingSphere(); geo.boundingSphere.radius += 40; const m = new THREE.Mesh(geo, mat); m.renderOrder = 5; g.add(m); return m; };
  // The detailed houses of a block are only made if the flight ever comes near it.
  g.blocks = data.map(c => { const far = mesh(c.bp, c.bw, c.bi), b = {far, ball: far.geometry.boundingSphere, near: null, make() { b.near ??= mesh(c.p, c.w, c.i); }}; return b; });
  return g;
}

function ground(geo) {
  const G = geo.grid, w = (G.nx - 1) * G.s, h = (G.ny - 1) * G.s, R = small ? 2048 : 4096;
  const cv = Object.assign(document.createElement("canvas"), {width: R, height: R}), x = cv.getContext("2d");
  const px = p => [(p[0] - G.x) / w * R, (1 - (p[1] - G.y) / h) * R], m = R / w;
  x.fillStyle = "#000"; x.fillRect(0, 0, R, R);
  const ring = r => { r.forEach((p, i) => i ? x.lineTo(...px(p)) : x.moveTo(...px(p))); x.closePath(); };
  const fill = (ps, col) => { x.fillStyle = col; for (const p of ps) { x.beginPath(); p.forEach(ring); x.fill("evenodd"); } };
  const line = (ls, col, wd) => { x.strokeStyle = col; x.lineWidth = wd * m; x.lineJoin = x.lineCap = "round"; for (const l of ls) { x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...px(p)) : x.moveTo(...px(p))); x.stroke(); } };
  x.globalCompositeOperation = "lighter";
  fill(geo.park, "#0f0"); 
  x.globalCompositeOperation = "source-over"; fill(geo.water, "#f00");
  x.globalCompositeOperation = "lighter"; line(geo.rail, "#003", 3); line(geo.road, "#00a", 9);
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  // The measured ground, and around it a wide skirt up to the hills, so that the city has no edge.
  const out = [250, 700, 1500, 3200], N = out.length, nx = G.nx + 2 * N, ny = G.ny + 2 * N, pos = [], uv = [], ix = [];
  const axis = (i, n, o, s) => i < N ? o - out[N - 1 - i] : i >= N + n ? o + (n - 1) * s + out[i - N - n] : o + (i - N) * s, cl = (i, n) => clamp(i - N, 0, n - 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = cl(i, G.nx), b = cl(j, G.ny); pos.push(axis(i, G.nx, G.x, G.s), G.z[b * G.nx + a], -axis(j, G.ny, G.y, G.s)); uv.push(a / (G.nx - 1), b / (G.ny - 1));
    if (i && j) { const k = j * nx + i; ix.push(k - nx - 1, k - nx, k, k - nx - 1, k, k - 1); } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); pg.setIndex(ix);
  const mat = new THREE.ShaderMaterial({uniforms: {...U, map: {value: tex}}, depthWrite: false, vertexShader: `varying vec3 P;varying vec2 q;void main(){q=uv;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader: `precision highp float;varying vec3 P;varying vec2 q;uniform sampler2D map;${FOG}
    void main(){vec3 m=texture2D(map,q).rgb;float rk=rim(P.xz);m.gb*=1.-smoothstep(.2,.9,rk);float d=distance(cameraPosition,P);
    vec3 c=mix(vec3(.955,.935,.915),vec3(.74,.90,.70),m.g)*lit(.55);
    c=mix(c,mix(mix(vec3(.42,.36,.58),vec3(.235,.255,.40),uNight),vec3(.70,.755,.835),uDay),smoothstep(.05,.62,m.b));
    c=mix(c,mix(vec3(.90,.94,1.),vec3(.76,.82,.93),smoothstep(.05,.62,m.b)),uSnow*.9);
    float wt=smoothstep(.42,.58,m.r);if(wt>0.){vec3 v=normalize(P-cameraPosition);float g=pow(1.-abs(v.y),3.);
      vec3 w=mix(mix(vec3(.26,.50,.80),vec3(.07,.13,.36),uNight),vec3(.60,.867,1.),uDay*(1.-.45*uDawn));w=mix(w,skyc(.12),g*mix(.42,.22,uDay));w+=uDawn*vec3(1.,.50,.25)*pow(max(dot(normalize(v.xz),normalize(uSun.xz)),0.),14.)*.7*g;
      vec2 r=vec2(P.x/46.,P.z/9.);r.x+=hash(vec2(floor(r.y),1.))*9.+uT*(hash(vec2(floor(r.y),2.))-.5)*.16;
      float st=step(.80,hash(floor(r)))*smoothstep(.08,.16,fract(r.y))*(1.-smoothstep(.24,.32,fract(r.y)))*smoothstep(0.,.1,fract(r.x))*(1.-smoothstep(.7,.8,fract(r.x)));
      w+=mix(vec3(.5,.36,.40),vec3(.6,.42,.2),uNight)*mix(vec3(1.),vec3(.5,.5,.4),uDay)*st*.6*exp(-d/1500.);c=mix(c,w,wt);}
    gl_FragColor=vec4(mix(fog(c,d,0.),hills(),rim(P.xz)),1.);}`});
  const mesh = new THREE.Mesh(pg, mat); mesh.renderOrder = 1; mesh.frustumCulled = false;
  const at = (X, N) => { const i = Math.max(0, Math.min(G.nx - 2, Math.floor((X - G.x) / G.s))), j = Math.max(0, Math.min(G.ny - 2, Math.floor((N - G.y) / G.s)));
    const a = (X - G.x) / G.s - i, b = (N - G.y) / G.s - j, z = (I, J) => G.z[J * G.nx + I];
    return Math.max(1, (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b); };
  return {mesh, at};
}

// Where the «Mis Züri» towers grow: x, y (north), radius, height share.
const HEAT = [[-1500,-420,260,1],[-1080,480,240,.86],[330,240,250,.78],[-60,-120,190,.6],[470,-820,220,.7],[-1750,1430,260,.66],[260,1650,260,.5],[-640,-900,220,.42],[-700,1500,200,.36],[900,-300,200,.4]];

// The real skyline seen from the city: elevation of the near hills and of the Alps for every degree.
function horizon(h) {
  const d = new Uint16Array(360 * 4), f = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < 360; i++) { d[i * 4] = f(h[i * 2] * 1.3e-4 + .009); d[i * 4 + 1] = f(h[i * 2 + 1] * 3.1e-4 + .004); }
  const t = new THREE.DataTexture(d, 360, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// A line on the ground, sampled every 10 m, with the place and direction at any distance along it.
function track(P, at) {
  const pts = []; let L = 0;
  P.forEach((b, i) => { if (!i) { pts.push([b[0], b[1], 0]); return; } const a = P[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 10));
    for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, L + l * k / n]); L += l; });
  const ys = pts.map(p => at(p[0], p[1]));
  const y = ys.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 4); k <= Math.min(ys.length - 1, i + 4); k++) { s += ys[k]; n++; } return Math.max(s / n, ys[i]); });
  const get = (s, o) => { s = clamp(s, 0, L); let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; pts[m][2] <= s ? a = m : b = m; }
    const p = pts[a], q = pts[b], f = (s - p[2]) / ((q[2] - p[2]) || 1); return o.set(p[0] + (q[0] - p[0]) * f, y[a] + (y[b] - y[a]) * f, -(p[1] + (q[1] - p[1]) * f)); };
  return {pts, y, L, get};
}
function ribbon(tracks, half, up) {
  const p = [], q = [], ix = [];
  tracks.forEach((T, j) => T.pts.forEach((c, i) => {
    const a = T.pts[Math.max(0, i - 1)], b = T.pts[Math.min(T.pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * half, ny = (b[0] - a[0]) / l * half, k = p.length / 3, y = T.y[i] + up;
    p.push(c[0] + nx, y, -c[1] - ny, c[0] - nx, y, -c[1] + ny); q.push(c[2], j, T.per || 1, -1, c[2], j, T.per || 1, 1); if (i) ix.push(k - 2, k - 1, k, k, k - 1, k + 1); }));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("q", new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix); return g;
}
const RV = `attribute vec4 q;varying vec4 Q;varying vec3 P;void main(){Q=q;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;

// Rails: a thin line in the light of the hour, with the glow each tram leaves behind at night.
const SPEED = 15;
function rails(tracks) {
  const m = new THREE.Mesh(ribbon(tracks, 1.8, 3), new THREE.ShaderMaterial({uniforms: U, side: 2, transparent: true, depthWrite: false, vertexShader: RV,
    fragmentShader: `precision highp float;varying vec4 Q;varying vec3 P;${FOG}void main(){float d=distance(cameraPosition,P),b=mod(uT*${SPEED}.+Q.y*173.-Q.x,Q.z);
    float tail=pow(clamp(1.-b/240.,0.,1.),2.4);vec3 c=mix(vec3(.10,.68,1.),vec3(.18,.22,.75),uDay);
    gl_FragColor=vec4(c,(.14+tail*(.8-.6*uDay))*exp(-pow(d/2100.,2.))*clamp(uGrow*2.-1.,0.,1.)*(1.-uHeat)*(1.-.6*uSnow)*(1.-rim(P.xz)));}`}));
  m.renderOrder = 6; m.frustumCulled = false; return m;
}
// A route that draws itself. It also shows, weaker, where a house stands in front of it.
function route(T, col, half, through = true) {
  const u = {...U, uA: {value: 0}, uB: {value: 0}, uO: {value: 0}, uC: {value: new THREE.Vector3(...col)}}, g = ribbon([T], half, 4), grp = new THREE.Group();
  for (const back of through ? [0, 1] : [0]) {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: u, side: 2, transparent: true, depthWrite: false, depthFunc: back ? THREE.GreaterDepth : THREE.LessEqualDepth, vertexShader: RV,
      fragmentShader: `precision highp float;varying vec4 Q;varying vec3 P;uniform float uT,uA,uB,uO;uniform vec3 uC;void main(){float on=smoothstep(uA,uA+60.,Q.x+1.)*(1.-step(uB,Q.x));if(on*uO<.01)discard;
      float e=abs(Q.w),wv=smoothstep(.75,1.,sin((Q.x-uT*38.)*.105));vec3 c=mix(uC,vec3(1.),wv*.7);c=mix(c,vec3(1.),smoothstep(.68,.74,e));gl_FragColor=vec4(c,on*uO*${back ? ".8" : "1."});}`}));
    m.renderOrder = 6.5 + back * .1; m.frustumCulled = false; grp.add(m);
  }
  grp.u = u; return grp;
}

// Solid little things that share one look: trams, ships.
const SOLID = body => new THREE.ShaderMaterial({uniforms: U, vertexShader: `varying vec3 L,P,N;void main(){L=position;vec4 p=instanceMatrix*vec4(position,1.);P=p.xyz;N=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `precision highp float;varying vec3 L,P,N;${FOG}void main(){float s=max(dot(normalize(N),uSun),0.);vec3 c;float glow=0.;${body}
  vec3 lt=mix(mix(vec3(.62,.42,.62),vec3(1.05,.72,.62),s),vec3(.24,.28,.58),uNight);lt=mix(lt,mix(vec3(.72,.80,.98),vec3(1.04),s),uDay);c=mix(c*lt,c,glow);gl_FragColor=vec4(fog(c,distance(cameraPosition,P),P.y),1.);}`});
function trams(n) {
  // One wagon part, 1 x 1 x 1, long side along z. Blue below, white above, a band of windows.
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), SOLID(`float y=L.y+.5;c=y<.36?vec3(.10,.30,.70):vec3(.97,.97,.95);
    float side=step(.45,abs(L.x)),w=step(.42,y)*step(y,.76);if(abs(L.z)<.492){float f=fract((L.z+.5)*4.);if(side*w>.5&&f>.1&&f<.9){c=mix(vec3(.12,.16,.34),vec3(1.,.80,.42),max(uNight,.55*(1.-uDay)));glow=max(uNight,.55*(1.-uDay));}}
    if(abs(L.z)>.49&&w>.5){c=mix(vec3(.12,.16,.34),vec3(1.,.84,.5),uNight);glow=uNight;}if(L.y>.49){c=vec3(.86,.88,.92);if(abs(L.x)<.2&&abs(L.z)<.3)c*=.8;c*=1.+uNight*.9;}`), n * 5);
  m.frustumCulled = false; m.renderOrder = 5; return m;
}
const O = new THREE.Object3D(), pA = new THREE.Vector3(), pB = new THREE.Vector3();
function placeTram(mesh, i, T, s, k = 1.35) {
  for (let j = 0; j < 5; j++) {
    const c = s - (j * 8.9 + 4.4) * k; T.get(c - 3.6 * k, pB); T.get(c + 3.6 * k, pA);
    const out = c < 6 || c > T.L - 6; O.position.set((pA.x + pB.x) / 2, (pA.y + pB.y) / 2 + 2.6 * k, (pA.z + pB.z) / 2); O.lookAt(pA.x, pA.y + 2.6 * k, pA.z);
    O.scale.set(2.5 * k, out ? .001 : 3.7 * k, 8.5 * k); O.updateMatrix(); mesh.setMatrixAt(i * 5 + j, O.matrix);
  }
}

function trees(b64, at) {
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), a = new Int16Array(raw.buffer), n = Math.floor(a.length / 2 / (small ? 2.5 : 1.6));
  const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.ShaderMaterial({uniforms: U, vertexShader: `varying vec3 P;varying float R;uniform float uGrow;void main(){vec3 o=instanceMatrix[3].xyz;R=fract(o.x*.137+o.z*.071);
    float k=smoothstep(34.,70.,distance(o,cameraPosition))*clamp(uGrow*2.4-1.2,0.,1.);vec3 p=o+mat3(instanceMatrix)*position*k;P=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;varying vec3 P;varying float R;${FOG}void main(){vec3 n=normalize(cross(dFdx(P),dFdy(P)));n*=sign(dot(n,cameraPosition-P));float s=max(dot(n,uSun),0.);
    vec3 c=mix(vec3(.44,.76,.50),vec3(.58,.84,.58),R)*lit(s*.9);
    c=mix(c,mix(vec3(.70,.80,.96),vec3(1.),s),uSnow*smoothstep(.05,.5,n.y));c=mix(c,c*.6,uHeat);gl_FragColor=vec4(mix(fog(c,distance(cameraPosition,P),P.y),hills(),rim(P.xz)*.9),1.);}`}), n);
  for (let i = 0; i < n; i++) { const x = a[i * 2], y = a[i * 2 + 1], r = 3.1 + (i * 7919 % 100) / 34; O.position.set(x, at(x, y) + r * 1.25, -y); O.rotation.set(0, i, 0); O.scale.set(r, r * 1.35, r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
  O.rotation.set(0, 0, 0); m.frustumCulled = false; m.renderOrder = 5; return m;
}

function inside(polys, x, y) { return polys.some(p => p.reduce((r, ring) => { let c = r; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }, false)); }
function boats(water) {
  const g = new THREE.BufferGeometry(), tri = (...a) => a.flat(), hull = [[0,.6,-4.6],[1.5,.6,0],[1.2,.6,3.6],[-1.2,.6,3.6],[-1.5,.6,0]], low = hull.map(([x, , z]) => [x * .6, -.4, z * .86]), v = [];
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; v.push(...hull[i], ...low[j], ...low[i], ...hull[i], ...hull[j], ...low[j]); if (i > 0 && i < 4) v.push(...hull[0], ...hull[i + 1], ...hull[i]); }
  v.push(...tri([0,1,-.6],[0,12,-.4],[1.3,1.6,3.4]), ...tri([0,1,-1.1],[.7,1.2,-4.4],[0,10,-.7]));
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const spots = []; for (let i = 0; i < 900 && spots.length < 26; i++) { const x = -700 + (i * 367 % 1500), y = -1000 - (i * 211 % 1150); if ([[0,0],[60,0],[-60,0],[0,60],[0,-60]].every(([a, b]) => inside(water, x + a, y + b)) && spots.every(s => Math.hypot(s[0] - x, s[1] - y) > 90)) spots.push([x, y]); }
  const mat = SOLID(`c=L.y>9.2?vec3(1.,.36,.10):L.y>.9?vec3(1.,.99,.95):vec3(.95,.93,.90);glow=.35*(1.-uNight)*step(.9,L.y);`); mat.side = 2;
  const m = new THREE.InstancedMesh(g, mat, spots.length); m.frustumCulled = false; m.renderOrder = 5;
  m.tick = t => spots.forEach(([x, y], i) => { const w = t * .02 + i; O.position.set(x + Math.sin(w) * 34, .9, -y + Math.cos(w * .8) * 26); O.rotation.set(Math.sin(t * .9 + i) * .03, i * 1.3 + w * .4, .10 + Math.sin(t * .7 + i * 2) * .05); O.scale.setScalar(1.7); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; });
  m.tick(0); O.rotation.set(0, 0, 0); return m;
}

function flakes() {
  const n = small ? 900 : 1900, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({uniforms: {...U, px: {value: 1}}, transparent: true, depthWrite: false, vertexShader: `uniform float uT,uSnow,px;varying float a;void main(){vec3 B=vec3(260.,170.,260.);
    vec3 w=position*B+vec3(uT*7.+sin(uT*.8+position.y*40.)*3.,-uT*(17.+position.x*9.),uT*3.);vec3 p=mod(w-cameraPosition,B)-B*.5+cameraPosition;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    a=step(position.z,uSnow*1.05)*smoothstep(130.,80.,-v.z)*smoothstep(4.,14.,-v.z);gl_PointSize=px*clamp((1.+position.x)*430./-v.z,2.5,20.);}`,
    fragmentShader: `precision mediump float;varying float a;void main(){float r=length(gl_PointCoord-.5);if(r>.5||a<.01)discard;gl_FragColor=vec4(1.,1.,1.,a*(1.-smoothstep(.38,.5,r)));}`}));
  m.frustumCulled = false; m.renderOrder = 8; return m;
}

// Lights over the places where something is on tonight.
function beams(at) {
  const col = [[1,.30,.69],[1,.88,.10],[.10,.80,.55],[.20,.62,1],[1,.42,.12]], g = new THREE.CylinderGeometry(30, 3, 520, 24, 1, true); g.translate(0, 260, 0);
  const grp = new THREE.Group(), u = {value: 0};
  [[-1108,532],[-1010,470],[-1320,640],[-1175,998],[-930,300],[-1690,1040],[-1500,520]].forEach(([x, n], i) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {...U, uB: u, c: {value: new THREE.Vector3(...col[i % 5])}}, side: 2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying float h;varying vec3 N,V;void main(){h=position.y/520.;vec4 v=modelViewMatrix*vec4(position,1.);V=v.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `precision highp float;varying float h;varying vec3 N,V;uniform float uB;uniform vec3 c;void main(){float e=abs(dot(normalize(N),normalize(V)));gl_FragColor=vec4(c*uB*pow(1.-h,1.6)*smoothstep(0.,.75,e)*.62,1.);}`}));
    m.position.set(x, at(x, n) + 8, -n); m.renderOrder = 6.8; m.userData.i = i; grp.add(m); });
  grp.tick = (t, k) => { u.value = k; grp.visible = k > .01; for (const m of grp.children) { const i = m.userData.i; m.rotation.set(Math.sin(t * .5 + i * 1.7) * .32, 0, Math.cos(t * .37 + i * 2.3) * .34); } };
  return grp;
}

// St. Peter shows the time in Zürich, on all four sides of the tower.
function clockFaces() {
  const S = 256, cv = Object.assign(document.createElement("canvas"), {width: S, height: S}), x = cv.getContext("2d"), tex = new THREE.CanvasTexture(cv), grp = new THREE.Group();
  const draw = () => { const [h, m] = new Intl.DateTimeFormat("de-CH", {timeZone: "Europe/Zurich", hour: "2-digit", minute: "2-digit", hour12: false}).format(new Date()).split(":").map(Number);
    x.setTransform(1, 0, 0, 1, S / 2, S / 2); x.fillStyle = "#FFE11A"; x.beginPath(); x.arc(0, 0, S / 2, 0, 7); x.fill(); x.fillStyle = "#15204F"; x.beginPath(); x.arc(0, 0, S * .455, 0, 7); x.fill(); x.strokeStyle = "#FFE11A"; x.lineCap = "round";
    const hand = (a, l, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * l, -Math.cos(a) * l); x.stroke(); };
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 7 : 13; x.beginPath(); x.moveTo(Math.sin(a) * 88, -Math.cos(a) * 88); x.lineTo(Math.sin(a) * 104, -Math.cos(a) * 104); x.stroke(); }
    hand((h % 12 + m / 60) * Math.PI / 6, 56, 17); hand(m * Math.PI / 30, 84, 11); tex.needsUpdate = true; };
  draw(); setInterval(draw, 20000); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({map: tex}), g = new THREE.CircleGeometry(4.7, 40), a0 = Math.atan2(1.7, 10.6);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(g, mat), a = a0 + i * Math.PI / 2; m.position.set(-42.2 + Math.cos(a) * 5.75, 43.6, 217 - Math.sin(a) * 5.75); m.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a)); m.renderOrder = 5; grp.add(m); }
  return grp;
}

function sticker(name) {
  return new Promise(ok => { const im = new Image(); im.onload = () => {
    const c = Object.assign(document.createElement("canvas"), {width: 256, height: 256}); c.getContext("2d").drawImage(im, 0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; ok(t); }; im.onerror = () => ok(null); im.src = `home/stickers/${name}.svg`; });
}

const DAY = ["#4FB2F2", "#93D3FA", "#EAF6FD"], DUSK = ["#2B1F55", "#5E3A7A", "#E39A8C"], NIGHT = ["#0B1029", "#16205A", "#343C78"];
const [y0, d0, n0] = [DAY, DUSK, NIGHT].map(l => l.map(h => { const c = new THREE.Color(); c.set(h); c.convertLinearToSRGB(); return c; }));
const smooth = x => x * x * (3 - 2 * x), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Text: how far each section is through its own scroll, and the camera's place between two stops.
// Sizes are read once per layout, styles are written once per picture and only where something changed:
// reading and writing in turns on every scroll event is what makes a page stutter.
const sky = document.getElementById("sky"), all = document.getElementById("all"), was = new WeakMap();
document.documentElement.classList.add("fly");
const parts = secs.map((s, i) => { const day = clamp(-STOPS[i][6]);   // each text has its own fixed shade, painted once
  s.style.setProperty("--sa", (.46 + day * .28).toFixed(2)); s.style.setProperty("--shade", `${Math.round(20 + day * 2)},${Math.round(9 + day * 36)},${Math.round(41 + day * 95)}`);
  return {s, pin: s.firstElementChild, txt: s.querySelector(".txt"), head: s.querySelector("h1,.txt h2"), note: s.querySelector(".txt p"), pic: s.querySelector(".pic"), top: 0, len: 1}; });
// The section «Wo bisch grad?» stands still for a while: `hold` is that stretch, and its text waits at 0.
const NI = secs.findIndex(s => s.id === "near");
// The texts are fixed and hidden while their section is away, and what is hidden does not exist for a screen reader.
// So each section also holds its words in the page itself, there where its text is on show.
parts.forEach((o, i) => { if (!i || i === parts.length - 1) return;
  const say = Object.assign(document.createElement("div"), {className: "sr twin"}), pic = o.pic.querySelector("img[alt]:not([alt=''])");
  say.append(o.head.cloneNode(true)); o.head.setAttribute("aria-hidden", "true");
  if (i !== NI) { say.append(o.note.cloneNode(true)); o.note.setAttribute("aria-hidden", "true"); }   // this note answers and has the button: it stays
  if (pic) { const p = document.createElement("span"); p.setAttribute("role", "img"); p.setAttribute("aria-label", pic.alt); say.append(p); }
  o.pic.setAttribute("aria-hidden", "true"); o.s.prepend(say); });
// With the Tab key «Min Standort» can be reached from anywhere, and the page flies there.
const locate = document.getElementById("locate");
addEventListener("keydown", ev => { if (ev.key === "Tab") document.documentElement.classList.add("keys"); });
locate.addEventListener("focus", () => { const o = parts[NI], y = scrollY - o.top; if (y < 0 || y > o.hold) scrollTo(0, o.top + o.hold * .2); });
const prog = (o, y) => { const p = y - o.top, base = o.len - o.hold; return p < 0 ? p / base : p < o.hold ? 0 : (p - o.hold) / base; };
let pos = 0, vh = 1, allTop = 1e9, ys = scrollY, yv = 0, pinH = 1, upright = null, ticking = 0, textAt = 0;
const put = (el, k, v) => { let m = was.get(el); if (!m) was.set(el, m = {}); if (m[k] !== v) { m[k] = v; el.style[k] = v; } };
function layout() {
  vh = sky.clientHeight; pinH = parts[0].pin.clientHeight; const u = matchMedia("(max-width:900px) and (orientation:portrait)").matches;
  if (u !== upright) { upright = u; for (const o of parts) for (const el of [o.pin, o.txt, o.head, o.note, o.pic]) if (el) { was.delete(el); el.style.transform = el.style.opacity = el.style.visibility = ""; } }
  for (const o of parts) { o.top = o.s.offsetTop; o.len = Math.max(1, o.s.offsetHeight - vh); o.hold = (o.s.dataset.hold ?? 0) * vh; }
  allTop = parts.at(-1).top + all.offsetTop; wake();
}
function place(y) {
  let best = 0;
  const [g0, g1, share] = upright ? [.84, .40, .20] : [.68, .45, .16];
  for (let i = 0; i < parts.length; i++) { const o = parts[i], p = prog(o, y); if (o.top - y > vh * .5) break;
    if (upright && !i) { best = smooth(clamp((p - .12) / ((o.len + vh * .5) / o.len - .12))); continue; }
    best = i === parts.length - 1 ? i : i + smooth(clamp(p / (g0 + g1))) * share + smooth(clamp((p - g0) / g1)) * (1 - share); }
  return clamp(best, 0, STOPS.length - 1);
}
// Upright, each section has two beats: first the city with a headline and a note, then the phone or the cards, as large as the screen allows.
function beats(y) {
  for (let i = 0; i < parts.length - 1; i++) {
    const o = parts[i], p = prog(o, y), a = i ? Math.min(clamp((p + .27) / .16), clamp((1.12 - p) / .10)) : clamp((.80 - p) / .22), on = a > 0;
    put(o.pin, "visibility", on ? "visible" : "hidden"); if (i === NI) put(o.pin, "pointerEvents", on ? "" : "none"); if (!on) { if (i === NI) put(o.pin, "opacity", "0"); continue; } put(o.pin, "opacity", a.toFixed(3));
    const come = i ? 1 - smooth(clamp((p + .27) / .34)) : 0, go = i ? smooth(clamp((p - .20) / .24)) : smooth(clamp((p - .10) / .66));
    put(o.head, "transform", `translate3d(0,${(come * 70 - go * pinH * .34).toFixed(2)}px,0)`); put(o.head, "opacity", (1 - go).toFixed(3));
    put(o.note, "transform", `translate3d(0,${(come * 130 + go * pinH * .22).toFixed(2)}px,0)`); put(o.note, "opacity", (1 - go).toFixed(3));
    if (o.pic) { const up = 1 - smooth(clamp((p - .20) / .30)), out = smooth(clamp((p - .86) / .26)), turn = clamp((p - .20) / .92) - .5, side = i % 2 ? 1 : -1;
      put(o.pic, "visibility", up < 1 ? "inherit" : "hidden");
      put(o.pic, "transform", `perspective(1100px) translate3d(0,${(up * pinH * 1.08 - out * pinH * 1.02).toFixed(2)}px,0) rotateY(${(turn * -26 * side).toFixed(2)}deg) rotateX(${(up * 16 - out * 14).toFixed(2)}deg) rotate(${((up - out) * 5 * side).toFixed(2)}deg)`); }
    if (o.s.id === "lang") swipe(p, .46, 22);
  }
}
const swipe = (p, from, rate) => { const k = clamp(Math.floor((p - from) * rate), 0, cards.length - 2); if (deck.k !== k) { deck.k = k; deck.style.setProperty("--k", k); cards.forEach((c, j) => c.classList.toggle("gone", j < k)); } };
function text(y) {
  const late = allTop - y < 120; if (late !== text.late) document.body.classList.toggle("late", text.late = late);
  if (upright) return beats(y);
  for (let i = 0; i < parts.length - 1; i++) {
    const o = parts[i], p = prog(o, y), a = Math.min(i ? clamp((p + .52) / .30) : 1, clamp((1.36 - p) / .26)), on = a > 0, m = clamp(p, -.6, 1.4) - .5;
    put(o.pin, "visibility", on ? "visible" : "hidden"); if (i === NI) put(o.pin, "pointerEvents", on ? "" : "none"); if (!on) { if (i === NI) put(o.pin, "opacity", "0"); continue; }
    // The whole overlay is placed here, in the same picture as the city: the browser's own scrolling runs on
    // another clock, and the two together make text and phone tremble.
    put(o.pin, "opacity", a.toFixed(3)); put(o.pin, "transform", `translate3d(0,${(y < o.top ? o.top - y : Math.min(0, o.top + o.len - y)).toFixed(2)}px,0)`); put(o.txt, "transform", `translate3d(0,${(m * -46).toFixed(2)}px,0)`);
    if (o.pic) put(o.pic, "transform", `translate3d(0,${(upright ? (1 - smooth(clamp((p - .02) / .20))) * .72 * pinH : m * -90).toFixed(2)}px,0) rotate(${(m * -3).toFixed(3)}deg)`);
    if (i === NI) { const c = smooth(clamp(p / .26)); put(o.pic, "opacity", c.toFixed(3)); put(o.pic, "transform", `translate3d(0,${((1 - c) * 90 + m * -90).toFixed(2)}px,0) rotate(${(m * -3).toFixed(3)}deg)`); }
    if (o.s.id === "lang") swipe(p, .12, 9);
  }
}
function tick(now) {
  const y = scrollY, dt = Math.min(.05, Math.max(0, now - textAt) / 1000); textAt = now; pos = place(y);
  if (calm || Math.abs(y - ys) > vh * 2) { ys = y; yv = 0; } else { const x = ys - y, j = yv + 20 * x, f = Math.exp(-20 * dt); ys = y + (x + j * dt) * f; yv = (yv - 20 * j * dt) * f; if (Math.abs(ys - y) < .2 && Math.abs(yv) < 6) { ys = y; yv = 0; } }
  text(ys); ticking = ys === y ? 0 : requestAnimationFrame(tick);
}
function wake() { if (!ticking) { textAt = performance.now() - 16; ticking = requestAnimationFrame(tick); } }
addEventListener("scroll", wake, {passive: true}); addEventListener("resize", layout); addEventListener("load", layout); document.fonts?.ready.then(layout);
for (const im of document.querySelectorAll(".phone img")) im.decode?.().catch(() => {});
new ResizeObserver(layout).observe(document.querySelector("main")); layout();

canvas.addEventListener("webglcontextlost", () => canvas.classList.remove("on"));
async function start() {
  if (!renderer || !("DecompressionStream" in self)) return;
  const [buf, geo] = await Promise.all([loadCity(), load("home/geo.json").then(r => r.json())]);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 4, 6000);
  const skyM = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 24), new THREE.ShaderMaterial({uniforms: {...U, hor: {value: horizon(geo.hor)}}, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 D;void main(){D=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: `precision highp float;varying vec3 D;uniform sampler2D hor;${FOG}void main(){vec3 d=normalize(D);float h=d.y*1.35;vec3 c=skyc(h);
    float a=atan(d.x,-d.z),tn=d.y/max(length(d.xz),1e-4);vec2 H=texture2D(hor,vec2(a/6.28318531,.5)).rg;
    float gl=max(dot(normalize(d.xz),normalize(uSun.xz)),0.);c+=uDawn*vec3(1.,.42,.12)*pow(gl,7.)*exp(-max(tn,0.)*7.)*.75;
    float sd=distance(d,normalize(vec3(uSun.x,.098,uSun.z)));c=mix(c,vec3(1.,.36,.08),uDawn*(1.-smoothstep(.034,.036,sd)));
    float snow=smoothstep(H.y*.42,H.y*.80,tn+.004*sin(a*47.)*sin(a*113.));
    vec3 far=mix(mix(vec3(.50,.36,.62),vec3(.95,.62,.66),snow),mix(vec3(.60,.74,.95),vec3(.97,.98,1.),snow),uDay*(1.-uDawn));
    far=mix(far,mix(vec3(.55,.42,.72),vec3(1.,.72,.66),snow),uDawn);far=mix(far,vec3(.10,.13,.36),uNight);
    if(tn<H.y)c=far;
    float tw=max(1.-smoothstep(.0007,.0012,abs(a+2.294)),0.)*step(tn,H.x+.020);
    if(tn<H.x||tw>.5)c=mix(mix(uMid,uTop,.42)*mix(.95,.75,uNight),mix(vec3(.44,.60,.90),vec3(.40,.36,.72),uDawn),uDay);
    c+=vec3(1.,.18,.1)*uNight*(1.-smoothstep(.0,.0035,distance(vec2(a,tn),vec2(-2.294,H.x+.020))))*(.5+.5*sin(uT*2.6));
    vec2 g=vec2(a*70.,d.y*70.);vec2 id=floor(g);float r=hash(id);float st=step(H.y,tn)*step(.965,r)*(1.-smoothstep(.0,.10+.08*fract(r*91.),length(fract(g)-.5)));
    c+=st*smoothstep(.1,.35,d.y)*(.25+.75*uNight)*(1.-uDay)*(.6+.4*sin(uT*1.4+r*600.));gl_FragColor=vec4(c,1.);}`}));
  skyM.renderOrder = 0; skyM.frustumCulled = false; scene.add(skyM);
  const breathe = () => new Promise(r => setTimeout(r));   // small portions: the page answers to the finger in between
  await breathe(); const gr = ground(geo); await breathe(); const T = Object.values(geo.lines).map(P => { const t = track(P, gr.at); t.n = Math.max(1, Math.round(t.L / 900)); t.per = t.L / t.n; return t; });
  const t14 = track(geo.l14, gr.at), t10 = track(geo.l10, gr.at), fleet = trams(T.reduce((s, t) => s + t.n, 0) + 2);
  await breathe(); const r10 = route(t10, [1, .30, .69], 5), r14 = route(t14, [1, .72, .22], 1.3, false);
  const boat = boats(geo.water), snow = flakes(), beam = beams(gr.at);
  await breathe(); const city = cityMeshes(buf); await breathe();
  scene.add(gr.mesh, city, rails(T), fleet, trees(geo.trees, gr.at), boat, clockFaces(), r10, r14, beam, snow);
  const near = await nearby({THREE, scene, track, route, at: gr.at, unpack, load, canvas, section: secs[NI], upright: () => upright})
    .catch(err => (console.error(err), {on: 0, shift: [0, 0], camera() {}, draw() {}, tap: () => null}));   // without its data the flight goes on
  const tex = await Promise.all(STICKERS.map(s => sticker(s[0])));
  const stk = STICKERS.map(([, x, n], i) => { const m = new THREE.SpriteMaterial({map: tex[i], transparent: true, depthWrite: false, alphaTest: .02}), s = new THREE.Sprite(m);
    s.position.set(x, gr.at(x, n), -n); s.userData = {y: gr.at(x, n) + 46 + (i * 37 % 23), k: 0, v: 0, r: (i * 53 % 17 - 8) / 45}; s.renderOrder = 7; s.scale.setScalar(.001); scene.add(s); return s; });
  // Eye on a curve through the stops; the view turns by angle, so that it never swings past the ground.
  const flight = S => { const eye = new THREE.CatmullRomCurve3(S.map(s => new THREE.Vector3(s[0], s[1], s[2])), false, "centripetal"); let yaw0 = 0;
  const turn = new THREE.CatmullRomCurve3(S.map(s => { const x = s[3] - s[0], y = s[4] - s[1], z = s[5] - s[2]; let a = Math.atan2(x, -z); while (a - yaw0 > Math.PI) a -= 2 * Math.PI; while (a - yaw0 < -Math.PI) a += 2 * Math.PI; yaw0 = a; return new THREE.Vector3(a, Math.atan2(y, Math.hypot(x, z)), 0); }), false, "catmullrom", .4);
  const legs = S.slice(1).map((s, i) => Math.hypot(s[0] - S[i][0], s[1] - S[i][1], s[2] - S[i][2]));
    return {eye, turn, legs}; };
  const wide = flight(STOPS), high = flight(TALL); let way = upright ? high : wide;
  const ang = new THREE.Vector3(), pt = (c, f, o) => { const n = STOPS.length - 1; return c.getPoint(clamp(f / n), o); };
  const up = (x, a, b) => smooth(clamp((x - a) / (b - a))), DAYSUN = new THREE.Vector3(-.82, .34, .42).normalize(), DAWNSUN = new THREE.Vector3(.743, .26, .669).normalize(), head = new THREE.Vector3(), back = new THREE.Vector3(), front = new THREE.Vector3();
  const best = Math.min(devicePixelRatio, small ? 2 : 1.5); let level = 0, dpr = best, W = 0, H = 0;
  const size = () => { const w = innerWidth, h = sky.clientHeight; if (w === W && h === H) return; W = w; H = h;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = upright ? 62 : w < h ? 66 : 48; way = upright ? high : wide; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);
  let roll = 0, vel = 0, pace = 16, seen = 0, before = 0, locked = false, count = 0, tb = null, tag = () => {}, cur = pos, last = performance.now(), t0 = last, mx = 0, my = 0, sx = 0, sy = 0; const e = new THREE.Vector3(), l = new THREE.Vector3(), off = new THREE.Vector3();
  if (matchMedia("(hover:hover)").matches && !calm) addEventListener("pointermove", ev => { mx = ev.clientX / innerWidth - .5; my = ev.clientY / innerHeight - .5; });
  const q = new THREE.Vector3(), hides = (p, b, more) => { if (!b) return false; q.copy(p).project(cam); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H, m = (small ? 26 : 56) + more;
    return q.z < 1 && x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m; };
  const endH = document.querySelector("#end .last h2");
  function frame(now) {
    const gap = now - last, dt = Math.min(.1, Math.max(0, gap) / 1000), moving = Math.abs(pos - cur) > .002 || Math.abs(vel) > .004; last = now; count++;
    // Too slow for this device: draw a little coarser. Switch while the camera rests, in mid-flight only if it is really bad.
    if (now - t0 > 1200 && moving && gap < 250) { pace += (gap - pace) * .06; seen++; }
    // If that does not help, the device itself keeps to a slower rhythm (iPhone in low power mode): then sharp again.
    if (!locked && seen > 40 && (!moving || pace > 38)) { const to = level && pace > before * .88 ? 0 : pace > 22 && level < 2 ? level + 1 : level; if (to < level) locked = true; if (to !== level) { before = pace; level = to; seen = 0; dpr = best * [1, .78, .6][level]; W = 0; size(); } }
    U.uT.value = calm ? 0 : now / 1000; U.uGrow.value = calm ? 1 : clamp((now - t0) / 3000);
    if (calm) cur = Math.round(pos); else { const n = Math.max(0, Math.min(STOPS.length - 2, Math.floor(cur))), far = Math.abs(cur - pos), top = Math.min(1.25, 1500 / way.legs[n]) * (1 + Math.max(0, far - 1) * 1.5) * 2 / 7;
      const x = clamp(cur - pos, -top, top), to = cur - x, j = vel + 7 * x, f = Math.exp(-7 * dt); cur = to + (x + j * dt) * f; vel = (vel - 7 * j * dt) * f; }   // a soft spring: a turn of the wheel never jerks the camera, and a long way takes its time
    sx += (mx - sx) * .05; sy += (my - sy) * .05;
    pt(way.eye, cur, e); pt(way.turn, cur, ang); const t = U.uT.value;
    // First seconds: come in low over the lake.
    const fly = 1 - smooth(clamp((now - t0) / 4200)), first = calm ? 0 : fly * clamp(1 - cur * 3); e.z += first * 760; e.y -= first * 26;
    // The last tram: it drives as far as you scroll, the camera hangs behind it.
    if (cur > 4.3 && cur < 5.9) { if (!calm) roll = Math.min(roll + dt * 11, 900); } else roll = 0;
    const sL = 420 + (Math.min(cur, 5) - 4.5) * 800 + up(cur, 5, 5.5) * 60 + roll, chase = calm ? up(cur, 4.6, 5) * (1 - up(cur, 5.2, 5.6)) : up(cur, 4.35, 4.95) * (1 - up(cur, 5.02, 5.9));
    if (chase > 0) { t14.get(sL, head); back.set(0, 0, 0); for (let k = 0; k < 12; k++) back.add(t14.get(sL - (upright ? 74 : 105) - k * 10, pA)); back.multiplyScalar(1 / 12); back.y += upright ? 22 : 27; front.set(0, 0, 0); for (let k = 0; k < 12; k++) front.add(t14.get(sL - 24 + k * 10, pA)); front.multiplyScalar(1 / 12); front.y += 9;
      const x = front.x - back.x, y = front.y - back.y, z = front.z - back.z; let a = Math.atan2(x, -z); while (a - ang.x > Math.PI) a -= 2 * Math.PI; while (a - ang.x < -Math.PI) a += 2 * Math.PI;
      e.lerp(back, chase); ang.x += (a - ang.x) * chase; ang.y += (Math.atan2(y, Math.hypot(x, z)) - ang.y) * chase; }
    // A phone sees less to the sides: from the last stop turn a little towards the sun.
    // Its text is on top, so the place of interest moves into the lower half.
    if (W < H && !upright) { ang.x -= up(cur, 6.3, 7) * .22; ang.y += .13 * up(cur, .5, 1) * (1 - up(cur, 6.2, 6.8)); }
    const wn = up(cur, 1.52, 1.97) * (1 - up(cur, 2.15, 2.62)); near.camera(clamp((ys - parts[NI].top) / parts[NI].hold), wn, now / 1000, dt, e, ang, cam.fov, calm);
    if (wn > 0) cam.setViewOffset(W, H, -near.shift[0] * W / 2, near.shift[1] * H / 2, W, H); else if (cam.view?.enabled) cam.clearViewOffset();
    l.set(e.x + Math.sin(ang.x) * Math.cos(ang.y) * 400, e.y + Math.sin(ang.y) * 400, e.z - Math.cos(ang.x) * Math.cos(ang.y) * 400);
    // What the app does in each section happens in the city.
    U.uSnow.value = up(cur, .5, 1) * (1 - up(cur, 1.25, 1.75)); U.uHeat.value = up(cur, 5.6, 6.05) * (1 - up(cur, 6.3, 6.75)); U.uDawn.value = up(cur, 6.45, 6.95); U.uSun.value.copy(DAYSUN).lerp(DAWNSUN, up(cur, 5.8, 6.3)).normalize();
    r10.u.uB.value = t10.L * up(cur, 2.5, 3.14); r10.u.uO.value = up(cur, 2.45, 2.55) * (1 - up(cur, 3.35, 3.7)); r10.u.uA.value = -99;
    r14.u.uB.value = sL - 66; r14.u.uA.value = sL - 520; r14.u.uO.value = chase * .85;
    beam.tick(t, up(cur, 3.4, 4) * (1 - up(cur, 4.3, 4.7))); boat.tick(t); snow.visible = U.uSnow.value > .01; snow.material.uniforms.px.value = dpr;
    { let i = 0; T.forEach((k, j) => { for (let q = 0; q < k.n; q++) placeTram(fleet, i++, k, (t * SPEED + j * 173 + q * k.per) % k.L); }); placeTram(fleet, i++, t14, chase > .01 ? sL : -99, 1.6); placeTram(fleet, i++, t10, r10.u.uO.value > .01 ? r10.u.uB.value : -99); fleet.instanceMatrix.needsUpdate = true; }
    const i = Math.min(STOPS.length - 2, Math.floor(cur)), night = STOPS[i][6] + (STOPS[i + 1][6] - STOPS[i][6]) * (cur - i) - wn * .5;
    const day = clamp(-night); U.uNight.value = clamp(night); U.uDay.value = day; [U.uTop, U.uMid, U.uHor].forEach((u, k) => night < 0 ? u.value.lerpColors(d0[k], y0[k], day) : u.value.lerpColors(d0[k], n0[k], night));
    off.copy(l).sub(e); const dist = off.length(); sx *= 1 - wn; sy *= 1 - wn; e.x += sx * dist * .10 * -off.z / dist; e.z += sx * dist * .10 * off.x / dist; e.y += -sy * dist * .05 + (calm ? 0 : Math.sin(now / 2600) * 2.2 * (1 - wn));
    cam.position.copy(e); cam.lookAt(l);
    // The city sits beside the text on a wide screen, below it on a phone.
    const ti = clamp(Math.round(cur), 0, secs.length - 2), at = cur > 6.55 ? endH : upright ? parts[ti].head : parts[ti].txt; if (count % 8 === 1) tb = at?.getBoundingClientRect();
    for (const s of stk) { const u = s.userData, d = s.position.distanceTo(e), want = wn > .3 ? 0 : d < (cur > 6.7 ? 1500 : 1000) && d > 90 && chase < .5 && U.uHeat.value < .3 && U.uGrow.value > .9 && !hides(s.position, tb, u.on ? 0 : 40) ? 1 : 0; u.on = want > 0;
      u.v += (want - u.k) * 90 * dt; u.v *= Math.exp(-dt * 9); u.k = clamp(u.k + u.v * dt, 0, 1.3); if (calm) u.k = want;
      s.visible = u.k > .01; const sc = (upright ? clamp(d * .205, 40, 210) : clamp(d * .15, 40, 190)) * u.k; s.scale.set(sc, sc, 1); s.position.y = u.y + sc * .12 + (calm ? 0 : Math.sin(now / 900 + u.r * 40) * 1.6); s.material.rotation = u.r; }
    const reach = 2100 + e.y * 2.2, fine = (small ? 620 : 900) * [1, .75, .55][level];
    for (const b of city.blocks) { const d = b.ball.center.distanceTo(e) - b.ball.radius, n = d < fine; if (n && !b.near) b.make(); if (b.near) b.near.visible = n; b.far.visible = !n && d < reach; }
    cam.updateMatrixWorld(); near.draw(cam, dt, calm); renderer.render(scene, cam); tag(); if (!canvas.classList.contains("on") && !renderer.getContext().isContextLost()) canvas.classList.add("on");
  }
  // Tap a sticker: it jumps and says what it stands for.
  const tip = document.getElementById("tip"), ray = new THREE.Raycaster(), at2 = new THREE.Vector2(); let held = null, off2 = 0;
  const pick = ev => { if (ev.target.closest("a,button,.phone,#deck,#all,footer")) return null; at2.set(ev.clientX / W * 2 - 1, 1 - ev.clientY / H * 2); ray.setFromCamera(at2, cam); return ray.intersectObjects(stk.filter(s => s.userData.k > .5))[0]?.object ?? null; };
  addEventListener("click", ev => { const n = ev.target.closest("a,button,.phone,#deck,#all,footer") ? null : near.tap(ev.clientX, ev.clientY, cam);
    if (n) { held = n.s ?? null; tip.className = held ? "on" : ""; if (held) { tip.textContent = n.text; clearTimeout(off2); off2 = setTimeout(() => { held = null; tip.className = ""; }, 2200); } return; }
    const s = pick(ev); if (!s) { held = null; tip.className = ""; return; } held = s; s.userData.v += 11; tip.textContent = NAMES[STICKERS[stk.indexOf(s)][0]]; tip.className = "on"; clearTimeout(off2); off2 = setTimeout(() => { held = null; tip.className = ""; }, 2200); });
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", ev => { document.documentElement.style.cursor = near.on > .9 && !ev.target.closest("a,button,.phone") || pick(ev) ? "pointer" : ""; });
  tag = () => { if (!held) return; q.copy(held.position); q.y += held.scale.y * .56; q.project(cam); tip.style.transform = `translate(${clamp((q.x + 1) / 2 * W, 90, W - 90)}px,${(1 - q.y) / 2 * H}px) translate(-50%,-100%) rotate(-2deg)`; };
  // Nothing to draw once the yellow part covers the screen.
  // At rest 30 pictures a second are enough, but never while the camera moves.
  let shown = 0;
  const loop = t => { if (document.hidden || scrollY >= allTop) { last = t; return; } const rest = near.on <= 0 && Math.abs(pos - cur) < .0005 && Math.abs(vel) < .001 && (cur < 4.3 || cur > 5.9) && t - t0 > 6000; if (rest && t - shown < 30) return; shown = t; frame(t); };
  // Everything goes to the graphics chip before the flight begins: a house or a sticker that arrives on the way costs a jerk.
  { const v = new THREE.Vector3(), eyes = []; for (let i = 0; i <= 140; i++) eyes.push(way.eye.getPoint(i / 140).clone()); for (let q = 0; q < t14.L; q += 80) if (q < 1700) eyes.push(t14.get(q, v).clone());
    for (const b of city.blocks) if (eyes.some(p => p.distanceTo(b.ball.center) - b.ball.radius < (small ? 620 : 900) + 40)) b.make(); }
  const seenBefore = []; scene.traverse(o => { seenBefore.push([o, o.visible, o.frustumCulled]); o.frustumCulled = false; }); const show = (b, v) => { b.far.visible = v; if (b.near) b.near.visible = v; }, step = () => new Promise(r => { document.hidden ? setTimeout(r, 16) : requestAnimationFrame(r); });
  renderer.setSize(32, 32, false); cam.updateMatrixWorld(); for (const b of city.blocks) show(b, false);
  await renderer.compileAsync(scene, cam).catch(() => {});
  scene.traverse(o => { if (o.parent !== city) o.visible = true; }); renderer.render(scene, cam); for (const c of scene.children) c.visible = c === city;
  for (let i = 0; i < city.blocks.length; i += small ? 3 : 6) { const some = city.blocks.slice(i, i + (small ? 3 : 6)); for (const b of some) show(b, true); renderer.render(scene, cam); for (const b of some) show(b, false); await step(); }
  for (const [o, v, f] of seenBefore) { o.visible = v; o.frustumCulled = f; } W = 0; size(); t0 = last = performance.now(); cur = pos;
  renderer.setAnimationLoop(loop);
}
start().catch(err => console.error(err));

// Landing page for a link shared from the app (/e/?id=… for an event, /p/?id=… for a place).
// With the app installed, iOS opens the link in züri.app before this page loads (universal link).
// Without it, this page looks like the thing's page in the app and says how to get the app.
// Everything comes from the link itself: nothing is looked up, nothing is stored, no trackers.
//   id  the thing's UUID                 t  title        o  address or venue
//   w   when (events)                    s  source page  ll latitude,longitude
//   k   look: a place's category (cafe_resto) or an event's scene look (techno, samt)
//   g   sticker: a file of /stickers/ (kafitasse)       c  what it is: an event's category (partys)
// k, g and c are read against the lists below, never printed. Links without them get a guess from the name.
(function () {
  var isEvent = document.body.getAttribute("data-kind") === "event";
  var q = new URLSearchParams(location.search), $ = function (id) { return document.getElementById(id); };
  var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function clip(s, n) { s = (s || "").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function set(id, text) { $(id).textContent = text; $(id).hidden = !text; }
  function own(o, k) { return k && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }

  // The app's colours (Brand.swift, CategoryStyle, SceneSkin).
  var T = "#0E0E14", P = "#F6F2E8", W = "#FFFFFF", YELLOW = "#FFE11A", PINK = "#FF4DB0", GREEN = "#00B37E",
    ORANGE = "#FF5B14", BLUE = "#00A2EE", ULTRA = "#2626E6", PETROL = "#006F87", GOLD = "#EBC45C";
  // [label, fill, sticker, drawing on the paper]
  var PLACES = {
    cafe_resto: ["Kafi & Resti", PINK, "kafitasse", cups], bar: ["Bar", PINK, "cocktail"],
    food: ["Esse", YELLOW, "sparsaeuli"], study: ["Lernplatz", PETROL, "leselampe", books],
    viewpoint: ["Ussicht", ORANGE, "alpesicht", contours], badi: ["Badi", GREEN, "schwimmsack"],
    swim_spot: ["Schwümme", GREEN, "schwimmsack"], wc: ["Züri WC", BLUE, "wc"], fountain: ["Brunne", BLUE, "brunne"],
    bike_pump: ["Velopumpe", BLUE, "velopumpe"], venue: ["Usgang", PINK, "billet"], market: ["Märt", GREEN, "harass"],
    artwork: ["Kunst", ULTRA, "bilderrahme"], plaque: ["Tafle", ULTRA, "bilderrahme"], sport: ["Sportplatz", ORANGE, "basketball"]
  };
  // [scene name, ground, ink, title, the sticker's second rim, stars, sticker]
  var SKINS = {
    rap: ["Rap & Hip-Hop", T, P, P, "#E8322B", GOLD, "mikrofon"],
    techno: ["Techno & Hardcore", "#08080A", "#B6FF3B", "#B6FF3B", "#B6FF3B", null, "plattespieler"],
    comedy: ["Comedy & Open Mic", "#FFA3D1", T, T, T, T, "hocker"],
    punk: ["Punk, Metal & DIY", "#F7EFDA", T, T, T, null, "e-gitarre"],
    drag: ["Queer & Drag", PINK, T, W, T, T, "discochugle"],
    jazz: ["Jazz & Impro", "#13233A", "#F6ECD2", "#F6ECD2", "#E3A92B", null, "vinyl"],
    klassik: ["Oper & Klassik", "#5C0B2A", "#F6ECD2", GOLD, GOLD, null, "vorhang"],
    kunst: ["Kunst & Off-Spaces", W, T, T, T, null, "bilderrahme"],
    popup: ["Flohmi & Pop-up", "#2B0B45", "#F6ECD2", GOLD, PINK, GOLD, "priisschild"],
    samt: [null, "#35091F", P, "#FFA3D1", PINK, YELLOW, "discochugle"],
    pink: [null, "#FFA3D1", T, T, T, T, "sterne"],
    gelb: [null, YELLOW, T, T, T, T, "sterne"]
  };
  var EVENTS = {
    partys: "Party", konzert: "Konzert", kultur: "Kultur", kino: "Kino", theater: "Theater", flohmi: "Flohmi",
    maert: "Märt", sport: "Sport", faescht: "Fäscht", usstellig: "Usstellig", spieltag: "Spieltag"
  };
  // Links sent before the app added k: only what a name says plainly.
  var GUESS = isEvent ? [
    [/party|rave/i, "samt", "discochugle", "partys"], [/flohm/i, "popup", "priisschild", "flohmi"],
    [/m(ä|ae)rt\b|weihnachtsmarkt/i, "pink", "marktstand", "maert"], [/konzert|concert/i, "samt", "mikrofon", "konzert"]
  ] : [
    [/caf[eé]|kafi|kaffee|coffee/i, "cafe_resto"], [/bibliothek|lernr(ä|ae)um/i, "study"], [/\bbar\b/i, "bar"],
    [/\bbadi\b|flussbad|strandbad|seebad|hallenbad|freibad/i, "badi"], [/^(züri )?wc\b/i, "wc"], [/brunnen?\b/i, "fountain"]
  ];

  var id = q.get("id") || "", title = clip(q.get("t"), 140), where = clip(q.get("o"), 120);
  var k = q.get("k"), g = q.get("g"), c = q.get("c");
  if (!own(isEvent ? SKINS : PLACES, k)) {
    k = null;
    for (var i = 0; i < GUESS.length && !k; i++)
      if (GUESS[i][0].test(title)) { k = GUESS[i][1]; g = GUESS[i][2]; c = GUESS[i][3]; }
  }

  // The look.
  var look = document.documentElement.style, fill, ink, sticker, draw = null;
  if (isEvent) {
    var s = SKINS[k] || SKINS.pink;
    fill = s[1]; ink = s[2]; sticker = k ? s[6] : "billet";
    look.setProperty("--title", s[3]); look.setProperty("--rim", s[4]);
    draw = k === "techno" ? grid : s[5] ? function (x, w, h) { stars(x, w, h, s[5]); } : null;
    if (s[0] && k !== "kunst" && k !== "punk" && k !== "techno") metal(k);
    $("label").textContent = s[0] || own(EVENTS, c) || "Alass";
  } else {
    var p = PLACES[k] || ["Ort", BLUE, "wegwiiser"];
    fill = p[1]; ink = fill === ULTRA || fill === PETROL ? W : T; sticker = p[2]; draw = p[3];
    $("label").textContent = k === "food" && c === "cheap" ? "Günstigs Esse" : p[0];
  }
  look.setProperty("--fill", fill); look.setProperty("--ink", ink);
  document.body.classList.toggle("dark", ink !== T);
  var theme = document.createElement("meta");
  theme.name = "theme-color"; theme.content = fill; document.head.appendChild(theme);

  // A scene has no grey: metal turns gold, on Drag's ball pink and white.
  function metal(k) {
    var drag = k === "drag";
    look.setProperty("--metal", drag ? "#FFA3D1" : "#E9B24A"); look.setProperty("--metal-l", drag ? W : "#F8DA94");
    look.setProperty("--metal-d", "#A9741F"); look.setProperty("--slate-l", drag ? "#6A2A9C" : "#3F5486");
  }

  // The words.
  if (title) { $("title").textContent = title; document.title = title + " · züri.app"; }
  var length = $("title").textContent.length;
  if (length > 24) $("title").className = length > 60 ? "longer" : "long";
  set("when", clip(q.get("w"), 80));
  var comma = where.indexOf(", ");
  set("place", comma > 0 ? where.slice(0, comma) : where); set("area", comma > 0 ? where.slice(comma + 2) : "");
  $("where").hidden = !where;

  // The custom scheme opens the app from inside Safari too (a universal link on its own domain doesn't).
  if (uuid.test(id)) { $("open").href = "zueri://" + (isEvent ? "event" : "place") + "/" + id.toLowerCase(); $("open").hidden = false; }

  // The event's own page (tickets, programme), for readers without the app. https only.
  try {
    var u = new URL(q.get("s") || "");
    if ($("source") && u.protocol === "https:") { $("source").href = u.href; $("source").hidden = false; }
  } catch (e) { /* no source link */ }

  // The spot: on the city from above, and on the maps the reader already has.
  var ll = (q.get("ll") || "").split(",").map(Number);
  if (ll.length === 2 && ll.every(isFinite) && Math.abs(ll[0]) <= 90 && Math.abs(ll[1]) <= 180) {
    var lat = ll[0].toFixed(6), lon = ll[1].toFixed(6);
    if ($("maps")) {
      $("apple").href = "https://maps.apple.com/?ll=" + lat + "," + lon + "&q=" + encodeURIComponent(title || "Züri");
      $("google").href = "https://www.google.com/maps/search/?api=1&query=" + lat + "%2C" + lon;
      $("maps").hidden = false;
    }
    var C = window.ZUERI_CITY, x = C && (ll[1] - C.west) * C.perLon, y = C && (C.north - ll[0]) * C.perLat;
    if (C && where && x > -40 && x < C.width + 40 && y > -40 && y < 1040) {
      var land = mix(W, fill === W || fill === T || fill === "#08080A" ? "#C9BFA8" : fill, .45);
      $("where").insertAdjacentHTML("afterbegin", '<svg viewBox="-40 -40 ' + (C.width + 80) + ' 1080" aria-hidden="true"><path fill="' + land +
        '" d="' + C.land + '"/><path fill="none" stroke="#fff" stroke-width="5" d="' + C.lines + '"/><path fill="' + BLUE + '" d="' + C.water +
        '"/><circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="60" fill="#fff" stroke="' + T + '" stroke-width="30"/></svg>');
    }
  }
  function mix(a, b, t) {
    return "#" + [1, 3, 5].map(function (i) {
      return Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0");
    }).join("");
  }

  // The sticker, inline so that a scene can colour it; an unknown name falls back to the look's own.
  function stick(name, spare) {
    fetch("../stickers/" + name + ".svg").then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (svg) { $("sticker").innerHTML = svg; })
      .catch(function () { if (spare) stick(spare); });
  }
  if (/^[a-z-]{2,30}$/.test(g || "")) stick(g, sticker); else stick(sticker);

  // The drawing on the paper (PaperTexture.swift, SceneGround.swift), tone on tone.
  function paint() {
    var el = $("paper"), w = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio || 1, 3);
    el.width = w * d; el.height = h * d;
    var x = el.getContext("2d"); x.scale(d, d);
    if (draw) draw(x, w, h);
  }
  function quiet(strength) {
    $("paper").style.opacity = strength;
    $("paper").style.webkitMaskImage = $("paper").style.maskImage = "linear-gradient(90deg,#0005,#000)";
  }
  function dice(seed) {
    var s = seed;
    return function (a, b) { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); };
  }
  function cups(x, w, h) {
    var d = dice(77), step = 118; quiet(.15); x.strokeStyle = x.fillStyle = ink; x.lineCap = "round";
    for (var r = 0; r <= h / step + 1; r++) for (var n = 0; n <= w / step + 1; n++) {
      var cx = (n + (r % 2 ? .5 : 0) + d(-.2, .2)) * step, cy = (r + d(-.15, .25)) * step, R = d(32, 47), gap = d(0, 6.28);
      [[3.4, 1], [1.6, .55], [.9, .8]].forEach(function (pass, i) {
        var open = d(.1, 1.1), wobble = d(0, 6); x.beginPath(); x.lineWidth = pass[0]; x.globalAlpha = pass[1];
        for (var j = 0; j <= 90; j++) {
          var a = gap + open + (6.283 - open) * j / 90, rr = R - i * 2.2 + Math.sin(a * 3 + wobble) * .9;
          x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        x.stroke();
      });
      x.globalAlpha = 1;
      for (var j = 0; j < 3; j++) {
        var away = R * d(1.15, 1.6), a = d(0, 6.28);
        x.beginPath(); x.arc(cx + Math.cos(a) * away, cy + Math.sin(a) * away, d(1, 3.2), 0, 7); x.fill();
      }
    }
  }
  function books(x, w, h) {
    var d = dice(1914), shelf = 84; quiet(.15); x.strokeStyle = x.fillStyle = ink; x.lineWidth = 1.2;
    for (var floor = shelf * .8; floor < h + shelf; floor += shelf) {
      for (var at = -10 * d(0, 1); at < w;) {
        var bw = d(8, 19), bh = shelf * d(.56, .84), kind = d(0, 1); x.save();
        if (d(0, 1) > .91) { at += bh * .2; x.translate(at, floor); x.rotate(-.21); x.translate(-at, -floor); }
        if (kind < .5) { x.globalAlpha = d(.45, 1); x.fillRect(at, floor - bh, bw, bh); }
        else {
          x.strokeRect(at, floor - bh, bw, bh);
          (kind < .75 ? [.16, .22] : [.2, .74]).forEach(function (s) { x.fillRect(at, floor - bh + bh * s, bw, 1.4); });
        }
        x.restore(); at += bw + 2.5;
      }
      x.fillRect(0, floor + 1, w, 2);
    }
  }
  function contours(x, w, h) {
    quiet(.15); x.strokeStyle = ink; x.lineCap = "round";
    function hill(u, v, cx, cy, wide, high) { var a = (u - cx) / wide, b = (v - cy) / (wide * .62); return high * Math.exp(-(a * a + b * b)); }
    function height(u, v) {
      return hill(u, v, w * .82, 92, 150, 15) + hill(u, v, w * .2, 330, 130, 9) + Math.sin(u / 31 + v / 57) * .75 + Math.sin(v / 23 - u / 71) * .65 + (u + v) / 160;
    }
    for (var level = 0; level < 24; level++) {
      var z = level + .37; x.beginPath(); x.lineWidth = level % 5 ? 1.1 : 2.4;
      for (var v = 0; v < h; v += 6) for (var u = 0; u < w; u += 6) {
        var a = height(u, v), b = height(u + 6, v), c = height(u + 6, v + 6), e = height(u, v + 6), cut = [];
        if (a < z !== b < z) cut.push([u + 6 * (z - a) / (b - a), v]);
        if (b < z !== c < z) cut.push([u + 6, v + 6 * (z - b) / (c - b)]);
        if (e < z !== c < z) cut.push([u + 6 * (z - e) / (c - e), v + 6]);
        if (a < z !== e < z) cut.push([u, v + 6 * (z - a) / (e - a)]);
        for (var i = 0; i + 1 < cut.length; i += 2) { x.moveTo(cut[i][0], cut[i][1]); x.lineTo(cut[i + 1][0], cut[i + 1][1]); }
      }
      x.stroke();
    }
  }
  function grid(x, w, h) {
    x.strokeStyle = "#22261E"; x.lineWidth = 1; x.beginPath();
    for (var i = 22; i < Math.max(w, h); i += 22) { x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); }
    x.stroke();
  }
  function stars(x, w, h, colour) {
    var m = w / 2, r = Math.min(m - 34, 165); x.fillStyle = colour;
    [[m - r + 6, 130, 13], [m + r - 4, 112, 20], [m + r - 24, 272, 11]].forEach(function (s) {
      x.save(); x.translate(s[0], s[1]); x.scale(s[2], s[2]); x.beginPath(); x.moveTo(0, -1);
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (p, i) {
        var c = [[.12, -.12], [.12, .12], [-.12, .12], [-.12, -.12]][i]; x.quadraticCurveTo(c[0], c[1], p[0], p[1]);
      });
      x.fill(); x.restore();
    });
  }
  paint();
  addEventListener("resize", paint);
  if (document.fonts) document.fonts.ready.then(paint);
})();

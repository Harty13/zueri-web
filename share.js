// Landing page for a link shared from the app (/e/?id=… for an event, /p/?id=… for a place).
// With the app installed, iOS opens the link in züri.app before this page loads (universal link).
// Without it, this page shows what the link reads (title, when, where) and how to get the app.
// Everything comes from the link itself: no data is fetched, nothing is stored, no trackers.
(function () {
  var kind = document.body.getAttribute("data-kind"); // "event" or "place"
  var q = new URLSearchParams(location.search);
  var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function clip(s, n) { s = (s || "").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function set(id, text) {
    var el = document.getElementById(id);
    if (!el) return;
    if (text) { el.textContent = text; el.hidden = false; } else { el.hidden = true; }
  }

  var id = q.get("id") || "";
  var title = clip(q.get("t"), 140);
  var when = clip(q.get("w"), 80);
  var where = clip(q.get("o"), 120);

  if (title) { set("title", title); document.title = title + " · züri.app"; }
  set("when", when);
  set("where", where);

  // The custom scheme opens the app from inside Safari too (a universal link on its own domain doesn't).
  var open = document.getElementById("open");
  if (uuid.test(id)) {
    open.href = "zueri://" + kind + "/" + id.toLowerCase();
    open.hidden = false;
  }

  // The event's own page (tickets, programme), for readers without the app. https only.
  var src = document.getElementById("source");
  try {
    var u = new URL(q.get("s") || "");
    if (src && u.protocol === "https:") { src.href = u.href; src.hidden = false; }
  } catch (e) { /* no source link */ }

  // A place's spot on the maps the reader already has.
  var ll = (q.get("ll") || "").split(",").map(Number);
  if (ll.length === 2 && ll.every(isFinite) && Math.abs(ll[0]) <= 90 && Math.abs(ll[1]) <= 180) {
    var lat = ll[0].toFixed(6), lon = ll[1].toFixed(6), label = encodeURIComponent(title || "Züri");
    var apple = document.getElementById("apple"), google = document.getElementById("google");
    if (apple) { apple.href = "https://maps.apple.com/?ll=" + lat + "," + lon + "&q=" + label; apple.hidden = false; }
    if (google) { google.href = "https://www.google.com/maps/search/?api=1&query=" + lat + "%2C" + lon; google.hidden = false; }
  }
})();

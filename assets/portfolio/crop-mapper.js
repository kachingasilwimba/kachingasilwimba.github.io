(() => {
  const root = document.getElementById("cm");
  if (!root || !window.L) return;
  const base = root.dataset.api, $ = (id) => document.getElementById(id);
  const get = async (path) => { const r = await fetch(base + path); if (!r.ok) throw Error(path); return r.json(); };
  const el = (tag, parent, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; parent.append(e); return e; };
  const money = (v) => (v < 0 ? "−$" : "$") + Math.abs(Math.round(v)).toLocaleString();
  const colors = {};
  let map, overlay, outline, current;

  const draw = () => {
    if (overlay) overlay.remove();
    overlay = L.imageOverlay(base + current.files[$("cm-layer").value + ".png"], current.result.overlay_bounds,
      { opacity: 0.88, alt: `${$("cm-layer").selectedOptions[0].text}, ${current.place}` }).addTo(map);
  };
  const show = async (url) => {
    current = await get(url);
    const [w, s, e, n] = current.bbox, r = current.result, body = $("cm-rows");
    if (outline) outline.remove();
    outline = L.rectangle([[s, w], [n, e]], { color: "#fff", weight: 2, fill: false }).addTo(map);
    map.fitBounds(outline.getBounds(), { padding: [12, 12] });
    draw();
    body.replaceChildren();
    for (const c of r.classes.filter((c) => c.percent >= 0.1)) {
      const row = el("tr", body), name = el("td", row, c.name), dot = document.createElement("span");
      dot.className = "cm-swatch"; dot.style.background = colors[c.name]; name.prepend(dot);
      el("td", row, Math.round(c.acres).toLocaleString()); el("td", row, Math.round(100 * c.mean_confidence) + "%");
    }
    $("cm-dates").textContent = `Satellite dates: ${r.image_dates.join(", ")}.`;
    $("cm-tif").href = base + current.files["crops.tif"];
    $("cm-json").href = base + url;
  };
  const plan = async () => {
    const { response: p } = await get("plans/example.json"), t = $("cm-plan"), f = $("cm-money");
    for (const [v, k] of [[money(p.mean_profit), "average profit a year"], [money(p.bad_year_profit), "in the worst fifth of years"],
      [money(p.value_of_5_percent_more_water), "a year from 5% more water"]]) { const d = el("div", f); el("dt", d, k); el("dd", d, v); }
    const head = el("tr", el("thead", t));
    ["Field", "Acres", ...p.seasons.map((_, i) => `Season ${i + 1}`)].forEach((x) => { el("th", head, x).scope = "col"; });
    const body = el("tbody", t);
    for (const x of p.plan) {
      const row = el("tr", body); el("td", row, x.field); el("td", row, x.acres);
      for (const c of x.crops) { const s = el("span", el("td", row), c); s.className = "cm-crop"; s.style.borderLeftColor = colors[c] || "#d9cbb0"; }
    }
  };
  (async () => {
    try {
      const [index, model] = await Promise.all([get("index.json"), get("model.json")]);
      model.classes.forEach((c) => { colors[c.name] = c.color; });
      map = L.map("cm-map", { scrollWheelZoom: false });
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: "Imagery: Esri", maxZoom: 17 }).addTo(map);
      index.maps.forEach((m) => $("cm-place").add(new Option(`${m.place}, ${m.year}`, m.url)));
      $("cm-place").onchange = () => show($("cm-place").value).catch(fail);
      $("cm-layer").onchange = draw;
      await show(index.maps[0].url);
      await plan();
    } catch (e) { fail(e); }
  })();
  function fail() { $("cm-status").textContent = "The maps could not be loaded. Try reloading the page."; }
})();

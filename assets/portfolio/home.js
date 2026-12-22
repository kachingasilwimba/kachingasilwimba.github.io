(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  // Resolve bookmarks to individual figures from the former homepage gallery.
  const legacy = location.hash.match(/^#gallery-(figure|thumb|topic|title)-([a-z0-9]+)(-[a-z0-9-]+)?$/);
  if (legacy) {
    const [, , project, suffix] = legacy;
    const study = $("gallery-project-" + project);
    if (study) {
      const anchor = suffix ? "#gallery-figure-" + project + suffix : "";
      location.replace(study.href + anchor);
      return;
    }
  }

  $("compare").hidden = false;
  $("compare").addEventListener("input", (e) => {
    const percent = Number(e.target.value);
    $("slide").style.setProperty("--cut", percent + "%");
    e.target.setAttribute(
      "aria-valuetext",
      percent + "% January, " + (100 - percent) + "% July",
    );
    const dates = document.querySelectorAll(".date");
    dates[0].style.visibility = percent < 32 ? "hidden" : "visible";
    dates[1].style.visibility = percent > 68 ? "hidden" : "visible";
  });
  async function loadChart() {
    const response = await fetch($("chart").dataset.source);
    if (!response.ok) throw new Error("Chart data unavailable");
    const { storms } = await response.json();
    const options = Array.from(document.querySelectorAll("[data-storm]"));
    if (!options.every((button) => storms[button.dataset.storm]))
      throw new Error("Missing storm");
    let selected = "michael2018";
    $("interactive-storms").hidden = false;
    $("chart-fallback").hidden = true;
    const chart = $("scatter");
    const tip = $("tip");
    function selectStorm(key) {
      selected = key;
      options.forEach((btn) =>
        btn.setAttribute("aria-pressed", String(btn.dataset.storm === key)),
      );
      const {
        name,
        year,
        unit,
        dose: { gust: stats },
      } = storms[selected];
      const rows = observations();
      $("stat").innerHTML =
        "<b>" +
        (unit === "county" ? "Florida" : "Louisiana") +
        " · " +
        stats.n +
        " " +
        (unit === "county" ? "counties" : "parishes") +
        "</b><span>Spearman ρ = " +
        stats.rho.toFixed(2) +
        "</span>";
      $("unit").textContent = unit;
      chart.setAttribute(
        "aria-label",
        "Hurricane " +
          name +
          " in " +
          year +
          ". Scatterplot of satellite change relative to a storm-free year against wind gust speed. Spearman correlation " +
          stats.rho +
          ". See data table for individual " +
          unit +
          " values.",
      );
      $("readings").replaceChildren(
        ...rows.map(([region, wind, effect]) => {
          const row = document.createElement("tr");
          row.insertCell().textContent = region;
          row.insertCell().textContent = wind.toFixed(1);
          row.insertCell().textContent = effect.toFixed(5);
          return row;
        }),
      );
      draw();
    }
    function observations() {
      return storms[selected].units
        .filter((u) => Number.isFinite(u.gust) && Number.isFinite(u.effect))
        .map((u) => [u.name, u.gust, u.effect]);
    }
    function draw() {
      const width = $("plot").clientWidth;
      const height = width < 380 ? 216 : 232;
      const left = 49,
        right = width - 12,
        top = 31,
        bottom = height - 42;
      const rows = observations();
      const x = (wind) => left + (wind * (right - left)) / 70;
      const y = (value) => bottom - ((value + 0.05) * (bottom - top)) / 0.12;
      chart.replaceChildren();
      chart.setAttribute("viewBox", "0 0 " + width + " " + height);
      chart.setAttribute("height", height);
      tip.hidden = true;
      const points = [];
      function add(type, atts, content) {
        const tag = document.createElementNS(
          "http://www.w3.org/2000/svg",
          type,
        );
        for (const [key, val] of Object.entries(atts))
          tag.setAttribute(key, val);
        if (content !== undefined) tag.textContent = content;
        chart.append(tag);
        return tag;
      }
      function label(px, py, str, anchor, cls = "") {
        add("text", { x: px, y: py, "text-anchor": anchor, class: cls }, str);
      }
      label(2, 13, "Satellite change vs. a storm-free year", "start", "axis");
      label(
        (left + right) / 2,
        height - 2,
        "Wind gust (m/s)",
        "middle",
        "axis",
      );
      for (let tick = 0; tick <= 70; tick += 10)
        label(x(tick), bottom + 16, tick, "middle");
      for (let tick = -4; tick <= 6; tick += 2) {
        const pos = y(tick / 100);
        add("line", {
          x1: left,
          x2: right,
          y1: pos,
          y2: pos,
          class: tick === 0 ? "zero" : "grid",
        });
        label(left - 8, pos + 4, tick ? (tick / 100).toFixed(2) : "0", "end");
      }
      for (const [region, wind, effect] of rows) {
        const cx = x(wind),
          cy = y(effect);
        const node = add("circle", { cx, cy, r: width < 370 ? 4.1 : 5 });
        points.push({ cx, cy, node, region, wind, effect });
      }
      function clear() {
        tip.hidden = true;
        for (const dot of points) dot.node.classList.remove("active");
      }
      function inspect(e) {
        const rect = chart.getBoundingClientRect();
        const mx = e.clientX - rect.left,
          my = e.clientY - rect.top;
        const near = points
          .map((dot) => [Math.hypot(mx - dot.cx, my - dot.cy), dot])
          .sort((a, b) => a[0] - b[0])[0];
        clear();
        if (near[0] > 22) return;
        const dot = near[1];
        dot.node.classList.add("active");
        tip.replaceChildren();
        const bold = document.createElement("b");
        bold.textContent = dot.region;
        tip.append(
          bold,
          document.createElement("br"),
          dot.wind.toFixed(1) + " m/s · Effect " + dot.effect.toFixed(5),
        );
        tip.hidden = false;
        tip.style.left =
          Math.max(
            0,
            Math.min(width - tip.offsetWidth, dot.cx - tip.offsetWidth / 2),
          ) + "px";
        tip.style.top =
          (dot.cy > 80 ? dot.cy - tip.offsetHeight - 12 : dot.cy + 14) + "px";
      }
      chart.onpointermove = inspect;
      chart.onpointerdown = inspect;
      chart.onpointerleave = (event) => {
        if (event.pointerType !== "touch") clear();
      };
      chart.onpointercancel = clear;
    }
    options.forEach((btn) =>
      btn.addEventListener("click", () => selectStorm(btn.dataset.storm)),
    );
    $("ida")?.addEventListener("click", () => selectStorm("ida2021"));
    selectStorm(location.hash === "#hurricanes" ? "ida2021" : "michael2018");
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe($("plot"));
    else window.addEventListener("resize", draw);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") tip.hidden = true;
    });
    document.addEventListener("pointerdown", (e) => {
      if (!chart.contains(e.target)) tip.hidden = true;
    });
  }
  loadChart().catch(() => {
    $("interactive-storms").hidden = true;
    $("chart-fallback").hidden = false;
  });
})();

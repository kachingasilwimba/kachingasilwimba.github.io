"use strict";
/* Tutorials: index filters and progress, tutorial-page reading aids, and three data explorers.
   Progress lives only in this browser (localStorage). Everything degrades to the plain page without JS. */

(() => {
  const DONE_KEY = "tutorials-done-v1";
  const LAST_KEY = "tutorials-last-v1";
  const DATA_URL = document.currentScript?.dataset.explorers || "/assets/portfolio/tutorials/data/explorers.json";

  // ------------------------------------------------------------------ progress store
  const store = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
    done() { return new Set(this.read(DONE_KEY, [])); },
    setDone(url, on) {
      const s = this.done();
      on ? s.add(url) : s.delete(url);
      this.write(DONE_KEY, [...s]);
      document.dispatchEvent(new CustomEvent("tutorials:progress"));
    },
  };

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c !== null && c !== undefined && n.append(c));
    return n;
  };

  // ------------------------------------------------------------------ index page
  function initIndex(root) {
    const toolbar = root.querySelector("[data-toolbar]");
    const cards = [...root.querySelectorAll("[data-tut]")];
    if (!toolbar || !cards.length) return;
    toolbar.hidden = false;

    const q = toolbar.querySelector("[data-filter-q]");
    const count = toolbar.querySelector("[data-count]");
    const empty = root.querySelector("[data-empty]");
    const state = { q: "", track: "all", level: new Set(), compute: "all", hideDone: false };

    const params = new URLSearchParams(location.search);
    state.q = params.get("q") || "";
    state.track = params.get("project") || "all";
    (params.get("level") || "").split(",").filter(Boolean).forEach((l) => state.level.add(l));
    state.compute = params.get("compute") || "all";
    q.value = state.q;

    function syncButtons() {
      toolbar.querySelectorAll("[data-track-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.value === state.track)));
      toolbar.querySelectorAll("[data-level-btn]").forEach((b) => b.setAttribute("aria-pressed", String(state.level.has(b.value))));
      toolbar.querySelectorAll("[data-compute-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.value === state.compute)));
      toolbar.querySelector("[data-done-btn]").setAttribute("aria-pressed", String(state.hideDone));
    }

    function apply() {
      const done = store.done();
      const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      cards.forEach((c) => {
        const ok = (state.track === "all" || c.dataset.track === state.track)
          && (!state.level.size || state.level.has(c.dataset.level))
          && (state.compute === "all" || (state.compute === "gpu") === (c.dataset.gpu === "true"))
          && (!state.hideDone || !done.has(c.dataset.url))
          && words.every((w) => c.dataset.text.includes(w));
        c.hidden = !ok;
        if (ok) shown++;
      });
      root.querySelectorAll("[data-part-group]").forEach((g) => { g.hidden = !g.querySelector("[data-tut]:not([hidden])"); });
      root.querySelectorAll("[data-track-section]").forEach((s) => { s.hidden = !s.querySelector("[data-tut]:not([hidden])"); });
      count.textContent = shown === cards.length ? `All ${cards.length} tutorials` : `${shown} of ${cards.length} tutorials`;
      empty.hidden = shown > 0;
      const p = new URLSearchParams();
      if (state.q) p.set("q", state.q);
      if (state.track !== "all") p.set("project", state.track);
      if (state.level.size) p.set("level", [...state.level].join(","));
      if (state.compute !== "all") p.set("compute", state.compute);
      history.replaceState(null, "", `${location.pathname}${p.toString() ? "?" + p : ""}${location.hash}`);
      syncButtons();
    }

    let t;
    q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.q = q.value.trim(); apply(); }, 120); });
    toolbar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-track-btn")) state.track = b.value;
      else if (b.hasAttribute("data-level-btn")) state.level.has(b.value) ? state.level.delete(b.value) : state.level.add(b.value);
      else if (b.hasAttribute("data-compute-btn")) state.compute = state.compute === b.value ? "all" : b.value;
      else if (b.hasAttribute("data-done-btn")) state.hideDone = !state.hideDone;
      else return;
      apply();
    });
    root.querySelectorAll("[data-clear]").forEach((b) => b.addEventListener("click", () => {
      Object.assign(state, { q: "", track: "all", compute: "all", hideDone: false }); state.level.clear(); q.value = ""; apply(); q.focus();
    }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) { e.preventDefault(); q.focus(); }
    });

    // done badges, per-track progress bars, "continue" link
    const progress = root.querySelector("[data-progress]");
    function renderProgress() {
      const done = store.done();
      cards.forEach((c) => {
        const d = done.has(c.dataset.url);
        c.classList.toggle("is-done", d);
        c.querySelector("[data-done-badge]").hidden = !d;
      });
      root.querySelectorAll("[data-track-section]").forEach((s) => {
        const own = cards.filter((c) => c.dataset.track === s.dataset.trackSection);
        const n = own.filter((c) => done.has(c.dataset.url)).length;
        const bar = s.querySelector("[data-track-progress]");
        bar.hidden = false;
        bar.querySelector("[data-bar]").style.width = `${(100 * n) / own.length}%`;
        bar.querySelector("[data-bar-text]").textContent = n ? `${n} of ${own.length} done` : `${own.length} tutorials · none done yet`;
      });
      const total = cards.filter((c) => done.has(c.dataset.url)).length;
      const last = store.read(LAST_KEY, null);
      let next = null;
      if (last) {
        const i = cards.findIndex((c) => c.dataset.url === last);
        if (i >= 0) {
          const track = cards[i].dataset.track;
          next = cards.slice(i).find((c) => c.dataset.track === track && !done.has(c.dataset.url))
            || cards.find((c) => c.dataset.track === track && !done.has(c.dataset.url));
        }
      }
      progress.replaceChildren();
      progress.hidden = false;
      if (!total && !next) {
        progress.append(el("p", { class: "tut-progress-text" }, el("strong", { text: "New here? " }),
          "Each project starts with a short Getting started tutorial. Your progress is saved in this browser as you go."));
        return;
      }
      progress.append(el("p", { class: "tut-progress-text" }, el("strong", { text: `${total} of ${cards.length}` }), " tutorials completed in this browser."));
      if (next) {
        progress.append(el("a", { class: "button primary tut-continue", href: next.dataset.url },
          `Continue: ${next.dataset.number}. ${next.dataset.title}`, el("span", { "aria-hidden": "true", text: " →" })));
      }
    }
    document.addEventListener("tutorials:progress", () => { renderProgress(); apply(); });
    renderProgress();
    apply();
  }

  // ------------------------------------------------------------------ tutorial page
  function initPage(page) {
    const body = page.querySelector(".tutorial-body");
    const url = page.dataset.url;
    store.write(LAST_KEY, url);

    // reading progress bar
    const bar = el("div", { class: "read-progress", "aria-hidden": "true" }, el("span"));
    document.body.prepend(bar);
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const r = body.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.6;
        const pct = Math.min(1, Math.max(0, -r.top / Math.max(total, 1)));
        bar.firstChild.style.transform = `scaleX(${pct})`;
        ticking = false;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // contents with scroll-spy
    const heads = [...body.querySelectorAll(":scope > h2")];
    if (heads.length > 2) {
      heads.forEach((h, i) => { if (!h.id) h.id = `section-${i + 1}`; });
      const links = heads.map((h) => el("a", { href: `#${h.id}`, text: h.textContent }));
      const toc = el("nav", { class: "tut-toc", "aria-label": "On this page" },
        el("p", { class: "tut-toc-title", text: "On this page" }), el("ol", {}, links.map((a) => el("li", {}, a))));
      page.querySelector("[data-toc-slot]").append(toc);
      page.classList.add("has-toc");
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const i = heads.indexOf(en.target);
          links.forEach((a, j) => a.toggleAttribute("aria-current", j === i));
        });
      }, { rootMargin: "0px 0px -70% 0px" });
      heads.forEach((h) => io.observe(h));
    }

    // highlight takeaways and exercises
    heads.forEach((h) => {
      const list = h.nextElementSibling;
      if (!list || !/^(UL|OL)$/.test(list.tagName)) return;
      if (/^Key takeaways/i.test(h.textContent)) { h.classList.add("callout-head"); list.classList.add("callout", "callout-takeaways"); }
      if (/^Try it yourself/i.test(h.textContent)) { h.classList.add("callout-head"); list.classList.add("callout", "callout-try"); }
    });

    // copy buttons on code
    body.querySelectorAll("pre").forEach((pre) => {
      const btn = el("button", { type: "button", class: "code-copy", text: "Copy" });
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText((pre.querySelector("code") || pre).innerText);
          btn.textContent = "Copied";
        } catch { btn.textContent = "Press Ctrl+C"; }
        setTimeout(() => { btn.textContent = "Copy"; }, 1600);
      });
      pre.classList.add("has-copy");
      pre.append(btn);
    });

    // click-to-zoom figures
    const dlg = el("dialog", { class: "figure-zoom", "aria-label": "Figure" });
    const zimg = el("img", { alt: "" });
    const zcap = el("p");
    const close = el("button", { type: "button", class: "figure-zoom-close", text: "Close", onclick: () => dlg.close() });
    dlg.append(close, zimg, zcap);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    document.body.append(dlg);
    body.querySelectorAll("img").forEach((img) => {
      const b = el("button", { type: "button", class: "figure-zoom-btn", "aria-label": `Enlarge figure: ${img.alt}` });
      img.replaceWith(b); b.append(img);
      b.addEventListener("click", () => {
        if (typeof dlg.showModal !== "function") { window.open(img.src, "_blank"); return; }
        zimg.src = img.src; zimg.alt = img.alt; zcap.textContent = img.alt; dlg.showModal();
      });
    });

    // mark as complete
    const btn = page.querySelector("[data-complete]");
    const trackUrls = (page.dataset.trackUrls || "").split(" ").filter(Boolean);
    const status = page.querySelector("[data-track-status]");
    function render() {
      const done = store.done();
      const on = done.has(url);
      btn.setAttribute("aria-pressed", String(on));
      btn.querySelector("[data-label]").textContent = on ? "Completed" : "Mark as complete";
      const n = trackUrls.filter((u) => done.has(u)).length;
      status.textContent = `${n} of ${trackUrls.length} done in this project`;
    }
    btn.hidden = false; status.hidden = false;
    btn.addEventListener("click", () => { store.setDone(url, btn.getAttribute("aria-pressed") !== "true"); render(); });
    render();

    // arrow keys move between tutorials
    document.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || dlg.open) return;
      if (/input|textarea|select/i.test(document.activeElement?.tagName || "")) return;
      if (document.activeElement?.type === "range") return;
      const a = page.querySelector(e.key === "ArrowLeft" ? ".pager-prev" : e.key === "ArrowRight" ? ".pager-next" : null);
      if (a?.href) location.href = a.href;
    });
  }

  // ------------------------------------------------------------------ chart helpers (SVG, no library)
  const SVGNS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs = {}) => {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const COLORS = { s1: "#338ced", s2: "#e76624", s3: "#00a888", other: "#7d8aa6", grid: "#263b63", axis: "#5f739c", ink: "#eef2fb", muted: "#b3bfd6", ring: "#172a4d" };
  const fmt = (v, d = 2) => (v === null || v === undefined ? "–" : Number(v).toFixed(d));
  const pfmt = (p) => (p === null || p === undefined ? "" : p < 0.001 ? "p < 0.001" : `p = ${p.toFixed(p < 0.01 ? 3 : 2)}`);

  // spread end-of-line labels so they never overlap (min gap in px)
  function dodge(items, gap = 15) {
    const s = items.slice().sort((a, b) => a.y - b.y);
    for (let k = 1; k < s.length; k++) if (s[k].y - s[k - 1].y < gap) s[k].y = s[k - 1].y + gap;
    return items;
  }
  function linear(d0, d1, r0, r1) { const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0); f.invert = (px) => d0 + ((px - r0) / (r1 - r0)) * (d1 - d0); return f; }
  function niceTicks(lo, hi, n = 5) {
    const step0 = (hi - lo) / n; const mag = 10 ** Math.floor(Math.log10(step0));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0);
    const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  function frame(host, { w, h, m, x, y, xTicks, yTicks, xFmt, yFmt, xLabel, yLabel }) {
    const s = svg("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: "viz-svg" });
    const g = svg("g");
    yTicks.forEach((t) => {
      g.append(svg("line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: COLORS.grid, "stroke-width": 1 }));
      const lab = svg("text", { x: m.l - 8, y: y(t) + 4, "text-anchor": "end", class: "viz-tick" }); lab.textContent = yFmt(t); g.append(lab);
    });
    xTicks.forEach((t) => {
      const lab = svg("text", { x: x(t), y: h - m.b + 18, "text-anchor": "middle", class: "viz-tick" }); lab.textContent = xFmt(t); g.append(lab);
    });
    g.append(svg("line", { x1: m.l, x2: w - m.r, y1: h - m.b, y2: h - m.b, stroke: COLORS.axis, "stroke-width": 1 }));
    if (xLabel) { const t = svg("text", { x: (m.l + w - m.r) / 2, y: h - 6, "text-anchor": "middle", class: "viz-axis-label" }); t.textContent = xLabel; g.append(t); }
    if (yLabel) { const t = svg("text", { x: m.l - 6, y: 12, "text-anchor": "start", class: "viz-axis-label" }); t.textContent = yLabel; g.append(t); }
    s.append(g);
    host.replaceChildren(s);
    return s;
  }

  function tooltip(host) {
    const tip = el("div", { class: "viz-tip", role: "status" }); tip.hidden = true; host.append(tip);
    return {
      show(px, py, title, rows) {
        tip.replaceChildren(el("p", { class: "viz-tip-title", text: title }),
          ...rows.map(([color, label, value]) => el("p", { class: "viz-tip-row" },
            color ? el("span", { class: "viz-swatch", style: `background:${color}` }) : null,
            el("strong", { text: value }), el("span", { text: ` ${label}` }))));
        tip.hidden = false;
        const hw = host.clientWidth; const tw = tip.offsetWidth;
        tip.style.left = `${Math.min(Math.max(px + 14, 0), hw - tw - 4)}px`;
        tip.style.top = `${Math.max(py - 10, 0)}px`;
      },
      hide() { tip.hidden = true; },
    };
  }

  function legend(items) {
    return el("ul", { class: "viz-legend" }, items.map(([c, label, shape]) =>
      el("li", {}, el("span", { class: `viz-swatch ${shape === "dot" ? "is-dot" : ""}`, style: `background:${c}` }), label)));
  }

  function tableView(caption, head, rows) {
    return el("details", { class: "viz-table" }, el("summary", { text: "Show the numbers as a table" }),
      el("div", { class: "viz-table-scroll" }, el("table", {}, el("caption", { text: caption }),
        el("thead", {}, el("tr", {}, head.map((h) => el("th", { scope: "col", text: h })))),
        el("tbody", {}, rows.map((r) => el("tr", {}, r.map((v) => el("td", { text: v }))))))));
  }

  function segmented(label, options, value, onChange) {
    const g = el("div", { class: "viz-seg", role: "group", "aria-label": label });
    options.forEach(([v, text]) => g.append(el("button", { type: "button", value: v, "aria-pressed": String(v === value), text })));
    g.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      onChange(b.value);
    });
    return g;
  }

  function responsive(host, draw) {
    let last = 0;
    const ro = new ResizeObserver(() => { const w = Math.round(host.clientWidth); if (w && w !== last) { last = w; draw(w); } });
    ro.observe(host);
    return () => { last = 0; draw(Math.round(host.clientWidth)); };
  }

  // ------------------------------------------------------------------ explorer 1: landslide threshold
  function thresholdExplorer(slot, rows) {
    const def = rows.findIndex((r) => r.t === 0.5);
    const tuned = rows.findIndex((r) => r.t === 0.325);
    let i = def;
    const series = [["precision", "Precision", COLORS.s1], ["recall", "Recall", COLORS.s2], ["f1", "F1", COLORS.s3]];

    const range = el("input", { type: "range", min: 0, max: rows.length - 1, step: 1, value: i, id: `thr-${Math.random().toString(36).slice(2, 7)}`, "aria-valuetext": "" });
    const out = el("output", { class: "viz-thr-value" });
    const tiles = el("div", { class: "viz-tiles" });
    const chartHost = el("div", { class: "viz-chart" });
    const note = el("p", { class: "viz-note" });
    const presets = el("div", { class: "viz-presets" },
      el("button", { type: "button", text: "0.5 (default)", onclick: () => set(def) }),
      el("button", { type: "button", text: "0.325 (tuned on validation)", onclick: () => set(tuned) }),
      el("button", { type: "button", text: "Find half of the small landslides", onclick: () => set(rows.findIndex((r) => r.small >= 0.5)) }));

    slot.append(
      el("div", { class: "viz-head" },
        el("p", { class: "viz-kicker", text: "Interactive · real test-set results" }),
        el("h3", { text: "Threshold explorer: what does the cut-off trade?" }),
        el("p", { class: "viz-sub", text: "Fine-tuned Prithvi-EO-2.0-600M-TL on 800 Landslide4Sense test tiles. Every pixel gets a landslide probability; the threshold decides which become map. Drag the slider." })),
      el("div", { class: "viz-control" }, el("label", { for: range.id, text: "Probability threshold" }), range, out),
      presets, tiles, legend(series.map(([, l, c]) => [c, l])), chartHost, note,
      tableView("Landslide map scores by threshold (800 test tiles)", ["Threshold", "Precision", "Recall", "F1", "IoU", "Landslides found", "< 0.1 ha found", "False-alarm objects"],
        rows.map((r) => [fmt(r.t, 3), fmt(r.precision), fmt(r.recall), fmt(r.f1), fmt(r.iou), `${Math.round(r.objects * 100)}%`, `${Math.round(r.small * 100)}%`, r.false_alarms.toLocaleString()])));

    function tile(label, value, base, kind) {
      let delta = null;
      if (i !== def && base !== undefined) {
        const d = value - base;
        const txt = kind === "pct" ? `${d > 0 ? "+" : ""}${Math.round(d * 100)} pts` : kind === "int" ? `${d > 0 ? "+" : ""}${d.toLocaleString()}` : `${d > 0 ? "+" : ""}${d.toFixed(3)}`;
        delta = el("span", { class: "viz-delta", text: `${txt} vs 0.5` });
      }
      const shown = kind === "pct" ? `${Math.round(value * 100)}%` : kind === "int" ? value.toLocaleString() : value.toFixed(3);
      return el("div", { class: "viz-tile" }, el("span", { class: "viz-tile-label", text: label }), el("strong", { text: shown }), delta);
    }

    let redraw;
    function set(k) {
      i = Math.max(0, Math.min(rows.length - 1, k));
      range.value = i;
      const r = rows[i], b = rows[def];
      out.textContent = r.t.toFixed(3);
      range.setAttribute("aria-valuetext", `threshold ${r.t}`);
      tiles.replaceChildren(
        tile("Pixel F1", r.f1, b.f1), tile("Pixel IoU", r.iou, b.iou),
        tile("Landslides found", r.objects, b.objects, "pct"), tile("Smallest (< 0.1 ha) found", r.small, b.small, "pct"),
        tile("False-alarm objects", r.false_alarms, b.false_alarms, "int"));
      note.textContent = r.t < 0.25
        ? `Low threshold: ${Math.round(r.small * 100)}% of the smallest landslides are found, but ${r.false_alarms.toLocaleString()} predicted objects touch no real landslide. Good for screening, poor for an inventory.`
        : r.t > 0.6
          ? `High threshold: few false alarms (${r.false_alarms.toLocaleString()} objects), but recall falls to ${Math.round(r.recall * 100)}% of landslide pixels and ${Math.round(r.small * 100)}% of the smallest landslides.`
          : `F1 is nearly flat between about 0.3 and 0.5 (${fmt(r.f1, 3)} here): the cut-off mostly moves the balance between misses and false alarms.`;
      redraw?.();
    }
    range.addEventListener("input", () => set(+range.value));

    const tip = tooltip(chartHost);
    redraw = responsive(chartHost, (w) => {
      const h = 280, m = { l: 44, r: 84, t: 20, b: 40 };
      const x = linear(0.1, 0.9, m.l, w - m.r), y = linear(0, 1, h - m.b, m.t);
      const s = frame(chartHost, { w, h, m, x, y, xTicks: [0.1, 0.3, 0.5, 0.7, 0.9], yTicks: [0, 0.25, 0.5, 0.75, 1], xFmt: (v) => v.toFixed(1), yFmt: (v) => v.toFixed(2), xLabel: "threshold", yLabel: "score" });
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", "Precision rises and recall falls as the threshold increases; F1 peaks between 0.3 and 0.5.");
      const r = rows[i];
      s.append(svg("line", { x1: x(r.t), x2: x(r.t), y1: m.t, y2: h - m.b, stroke: COLORS.ink, "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
      const end = rows[rows.length - 1];
      const labs = dodge(series.map(([k, label]) => ({ label, y: y(end[k]) + 4 })));
      series.forEach(([k, , c], j) => {
        s.append(svg("path", { d: rows.map((d, jj) => `${jj ? "L" : "M"}${x(d.t)},${y(d[k])}`).join(""), fill: "none", stroke: c, "stroke-width": 2, "stroke-linejoin": "round" }));
        s.append(svg("circle", { cx: x(r.t), cy: y(r[k]), r: 5, fill: c, stroke: COLORS.ring, "stroke-width": 2 }));
        const t = svg("text", { x: w - m.r + 8, y: labs[j].y, class: "viz-direct" }); t.textContent = labs[j].label; s.append(t);
      });
      const hit = svg("rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: "transparent", style: "cursor:crosshair" });
      const nearest = (px) => rows.reduce((bi, d, j) => (Math.abs(x(d.t) - px) < Math.abs(x(rows[bi].t) - px) ? j : bi), 0);
      hit.addEventListener("pointermove", (e) => {
        const rect = s.getBoundingClientRect(); const j = nearest(e.clientX - rect.left); const d = rows[j];
        tip.show(x(d.t), y(Math.max(d.precision, d.recall)), `Threshold ${d.t}`, series.map(([k, l, c]) => [c, l, fmt(d[k])]));
      });
      hit.addEventListener("pointerleave", () => tip.hide());
      hit.addEventListener("click", (e) => { const rect = s.getBoundingClientRect(); set(nearest(e.clientX - rect.left)); });
      s.append(hit);
    });
    set(i);
  }

  // ------------------------------------------------------------------ explorer 2: label efficiency
  function labelsExplorer(slot, data) {
    const ARCH = { prithvi_eo_v2_300: ["Prithvi-EO-2.0-300M", COLORS.s1], resnet50_imagenet: ["ResNet-50 (ImageNet)", COLORS.s2], unet_scratch: ["U-Net (from scratch)", COLORS.s3] };
    const TASK = { multicrop: ["Crop mapping", "mIoU", "771 test chips, 13 classes"], landslide: ["Landslides", "landslide IoU", "800 test tiles"] };
    let task = "multicrop";
    const chartHost = el("div", { class: "viz-chart" });
    const note = el("p", { class: "viz-note" });
    const tableSlot = el("div");
    const seg = segmented("Task", Object.entries(TASK).map(([k, v]) => [k, v[0]]), task, (v) => { task = v; update(); });
    slot.append(
      el("div", { class: "viz-head" },
        el("p", { class: "viz-kicker", text: "Interactive · 72 training runs" }),
        el("h3", { text: "Does a foundation model need fewer labels?" }),
        el("p", { class: "viz-sub", text: "Each model trained on 5%, 10%, 25% and 100% of the labels, 3 seeds per point. Lines are seed means; bands are ±1 SD. Hover for values." })),
      el("div", { class: "viz-control" }, seg), legend(Object.values(ARCH).map(([l, c]) => [c, l])), chartHost, note, tableSlot);

    const tip = tooltip(chartHost);
    const redraw = responsive(chartHost, (w) => {
      const rows = data[task];
      const fr = [0.05, 0.1, 0.25, 1];
      const vals = rows.flatMap((r) => [r.mean - r.sd, r.mean + r.sd]);
      const lo = Math.floor(Math.min(...vals) * 20) / 20, hi = Math.ceil(Math.max(...vals) * 20) / 20;
      const h = 300, m = { l: 44, r: w < 560 ? 16 : 150, t: 22, b: 40 };
      const lx = (v) => Math.log10(v);
      const xs = linear(lx(0.05), lx(1), m.l, w - m.r); const x = (v) => xs(lx(v));
      const y = linear(lo, hi, h - m.b, m.t);
      const s = frame(chartHost, { w, h, m, x, y, xTicks: fr, yTicks: niceTicks(lo, hi, 4), xFmt: (v) => `${Math.round(v * 100)}%`, yFmt: (v) => v.toFixed(2), xLabel: "share of training labels (log scale)", yLabel: TASK[task][1] });
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", `${TASK[task][0]}: ${TASK[task][1]} against the share of labels for three models.`);
      const ends = dodge(Object.keys(ARCH).map((a) => { const r = rows.filter((d) => d.arch === a).sort((p, q) => q.fraction - p.fraction)[0]; return { y: y(r.mean) + 4 }; }));
      Object.entries(ARCH).forEach(([a, [label, c]], ai) => {
        const pts = fr.map((f) => rows.find((r) => r.arch === a && r.fraction === f)).filter(Boolean);
        const band = pts.map((p, j) => `${j ? "L" : "M"}${x(p.fraction)},${y(p.mean + p.sd)}`).join("") + pts.slice().reverse().map((p) => `L${x(p.fraction)},${y(p.mean - p.sd)}`).join("") + "Z";
        s.append(svg("path", { d: band, fill: c, opacity: 0.12 }));
        s.append(svg("path", { d: pts.map((p, j) => `${j ? "L" : "M"}${x(p.fraction)},${y(p.mean)}`).join(""), fill: "none", stroke: c, "stroke-width": 2 }));
        pts.forEach((p) => s.append(svg("circle", { cx: x(p.fraction), cy: y(p.mean), r: 4.5, fill: c, stroke: COLORS.ring, "stroke-width": 2 })));
        if (m.r > 100) {
          const last = pts[pts.length - 1];
          void last; const t = svg("text", { x: w - m.r + 10, y: ends[ai].y, class: "viz-direct" }); t.textContent = label.replace(" (ImageNet)", "").replace(" (from scratch)", ""); s.append(t);
        }
      });
      const cross = svg("line", { y1: m.t, y2: h - m.b, stroke: COLORS.axis, "stroke-width": 1, visibility: "hidden" });
      s.append(cross);
      const hit = svg("rect", { x: m.l - 10, y: m.t, width: w - m.l - m.r + 20, height: h - m.t - m.b, fill: "transparent" });
      hit.addEventListener("pointermove", (e) => {
        const px = e.clientX - s.getBoundingClientRect().left;
        const f = fr.reduce((b, v) => (Math.abs(x(v) - px) < Math.abs(x(b) - px) ? v : b), fr[0]);
        cross.setAttribute("x1", x(f)); cross.setAttribute("x2", x(f)); cross.setAttribute("visibility", "visible");
        const at = Object.entries(ARCH).map(([a, [l, c]]) => { const r = rows.find((d) => d.arch === a && d.fraction === f); return [c, l, r ? `${fmt(r.mean, 3)} ± ${fmt(r.sd, 3)}` : "–"]; });
        tip.show(x(f), m.t, `${Math.round(f * 100)}% of labels`, at);
      });
      hit.addEventListener("pointerleave", () => { tip.hide(); cross.setAttribute("visibility", "hidden"); });
      s.append(hit);
    });

    function update() {
      const rows = data[task];
      const get = (a, f) => rows.find((r) => r.arch === a && r.fraction === f)?.mean;
      note.textContent = task === "multicrop"
        ? `Prithvi is best at every label budget. With 25% of the labels it scores ${fmt(get("prithvi_eo_v2_300", 0.25), 3)}, above both baselines trained on all labels (${fmt(get("resnet50_imagenet", 1), 3)}, ${fmt(get("unet_scratch", 1), 3)}). Pre-training on the same kind of imagery pays off.`
        : `A U-Net trained from scratch matches Prithvi at every budget (5%: ${fmt(get("unet_scratch", 0.05), 3)} vs ${fmt(get("prithvi_eo_v2_300", 0.05), 3)}). Single-date 10 m tiles with small objects are far from Prithvi's pre-training data.`;
      tableSlot.replaceChildren(tableView(`${TASK[task][0]} (${TASK[task][2]}): ${TASK[task][1]}, mean ± SD over seeds`, ["Model", "5%", "10%", "25%", "100%"],
        Object.entries(ARCH).map(([a, [l]]) => [l, ...[0.05, 0.1, 0.25, 1].map((f) => { const r = rows.find((d) => d.arch === a && d.fraction === f); return r ? `${fmt(r.mean, 3)} ± ${fmt(r.sd, 3)}` : "–"; })])));
      redraw();
    }
    update();
  }

  // ------------------------------------------------------------------ explorer 3: hurricanes
  function stormsExplorer(slot, data) {
    let sid = "michael2018", xKey = "gust";
    // Keep the original values and ranks. The source includes ratios greater than one.
    const outageLabel = v => v === null ? "–" : fmt(v, 3) + (v > 1 ? " *" : "");
    const G = { hit: ["10 highest-gust units", COLORS.s2], control: ["10 lowest-gust units", COLORS.s1], other: ["other units", COLORS.other] };
    const chartHost = el("div", { class: "viz-chart" });
    const stats = el("div", { class: "viz-tiles" });
    const note = el("p", { class: "viz-note" });
    const tableSlot = el("div");
    slot.append(
      el("div", { class: "viz-head" },
        el("p", { class: "viz-kicker", text: "Interactive · three hurricanes" }),
        el("h3", { text: "Does the embedding change follow the storm?" }),
        el("p", { class: "viz-sub", text: "Each dot is a parish or county, scored from 480 m patches clear in all four image windows (frozen Prithvi-EO-2.0-300M-TL). Storm effect above 0 = changed more than in a storm-free year. Hover a dot." })),
      el("div", { class: "viz-control viz-control-row" },
        segmented("Hurricane", Object.entries(data).map(([k, v]) => [k, `${v.name} ${v.year}`]), sid, (v) => { sid = v; update(); }),
        segmented("Compare with", [["gust", "Storm gust"], ["outage", "Power outages"]], xKey, (v) => { xKey = v; update(); })),
      el("p", { class: "viz-note", text: "* Some recorded outage ratios exceed 1. Their denominators need verification. The chart and correlations use the original ratios, so treat outage comparisons as provisional." }),
      stats, legend(Object.values(G).map(([l, c]) => [c, l, "dot"])), chartHost, note, tableSlot);

    const tip = tooltip(chartHost);
    const redraw = responsive(chartHost, (w) => {
      const st = data[sid];
      const pts = st.units.filter((u) => u[xKey] !== null && u.effect !== null);
      const xv = pts.map((u) => u[xKey]), yv = pts.map((u) => u.effect);
      const xlo = Math.min(...xv), xhi = Math.max(...xv);
      const pad = (xhi - xlo) * 0.05;
      const ylim = Math.max(Math.abs(Math.min(...yv)), Math.abs(Math.max(...yv))) * 1.1;
      const h = 320, m = { l: 56, r: 18, t: 22, b: 42 };
      const x = linear(xlo - pad, xhi + pad, m.l, w - m.r), y = linear(-ylim, ylim, h - m.b, m.t);
      const s = frame(chartHost, { w, h, m, x, y, xTicks: niceTicks(xlo - pad, xhi + pad, 5), yTicks: niceTicks(-ylim, ylim, 4),
        xFmt: (v) => (xKey === "outage" ? fmt(v, 2) : `${v}`), yFmt: (v) => v.toFixed(3),
        xLabel: xKey === "gust" ? "storm gust (m/s)" : "recorded outage ratio", yLabel: "storm effect" });
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", `${st.name}: storm effect of each ${st.unit} against ${xKey}.`);
      s.append(svg("line", { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), stroke: COLORS.axis, "stroke-width": 1, "stroke-dasharray": "4 3" }));
      ["other", "control", "hit"].forEach((g) => pts.filter((u) => u.group === g).forEach((u) => {
        const c = svg("circle", { cx: x(u[xKey]), cy: y(u.effect), r: g === "other" ? 5 : 6.5, fill: G[g][1], stroke: COLORS.ring, "stroke-width": 2, tabindex: 0, class: "viz-dot" });
        const show = () => tip.show(x(u[xKey]), y(u.effect), `${u.name} (${G[g][0].replace(/^10 /, "").replace(/ units$/, "")})`,
          [[null, "storm effect", fmt(u.effect, 4)], [null, "m/s gust", u.gust === null ? "–" : fmt(u.gust, 1)],
           [null, "outage ratio", outageLabel(u.outage)], [null, "clear patches", u.patches.toLocaleString()]]);
        c.addEventListener("pointerenter", show); c.addEventListener("focus", show);
        c.addEventListener("pointerleave", () => tip.hide()); c.addEventListener("blur", () => tip.hide());
        s.append(c);
      }));
    });

    function update() {
      const st = data[sid], d = st.dose[xKey] || {}, hc = st.hit_vs_control;
      const partial = st.dose["outage | gust (partial)"] || {};
      stats.replaceChildren(
        el("div", { class: "viz-tile" }, el("span", { class: "viz-tile-label", text: "Hit − control storm effect" }), el("strong", { text: `${hc.diff > 0 ? "+" : ""}${fmt(hc.diff, 4)}` }),
          el("span", { class: "viz-delta", text: `[${fmt(hc.lo, 4)}, ${fmt(hc.hi, 4)}], ${pfmt(hc.p)}` })),
        el("div", { class: "viz-tile" }, el("span", { class: "viz-tile-label", text: `Spearman ρ with ${xKey === "gust" ? "gust" : "outages"}` }), el("strong", { text: fmt(d.rho, 2) }),
          el("span", { class: "viz-delta", text: `[${fmt(d.lo, 2)}, ${fmt(d.hi, 2)}], ${pfmt(d.p)}, n = ${d.n}` })),
        el("div", { class: "viz-tile" }, el("span", { class: "viz-tile-label", text: "Outages, beyond gust (partial ρ)" }), el("strong", { text: fmt(partial.rho, 2) }),
          el("span", { class: "viz-delta", text: pfmt(partial.p) })));
      note.textContent = {
        ida2021: "Ida: hit parishes clearly stand out (p = 0.009), and at chip level the change adds information about outages beyond gust. At patch level the dose–response is weak because many inland parishes with little damage are admitted.",
        laura2020: "Laura: only the landfall core (Cameron, Calcasieu, Vermilion) stands out. Inland hit parishes in rice and pasture country are negative, so the 10-vs-10 test is not significant (p = 0.43).",
        michael2018: "Michael: the clearest footprint, and the effect follows the wind field (ρ = 0.72 with gust). But gust alone explains Michael's outages, so the embedding adds nothing beyond it (partial ρ = 0.04).",
      }[sid];
      tableSlot.replaceChildren(tableView(`Hurricane ${st.name} ${st.year}: storm effect per ${st.unit}`, [st.unit[0].toUpperCase() + st.unit.slice(1), "Group", "Storm effect", "Gust (m/s)", "Outage ratio", "Clear patches"],
        st.units.slice().sort((a, b) => b.effect - a.effect).map((u) => [u.name, u.group, fmt(u.effect, 4), u.gust === null ? "–" : fmt(u.gust, 1), outageLabel(u.outage), u.patches.toLocaleString()])));
      redraw();
    }
    update();
  }

  // ------------------------------------------------------------------ mount explorers
  let dataPromise;
  function mount(slot) {
      if (slot.dataset.mounted) return;
      slot.dataset.mounted = "1";
      slot.classList.add("viz", "is-loading");
      dataPromise ??= fetch(DATA_URL).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
      dataPromise.then((d) => {
        slot.classList.remove("is-loading");
        ({ threshold: () => thresholdExplorer(slot, d.threshold), labels: () => labelsExplorer(slot, d.labels), storms: () => stormsExplorer(slot, d.storms) })[slot.dataset.explorer]?.();
      }).catch(() => { slot.classList.remove("is-loading"); slot.textContent = "The interactive chart could not load. The figures and tables on this page show the same results."; });
  }
  function mountExplorers() {
    const slots = [...document.querySelectorAll(".explorer-slot[data-explorer]")].filter((s) => !s.closest("[hidden]"));
    if (!slots.length) return;
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); mount(e.target); } }), { rootMargin: "400px" });
      slots.forEach((s) => io.observe(s));
    } else slots.forEach(mount);
  }

  // explorer tabs on the index page
  function initExploreTabs(root) {
    const tabs = [...root.querySelectorAll("[role=tab]")];
    if (!tabs.length) return;
    const select = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(x.getAttribute("aria-controls"));
        panel.hidden = !on;
        if (on) panel.querySelectorAll(".explorer-slot").forEach(mount);
      });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
        e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true);
      });
    });
    root.querySelector("[role=tablist]").hidden = false;
    select(tabs[0]);
  }

  document.querySelectorAll("[data-tutorials-index]").forEach(initIndex);
  document.querySelectorAll(".tutorial-page[data-url]").forEach(initPage);
  mountExplorers();
  document.querySelectorAll("[data-explore-tabs]").forEach(initExploreTabs);
})();

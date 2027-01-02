(() => {
  "use strict";
  const root = document.querySelector("[data-comparison-dashboard]");
  const find = selector => root.querySelector(selector);
  const tasks = JSON.parse(find("#bench-data").textContent);
  const taskSelect = find("#bench-task");
  const metricSelect = find("#bench-metric");
  const taskButtons = root.querySelectorAll("[data-task]");
  const categories = root.querySelectorAll("[data-category]");
  const modes = root.querySelectorAll("[data-mode]");
  const fallbackLink = find(".bench-export input");
  let task, metric, mode;

  function showChart() {
    const higher = metric.direction === "higher";
    const gap = mode === "gap";
    const ordered = Object.entries(metric.scores).sort((a, b) => higher ? b[1] - a[1] : a[1] - b[1]);
    const leading = ordered[0][1];
    const values = ordered.map(([, score]) => gap ? Math.abs(leading - score) : score);
    const max = Math.max(...values) || 1;
    const unit = metric.unit ? " (" + metric.unit + ")" : "";
    find("#bench-meaning").textContent = metric.meaning;
    find("#bench-direction").textContent = gap ? "Distance from the best score" : higher ? "↑ Higher is better" : "↓ Lower is better";
    find("#bench-unit").textContent = (gap ? "Gap" : "Score") + unit;
    find(".bench-chart caption").textContent = [task.title, metric.label, gap ? "Gap from best" : "Score", metric.unit].join(" ");
    const table = find(".bench-chart tbody");
    // Keep missing measurements out of the ranking, gap calculation and export.
    find(".bench-chart tfoot").hidden = "OlmoEarth-L" in metric.scores;
    table.replaceChildren();
    ordered.forEach(([model, score], index) => {
      const row = table.insertRow();
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = model;
      row.append(label);
      const bar = row.insertCell();
      bar.setAttribute("aria-hidden", "true");
      bar.append(document.createElement("span"));
      bar.style.setProperty("--score", 100 * values[index] / max + "%");
      row.insertCell().textContent = values[index].toFixed(metric.decimals);
      row.classList.toggle("bench-best", score === leading);
    });
    find("#bench-finding").textContent = metric.finding;
    find("#bench-lesson").href = metric.lesson;
    find("#bench-dataset").textContent = task.dataset;
    find("#bench-description").textContent = task.description;
    find("#bench-note").textContent = metric.note || "";
  }

  function showScene() {
    const examples = {
      crops: ["crop", "uncertainty"],
      floods: ["flood", "flood_uncertainty"],
      landslides: ["landslide", "landslide_uncertainty"],
      clouds: ["cloud_olmoearth", "cloud_uncertainty"],
      moisture: ["moisture"],
      terrain: [metric.id === "slope-r2" ? "slope" : "relief"]
    };
    const key = examples[task.id][metric.category === "uncertainty" ? 1 : 0];
    root.querySelectorAll("[data-scene]").forEach(el => {
      el.hidden = el.dataset.scene !== key;
      if (el.hidden) return;
      // Cropped images sit outside their clipped window until they load, so
      // the browser never sees them as on screen. Load the open scene directly.
      el.querySelectorAll("img").forEach(img => img.loading = "eager");
    });
  }

  function render() {
    taskSelect.value = task.id;
    taskButtons.forEach(btn => btn.setAttribute("aria-pressed", btn.dataset.task === task.id));
    categories.forEach(btn => {
      btn.hidden = !task.metrics.some(m => m.category === btn.dataset.category);
      btn.setAttribute("aria-pressed", btn.dataset.category === metric.category);
    });
    find(".bench-categories").hidden = task.metrics.every(m => m.category === "performance");
    metricSelect.replaceChildren(...task.metrics
      .filter(m => m.category === metric.category)
      .map(m => new Option(m.label, m.id)));
    metricSelect.value = metric.id;
    modes.forEach(btn => btn.setAttribute("aria-pressed", btn.dataset.mode === mode));
    fallbackLink.hidden = true;
    showChart();
    showScene();
  }

  function load() {
    const query = new URLSearchParams(location.search);
    task = tasks.find(item => item.id === query.get("task")) || tasks[0];
    metric = task.metrics.find(item => item.id === query.get("metric")) || task.metrics[0];
    mode = query.get("view") === "gap" ? "gap" : "score";
    render();
  }

  function comparisonUrl() {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set("task", task.id);
    url.searchParams.set("metric", metric.id);
    if (mode === "gap") url.searchParams.set("view", mode);
    return url.href;
  }

  function update() {
    render();
    history.replaceState(null, "", comparisonUrl());
  }

  function changeTask(id) {
    if (task.id === id) return;
    task = tasks.find(item => item.id === id);
    metric = task.metrics.find(item => item.id === metric.id)
      || task.metrics.find(item => item.category === metric.category) || task.metrics[0];
    update();
  }
  taskButtons.forEach(btn => btn.addEventListener("click", () => changeTask(btn.dataset.task)));
  taskSelect.addEventListener("change", () => changeTask(taskSelect.value));
  categories.forEach(btn => btn.addEventListener("click", () => {
    if (metric.category === btn.dataset.category) return;
    metric = task.metrics.find(item => item.category === btn.dataset.category);
    update();
  }));
  metricSelect.addEventListener("change", () => {
    metric = task.metrics.find(item => item.id === metricSelect.value);
    update();
  });
  modes.forEach(btn => btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    update();
  }));

  find("#bench-copy").addEventListener("click", async () => {
    const link = comparisonUrl();
    try {
      await navigator.clipboard.writeText(link);
      const label = find("#bench-copy span");
      label.textContent = "Link copied";
      setTimeout(() => label.textContent = "Copy comparison link", 2200);
    } catch {
      fallbackLink.value = link;
      fallbackLink.hidden = false;
      fallbackLink.select();
    }
  });

  find("#bench-download").addEventListener("click", () => {
    const rows = [["Task", "Dataset", "Category", "Metric", "Definition", "Direction", "Model", "Score", "Unit", "Notes", "Lesson"]];
    for (const m of task.metrics) {
      for (const [model, score] of Object.entries(m.scores)) {
        rows.push([task.title, task.dataset, m.category, m.label, m.meaning, m.direction, model,
          score.toFixed(m.decimals), m.unit, m.note || "", new URL(m.lesson, location.origin).href]);
      }
    }
    const csv = rows.map(row => row.map(v => '"' + v.replaceAll('"', '""') + '"').join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    link.download = "model-comparison-" + task.id + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  window.addEventListener("popstate", load);
  load();
  find("#bench-app").hidden = false;
})();

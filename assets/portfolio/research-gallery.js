"use strict";

function wireFigureViewer(gallery) {
  const viewer = gallery.querySelector("[data-gallery-viewer]");
  if (typeof viewer?.showModal !== "function") return;

  const title = viewer.querySelector("h3");
  const canvas = viewer.querySelector("[data-gallery-canvas]");
  const image = canvas.querySelector("img");
  const zoom = viewer.querySelector("[data-gallery-zoom]");
  const original = viewer.querySelector("[data-gallery-original]");
  let trigger;

  gallery.querySelectorAll("[data-gallery-inspect]").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
  });

  function updateZoom() {
    canvas.dataset.zoom = zoom.value;
    canvas.scrollTop = 0;
    canvas.scrollLeft = 0;
  }

  gallery.addEventListener("click", (event) => {
    const link = event.target.closest("[data-gallery-inspect]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    trigger = link;
    const preview = link.querySelector("img");
    const stage = link.closest(".gallery-stage");
    const width = preview.getAttribute("width");
    title.textContent = stage.querySelector(".kicker").textContent + " · " + stage.querySelector("[data-gallery-figure-title]").textContent;
    image.alt = preview.alt;
    image.width = Number(width);
    image.height = Number(preview.getAttribute("height"));
    image.src = link.href;
    original.href = link.href;
    canvas.style.setProperty("--figure-width", width + "px");
    zoom.value = "fit";
    viewer.showModal();
    updateZoom();
  });

  zoom.addEventListener("change", updateZoom);
  viewer.addEventListener("close", () => trigger?.focus({ preventScroll: true }));
}

document.querySelectorAll("[data-research-gallery]").forEach(wireFigureViewer);

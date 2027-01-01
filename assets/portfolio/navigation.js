(() => {
  "use strict";
  const menuButton = document.querySelector(".menu-toggle");
  const menu = document.querySelector("#menu");
  if (!menuButton || !menu) return;
  menuButton.hidden = false;
  function setMenu(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menuButton.querySelector("use").setAttribute("href", open ? "#close-icon" : "#menu-icon");
    menu.classList.toggle("open", open);
  }
  menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  let float;
  document.addEventListener("click", (e) => {
    if (!menuButton.contains(e.target) && !float?.contains(e.target)) setMenu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (menu.classList.contains("open") && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
  window.matchMedia("(max-width:900px)").addEventListener("change", () => setMenu(false));
  if (!document.querySelector(".reader-width, .page-shell, [data-comparison-dashboard]")) return;
  // On phones the header scrolls away with the page. Once it is out of view, show a floating
  // menu button that brings the reader back to the header and opens the menu.
  const header = document.querySelector(".mast");
  const phone = window.matchMedia("(max-width: 800px)");
  float = document.createElement("button");
  float.type = "button";
  float.id = "menu-float";
  float.hidden = true;
  float.setAttribute("aria-label", "Open the site menu");
  float.innerHTML = '<span aria-hidden="true"></span>';
  document.body.append(float);
  float.addEventListener("click", () => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    const open = () => {
      setMenu(true);
      menuButton.focus({ preventScroll: true });
    };
    if (still || window.scrollY < 2) return open();
    let done = false;
    const once = () => { if (!done) { done = true; open(); } };
    window.addEventListener("scrollend", once, { once: true });
    setTimeout(once, 700); // browsers without scrollend, or a scroll that ends early
  });
  if (header && "IntersectionObserver" in window) {
    let offscreen = false;
    const update = () => (float.hidden = !(phone.matches && offscreen));
    new IntersectionObserver(([entry]) => {
      offscreen = !entry.isIntersecting;
      update();
    }).observe(header);
    phone.addEventListener?.("change", update);
  }

})();

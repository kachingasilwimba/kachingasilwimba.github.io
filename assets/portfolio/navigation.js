(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const menu = $("menu");
  menu.hidden = false;
  function navOpen(state) {
    menu.setAttribute("aria-expanded", String(state));
  }
  menu.addEventListener("click", () =>
    navOpen(menu.getAttribute("aria-expanded") !== "true"),
  );

  // On phones the header scrolls away with the page. Once it is out of view, show a floating
  // menu button that brings the reader back to the header and opens the menu.
  const header = document.querySelector(".masthead");
  const phone = window.matchMedia("(max-width: 800px)");
  const float = document.createElement("button");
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
      navOpen(true);
      menu.focus({ preventScroll: true });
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

  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target) && !float.contains(e.target)) navOpen(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest(".masthead")) navOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      navOpen(false);
      menu.focus();
    }
  });
})();

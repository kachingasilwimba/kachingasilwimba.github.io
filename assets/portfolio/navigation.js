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
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) navOpen(false);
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

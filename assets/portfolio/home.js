(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const menu = document.querySelector("#menu");
  menuButton.hidden = false;
  function setMenu(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menuButton.querySelector("use").setAttribute("href", open ? "#close-icon" : "#menu-icon");
    menu.classList.toggle("open", open);
  }
  menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (!menuButton.contains(e.target)) setMenu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
  window.matchMedia("(max-width:900px)").addEventListener("change", () => setMenu(false));
  const divider = document.querySelector(".compare input");
  if (divider) {
    divider.hidden = false;
    const dates = divider.parentElement.querySelectorAll("span");
    function compare() {
      dates[0].hidden = divider.value < 32;
      dates[1].hidden = divider.value > 68;
      divider.parentElement.style.setProperty("--divide", divider.value + "%");
      divider.setAttribute(
        "aria-valuetext",
        divider.value + "% January, " + (100 - divider.value) + "% July",
      );
    }
    divider.addEventListener("input", compare);
    compare();
  }

  // Long-form projects now live under /research/. Keep original shared
  // section links and figure bookmarks pointing to the same material.
  function followResearchLink() {
    const index = document.getElementById("research-index");
    if (!index) return;
    const fragment = location.hash.slice(1);
    const legacy = fragment.match(
      /^gallery-(?:figure|thumb|topic|title)-(moisture|emulation|streamflow)(-[a-z0-9-]+)?$/,
    );
    if (legacy) {
      const [, study, part] = legacy;
      const figure = part ? "#gallery-figure-" + study + part : "";
      location.replace(index.href + study + "/" + figure);
    } else if (
      /^(?:hurricanes|chart|foundation-models|soil-moisture|uncertainty|crop-mapper|vegetation|power-grid|gallery-project-(?:moisture|emulation|streamflow))$/.test(
        fragment,
      )
    ) {
      location.replace(index.href + location.hash);
    }
  }
  followResearchLink();
  window.addEventListener("hashchange", followResearchLink);
})();

(() => {
  "use strict";
  const form = document.querySelector("#publication-filters");
  const tools = form.closest("details");
  const wide = window.matchMedia("(min-width: 961px)");
  tools.open = wide.matches;
  wide.addEventListener("change", () => {
    if (wide.matches) tools.open = true;
  });
  const entries = [...document.querySelectorAll(".publication-item[data-topic]")];
  const lists = document.querySelectorAll(".publication-list");
  const normalize = text => text.toLowerCase().replace(/\s+/g, " ").trim();
  const index = entries.map(item => normalize(item.dataset.topic + " " + item.textContent));
  function filter() {
    const words = normalize(form.elements.query.value).split(" ");
    const topic = form.elements.topic.value;
    let count = 0;
    entries.forEach((item, i) => {
      item.hidden = (topic && topic !== item.dataset.topic) || !words.every(word => index[i].includes(word));
      if (!item.hidden) count++;
    });
    for (const list of lists) {
      const section = list.closest("section");
      section.hidden = !list.querySelector("li:not([hidden])");
      document.querySelector('.on-this-page a[href="#' + section.id + '"]').hidden = section.hidden;
    }
    form.querySelector("output").value = count ? count + " of " + entries.length + " results" : "No results. Try another topic or reset the filters.";
  }

  form.addEventListener("input", filter);
  form.addEventListener("reset", () => requestAnimationFrame(filter));
  form.addEventListener("submit", event => event.preventDefault());
  form.hidden = false;
  filter();

  for (const item of entries) {
    const authors = item.querySelector(".publication-authors").textContent;
    const year = item.querySelector(".publication-year").textContent;
    const link = item.querySelector("h3 a");
    const {venue, kind} = item.dataset;
    const title = link.textContent;
    const citation = authors + " (" + year + "). " + title + (/[.?!]$/.test(title) ? " " : ". ") + venue + ". " + link.href;
    const button = item.querySelector("[data-copy-citation]");
    const status = item.querySelector('[role="status"]');
    button.hidden = false;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(citation);
        status.textContent = "Citation copied";
        setTimeout(() => { status.textContent = ""; }, 2500);
      } catch {
        status.textContent = citation;
        const selection = window.getSelection();
        selection.selectAllChildren(status);
      }
    });

    const names = authors.replace(/, and /g, ", ").split(", ");
    const shortTitle = title.split(/\s+/).slice(0, 4).join("");
    const key = names[0].split(" ").pop() + year + (shortTitle + kind).replace(/[^a-z0-9]/gi, "");
    const journal = kind === "Journal article";
    const fields = {
      title: "{" + title + "}",
      author: names.join(" and "),
      year,
      [journal ? "journal" : "howpublished"]: venue,
      url: link.href
    };
    if (!journal) fields.note = kind;
    if (link.hostname === "doi.org") fields.doi = link.pathname.slice(1);
    const lines = Object.entries(fields).map(([name, value]) =>
      "  " + name + " = {" + (["url", "doi"].includes(name) ? value : value.replace(/[&%#_]/g, "\\$&")) + "}");
    const bib = "@" + (journal ? "article" : "misc") + "{" + key + ",\n" + lines.join(",\n") + "\n}\n";
    const download = item.querySelector("[data-bib]");
    download.href = URL.createObjectURL(new Blob([bib], {type:"application/x-bibtex;charset=utf-8"}));
    download.download = key + ".bib";
    download.hidden = false;
  }
})();

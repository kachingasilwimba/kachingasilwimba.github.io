"""Build the "Prithvi vs other foundation models" lessons from the prithvi-vs-eo-foundation-models repo.

Run from the site root with the repo checked out:
    python _tools/make_site_fm_lessons.py ../prithvi-vs-eo-foundation-models .

That repo has notebooks rather than tutorial markdown, so each executed notebook becomes one lesson: its markdown
cells become the text, its figure outputs become WebP images, small result tables become markdown tables and the
Findings cells are kept. Lesson 0 is built from the README.

Writes: _pages/tutorials/foundation-models/*.md, assets/portfolio/tutorials/foundation-models--*.webp and the
foundation-models track in _data/tutorials.yml (the other tracks are left untouched).
"""
import base64, io, json, math, re, sys
from html.parser import HTMLParser
from pathlib import Path
from PIL import Image

repo, site = map(Path, sys.argv[1:3])
TRACK = "foundation-models"
REPO_URL, BRANCH = "https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models", "main"
TITLE = "Prithvi-EO-2.0 vs other Earth-observation foundation models"
BLURB = ("Training Prithvi-EO-2.0 against TerraMind, DOFA, Satlas and SSL4EO with one fixed recipe on flood, landslide "
         "and crop mapping, then comparing frozen Prithvi, TerraMind-L and DOFA-L embeddings for hurricane damage and "
         "cloud filling, with geospatial checks against independent data, and how far each model's uncertainty can "
         "be trusted.")
P1, P2 = "Part 1 · Fine-tuned mapping", "Part 2 · Hurricanes with frozen encoders"
P3 = "Part 3 · How sure are the models?"
TRAIN = "Training: 1 A100 GPU, minutes per run; notebook: CPU"
FROZEN = "Embeddings: 1 GPU; notebook: CPU"
UQ_SEEDS = "No new training; seed predictions: 1 GPU; notebook: CPU"
UQ_CPU = "No new training: saved probabilities; CPU only"

# (notebook, slug, part, level, compute, data, question, summary, takeaway)
LESSONS = [
    ("flood_foundation_model_comparison", "flood-mapping", P1, "Intermediate", TRAIN,
     "Sen1Floods11: 252 training and 90 test chips, plus 15 chips of the held-out Bolivia flood",
     "Would any Earth-observation foundation model map floods as well as Prithvi-EO-2.0?",
     "Train TerraMind, DOFA, Satlas and SSL4EO with Prithvi's exact recipe on Sen1Floods11, then test label efficiency, "
     "band choice, frozen encoders, radar and model size.",
     "No foundation model beats Prithvi-EO-2.0-300M on floods (water IoU 0.823), and a U-Net trained from scratch "
     "does as well (0.828): flood water is spectrally simple."),
    ("landslide_foundation_model_comparison", "landslide-mapping", P1, "Intermediate", TRAIN,
     "Landslide4Sense, with the Prithvi model study's splits and label subsets",
     "Do TerraMind-L or DOFA-L, the open models closest to Prithvi-300M in size, map landslides better?",
     "Compare Prithvi-300M with size-matched TerraMind-L and DOFA-L on landslides, from 5 % of the labels to all of "
     "them, with frozen and 6-band controls.",
     "TerraMind-L edges Prithvi-300M (landslide IoU 0.438 vs 0.408, not significant) by finding more landslide "
     "pixels at lower precision; DOFA-L is reliably worse (0.364)."),
    ("crop_foundation_model_comparison", "crop-mapping", P1, "Intermediate", TRAIN,
     "HLS multi-temporal crop chips: three dates, 13 classes, contiguous US",
     "Which encoder maps crop types best, and does Prithvi's lead come from the encoder or from using several dates?",
     "Map 13 crop and land-cover classes with Prithvi-300M, TerraMind-L and DOFA-L, and use a date-by-date Prithvi "
     "control to find where the difference comes from.",
     "Prithvi-300M maps crops best (mIoU 0.508) and its lead grows as labels get scarce; the advantage comes from an "
     "encoder pretrained on HLS, not from attention across dates."),
    ("storm_embedding_comparison", "storm-embeddings", P2, "Advanced", FROZEN,
     "HLS composites, chips and 480 m patches of the storm study for Ida, Laura and Michael; URMA gust; EAGLE-I outages",
     "Is seeing hurricane damage in frozen embeddings special to Prithvi, or does any same-size model see it?",
     "Repeat the storm-embedding analysis with frozen TerraMind-L and DOFA-L on exactly the same images, and compare "
     "how each encoder's change tracks wind and power outages.",
     "All three encoders see the hurricanes and largely agree (ρ 0.83–0.94); Prithvi separates hit from control "
     "parishes best for Ida (AUC 0.85) and Michael (0.88)."),
    ("storm_embedding_geospatial", "storm-embeddings-geospatial", P2, "Advanced", FROZEN,
     "The storm-embedding patches, with local gust, storm tracks, the US Forest Service damage survey and land cover",
     "Do the storm effects hold up against independent data: local gust, the storm track and a forest-damage survey?",
     "Put every 480 m patch on the map and test each encoder against local gust, distance to the track, a forest "
     "damage survey, a no-hurricane placebo and land cover.",
     "Against the US Forest Service damage survey, Prithvi separates damaged from undamaged forest best in all three "
     "storms (AUC 0.86 / 0.79 / 0.94); no encoder beats it on any test."),
    ("cloud_reconstruction_comparison", "cloud-reconstruction", P2, "Advanced", FROZEN,
     "1,029 clear post-storm HLS chips from the storm study, hidden with real cloud shapes or completely",
     "Which frozen encoder lets a small head fill in cloud-hidden ground after a hurricane most accurately?",
     "Give Prithvi, TerraMind-L and DOFA-L the same trained reconstruction head and compare how well each fills "
     "cloud-hidden ground, and whether the fill keeps the storm damage.",
     "With the same head, Prithvi reconstructs hidden ground most accurately (RMSE 224 vs 243 for TerraMind-L and "
     "293 for DOFA-L, partly hidden chips), in every storm."),
    ("cloud_reconstruction_geospatial", "cloud-reconstruction-geospatial", P2, "Advanced", FROZEN,
     "The cloud-test patches, with land cover, gust, distance to the track and the forest-damage survey",
     "Does the cloud-filling ranking hold across the map, land cover and storm exposure?",
     "Map the reconstruction error of every hidden patch and test whether the ranking holds across space, distance "
     "to visible ground, land cover, gust and the forest-damage survey.",
     "Prithvi plus the trained head is best on every land cover, gust and track-distance class, and every encoder "
     "difference survives a 20 km block bootstrap."),
    ("flood_uncertainty", "flood-uncertainty", P3, "Advanced", UQ_SEEDS,
     "The flood comparison's three fine-tuned seeds per model and training fraction, on the test chips and Bolivia",
     "How sure is each model about its flood map, and does its uncertainty point at the wrong pixels?",
     "Use the three seeds of every flood model as a deep ensemble, split each pixel's uncertainty into aleatoric and "
     "epistemic parts, and test calibration, error detection and the unseen Bolivia flood.",
     "Flood uncertainty is mostly aleatoric (epistemic 2-4 %) and finds the errors: setting aside Prithvi's 10 % most "
     "uncertain pixels cuts wrong pixels from 2.1 % to 0.3 %. The U-Net that wins on IoU has the least useful uncertainty."),
    ("crop_uncertainty", "crop-uncertainty", P3, "Advanced", UQ_SEEDS,
     "The crop comparison's three seeds per model and label fraction, on the 771 test chips",
     "How calibrated are the crop maps, and where does epistemic uncertainty come from?",
     "Ensemble the crop models' seeds, measure calibration and the two kinds of uncertainty from 5 % to 100 % of the "
     "labels, and look at rare crops.",
     "Calibration flips with labels: Prithvi is over-confident with 5 % of the labels and best calibrated with all of "
     "them. Prithvi-600M-TL's uncertainty finds wrong pixels best at every fraction, and rare crops carry the most "
     "epistemic uncertainty."),
    ("landslide_uncertainty", "landslide-uncertainty", P3, "Advanced", UQ_CPU,
     "The landslide comparison's saved test probabilities: three seeds per model and label fraction, 2,074 test landslides",
     "Are the landslide probabilities calibrated, and are the landslides a model misses marked as uncertain?",
     "Read back every landslide run's probabilities as seed ensembles, for the four foundation models and two "
     "baselines, and test uncertainty per pixel and per landslide.",
     "Uncertainty finds wrong pixels (the 5 % most uncertain hold 76-84 % of errors) but not missed landslides, which "
     "are less uncertain than found ones. Every model is under-confident and needs recalibration."),
    ("storm_uncertainty", "storm-uncertainty", P3, "Advanced", "Probe ensembles: CPU only",
     "Each encoder's per-patch storm change, with the US Forest Service damage survey for Ida, Laura and Michael",
     "Can frozen-encoder change signals give trustworthy damage probabilities, and do they warn on an unseen storm?",
     "Turn each encoder's change signal into a damage probability with bootstrap probe ensembles, within a storm and "
     "transferred to an unseen one.",
     "Damage probabilities are calibrated within a storm, but on an unseen storm they are 2-5 times off and epistemic "
     "uncertainty gives no warning. Prithvi-TL encoders give the most useful probabilities in all six cases."),
    ("cloud_uncertainty", "cloud-uncertainty", P3, "Advanced", "Heads: 12 GPU runs; notebook: CPU",
     "The cloud comparison's chips, with mean-and-variance heads retrained on the same frozen encoders and seeds",
     "Can a cloud fill come with an honest error bar, and does it flag the worst fills?",
     "Retrain the cloud head to predict a mean and a variance per pixel, ensemble three seeds and test interval "
     "coverage, error detection and where the intervals fail.",
     "90 % intervals cover 90-92 % with no loss of fill quality, and the predicted error tracks the real one "
     "(Spearman 0.78-0.87), but intervals are too narrow at gusts above 40 m/s and over marsh."),
]
URL = {nb: f"/geoai/{TRACK}/{slug}/" for nb, slug, *_ in LESSONS}

IMG_OUT = site / "assets" / "portfolio" / "tutorials"
PAGES = site / "_pages" / "tutorials" / TRACK
PAGES.mkdir(parents=True, exist_ok=True)
for old in list(IMG_OUT.glob(f"{TRACK}--*.webp")) + list(PAGES.glob("*.md")):   # start clean
    old.unlink()


class Table(HTMLParser):
    """Collect the rows of the first HTML table (pandas output) as lists of cell text."""
    def __init__(self):
        super().__init__(); self.rows, self.cell, self.inside = [], None, False
    def handle_starttag(self, tag, attrs):
        if tag == "tr": self.rows.append([])
        elif tag in ("td", "th") and self.rows: self.cell = []
    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None and self.rows:
            self.rows[-1].append(" ".join("".join(self.cell).split())); self.cell = None
    def handle_data(self, data):
        if self.cell is not None: self.cell.append(data)


def html_table(html, max_rows=24):
    if html.count("<table") != 1:
        return ""
    t = Table(); t.feed(html)
    rows = [r for r in t.rows if any(c for c in r)]
    # pandas puts the index name ("model", "split") on its own header row: move it into the corner cell
    if len(rows) > 2 and rows[1][0] and not any(rows[1][1:]):
        rows[0][0] = rows[0][0] or rows[1][0]
        del rows[1]
    if len(rows) < 2 or len(rows) > max_rows + 1:
        return ""
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    esc = lambda c: c.replace("|", "\\|")
    out = ["| " + " | ".join(esc(c) for c in rows[0]) + " |", "|" + "---|" * width]
    out += ["| " + " | ".join(esc(c) for c in r) + " |" for r in rows[1:]]
    return "\n".join(out)


def save_png(b64, name):
    im = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
    if im.width > 2000:
        im = im.resize((2000, round(im.height * 2000 / im.width)), Image.Resampling.LANCZOS)
    path = IMG_OUT / f"{TRACK}--{name}.webp"
    im.save(path, "WEBP", quality=82, method=6)
    return path


def thumb_of(path):
    t = path.with_name(path.stem + "--thumb.webp")
    im = Image.open(path); im.thumbnail((720, 720)); im.save(t, "WEBP", quality=80, method=6)
    return "/" + str(t.relative_to(site))


def tex(m):
    """The notebooks' few inline formulas ($\\bar p$, $\\frac13\\sum_s H(p_s)$) as plain HTML: the site loads no math library."""
    s = m.group(1)
    s = re.sub(r"\\frac\s*1\s*3", "⅓", s)
    s = re.sub(r"\\frac\s*\{?(\w+)\}?\s*\{?(\w+)\}?", r"\1/\2 ", s)
    s = re.sub(r"\\bar\s*\{?(\w)\}?", "\\1\u0304", s)
    s = re.sub(r"\\sum_\{?(\w+)\}?\s*", r"Σ<sub>\1</sub> ", s)
    s = re.sub(r"(\w)_\{?(\w+)\}?", r"\1<sub>\2</sub>", s)
    s = s.replace("\\", "").replace("{", "").replace("}", "")
    return f"<i>{s.strip()}</i>"


def fix_links(md):
    """Notebook names written as code become links to their lesson; relative repo links point at GitHub."""
    md = re.sub(r"(?<![\w$])\$([^$\n]+?)\$(?![\w$])", tex, md)
    md = md.replace("| | formula | meaning |", "| Uncertainty | formula | meaning |")   # the layout would say "Comparison"
    md = re.sub(r"`(?:notebooks/)?(\w+)\.ipynb`", lambda m: f"[{m.group(1).replace('_', ' ')}]({URL[m.group(1)]})"
                if m.group(1) in URL else m.group(0), md)
    def rel(m):
        text, target = m.group(1), m.group(2)
        if re.match(r"^(https?:|/|#|mailto:)", target):
            return m.group(0)
        kind = "tree" if (repo / target.split("#")[0]).is_dir() else "blob"
        return f"[{text}]({REPO_URL}/{kind}/{BRANCH}/{target})"
    return re.sub(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)", rel, md)


def yaml_str(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def write_page(slug, title, number, source, image, minutes, level, compute, body):
    fm = ["---", "layout: tutorial", f"title: {yaml_str(title)}", f"permalink: /geoai/{TRACK}/{slug}/",
          f"description: {yaml_str(LESSON_SUMMARY.get(slug, ''))}", f"track: {TRACK}", f"number: {number}",
          f"source: {source}"]
    if image:
        fm.append(f"image: {image}")
    fm += [f"minutes: {minutes}", f"level: {yaml_str(level)}", f"compute: {yaml_str(compute)}", "---"]
    (PAGES / f"{slug}.md").write_text("\n".join(fm) + "\n{% raw %}\n" + body.rstrip() + "\n{% endraw %}\n")


def reading_minutes(body):
    words = len(re.sub(r"!\[[^\]]*\]\([^)]*\)|\|[-|]+\|", " ", body).split())
    return max(3, math.ceil(words / 220))


LESSON_SUMMARY = {slug: summary for _, slug, _, _, _, _, _, summary, _ in LESSONS}
entries = []

# ------------------------------------------------------------------ lessons 1-12: one per notebook
for number, (nb, slug, part, level, compute, data, question, summary, takeaway) in enumerate(LESSONS, start=1):
    cells = json.loads((repo / "notebooks" / f"{nb}.ipynb").read_text())["cells"]
    first = "".join(cells[0]["source"])
    title = re.match(r"#\s+(.+)", first).group(1).strip()
    intro = re.sub(r"^#\s+.+\n+", "", first, count=1).strip()
    notebook_url = f"{REPO_URL}/blob/{BRANCH}/notebooks/{nb}.ipynb"
    parts = [f"> {summary}", "",
             f"| **Question** | {question} |", f"| **Data** | {data} |",
             f"| **Notebook** | [`notebooks/{nb}.ipynb`]({notebook_url}) |",
             f"| **Compute** | {compute} |", f"| **Level** | {level} |", "",
             "## The question and the set-up", "", fix_links(intro)]
    heading, n_img, image, thumb, pending, last_table = title, 0, "", "", None, None
    for cell in cells[1:]:
        src = "".join(cell["source"]).strip()
        if cell["cell_type"] == "markdown":
            src = src.replace("<!-- findings -->", "").strip()
            if re.fullmatch(r"##\s+Summary(\s+tables)?", src):
                pending = src            # only kept if the next cell writes something worth showing
                continue
            if re.fullmatch(r"##\s+Findings\s*\*\(written by [^)]*\)\*", src.replace("\n", " ")):
                continue                 # the next cell's output starts with its own "## Findings"
            pending = None
            m = re.match(r"#+\s+(.+)", src)
            heading = m.group(1) if m else heading
            parts += ["", fix_links(src)]
            continue
        for out in cell.get("outputs", []):
            d = out.get("data", {})
            if "image/png" in d:
                n_img += 1
                path = save_png(d["image/png"], f"{slug}-{n_img:02d}")
                url = "/" + str(path.relative_to(site))
                if not image:
                    image, thumb = url, thumb_of(path)
                alt = re.sub(r"^Step \d+ · ", "", heading).replace('"', "'")
                block = [f"![{alt}]({url}){{: loading=\"lazy\"}}"]
            elif "text/markdown" in d:
                block = [fix_links("".join(d["text/markdown"]).strip())]
            elif "text/html" in d:
                tbl = html_table("".join(d["text/html"]))
                if not tbl:
                    continue
                first_col = [r.split(" | ")[0] for r in tbl.splitlines()[2:]]
                if last_table and last_table[1] == first_col and parts[last_table[0]] == parts[-1]:
                    parts[last_table[0]] = max(parts[last_table[0]], tbl, key=len)   # same rows twice: keep the wider
                    continue
                block = [tbl]
            else:
                continue
            if pending:
                parts += ["", pending]; pending = None
            parts += [""] + block
            last_table = (len(parts) - 1, first_col) if "text/html" in d and "image/png" not in d and "text/markdown" not in d else None
    body = "\n".join(parts)
    write_page(slug, title, number, notebook_url, image, reading_minutes(body), level, compute, body)
    entries.append(dict(number=number, title=title, url=URL[nb], summary=summary, question=question, level=level,
                        compute=compute, part=part, thumb=thumb, takeaway=takeaway,
                        minutes=reading_minutes(body), gpu="GPU" in compute))

# ------------------------------------------------------------------ lesson 0: getting started, from the README
readme = (repo / "README.md").read_text()
sections = {m.group(1): m.group(2).strip() for m in re.finditer(r"^## (.+?)\n(.*?)(?=^## |\Z)", readme, re.S | re.M)}
lead = re.split(r"^## ", re.sub(r"^#\s+.+\n+", "", readme, count=1), flags=re.M)[0].strip()
lesson_list = "\n".join(f"{i}. [{e['title']}]({e['url']}): {e['summary']}" for i, e in enumerate(entries, start=1))
f1 = repo / "figures" / "F1_full_data_comparison.png"
image0 = thumb0 = ""
if f1.exists():
    path = save_png(base64.b64encode(f1.read_bytes()), "getting-started")
    image0, thumb0 = "/" + str(path.relative_to(site)), thumb_of(path)
summary0 = ("How the comparison is set up: which foundation models, what is held fixed, how the statistics work and "
            "where the code and results live.")
LESSON_SUMMARY["getting-started"] = summary0
body0 = "\n".join([
    f"> {summary0}", "",
    "| **Question** | Is Prithvi-EO-2.0's skill special to Prithvi, or would any Earth-observation foundation model do as well? |",
    f"| **Repository** | [prithvi-vs-eo-foundation-models]({REPO_URL}) |",
    "| **Level** | Beginner |", "",
    "## What this project asks", "", fix_links(lead), "",
    "## How the comparison is kept fair", "", fix_links(sections.get("Design", "")), "",
    *(["![Flood mapping on Sen1Floods11: water IoU of every model]" f"({image0}){{: loading=\"lazy\"}}", ""] if image0 else []),
    "## The lessons in this series", "", lesson_list, "",
    "## Where things live", "", fix_links(sections.get("Layout", "")), "",
    "## Reproducing the results", "", fix_links(sections.get("Reproduce", "")),
])
write_page("getting-started", "Getting started", 0, f"{REPO_URL}/blob/{BRANCH}/README.md", image0,
           reading_minutes(body0), "Beginner", "", body0)
entries.insert(0, dict(number=0, title="Getting started", url=f"/geoai/{TRACK}/getting-started/", summary=summary0,
                       question="", level="Beginner", compute="", part="Start here", thumb=thumb0, takeaway="",
                       minutes=reading_minutes(body0), gpu=False))

# ------------------------------------------------------------------ the track in _data/tutorials.yml
lines = [f"  - id: {TRACK}", f"    title: {yaml_str(TITLE)}", f"    blurb: {yaml_str(BLURB)}",
         f"    repo: {REPO_URL}", f"    repo_tutorials: {REPO_URL}/tree/{BRANCH}/notebooks", "    items:"]
for e in entries:
    lines += [f"      - number: {e['number']}", f"        title: {yaml_str(e['title'])}", f"        url: {e['url']}",
              f"        summary: {yaml_str(e['summary'])}", f"        question: {yaml_str(e['question'])}",
              f"        level: {yaml_str(e['level'])}", f"        compute: {yaml_str(e['compute'])}",
              f"        part: {yaml_str(e['part'])}", f"        thumb: {yaml_str(e['thumb'])}",
              f"        takeaway: {yaml_str(e['takeaway'])}", f"        minutes: {e['minutes']}",
              f"        gpu: {'true' if e['gpu'] else 'false'}"]
yml = site / "_data" / "tutorials.yml"
blocks = re.split(r"(?m)^(?=  - id: )", yml.read_text())
kept = [b for b in blocks if not b.startswith(f"  - id: {TRACK}\n")]
yml.write_text("".join(kept).rstrip("\n") + "\n" + "\n".join(lines) + "\n")
print(f"{len(entries)} lessons written to {PAGES}")

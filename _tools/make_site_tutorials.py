"""Run from the site root with the two project repos checked out on their tutorial branches:
    python _tools/make_site_tutorials.py ../prithvi-eo2-model-study ../Prithvi_Storm_Embeddings .

Build the website's tutorial pages from the repos' tutorial markdown (single source of truth).

Usage: python make_site_tutorials.py <model_study_repo> <storm_repo> <site_repo>
Writes: _data/tutorials.yml, _pages/tutorials/<track>/<slug>.md, assets/portfolio/tutorials/*.webp
"""
import re, sys, os, glob, json, csv
from pathlib import Path
from PIL import Image

ms, se, site = map(Path, sys.argv[1:4])
GH = {"model-study": ("https://github.com/kachingasilwimba/prithvi-eo2-model-study", "main", ms),
      "storm-embeddings": ("https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings", "main", se)}
TRACK_TITLE = {"model-study": "Prithvi-EO-2.0 backbone study: landslides and crops", "storm-embeddings": "Prithvi storm embeddings"}
TRACK_BLURB = {
    "model-study": "Fine-tuning the four Prithvi-EO-2.0 backbones for landslide mapping (Landslide4Sense) and "
                   "multi-temporal crop mapping (HLS, contiguous US), from the first runs to the follow-up analyses: "
                   "the band-order bug, backbone comparison, seed variance, baselines and label efficiency, a step-by-step "
                   "look inside the models, thresholds, small objects, terrain, calibration, dates, field edges and regions.",
    "storm-embeddings": "Measuring hurricane damage with frozen Prithvi-EO-2.0 embeddings for Hurricanes Ida, Laura and "
                        "Michael, from the HLS download and cloud-free composites to gust and outage statistics, "
                        "within-county detail, pre-storm exposure, reconstruction under clouds and encoder depth."}
IMG_OUT = site / "assets" / "portfolio" / "tutorials"; IMG_OUT.mkdir(parents=True, exist_ok=True)
PAGES = site / "_pages" / "tutorials"
# Start clean, so renamed or removed tutorials and figures leave nothing behind
for old in [f for t in GH for f in list(IMG_OUT.glob(f"{t}--*.webp")) + list((PAGES / t).glob("*.md"))]:  # own tracks only
    old.unlink()


# Tutorials that embed an interactive explorer (assets/portfolio/tutorials.js), placed before "Interpreting the result"
EXPLORERS = {("model-study", 8): "threshold", ("model-study", 5): "labels", ("storm-embeddings", 5): "storms"}


def parts_of(readme):
    """Map tutorial number -> part name from the index table rows '| **Part 1** | **Title** | ...'."""
    out, cur = {}, ""
    for line in Path(readme).read_text().splitlines():
        m = re.match(r"\| \*\*Part (\d+)\*\* \| \*\*(.+?)\*\* \|", line)
        if m:
            cur = f"Part {m.group(1)} · {m.group(2)}"; continue
        m = re.match(r"\| (\d+) \| \[", line)
        if m:
            out[int(m.group(1))] = cur or "Start here"
    return out


def takeaway_of(txt):
    """Last bullet of 'Key takeaways' (usually the one with the headline numbers), as plain text."""
    sec = re.search(r"## Key takeaways\n+((?:- .+\n?(?:  .+\n?)*)+)", txt)
    if not sec:
        return ""
    items = re.findall(r"^- (.+(?:\n  .+)*)", sec.group(1), re.M)
    s = " ".join(items[-1].split()) if items else ""
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    return re.sub(r"\*\*|`", "", s)


def slug_of(fname):
    return re.sub(r"^\d+_", "", Path(fname).stem).replace("_", "-")


def url_of(track, fname):
    return f"/geoai/{track}/{slug_of(fname)}/"


def convert(track):
    repo_url, branch, root = GH[track]
    tdir = root / "tutorials"
    files = sorted(f for f in glob.glob(str(tdir / "[0-9][0-9]_*.md")))
    parts = parts_of(tdir / "README.md")
    entries = []
    for f in files:
        txt = Path(f).read_text()
        m = re.match(r"# (Tutorial (\d+)): (.+)\n", txt)
        assert m, f
        number, title = int(m.group(2)), m.group(3).strip()
        body = txt[m.end():].lstrip("\n")
        summ = re.match(r"> (.+?)\n\n", body, re.S)
        summary = " ".join(summ.group(1).replace("\n> ", " ").split()) if summ else ""
        fields = dict(re.findall(r"^\| \*\*(.+?)\*\* \| (.+?) \|$", body, re.M))
        prose = re.sub(r"```.*?```", " ", body, flags=re.S)
        minutes = max(3, round(len(re.findall(r"[A-Za-z]{2,}", prose)) / 200))
        takeaway = takeaway_of(body)
        exp = EXPLORERS.get((track, number))
        if exp:
            slot = f'<div class="explorer-slot" data-explorer="{exp}"></div>\n\n'
            body = body.replace("## Interpreting the result", slot + "## Interpreting the result", 1) if "## Interpreting the result" in body else body + "\n\n" + slot

        def img(mm):
            alt, rel = mm.group(1), mm.group(2)
            src = (Path(f).parent / rel).resolve()
            # name by the figure's path in its repo: many figures share a file name across folders
            out = IMG_OUT / (track + "--" + re.sub(r"[^A-Za-z0-9]+", "-", str(src.relative_to(root.resolve()).with_suffix(""))).strip("-") + ".webp")
            im = Image.open(src).convert("RGB"); im.thumbnail((2000, 2000)); im.save(out, "WEBP", quality=86, method=6)
            return f"![{alt}](/assets/portfolio/tutorials/{out.name}){{: loading=\"lazy\"}}"
        body = re.sub(r"!\[([^\]]*)\]\(([^)]+\.png)\)", img, body)

        def link(mm):
            text, target = mm.group(1), mm.group(2)
            if target.startswith("http") or target.startswith("/"):
                return mm.group(0)
            path, _, anchor = target.partition("#")
            if re.match(r"^\d\d_.+\.md$", path):
                return f"[{text}]({url_of(track, path)}{'#' + anchor if anchor else ''})"
            if path == "README.md":
                return f"[{text}](/geoai/#{track})"
            rel = os.path.normpath(os.path.join("tutorials", path))
            kind = "tree" if (root / rel).is_dir() else "blob"
            return f"[{text}]({repo_url}/{kind}/{branch}/{rel})"
        body = re.sub(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)", link, body)
        body = body.replace("| | |\n|---|---|\n", "", 1)   # header-less key/value table on the site
        # notebook paths written as code in the table (not links) stay as text

        PAGES.joinpath(track).mkdir(parents=True, exist_ok=True)
        fm = ["---", "layout: tutorial", f"title: {yaml_str(title)}", f"permalink: {url_of(track, f)}", f"redirect_from: {url_of(track, f).replace('/geoai/', '/tutorials/', 1)}",
              f"description: {yaml_str(summary)}", f"track: {track}", f"number: {number}",
              f"source: {repo_url}/blob/{branch}/tutorials/{Path(f).name}"]
        first_img = re.search(r"\]\((/assets/portfolio/tutorials/[^)]+\.webp)\)", body)
        thumb = ""
        if first_img:
            fm.append(f"image: {first_img.group(1)}")
            big = site / first_img.group(1).lstrip("/")
            thumb_path = big.with_name(big.stem + "--thumb.webp")
            im = Image.open(big); im.thumbnail((720, 720)); im.save(thumb_path, "WEBP", quality=80, method=6)
            thumb = "/" + str(thumb_path.relative_to(site))
        fm += [f"minutes: {minutes}", f"level: {yaml_str(strip_md(fields.get('Level', '')))}",
               f"compute: {yaml_str(strip_md(fields.get('Compute', '')))}"]
        if exp:
            fm.append(f"explorer: {exp}")
        fm.append("---")
        page = "\n".join(fm) + "\n{% raw %}\n" + body.rstrip() + "\n{% endraw %}\n"
        (PAGES / track / f"{slug_of(f)}.md").write_text(page)
        entries.append(dict(number=number, title=title, url=url_of(track, f), summary=summary,
                            level=strip_md(fields.get("Level", "")), compute=strip_md(fields.get("Compute", "")),
                            question=strip_md(fields.get("Question", "")), part=parts.get(number, ""),
                            thumb=thumb, takeaway=takeaway, minutes=minutes,
                            gpu="GPU" in fields.get("Compute", "")))
    return entries


def strip_md(s):
    return re.sub(r"\*\*|`", "", s).strip()


def yaml_str(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


tracks = []
for t in ("model-study", "storm-embeddings"):
    tracks.append(dict(id=t, title=TRACK_TITLE[t], blurb=TRACK_BLURB[t], repo=GH[t][0],
                       repo_tutorials=f"{GH[t][0]}/tree/{GH[t][1]}/tutorials", items=convert(t)))

lines = ["# Lessons shown on /geoai/ (GeoAI Projects). Generated by make_site_tutorials.py from the project repos; edit there.", "tracks:"]
for t in tracks:
    lines += [f"  - id: {t['id']}", f"    title: {yaml_str(t['title'])}", f"    blurb: {yaml_str(t['blurb'])}",
              f"    repo: {t['repo']}", f"    repo_tutorials: {t['repo_tutorials']}", "    items:"]
    for e in t["items"]:
        lines += [f"      - number: {e['number']}", f"        title: {yaml_str(e['title'])}", f"        url: {e['url']}",
                  f"        summary: {yaml_str(e['summary'])}", f"        question: {yaml_str(e['question'])}",
                  f"        level: {yaml_str(e['level'])}", f"        compute: {yaml_str(e['compute'])}",
                  f"        part: {yaml_str(e['part'])}", f"        thumb: {yaml_str(e['thumb'])}",
                  f"        takeaway: {yaml_str(e['takeaway'])}", f"        minutes: {e['minutes']}",
                  f"        gpu: {'true' if e['gpu'] else 'false'}"]
# keep tracks built by other scripts (e.g. make_site_fm_lessons.py), after this script's own
yml = site / "_data" / "tutorials.yml"
others = [blk for blk in re.split(r"(?m)^(?=  - id: )", yml.read_text()) if blk.startswith("  - id: ")
          and blk.split("\n", 1)[0][8:].strip() not in GH] if yml.exists() else []
yml.write_text("\n".join(lines) + "\n" + "".join(others).rstrip("\n") + ("\n" if others else ""))


# ---------------------------------------------------------------- data for the interactive explorers
def rows(path):
    with open(path) as fh:
        return list(csv.DictReader(fh))


def num(v, nd=4):
    return None if v in ("", None) else round(float(v), nd)


A4 = ms / "landslide/additional_600m_tl/results/A4_threshold_and_small_landslides"
small = {r["threshold"]: r for r in rows(A4 / "threshold_sweep_by_size.csv") if r["size"] == "<0.1 ha"}
threshold = [dict(t=num(r["threshold"], 3), precision=num(r["Precision"]), recall=num(r["Recall"]), f1=num(r["F1"]),
                  iou=num(r["IoU"]), objects=num(r["object_recall"]), small=num(small[r["threshold"]]["recall"]),
                  false_alarms=int(float(r["false_alarm_objects"])), predicted=int(float(r["predicted_objects"])))
             for r in rows(A4 / "threshold_sweep.csv")]
labels = {task: [dict(arch=r["arch"], fraction=num(r["fraction"], 3), mean=num(r["mean"]), sd=num(r["std"]), n=int(r["count"]))
                 for r in rows(ms / task / "label_efficiency/label_efficiency_curve.csv")]
          for task in ("landslide", "multicrop")}
STORMS = {"ida2021": ("Ida", 2021, "parish"), "laura2020": ("Laura", 2020, "parish"), "michael2018": ("Michael", 2018, "county")}
storms = {}
for sid, (name, year, unit) in STORMS.items():
    res = se / "results" / sid / "prithvi_eo_v2_300_tl"
    units = [dict(name=r["NAME"], group=r["group"] if r["group"] in ("hit", "control") else "other", effect=num(r["effect"], 5),
                  gust=num(r["gust"], 1), outage=num(r["outage"], 3), patches=int(r["n_patches"]))
             for r in rows(res / "patch_parish_change.csv") if int(r["n_patches"]) >= 100 and r["NAME"]]
    dose = {(r["vs"]): dict(rho=num(r["rho"], 2), lo=num(r["ci_low"], 2), hi=num(r["ci_high"], 2), p=num(r["p"], 4), n=int(r["n"]))
            for r in rows(res / "patch_dose_response.csv") if r["measure"].startswith("Prithvi storm effect")}
    hc = next(r for r in rows(res / "patch_hit_vs_control.csv") if r["metric"] == "effect")
    hvc = dict(diff=num(hc["hit − control"], 4), lo=num(hc["ci_low"], 4), hi=num(hc["ci_high"], 4),
               p=num(hc["Mann–Whitney p"], 3), n_hit=int(hc["n_hit"]), n_control=int(hc["n_control"]))
    storms[sid] = dict(name=name, year=year, unit=unit, units=units, dose=dose, hit_vs_control=hvc)
DATA_OUT = IMG_OUT / "data"; DATA_OUT.mkdir(exist_ok=True)
(DATA_OUT / "explorers.json").write_text(json.dumps(dict(threshold=threshold, labels=labels, storms=storms), separators=(",", ":")))
print("explorer data:", (DATA_OUT / "explorers.json").stat().st_size, "bytes")
print("pages:", sum(len(t["items"]) for t in tracks), "| images:", len(list(IMG_OUT.glob("*.webp"))))

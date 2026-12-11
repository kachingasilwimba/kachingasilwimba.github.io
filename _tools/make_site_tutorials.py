"""Run from the site root with the two project repos checked out on their tutorial branches:
    python _tools/make_site_tutorials.py ../prithvi-eo2-model-study ../Prithvi_Storm_Embeddings .

Build the website's tutorial pages from the repos' tutorial markdown (single source of truth).

Usage: python make_site_tutorials.py <model_study_repo> <storm_repo> <site_repo>
Writes: _data/tutorials.yml, _pages/tutorials/<track>/<slug>.md, assets/portfolio/tutorials/*.webp
"""
import re, sys, os, glob
from pathlib import Path
from PIL import Image

ms, se, site = map(Path, sys.argv[1:4])
GH = {"model-study": ("https://github.com/kachingasilwimba/prithvi-eo2-model-study", "additional-analyses", ms),
      "storm-embeddings": ("https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings", "encoder-block-analysis", se)}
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
for old in list(IMG_OUT.glob("*.webp")) + list(PAGES.glob("*/*.md")):
    old.unlink()


def slug_of(fname):
    return re.sub(r"^\d+_", "", Path(fname).stem).replace("_", "-")


def url_of(track, fname):
    return f"/tutorials/{track}/{slug_of(fname)}/"


def convert(track):
    repo_url, branch, root = GH[track]
    tdir = root / "tutorials"
    files = sorted(f for f in glob.glob(str(tdir / "[0-9][0-9]_*.md")))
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
                return f"[{text}](/tutorials/#{track})"
            rel = os.path.normpath(os.path.join("tutorials", path))
            kind = "tree" if (root / rel).is_dir() else "blob"
            return f"[{text}]({repo_url}/{kind}/{branch}/{rel})"
        body = re.sub(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)", link, body)
        body = body.replace("(c)", "(c&#8203;)")
        body = body.replace("| | |\n|---|---|\n", "", 1)   # header-less key/value table on the site      # kramdown would turn "(c)" into ©
        # notebook paths written as code in the table (not links) stay as text

        PAGES.joinpath(track).mkdir(parents=True, exist_ok=True)
        fm = ["---", "layout: tutorial", f"title: {yaml_str(title)}", f"permalink: {url_of(track, f)}",
              f"description: {yaml_str(summary)}", f"track: {track}", f"number: {number}",
              f"source: {repo_url}/blob/{branch}/tutorials/{Path(f).name}"]
        first_img = re.search(r"\]\((/assets/portfolio/tutorials/[^)]+\.webp)\)", body)
        if first_img:
            fm.append(f"image: {first_img.group(1)}")
        fm.append("---")
        page = "\n".join(fm) + "\n{% raw %}\n" + body.rstrip() + "\n{% endraw %}\n"
        (PAGES / track / f"{slug_of(f)}.md").write_text(page)
        entries.append(dict(number=number, title=title, url=url_of(track, f), summary=summary,
                            level=strip_md(fields.get("Level", "")), compute=strip_md(fields.get("Compute", "")),
                            question=strip_md(fields.get("Question", ""))))
    return entries


def strip_md(s):
    return re.sub(r"\*\*|`", "", s).strip()


def yaml_str(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


tracks = []
for t in ("model-study", "storm-embeddings"):
    tracks.append(dict(id=t, title=TRACK_TITLE[t], blurb=TRACK_BLURB[t], repo=GH[t][0],
                       repo_tutorials=f"{GH[t][0]}/tree/{GH[t][1]}/tutorials", items=convert(t)))

lines = ["# Tutorials shown on /tutorials/. Generated by make_site_tutorials.py from the project repos; edit there.", "tracks:"]
for t in tracks:
    lines += [f"  - id: {t['id']}", f"    title: {yaml_str(t['title'])}", f"    blurb: {yaml_str(t['blurb'])}",
              f"    repo: {t['repo']}", f"    repo_tutorials: {t['repo_tutorials']}", "    items:"]
    for e in t["items"]:
        lines += [f"      - number: {e['number']}", f"        title: {yaml_str(e['title'])}", f"        url: {e['url']}",
                  f"        summary: {yaml_str(e['summary'])}", f"        question: {yaml_str(e['question'])}",
                  f"        level: {yaml_str(e['level'])}", f"        compute: {yaml_str(e['compute'])}"]
(site / "_data" / "tutorials.yml").write_text("\n".join(lines) + "\n")
print("pages:", sum(len(t["items"]) for t in tracks), "| images:", len(list(IMG_OUT.glob("*.webp"))))

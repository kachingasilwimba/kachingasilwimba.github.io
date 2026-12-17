---
layout: tutorial
title: "Getting started with the storm-embeddings project"
permalink: /geoai/storm-embeddings/getting-started/
redirect_from: /tutorials/storm-embeddings/getting-started/
description: "Do Prithvi-EO-2.0 embeddings see hurricane damage? This tutorial explains the question, the study design shared by every analysis, where the code and data live, and how the pipeline runs on the cluster."
track: storm-embeddings
number: 0
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/00_getting_started.md
minutes: 3
level: "Beginner"
compute: ""
---
{% raw %}
> Do Prithvi-EO-2.0 embeddings see hurricane damage? This tutorial explains the question, the study design shared by
> every analysis, where the code and data live, and how the pipeline runs on the cluster.

| **You will need** | A cluster account with a GPU partition, an Earthdata login, the `nasa_project` conda environment |
| **Time** | 10 minutes to read |
| **Level** | Beginner |

## What you will learn

- Why a frozen foundation model can measure damage without damage labels.
- The study design: four image windows, a storm-free baseline year, hit and control parishes/counties.
- The pipeline, from HLS download to notebooks, and which tutorial covers each step.

## 1. The question

Power-outage models predict outages from **weather** (wind, gust, rain). Weather says how hard the wind blew, not what it
did on the ground. Satellite imagery records the consequence (trees down, canopy stripped, land flooded), but there are no
county-scale damage labels to train a model on.

**Prithvi-EO-2.0** was pre-trained (self-supervised) on millions of HLS images. Its encoder turns a 6.7 km × 6.7 km
image chip into vectors that summarise land cover, texture and condition. Embed the same place before and after a storm:
the **distance between the two vectors** is a label-free measure of how much the landscape changed. The model is used
unchanged, as a fixed feature extractor.

## 2. The study design

| Storm | Landfall | Units | Baseline year |
|---|---|---|---|
| Hurricane Ida | 29 Aug 2021, Port Fourchon, Cat. 4 | Louisiana parishes | 2019 |
| Hurricane Laura | 27 Aug 2020, near Cameron, Cat. 4 | Louisiana parishes | 2022 |
| Hurricane Michael | 10 Oct 2018, near Mexico Beach, Cat. 5 | Florida counties | 2021 |

- **Four windows** of about a month each: before and after landfall in the storm year, and the **same calendar dates in
  a storm-free baseline year**.
- **Storm effect** = change in the storm year − change in the baseline year. Subtracting a normal year removes harvest,
  drying and other seasonal change.
- **Hit** units = the 10 with the highest storm gust (URMA); **control** = the 10 with the lowest.
- **Outcomes:** storm gust and the peak share of customers without power (EAGLE-I), from the lab's `Storm_subset` table.
- **Models:** Prithvi-EO-2.0-300M-TL and 600M-TL, both **frozen**.

All storm-specific settings live in `STORMS` in `scripts/storm_config.py`; the environment variable `STORM` picks one:

```python
"ida2021": {"storm_year": 2021, "base_year": 2019,
            "windows": {"pre": ("07-30", "08-28"), "post": ("08-30", "09-28")},
            "hit": [...10 parish GEOIDs...], "control": [...], "gust_cols": ["gust_max_day_max__day0"], ...}
```

## 3. The pipeline and the tutorials

| Step | Script | Tutorial |
|---|---|---|
| Download HLS (6 bands + Fmask) | `01_download_hls.py` | [1](/geoai/storm-embeddings/hls-download-and-composites/) |
| Cloud-free median composites | `02_composite.py` | [1](/geoai/storm-embeddings/hls-download-and-composites/) |
| Prithvi embeddings per 224 px chip | `03_embed.py` | [2](/geoai/storm-embeddings/embeddings-and-storm-effect/) |
| Per-storm analysis: hit vs control, gust, outages | `build_notebook.py` → notebooks | [3](/geoai/storm-embeddings/ida-detection/) |
| Patch-level cloud mask | `04_patches.py` | [4](/geoai/storm-embeddings/laura-patch-level/) |
| Third storm, two models compared | `build_comparison.py` | [5](/geoai/storm-embeddings/michael-and-model-comparison/) |
| Within-county detail on the gust grid | `05_within_county.py` | [6](/geoai/storm-embeddings/within-county-detail/) |
| Pre-storm embeddings as exposure features | `06_prestorm_exposure.py` | [7](/geoai/storm-embeddings/prestorm-exposure/) |
| Step-by-step embeddings from single images | `07_scout_scenes.py`, explained notebook 01 | [8](/geoai/storm-embeddings/embeddings-step-by-step/) |
| Reconstruction under clouds | explained notebook 02 | [9](/geoai/storm-embeddings/reconstruction-under-clouds/) |
| Publication figures | `make_pub_figures.py` | [10](/geoai/storm-embeddings/publication-figures/) |
| Storm signal by encoder block | `08_embed_blocks.py` | [11](/geoai/storm-embeddings/storm-signal-by-encoder-block/) |

## 4. Where things are

- **Home** (this repo): code in `scripts/`, notebooks in `notebooks/<storm>/<model>/`, figures in
  `figures/<storm>/<model>/`, small tables in `results/<storm>/`.
- **Lab storage** (`<lab>/prithvi_storm_embedding/<storm>/`): `hls/`, `composites/`, `embeddings/`, `patches/`.
  About 108 GB for Ida, 77 GB for Laura and 82 GB for Michael; none of it is committed.
- **Read-only inputs** from the lab project: county boundaries, HURDAT2 tracks, the `Storm_subset` gust and outage table.

## 5. Running a step

Every step runs as a Slurm job through `scripts/run_step.sbatch`. Export `STORM`, then submit with `--export=ALL`:

```bash
ssh <user>@<gpu-cluster-login-node>
cd <home>/Prithvi_Storm_Embedding/scripts; export STORM=laura2020
J1=$(sbatch --parsable --job-name=se_download --cpus-per-task=8 --mem=16G --time=24:00:00 --export=ALL run_step.sbatch 01_download_hls.py 0 1)
J2=$(sbatch --parsable --dependency=afterok:$J1 --job-name=se_composite --cpus-per-task=8 --mem=96G --export=ALL run_step.sbatch 02_composite.py all 8)
sbatch --dependency=afterok:$J2 --job-name=se_embed --gres=gpu:1 --mem=96G --export=ALL run_step.sbatch 03_embed.py prithvi_eo_v2_300_tl
sbatch --job-name=se_nb --export=ALL run_step.sbatch notebook ../notebooks/laura2020/prithvi_eo_v2_300_tl/laura2020_storm_embeddings_prithvi_eo_v2_300_tl.ipynb
```

- Every step is safe to re-run: finished downloads and composites are skipped.
- To test the chain on one tile, export `TILE=<tile>`. Smoke outputs never overwrite real results.
- An Earthdata login must be in `~/.netrc` (`machine urs.earthdata.nasa.gov login … password …`, mode 600).

## Next

Continue with [Tutorial 1: Downloading HLS and building cloud-free composites](/geoai/storm-embeddings/hls-download-and-composites/).
{% endraw %}

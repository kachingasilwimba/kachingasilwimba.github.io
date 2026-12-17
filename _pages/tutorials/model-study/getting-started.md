---
layout: tutorial
title: "Getting started"
permalink: /geoai/model-study/getting-started/
redirect_from: /tutorials/model-study/getting-started/
description: "How the study is organised, the few ideas every notebook shares, and how to run them on the cluster."
track: model-study
number: 0
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/00_getting_started.md
minutes: 4
level: "Beginner"
compute: ""
---
{% raw %}
> How the study is organised, the few ideas every notebook shares, and how to run them on the cluster.

| **You will need** | Access to the study folders on the cluster, the `nasa_project` conda environment |
| **Time** | 10 minutes to read |
| **Level** | Beginner |

## What you will learn

- What the study does, in the order it was built, and which tutorial covers each part.
- The three building blocks every notebook reuses: saved predictions, confusion matrices, and bootstrap intervals.
- How to run one notebook, or many, with Slurm.

## 1. The two tasks and the models

| | Landslide mapping | Crop-type mapping |
|---|---|---|
| Data | Landslide4Sense: 128 × 128 Sentinel-2 tiles (~10 m), 14 layers including slope and elevation | HLS (Landsat + Sentinel-2 at 30 m), 224 × 224 chips, 3 dates in one growing season |
| Classes | Landslide vs background | 13 land-cover and crop classes |
| Splits | 3,799 train / 245 validation / 800 test tiles | 2,775 train / 308 validation / 771 test chips |
| Models | Four Prithvi-EO-2.0 encoders (300M, 300M-TL, 600M, 600M-TL) + UperNet decoder, fine-tuned | same, with 3 input dates (and dates + location for -TL) |
| Baselines | ResNet-50 (ImageNet) + UperNet, U-Net from scratch | same |

Prithvi-EO-2.0 is a vision transformer pre-trained on HLS imagery as a masked autoencoder. The **-TL** versions also take
each image's date (**T**ime) and latitude/longitude (**L**ocation) as inputs. "Fine-tuned" means the whole model,
encoder and decoder, was trained further on the task's labels.

## 2. How the study was built (and the tutorial for each part)

| Stage | What it answers | Tutorials |
|---|---|---|
| 1. Per-backbone runs | How well does each Prithvi model map landslides and crops? | [1](/geoai/model-study/landslide-finetuning/), [2](/geoai/model-study/crop-mapping-band-order/) |
| 2. Band-order fix | Does TerraTorch read the crop data correctly? (no: fixed, +0.046 mIoU) | [2](/geoai/model-study/crop-mapping-band-order/) |
| 3. Backbone comparison | Does size or -TL pre-training help? | [3](/geoai/model-study/backbone-comparison/) |
| 4. Seed variance | Are single-run differences real? | [4](/geoai/model-study/landslide-seed-variance/), [16](/geoai/model-study/seed-variance/) |
| 5. Baselines and label efficiency | Does Prithvi beat standard models with fewer labels? | [5](/geoai/model-study/baselines-label-efficiency/) |
| 6. Step-by-step 600M-TL | What happens inside the fine-tuned models? | [6](/geoai/model-study/landslide-step-by-step/), [7](/geoai/model-study/crop-step-by-step/) |
| 7. Follow-up analyses A2–A9 | Thresholds, small objects, terrain, calibration, dates, field edges, regions | [8](/geoai/model-study/landslide-threshold/)–[15](/geoai/model-study/crop-confidence/) |

## 3. Where things are

```
prithvi_model_study/
├── scripts/
│   ├── study_utils.py                 # shared helpers: scores, bootstrap, band-order and padding fixes
│   ├── build_landslide_notebooks.py   # writes the per-backbone notebooks (one source of truth)
│   ├── build_multicrop_notebooks.py
│   ├── build_comparison_notebooks.py, build_seed_variance_notebook.py, make_seed_notebooks.py
│   ├── make_label_efficiency_notebooks.py, plan_label_efficiency.py, jobs/
│   ├── build_explained_600m_tl.py, explained_600m_tl_utils.py
│   ├── additional_utils.py, build_additional_600m_tl.py, make_multicrop_seed_notebooks.py
│   └── run_notebook.sbatch, run_many.sbatch
├── landslide/
│   ├── prithvi_eo_v2_{300,300_tl,600,600_tl}/   # one notebook per backbone + figures/ + results/
│   ├── model_comparison/ (+ seed_variance/)
│   ├── label_efficiency/                        # baselines and label fractions
│   ├── explained_600m_tl/                       # step-by-step notebook, figures L1–L6
│   └── additional_600m_tl/                      # follow-up analyses A2, A3, A4, A8
└── multicrop/                                   # the same layout for crops (C1–C7, A5–A8, seed_variance)
```

Every notebook follows the same pattern: what it does at the top, numbered sections, an interpretation under each figure
written from the notebook's own numbers, and a summary at the end. Figures are saved as PNG and PDF in `figures/`, tables
in `results/`.

## 4. Three building blocks

### Saved predictions

When the study evaluated each model, it saved its test predictions on lab storage:

```python
import numpy as np
pred = np.load(STORE_DIR / "landslide" / "prithvi_eo_v2_600_tl" / "test_predictions.npz", allow_pickle=True)
tiles, prob, mask = pred["tile"], pred["prob"], pred["mask"]   # prob: landslide probability per pixel
```

Most analyses start from these arrays, so they need no GPU and take seconds. The crop file holds `pred` (predicted
class) and `conf` (the winning class's probability) in place of `prob`.

### Confusion matrices per tile or chip

A confusion matrix counts, for one tile, how many pixels of each true class were predicted as each class. Scores such
as IoU are computed from the **sum** of all tiles' matrices:

```python
import study_utils as su
cm = su.confusion(y_true, y_pred, n_classes=2)       # rows = reference, columns = prediction
scores = su.scores_from_confusion(cm)                # precision, recall, F1, IoU per class, mIoU, ...
```

Keeping one matrix per tile (`test_tile_confusion.npz`, `test_chip_confusion.npz`) makes the next step possible.

### Bootstrap intervals

A score from 800 tiles is an estimate. To see how much it could change with a different sample of tiles, the bootstrap
draws 800 tiles **with replacement**, recomputes the score, and repeats this 1,000–2,000 times. The middle 95% of those
scores is the 95% interval.

```python
point, lo, hi = su.bootstrap_ci(tile_cms, lambda cm: su.scores_from_confusion(cm)["mIoU"])
diff, lo, hi, p = su.paired_bootstrap_diff(cms_a, cms_b, stat_fn)   # same resampled tiles for both
```

The **paired** version is used to compare two models or two settings on the same tiles: both are scored on the same
resample each time, so tile-to-tile differences cancel out. If the 95% interval of the difference excludes 0, the
difference is unlikely to be chance.

## 5. Running the notebooks

The notebooks run on a Slurm cluster with A100 GPUs. Log in to the login node of the **GPU** cluster (a general head
node without a GPU partition will reject the jobs):

```bash
ssh <user>@<gpu-cluster-login-node>
cd ~/nasa_project/Prithvi-EO-2.0/examples/prithvi_model_study/scripts
```

Run one notebook (the output notebook replaces the input, with all results filled in):

```bash
sbatch --job-name=A4 run_notebook.sbatch $PWD/../landslide/additional_600m_tl/A4_threshold_and_small_landslides.ipynb
squeue -u $USER          # watch it
```

Logs go to `slurm_logs/` in the study's lab-storage folder (`study_utils.STORE_DIR`).

> **Job limit.** The DGX cluster allows **8 submitted jobs per user** (running + queued, including an interactive session). Submit
> in batches, or chain jobs with `--dependency=afterok:<jobid>`.

> **Login node.** The login node cannot load PyTorch (memory limits). Anything that imports `torch`, including
> `make_multicrop_seed_notebooks.py`, must run inside a job.

To change an analysis, edit `scripts/build_additional_600m_tl.py` and rebuild the notebook (`python
build_additional_600m_tl.py A4`); editing the notebook directly works too, but the builder is the source of truth.

## Next

Continue with [Tutorial 1: Fine-tuning Prithvi-EO-2.0 for landslide mapping](/geoai/model-study/landslide-finetuning/).
{% endraw %}

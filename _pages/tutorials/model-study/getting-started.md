---
layout: tutorial
title: "Getting started"
permalink: /tutorials/model-study/getting-started/
description: "How the follow-up analyses are organised, the few ideas they all share, and how to run them on the cluster."
track: model-study
number: 0
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/additional-analyses/tutorials/00_getting_started.md
---
{% raw %}
> How the follow-up analyses are organised, the few ideas they all share, and how to run them on the cluster.

| **You will need** | Access to the study folders on the cluster, the `nasa_project` conda environment |
| **Time** | 10 minutes to read |
| **Level** | Beginner |

## What you will learn

- Where each analysis lives and what it produces.
- The three building blocks every analysis reuses: saved predictions, confusion matrices, and bootstrap intervals.
- How to run one notebook, or all of them, with Slurm.

## 1. The two tasks and the model

| | Landslide mapping | Crop-type mapping |
|---|---|---|
| Data | Landslide4Sense: 128 × 128 Sentinel-2 tiles (~10 m), 14 layers including slope and elevation | HLS (Landsat + Sentinel-2 at 30 m), 224 × 224 chips, 3 dates in one growing season |
| Classes | Landslide vs background | 13 land-cover and crop classes |
| Test set | 800 tiles, 2,074 landslides | 771 chips |
| Model | Prithvi-EO-2.0-600M-TL encoder + UperNet decoder, fine-tuned | same, with 3 input dates plus date and location inputs |
| Headline score | Landslide IoU 0.425 | mean IoU 0.525 |

Prithvi-EO-2.0 is a vision transformer pre-trained on HLS imagery as a masked autoencoder. The **-TL** versions also take
each image's date (**T**ime) and latitude/longitude (**L**ocation) as inputs. "Fine-tuned" means the whole model,
encoder and decoder, was trained further on the task's labels.

## 2. Where things are

```
prithvi_model_study/
├── scripts/
│   ├── additional_utils.py           # shared helpers for these analyses
│   ├── build_additional_600m_tl.py   # writes the analysis notebooks
│   └── make_multicrop_seed_notebooks.py
├── landslide/additional_600m_tl/
│   ├── A2_…ipynb  A3_…ipynb  A4_…ipynb  A8_…ipynb
│   ├── figures/<notebook>/           # PNG + PDF + captions.md
│   └── results/<notebook>/           # CSV tables + summary.json
├── multicrop/additional_600m_tl/     # A5–A8 for crops, same layout
└── multicrop/model_comparison/seed_variance/   # A9
```

Every notebook follows the same pattern: a **question** at the top, numbered sections that each answer part of it, and
an **Answer** cell at the end that is written from the notebook's own numbers. The figures are saved with captions, and
`summary.json` holds the key numbers.

## 3. Three building blocks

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

## 4. Running the notebooks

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

Continue with [Tutorial 1: Choosing a threshold](/tutorials/model-study/landslide-threshold/) or [Tutorial 5: Which date matters?](/tutorials/model-study/crop-dates/).
{% endraw %}

---
layout: tutorial
title: "Landslide mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA"
permalink: /geoai/foundation-models/landslide-mapping/
description: "Compare Prithvi-300M with size-matched TerraMind-L and DOFA-L on landslides, from 5 % of the labels to all of them, with frozen and 6-band controls."
track: foundation-models
number: 2
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/landslide_foundation_model_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--landslide-mapping-01.webp
minutes: 9
level: "Intermediate"
compute: "Training: 1 A100 GPU, minutes per run; notebook: CPU"
---
{% raw %}
> Compare Prithvi-300M with size-matched TerraMind-L and DOFA-L on landslides, from 5 % of the labels to all of them, with frozen and 6-band controls.

| **Question** | Do TerraMind-L or DOFA-L, the open models closest to Prithvi-300M in size, map landslides better? |
| **Data** | Landslide4Sense, with the Prithvi model study's splits and label subsets |
| **Notebook** | [`notebooks/landslide_foundation_model_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/landslide_foundation_model_comparison.ipynb) |
| **Compute** | Training: 1 A100 GPU, minutes per run; notebook: CPU |
| **Level** | Intermediate |

## The question and the set-up

**Question.** In the Prithvi model study, Prithvi-EO-2.0-300M maps landslides on Landslide4Sense with a landslide IoU of
about 0.40 with all training tiles (0.33 with 5 % of them). Would another Earth-observation foundation model of the **same size** do better? We compare Prithvi-300M
with the two open models that come closest to its size and are trained very differently:

| Model | Encoder size | How it was pretrained | Bands it gets here |
|---|---|---|---|
| **Prithvi-EO-2.0-300M** | 303.9 M | masked autoencoder on 4.2 M HLS (Landsat + Sentinel-2) samples, 6 bands | 6: blue, green, red, NIR, SWIR 1, SWIR 2 |
| **TerraMind-1.0-large** | 305.4 M | any-to-any generation across Sentinel-1, Sentinel-2 L1C/L2A, elevation, land cover, NDVI | 12 Sentinel-2 bands, read as L1C |
| **DOFA-large** | 337.2 M | masked autoencoder over many sensors; one patch embedding conditioned on each band's wavelength | 12 Sentinel-2 bands |

**Data.** Landslide4Sense: Sentinel-2 tiles of 128 × 128 pixels (10 m, about 1.3 km across) from four regions hit by
landslides, each with 14 layers (12 Sentinel-2 bands, slope, elevation) and a landslide / background mask.
3,799 tiles for training, 245 for validation and 800 for the test; landslides cover about 2 % of the test pixels.
Slope and elevation are not used by any model (none was pretrained with them).

**What is held fixed.** Everything except the encoder and its input bands is the study's Prithvi recipe: tiles resized
to 224 px, horizontal flips, UperNet decoder reading 4 depths of the encoder (blocks 6, 12, 18, 24 of 24), focal
loss, AdamW (weight decay 0.1), 40 epochs, best epoch on validation mIoU, per-band z-scores from the training data.
The learning rate of each new model was chosen on validation from {1e-4, 1e-3} (Prithvi keeps the study's 1e-4).
Label fractions 5, 10, 25 and 100 % × seeds 0-2 use **the very same training tiles** for every model (the study's
lists are read back). A **6-band control** gives TerraMind and DOFA Prithvi's six bands, to separate "better encoder"
from "more bands"; a **frozen-encoder** run per model measures the pretrained features alone.

**Score.** Landslide IoU at probability 0.5 on the original 128 px grid, pooled over the 800 test tiles. Prithvi's runs
come from the study (TerraTorch 0.99.8); the new models need TerraTorch 1.2.11, and a re-run of Prithvi in 1.2.11
checks that the version does not move the score (step 2). Intervals: 95 % bootstrap, resampling test tiles (and seeds
where there are several).

## Step 1 · Learning rate of each new model

Each new model (and its frozen-encoder version) was trained once at each candidate learning rate on all training data
(seed 0). The rate with the higher validation score is used for all its other runs; the test set plays no part.

| model | validation, lr 1e-04 | validation, lr 1e-03 | chosen |
|---|---|---|---|
| TerraMind-L | 0.4368 | 0.4689 | 1e-03 |
| DOFA-L | 0.3621 | 0.3184 | 1e-04 |
| TerraMind-L frozen | 0.4352 | 0.4300 | 1e-04 |
| DOFA-L frozen | 0.2789 | 0.3144 | 1e-03 |

## Step 2 · Does the TerraTorch version change Prithvi's score?

Prithvi-300M was trained again in TerraTorch 1.2.11 with the same data, recipe and seed number as the study's run
(0.99.8). The two versions draw different random numbers, so the two runs differ at least as much as two seeds do. The
test: is the version gap larger than the gaps between seeds of the study's own Prithvi runs?

|  | TerraTorch 0.99.8 (study) | TerraTorch 1.2.11 (here) | difference | lo | hi | p | seed_gap_median | seed_gap_max | n_seed_pairs | within_seed_range |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0.4208 | 0.4163 | -0.0045 | -0.0129 | 0.0035 | 0.261 | 0.0191 | 0.1198 | 12 | True |

## Step 3 · All training data: which encoder maps best?

Each dot is the mean of three seeds, the bar its 95 % interval (resampling seeds and test items); the open circles are
the single seeds.

![All training data: which encoder maps best?](/assets/portfolio/tutorials/foundation-models--landslide-mapping-01.webp){: loading="lazy"}

## Step 4 · Fewer labels, and is any difference reliable?

Labels are the costly part. Panel a shows each encoder's test score against the share of training data used (mean of
three seeds, band = ± one seed SD); panel b shows each new encoder minus Prithvi-300M with a 95 % two-level bootstrap
interval (seeds resampled per model, test items resampled together because all models are scored on the same items).
A filled marker means the interval excludes zero.

![Fewer labels, and is any difference reliable?](/assets/portfolio/tutorials/foundation-models--landslide-mapping-02.webp){: loading="lazy"}

|  | model | fraction | minus_prithvi | lo | hi | p | n_seeds | label |
|---|---|---|---|---|---|---|---|---|
| 0 | terramind_v1_large | 0.05 | 0.0340 | -0.0244 | 0.1011 | 0.344 | 3 | TerraMind-L |
| 1 | terramind_v1_large | 0.10 | 0.0399 | 0.0163 | 0.0622 | 0.001 | 3 | TerraMind-L |
| 2 | terramind_v1_large | 0.25 | 0.0162 | -0.0183 | 0.0500 | 0.366 | 3 | TerraMind-L |
| 3 | terramind_v1_large | 1.00 | 0.0296 | -0.0189 | 0.0762 | 0.206 | 3 | TerraMind-L |
| 4 | dofa_large | 0.05 | -0.0883 | -0.1655 | -0.0147 | 0.020 | 3 | DOFA-L |
| 5 | dofa_large | 0.10 | -0.0454 | -0.0924 | -0.0030 | 0.037 | 3 | DOFA-L |
| 6 | dofa_large | 0.25 | -0.0501 | -0.0909 | -0.0081 | 0.019 | 3 | DOFA-L |
| 7 | dofa_large | 1.00 | -0.0436 | -0.0776 | -0.0137 | 0.003 | 3 | DOFA-L |

## Step 5 · Encoder or bands? The 6-band control

TerraMind and DOFA got all 12 Sentinel-2 bands, Prithvi only six. TerraMind-L and DOFA-L were also trained with
Prithvi's six bands (all training data, seed 0, their chosen learning rate). Paired bootstrap over test tiles:
6-band run minus own-bands run (same seed).

![Encoder or bands? The 6-band control](/assets/portfolio/tutorials/foundation-models--landslide-mapping-03.webp){: loading="lazy"}

|  | model | own bands (12) | Prithvi's 6 bands | 6 minus 12 | lo | hi | p |
|---|---|---|---|---|---|---|---|
| 0 | terramind_v1_large | 0.4684 | 0.4334 | -0.0351 | -0.0867 | 0.0106 | 0.171 |
| 1 | dofa_large | 0.3670 | 0.3606 | -0.0064 | -0.0294 | 0.0190 | 0.653 |

## Step 6 · Frozen encoders: how good are the pretrained features before fine-tuning?

Each encoder was frozen and only the UperNet decoder and head were trained (all training data, seed 0, learning rate
chosen on validation from the same two candidates). Prithvi-300M's frozen runs come from the study's capability probes.
The share of the fine-tuned score that the frozen encoder keeps says how much of the task the pretraining already solved.

![Frozen encoders: how good are the pretrained features before fine-tuning?](/assets/portfolio/tutorials/foundation-models--landslide-mapping-04.webp){: loading="lazy"}

|  | model | lr | frozen | fine-tuned | kept_% | frozen_minus_ft | lo | hi |
|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.0010 | 0.3881 | 0.4208 | 92.2392 | -0.0327 | -0.0607 | -0.0053 |
| 1 | terramind_v1_large | 0.0001 | 0.3945 | 0.4684 | 84.2222 | -0.0739 | -0.1091 | -0.0411 |
| 2 | dofa_large | 0.0010 | 0.3517 | 0.3670 | 95.8295 | -0.0153 | -0.0490 | 0.0217 |

## Step 7 · How the errors differ: precision and recall

Landslide IoU mixes two kinds of error. Precision: of the pixels called landslide, the share that are; recall: of the
real landslide pixels, the share found. Pooled over the test tiles, mean of three seeds (single seeds as small dots).

![How the errors differ: precision and recall](/assets/portfolio/tutorials/foundation-models--landslide-mapping-05.webp){: loading="lazy"}

| model | precision | recall | F1 |
|---|---|---|---|
| DOFA-L | 0.565 | 0.511 | 0.534 |
| Prithvi-300M | 0.630 | 0.537 | 0.580 |
| TerraMind-L | 0.581 | 0.645 | 0.608 |

## Step 8 · Cost

Encoder size, training time per epoch and peak GPU memory (measured on one NVIDIA A100 80 GB during the
all-data seed-0 run; Prithvi from its TerraTorch 1.2.11 re-run, so all three ran in the same software), and test-time
speed (seconds per test item, including reading and resizing).

| model | encoder (M parameters) | whole model (M) | s / training epoch | peak GPU memory, training (GB) | ms / test item | best epoch |
|---|---|---|---|---|---|---|
| Prithvi-300M | 303.89 | 319.34 | 71.83 | 9.47 | 102.37 | 22 |
| TerraMind-L | 305.14 | 320.59 | 46.16 | 10.08 | 23.09 | 10 |
| DOFA-L | 337.15 | 352.60 | 44.15 | 10.05 | 15.94 | 5 |

## Step 9 · What the maps look like

Four test items picked by a fixed rule (not the best ones): items with a typical amount of the target, at the 20th,
40th, 60th and 80th percentile of the three encoders' mean score on the item. Seed-0 models trained on all data;
Prithvi from its TerraTorch 1.2.11 run (whose predictions are saved).

![What the maps look like](/assets/portfolio/tutorials/foundation-models--landslide-mapping-06.webp){: loading="lazy"}

## Findings

1. **TerraMind-L scores highest but is not reliably better than Prithvi-300M; DOFA-L is reliably worse.** With all
   training tiles the landslide IoU is TerraMind-L 0.438, Prithvi-300M 0.408, DOFA-L 0.364 (mean of three
   seeds). TerraMind-L − Prithvi is +0.030 [-0.019, +0.076] with
   all tiles and is above zero only at 10 % (+0.040 [+0.016, +0.062]);
   one fraction of four, so this should be read with care. DOFA-L is below Prithvi at every fraction, from
   -0.044 to -0.088.
2. **TerraMind-L finds more landslide pixels, Prithvi is the most precise.** Recall / precision with all tiles:
   TerraMind-L 0.65 / 0.58, Prithvi-300M 0.54 /
   0.63, DOFA-L 0.51 / 0.56 (Step 7).
3. **Part of TerraMind-L's edge may be its extra bands.** With seed 0 TerraMind-L is +0.048
   above Prithvi-300M (0.421) with its own 12 bands, but only +0.013 with
   Prithvi's six (0.433). The own-band gain itself is not reliable (TerraMind-L
   +0.035 [-0.011, +0.087], DOFA-L +0.006),
   and it is a single seed.
4. **TerraMind-L's edge comes from fine-tuning.** With frozen encoders TerraMind-L (0.395) and
   Prithvi-300M (0.388) are level; TerraMind-L keeps only 84 % of its
   fine-tuned score, Prithvi 92 %, DOFA-L 96 % (seed 0).
5. **Cost.** Same size, but TerraMind-L and DOFA-L train an epoch in 46 / 44 s against 72 s
   for Prithvi and map a test tile 4-6 × faster.

**Caveats.** Landslides cover about 2 % of the test pixels, so the intervals are wide and seeds differ a lot (two seeds
of the study's Prithvi differ by up to 0.12). The 6-band control and the frozen runs are single
seeds. TerraMind and DOFA receive all 12 Sentinel-2 bands of Landslide4Sense as L1C; slope and elevation are used by no
model.
{% endraw %}

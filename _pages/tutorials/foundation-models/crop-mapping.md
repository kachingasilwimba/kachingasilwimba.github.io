---
layout: tutorial
title: "Crop-type mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA"
permalink: /geoai/foundation-models/crop-mapping/
description: "Map 13 crop and land-cover classes with Prithvi-300M, TerraMind-L and DOFA-L, and use a date-by-date Prithvi control to find where the difference comes from."
track: foundation-models
number: 3
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/crop_foundation_model_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--crop-mapping-01.webp
minutes: 10
level: "Intermediate"
compute: "Training: 1 A100 GPU, minutes per run; notebook: CPU"
---
{% raw %}
> Map 13 crop and land-cover classes with Prithvi-300M, TerraMind-L and DOFA-L, and use a date-by-date Prithvi control to find where the difference comes from.

| **Question** | Which encoder maps crop types best, and does Prithvi's lead come from the encoder or from using several dates? |
| **Data** | HLS multi-temporal crop chips: three dates, 13 classes, contiguous US |
| **Notebook** | [`notebooks/crop_foundation_model_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/crop_foundation_model_comparison.ipynb) |
| **Compute** | Training: 1 A100 GPU, minutes per run; notebook: CPU |
| **Level** | Intermediate |

## The question and the set-up

**Question.** Crop types are told apart by how fields change over a season, so this task tests whether a model can use
**several dates**. Prithvi-EO-2.0 was pretrained on image time series; TerraMind and DOFA see one date at a time. We
compare Prithvi-300M with the two open models closest to its size:

| Model | Encoder size | How it was pretrained | How it gets the three dates |
|---|---|---|---|
| **Prithvi-EO-2.0-300M** | 303.9 M | masked autoencoder on 4.2 M HLS samples; video (3-D) patches | all three together: 3 × 196 tokens attend to each other |
| **TerraMind-1.0-large** | 305.4 M | any-to-any generation across Sentinel-1, Sentinel-2 L1C/L2A, elevation, land cover, NDVI | each date encoded alone, the three feature maps stacked |
| **DOFA-large** | 337.2 M | masked autoencoder over many sensors, wavelength-conditioned patch embedding | each date encoded alone, the three feature maps stacked |
| *Prithvi-300M, dates separate* (control) | 303.9 M | as Prithvi-300M | run exactly like TerraMind and DOFA |

**Data.** NASA/IBM's HLS multi-temporal crop classification set: 224 × 224-pixel chips (30 m, 6.7 km across) of the
contiguous US, each seen on three dates of the 2022 season with 6 bands (blue, green, red, NIR, SWIR 1, SWIR 2;
surface reflectance, so TerraMind reads it as Sentinel-2 L2A), labelled per pixel with 13 classes grouped from the USDA
Cropland Data Layer. The official training set is split 90/10 into training and validation (the study's split); the
official validation set (771 chips) is the test.

**What is held fixed.** The study's Prithvi recipe for everything but the encoder: flips, UperNet decoder reading
blocks 6, 12, 18, 24, class-weighted cross-entropy, AdamW (weight decay 0.1), 50 epochs, best epoch on validation mIoU,
per-band z-scores. Learning rate of each new model chosen on validation from {2e-4, 1e-3} (Prithvi keeps 2e-4).
Label fractions 5, 10, 25 and 100 % × seeds 0-2 with the same training chips for every model. TerraMind and DOFA are
wrapped by TerraTorch's temporal wrapper (each date encoded separately, features concatenated in date order); the
**per-date Prithvi control** is run the same way, so a gap between it and normal Prithvi measures what joint
space-time attention adds, and a gap between it and TerraMind/DOFA measures the encoder alone.

**Score.** Mean IoU over the 13 classes, pooled over the 771 test chips. Prithvi's runs come from the study (TerraTorch
0.99.8); a re-run in TerraTorch 1.2.11 checks the version (step 2). Intervals: 95 % bootstrap over test chips (and seeds).

## Step 1 · Learning rate of each new model

Each new model (and its frozen-encoder version) was trained once at each candidate learning rate on all training data
(seed 0). The rate with the higher validation score is used for all its other runs; the test set plays no part.

| model | validation, lr 2e-04 | validation, lr 1e-03 | chosen |
|---|---|---|---|
| TerraMind-L | 0.4995 | 0.4446 | 2e-04 |
| DOFA-L | 0.4869 | 0.4367 | 2e-04 |
| TerraMind-L frozen | 0.4541 | 0.4476 | 2e-04 |
| DOFA-L frozen | 0.4281 | 0.4304 | 1e-03 |

## Step 2 · Does the TerraTorch version change Prithvi's score?

Prithvi-300M was trained again in TerraTorch 1.2.11 with the same data, recipe and seed number as the study's run
(0.99.8). The two versions draw different random numbers, so the two runs differ at least as much as two seeds do. The
test: is the version gap larger than the gaps between seeds of the study's own Prithvi runs?

|  | TerraTorch 0.99.8 (study) | TerraTorch 1.2.11 (here) | difference | lo | hi | p | seed_gap_median | seed_gap_max | n_seed_pairs | within_seed_range |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0.5105 | 0.5172 | 0.0067 | 0.005 | 0.0083 | 0.0 | 0.0044 | 0.0148 | 12 | True |

## Step 3 · All training data: which encoder maps best?

Each dot is the mean of three seeds, the bar its 95 % interval (resampling seeds and test items); the open circles are
the single seeds.

![All training data: which encoder maps best?](/assets/portfolio/tutorials/foundation-models--crop-mapping-01.webp){: loading="lazy"}

## Step 4 · Fewer labels, and is any difference reliable?

Labels are the costly part. Panel a shows each encoder's test score against the share of training data used (mean of
three seeds, band = ± one seed SD); panel b shows each new encoder minus Prithvi-300M with a 95 % two-level bootstrap
interval (seeds resampled per model, test items resampled together because all models are scored on the same items).
A filled marker means the interval excludes zero.

![Fewer labels, and is any difference reliable?](/assets/portfolio/tutorials/foundation-models--crop-mapping-02.webp){: loading="lazy"}

|  | model | fraction | minus_prithvi | lo | hi | p | n_seeds | label |
|---|---|---|---|---|---|---|---|---|
| 0 | terramind_v1_large | 0.05 | -0.0217 | -0.0306 | -0.0141 | 0.000 | 3 | TerraMind-L |
| 1 | terramind_v1_large | 0.10 | -0.0175 | -0.0237 | -0.0118 | 0.000 | 3 | TerraMind-L |
| 2 | terramind_v1_large | 0.25 | -0.0109 | -0.0137 | -0.0081 | 0.000 | 3 | TerraMind-L |
| 3 | terramind_v1_large | 1.00 | -0.0062 | -0.0093 | -0.0021 | 0.001 | 3 | TerraMind-L |
| 4 | dofa_large | 0.05 | -0.0430 | -0.0515 | -0.0365 | 0.000 | 3 | DOFA-L |
| 5 | dofa_large | 0.10 | -0.0326 | -0.0396 | -0.0258 | 0.000 | 3 | DOFA-L |
| 6 | dofa_large | 0.25 | -0.0247 | -0.0279 | -0.0215 | 0.000 | 3 | DOFA-L |
| 7 | dofa_large | 1.00 | -0.0166 | -0.0220 | -0.0108 | 0.000 | 3 | DOFA-L |

## Step 5 · Encoder or time handling? The per-date Prithvi control

Prithvi-300M was also run exactly like TerraMind and DOFA: each date encoded alone, the three feature maps stacked
(three seeds, all training data). Normal Prithvi minus per-date Prithvi is what Prithvi's joint space-time attention
adds; per-date Prithvi against TerraMind and DOFA compares the encoders with the time handling held equal.

![Encoder or time handling? The per-date Prithvi control](/assets/portfolio/tutorials/foundation-models--crop-mapping-03.webp){: loading="lazy"}

|  | comparison | difference | lo | hi | p |
|---|---|---|---|---|---|
| 0 | joint space-time attention (normal - per date) | -0.0014 | -0.0053 | 0.0019 | 0.468 |
| 1 | TerraMind-L - Prithvi per date | -0.0076 | -0.0093 | -0.0059 | 0.000 |
| 2 | DOFA-L - Prithvi per date | -0.0180 | -0.0225 | -0.0134 | 0.000 |

## Step 6 · Frozen encoders: how good are the pretrained features before fine-tuning?

Each encoder was frozen and only the UperNet decoder and head were trained (all training data, seed 0, learning rate
chosen on validation from the same two candidates). Prithvi-300M's frozen runs come from the study's capability probes.
The share of the fine-tuned score that the frozen encoder keeps says how much of the task the pretraining already solved.

![Frozen encoders: how good are the pretrained features before fine-tuning?](/assets/portfolio/tutorials/foundation-models--crop-mapping-04.webp){: loading="lazy"}

|  | model | lr | frozen | fine-tuned | kept_% | frozen_minus_ft | lo | hi |
|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.0002 | 0.4783 | 0.5105 | 93.7041 | -0.0321 | -0.0351 | -0.0295 |
| 1 | terramind_v1_large | 0.0002 | 0.4525 | 0.5023 | 90.0823 | -0.0498 | -0.0523 | -0.0473 |
| 2 | dofa_large | 0.0010 | 0.4319 | 0.4868 | 88.7271 | -0.0549 | -0.0582 | -0.0515 |

## Step 7 · Which crops does each encoder get right?

IoU of each class, pooled over the test chips and averaged over three seeds (all training data). Classes are sorted by
Prithvi-300M's IoU; the share of test pixels of each class is given in brackets.

![Which crops does each encoder get right?](/assets/portfolio/tutorials/foundation-models--crop-mapping-05.webp){: loading="lazy"}

|  | Prithvi-300M | TerraMind-L | DOFA-L | test pixels % |
|---|---|---|---|---|
| Natural Vegetation | 0.498 | 0.480 | 0.470 | 18.940 |
| Forest | 0.515 | 0.514 | 0.498 | 11.843 |
| Corn | 0.655 | 0.649 | 0.638 | 14.683 |
| Soybeans | 0.620 | 0.615 | 0.600 | 12.330 |
| Wetlands | 0.479 | 0.481 | 0.468 | 9.345 |
| Developed / Barren | 0.438 | 0.425 | 0.424 | 8.260 |
| Open Water | 0.670 | 0.683 | 0.675 | 2.467 |
| Winter Wheat | 0.584 | 0.578 | 0.563 | 4.948 |
| Alfalfa | 0.395 | 0.384 | 0.371 | 3.480 |
| Fallow / Idle Cropland | 0.397 | 0.413 | 0.411 | 3.206 |
| Cotton | 0.452 | 0.428 | 0.420 | 2.388 |
| Sorghum | 0.437 | 0.420 | 0.409 | 2.262 |
| Other | 0.466 | 0.456 | 0.444 | 5.848 |

## Step 8 · Cost

Encoder size, training time per epoch and peak GPU memory (measured on one NVIDIA A100 80 GB during the
all-data seed-0 run; Prithvi from its TerraTorch 1.2.11 re-run, so all three ran in the same software), and test-time
speed (seconds per test item, including reading and resizing).

| model | encoder (M parameters) | whole model (M) | s / training epoch | peak GPU memory, training (GB) | ms / test item | best epoch |
|---|---|---|---|---|---|---|
| Prithvi-300M | 303.89 | 364.46 | 78.25 | 16.41 | 18.49 | 42 |
| TerraMind-L | 303.56 | 364.14 | 59.14 | 18.60 | 10.58 | 44 |
| DOFA-L | 337.15 | 397.72 | 53.41 | 16.97 | 15.24 | 44 |

## Step 9 · What the maps look like

Four test items picked by a fixed rule (not the best ones): items with a typical amount of the target, at the 20th,
40th, 60th and 80th percentile of the three encoders' mean score on the item. Seed-0 models trained on all data;
Prithvi from its TerraTorch 1.2.11 run (whose predictions are saved).

![What the maps look like](/assets/portfolio/tutorials/foundation-models--crop-mapping-06.webp){: loading="lazy"}

## Findings

1. **Prithvi-300M maps crop types best at every amount of labels.** Test mIoU with all training chips: Prithvi-300M
   0.508, TerraMind-L 0.502, DOFA-L 0.491. Both are reliably below Prithvi at 5, 10, 25 and 100 % of
   the chips, and the gap widens as labels get scarce: TerraMind-L -0.006 with all chips
   to -0.022 at 5 %, DOFA-L -0.017 to -0.043.
   The differences are small but consistent: the three seeds of each model agree within about 0.01.
2. **The advantage is the encoder, not Prithvi's time handling.** Run like the single-date models (each date encoded
   separately), Prithvi-300M scores 0.509, level with its normal joint space-time run
   (-0.0014 [-0.0053, +0.0019]). Against this per-date Prithvi, TerraMind-L is
   -0.0076 [-0.0093, -0.0059] and DOFA-L -0.0180 [-0.0225, -0.0134]:
   with three dates, joint attention over time adds nothing measurable here.
3. **Per class**, Prithvi-300M has the highest IoU on 10 of 13 classes; the exceptions are
   Wetlands (TerraMind-L), Open Water (TerraMind-L), Fallow / Idle Cropland (TerraMind-L).
4. **Frozen encoders** keep 94 % (Prithvi-300M), 90 % (TerraMind-L) and
   89 % (DOFA-L) of the fine-tuned score (seed 0): Prithvi's HLS-pretrained features fit this HLS
   task best even before fine-tuning.

**Caveats.** The data are HLS (Landsat + Sentinel-2 harmonised, 30 m), Prithvi's own pretraining source; TerraMind
and DOFA receive it as if it were Sentinel-2, which may favour Prithvi. Prithvi's runs come from the study (TerraTorch
0.99.8); its re-run in 1.2.11 scores +0.007 higher, a gap that is reliably above zero but inside the
seed-to-seed range of the study's runs (largest 0.015). If the newer version itself adds this much, it
helps TerraMind-L and DOFA-L (trained in 1.2.11), not Prithvi, so the gaps above are not caused by the version.
{% endraw %}

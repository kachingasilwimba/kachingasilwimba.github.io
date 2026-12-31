---
layout: tutorial
title: "OlmoEarth-v1-Large on landslides, against Prithvi, TerraMind and DOFA"
permalink: /geoai/foundation-models/olmoearth-landslides/
description: "Add OlmoEarth-L to the landslide comparison: scores by share of labels, kinds of error, landslide size and cost."
track: foundation-models
number: 14
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/olmoearth_landslide_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--olmoearth-landslides-01.webp
minutes: 13
level: "Advanced"
compute: "Training: 1 A100 GPU, minutes per run; notebook: CPU"
---
{% raw %}
> Add OlmoEarth-L to the landslide comparison: scores by share of labels, kinds of error, landslide size and cost.

| **Question** | Does OlmoEarth-v1-Large, a newer model of the same size, map landslides better? |
| **Data** | Landslide4Sense, with the subsets, seeds and decoder of the landslide comparison |
| **Notebook** | [`notebooks/olmoearth_landslide_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/olmoearth_landslide_comparison.ipynb) |
| **Compute** | Training: 1 A100 GPU, minutes per run; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** OlmoEarth-v1-Large (Ai2) is a newer Earth-observation foundation model of the same size as Prithvi-EO-2.0-300M. Does it map
landslides better than the models already compared, does it need fewer labels, and are its mistakes of a different kind?

| Model | Encoder size | How it was pretrained | What it sees here |
|---|---|---|---|
| **OlmoEarth-v1-Large** | 307.8 M | predicting hidden parts of the data in feature space; Sentinel-1, Sentinel-2, Landsat, map layers | 11 Sentinel-2 bands, 128 px tile, 8 px patches |
| **Prithvi-EO-2.0-300M** | 303.9 M | masked autoencoder on HLS (Landsat + Sentinel-2) | 6 bands, tile enlarged to 224 px, 16 px patches |
| **TerraMind-1.0-large** | 305.4 M | any-to-any generation across Sentinel-1/2, elevation, land cover, NDVI | 12 bands, 224 px, 16 px patches |
| **DOFA-large** | 337.2 M | masked autoencoder over many sensors, wavelength-conditioned | 12 bands, 224 px, 16 px patches |
| *Prithvi-EO-2.0-600M-TL* | 631.2 M | as Prithvi-300M, about twice the size | 6 bands, 224 px, 14 px patches |

## Methods

**Data.** Landslide4Sense: Sentinel-2 tiles of 128 x 128 px (10 m) with a landslide / background mask; 3,799 training, 245 validation and 800 test
tiles. Landslides cover about 2 % of the test pixels.

**What is the same for every model.** Training subsets (5, 10, 25, 100 % of the tiles), seeds 0-2, UperNet decoder reading four depths of the encoder,
focal loss, AdamW, 40 epochs, best epoch on validation, scoring on the original 128 px grid at probability 0.5. This is the *shared recipe*.

**What had to differ for OlmoEarth** (`scripts/olmo_task.py`):
* Tiles stay at 128 px with 8 px patches, the largest patch it supports. That gives 16 x 16 positions per tile; the 16 px models get 14 x 14.
* It expects band B8A, which the data lack; B8 stands in for it. The cirrus band has no place in the model and is left out.
* It expects a date. The data have none, so every tile gets 15 June 2020.
* Its tokens for three band groups are averaged at each position before the decoder.

A difference between OlmoEarth-L and another model therefore covers encoder **and** input handling.

**Scores.** *IoU* = found pixels / (found + false alarms + missed). *Precision*: share of the pixels called landslide that are landslide. *Recall*: share of
the landslide pixels found. Pixels are pooled over all test tiles. A single landslide (a connected patch of reference pixels) counts as *found* when at
least half of its pixels are.

**Uncertainty.** Two-level bootstrap, 2,000 draws: seeds are redrawn separately for each model, test tiles jointly for both. "Reliable" means that the
95 % interval of a difference excludes zero. The intervals are not corrected for the number of comparisons, and three seeds describe seed variation
only roughly.

**Limits set by the design.** One task. OlmoEarth-L had two learning rates to choose from, like TerraMind-L and DOFA-L in the main comparison; it was not
part of the eight-configuration tuning. Prithvi-300M's runs come from the earlier study (TerraTorch 0.99.8); the others were trained in 1.2.11.

## Step 1 · OlmoEarth's learning rate and training

OlmoEarth-L was trained once at each of the two candidate rates (all tiles, seed 0). The rate with the higher validation score is used for all its other
runs. The curves show the training log by epoch; the dot marks the epoch that was kept (best validation mIoU).

|  | learning rate | validation IoU | epoch kept | chosen |
|---|---|---|---|---|
| 0 | 0.0001 | 0.4562 | 7 | True |
| 1 | 0.0010 | 0.4147 | 7 | False |

![OlmoEarth's learning rate and training](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-01.webp){: loading="lazy"}

<!-- interpretation 1 -->
**Interpretation.** The lower rate wins (0.456 against 0.415), on one seed and 245 tiles, so the margin is uncertain. **OlmoEarth-L overfits early**: the validation loss is lowest
at epoch 10 and then rises while the training loss keeps falling, and the validation IoU averages only 0.27 over the last five epochs. The kept model is an early one (epoch 7),
picked from a jumpy curve. That suggests room for a gentler recipe (smaller encoder rate, fewer epochs); this was not tested.

## Step 2 · Score by share of labels, and difference to each model

**a**: test IoU, mean of three seeds, band = one seed SD either side. **b**: OlmoEarth-L minus each other model under the shared recipe, with 95 %
intervals; filled markers are reliable.

![Score by share of labels, and difference to each model](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-02.webp){: loading="lazy"}

|  | model | fraction | mean | sd | seed0 | seed1 | seed2 |
|---|---|---|---|---|---|---|---|
| 0 | OlmoEarth-L | 0.05 | 0.3333 | 0.0384 | 0.3357 | 0.2938 | 0.3704 |
| 1 | OlmoEarth-L | 0.10 | 0.3694 | 0.0409 | 0.3243 | 0.4040 | 0.3800 |
| 2 | OlmoEarth-L | 0.25 | 0.3862 | 0.0134 | 0.3832 | 0.4008 | 0.3746 |
| 3 | OlmoEarth-L | 1.00 | 0.4343 | 0.0154 | 0.4463 | 0.4396 | 0.4169 |
| 4 | Prithvi-300M | 0.05 | 0.3122 | 0.0642 | 0.3588 | 0.2390 | 0.3388 |
| 5 | Prithvi-300M | 0.10 | 0.3294 | 0.0048 | 0.3244 | 0.3339 | 0.3298 |
| 6 | Prithvi-300M | 0.25 | 0.3760 | 0.0138 | 0.3880 | 0.3792 | 0.3609 |
| 7 | Prithvi-300M | 1.00 | 0.4081 | 0.0154 | 0.4208 | 0.3910 | 0.4125 |
| 8 | TerraMind-L | 0.05 | 0.3462 | 0.0151 | 0.3585 | 0.3293 | 0.3506 |
| 9 | TerraMind-L | 0.10 | 0.3693 | 0.0025 | 0.3717 | 0.3694 | 0.3667 |
| 10 | TerraMind-L | 0.25 | 0.3923 | 0.0193 | 0.4033 | 0.3699 | 0.4036 |
| 11 | TerraMind-L | 1.00 | 0.4377 | 0.0289 | 0.4684 | 0.4112 | 0.4333 |
| 12 | DOFA-L | 0.05 | 0.2239 | 0.0452 | 0.2310 | 0.1756 | 0.2651 |
| 13 | DOFA-L | 0.10 | 0.2840 | 0.0414 | 0.3241 | 0.2414 | 0.2865 |
| 14 | DOFA-L | 0.25 | 0.3259 | 0.0261 | 0.2966 | 0.3468 | 0.3342 |
| 15 | DOFA-L | 1.00 | 0.3645 | 0.0081 | 0.3670 | 0.3710 | 0.3555 |
| 16 | Prithvi-600M-TL | 0.05 | 0.2846 | 0.0555 | 0.3242 | 0.2211 | 0.3085 |
| 17 | Prithvi-600M-TL | 0.10 | 0.3286 | 0.0433 | 0.3367 | 0.2818 | 0.3674 |
| 18 | Prithvi-600M-TL | 0.25 | 0.3618 | 0.0182 | 0.3412 | 0.3754 | 0.3687 |
| 19 | Prithvi-600M-TL | 1.00 | 0.3906 | 0.0336 | 0.4274 | 0.3827 | 0.3616 |

|  | reference | fraction | difference | lo | hi | p |
|---|---|---|---|---|---|---|
| 0 | Prithvi-300M | 0.05 | 0.0211 | -0.0450 | 0.0934 | 0.610 |
| 1 | Prithvi-300M | 0.10 | 0.0401 | -0.0047 | 0.0855 | 0.071 |
| 2 | Prithvi-300M | 0.25 | 0.0102 | -0.0143 | 0.0369 | 0.441 |
| 3 | Prithvi-300M | 1.00 | 0.0262 | -0.0111 | 0.0607 | 0.161 |
| 4 | TerraMind-L | 0.05 | -0.0128 | -0.0559 | 0.0313 | 0.573 |
| 5 | TerraMind-L | 0.10 | 0.0002 | -0.0459 | 0.0450 | 0.992 |
| 6 | TerraMind-L | 0.25 | -0.0061 | -0.0347 | 0.0288 | 0.705 |
| 7 | TerraMind-L | 1.00 | -0.0034 | -0.0416 | 0.0351 | 0.886 |
| 8 | DOFA-L | 0.05 | 0.1094 | 0.0520 | 0.1732 | 0.000 |
| 9 | DOFA-L | 0.10 | 0.0855 | 0.0286 | 0.1460 | 0.001 |
| 10 | DOFA-L | 0.25 | 0.0603 | 0.0220 | 0.0993 | 0.002 |
| 11 | DOFA-L | 1.00 | 0.0698 | 0.0444 | 0.0973 | 0.000 |
| 12 | Prithvi-600M-TL | 0.05 | 0.0487 | -0.0159 | 0.1160 | 0.161 |
| 13 | Prithvi-600M-TL | 0.10 | 0.0408 | -0.0159 | 0.1052 | 0.187 |
| 14 | Prithvi-600M-TL | 0.25 | 0.0244 | -0.0064 | 0.0568 | 0.131 |
| 15 | Prithvi-600M-TL | 1.00 | 0.0437 | -0.0037 | 0.0904 | 0.076 |

<!-- interpretation 2 -->
**Interpretation.** **OlmoEarth-L is level with TerraMind-L at every share of labels** (largest gap 0.013). It is above Prithvi-300M at all four shares
(+0.021, +0.040, +0.010, +0.026) but never reliably: a consistent hint, not proof. It needs no fewer labels than TerraMind-L. The reliable lead over DOFA-L
(+0.070 [+0.044, +0.097] with all labels) must be read with step 5, because DOFA-L was held back by this recipe.

## Step 3 · Kind of error: precision and recall

Two models with the same IoU can fail differently: one misses landslides, the other raises false alarms. All training labels, probability 0.5.

![Kind of error: precision and recall](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-03.webp){: loading="lazy"}

| model | precision | recall |
|---|---|---|
| DOFA-L | 0.565 | 0.511 |
| OlmoEarth-L | 0.599 | 0.615 |
| Prithvi-300M | 0.630 | 0.537 |
| Prithvi-600M-TL | 0.585 | 0.582 |
| TerraMind-L | 0.581 | 0.645 |

|  | reference | measure | difference | lo | hi | p |
|---|---|---|---|---|---|---|
| 0 | Prithvi-300M | precision | -0.0317 | -0.0714 | 0.0099 | 0.142 |
| 1 | Prithvi-300M | recall | 0.0783 | 0.0193 | 0.1432 | 0.003 |
| 2 | TerraMind-L | precision | 0.0178 | -0.0424 | 0.0892 | 0.624 |
| 3 | TerraMind-L | recall | -0.0299 | -0.0973 | 0.0403 | 0.399 |
| 4 | DOFA-L | precision | 0.0340 | -0.0222 | 0.0941 | 0.284 |
| 5 | DOFA-L | recall | 0.1044 | 0.0490 | 0.1676 | 0.000 |
| 6 | Prithvi-600M-TL | precision | 0.0135 | -0.1058 | 0.1597 | 0.873 |
| 7 | Prithvi-600M-TL | recall | 0.0331 | -0.1019 | 0.1534 | 0.583 |

<!-- interpretation 3 -->
**Interpretation.** **Against Prithvi-300M, OlmoEarth-L reliably finds more of the landslide area** (recall 0.62 against 0.54, +0.078 [+0.019, +0.143]). Its precision is nominally lower
(0.60 against 0.63, not reliable), which is why the IoU gap stays small. Its profile resembles TerraMind-L's (recall 0.65, precision 0.58); neither measure
separates the two. Recall and precision depend on the 0.5 threshold: part of such a difference can be bought by moving it.

## Step 4 · Which landslides are found? Detection by size

IoU is dominated by large landslides. Here every reference landslide counts once: it is found when at least half of its pixels are (seed by seed, then
averaged). OlmoEarth's smaller patches (8 px of the original tile, against about 9 px for the 16 px models on the enlarged tile) could matter for small ones.

![Which landslides are found? Detection by size](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-04.webp){: loading="lazy"}

<!-- interpretation 4 -->
**Interpretation.** **Counting landslides instead of pixels separates the models more clearly.** OlmoEarth-L finds 45% of the 2,074 landslides, Prithvi-300M 39%
(+5.8 points [+2.0, +9.6]) and TerraMind-L 51% (-6.6 points [-13.3, -1.1]); both differences are reliable. TerraMind-L's lead lies in landslides below 1 ha; above that the two are level.
Against Prithvi-300M the gain is largest for the biggest landslides (+16.8 points [+6.1, +27.6]). **So the finer patches did not make OlmoEarth-L the best at small landslides**: TerraMind-L, with coarser ones, finds more of them.
All models miss most landslides below 0.25 ha (25 pixels). This count ignores false alarms, so a model that marks more area gains here.

## Step 5 · Against the tuned versions of the other models

The recipe tuning ([recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)) showed that DOFA-L had been held back by the shared recipe. OlmoEarth-L is therefore also compared with
the other models' **tuned** runs (all labels, TerraTorch 1.2.11). This comparison is not even: they chose among eight configurations, OlmoEarth-L among two.

![Against the tuned versions of the other models](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-05.webp){: loading="lazy"}

|  | reference | tuned recipe | tuned score | difference | lo | hi | p | shared_difference | shared_lo | shared_hi |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | Prithvi-300M | finetune 0.001 | 0.4045 | 0.0298 | -0.0090 | 0.0677 | 0.131 | 0.0262 | -0.0111 | 0.0607 |
| 1 | TerraMind-L | study 0.0003 | 0.4139 | 0.0204 | -0.0105 | 0.0512 | 0.198 | -0.0034 | -0.0416 | 0.0351 |
| 2 | DOFA-L | finetune 0.003 | 0.4147 | 0.0196 | -0.0080 | 0.0499 | 0.192 | 0.0698 | 0.0444 | 0.0973 |
| 3 | Prithvi-600M-TL | study 0.001 | 0.4294 | 0.0048 | -0.0384 | 0.0590 | 0.899 | 0.0437 | -0.0037 | 0.0904 |

<!-- interpretation 5 -->
**Interpretation.** **With every competitor tuned, OlmoEarth-L is still nominally on top but nothing is reliable**: +0.030 against Prithvi-300M, +0.020 against TerraMind-L, +0.020 against DOFA-L, +0.005 against Prithvi-600M-TL. The lead over DOFA-L
shrinks from +0.070 to +0.020: most of it was the recipe. OlmoEarth-L reached this with two learning rates tried against eight configurations for the others, so its own best may be higher.
The intervals still allow differences of several hundredths in either direction, so this is "not shown", not "equal".

## Step 6 · Cost

Training on one NVIDIA A100 80 GB with all tiles, seed 0. Several jobs shared each node, so times are approximate. Prithvi-300M is shown from its
TerraTorch 1.2.11 re-run.

| model | encoder (M parameters) | s / training epoch | peak GPU memory (GB) |
|---|---|---|---|
| OlmoEarth-L | 307.8 | 92.3 | 19.0 |
| Prithvi-300M | 303.9 | 71.8 | 9.5 |
| TerraMind-L | 305.1 | 46.2 | 10.1 |
| DOFA-L | 337.2 | 44.1 | 10.0 |
| Prithvi-600M-TL | 631.2 | 103.7 | 19.2 |

<!-- interpretation 6 -->
**Interpretation.** **The score comes at a price.** At the same encoder size OlmoEarth-L needs 19 GB, twice as much as the other 300 M models (9-10 GB) and as much as the twice-as-large
Prithvi-600M-TL, and 92 s per epoch against 72 s (Prithvi-300M) and 46 s (TerraMind-L). The likely reason is its input: 256 positions with three band groups each make 768 tokens per tile, against
196 for the 16 px models.

## Step 7 · What the maps look like

The same four tiles as in the main landslide notebook. They were picked there by a fixed rule (2-10 % landslide; 20th, 40th, 60th and 80th percentile of the mean
tile IoU of Prithvi-300M, TerraMind-L and DOFA-L) before OlmoEarth-L existed in the comparison. Seed 0, all labels.

![What the maps look like](/assets/portfolio/tutorials/foundation-models--olmoearth-landslides-06.webp){: loading="lazy"}

| model | DOFA-L | OlmoEarth-L | Prithvi-300M | Prithvi-600M-TL | TerraMind-L |
|---|---|---|---|---|---|
| 269 | 0.10 | 0.76 | 0.69 | 0.75 | 0.49 |
| 435 | 0.50 | 0.44 | 0.56 | 0.60 | 0.51 |
| 530 | 0.61 | 0.62 | 0.58 | 0.64 | 0.68 |
| 695 | 0.16 | 0.19 | 0.50 | 0.20 | 0.33 |

<!-- interpretation 7 -->
**Interpretation.** Large scars are found well: in tile 269 OlmoEarth-L has the best map (0.76). **Its typical false alarm is the bright strip along a valley floor**, probably a river bed (tiles 695 and 435). In tile 695 this costs it
most of the score (0.19 against 0.50 for Prithvi-300M); DOFA-L makes the same mistake. Outlines are a few pixels too wide or too narrow for every model. Slope and elevation, which no model gets here, could
help to tell flat river beds from slides. Four tiles illustrate the kinds of error; they do not rank the models.

## Findings

1. **OlmoEarth-L is among the best models on this task, but not reliably the best.** With all tiles it scores 0.434 landslide IoU: level with TerraMind-L
   (-0.003 [-0.042, +0.035]) and nominally above Prithvi-300M (+0.026 [-0.011, +0.061]). The same holds with 5, 10 and 25 % of the labels.
2. **It finds more landslides than Prithvi-300M**: reliably more area (recall +0.078 [+0.019, +0.143]) and more single landslides (+5.8 points [+2.0, +9.6]), at a
   precision that is nominally lower. TerraMind-L finds still more single landslides, all of its lead below 1 ha.
3. **Its lead over DOFA-L is mostly the recipe**: +0.070 under the shared recipe, +0.020 [-0.008, +0.050] once DOFA-L is tuned. Against the tuned versions of all four models no difference is reliable.
4. **It is expensive to train here**: twice the GPU memory of the other 300 M models and 2.0× TerraMind-L's time per epoch.
5. **It overfits early and flags river beds.** Both point to what to try next: a recipe tuned for it, and slope as an extra input.

**Caveats.** One task, three seeds, landslides about 2 % of the pixels. OlmoEarth-L saw the tiles at another size and patch size, with a stand-in band and a made-up date, so the comparison is of
encoder plus input handling. The step 3 and 4 results come from many comparisons without correction and depend on the 0.5 threshold.
{% endraw %}

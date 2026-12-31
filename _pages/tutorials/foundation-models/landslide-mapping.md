---
layout: tutorial
title: "Landslide mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA"
permalink: /geoai/foundation-models/landslide-mapping/
description: "Compare Prithvi-300M with size-matched TerraMind-L and DOFA-L on landslides, from 5 % of the labels to all of them, with frozen and 6-band controls."
track: foundation-models
number: 2
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/landslide_foundation_model_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--landslide-mapping-01.webp
minutes: 23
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
| *Prithvi-EO-2.0-600M-TL* (second reference) | 631.2 M | as Prithvi-300M, ViT-H with 14 px patches, plus time and location embeddings (unused here: no dates or coordinates) | 6, as Prithvi-300M |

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
checks that the version does not move the score (step 2). **Prithvi-EO-2.0-600M-TL**, the largest Prithvi, is
added as a second reference (step 4b): trained here in TerraTorch 1.2.11 with the study's recipe and learning rate,
blocks 8, 16, 24, 32 of 32 to the decoder, the same training subsets and seeds. Intervals: 95 % bootstrap, resampling test tiles (and seeds
where there are several).

<!-- methods -->
## Methods

**Design.** The comparison changes one thing, the pretrained encoder (with the input bands it was built for), and keeps
the data, decoder, loss, training length, augmentation and scoring the same. A score difference can then be put down to
the encoder and its inputs. The controls below split that further.

**From image to map.** The encoder cuts the image into patches and turns each into a vector of numbers (a token). The
tokens after four depths of the encoder are laid back out as four coarse feature maps. The UperNet decoder merges them and
upsamples to a class score per pixel. Encoder and decoder are trained together ("fine-tuning"), except in the
frozen-encoder test, where only the decoder and head learn.

**Training and choices.** 40 epochs, focal loss (it gives more weight to hard pixels, which matters when only about 2 % of pixels are landslide), AdamW. The best epoch and the learning rate are chosen on the validation set. The
test set is used only for the scores reported here.

**Fewer labels.** Models are also trained on 5, 10 and 25 % of the training tiles. A small subset is repeated until an epoch
is as long as with all data, so every run makes the same number of training steps and only the variety of labels changes.

**Score.** IoU = TP / (TP + FP + FN): the overlap of predicted and reference pixels divided by their union. TP are pixels
found, FP false alarms, FN misses. Counts are summed over all 800 test tiles before dividing, so large targets weigh more
than small ones. The score is the IoU of the landslide class.

**Uncertainty.** Two things vary: the random seed (initial decoder weights, data order, training subset) and which test
tiles happen to be in the test set. The *two-level bootstrap* redraws both 2,000 times, with replacement: seeds separately for each model,
test tiles jointly for both models, because both are scored on the same ones. The 95 % interval is the middle 95 %
of the redrawn differences. Where only one seed exists, only test tiles are redrawn (*paired bootstrap*), and the interval is
too narrow because it ignores seed variation.

**How to read "reliable".** A difference is called reliable when its 95 % interval excludes zero. With three seeds the seed part of the interval is
rough, and the intervals are not corrected for the number of comparisons: one isolated reliable result among
many can be chance, a consistent pattern is stronger evidence. "Not reliable" means not shown, not "equal".

## Step 1 · Learning rate of each new model

Each new model (and the frozen-encoder version of all four models) was trained once at each candidate learning rate on all training data
(seed 0). The rate with the higher validation score is used for all its other runs; the test set plays no part.

| model | validation, lr 1e-04 | validation, lr 1e-03 | chosen |
|---|---|---|---|
| TerraMind-L | 0.4368 | 0.4689 | 1e-03 |
| DOFA-L | 0.3621 | 0.3184 | 1e-04 |
| Prithvi-300M frozen | 0.3416 | 0.3336 | 1e-04 |
| TerraMind-L frozen | 0.4352 | 0.4300 | 1e-04 |
| DOFA-L frozen | 0.2789 | 0.3144 | 1e-03 |
| Prithvi-600M-TL frozen | 0.3785 | 0.3881 | 1e-03 |

<!-- interpretation 1 -->
**Interpretation.** The fine-tuned models want different rates: TerraMind-L does better at 1e-3 (validation IoU 0.469 against
0.437), DOFA-L at 1e-4 (0.362 against 0.318). Forcing one shared rate would have
penalised one of them. The choice rests on one seed and only 245 validation tiles, so small gaps between the
two rates are uncertain. Prithvi-300M kept the study's rate and had no search here, which if anything favours the other models.

## Step 2 · Does the TerraTorch version change Prithvi's score?

Prithvi-300M was trained again in TerraTorch 1.2.11 with the same data, recipe and seed number as the study's run
(0.99.8). The two versions draw different random numbers, so the two runs differ at least as much as two seeds do. The
test: is the version gap larger than the gaps between seeds of the study's own Prithvi runs?

|  | TerraTorch 0.99.8 (study) | TerraTorch 1.2.11 (here) | difference | lo | hi | p | seed_gap_median | seed_gap_max | n_seed_pairs | within_seed_range |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0.4208 | 0.4163 | -0.0045 | -0.0129 | 0.0035 | 0.261 | 0.0191 | 0.1198 | 12 | True |

<!-- interpretation 2 -->
**Interpretation.** The newer software moves Prithvi's score by -0.004 [-0.013, +0.003], which cannot be told from zero and is far below the
typical gap between two seeds (0.019). Using the study's Prithvi runs next to the new models is therefore
unlikely to distort the comparison. The largest gap between two seeds is 0.12: on this task a single run says little.

## Step 3 · All training data: which encoder maps best?

Each dot is the mean of three seeds, the bar its 95 % interval (resampling seeds and test items); the open circles are
the single seeds.

![All training data: which encoder maps best?](/assets/portfolio/tutorials/foundation-models--landslide-mapping-01.webp){: loading="lazy"}

<!-- interpretation 3 -->
**Interpretation.** TerraMind-L has the highest mean (0.438), then Prithvi-300M (0.408), Prithvi-600M-TL (0.391) and DOFA-L
(0.364). The bars here overlap widely, but they are not the right test: they include tile-to-tile variation that
all models share. The paired differences in Step 4 remove it, and there only DOFA-L separates from Prithvi. All scores are modest
because landslides are small and rare (about 2 % of pixels), so shifting an outline by a pixel or two costs much IoU.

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
| 8 | prithvi_eo_v2_600_tl | 0.05 | -0.0276 | -0.1086 | 0.0518 | 0.540 | 3 | Prithvi-600M-TL |
| 9 | prithvi_eo_v2_600_tl | 0.10 | -0.0007 | -0.0475 | 0.0428 | 0.994 | 3 | Prithvi-600M-TL |
| 10 | prithvi_eo_v2_600_tl | 0.25 | -0.0142 | -0.0439 | 0.0163 | 0.330 | 3 | Prithvi-600M-TL |
| 11 | prithvi_eo_v2_600_tl | 1.00 | -0.0175 | -0.0702 | 0.0255 | 0.456 | 3 | Prithvi-600M-TL |

<!-- interpretation 4 -->
**Interpretation.** **More labels help every model**: Prithvi-300M rises from 0.312 with 5 % of the tiles to 0.408 with all, TerraMind-L from
0.346 to 0.438. **TerraMind-L is above Prithvi at all four shares, but reliably only at 10 %**
(+0.040 [+0.016, +0.062]). The consistent sign hints at a small real advantage; the data do not prove one.
**DOFA-L is reliably below Prithvi at every share**, a pattern that is hard to put down to chance. At 5 % Prithvi's
three seeds differ a lot (SD 0.064): with about 190 tiles, which tiles are labelled matters as much as which model is used.

**DOFA-L's deficit holds for this shared recipe only.** With all tiles and a recipe tuned for each model it is level with Prithvi
(+0.010 [-0.028, +0.052], see [recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)); fewer labels were not tuned.

## Step 4b · Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference

Prithvi-EO-2.0-600M-TL (ViT-H, 631 M encoder parameters, 14 px patches, pretrained with time and location embeddings)
was trained here with the study's recipe and learning rate, on the same training subsets and seeds, in TerraTorch 1.2.11
(like TerraMind-L and DOFA-L; Prithvi-300M's grid is the study's, 0.99.8). Landslide4Sense has no dates or coordinates, so the time and location embeddings stay unused (as in the study).
**a**: every other encoder minus Prithvi-600M-TL, same two-level bootstrap as step 4. **b**: two checks at all training
data, seed 0: Prithvi-600M-TL here against the study's own 600M-TL run (0.99.8; the version effect for this model), and
Prithvi-600M-TL against Prithvi-300M both in 1.2.11 (the size effect without any version difference).

![Step 4b · Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference](/assets/portfolio/tutorials/foundation-models--landslide-mapping-03.webp){: loading="lazy"}

|  | model | fraction | minus_prithvi600 | lo | hi | p | n_seeds | label |
|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.05 | 0.0276 | -0.0532 | 0.1082 | 0.546 | 3 | Prithvi-300M |
| 1 | prithvi_eo_v2_300 | 0.10 | 0.0007 | -0.0417 | 0.0449 | 0.993 | 3 | Prithvi-300M |
| 2 | prithvi_eo_v2_300 | 0.25 | 0.0142 | -0.0147 | 0.0433 | 0.357 | 3 | Prithvi-300M |
| 3 | prithvi_eo_v2_300 | 1.00 | 0.0175 | -0.0247 | 0.0685 | 0.454 | 3 | Prithvi-300M |
| 4 | terramind_v1_large | 0.05 | 0.0616 | 0.0080 | 0.1227 | 0.018 | 3 | TerraMind-L |
| 5 | terramind_v1_large | 0.10 | 0.0406 | -0.0080 | 0.0920 | 0.108 | 3 | TerraMind-L |
| 6 | terramind_v1_large | 0.25 | 0.0305 | -0.0110 | 0.0728 | 0.156 | 3 | TerraMind-L |
| 7 | terramind_v1_large | 1.00 | 0.0471 | -0.0086 | 0.0986 | 0.086 | 3 | TerraMind-L |
| 8 | dofa_large | 0.05 | -0.0607 | -0.1314 | 0.0057 | 0.074 | 3 | DOFA-L |
| 9 | dofa_large | 0.10 | -0.0447 | -0.1067 | 0.0175 | 0.154 | 3 | DOFA-L |
| 10 | dofa_large | 0.25 | -0.0359 | -0.0789 | 0.0106 | 0.115 | 3 | DOFA-L |
| 11 | dofa_large | 1.00 | -0.0261 | -0.0724 | 0.0207 | 0.241 | 3 | DOFA-L |

|  | check | first | second | difference | lo | hi | p |
|---|---|---|---|---|---|---|---|
| 0 | 600M-TL: 1.2.11 (here) minus 0.99.8 (study) | 0.4213 | 0.4274 | 0.0060 | -0.0083 | 0.0198 | 0.438 |
| 1 | 1.2.11: 600M-TL minus 300M | 0.4163 | 0.4274 | 0.0111 | -0.0120 | 0.0365 | 0.402 |

<!-- interpretation 4b -->
**Interpretation.** Doubling the encoder does not help here: Prithvi-300M and 600M-TL cannot be told apart at any share of labels, and with all tiles the
smaller model is nominally ahead (+0.018 [-0.025, +0.069]). The time and location embeddings, one of the larger model's
additions, have nothing to work with because Landslide4Sense carries no dates or coordinates. TerraMind-L is reliably above
600M-TL only at 5 % (+0.062 [+0.008, +0.123]).

## Step 4c · A newer encoder: OlmoEarth-v1-Large

OlmoEarth-v1-Large (Ai2; 308 M encoder parameters, so also size-matched) was added after the main comparison. It learned from Sentinel-1,
Sentinel-2, Landsat and map layers by predicting hidden parts of the data in feature space. Data, training subsets, seeds, decoder, loss, training
length and scoring are those of the other models; the learning rate was chosen from the same two candidates on validation (seed 0). The encoder needs these **adaptations**:

* tiles stay at 128 x 128 px with 8 px patches (16 x 16 positions); the other encoders see the tile enlarged to 224 px (14 x 14 positions, 16 x 16 for Prithvi-600M-TL);
* 11 Sentinel-2 bands; B8 also stands in for the missing B8A, and the cirrus band is left out;
* Landslide4Sense has no dates, so every tile gets the same one (15 June 2020);
* the tokens of its three band groups are averaged at each position before the decoder.

**a**: test score against the share of training data. **b**: OlmoEarth-L minus each other encoder, two-level bootstrap as in step 4.

![Step 4c · A newer encoder: OlmoEarth-v1-Large](/assets/portfolio/tutorials/foundation-models--landslide-mapping-04.webp){: loading="lazy"}

|  | model | fraction | mean | sd | n | seeds | precision | recall |
|---|---|---|---|---|---|---|---|---|
| 0 | olmoearth_v1_large | 0.05 | 0.3333 | 0.0384 | 3 | [0.3357, 0.2938, 0.3704] | 0.5285 | 0.4817 |
| 1 | olmoearth_v1_large | 0.10 | 0.3694 | 0.0409 | 3 | [0.3243, 0.404, 0.38] | 0.5394 | 0.5475 |
| 2 | olmoearth_v1_large | 0.25 | 0.3862 | 0.0134 | 3 | [0.3832, 0.4008, 0.3746] | 0.5328 | 0.5886 |
| 3 | olmoearth_v1_large | 1.00 | 0.4343 | 0.0154 | 3 | [0.4463, 0.4396, 0.4169] | 0.5988 | 0.6152 |

|  | model | reference | fraction | olmoearth_minus_reference | lo | hi | p |
|---|---|---|---|---|---|---|---|
| 0 | olmoearth_v1_large | Prithvi-300M | 0.05 | 0.0211 | -0.0450 | 0.0934 | 0.610 |
| 1 | olmoearth_v1_large | TerraMind-L | 0.05 | -0.0128 | -0.0559 | 0.0313 | 0.573 |
| 2 | olmoearth_v1_large | DOFA-L | 0.05 | 0.1094 | 0.0520 | 0.1732 | 0.000 |
| 3 | olmoearth_v1_large | Prithvi-600M-TL | 0.05 | 0.0487 | -0.0159 | 0.1160 | 0.161 |
| 4 | olmoearth_v1_large | Prithvi-300M | 0.10 | 0.0401 | -0.0047 | 0.0855 | 0.071 |
| 5 | olmoearth_v1_large | TerraMind-L | 0.10 | 0.0002 | -0.0459 | 0.0450 | 0.992 |
| 6 | olmoearth_v1_large | DOFA-L | 0.10 | 0.0855 | 0.0286 | 0.1460 | 0.001 |
| 7 | olmoearth_v1_large | Prithvi-600M-TL | 0.10 | 0.0408 | -0.0159 | 0.1052 | 0.187 |
| 8 | olmoearth_v1_large | Prithvi-300M | 0.25 | 0.0102 | -0.0143 | 0.0369 | 0.441 |
| 9 | olmoearth_v1_large | TerraMind-L | 0.25 | -0.0061 | -0.0347 | 0.0288 | 0.705 |
| 10 | olmoearth_v1_large | DOFA-L | 0.25 | 0.0603 | 0.0220 | 0.0993 | 0.002 |
| 11 | olmoearth_v1_large | Prithvi-600M-TL | 0.25 | 0.0244 | -0.0064 | 0.0568 | 0.131 |
| 12 | olmoearth_v1_large | Prithvi-300M | 1.00 | 0.0262 | -0.0111 | 0.0607 | 0.161 |
| 13 | olmoearth_v1_large | TerraMind-L | 1.00 | -0.0034 | -0.0416 | 0.0351 | 0.886 |
| 14 | olmoearth_v1_large | DOFA-L | 1.00 | 0.0698 | 0.0444 | 0.0973 | 0.000 |
| 15 | olmoearth_v1_large | Prithvi-600M-TL | 1.00 | 0.0437 | -0.0037 | 0.0904 | 0.076 |

<!-- interpretation 4c -->
**Interpretation.** **OlmoEarth-L performs like TerraMind-L.** It reaches 0.434 with all tiles, and its distance to TerraMind-L is at most
0.013 at any share of labels, never reliable. It is above Prithvi-300M at all four shares (+0.021, +0.040, +0.010, +0.026),
but no single difference is reliable. It is reliably above DOFA-L under the shared recipe, a gap that partly reflects DOFA-L's recipe and not only its encoder (see step 4).
With all tiles it finds more of the landslide area than Prithvi-300M (recall 0.62 against 0.54) at about the same precision
(0.60 against 0.63); these two were not tested. Because input size, patch size and bands had to differ, the result describes OlmoEarth-L
as it can be used on these tiles, not its weights alone.

## Step 5 · Encoder or bands? The 6-band control

TerraMind and DOFA got all 12 Sentinel-2 bands, Prithvi only six. TerraMind-L and DOFA-L were also trained with
Prithvi's six bands (all training data, seeds 0-2, the learning rate chosen for the 12-band model). Two differences are
tested with the two-level bootstrap (seeds and test tiles): 6-band minus own-bands model, which is what the six extra bands
are worth to that encoder; and 6-band model minus Prithvi-300M, which compares the encoders on identical input.

![Encoder or bands? The 6-band control](/assets/portfolio/tutorials/foundation-models--landslide-mapping-05.webp){: loading="lazy"}

|  | model | own bands (12) | Prithvi's 6 bands | 6 minus 12 | lo | hi | p | 6 minus Prithvi | lo_prithvi | hi_prithvi | p_prithvi | n_seeds |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | terramind_v1_large | 0.4377 | 0.4202 | -0.0174 | -0.0651 | 0.0249 | 0.437 | 0.0121 | -0.0153 | 0.0407 | 0.409 | 3 |
| 1 | dofa_large | 0.3645 | 0.3680 | 0.0035 | -0.0172 | 0.0239 | 0.690 | -0.0401 | -0.0688 | -0.0129 | 0.004 | 3 |

<!-- interpretation 5 -->
**Interpretation.** The six extra bands are not shown to matter. Taking them away changes TerraMind-L by -0.017 [-0.065, +0.025] and DOFA-L by +0.003 [-0.017, +0.024],
neither reliable. On identical input TerraMind-L is still nominally above Prithvi-300M (+0.012 [-0.015, +0.041], not reliable), but less than
half as far as with 12 bands, so part of its edge may come from the bands. DOFA-L stays reliably below Prithvi on the same six bands
(-0.040 [-0.069, -0.013]): under this recipe its deficit is not an input problem. The intervals are about ±0.02 to ±0.05
wide, so an effect of a few hundredths could be missed.

## Step 6 · Frozen encoders: how good are the pretrained features before fine-tuning?

Each encoder was frozen and only the UperNet decoder and head were trained (all training data, seeds 0-2, learning rate
chosen on validation, seed 0, from the same two candidates). All frozen runs, both Prithvi models included, were made here in
TerraTorch 1.2.11; Prithvi-300M's fine-tuned runs are the study's (0.99.8, see step 2 for the version effect).
Two differences are tested with the two-level bootstrap: frozen minus fine-tuned, and frozen encoder minus frozen Prithvi-300M.
The share of the fine-tuned score that the frozen encoder keeps says how much of the task the pretraining already solved.

![Frozen encoders: how good are the pretrained features before fine-tuning?](/assets/portfolio/tutorials/foundation-models--landslide-mapping-06.webp){: loading="lazy"}

|  | model | lr | frozen | fine-tuned | kept_% | frozen_minus_ft | lo | hi | n_seeds | frozen_minus_prithvi | lo_prithvi | hi_prithvi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.0001 | 0.3772 | 0.4081 | 92.4184 | -0.0309 | -0.0606 | -0.0026 | 3 | NaN | NaN | NaN |
| 1 | terramind_v1_large | 0.0001 | 0.3904 | 0.4377 | 89.2003 | -0.0473 | -0.0895 | -0.0100 | 3 | 0.0132 | -0.0149 | 0.0407 |
| 2 | dofa_large | 0.0010 | 0.3631 | 0.3645 | 99.6181 | -0.0014 | -0.0382 | 0.0410 | 3 | -0.0141 | -0.0575 | 0.0388 |
| 3 | prithvi_eo_v2_600_tl | 0.0010 | 0.3911 | 0.3906 | 100.1436 | 0.0006 | -0.0440 | 0.0428 | 3 | 0.0140 | -0.0132 | 0.0412 |

<!-- interpretation 6 -->
**Interpretation.** **The pretrained features are about equally good here**: all four frozen encoders lie between 0.363 and 0.391, and none differs reliably
from frozen Prithvi-300M. Fine-tuning reliably helps Prithvi-300M (+0.031) and TerraMind-L (+0.047). DOFA-L and Prithvi-600M-TL gain nothing from it
at the shared recipe: they "keep 100 %" not because their features are perfect but because fine-tuning failed to improve them. The tuning notebook supports this
reading: with another recipe both reach a higher fine-tuned score (reliably so for DOFA-L).

## Step 7 · How the errors differ: precision and recall

Landslide IoU mixes two kinds of error. Precision: of the pixels called landslide, the share that are; recall: of the
real landslide pixels, the share found. Pooled over the test tiles, mean of three seeds (single seeds as small dots).

![How the errors differ: precision and recall](/assets/portfolio/tutorials/foundation-models--landslide-mapping-07.webp){: loading="lazy"}

| model | precision | recall | F1 |
|---|---|---|---|
| DOFA-L | 0.565 | 0.511 | 0.534 |
| Prithvi-300M | 0.630 | 0.537 | 0.580 |
| Prithvi-600M-TL | 0.585 | 0.582 | 0.561 |
| TerraMind-L | 0.581 | 0.645 | 0.608 |

<!-- interpretation 7 -->
**Interpretation.** The models make different mistakes. TerraMind-L finds more of the landslide area (recall 0.65 against 0.54 for Prithvi-300M)
but raises more false alarms (precision 0.58 against 0.63). For a first rapid screening, where a miss costs more
than a check, that favours TerraMind-L; where every flagged slope means a field visit, Prithvi-300M is the more careful choice. This trade-off also depends on
the 0.5 threshold and on the seed: one 600M-TL seed reaches recall 0.74 at precision 0.42, the other two
stay near 0.52 and 0.49. The differences in recall and precision were not tested for reliability.

## Step 8 · Cost

Encoder size, training time per epoch and peak GPU memory (measured on one NVIDIA A100 80 GB during the
all-data seed-0 run; Prithvi-300M from its TerraTorch 1.2.11 re-run, so all of them ran in the same software), and test-time
speed (seconds per test item, including reading and resizing).

| model | encoder (M parameters) | whole model (M) | s / training epoch | peak GPU memory, training (GB) | ms / test item | best epoch |
|---|---|---|---|---|---|---|
| Prithvi-300M | 303.89 | 319.34 | 71.83 | 9.47 | 102.37 | 22 |
| TerraMind-L | 305.14 | 320.59 | 46.16 | 10.08 | 23.09 | 10 |
| DOFA-L | 337.15 | 352.60 | 44.15 | 10.05 | 15.94 | 5 |
| Prithvi-600M-TL | 631.19 | 650.26 | 103.72 | 19.22 | 52.49 | 16 |

<!-- interpretation 8 -->
**Interpretation.** At equal size TerraMind-L and DOFA-L train an epoch in 46 and 44 s against 72 s for Prithvi-300M, with
about the same memory. Prithvi-600M-TL takes 104 s and twice the memory without a better score on this task. Treat the test
speed as indicative: it includes reading files, so it also reflects how busy the disk was (Prithvi-300M's
102 ms is slower than the twice-as-large 600M-TL's 52 ms, which model size cannot explain).

## Step 9 · What the maps look like

Four test items picked by a fixed rule (not the best ones): items with a typical amount of the target, at the 20th,
40th, 60th and 80th percentile of the mean score on the item of Prithvi-300M, TerraMind-L and DOFA-L (the rule was fixed
before Prithvi-600M-TL was added, which is shown as a fourth map). Seed-0 models trained on all data;
Prithvi from its TerraTorch 1.2.11 run (whose predictions are saved).

![What the maps look like](/assets/portfolio/tutorials/foundation-models--landslide-mapping-08.webp){: loading="lazy"}

<!-- interpretation 9 -->
**Interpretation.** Most large, compact scars are found (DOFA-L in tile 269 is the exception, where it misses most of them); the errors sit in three places. **Outlines**: most black shapes have a red or blue rim,
partly because the encoder sees 14-16 px patches of an image enlarged from 128 to 224 px. **Small or thin slides** are often missed (tiles 695 and 530).
**Look-alikes**: in tile 435 parts of the bright linear strip, probably a river bed, are marked as landslide, most by TerraMind-L and DOFA-L;
bare ground of this kind resembles fresh scars in these bands. The ranking changes from tile to tile, so
four tiles illustrate the kinds of error; they do not rank the models.

## Findings

1. **TerraMind-L scores highest but is not reliably better than Prithvi-300M; DOFA-L is reliably worse under the shared recipe.** With all
   training tiles the landslide IoU is TerraMind-L 0.438, Prithvi-300M 0.408, DOFA-L 0.364 (mean of three
   seeds). TerraMind-L − Prithvi is +0.030 [-0.019, +0.076] with
   all tiles and is above zero only at 10 % (+0.040 [+0.016, +0.062]);
   one fraction of four, so this should be read with care. DOFA-L is below Prithvi at every fraction, from
   -0.044 to -0.088. **This deficit belongs to the recipe:** with a recipe tuned for each model (all tiles,
   [recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)) DOFA-L is level with Prithvi (+0.010 [-0.028, +0.052]), and so is TerraMind-L
   (+0.009 [-0.029, +0.048]).
2. **TerraMind-L finds more landslide pixels, Prithvi is the most precise.** Recall / precision with all tiles:
   TerraMind-L 0.65 / 0.58, Prithvi-300M 0.54 /
   0.63, DOFA-L 0.51 / 0.56 (Step 7).
3. **Part of TerraMind-L's edge may be its extra bands.** TerraMind-L is +0.030
   above Prithvi-300M (0.408) with its own 12 bands, but only +0.012 with
   Prithvi's six (0.420). The own-band gain itself is not reliable (TerraMind-L
   +0.017 [-0.025, +0.065], DOFA-L -0.003;
   three seeds). DOFA-L is reliably below Prithvi on the same six bands too (shared recipe).
4. **TerraMind-L's edge comes from fine-tuning.** With frozen encoders TerraMind-L (0.390) and
   Prithvi-300M (0.377) are level; TerraMind-L keeps only 89 % of its
   fine-tuned score, Prithvi 92 %, DOFA-L 100 % (three seeds).
   DOFA-L's high share means that fine-tuning did not help it with this recipe.
5. **Cost.** Same size, but TerraMind-L and DOFA-L train an epoch in 46 / 44 s against 72 s
   for Prithvi and map a test tile 4-6 × faster.
6. **OlmoEarth-v1-Large, a newer encoder, is level with TerraMind-L** (step 4c): 0.434 with all tiles,
   -0.003 [-0.042, +0.035] against TerraMind-L and +0.026 [-0.011, +0.061] against
   Prithvi-300M; no difference to either is reliable at any label fraction. It needed other input and patch sizes than the rest.

**Caveats.** Landslides cover about 2 % of the test pixels, so the intervals are wide and seeds differ a lot (two seeds
of the study's Prithvi differ by up to 0.12). The shared recipe suits the models unequally (point 1); with
fewer labels no recipe was tuned. TerraMind and DOFA receive all 12 Sentinel-2 bands of Landslide4Sense as L1C; slope and elevation are used by no
model.

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as a second reference (Step 4b)

1. **On landslides the largest Prithvi is no better than Prithvi-300M.** With all tiles it scores 0.391
   landslide IoU against 0.408; its seeds spread from 0.362
   to 0.427. At 5 / 10 / 25 / 100 % of the tiles it is at
   0.285 / 0.329 / 0.362 / 0.391 (300M: 0.312 / 0.329 / 0.376 / 0.408),
   and none of the four 600M-TL − 300M differences is reliable, nor is it with a recipe tuned for each model. In the same TerraTorch version (seed 0) the gap is
   +0.011 [-0.012, +0.037], also not reliable.
2. **TerraMind-L stays ahead.** It is above 600M-TL at every fraction (+0.062, +0.041, +0.030, +0.047),
   reliably only with 5 % of the tiles. DOFA-L is below 600M-TL at every fraction, but not reliably
   (-0.061, -0.045, -0.036, -0.026).
3. **Different errors.** 600M-TL finds more landslide pixels than 300M (recall 0.58 vs
   0.54) with more false alarms (precision 0.59 vs 0.63).
4. **Its time and location embeddings are unused here** (Landslide4Sense has neither), so on this task it is simply a
   bigger ViT with 14 px patches; on 128 px tiles resized to 224 px, the smaller patches give no measurable gain.
   The software version does not matter for it either (+0.006 [-0.008, +0.020]).
{% endraw %}

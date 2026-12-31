---
layout: tutorial
title: "Crop-type mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA"
permalink: /geoai/foundation-models/crop-mapping/
description: "Map 13 crop and land-cover classes with Prithvi-300M, TerraMind-L and DOFA-L, and use a date-by-date Prithvi control to find where the difference comes from."
track: foundation-models
number: 3
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/crop_foundation_model_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--crop-mapping-01.webp
minutes: 20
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
| *Prithvi-EO-2.0-600M-TL* (second reference) | 631.2 M | as Prithvi-300M, ViT-H with 14 px patches, plus time and location embeddings | all three together, with the acquisition dates and chip location (as in the study) |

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
0.99.8); a re-run in TerraTorch 1.2.11 checks the version (step 2). **Prithvi-EO-2.0-600M-TL**, the largest Prithvi, is
added as a second reference (step 4b): trained here in TerraTorch 1.2.11 with the study's recipe and learning rate,
blocks 8, 16, 24, 32 of 32 to the decoder, the same training subsets and seeds. Intervals: 95 % bootstrap over test chips (and seeds).

<!-- methods -->
## Methods

**Design.** The comparison changes one thing, the pretrained encoder (with the input bands it was built for), and keeps
the data, decoder, loss, training length, augmentation and scoring the same. A score difference can then be put down to
the encoder and its inputs. The controls below split that further.

**From image to map.** The encoder cuts the image into patches and turns each into a vector of numbers (a token). The
tokens after four depths of the encoder are laid back out as four coarse feature maps. The UperNet decoder merges them and
upsamples to a class score per pixel. Encoder and decoder are trained together ("fine-tuning"), except in the
frozen-encoder test, where only the decoder and head learn.

**Training and choices.** 50 epochs, cross-entropy with class weights (rare crops count more), AdamW. The best epoch and the learning rate are chosen on the validation set. The
test set is used only for the scores reported here.

**Fewer labels.** Models are also trained on 5, 10 and 25 % of the training chips. A small subset is repeated until an epoch
is as long as with all data, so every run makes the same number of training steps and only the variety of labels changes.

**Score.** IoU = TP / (TP + FP + FN): the overlap of predicted and reference pixels divided by their union. TP are pixels
found, FP false alarms, FN misses. Counts are summed over all 771 test chips before dividing, so large targets weigh more
than small ones. mIoU is the plain average of the IoU of the 13 classes.

**Uncertainty.** Two things vary: the random seed (initial decoder weights, data order, training subset) and which test
chips happen to be in the test set. The *two-level bootstrap* redraws both 2,000 times, with replacement: seeds separately for each model,
test chips jointly for both models, because both are scored on the same ones. The 95 % interval is the middle 95 %
of the redrawn differences. Where only one seed exists, only test chips are redrawn (*paired bootstrap*), and the interval is
too narrow because it ignores seed variation.

**How to read "reliable".** A difference is called reliable when its 95 % interval excludes zero. With three seeds the seed part of the interval is
rough, and the intervals are not corrected for the number of comparisons: one isolated reliable result among
many can be chance, a consistent pattern is stronger evidence. "Not reliable" means not shown, not "equal".

## Step 1 · Learning rate of each new model

Each new model (and the frozen-encoder version of all four models) was trained once at each candidate learning rate on all training data
(seed 0). The rate with the higher validation score is used for all its other runs; the test set plays no part.

| model | validation, lr 2e-04 | validation, lr 1e-03 | chosen |
|---|---|---|---|
| TerraMind-L | 0.4995 | 0.4446 | 2e-04 |
| DOFA-L | 0.4869 | 0.4367 | 2e-04 |
| Prithvi-300M frozen | 0.4801 | 0.4795 | 2e-04 |
| TerraMind-L frozen | 0.4541 | 0.4476 | 2e-04 |
| DOFA-L frozen | 0.4281 | 0.4304 | 1e-03 |
| Prithvi-600M-TL frozen | 0.4963 | 0.4947 | 2e-04 |

<!-- interpretation 1 -->
**Interpretation.** Both fine-tuned models clearly prefer the lower rate, the same one Prithvi uses: at 1e-3 they lose about 0.05 validation mIoU.
A likely reason is that large steps damage the pretrained weights. With a frozen encoder there are no such weights to damage, and the
two rates score almost the same.

## Step 2 · Does the TerraTorch version change Prithvi's score?

Prithvi-300M was trained again in TerraTorch 1.2.11 with the same data, recipe and seed number as the study's run
(0.99.8). The two versions draw different random numbers, so the two runs differ at least as much as two seeds do. The
test: is the version gap larger than the gaps between seeds of the study's own Prithvi runs?

|  | TerraTorch 0.99.8 (study) | TerraTorch 1.2.11 (here) | difference | lo | hi | p | seed_gap_median | seed_gap_max | n_seed_pairs | within_seed_range |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0.5105 | 0.5172 | 0.0067 | 0.005 | 0.0083 | 0.0 | 0.0044 | 0.0148 | 12 | True |

<!-- interpretation 2 -->
**Interpretation.** Prithvi scores +0.007 [+0.005, +0.008] higher in the newer software. The interval excludes zero, but it redraws only test chips for one pair of runs,
and the gap is within the range between seeds (up to 0.015). It cannot be decided from one pair whether this is software or chance. If it is
software, it helps TerraMind-L and DOFA-L, which were trained in the newer version, so Prithvi's lead below is if anything understated.

## Step 3 · All training data: which encoder maps best?

Each dot is the mean of three seeds, the bar its 95 % interval (resampling seeds and test items); the open circles are
the single seeds.

![All training data: which encoder maps best?](/assets/portfolio/tutorials/foundation-models--crop-mapping-01.webp){: loading="lazy"}

<!-- interpretation 3 -->
**Interpretation.** Prithvi-600M-TL scores highest (0.522), then Prithvi-300M (0.508), TerraMind-L (0.502) and DOFA-L (0.491). The whole
field spans only 0.031 mIoU, so the choice of encoder is worth a few hundredths. The bars overlap because they include
chip-to-chip variation shared by all models; the paired differences in Step 4 are the proper test. Seeds agree
closely for most models, but Prithvi-600M-TL varies more (one seed at 0.505), so its lead with all data is less certain.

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
| 8 | prithvi_eo_v2_600_tl | 0.05 | 0.0245 | 0.0150 | 0.0332 | 0.000 | 3 | Prithvi-600M-TL |
| 9 | prithvi_eo_v2_600_tl | 0.10 | 0.0280 | 0.0211 | 0.0342 | 0.000 | 3 | Prithvi-600M-TL |
| 10 | prithvi_eo_v2_600_tl | 0.25 | 0.0253 | 0.0190 | 0.0326 | 0.000 | 3 | Prithvi-600M-TL |
| 11 | prithvi_eo_v2_600_tl | 1.00 | 0.0141 | -0.0004 | 0.0256 | 0.053 | 3 | Prithvi-600M-TL |

<!-- interpretation 4 -->
**Interpretation.** **Prithvi-300M is reliably ahead of both size-matched models at every share of labels, and the lead grows as labels get scarce**: over TerraMind-L from
0.006 with all chips to 0.022 with 5 %, over DOFA-L from 0.017 to 0.043. This is what one expects if its
pretrained features already suit this kind of image, since with few labels the model leans more on them. For scale, going from 5 to
100 % of the labels gives Prithvi-300M +0.103: more labels matter far more than the choice between these encoders.
The recipe does not explain it: with all chips and a recipe tuned for each model the lead grows (TerraMind-L -0.019 [-0.021, -0.017],
see [recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)). One caution: the images are HLS, the source Prithvi was pretrained on, so this is partly a home advantage.

## Step 4b · Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference

Prithvi-EO-2.0-600M-TL (ViT-H, 631 M encoder parameters, 14 px patches, pretrained with time and location embeddings)
was trained here with the study's recipe and learning rate, on the same training subsets and seeds, in TerraTorch 1.2.11
(like TerraMind-L and DOFA-L; Prithvi-300M's grid is the study's, 0.99.8). On the crop data it gets the acquisition dates and the chip location, as in the study; Landslide4Sense has neither.
**a**: every other encoder minus Prithvi-600M-TL, same two-level bootstrap as step 4. **b**: two checks at all training
data, seed 0: Prithvi-600M-TL here against the study's own 600M-TL run (0.99.8; the version effect for this model), and
Prithvi-600M-TL against Prithvi-300M both in 1.2.11 (the size effect without any version difference).

![Step 4b · Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference](/assets/portfolio/tutorials/foundation-models--crop-mapping-03.webp){: loading="lazy"}

|  | model | fraction | minus_prithvi600 | lo | hi | p | n_seeds | label |
|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.05 | -0.0245 | -0.0336 | -0.0149 | 0.000 | 3 | Prithvi-300M |
| 1 | prithvi_eo_v2_300 | 0.10 | -0.0280 | -0.0345 | -0.0212 | 0.000 | 3 | Prithvi-300M |
| 2 | prithvi_eo_v2_300 | 0.25 | -0.0253 | -0.0325 | -0.0191 | 0.000 | 3 | Prithvi-300M |
| 3 | prithvi_eo_v2_300 | 1.00 | -0.0141 | -0.0257 | 0.0021 | 0.070 | 3 | Prithvi-300M |
| 4 | terramind_v1_large | 0.05 | -0.0462 | -0.0538 | -0.0395 | 0.000 | 3 | TerraMind-L |
| 5 | terramind_v1_large | 0.10 | -0.0454 | -0.0507 | -0.0399 | 0.000 | 3 | TerraMind-L |
| 6 | terramind_v1_large | 0.25 | -0.0363 | -0.0431 | -0.0299 | 0.000 | 3 | TerraMind-L |
| 7 | terramind_v1_large | 1.00 | -0.0202 | -0.0307 | -0.0036 | 0.002 | 3 | TerraMind-L |
| 8 | dofa_large | 0.05 | -0.0675 | -0.0742 | -0.0617 | 0.000 | 3 | DOFA-L |
| 9 | dofa_large | 0.10 | -0.0605 | -0.0665 | -0.0538 | 0.000 | 3 | DOFA-L |
| 10 | dofa_large | 0.25 | -0.0500 | -0.0571 | -0.0433 | 0.000 | 3 | DOFA-L |
| 11 | dofa_large | 1.00 | -0.0306 | -0.0424 | -0.0137 | 0.000 | 3 | DOFA-L |

|  | check | first | second | difference | lo | hi | p |
|---|---|---|---|---|---|---|---|
| 0 | 600M-TL: 1.2.11 (here) minus 0.99.8 (study) | 0.5248 | 0.5323 | 0.0075 | 0.0057 | 0.0092 | 0.0 |
| 1 | 1.2.11: 600M-TL minus 300M | 0.5172 | 0.5323 | 0.0151 | 0.0129 | 0.0172 | 0.0 |

<!-- interpretation 4b -->
**Interpretation.** The largest Prithvi is reliably better than Prithvi-300M with 5 to 25 % of the labels (by 0.025 to 0.028) and
nominally better with all of them (by 0.014, not reliable). TerraMind-L and DOFA-L are reliably below it throughout. Two things change together
here, the encoder's size and the acquisition dates and location it receives, so this test cannot say which of them helps.

## Step 5 · Encoder or time handling? The per-date Prithvi control

Prithvi-300M was also run exactly like TerraMind and DOFA: each date encoded alone, the three feature maps stacked
(three seeds, all training data). Normal Prithvi minus per-date Prithvi is what Prithvi's joint space-time attention
adds; per-date Prithvi against TerraMind and DOFA compares the encoders with the time handling held equal.

![Encoder or time handling? The per-date Prithvi control](/assets/portfolio/tutorials/foundation-models--crop-mapping-04.webp){: loading="lazy"}

|  | comparison | difference | lo | hi | p |
|---|---|---|---|---|---|
| 0 | joint space-time attention (normal - per date) | -0.0014 | -0.0053 | 0.0019 | 0.468 |
| 1 | TerraMind-L - Prithvi per date | -0.0076 | -0.0093 | -0.0059 | 0.000 |
| 2 | DOFA-L - Prithvi per date | -0.0180 | -0.0225 | -0.0134 | 0.000 |

<!-- interpretation 5 -->
**Interpretation.** Encoding the three dates together instead of one by one changes Prithvi's score by -0.001 [-0.005, +0.002]: no measurable gain. Prithvi's lead therefore does not
come from its joint space-time attention. With the time handling made equal, TerraMind-L (-0.008) and DOFA-L (-0.018) are still reliably
below Prithvi, so the difference lies in the encoder weights, that is in what they learned in pretraining. The result holds for three dates; longer
series, where attention over time has more to use, were not tested.

## Step 6 · Frozen encoders: how good are the pretrained features before fine-tuning?

Each encoder was frozen and only the UperNet decoder and head were trained (all training data, seeds 0-2, learning rate
chosen on validation, seed 0, from the same two candidates). All frozen runs, both Prithvi models included, were made here in
TerraTorch 1.2.11; Prithvi-300M's fine-tuned runs are the study's (0.99.8, see step 2 for the version effect).
Two differences are tested with the two-level bootstrap: frozen minus fine-tuned, and frozen encoder minus frozen Prithvi-300M.
The share of the fine-tuned score that the frozen encoder keeps says how much of the task the pretraining already solved.

![Frozen encoders: how good are the pretrained features before fine-tuning?](/assets/portfolio/tutorials/foundation-models--crop-mapping-05.webp){: loading="lazy"}

|  | model | lr | frozen | fine-tuned | kept_% | frozen_minus_ft | lo | hi | n_seeds | frozen_minus_prithvi | lo_prithvi | hi_prithvi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | prithvi_eo_v2_300 | 0.0002 | 0.4797 | 0.5080 | 94.4126 | -0.0284 | -0.0322 | -0.0242 | 3 | NaN | NaN | NaN |
| 1 | terramind_v1_large | 0.0002 | 0.4555 | 0.5019 | 90.7640 | -0.0464 | -0.0497 | -0.0430 | 3 | -0.0241 | -0.0276 | -0.0209 |
| 2 | dofa_large | 0.0010 | 0.4299 | 0.4915 | 87.4665 | -0.0616 | -0.0671 | -0.0560 | 3 | -0.0498 | -0.0533 | -0.0465 |
| 3 | prithvi_eo_v2_600_tl | 0.0002 | 0.4973 | 0.5221 | 95.2589 | -0.0248 | -0.0357 | -0.0081 | 3 | 0.0177 | 0.0156 | 0.0202 |

<!-- interpretation 6 -->
**Interpretation.** **The ranking is already there before fine-tuning, and wider.** Frozen Prithvi-300M scores 0.480; frozen TerraMind-L is -0.024
[-0.028, -0.021] and frozen DOFA-L -0.050 [-0.053, -0.046] from it, more than twice the
fine-tuned gaps. Frozen Prithvi-600M-TL is best (+0.018, reliable). Fine-tuning helps every model reliably and helps the weaker starters most, so it closes part
of the gap but not all. Prithvi's lead on crops therefore comes from what its pretraining taught it, which fits its being pretrained on HLS, the kind of image used here.

## Step 7 · Which crops does each encoder get right?

IoU of each class, pooled over the test chips and averaged over three seeds (all training data). Classes are sorted by
Prithvi-300M's IoU; the share of test pixels of each class is given in brackets.

![Which crops does each encoder get right?](/assets/portfolio/tutorials/foundation-models--crop-mapping-06.webp){: loading="lazy"}

|  | Prithvi-300M | TerraMind-L | DOFA-L | Prithvi-600M-TL | test pixels % |
|---|---|---|---|---|---|
| Natural Vegetation | 0.498 | 0.480 | 0.470 | 0.507 | 18.940 |
| Forest | 0.515 | 0.514 | 0.498 | 0.529 | 11.843 |
| Corn | 0.655 | 0.649 | 0.638 | 0.666 | 14.683 |
| Soybeans | 0.620 | 0.615 | 0.600 | 0.629 | 12.330 |
| Wetlands | 0.479 | 0.481 | 0.468 | 0.485 | 9.345 |
| Developed / Barren | 0.438 | 0.425 | 0.424 | 0.437 | 8.260 |
| Open Water | 0.670 | 0.683 | 0.675 | 0.697 | 2.467 |
| Winter Wheat | 0.584 | 0.578 | 0.563 | 0.593 | 4.948 |
| Alfalfa | 0.395 | 0.384 | 0.371 | 0.421 | 3.480 |
| Fallow / Idle Cropland | 0.397 | 0.413 | 0.411 | 0.427 | 3.206 |
| Cotton | 0.452 | 0.428 | 0.420 | 0.459 | 2.388 |
| Sorghum | 0.437 | 0.420 | 0.409 | 0.459 | 2.262 |
| Other | 0.466 | 0.456 | 0.444 | 0.479 | 5.848 |

<!-- interpretation 7 -->
**Interpretation.** Among the size-matched models Prithvi-300M is best on 10 of 13 classes, so its lead is broad and not the work of one class; the exceptions are Wetlands, Open Water, Fallow / Idle Cropland.
The classes differ far more than the models: Prithvi-300M reaches 0.67 on open water but 0.40 on alfalfa. Common summer crops do well (corn 0.65, soybeans 0.62);
the weak classes are mostly rare or mixed (alfalfa, fallow land, sorghum, developed / barren). mIoU gives every class equal weight, so rare classes
influence it more than their area suggests. The reference is itself a USDA satellite-based map with errors, which caps the score any model can reach.

## Step 8 · Cost

Encoder size, training time per epoch and peak GPU memory (measured on one NVIDIA A100 80 GB during the
all-data seed-0 run; Prithvi-300M from its TerraTorch 1.2.11 re-run, so all of them ran in the same software), and test-time
speed (seconds per test item, including reading and resizing).

| model | encoder (M parameters) | whole model (M) | s / training epoch | peak GPU memory, training (GB) | ms / test item | best epoch |
|---|---|---|---|---|---|---|
| Prithvi-300M | 303.89 | 364.46 | 78.25 | 16.41 | 18.49 | 42 |
| TerraMind-L | 303.56 | 364.14 | 59.14 | 18.60 | 10.58 | 44 |
| DOFA-L | 337.15 | 397.72 | 53.41 | 16.97 | 15.24 | 44 |
| Prithvi-600M-TL | 631.19 | 718.55 | 126.21 | 33.54 | 26.81 | 38 |

<!-- interpretation 8 -->
**Interpretation.** TerraMind-L and DOFA-L train faster than Prithvi-300M (59 and 53 against 78 s per epoch) at similar memory. The three dates are not the
reason: the same gap appears with single-date landslide images, and Prithvi run date by date takes even longer (124 s). Joint attention over the
dates is thus the cheaper way to run Prithvi here, at the same score (Step 5). Prithvi-600M-TL needs 126 s and 34 GB.

## Step 9 · What the maps look like

Four test items picked by a fixed rule (not the best ones): items with a typical amount of the target, at the 20th,
40th, 60th and 80th percentile of the mean score on the item of Prithvi-300M, TerraMind-L and DOFA-L (the rule was fixed
before Prithvi-600M-TL was added, which is shown as a fourth map). Seed-0 models trained on all data;
Prithvi from its TerraTorch 1.2.11 run (whose predictions are saved).

![What the maps look like](/assets/portfolio/tutorials/foundation-models--crop-mapping-07.webp){: loading="lazy"}

<!-- interpretation 9 -->
**Interpretation.** The four maps in each row look much alike, which fits the small score gaps: fields are placed correctly and most differences are single fields given
another crop. All models draw smooth, solid fields where the reference is speckled (chips 210_277 and 148_491), so part of the counted error is probably
label noise and not wrong mapping. Typical real errors: the pink alfalfa field near the top left of chip 228_323 is labelled something else by all four models, and in
chip 148_491 wetlands, forest and natural vegetation are mixed up along their edges. The low mIoU per chip is partly an effect of the measure: a class with
a handful of pixels in the chip counts as much as one that fills it.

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
4. **Frozen encoders** keep 94 % (Prithvi-300M), 91 % (TerraMind-L) and
   87 % (DOFA-L) of the fine-tuned score (three seeds): Prithvi's HLS-pretrained features fit this HLS
   task best even before fine-tuning (frozen TerraMind-L -0.024, frozen DOFA-L -0.050 against frozen Prithvi, both reliable).
5. **The lead is not an effect of the recipe.** With a recipe tuned for each model (all chips, [recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)) it grows:
   TerraMind-L -0.019, DOFA-L -0.033 against Prithvi-300M, both reliable.

**Caveats.** The data are HLS (Landsat + Sentinel-2 harmonised, 30 m), Prithvi's own pretraining source; TerraMind
and DOFA receive it as if it were Sentinel-2, which may favour Prithvi. Prithvi's runs come from the study (TerraTorch
0.99.8); its re-run in 1.2.11 scores +0.007 higher, a gap that is reliably above zero but inside the
seed-to-seed range of the study's runs (largest 0.015). If the newer version itself adds this much, it
helps TerraMind-L and DOFA-L (trained in 1.2.11), not Prithvi, so the gaps above are not caused by the version.

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as a second reference (Step 4b)

1. **The largest Prithvi is the best crop mapper here.** With all training chips it reaches 0.522 mIoU
   (seeds [0.5323, 0.5289, 0.5051]), against 0.508 for Prithvi-300M, 0.502 for TerraMind-L and
   0.491 for DOFA-L.
2. **Its lead over Prithvi-300M is clearest with few labels**: +0.025 at 5%, +0.028 at 10%, +0.025 at 25%
   (all reliable). With all chips the gap (+0.014 [-0.000, +0.026])
   is not reliable, because one 600M-TL seed is low; with a recipe tuned for each model it is
   (+0.020 [+0.018, +0.021], [recipe tuning comparison](/geoai/foundation-models/recipe-tuning/)). These gaps compare 600M-TL in TerraTorch 1.2.11 with the study's
   300M runs (0.99.8); the newer version is worth about +0.007 to either Prithvi (step 2 and point 4), well below the
   few-label gaps but about half of the all-data gap.
3. **TerraMind-L and DOFA-L are reliably below 600M-TL at every label fraction** (by
   0.020-0.046 and
   0.031-0.067).
4. **It is the encoder, not the software or the metadata.** The newer TerraTorch adds +0.007 to 600M-TL
   (seed 0, against the study's own run), but in the same version 600M-TL still beats 300M by +0.015
   [+0.013, +0.017]. 600M-TL also gets the dates and the chip location; in the study's run, removing them
   at test time changes its mIoU by only -0.002. It gains in 12 of 13 classes, most in
   Fallow / Idle Cropland (+0.030), Open Water (+0.027), Alfalfa (+0.025).
5. **Cost.** About twice the parameters (631 M encoder) and GPU memory
   (34 vs 16 GB),
   and 1.6× the time
   per epoch (several jobs shared each node, so times are approximate).
{% endraw %}

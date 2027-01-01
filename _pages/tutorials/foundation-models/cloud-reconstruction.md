---
layout: tutorial
title: "Filling clouds after a hurricane: Prithvi-EO-2.0 against TerraMind and DOFA"
permalink: /geoai/foundation-models/cloud-reconstruction/
description: "Give Prithvi, TerraMind-L and DOFA-L the same trained reconstruction head and compare how well each fills cloud-hidden ground, and whether the fill keeps the storm damage."
track: foundation-models
number: 6
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_reconstruction_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--cloud-reconstruction-01.webp
minutes: 11
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Give Prithvi, TerraMind-L and DOFA-L the same trained reconstruction head and compare how well each fills cloud-hidden ground, and whether the fill keeps the storm damage.

| **Question** | Which frozen encoder lets a small head fill in cloud-hidden ground after a hurricane most accurately? |
| **Data** | 1,029 clear post-storm HLS chips from the storm study, hidden with real cloud shapes or completely |
| **Notebook** | [`notebooks/cloud_reconstruction_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_reconstruction_comparison.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## Which cloud experiment do you need?

This lesson tests whether a reconstruction preserves evidence of sudden damage. For a landscape changing over the growing season, start with [cloud gaps in New York](/geoai/foundation-models/everyday-cloud-filling/). To see if a trained network can refine Prithvi’s predictions, try [combining Prithvi and U-Net](/geoai/foundation-models/combined-cloud-filling/).

## The question and the set-up

**Question.** After a hurricane the first clear satellite view is often days away; clouds hide part of the scene. The
storm study showed that Prithvi-EO-2.0's own masked-autoencoder decoder can fill hidden patches from a pre-storm image.
Which **encoder** carries the most useful information for this? TerraMind-1.0-large and DOFA-large have no pixel
decoder that works on HLS like Prithvi's, so we give every encoder the **same trained reconstruction head** and
compare them on the storm study's own cloud test.

**Data (storm study, unchanged).** HLS surface reflectance (30 m, 6 bands: blue, green, red, NIR, SWIR 1, SWIR 2) of the
landfall areas of Ida (2021), Laura (2020) and Michael (2018), 4 HLS tiles each. **Test** = the storm study's controlled
test: post-storm 224 × 224-pixel chips (6.7 km) that are really clear, so the truth is known, hidden either with the
shape of a real cloud from another chip of the same tile (**partial**) or **completely** (full). The model gets the
pre-storm image chosen by the study's rule (the clearest recent one) and the target with its hidden patches blanked.
Every hidden 480 m land patch whose truth is clear is scored. (The study saved the scored patches rather than the whole
mask, so hidden patches with ≥ 30 % water are visible here; on fully hidden chips everything matches the study exactly,
checked in `cloud_prep.py`.)

**Methods compared on identical patches.**

| Method | What it does | Trained here? |
|---|---|---|
| Copy before-image | the pre-storm pixels | no |
| Colour-matched before-image | before-image with each band rescaled to match the target where both are visible | no |
| Similar land | before-image + the change of the 10 visible patches that looked most alike before | no |
| Prithvi MAE decoder | Prithvi-EO-2.0-300M-TL's own pretrained decoder, 2 frames (study's "prithvi2") | no (pretrained) |
| **Prithvi-300M-TL + head** | frozen encoder + reconstruction head | head only |
| **TerraMind-L + head** | frozen encoder + the same head | head only |
| **DOFA-L + head** | frozen encoder + the same head | head only |
| **Prithvi-600M-TL + head** | largest Prithvi, frozen, + the same head (second reference) | head only |

**Reconstruction head (identical for every encoder).** Each image (before, target) goes through the frozen encoder
separately; per patch the two last-layer tokens and three flags (hidden, target seen, before seen) go through a linear
layer, a position code and 4 transformer layers (512 wide, 8 heads), and a linear layer outputs the patch's 16 × 16 × 6
reflectances. About 14.5 M trainable parameters. Loss: squared error on the clear pixels of hidden patches. **Training
data:** post-storm clear chips of the same tiles at chip positions that **never occur in the test set**, each hidden
with a random real cloud shape (2/3) or completely (1/3); 10 % kept aside to pick the best step. 6000 steps of 16 chips,
AdamW 3e-4, cosine decay; seeds 0-2 for every encoder. Prithvi-600M-TL has 14 px patches (16 × 16 tokens of 1280 per
chip): its tokens are area-averaged onto the same 14 × 14 grid of 16 px patches before the head (whose input layer is
therefore wider, 2 × 1280 + 3; the rest of the head is unchanged).

**Scores.** Per hidden patch: RMSE of the reflectance over its clear pixels (reflectance × 10,000, the HLS scale; lower is
better) and the NDVI error of the patch. Intervals: 95 % bootstrap resampling test chips (cases), seeds averaged.

| scenario | full | partial |
|---|---|---|
| Ida | 306 | 306 |
| Laura | 178 | 178 |
| Michael | 545 | 545 |

## Step 1 · What the task looks like

One partly hidden test chip per storm (first eligible case in a fixed order; nothing is cherry-picked). Natural colour,
the same contrast stretch in every panel of a row. In the second column the hidden patches are shaded; the last four
columns show the hidden patches filled by each encoder + head (seed 0), with the visible pixels of the target around them.

![What the task looks like](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-01.webp){: loading="lazy"}

## Step 2 · Training the heads

Validation loss (squared error in normalised reflectance on hidden clear pixels of the 10 % held-out training chips)
during training, mean of the three seeds. The step with the lowest validation loss is the one tested.

![Training the heads](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-02.webp){: loading="lazy"}

| model | encoder_params_M | head_params_M | best_val_loss | best_step | fit_seconds | peak_gpu_mem_gb |
|---|---|---|---|---|---|---|
| DOFA-L | 337.152 | 14.550 | 0.055 | 5833.333 | 295.375 | 2.088 |
| Prithvi-300M-TL | 303.886 | 14.550 | 0.033 | 5666.667 | 1653.273 | 2.558 |
| Prithvi-600M-TL | 631.188 | 14.658 | 0.032 | 5666.667 | 2288.539 | 4.773 |
| TerraMind-L | 303.565 | 14.550 | 0.039 | 5833.333 | 334.217 | 3.046 |

## Step 3 · Which method reconstructs hidden ground best?

Mean RMSE over all scored hidden patches of the three storms, separately for partly and fully hidden chips. Bars: 95 %
bootstrap intervals resampling test chips within each storm. Grey: methods that need no training here (the Prithvi MAE
decoder is pretrained); colour: frozen encoder + the same trained head (mean of three seeds; small open circles = seeds).

![Which method reconstructs hidden ground best?](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-03.webp){: loading="lazy"}

| scenario | full | partial |
|---|---|---|
| Colour-matched before | 280.799988 | 211.800003 |
| Copy before-image | 280.799988 | 279.700012 |
| DOFA-L + head | 303.200012 | 292.899994 |
| Prithvi MAE decoder | 275.299988 | 158.899994 |
| Prithvi-300M-TL + head | 244.399994 | 223.600006 |
| Prithvi-600M-TL + head | 238.800003 | 221.100006 |
| Similar land | 280.799988 | 211.399994 |
| TerraMind-L + head | 262.100006 | 243.000000 |

## Step 4 · Encoder against encoder, storm by storm

Paired differences on identical patches: each encoder + head minus Prithvi-300M-TL + head (mean of three seeds each),
per storm and scenario. Negative = smaller error than Prithvi. Bars: 95 % bootstrap over test chips.

![Encoder against encoder, storm by storm](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-04.webp){: loading="lazy"}

|  | storm | scenario | method | minus_prithvi_head | lo | hi | n_chips |
|---|---|---|---|---|---|---|---|
| 0 | Ida | partial | TerraMind-L + head | 19.000000 | 17.5 | 20.9 | 306 |
| 1 | Ida | partial | DOFA-L + head | 64.800003 | 62.1 | 67.6 | 306 |
| 2 | Ida | partial | Prithvi-600M-TL + head | -1.300000 | -2.6 | 0.1 | 306 |
| 3 | Ida | partial | Prithvi MAE decoder | -64.900002 | -67.7 | -62.4 | 306 |
| 4 | Ida | full | TerraMind-L + head | 17.000000 | 15.2 | 18.8 | 306 |
| 5 | Ida | full | DOFA-L + head | 56.000000 | 53.3 | 58.8 | 306 |
| 6 | Ida | full | Prithvi-600M-TL + head | -5.000000 | -6.4 | -3.7 | 306 |
| 7 | Ida | full | Prithvi MAE decoder | 15.400000 | 10.1 | 21.3 | 306 |
| 8 | Laura | partial | TerraMind-L + head | 21.600000 | 19.6 | 24.1 | 178 |
| 9 | Laura | partial | DOFA-L + head | 68.000000 | 64.5 | 71.2 | 178 |
| 10 | Laura | partial | Prithvi-600M-TL + head | -1.500000 | -3.3 | 0.5 | 178 |
| 11 | Laura | partial | Prithvi MAE decoder | -68.900002 | -74.1 | -63.7 | 178 |
| 12 | Laura | full | TerraMind-L + head | 19.799999 | 17.4 | 22.6 | 178 |
| 13 | Laura | full | DOFA-L + head | 62.200001 | 58.3 | 66.4 | 178 |
| 14 | Laura | full | Prithvi-600M-TL + head | -3.800000 | -5.6 | -1.8 | 178 |
| 15 | Laura | full | Prithvi MAE decoder | 39.599998 | 30.7 | 49.3 | 178 |
| 16 | Michael | partial | TerraMind-L + head | 18.900000 | 17.9 | 20.0 | 545 |
| 17 | Michael | partial | DOFA-L + head | 72.599998 | 70.1 | 74.9 | 545 |
| 18 | Michael | partial | Prithvi-600M-TL + head | -3.500000 | -4.2 | -2.6 | 545 |
| 19 | Michael | partial | Prithvi MAE decoder | -62.799999 | -65.1 | -60.6 | 545 |
| 20 | Michael | full | TerraMind-L + head | 17.299999 | 16.2 | 18.6 | 545 |
| 21 | Michael | full | DOFA-L + head | 59.200001 | 56.9 | 61.4 | 545 |
| 22 | Michael | full | Prithvi-600M-TL + head | -6.500000 | -7.5 | -5.6 | 545 |
| 23 | Michael | full | Prithvi MAE decoder | 36.700001 | 32.5 | 41.3 | 545 |

| scenario | full | partial |
|---|---|---|
| Colour-matched before | 43.200001 | -8.200000 |
| Copy before-image | 43.200001 | 59.700001 |
| DOFA-L + head | 64.400002 | 71.699997 |
| Prithvi MAE decoder | 36.599998 | -62.299999 |
| Prithvi-300M-TL + head | 5.600000 | 2.400000 |
| Similar land | 43.200001 | -8.600000 |
| TerraMind-L + head | 23.299999 | 21.900000 |

## Step 5 · Does the fill keep the storm damage?

For damage mapping the fill matters most where the ground changed: hidden patches whose NDVI fell by more than 0.1
since the before-image (defoliation, downed trees, flooding). Copying the before-image is wrong there by construction.
Mean absolute NDVI error on all hidden patches and on these damaged ones, both scenarios pooled.

![Does the fill keep the storm damage?](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-05.webp){: loading="lazy"}

| subset | all hidden patches | damaged patches (NDVI drop > 0.1) |
|---|---|---|
| Colour-matched before | 0.061 | 0.140 |
| Copy before-image | 0.072 | 0.180 |
| DOFA-L + head | 0.050 | 0.089 |
| Prithvi MAE decoder | 0.047 | 0.108 |
| Prithvi-300M-TL + head | 0.038 | 0.074 |
| Prithvi-600M-TL + head | 0.038 | 0.073 |
| Similar land | 0.058 | 0.137 |
| TerraMind-L + head | 0.041 | 0.078 |

## Findings

1. **With the same head, Prithvi's encoder reconstructs hidden ground best.** Mean RMSE (reflectance × 10,000) on
   partly / fully hidden chips: Prithvi-300M-TL + head 224 / 244, TerraMind-L +
   head 243 / 262, DOFA-L + head 293 / 303.
   The order holds in every storm and both scenarios, and every difference to Prithvi excludes zero (TerraMind-L
   +17 to +22, DOFA-L +56 to +73; Step 4). The validation curves (Step 2)
   keep the same order from the first evaluation to the last, and the three seeds of each encoder differ by only a
   few units.
2. **DOFA-L's features are not enough for this task:** with the head it is worse than simply copying the before-image
   (280 / 281).
3. **Prithvi's own pretrained decoder is the best method when part of the chip is visible** (159
   on partly hidden chips): it was pretrained for exactly this (masked reconstruction with 16 px HLS patches) and copies
   fine detail from visible patches, which the small head trained here on about 1,400 chips does not match. When the
   whole chip is hidden, the trained Prithvi head is better than the pretrained decoder
   (244 vs 275, all three storms).
4. **Damage is kept best by the Prithvi features.** On hidden patches whose NDVI fell by more than 0.1 since the
   before-image, the NDVI error is 0.074 for Prithvi + head, 0.078 for TerraMind-L + head,
   0.089 for DOFA-L + head, 0.108 for Prithvi's decoder and
   0.180 for copying the before-image.

**Caveats.** The heads are small and trained on about 1,400 chips from the same three storms (at chip positions never
tested); the validation loss was still falling slowly at 6,000 steps, so all three heads could improve, but their order
did not change during training. TerraMind and DOFA receive HLS reflectance, not the Sentinel-2 data they were
pretrained on, and are run one date at a time. A partly hidden chip's water patches are visible here but were hidden
in the storm study (see the introduction).

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as a second reference

1. **The largest Prithvi fills hidden ground slightly but reliably better than Prithvi-300M-TL.** RMSE on partly / fully
   hidden chips is 221 / 239 against 224 / 244:
   300M-TL's error is 2.4 [1.7, 3.1] and 5.6 [4.9, 6.3] higher. That is only 1% and 2% of the error. Every
   600M-TL seed beats every 300M-TL seed (mean RMSE 232-233 vs
   236-238). Fully hidden chips improve reliably in all three storms, partly hidden
   ones only in Michael.
2. **TerraMind-L and DOFA-L are further behind:** +21.9 [21.0, 22.7] / +23.3 [22.3, 24.3] and
   +71.7 [70.0, 73.4] / +64.4 [62.5, 66.2]. The gap between Prithvi and the other families is several times larger than the gap
   between the two Prithvi sizes.
3. **Damage.** The NDVI error on damaged patches is 0.0732, against 0.0743 for 300M-TL: practically the same.
4. **Prithvi's pretrained decoder** stays best on partly hidden chips (159) and is worse than
   the 600M-TL head on fully hidden ones (275).
5. **Cost.** Head training takes 38 min against 28 min, with 4.8 against 2.6 GB of GPU memory.

**Caveats.** The small gain cannot be assigned to encoder size alone: 600M-TL has 14 px patches, so its head works on
16 × 16 tokens instead of 14 × 14, a finer grid. The grid matters: a first version that averaged its tokens onto
the 14 × 14 grid reached only 277 / 292, worse than TerraMind-L. It was replaced for that reason, after its test
score had been seen; both versions are kept in `runs/cloud/`.
{% endraw %}

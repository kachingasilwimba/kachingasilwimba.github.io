---
layout: tutorial
title: "Does the comparison survive when every model gets its own training recipe?"
permalink: /geoai/foundation-models/recipe-tuning/
description: "Tune Prithvi-300M, TerraMind-L, DOFA-L and Prithvi-600M-TL separately with the same budget, then repeat the landslide and crop comparisons."
track: foundation-models
number: 13
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/recipe_tuning_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--recipe-tuning-01.webp
minutes: 9
level: "Advanced"
compute: "Training: 1 A100 GPU, minutes per run; notebook: CPU"
---
{% raw %}
> Tune Prithvi-300M, TerraMind-L, DOFA-L and Prithvi-600M-TL separately with the same budget, then repeat the landslide and crop comparisons.

| **Question** | Does the comparison survive when every model gets its own training recipe? |
| **Data** | The landslide and crop comparisons' data; eight configurations per model and task, chosen on validation data only |
| **Notebook** | [`notebooks/recipe_tuning_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/recipe_tuning_comparison.ipynb) |
| **Compute** | Training: 1 A100 GPU, minutes per run; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** The landslide and crop comparisons trained every encoder with the recipe of the Prithvi model study; only the
learning rate of the other models was chosen, from two values. A recipe made for Prithvi could favour Prithvi. Here
Prithvi-300M, TerraMind-L and DOFA-L (equal size) and Prithvi-600M-TL (the largest Prithvi, about twice the size, as a second reference) are
**tuned separately with the same budget**, and the comparison is repeated.

## Methods

**What is tuned.** Eight configurations per model and task, all with 100 % of the training data. A configuration is a recipe and a learning rate:

| Recipe | Learning rate over time | Encoder learning rate | Weight decay | Learning rates tried, landslides | crops |
|---|---|---|---|---|---|
| **study** | × 0.9 every 10 epochs | same as the decoder | 0.1 | 3e-5, 1e-4, 3e-4, 1e-3 | 5e-5, 1e-4, 2e-4, 1e-3 |
| **finetune** | cosine decay to zero | 0.1 × the decoder's | 0.05 | 1e-4, 3e-4, 1e-3, 3e-3 | 1e-4, 3e-4, 1e-3, 3e-3 |

The idea behind *finetune*: the encoder is pretrained and should change little, the decoder starts from random weights and must learn a lot, so
they get different step sizes; the cosine decay lets training settle at the end. Optimiser (AdamW), loss, epochs, batch size,
augmentation, input bands and decoder stay as in the main comparison.

**How the configuration is chosen: in stages, on validation data only.**
1. All 8 configurations are trained with seed 0.
2. The two best on validation are trained again with seed 1.
3. The one with the higher mean validation score over seeds 0 and 1 is the model's tuned recipe; it is trained with seed 2.

Stage 2 is there because the best of eight single runs is partly the luckiest one. The plan was written down in
`scripts/fm_tune.py` before any tuning run had finished, and the selection code never reads a test score. Prithvi-600M-TL joined the same plan a few
hours later, when the first landslide validation scores of Prithvi-300M and TerraMind-L were known but no test score of a tuning run had been read.

**What is compared on the test set.** For each model, three seeds of the tuned recipe against three seeds of the recipe used in the main comparison
("before tuning": the study recipe with the learning rate from the main comparison). **All runs here use TerraTorch 1.2.11**,
Prithvi's included, so that the software version cannot be mistaken for a tuning effect; Prithvi's "before" scores therefore differ slightly from the main notebooks.

**Statistics.** Two-level bootstrap (2,000 draws): seeds are redrawn for each model, test items jointly for both. "Reliable" means that the 95 %
interval excludes zero. If the tuned recipe is the recipe from before, the runs are the same and the difference is zero by construction.

**Limits set by the design.** The tuned recipe is found with all training data, so nothing is learned about the best recipe with few labels. Eight
configurations are a modest search. Seeds 0 and 1 also took part in the choice, on validation data; the test comparison itself stays untouched by it.

## Step 1 · The search: validation score of every configuration

Each point is one configuration (seed 0). Filled: *study* recipe, open: *finetune* recipe. A star marks the tuned configuration, chosen after
stage 2; it need not be the highest point, because the choice uses two seeds. Validation scores only.

![The search: validation score of every configuration](/assets/portfolio/tutorials/foundation-models--recipe-tuning-01.webp){: loading="lazy"}

|  | task | model | recipe | lr | val_seed0 | val_seed1 | val_seed2 | tuned | before |
|---|---|---|---|---|---|---|---|---|---|
| 0 | landslide | prithvi_eo_v2_300 | study | 0.0000 | 0.3453 | NaN | NaN | False | False |
| 1 | landslide | prithvi_eo_v2_300 | study | 0.0001 | 0.4056 | 0.3352 | 0.3530 | False | True |
| 2 | landslide | prithvi_eo_v2_300 | study | 0.0003 | 0.4017 | NaN | NaN | False | False |
| 3 | landslide | prithvi_eo_v2_300 | study | 0.0010 | 0.4010 | NaN | NaN | False | False |
| 4 | landslide | prithvi_eo_v2_300 | finetune | 0.0001 | 0.3618 | NaN | NaN | False | False |
| ... | ... | ... | ... | ... | ... | ... | ... | ... | ... |
| 59 | multicrop | prithvi_eo_v2_600_tl | study | 0.0010 | 0.4471 | NaN | NaN | False | False |
| 60 | multicrop | prithvi_eo_v2_600_tl | finetune | 0.0001 | 0.5296 | NaN | NaN | False | False |
| 61 | multicrop | prithvi_eo_v2_600_tl | finetune | 0.0003 | 0.5387 | 0.5382 | 0.5378 | True | False |
| 62 | multicrop | prithvi_eo_v2_600_tl | finetune | 0.0010 | 0.5377 | 0.5392 | NaN | False | False |
| 63 | multicrop | prithvi_eo_v2_600_tl | finetune | 0.0030 | 0.5078 | NaN | NaN | False | False |

<!-- interpretation 1 -->
**Interpretation.** **The recipe matters as much as the model on landslides**: between a model's best and worst configuration lie 0.06 to 0.16 validation IoU, and no recipe suits all.
The choice is also uncertain there: the same configuration moves by up to 0.10 between two seeds, on only 245 validation tiles. For DOFA-L and Prithvi-600M-TL the chosen rate is the
**highest one tried** in its recipe, so an even higher rate might do better: their tuned scores may still be too low. **On crops the picture is smooth and stable** (seeds differ by at most 0.007).
Too high a rate for the encoder hurts every model (the drop at 1e-3 in the study recipe), and three of four models prefer the gentle encoder rate of the finetune recipe.

## Step 2 · What tuning is worth to each model

Test score before and after tuning, and the difference with its 95 % interval. This says how far the shared recipe was from each model's best.

![What tuning is worth to each model](/assets/portfolio/tutorials/foundation-models--recipe-tuning-02.webp){: loading="lazy"}

|  | task | model | before_recipe | tuned_recipe | same | before | tuned | gain | lo | hi | p | sd_before | sd_tuned |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | landslide | prithvi_eo_v2_300 | study 0.0001 | finetune 0.001 | False | 0.4072 | 0.4045 | -0.0027 | -0.0389 | 0.0275 | 0.896 | 0.0081 | 0.0242 |
| 1 | landslide | terramind_v1_large | study 0.001 | study 0.0003 | False | 0.4377 | 0.4139 | -0.0238 | -0.0668 | 0.0147 | 0.239 | 0.0289 | 0.0134 |
| 2 | landslide | dofa_large | study 0.0001 | finetune 0.003 | False | 0.3645 | 0.4147 | 0.0502 | 0.0268 | 0.0720 | 0.000 | 0.0081 | 0.0167 |
| 3 | landslide | prithvi_eo_v2_600_tl | study 0.0001 | study 0.001 | False | 0.3906 | 0.4294 | 0.0389 | -0.0248 | 0.0922 | 0.171 | 0.0336 | 0.0294 |
| 4 | multicrop | prithvi_eo_v2_300 | study 0.0002 | finetune 0.0003 | False | 0.5125 | 0.5211 | 0.0086 | 0.0042 | 0.0122 | 0.000 | 0.0041 | 0.0005 |
| 5 | multicrop | terramind_v1_large | study 0.0002 | study 0.0002 | True | 0.5019 | 0.5019 | 0.0000 | 0.0000 | 0.0000 | 1.000 | 0.0008 | 0.0008 |
| 6 | multicrop | dofa_large | study 0.0002 | finetune 0.001 | False | 0.4915 | 0.4885 | -0.0030 | -0.0073 | 0.0015 | 0.197 | 0.0046 | 0.0005 |
| 7 | multicrop | prithvi_eo_v2_600_tl | study 0.0002 | finetune 0.0003 | False | 0.5221 | 0.5406 | 0.0185 | 0.0082 | 0.0351 | 0.000 | 0.0148 | 0.0006 |

<!-- interpretation 2 -->
**Interpretation.** **Landslides: DOFA-L gains +0.050 [+0.027, +0.072]**, the only reliable gain on this task; the shared recipe had held it back. The 600M-TL gains nominally (+0.039 [-0.025, +0.092]).
TerraMind-L's test score falls (-0.024 [-0.067, +0.015], not reliable) although its validation score rose: this is what choosing between near-equal configurations on a small
validation set looks like. **Crops: both Prithvi models gain reliably** (+0.009 for 300M, +0.019 for 600M-TL), TerraMind-L keeps its recipe and DOFA-L does not gain.
So on crops the shared recipe did not favour Prithvi; it held Prithvi back. Tuning also made the seeds of Prithvi agree much better (SD of 600M-TL 0.015 before, 0.0006 after).

## Step 3 · Do the gaps between the models change?

The main question. TerraMind-L, DOFA-L and Prithvi-600M-TL minus Prithvi-300M, once with the shared recipe and once with every model tuned. If the shared recipe had favoured Prithvi, the
tuned differences would move to the right.

![Do the gaps between the models change?](/assets/portfolio/tutorials/foundation-models--recipe-tuning-03.webp){: loading="lazy"}

|  | task | model | recipe | minus_prithvi | lo | hi | p | reliable |
|---|---|---|---|---|---|---|---|---|
| 0 | landslide | terramind_v1_large | before | 0.0305 | -0.0150 | 0.0745 | 0.180 | False |
| 1 | landslide | terramind_v1_large | tuned | 0.0094 | -0.0285 | 0.0482 | 0.622 | False |
| 2 | landslide | dofa_large | before | -0.0427 | -0.0729 | -0.0157 | 0.000 | True |
| 3 | landslide | dofa_large | tuned | 0.0102 | -0.0279 | 0.0520 | 0.660 | False |
| 4 | landslide | prithvi_eo_v2_600_tl | before | -0.0166 | -0.0666 | 0.0236 | 0.468 | False |
| 5 | landslide | prithvi_eo_v2_600_tl | tuned | 0.0249 | -0.0305 | 0.0767 | 0.359 | False |
| 6 | multicrop | terramind_v1_large | before | -0.0106 | -0.0150 | -0.0071 | 0.000 | True |
| 7 | multicrop | terramind_v1_large | tuned | -0.0192 | -0.0211 | -0.0175 | 0.000 | True |
| 8 | multicrop | dofa_large | before | -0.0210 | -0.0269 | -0.0153 | 0.000 | True |
| 9 | multicrop | dofa_large | tuned | -0.0326 | -0.0345 | -0.0307 | 0.000 | True |
| 10 | multicrop | prithvi_eo_v2_600_tl | before | 0.0096 | -0.0051 | 0.0211 | 0.209 | False |
| 11 | multicrop | prithvi_eo_v2_600_tl | tuned | 0.0196 | 0.0181 | 0.0211 | 0.000 | True |

<!-- interpretation 3 -->
**Interpretation.** **The answer differs by task.**

* **Landslides: the one reliable difference disappears.** DOFA-L goes from -0.043 [-0.073, -0.016] to +0.010 [-0.028, +0.052]. With every model tuned, the four
  lie between 0.404 and 0.429 and none can be told from Prithvi-300M. The earlier statement "DOFA-L is reliably worse on landslides" was a statement about the recipe, not about the encoder.
  The intervals still allow differences of about 0.03 to 0.08 either way: this is "not shown", not "equal".
* **Crops: Prithvi's lead is confirmed and grows.** TerraMind-L goes from -0.011 to -0.019 [-0.021, -0.017], DOFA-L from -0.021 to
  -0.033 [-0.034, -0.031]. Prithvi-600M-TL's lead over 300M with all labels, not reliable before, now is (+0.020 [+0.018, +0.021]).

**Limits.** Tuned with all labels only; a small grid; three seeds. The very narrow crop intervals rest on three seeds that happen to agree within about 0.001, so they are probably somewhat too narrow, but the
gaps are many times larger than that. OlmoEarth-L (landslide notebook, step 4c) was not part of this tuning.
{% endraw %}

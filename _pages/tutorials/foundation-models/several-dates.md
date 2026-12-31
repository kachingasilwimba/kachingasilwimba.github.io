---
layout: tutorial
title: "Does Prithvi-EO-2.0-600M-TL see more when it reads several dates at once?"
permalink: /geoai/foundation-models/several-dates/
description: "Compare reading several dates in one input with reading each date alone and combining the embeddings afterwards."
track: foundation-models
number: 20
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_several_dates.ipynb
image: /assets/portfolio/tutorials/foundation-models--several-dates-01.webp
minutes: 14
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Compare reading several dates in one input with reading each date alone and combining the embeddings afterwards.

| **Question** | Does Prithvi-600M-TL see more when it reads several dates at once? |
| **Data** | Hurricane image pairs, and three clear dates per place in the Ida and Michael areas |
| **Notebook** | [`notebooks/prithvi600_several_dates.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_several_dates.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** Prithvi can take several images of one place in a single input. Every patch of one date can then influence every patch of the other dates. Is the resulting embedding better than reading each date alone and combining the embeddings afterwards? Two uses are tested on hurricane images: marking damaged forest from a before and an after image, and describing a place from three clear dates.

## Findings

1. **Damage: no consistent gain.** Reading before and after together changes the AUC of the storm effect by -0.036 for Ida, +0.018 for Laura and +0.010 for Michael. All three are reliable, but they do not agree in direction.
2. **Laura is the exception.** It gains a little in every test of reading the pair together, up to +0.026 for a trained classifier. Ida and Michael gain nothing there, but are already close to the maximum.
3. **Places: separate is better.** With three dates read separately and averaged, 69 % (Ida area) and 62 % (Michael area) of places are found again; read together, 58 % and 53 %.
4. **Several dates do help, however they are read.** One date finds only 29 % and 30 %.
5. **The order hardly matters.** Reversing the images changes the damage AUC by at most 0.010.
6. **A warning about trained damage classifiers.** Trained on images of a storm-free year, they still reach an AUC of 0.89 to 0.98. Most of their score is knowing what kind of place gets damaged.

**Recommendation.** Embed each date alone and average, or compare, afterwards. It is as good or better in most tests, copes with missing dates, and needs only one pass per image.

## Methods

**Model.** Prithvi-EO-2.0-600M-TL, frozen (no training of the model). Images of 224 x 224 px (6.7 km), six HLS bands at 30 m. The model was pretrained on inputs of four dates. A fixed signal tells it which position in the input (slot) a patch comes from. The date itself is given too, but the released model ignores it (see [prithvi600 date location stability](/geoai/foundation-models/date-location-stability/)).

![Methods](/assets/portfolio/tutorials/foundation-models--several-dates-01.webp){: loading="lazy"}

**Figure D1.** The ways of reading several dates. Left, the before and after image of a hurricane: each alone (separate, as in the earlier notebooks) or in one input, in which case every patch of one image can influence every patch of the other. The last column says which embeddings are compared to measure the change of a patch. Same slot removes the effect of the position in the input; four images is the length used in pretraining. Right, three clear dates of one place.

**Data.** Images already used in this project; nothing new was downloaded.

| | Damage | Places |
|---|---|---|
| Images | cloud-free composites before and after landfall, and of the same weeks of a storm-free year | single clear overpasses, both satellites |
| Areas | Ida, Laura, Michael | Ida and Michael; the Laura area has only 42 places with six clear days |
| Unit | 480 m forest patches of the US Forest Service aerial survey: 174,842 / 72,909 / 115,765, of which 2,058 / 5,108 / 556 damaged | 447 and 663 places, each with two sets of three different days |

**Damage scores.**
* *Change score:* the change of a patch is 1 − cosine similarity between its before and after embedding. AUC: how often a damaged patch changed more than an undamaged one (0.5 = guessing). The storm effect subtracts the change of the storm-free year.
* *Trained classifier:* ridge regression on up to 3,000 damaged and 6,000 undamaged patches. Whole 20 km blocks are held out (5 folds) and the penalty is chosen inside the training blocks. Inputs: both embeddings side by side, or only their difference.
* *Placebo:* the same classifier with the images of the storm-free year. They cannot show this hurricane, so what they score comes from the kind of place.

**Place scores.** (1) Is the most similar set of images the other set of the same place? (2) Distance between the two sets of a place, divided by the median distance between places. (3) Tree cover of 480 m patches by ridge regression with whole 40 km blocks held out.

**Uncertainty.** 95 % intervals from 2,000 bootstrap draws of whole blocks of ground. All differences are paired. "Reliable" means that the interval of the difference excludes zero. There is no correction for the number of comparisons.

**Checks.** The ways of reading and the scores were fixed before any result was seen. *Separate* reproduces the damage scores of the earlier notebooks. The first slot of a longer input carries the same position signal as a single image.

# Part 1 · Hurricane damage
## Step 1 · Change scores

**How to read it.** Top: higher is better. Bottom: above zero means better than reading each image alone; filled marks are reliable.

![Part 1 · Hurricane damage](/assets/portfolio/tutorials/foundation-models--several-dates-02.webp){: loading="lazy"}

**Figure D2.** Does reading before and after together mark damaged forest better? a, b, AUC of the change of 480 m patches for damaged against undamaged forest of the aerial survey (174,842 / 72,909 / 115,765 patches, 2,058 / 5,108 / 556 damaged, for Ida / Laura / Michael); line: guessing. c, d, paired difference to reading each image alone. Bars: 95 % intervals from 20 km blocks.

|  | value | difference |  |  |  |  |
|---|---|---|---|---|---|---|
| storm | Ida 2021 | Laura 2020 | Michael 2018 | Ida 2021 | Laura 2020 | Michael 2018 |
| way |  |  |  |  |  |  |
| four | 0.643 [0.592, 0.692] | 0.644 [0.591, 0.701] | 0.820 [0.747, 0.893] | -0.008 [-0.021, +0.004] | +0.012 [+0.001, +0.024] | +0.008 [+0.004, +0.012] |
| joint | 0.615 [0.561, 0.667] | 0.650 [0.596, 0.704] | 0.821 [0.751, 0.906] | -0.036 [-0.052, -0.022] | +0.018 [+0.006, +0.028] | +0.010 [+0.005, +0.024] |
| reversed | 0.625 [0.571, 0.676] | 0.651 [0.597, 0.706] | 0.832 [0.767, 0.909] | -0.026 [-0.042, -0.014] | +0.019 [+0.007, +0.029] | +0.021 [+0.010, +0.031] |
| same slot | 0.599 [0.548, 0.650] | 0.633 [0.580, 0.688] | 0.796 [0.719, 0.880] | -0.053 [-0.066, -0.038] | +0.001 [-0.009, +0.011] | -0.016 [-0.023, -0.001] |
| separate | 0.651 [0.604, 0.697] | 0.632 [0.584, 0.680] | 0.811 [0.740, 0.882] |  |  |  |

### Interpretation

**No consistent winner.** For the storm effect, together is worse for Ida (-0.036 [-0.052, -0.022]) and better for Laura (+0.018 [+0.006, +0.028]) and Michael (+0.010 [+0.005, +0.024]). For the storm year alone only Laura gains (+0.012 [+0.004, +0.020]). The differences stay below 0.04, much less than the gap between the hurricanes.

**The rankings are similar.** Patches are ordered nearly the same way (rank correlation 0.89 to 0.92). Read together, the two images lie 2.7 to 3.4 times farther apart (median over surveyed forest). The increase is larger for undamaged forest (2.8 to 3.4 times) than for damaged forest (1.8 to 2.0 times): reading together adds a floor of change where nothing happened. Thresholds cannot be carried over from one way of reading to the other.

**Part of that distance is only the slot.** With both images taken from the same slot, the AUC never improves reliably and drops reliably in 4 of 6 cases. Removing the slot signal did not uncover a hidden damage signal.

**Order and length.** Reversing the images changes the AUC by at most 0.010: the model does not treat before and after differently in a way that matters here. Four images, the pretraining length, give no clear advantage either.
Michael's damage lies in only 5 blocks, so its intervals are less trustworthy than they look.

## Step 2 · A trained classifier

A single distance may miss information that is present in the embeddings. A trained classifier can use all 1,280 numbers per image.

**How to read it.** Compare the left part of panel a with the right part: only what lies above the "other year" marks can come from the hurricane.

![A trained classifier](/assets/portfolio/tutorials/foundation-models--several-dates-03.webp){: loading="lazy"}

**Figure D3.** A trained classifier (ridge regression on the frozen embeddings; whole 20 km blocks held out) for damaged against undamaged forest. a, Before and after embeddings side by side; right of the line, single images and, as a placebo, the image pair of the storm-free year, which can only know what kind of place it is. b, Only the difference of the two embeddings. c, Paired differences to reading each image alone. 8,058 / 9,000 / 6,556 sampled patches, damage in 34 / 85 / 5 blocks (Ida / Laura / Michael). Bars: 95 % intervals; line: guessing.

|  | value | difference |  |  |  |  |
|---|---|---|---|---|---|---|
| storm | Ida 2021 | Laura 2020 | Michael 2018 | Ida 2021 | Laura 2020 | Michael 2018 |
| way |  |  |  |  |  |  |
| after image only | 0.975 [0.958, 0.984] | 0.915 [0.875, 0.945] | 0.991 [0.982, 1.000] | -0.006 [-0.010, -0.003] | -0.011 [-0.023, -0.002] | -0.007 [-0.017, +0.001] |
| before image only | 0.918 [0.878, 0.946] | 0.858 [0.811, 0.896] | 0.942 [0.879, 0.997] | -0.063 [-0.096, -0.039] | -0.068 [-0.095, -0.048] | -0.057 [-0.121, -0.002] |
| four | 0.984 [0.970, 0.991] | 0.939 [0.911, 0.961] | 0.999 [0.996, 1.000] | +0.003 [+0.002, +0.006] | +0.013 [+0.007, +0.019] | +0.000 [-0.000, +0.001] |
| joint | 0.981 [0.963, 0.990] | 0.939 [0.910, 0.961] | 0.999 [0.997, 1.000] | +0.001 [-0.004, +0.003] | +0.013 [+0.007, +0.020] | +0.000 [-0.000, +0.001] |
| reversed | 0.982 [0.964, 0.991] | 0.939 [0.909, 0.960] | 0.999 [0.996, 1.000] | +0.001 [-0.003, +0.005] | +0.013 [+0.006, +0.020] | +0.000 [-0.000, +0.001] |
| separate | 0.981 [0.965, 0.989] | 0.926 [0.895, 0.951] | 0.999 [0.996, 1.000] |  |  |  |
| storm-free year, joint | 0.954 [0.923, 0.971] | 0.875 [0.824, 0.916] | 0.995 [0.992, 0.999] | -0.027 [-0.049, -0.013] | -0.051 [-0.079, -0.029] | -0.004 [-0.006, -0.000] |
| storm-free year, separate | 0.948 [0.913, 0.968] | 0.886 [0.841, 0.923] | 0.983 [0.966, 0.998] | -0.033 [-0.056, -0.018] | -0.040 [-0.061, -0.022] | -0.016 [-0.034, -0.000] |

|  | value | difference |  |  |  |  |
|---|---|---|---|---|---|---|
| storm | Ida 2021 | Laura 2020 | Michael 2018 | Ida 2021 | Laura 2020 | Michael 2018 |
| way |  |  |  |  |  |  |
| four | 0.983 [0.967, 0.991] | 0.934 [0.903, 0.958] | 0.998 [0.996, 1.000] | -0.000 [-0.005, +0.003] | +0.025 [+0.014, +0.038] | +0.001 [-0.000, +0.002] |
| joint | 0.982 [0.965, 0.990] | 0.934 [0.904, 0.957] | 0.998 [0.996, 1.000] | -0.001 [-0.007, +0.003] | +0.026 [+0.013, +0.040] | +0.001 [-0.000, +0.002] |
| reversed | 0.982 [0.965, 0.990] | 0.934 [0.903, 0.957] | 0.998 [0.995, 1.000] | -0.001 [-0.007, +0.002] | +0.025 [+0.013, +0.040] | +0.001 [-0.000, +0.002] |
| separate | 0.983 [0.971, 0.990] | 0.909 [0.872, 0.940] | 0.997 [0.994, 1.000] |  |  |  |
| storm-free year, joint | 0.936 [0.893, 0.961] | 0.808 [0.744, 0.856] | 0.959 [0.919, 0.995] | -0.047 [-0.084, -0.023] | -0.101 [-0.150, -0.062] | -0.038 [-0.077, -0.002] |
| storm-free year, separate | 0.933 [0.892, 0.957] | 0.800 [0.746, 0.846] | 0.949 [0.902, 0.990] | -0.049 [-0.084, -0.029] | -0.109 [-0.152, -0.076] | -0.048 [-0.095, -0.005] |

### Interpretation

**Reading together helps for Laura only.** The gain is +0.013 [+0.007, +0.020] with both embeddings and +0.026 [+0.013, +0.040] with their difference. For Ida and Michael the difference is within the noise, but at 0.98 and 0.999 there is no room left to improve. Laura, with the lowest scores, is the only fair test here, and one hurricane is not enough for a general claim.

**Most of the score is not the hurricane.** Images of the storm-free year reach 0.95 / 0.89 / 0.98 (Ida / Laura / Michael), and the before image alone 0.92 / 0.86 / 0.94. Damage is concentrated in certain regions and forest types, and the embedding recognises these. The share that needs the storm images is the difference to separate reading: 0.03 / 0.04 / 0.02.
These AUC values must not be quoted as the accuracy of a damage map.

**The after image carries nearly everything.** Alone it reaches 0.97 / 0.91 / 0.99, within 0.011 of the pair.

**What it does not show.** Held-out blocks border on training blocks. A test on a hurricane that was not used in training would be harder.

## Step 3 · Three examples

![Three examples](/assets/portfolio/tutorials/foundation-models--several-dates-04.webp){: loading="lazy"}

**Figure D4.** One 6.7 km chip per hurricane. a, b, Composites before and after landfall; c, aerial forest survey; d-f, change of every 480 m patch when the two images are read separately, together, and together from the same slot, as a percentile among all patches of the storm for that way of reading. White: not usable. Chosen by a fixed rule: the most balanced number of damaged and undamaged forest patches among chips with at least 180 of 196 usable patches.

|  | storm | chip | way | auc | damaged | undamaged |
|---|---|---|---|---|---|---|
| 0 | ida2021 | 2121 | separate | 0.23 | 32 | 85 |
| 1 | ida2021 | 2121 | joint | 0.40 | 32 | 85 |
| 2 | ida2021 | 2121 | same slot | 0.41 | 32 | 85 |
| 3 | laura2020 | 2875 | separate | 0.51 | 61 | 108 |
| 4 | laura2020 | 2875 | joint | 0.40 | 61 | 108 |
| 5 | laura2020 | 2875 | same slot | 0.41 | 61 | 108 |
| 6 | michael2018 | 1197 | separate | 0.38 | 22 | 5 |
| 7 | michael2018 | 1197 | joint | 0.31 | 22 | 5 |
| 8 | michael2018 | 1197 | same slot | 0.25 | 22 | 5 |

### Interpretation

The maps of the three ways of reading look much alike; no new pattern appears. **Inside these chips, neither way finds the damaged patches**: AUC 0.23 to 0.51, at or below guessing. The survey marks broad areas, drawn from an aircraft, and other changes on the ground are just as large. This agrees with the earlier result that the embeddings find the damaged region and not the exact spot. Three chips are an illustration and not a test.

# Part 2 · Describing a place from three dates
## Step 4 · Finding the place again, and tree cover

![Part 2 · Describing a place from three dates](/assets/portfolio/tutorials/foundation-models--several-dates-05.webp){: loading="lazy"}

**Figure D5.** Do three dates read together describe a place better? Two sets of three clear dates for each of 447 (Ida area) and 663 (Michael area) places. a, Share of sets whose most similar set shows the same place. b, Distance between the two sets of a place divided by the median distance between places. c, Tree cover of 480 m patches read by ridge regression on held-out 40 km blocks. d-f, Paired differences to reading each date alone and averaging. Bars: 95 % intervals from 40 km blocks. The Laura area has too few places with six clear days.

|  | value | difference |  |  |
|---|---|---|---|---|
| storm | Ida 2021 | Michael 2018 | Ida 2021 | Michael 2018 |
| way |  |  |  |  |
| joint | 0.579 [0.531, 0.634] | 0.532 [0.475, 0.587] | -0.110 [-0.149, -0.071] | -0.085 [-0.113, -0.059] |
| repeated | 0.246 [0.208, 0.288] | 0.268 [0.221, 0.318] | -0.443 [-0.497, -0.389] | -0.350 [-0.391, -0.309] |
| reversed | 0.575 [0.525, 0.630] | 0.534 [0.473, 0.593] | -0.114 [-0.158, -0.072] | -0.084 [-0.114, -0.057] |
| separate | 0.689 [0.643, 0.736] | 0.618 [0.563, 0.672] |  |  |
| single | 0.290 [0.250, 0.333] | 0.303 [0.251, 0.356] | -0.399 [-0.453, -0.343] | -0.314 [-0.355, -0.277] |

### Interpretation

**Averaging separate embeddings gives the most stable description.** It finds 11 (Ida area) and 9 (Michael area) percentage points more places again than reading together, and the two sets of a place lie closer together. A likely reason is that averaging cancels what is particular to a day, such as haze or the satellite, while in a joint input one unusual image can affect the embeddings of the others. This test does not prove that explanation.

**More dates matter more than the way of reading them.** One date finds 29 % and 30 %. Repeating one image three times does not help (25 % and 27 %), so the gain comes from the new images and not from the longer input.

**Tree cover can be read equally well.** Together against separate: -0.004 [-0.007, +0.000] and +0.004 [+0.001, +0.008] in R². The second is reliable, but too small to matter. One date is worse by 0.02 and 0.03.

**What it does not show.** The dates come from the same season: 71 % (Ida area) and 79 % (Michael area) of the sets mix the same weeks of two years, and the others span 25 and 40 days (median). Dates spread over a growing season could favour reading together, because the sequence then carries information. Fine-tuning could also change the result, although the project's earlier crop test with a fine-tuned 300M model found no gain either.
{% endraw %}

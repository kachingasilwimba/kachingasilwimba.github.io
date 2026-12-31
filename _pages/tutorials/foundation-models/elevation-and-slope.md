---
layout: tutorial
title: "What do Earth-observation encoders know about elevation and slope?"
permalink: /geoai/foundation-models/elevation-and-slope/
description: "Probe four frozen encoders for elevation, relief and slope, without giving any of them height or location."
track: foundation-models
number: 18
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/elevation_slope_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--elevation-and-slope-01.webp
minutes: 8
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Probe four frozen encoders for elevation, relief and slope, without giving any of them height or location.

| **Question** | How much of the terrain can be read from the features of ordinary optical images? |
| **Data** | 3,854 HLS chips across the contiguous US, with Copernicus elevation; whole regions held out |
| **Notebook** | [`notebooks/elevation_slope_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/elevation_slope_comparison.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** None of these models is given height here. How much of the terrain can still be read from their frozen features of ordinary optical images, and does
Prithvi-EO-2.0-600M-TL hold more of it than OlmoEarth-L, TerraMind-L and DOFA-L?

**Pretraining matters for this question.** OlmoEarth-L and TerraMind-L had elevation among their pretraining targets; Prithvi and DOFA did not.

## Methods

**Images.** 3,854 HLS chips of 224 x 224 px (30 m, 6.7 km) from the crop-type dataset, spread over the contiguous United States; six bands, three dates in one growing season.

**Truth.** Copernicus GLO-30 elevation, resampled to each chip's grid; slope from its 30 m gradient. Averages per 480 m patch (14 x 14 per chip) of three quantities:
* **Elevation** (m). Partly guessable from the region alone: the High Plains look different from the Midwest.
* **Relief** (m): elevation minus the chip's mean, that is, which parts of the scene are high and which low. The region does not give this away.
* **Slope** (degrees): mean of the patch's 30 m slopes.

**Features.** Each date goes through the frozen encoder separately and the last-layer tokens are averaged over the dates. **No model gets location or true dates.** Prithvi-TL can take both, but the
location would give elevation away. OlmoEarth-L cannot run without a month and gets September for every image. Its input handling is described in `scripts/olmo_hls.py`.

**Probes.** The same two on every encoder, predicting the three quantities together:
* *linear*: one linear layer per token; shows what the features state directly;
* *small head*: two transformer layers over the chip's tokens; shows what can be worked out from them with context.

Predictions are made on each encoder's own token grid and averaged to the 480 m patches. **Baseline without a model:** mean and spread of the six bands in each patch and date, given to the same probes.

**Testing.** Five folds of whole 2 x 2 degree blocks: no chip is predicted by a probe trained in its block. Three seeds. Score: R2 (1 = perfect, 0 = no better than the overall mean), plus RMSE.
Intervals: 95 % bootstrap over the blocks, paired between models, and over seeds. *Reliable* = the interval of a difference excludes zero; no correction for the number of comparisons.

**Limits set by the data.** Farmland is mostly gentle: mean slope 2.6 degrees, 11 % of the patches above 5 degrees. GLO-30 is a *surface* model, so trees and buildings count as height and
add slope at forest edges.

## Step 1 · Where the chips are

Chip mean elevation (**a**) and slope (**b**).

![Where the chips are](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-01.webp){: loading="lazy"}

<!-- interpretation 1 -->
**Interpretation.** The chips follow the farmland: dense in the Midwest and the South-East, sparse in the West. **Elevation and region go together** (high plains in the west, low ground in the east), so a model can score on elevation by recognising the region. That is why relief and slope are
the more telling tests. Really steep chips are few and mostly in the north-west.

## Step 2 · How well can terrain be read from the features?

R2 on held-out ground, for the linear probe (top) and the small head (bottom). Filled markers: Prithvi-600M-TL, or reliably different from it.

![How well can terrain be read from the features?](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-02.webp){: loading="lazy"}

| head | linear | small |  |  |  |  |
|---|---|---|---|---|---|---|
| target | elevation | relief | slope | elevation | relief | slope |
| Model |  |  |  |  |  |  |
| Prithvi-600M-TL | 0.678 | 0.564 | 0.765 | 0.849 | 0.788 | 0.831 |
| OlmoEarth-L | 0.672 | 0.088* | 0.460* | 0.812* | 0.276* | 0.620* |
| TerraMind-L | 0.626* | 0.138* | 0.504* | 0.818* | 0.424* | 0.677* |
| DOFA-L | 0.582* | 0.074* | 0.395* | 0.714* | 0.208* | 0.511* |
| Reflectance (no model) | 0.385* | 0.021* | 0.231* | 0.779* | 0.206* | 0.547* |

<!-- interpretation 2 -->
**Interpretation.** **Prithvi-600M-TL holds far more terrain information than the others.** With the small head it explains 0.79 of the relief and 0.83 of the slope variation; the next best, TerraMind-L, reaches 0.42 and 0.68, OlmoEarth-L 0.28 and
0.62. All these gaps are reliable, with both probes. Its slope error is 0.9 degrees against 1.3 to 1.6. The linear probe makes the contrast sharper still (0.56 against at most
0.14 for relief): in Prithvi's tokens high and low ground are stated almost directly.

**Elevation separates the models much less** (0.71 to 0.85), and plain reflectance already reaches 0.78: most of it is recognition of the region.

**DOFA-L adds nothing here over plain reflectance** once the small head can use context; OlmoEarth-L and TerraMind-L do, reliably, on relief and slope. Having elevation among the pretraining targets, as OlmoEarth-L and TerraMind-L had, did not bring them level.

## Step 3 · Steep ground

Slope predicted by the small head, by true slope: mean error (**a**; below zero = too flat) and RMSE (**b**).

![Steep ground](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-03.webp){: loading="lazy"}

|  |  | model | Prithvi-600M-TL | OlmoEarth-L | TerraMind-L | DOFA-L | Reflectance (no model) |
|---|---|---|---|---|---|---|---|
| from | to | patches |  |  |  |  |  |
| 0 | 1 | 189303 | 0.20 | 0.40 | 0.38 | 0.64 | 0.52 |
| 1 | 2 | 175192 | 0.21 | 0.33 | 0.32 | 0.53 | 0.40 |
| 2 | 5 | 309889 | -0.07 | -0.10 | -0.10 | -0.12 | -0.09 |
| 5 | 10 | 73644 | -0.89 | -1.38 | -1.37 | -1.85 | -1.55 |
| 10 | 90 | 7356 | -1.72 | -5.78 | -4.83 | -7.00 | -6.38 |

<!-- interpretation 3 -->
**Interpretation.** **Every model draws steep ground too flat**, as expected when steep patches are rare in training. Above 10 degrees Prithvi-600M-TL is 1.7 degrees too low on average; the others are 4.8 to 7.0 too low. Only
7,356 patches (1 %) are that steep, so this class says little about mountains.

## Step 4 · Is the difference real, and where does it come from?

Small head, relief and slope. *Earlier layer*: tokens after three quarters of the blocks instead of the last. *Pixels shuffled*: the pixels inside every 16 px patch are put in random order
before the encoder sees them; colours stay, texture and shading go. *Random weights*: the same architecture without pretraining. *Prithvi-300M-TL*: the smaller model of the family.

![Is the difference real, and where does it come from?](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-04.webp){: loading="lazy"}

<!-- interpretation 4 -->
**Interpretation.** **The gap holds, and it is learned.**
* *Pretraining, not architecture:* with random weights relief falls to 0.06 and slope to 0.34, below plain reflectance.
* *Fine detail inside the patches:* with shuffled pixels relief falls from 0.79 to 0.37. Shading of slopes and the shape of valleys and streams are both destroyed by this, so the check cannot say which of them the model uses.
* *Not size:* Prithvi-300M-TL cannot be told apart from Prithvi-600M-TL.
* *Not the layer:* at three quarters of the depth OlmoEarth-L, TerraMind-L and DOFA-L stay as far behind as at the last layer.

A plausible reason, not tested here: Prithvi was pretrained on HLS images at 30 m, the kind used here, to rebuild hidden pixels, which rewards keeping shading. OlmoEarth-L and TerraMind-L learned mostly from finer Sentinel-2 images.

## Step 5 · Example maps

The chips with the median, the 90th and the 99th percentile of mean slope (a fixed rule). Relief and slope from the small head, mean of the three seeds; same colour scale along a row.

![Example maps](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-05.webp){: loading="lazy"}

![Example maps](/assets/portfolio/tutorials/foundation-models--elevation-and-slope-06.webp){: loading="lazy"}

<!-- interpretation 5 -->
**Interpretation.** In the gentle scene (top) only Prithvi-600M-TL places the ridges and the low ground correctly; the others give an almost flat map. Where a river or valley is obvious (middle, bottom) all models find it, and even plain reflectance does, because water and valley floors look different.
Prithvi-600M-TL's maps are smoother than the truth and understate the extremes. Three chips illustrate the scores; they do not add evidence.

## Findings

1. **Prithvi-600M-TL knows most about terrain, by a wide margin.** Relief R2 0.79 against 0.42 (TerraMind-L), 0.28 (OlmoEarth-L) and 0.21 (DOFA-L); slope 0.83 against 0.68, 0.62 and 0.51.
2. **It learned this in pretraining, from detail inside the patches.** Random weights lose almost all of it, shuffled pixels about half. The smaller Prithvi-300M-TL is just as good.
3. **Reading an earlier layer does not help the other models.**
4. **Elevation in metres is a poor test**: most of it can be guessed from the region, and plain reflectance reaches 0.78.
5. **These are not usable height maps.** Typical errors of Prithvi-600M-TL are 140 m in elevation, 9 m in relief and 0.9 degrees in slope. Free elevation data are far better; the result is about what the features contain.

**What it means for use.** Prithvi's features already carry relief and slope when HLS images are the input. The other three may gain more from an elevation or slope map as an extra input; this was not tested.

**Caveats.** Gentle farmland in the contiguous United States, HLS images at 30 m, one 6.7 km chip size; mountains and other sensors may differ. The elevation data include trees and buildings. OlmoEarth-L ran with copied bands, one fixed month and larger images than advised; its crops version was not tried here.
{% endraw %}

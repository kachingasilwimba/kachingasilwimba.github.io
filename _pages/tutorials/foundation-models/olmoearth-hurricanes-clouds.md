---
layout: tutorial
title: "OlmoEarth-L against Prithvi-EO-2.0-300M-TL: three hurricanes and cloud filling"
permalink: /geoai/foundation-models/olmoearth-hurricanes-clouds/
description: "Compare OlmoEarth-L with the Prithvi of the same size on three hurricanes and on cloud filling."
track: foundation-models
number: 16
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/olmoearth_vs_prithvi300tl_storm_cloud.ipynb
image: /assets/portfolio/tutorials/foundation-models--olmoearth-hurricanes-clouds-01.webp
minutes: 9
level: "Advanced"
compute: "No new training; CPU only"
---
{% raw %}
> Compare OlmoEarth-L with the Prithvi of the same size on three hurricanes and on cloud filling.

| **Question** | At nearly the same size, which encoder responds better to hurricanes: OlmoEarth-L or Prithvi-300M-TL? |
| **Data** | Finished runs of the hurricane and cloud comparisons |
| **Notebook** | [`notebooks/olmoearth_vs_prithvi300tl_storm_cloud.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/olmoearth_vs_prithvi300tl_storm_cloud.ipynb) |
| **Compute** | No new training; CPU only |
| **Level** | Advanced |

## The question and the set-up

**Question.** At nearly the same size, which frozen encoder responds better to hurricane damage, and whose features fill cloud gaps better?

| Model | Encoder size | Pretraining | Patch, tokens per 224 px chip | Date input here |
|---|---|---|---|---|
| **Prithvi-EO-2.0-300M-TL** (reference) | 304 M | masked autoencoder on HLS | 16 px, 14 x 14 | storms: date and location; clouds: no |
| **OlmoEarth-v1-Large** | 308 M | predicting hidden data in feature space; Sentinel-1/2, Landsat, maps | 8 px, 28 x 28 | storms: month; clouds: always September |

Prithvi-EO-2.0-600M-TL (631 M) is shown for context. Its own comparison with OlmoEarth-L is in [prithvi600 storm cloud comparison](/geoai/foundation-models/prithvi-600m-hurricanes-clouds/).

## Methods

**No new training.** All embeddings and cloud-filling heads come from finished runs. Patches, test cases and scores are those of the earlier notebooks; only the reference model changes.

**Images.** HLS surface reflectance, 30 m, six bands, chips of 224 x 224 px (6.7 km). Both encoders are **frozen**.

**Storms** (Ida 2021, Laura 2020, Michael 2018). The *change* of a 480 m patch is 1 - cosine similarity between its embedding before and after landfall. The **storm effect** is
the change in the storm year minus the change over the same weeks of a storm-free year. Three tests:
* **Forest survey:** AUC, the chance that a forest patch mapped as damaged by the US Forest Service scores higher than an undamaged one (0.5 = guessing).
* **Gust:** Spearman rank correlation of the storm effect with the highest gust in 5 km cells, over the whole state and within counties.
* **Hit against control counties:** AUC of the ten hardest-hit against ten spared counties.

*NDVI loss*, the drop in greenness, is a reference without a model.

**Cloud filling.** Patches of a clear post-storm image are hidden in the shape of a real cloud (*partly hidden*) or completely (*fully hidden*). A small transformer head (about 14 M parameters)
gets the frozen features of the hidden image and of an earlier image and predicts the hidden reflectance. Same design, training chips, masks, steps and seeds (0-2) for both encoders.
Score: RMSE of the hidden clear land patches (reflectance x 10,000), and the NDVI error.

**OlmoEarth-L on HLS.** The six bands go in as Sentinel-2; missing bands copy the nearest band and the 60 m group is masked. Its 8 px patches give four tokens per 480 m patch: their storm
distances are averaged, and in cloud filling its head gets four times as many tokens as Prithvi-300M-TL's. This was fixed before any score was read; step 5 tries other choices.

**Uncertainty.** 95 % bootstrap intervals, 2,000 draws, paired between models. Whole 20 km blocks of ground are redrawn (counties for the hit/control test), and for clouds the seeds too.
*Reliable* means that the interval of a difference excludes zero. No correction for the number of comparisons.

## Step 1 · Does the storm effect find damaged forest?

Forest patches only (tree cover of at least 50 %). **a** the storm effect; **b** the storm-year change without subtracting the storm-free year; **c** the change in the storm-free year alone, a placebo that should sit near 0.5.

![Does the storm effect find damaged forest?](/assets/portfolio/tutorials/foundation-models--olmoearth-hurricanes-clouds-01.webp){: loading="lazy"}

| storm | Prithvi-300M-TL | OlmoEarth-L | OlmoEarth-L minus Prithvi-300M-TL |
|---|---|---|---|
| Ida (2021) | 0.696 | 0.682 | -0.014 [-0.055, +0.014] |
| Laura (2020) | 0.657 | 0.728 | +0.072 [+0.053, +0.090] reliable |
| Michael (2018) | 0.840 | 0.898 | +0.058 [+0.047, +0.076] reliable |

<!-- interpretation 1 -->
**Interpretation.** **With the storm-free year subtracted, OlmoEarth-L separates damaged forest reliably better for Laura and Michael**; for Ida the two are level (Ida / Laura / Michael: 0.68 / 0.73 / 0.90 against 0.70 / 0.66 / 0.84).

**On the storm-year change alone they cannot be told apart in any storm** (0.86 / 0.79 / 0.93 against 0.86 / 0.79 / 0.94). Both see the damage equally well; the subtraction costs Prithvi-300M-TL more. For Michael the reason is visible in panel c: Prithvi-300M-TL already ranks the damaged
forest higher in the storm-free year (0.73 against 0.65), which for this storm lies *after* the landfall. For Laura the placebo scores are equal, so the cause is not visible there.

Raw scores are also higher without the subtraction for both encoders. NDVI loss stays ahead of both for Ida.

## Step 2 · Does it follow the wind, and does it separate hard-hit counties?

**a, b** Spearman correlation of the storm effect with the highest gust in 5 km cells, over the whole state and within counties. **c** AUC of ten hard-hit against ten spared counties; with so few counties the intervals are wide.

![Does it follow the wind, and does it separate hard-hit counties?](/assets/portfolio/tutorials/foundation-models--olmoearth-hurricanes-clouds-02.webp){: loading="lazy"}

| storm | Prithvi-300M-TL | OlmoEarth-L | OlmoEarth-L minus Prithvi-300M-TL |
|---|---|---|---|
| Ida (2021) | 0.048 | 0.043 | -0.005 [-0.030, +0.020] |
| Laura (2020) | 0.254 | 0.321 | +0.068 [+0.028, +0.107] reliable |
| Michael (2018) | 0.455 | 0.544 | +0.089 [+0.055, +0.123] reliable |

<!-- interpretation 2 -->
**Interpretation.** **Over the whole state OlmoEarth-L follows the wind reliably better for Laura and Michael** (0.04 / 0.32 / 0.54 against 0.05 / 0.25 / 0.45). For Ida neither follows it. **Inside counties there is no reliable difference**, and only Laura shows a clear correlation for either model.

OlmoEarth-L is nominally higher on the hit counties in all three storms (0.89 / 0.72 / 0.90 against 0.85 / 0.61 / 0.88), never reliably: ten against ten counties cannot settle it.

## Step 3 · Which features fill clouds better?

**a, b** RMSE on the same hidden patches, all storms together (small circles: single seeds). Grey methods have no head trained here. **c, d** the difference to Prithvi-300M-TL by storm; left of zero = better than Prithvi-300M-TL.

![Which features fill clouds better?](/assets/portfolio/tutorials/foundation-models--olmoearth-hurricanes-clouds-03.webp){: loading="lazy"}

| storm | Prithvi-300M-TL | OlmoEarth-L | OlmoEarth-L minus Prithvi-300M-TL |
|---|---|---|---|
| All storms | 223.6 | 219.5 | -4.0 [-5.7, -2.2] reliable |
| Ida (2021) | 219.4 | 212.6 | -6.8 [-9.8, -3.7] reliable |
| Laura (2020) | 272.5 | 270.7 | -1.9 [-5.5, +1.7] |
| Michael (2018) | 206.6 | 203.5 | -3.1 [-5.4, -0.9] reliable |

| subset | Prithvi-300M-TL | OlmoEarth-L | OlmoEarth-L minus Prithvi-300M-TL |
|---|---|---|---|
| all hidden patches | 0.0395 | 0.0421 | +0.0025 [+0.0016, +0.0034] reliable |
| damaged patches | 0.0756 | 0.0778 | +0.0022 [-0.0009, +0.0060] |

<!-- interpretation 3 -->
**Interpretation.** **OlmoEarth-L fills clouds slightly but reliably better**: -4.0 [-5.7, -2.2] on partly hidden and -3.1 [-4.7, -1.4] on fully hidden chips, 1-2 % of the error. The gain is clearest for Ida; for Laura it is not reliable in either setting, for Michael only on partly hidden chips.

**Vegetation goes the other way.** Over all hidden patches Prithvi-300M-TL has the smaller NDVI error (0.0395 against 0.0421, reliable); where greenness was lost the two are level. A lower error in single bands does not guarantee a better ratio between bands.

OlmoEarth-L's gain is about the size of the step from Prithvi-300M-TL to 600M-TL. Both are dwarfed by Prithvi-300M-TL's own reconstruction decoder on partly hidden chips (159), which was pretrained for this task.

## Step 4 · Example fills

The first partly hidden test chip of each storm with 30-70 % hidden, a fixed rule. White outline: hidden area, filled with the seed-0 head. Same contrast along a row.

![Example fills](/assets/portfolio/tutorials/foundation-models--olmoearth-hurricanes-clouds-04.webp){: loading="lazy"}

<!-- interpretation 4 -->
**Interpretation.** Both encoders bring back rivers, roads and the main land cover from the earlier image, and both fills are blurred. In Ida's chip Prithvi-300M-TL spreads bright spots too widely, while OlmoEarth-L leaves some patches flat grey, probably where the earlier image is missing too. Neither can know about the bright field in Laura's
truth image, which is absent from the earlier one. Three chips illustrate the scores; they do not decide between the models.

## Step 5 · Do the results depend on how OlmoEarth-L was fed?

Each test repeated with one choice changed. A star marks a reliable difference to Prithvi-300M-TL (last row). *Tokens averaged first* applies to the storms only.

| model | survey AUC, Ida (2021) | survey AUC, Laura (2020) | survey AUC, Michael (2018) | gust, Ida (2021) | gust, Laura (2020) | gust, Michael (2018) | cloud RMSE, Fully hidden | cloud RMSE, Partly hidden |
|---|---|---|---|---|---|---|---|---|
| OlmoEarth-L as used | 0.68 | 0.73* | 0.90* | 0.04 | 0.32* | 0.54* | 241.3* | 219.5* |
| Tokens averaged first | 0.65* | 0.72* | 0.88* | 0.02 | 0.30 | 0.52* | - | - |
| 60 m bands filled | 0.68 | 0.72* | 0.89* | 0.04 | 0.30* | 0.54* | 242.0* | 220.4* |
| Four 112 px crops | 0.66* | 0.73* | 0.90* | 0.05 | 0.22 | 0.55* | 234.8* | 214.7* |
| Prithvi-300M-TL | 0.70 | 0.66 | 0.84 | 0.05 | 0.25 | 0.45 | 244.4 | 223.6 |

<!-- interpretation 5 -->
**Interpretation.** **Robust:** the forest result for Laura and Michael, the wind result for Michael, and the lead on cloud filling hold in every version.
**Not robust:** the wind result for Laura is reliable in two of the four versions, and for Ida's forest OlmoEarth-L becomes reliably *worse* in two of them.

Four crops give OlmoEarth-L a clearer lead on clouds, reliable in every storm and setting (-8.9 [-10.6, -7.2] and -9.6 [-11.0, -8.3], about 4 %). Prithvi-300M-TL was not given alternative set-ups, so this row shows OlmoEarth-L's potential, not a like-for-like gap.

## Findings

1. **Hurricanes: OlmoEarth-L is ahead for two of three storms, once the storm-free year is subtracted.** Forest survey AUC, Ida / Laura / Michael: 0.68 / 0.73 / 0.90 against 0.70 / 0.66 / 0.84, reliable for Laura and Michael however it is fed.
2. **In the storm year alone the two are level** (0.86 / 0.79 / 0.93 against 0.86 / 0.79 / 0.94). OlmoEarth-L's advantage lies in how the storm-free year is handled, not in seeing more damage.
3. **Wind: ahead over the whole state for Laura and Michael, level inside counties.** The Laura result depends on how OlmoEarth-L is fed.
4. **Cloud filling: OlmoEarth-L is reliably better, by 1-2 %** (RMSE 220 against 224 partly hidden, 241 against 244 fully hidden); about 4 % with four small crops. Prithvi-300M-TL keeps the smaller NDVI error over all hidden patches.
5. **The best tool for partly hidden images is still Prithvi-300M-TL with its own pretrained decoder** (159).

**What it means for use.** For change after a storm, either encoder works if the storm-year change is used directly; with a storm-free year subtracted, OlmoEarth-L is the safer choice. For cloud filling the encoders differ little; how the gap is filled matters far more.

**Caveats.** Three storms in the south-eastern United States. The models are the same size, but OlmoEarth-L works with four times the tokens per area, which costs more computing and may explain part of its lead. Prithvi-300M-TL got exact dates and locations for the storms, OlmoEarth-L only the month and
copied stand-ins for missing bands. Many comparisons were made without correction, and the same test data were used in earlier comparisons.
{% endraw %}

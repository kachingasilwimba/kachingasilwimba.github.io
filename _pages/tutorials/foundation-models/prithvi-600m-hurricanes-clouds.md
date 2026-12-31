---
layout: tutorial
title: "Prithvi-EO-2.0-600M-TL against OlmoEarth, TerraMind and DOFA: three hurricanes and cloud filling"
permalink: /geoai/foundation-models/prithvi-600m-hurricanes-clouds/
description: "Take Prithvi-600M-TL as the reference and compare how four frozen encoders respond to hurricane damage and fill cloud gaps."
track: foundation-models
number: 15
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_storm_cloud_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-01.webp
minutes: 13
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Take Prithvi-600M-TL as the reference and compare how four frozen encoders respond to hurricane damage and fill cloud gaps.

| **Question** | How does the largest Prithvi compare with OlmoEarth-L, TerraMind-L and DOFA-L on hurricanes and cloud filling? |
| **Data** | The hurricane patches and cloud-test chips of Part 2 |
| **Notebook** | [`notebooks/prithvi600_storm_cloud_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_storm_cloud_comparison.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Questions.** (1) When a frozen encoder looks at the ground before and after a hurricane, whose embeddings change where the damage is?
(2) When clouds hide part of an image, whose features let a small trained head fill the gap best? Prithvi-EO-2.0-600M-TL is the reference throughout.

| Model | Encoder size | Pretraining | Patch, tokens per 224 px chip | Date input here |
|---|---|---|---|---|
| **Prithvi-EO-2.0-600M-TL** | 631 M | masked autoencoder on HLS | 14 px, 16 x 16 | storms: yes, with location; clouds: no |
| **OlmoEarth-v1-Large** | 308 M | predicting hidden data in feature space; Sentinel-1/2, Landsat, maps | 8 px, 28 x 28 | storms: month; clouds: always September |
| **TerraMind-1.0-large** | 304 M | any-to-any generation across sensors | 16 px, 14 x 14 | none |
| **DOFA-large** | 337 M | masked autoencoder over many sensors | 16 px, 14 x 14 | none |

## Methods

**Images.** HLS surface reflectance, 30 m, six bands, chips of 224 x 224 px (6.7 km). All encoders are **frozen** and see the same chips.

**Storms.** Ida (2021), Laura (2020), Michael (2018). For each 480 m patch the *change* is 1 - cosine similarity between its embedding before and after
landfall. The **storm effect** is the change in the storm year minus the change over the same weeks of a storm-free year, which removes ordinary seasonal
change. Patches need 90 % clear pixels in all four images and less than 30 % water. Three tests, from the most to the least direct:
* **Forest survey:** AUC, the chance that a forest patch mapped as damaged by the US Forest Service scores higher than an undamaged one (0.5 = guessing).
* **Gust:** Spearman rank correlation of the storm effect with the highest gust in 5 km cells, over the whole state and within counties.
* **Hit against control counties:** AUC of the ten hardest-hit against ten spared counties.

*NDVI loss*, the drop in greenness, is shown as a reference that needs no model.

**Cloud filling.** Patches of a clear post-storm image are hidden, in the shape of a real cloud (*partly hidden*) or completely (*fully hidden*). A small
transformer head (about 14 M parameters) gets the frozen features of the hidden image and of an earlier image and predicts the hidden reflectance. Head design,
training chips, masks, 6,000 steps and seeds 0-2 are the same for every encoder. Score: RMSE of the hidden clear land patches (reflectance x 10,000).

**What had to differ for OlmoEarth-L** (`scripts/olmo_hls.py`, fixed before any score was computed):
* The six HLS bands go in as Sentinel-2. Red-edge and broad-NIR bands, which these data lack, copy the nearest band; the 60 m band group is masked out.
* Its largest patch is 8 px, so four tokens cover a 480 m patch. Storms: their four distances are averaged, the rule also used to bring Prithvi-600M-TL
  onto this grid. Clouds: the head works on the model's own token grid, as for Prithvi-600M-TL, and so gets more tokens from OlmoEarth-L than from the others.
* Step 6 repeats every test with other choices.

**Uncertainty.** 95 % bootstrap intervals, 2,000 draws, paired between models. Neighbouring patches are alike, so whole 20 km blocks of ground are redrawn
(counties for the hit/control test); for cloud filling the three seeds are redrawn too. *Reliable* means that the interval of a difference excludes zero. The
intervals are not corrected for the number of comparisons.

# Part A · Three hurricanes

## Step 1 · Does the storm effect find damaged forest?

Forest patches only (tree cover of at least 50 %). Damaged = at least half of the patch lies in a hurricane-damage polygon of the Forest Service's aerial survey.
**a** the storm effect; **b** the storm-year change without subtracting the storm-free year; **c** the change in the storm-free year alone, a placebo that should sit near 0.5.

![Does the storm effect find damaged forest?](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-01.webp){: loading="lazy"}

| storm | forest patches | damaged | blocks |
|---|---|---|---|
| Ida (2021) | 174842 | 2058.0 | 304.0 |
| Laura (2020) | 72909 | 5108.0 | 282.0 |
| Michael (2018) | 115765 | 556.0 | 221.0 |

| signal | effect | d_storm | effect | d_storm | effect | d_storm |
|---|---|---|---|---|---|---|
| storm | ida2021 | ida2021 | laura2020 | laura2020 | michael2018 | michael2018 |
| Model |  |  |  |  |  |  |
| Prithvi-600M-TL | 0.65 | 0.84 | 0.63 | 0.77 | 0.81 | 0.94 |
| OlmoEarth-L | 0.68 | 0.86* | 0.73* | 0.79* | 0.90* | 0.93 |
| TerraMind-L | 0.50* | 0.77* | 0.65* | 0.74* | 0.72* | 0.85* |
| DOFA-L | 0.47* | 0.72* | 0.64 | 0.69* | 0.62* | 0.72* |
| NDVI loss (no model) | 0.93* | 0.95* | 0.75* | 0.75 | 0.82 | 0.95 |

<!-- interpretation 1 -->
**Interpretation.** **OlmoEarth-L separates damaged forest at least as well as Prithvi-600M-TL.** Storm effect, Ida / Laura / Michael: 0.68 / 0.73 / 0.90 against 0.65 / 0.63 / 0.81, reliably higher for Laura and Michael.
TerraMind-L (0.50 / 0.65 / 0.72) and DOFA-L (0.47 / 0.64 / 0.62) are reliably lower for Ida and Michael; for Ida they do no better than guessing.

**Much of OlmoEarth-L's lead comes from the subtraction of the storm-free year.** On the storm-year change alone the two are close (0.86 / 0.79 / 0.93 against 0.84 / 0.77 / 0.94). In panel c Prithvi-600M-TL already "sees"
Michael's damaged forest in the storm-free year (0.76 against 0.65); that year is 2021, after the storm, when salvage and regrowth were changing the same
stands. Subtracting this penalises it. For Ida every encoder has a placebo well above 0.5, so part of what looks like damage is a lasting difference between the two areas.

**A drop in greenness is still hard to beat**: NDVI loss is far ahead for Ida and nominally ahead of every encoder for Laura; for Michael OlmoEarth-L is higher.

## Step 2 · Does it follow the wind?

Spearman rank correlation between the storm effect and the highest gust in 5 km cells: over the whole state (**a**) and within counties (**b**), where the broad contrast between hard-hit and spared regions is removed.

![Does it follow the wind?](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-02.webp){: loading="lazy"}

| test | gust_rho | gust_rho_within_county | gust_rho | gust_rho_within_county | gust_rho | gust_rho_within_county |
|---|---|---|---|---|---|---|
| storm | ida2021 | ida2021 | laura2020 | laura2020 | michael2018 | michael2018 |
| Model |  |  |  |  |  |  |
| Prithvi-600M-TL | 0.02 | -0.01 | 0.27 | 0.11 | 0.43 | 0.02 |
| OlmoEarth-L | 0.04* | 0.01 | 0.32* | 0.13 | 0.54* | 0.02 |
| TerraMind-L | -0.04* | -0.01 | 0.24 | 0.12 | 0.44 | 0.01 |
| DOFA-L | -0.07* | -0.03 | 0.16* | 0.03* | 0.39* | -0.06* |
| NDVI loss (no model) | 0.39* | 0.04 | 0.16* | 0.14 | 0.37 | 0.03 |

<!-- interpretation 2 -->
**Interpretation.** **Over the whole state OlmoEarth-L follows the wind reliably better than Prithvi-600M-TL in all three storms** (0.04 / 0.32 / 0.54 against 0.02 / 0.27 / 0.43). For Ida this has little meaning: both intervals include zero, and only NDVI loss
follows the gust (0.39). DOFA-L is reliably lower in all three. **Within counties the lead disappears**: OlmoEarth-L, TerraMind-L and Prithvi-600M-TL cannot be told apart, and only Laura shows a clear correlation
(-0.01 / 0.11 / 0.02 for Prithvi-600M-TL). The models find the damaged region, not the local pattern of the wind inside a county.

## Step 3 · Hit against control counties, and where the models agree

Left: AUC of the ten hardest-hit against the ten spared counties. With ten against ten the intervals are wide. Right: rank correlation of the patch-level storm effect between models (mean of the three storms).

![Hit against control counties, and where the models agree](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-03.webp){: loading="lazy"}

| storm | ida2021 | laura2020 | michael2018 |
|---|---|---|---|
| Prithvi-600M-TL | 0.81 | 0.67 | 0.86 |
| OlmoEarth-L | 0.89 | 0.72 | 0.90 |
| TerraMind-L | 0.75 | 0.67 | 0.84 |
| DOFA-L | 0.72 | 0.58 | 0.80 |
| NDVI loss (no model) | 1.00 | 0.61 | 0.72 |

<!-- interpretation 3 -->
**Interpretation.** With ten against ten counties no encoder differs reliably from Prithvi-600M-TL. OlmoEarth-L is nominally highest of the encoders in every storm (0.89 / 0.72 / 0.90), in line with steps 1 and 2 but not independent of them. **Prithvi-600M-TL, OlmoEarth-L and
TerraMind-L largely agree on where the ground changed** (rank correlations of about 0.7); DOFA-L stands apart (about 0.4), and all four agree only weakly with NDVI loss, so they respond to more than lost greenness.

## Step 4 · Maps of the storm effect

Mean storm effect of each 6.7 km chip, standardised per model and storm (0 = the state's average patch). Same colour scale everywhere; the star marks the landfall.

![Maps of the storm effect](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-04.webp){: loading="lazy"}

<!-- interpretation 4 -->
**Interpretation.** The maps agree on the main pattern: strong change around Ida's landfall in south-east Louisiana, in the south-west and north-west for Laura, and in a narrow band inland from Michael's landfall. **OlmoEarth-L shows the strongest contrast**, in both directions: its
deep blue areas (central Louisiana, north-east Florida) are places that changed *more* in the storm-free year. Red away from the track, such as north Louisiana for Ida, is a false alarm shared by the models. White areas had no clear image or are water.

# Part B · Cloud filling

## Step 5 · Which features fill the gap best?

RMSE on the same hidden patches, all storms together. Grey: methods without a head trained here. Prithvi-300M-TL's own decoder is the reconstruction decoder it was
pretrained with; it is listed for scale and is not a frozen-encoder-plus-head entry.

![Which features fill the gap best?](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-05.webp){: loading="lazy"}

![Which features fill the gap best?](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-06.webp){: loading="lazy"}

| subset | all hidden patches | damaged patches |
|---|---|---|
| Prithvi-600M-TL | 0.039 | 0.074 |
| OlmoEarth-L | 0.042* | 0.078* |
| TerraMind-L | 0.043* | 0.079* |
| DOFA-L | 0.051* | 0.090* |
| Copy earlier image | 0.072* | 0.180* |
| Similar land | 0.058* | 0.137* |
| Prithvi-300M-TL's own decoder | 0.047* | 0.108* |

<!-- interpretation 5 -->
**Interpretation.** **Prithvi-600M-TL and OlmoEarth-L are practically level.** OlmoEarth-L's error is -1.6 [-3.0, -0.4] on partly hidden chips (slightly better) and +2.5 [+0.8, +4.3] on fully hidden ones (slightly worse): reliable, but about 1 % of the error.
**TerraMind-L and DOFA-L are reliably worse in every storm and both settings**, by about 22-23 and 64-72.

Seeds matter far less than the choice of model (small circles). The most accurate method on partly hidden chips is none of the four: a decoder pretrained for reconstruction, Prithvi-300M-TL's own, reaches 159, and copying the change of similar
land 211. When nothing of the image is visible both fall behind the two best encoders.

Where the ground lost greenness, which matters most after a storm, Prithvi-600M-TL has the smallest NDVI error (0.074; OlmoEarth-L 0.078, TerraMind-L 0.079, DOFA-L 0.090; copying the earlier image 0.180). In the example
images Prithvi-600M-TL, OlmoEarth-L and TerraMind-L recover the river and roads from the earlier image; DOFA-L returns little more than an average colour. All fills are blurred, and none shows the bright field in Laura's truth image, which is not visible in the earlier one.

### Examples

The first partly hidden test chip of each storm with 30-70 % hidden, a fixed rule. White outline: hidden area, filled by each encoder with its seed-0 head. Same contrast along a row.

![Examples](/assets/portfolio/tutorials/foundation-models--prithvi-600m-hurricanes-clouds-07.webp){: loading="lazy"}

# Part C · Do OlmoEarth-L's results depend on how it was fed?

## Step 6 · Other input choices

Each test repeated with one choice changed. *Tokens averaged first*: one distance from the mean of the four tokens. *60 m bands filled*: the third band group is filled by copying
instead of masked. *Four 112 px crops*: the chip is encoded in quarters, within the input size Ai2 advises. The last row is Prithvi-600M-TL for comparison.

| model | survey AUC, Ida (2021) | survey AUC, Laura (2020) | survey AUC, Michael (2018) | gust, Ida (2021) | gust, Laura (2020) | gust, Michael (2018) | cloud RMSE, full | cloud RMSE, partial |
|---|---|---|---|---|---|---|---|---|
| OlmoEarth-L as used | 0.68 | 0.73 | 0.90 | 0.04 | 0.32 | 0.54 | 241.31 | 219.54 |
| Tokens averaged first | 0.65 | 0.72 | 0.88 | 0.02 | 0.30 | 0.52 | NaN | NaN |
| 60 m bands filled | 0.68 | 0.72 | 0.89 | 0.04 | 0.30 | 0.54 | 242.04 | 220.43 |
| Four 112 px crops | 0.66 | 0.73 | 0.90 | 0.05 | 0.22 | 0.55 | 234.76 | 214.65 |
| Prithvi-600M-TL | 0.65 | 0.63 | 0.81 | 0.02 | 0.27 | 0.43 | 238.79 | 221.15 |

| model | best_val_loss | best_step | fit_seconds | peak_gpu_mem_gb | head_params_M |
|---|---|---|---|---|---|
| Prithvi-600M-TL | 0.032 | 5666.667 | 2288.539 | 4.773 | 14.658 |
| OlmoEarth-L | 0.034 | 5833.333 | 1709.495 | 4.118 | 14.260 |
| TerraMind-L | 0.039 | 5833.333 | 334.217 | 3.046 | 14.550 |
| DOFA-L | 0.055 | 5833.333 | 295.375 | 2.088 | 14.550 |

<!-- interpretation 6 -->
**Interpretation.** **The forest result does not depend on these choices**: for Laura and Michael every version stays at least 0.05 above Prithvi-600M-TL. **The wind result for Laura does**: with four crops the correlation drops to 0.22, below Prithvi-600M-TL (0.27).

**For cloud filling the crops matter in the other direction**: OlmoEarth-L then becomes reliably better than Prithvi-600M-TL in every storm and setting (-6.5 [-7.7, -5.3] and -4.0 [-5.3, -2.5]). Crops keep the input within the size Ai2 advises. The main version was fixed
beforehand and stays the headline, but its near-tie understates what OlmoEarth-L can do. Prithvi-600M-TL got no such second try, and the crops version also gives the head four tokens for each one of a 16 px model. The heads have nearly the same size.

<!-- findings600 -->
## Findings

1. **On hurricane damage OlmoEarth-L is the strongest encoder, ahead of Prithvi-600M-TL.** Forest survey AUC for Ida / Laura / Michael: 0.68 / 0.73 / 0.90 against 0.65 / 0.63 / 0.81, reliable for Laura and Michael and robust to how it is fed. TerraMind-L (0.50 / 0.65 / 0.72) and DOFA-L (0.47 / 0.64 / 0.62) are
   behind Prithvi-600M-TL for Ida and Michael.
2. **The lead is partly about the comparison year.** Without subtracting the storm-free year OlmoEarth-L and Prithvi-600M-TL are nearly equal.
3. **On wind, OlmoEarth-L leads at the scale of the state, not inside counties**, and for Laura the lead depends on how it is fed.
4. **On cloud filling the two are practically level** (RMSE 220 against 221 partly hidden, 241 against 239 fully hidden); TerraMind-L (243 / 262) and DOFA-L (293 / 303) are clearly
   worse. Fed as four small crops, OlmoEarth-L is reliably better than Prithvi-600M-TL (215 / 235). Where greenness was lost, Prithvi-600M-TL has the smallest error of the four main versions.
5. **Simple references stay competitive.** NDVI loss beats every encoder for Ida's forest damage, and Prithvi-300M-TL's own decoder fills partly hidden chips best.

**Caveats.** Three storms in the south-eastern United States. OlmoEarth-L has half the parameters of Prithvi-600M-TL, but four times the tokens per area of the 16 px models. Prithvi-600M-TL got true dates and locations for the storms, OlmoEarth-L only the month, TerraMind-L and DOFA-L nothing.
Several bands OlmoEarth-L expects do not exist in these images and were copied. Many comparisons were made without correction.
{% endraw %}

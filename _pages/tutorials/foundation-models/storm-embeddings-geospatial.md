---
layout: tutorial
title: "Hurricane damage in frozen embeddings, on the ground: Prithvi-EO-2.0 vs TerraMind vs DOFA"
permalink: /geoai/foundation-models/storm-embeddings-geospatial/
description: "Put every 480 m patch on the map and test each encoder against local gust, distance to the track, a forest damage survey, a no-hurricane placebo and land cover."
track: foundation-models
number: 5
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embedding_geospatial.ipynb
image: /assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-01.webp
minutes: 17
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Put every 480 m patch on the map and test each encoder against local gust, distance to the track, a forest damage survey, a no-hurricane placebo and land cover.

| **Question** | Do the storm effects hold up against independent data: local gust, the storm track and a forest-damage survey? |
| **Data** | The storm-embedding patches, with local gust, storm tracks, the US Forest Service damage survey and land cover |
| **Notebook** | [`notebooks/storm_embedding_geospatial.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embedding_geospatial.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

[storm embedding comparison](/geoai/foundation-models/storm-embeddings/) compared the encoders over whole parishes/counties (36-62 per storm), which is
the scale of the outage data but leaves few units and wide intervals. This notebook uses the **hundreds of thousands of
480 m patches** behind those parish scores and asks five questions with independent, finer data:

1. **Gust at 2.5 km.** Does the patch storm effect rise with the locally measured gust, also *within* a county?
2. **Distance to the track.** Does it fall off away from the eye?
3. **Forest damage mapped from the air.** Does it separate forest the US Forest Service mapped as hurricane-damaged from
   surveyed forest without damage? (The closest thing to ground truth we have.)
4. **Placebo.** Run the same tests on the baseline-year change (no hurricane): a good encoder should show *nothing* there.
5. **False alarms by land cover.** Away from the strongest winds, does the storm effect still flag crops (harvest) or
   wetlands?

**Data (unchanged from the comparison).** HLS composites of four windows (pre/post landfall in the storm year and in a
storm-free baseline year); per patch and encoder, storm effect = (1 − cos(pre, post) in the storm year) − (same in the
baseline year). Good patches: ≥ 90 % clear in all four windows, < 30 % water, inside a county of the storm's state; all tiles of each
storm. Only the forest-survey test (Step 3) also uses good patches outside the state (the URMA gust file covers the state
only, the survey does not need it): all of Michael's survey-mapped damage lies in south-west Georgia.
Prithvi-EO-2.0-300M-TL and -600M-TL come from the storm study (600M-TL's 14 px patches are area-averaged onto the same
480 m grid); TerraMind-1.0-large and DOFA-large from `storm_embed.py`. Added per
patch (`storm_geo_layers.py`): NOAA URMA highest gust (2.5 km, one day before to two days after landfall), distance to the
NHC best track, USFS tree cover, USDA Cropland Data Layer land cover (four tiles per storm), USFS Region 8 aerial damage
survey of the storm year, NDVI change.

**Scale-free comparison.** The encoders' embedding distances have different scales, so the tests use ranks (Spearman ρ,
AUC) or effects standardised per storm and encoder (z-scores over the storm's good patches). NDVI change is shown as a
simple, model-free reference.

**Statistics.** Neighbouring patches are not independent, so all intervals are 95 % **block bootstrap** intervals that
resample 20 × 20 km blocks of ground; encoder differences are paired within each replicate. Gust tests use 5 × 5 km cells
(mean of the cell's patches, ≥ 10 patches), close to URMA's 2.5 km grid and far fewer than patches.

| storm | patches | in_state | tiles | counties | blocks | gust_min | gust_max | track_max_km | damaged | undamaged |
|---|---|---|---|---|---|---|---|---|---|---|
| Ida (2021) | 508449 | 340241 | 21 | 64 | 522 | 9.0 | 58.799999 | 407.7 | 3168 | 236614 |
| Laura (2020) | 175467 | 144485 | 16 | 57 | 376 | 11.1 | 62.400002 | 505.5 | 6917 | 127487 |
| Michael (2018) | 472158 | 231350 | 16 | 40 | 348 | 9.9 | 64.800003 | 445.8 | 644 | 181446 |

## Step 1 · Storm effect against the local gust

Patches are averaged into 5 km cells (≥ 10 good patches). **a** shows the mean standardised storm effect per gust class
(one line per encoder, grey = NDVI loss). **b** gives Spearman ρ between the cell effect and the cell gust, **overall** and
**within counties** (cell values and gust both minus their county mean, so the large-scale contrast between hard-hit and
spared counties is removed and only local variation is left).

![Storm effect against the local gust](/assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-01.webp){: loading="lazy"}

|  | signal | Prithvi-300M-TL | TerraMind-L | DOFA-L | Prithvi-600M-TL | NDVI loss (no model) |
|---|---|---|---|---|---|---|
| storm | within_county |  |  |  |  |  |
| Ida (2021) | False | 0.05 | -0.04 | -0.07 | 0.02 | 0.39 |
| True | -0.01 | -0.01 | -0.03 | -0.01 | 0.04 |  |
| Laura (2020) | False | 0.25 | 0.24 | 0.16 | 0.27 | 0.16 |
| True | 0.13 | 0.12 | 0.03 | 0.11 | 0.14 |  |
| Michael (2018) | False | 0.45 | 0.44 | 0.39 | 0.43 | 0.37 |
| True | 0.04 | 0.01 | -0.06 | 0.02 | 0.03 |  |

## Step 2 · Distance to the track

Mean standardised storm effect of good patches by distance to the NHC best track. Hurricane winds fall off with distance
from the eye; a damage signal should do the same, and not before the noise floor of the far-away patches.

![Distance to the track](/assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-02.webp){: loading="lazy"}

| storm | Ida (2021) | Laura (2020) | Michael (2018) |
|---|---|---|---|
| DOFA-L | -0.07 | 0.44 | 0.35 |
| NDVI loss (no model) | 0.65 | 0.04 | 0.25 |
| Prithvi-300M-TL | 0.48 | 0.60 | 0.71 |
| Prithvi-600M-TL | 0.39 | 0.66 | 0.72 |
| TerraMind-L | 0.07 | 0.50 | 0.34 |

## Step 3 · Forest damage mapped by the US Forest Service

Patch labels as in the storm study's test 5: **damaged** = ≥ 50 % of the patch inside a hurricane-damage polygon of the
storm year's Region 8 aerial survey; **undamaged** = ≥ 90 % inside surveyed area with no damage polygon; Michael's very
large region-wide polygons are not used. AUC = probability that a damaged patch has a larger storm effect than an
undamaged one (0.5 = no separation). Only **forest** patches are compared (USFS tree cover ≥ 50 %), so the survey
contrast is not a contrast between forest and marsh or fields. The same AUC on the **baseline-year** change alone is shown
as a placebo: it measures how much the damaged and undamaged areas differ without any hurricane (stand age, logging,
clouds). The storm effect already subtracts each patch's baseline-year change, so it is the quantity to judge.

| survey | damaged | undamaged |
|---|---|---|
| Ida (2021) | 2058 | 172784 |
| Laura (2020) | 5108 | 67801 |
| Michael (2018) | 556 | 115209 |

![Forest damage mapped by the US Forest Service](/assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-03.webp){: loading="lazy"}

|  | signal | Prithvi-300M-TL | TerraMind-L | DOFA-L | Prithvi-600M-TL | NDVI loss (no model) |
|---|---|---|---|---|---|---|
| storm | year |  |  |  |  |  |
| Ida (2021) | baseline | 0.718 | 0.773 | 0.745 | 0.736 | 0.480 |
| storm | 0.696 | 0.504 | 0.474 | 0.651 | 0.932 |  |
| storm_only | 0.860 | 0.767 | 0.724 | 0.845 | 0.946 |  |
| Laura (2020) | baseline | 0.532 | 0.516 | 0.497 | 0.556 | 0.436 |
| storm | 0.657 | 0.655 | 0.645 | 0.632 | 0.749 |  |
| storm_only | 0.788 | 0.738 | 0.688 | 0.774 | 0.748 |  |
| Michael (2018) | baseline | 0.730 | 0.678 | 0.596 | 0.759 | 0.824 |
| storm | 0.840 | 0.721 | 0.623 | 0.812 | 0.824 |  |
| storm_only | 0.938 | 0.851 | 0.717 | 0.936 | 0.951 |  |

## Step 4 · Placebo: the same tests without a hurricane

The storm effect subtracts the baseline-year change, so seasonal change cancels. Here the **baseline-year change alone**
(no hurricane between its pre and post windows) is tested exactly like the storm effect: ρ with the storm's gust (5 km
cells) and the forest-survey AUC. Any association here is not storm damage: it comes from geography that happens to
line up with the storm (land cover, coast, clouds), or from lasting after-effects of the storm when the baseline year
comes after it (Michael's baseline is 2021: salvage logging and regrowth in the forest it destroyed). The **storm-year
change alone** (no subtraction) is shown too: if it tracks gust as well as the storm effect does, the signal does not
depend on the choice of baseline year.

![Placebo: the same tests without a hurricane](/assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-04.webp){: loading="lazy"}

| year | storm | signal | baseline_year | storm_only_year | storm_year | above_placebo |
|---|---|---|---|---|---|---|
| 0 | Ida (2021) | DOFA-L | 0.343 | 0.280 | -0.069 | -0.412 |
| 1 | Ida (2021) | NDVI loss (no model) | 0.013 | 0.597 | 0.393 | 0.380 |
| 2 | Ida (2021) | Prithvi-300M-TL | 0.313 | 0.380 | 0.048 | -0.265 |
| 3 | Ida (2021) | Prithvi-600M-TL | 0.325 | 0.357 | 0.017 | -0.308 |
| 4 | Ida (2021) | TerraMind-L | 0.303 | 0.292 | -0.040 | -0.343 |
| 5 | Laura (2020) | DOFA-L | 0.038 | 0.215 | 0.157 | 0.119 |
| 6 | Laura (2020) | NDVI loss (no model) | 0.052 | 0.276 | 0.164 | 0.112 |
| 7 | Laura (2020) | Prithvi-300M-TL | 0.131 | 0.400 | 0.254 | 0.123 |
| 8 | Laura (2020) | Prithvi-600M-TL | 0.058 | 0.353 | 0.271 | 0.213 |
| 9 | Laura (2020) | TerraMind-L | 0.086 | 0.338 | 0.244 | 0.157 |
| 10 | Michael (2018) | DOFA-L | -0.405 | -0.086 | 0.385 | 0.790 |
| 11 | Michael (2018) | NDVI loss (no model) | -0.010 | 0.314 | 0.373 | 0.384 |
| 12 | Michael (2018) | Prithvi-300M-TL | -0.318 | 0.078 | 0.455 | 0.773 |
| 13 | Michael (2018) | Prithvi-600M-TL | -0.354 | 0.010 | 0.426 | 0.780 |
| 14 | Michael (2018) | TerraMind-L | -0.399 | -0.028 | 0.435 | 0.834 |

## Step 5 · False alarms by land cover

Where the wind was **weakest** (the lowest gust third of each storm's good patches), a storm effect should be near zero
whatever the land cover. Mean standardised storm effect by land cover (USDA Cropland Data Layer of the storm year; four
tiles per storm have it), for the low-gust third and, for comparison, the high-gust third. The baseline-year change by land
cover shows which covers change on their own (harvest).

![False alarms by land cover](/assets/portfolio/tutorials/foundation-models--storm-embeddings-geospatial-05.webp){: loading="lazy"}

|  | signal | Prithvi-300M-TL | TerraMind-L | DOFA-L | Prithvi-600M-TL | NDVI loss (no model) |
|---|---|---|---|---|---|---|
| gust_third | cover |  |  |  |  |  |
| high | crop | 0.08 | 0.07 | 0.08 | 0.14 | -0.08 |
| developed | 0.26 | 0.05 | 0.22 | 0.26 | 0.04 |  |
| forest | 0.49 | 0.29 | 0.31 | 0.48 | 0.18 |  |
| marsh | 1.16 | 0.49 | 0.20 | 1.12 | 0.77 |  |
| mixed | 0.58 | 0.27 | 0.26 | 0.58 | 0.25 |  |
| pasture, hay, grass | 0.87 | 0.35 | 0.25 | 0.88 | 0.45 |  |
| woody wetland | 0.55 | 0.26 | 0.19 | 0.53 | 0.21 |  |
| low | crop | -0.48 | -0.22 | -0.09 | -0.43 | -0.14 |
| developed | -0.09 | -0.04 | -0.02 | -0.09 | 0.02 |  |
| forest | 0.07 | 0.11 | 0.12 | 0.09 | 0.00 |  |
| marsh | 0.16 | -0.05 | -0.10 | 0.12 | 0.11 |  |
| mixed | -0.04 | 0.01 | 0.03 | -0.01 | -0.02 |  |
| pasture, hay, grass | -0.10 | -0.05 | 0.02 | -0.08 | -0.05 |  |
| woody wetland | -0.26 | -0.26 | -0.29 | -0.31 | 0.02 |  |

## Step 6 · Spatial structure and the share of the signal that is local

Moran's I of the 5 km cell effects (how strongly neighbouring cells agree) and the share of the cell-effect variance that
lies **within** counties (the part a county-level outage model cannot see). Gust is shown for comparison.

|  | moran_I | within_county_share |  |  |  |  |
|---|---|---|---|---|---|---|
| storm | Ida (2021) | Laura (2020) | Michael (2018) | Ida (2021) | Laura (2020) | Michael (2018) |
| signal |  |  |  |  |  |  |
| DOFA-L | 0.64 | 0.57 | 0.60 | 0.56 | 0.58 | 0.66 |
| NDVI loss (no model) | 0.63 | 0.31 | 0.14 | 0.57 | 0.88 | 0.92 |
| Prithvi-300M-TL | 0.64 | 0.62 | 0.60 | 0.61 | 0.61 | 0.65 |
| Prithvi-600M-TL | 0.64 | 0.62 | 0.60 | 0.62 | 0.61 | 0.66 |
| TerraMind-L | 0.65 | 0.60 | 0.64 | 0.55 | 0.60 | 0.62 |
| gust (URMA) | 0.99 | 0.98 | 0.99 | 0.04 | 0.11 | 0.05 |

## Step 7 · Scoreboard: is any encoder better than Prithvi?

Every test above, per storm: the encoder's value minus Prithvi-300M-TL's with its paired 95 % block-bootstrap interval.
A second table repeats the scoreboard with Prithvi-EO-2.0-600M-TL as the reference.
"better" / "worse" only when the interval excludes zero (higher ρ / AUC / near-minus-far is better).

| verdict | better than Prithvi-600M-TL | no clear difference | worse than Prithvi-600M-TL |
|---|---|---|---|
| DOFA-L | 0 | 4 | 17 |
| NDVI loss (no model) | 10 | 8 | 3 |
| Prithvi-300M-TL | 15 | 5 | 1 |
| TerraMind-L | 2 | 8 | 11 |

| verdict | better than Prithvi | no clear difference | worse than Prithvi |
|---|---|---|---|
| DOFA-L | 0 | 3 | 18 |
| NDVI loss (no model) | 8 | 9 | 4 |
| Prithvi-600M-TL | 1 | 5 | 15 |
| TerraMind-L | 0 | 9 | 12 |

|  | signal | DOFA-L | NDVI loss (no model) | Prithvi-600M-TL | TerraMind-L |
|---|---|---|---|---|---|
| test | storm |  |  |  |  |
| forest survey AUC | Ida (2021) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |
| Laura (2020) | no clear difference | better than Prithvi | worse than Prithvi | no clear difference |  |
| Michael (2018) | worse than Prithvi | no clear difference | worse than Prithvi | worse than Prithvi |  |
| forest survey AUC, storm-year change alone | Ida (2021) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |
| Laura (2020) | worse than Prithvi | worse than Prithvi | worse than Prithvi | worse than Prithvi |  |
| Michael (2018) | worse than Prithvi | no clear difference | no clear difference | worse than Prithvi |  |
| near (<50 km) − far (>100 km) | Ida (2021) | worse than Prithvi | no clear difference | worse than Prithvi | worse than Prithvi |
| Laura (2020) | worse than Prithvi | worse than Prithvi | better than Prithvi | no clear difference |  |
| Michael (2018) | worse than Prithvi | worse than Prithvi | no clear difference | worse than Prithvi |  |
| ρ with gust, overall | Ida (2021) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |
| Laura (2020) | worse than Prithvi | no clear difference | no clear difference | no clear difference |  |
| Michael (2018) | worse than Prithvi | no clear difference | worse than Prithvi | no clear difference |  |
| ρ with gust, overall, storm-year change alone | Ida (2021) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |
| Laura (2020) | worse than Prithvi | worse than Prithvi | worse than Prithvi | worse than Prithvi |  |
| Michael (2018) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |  |
| ρ with gust, within counties | Ida (2021) | no clear difference | no clear difference | no clear difference | no clear difference |
| Laura (2020) | worse than Prithvi | no clear difference | worse than Prithvi | no clear difference |  |
| Michael (2018) | worse than Prithvi | no clear difference | worse than Prithvi | no clear difference |  |
| ρ with gust, within counties, storm-year change alone | Ida (2021) | worse than Prithvi | no clear difference | no clear difference | no clear difference |
| Laura (2020) | no clear difference | better than Prithvi | worse than Prithvi | no clear difference |  |
| Michael (2018) | worse than Prithvi | better than Prithvi | worse than Prithvi | worse than Prithvi |  |

## Findings

Values are given as Prithvi-300M-TL / TerraMind-L / DOFA-L.

1. **Most of the embedding storm signal varies inside counties.** For every encoder, 55%-66%
   of the variance of the 5 km cell effects lies within counties, against 4%-11%
   for gust (Step 6). Neighbouring cells agree (Moran's I 0.57-0.65), so this is spatial
   structure, not noise. A county-level outage model sees only the remaining part.
2. **Gust at 5 km.** The storm effect rises with the local gust for Michael (0.45 / 0.44 / 0.39) and Laura
   (0.25 / 0.24 / 0.16), but not for Ida (0.05 / -0.04 / -0.07). TerraMind-L cannot be told
   apart from Prithvi; DOFA-L is reliably lower for Laura and Michael. Within counties no encoder tracks gust
   (|ρ| < 0.15 everywhere).
3. **The baseline year matters as much as the storm year.** The baseline-year change alone is related to the storm's gust:
   positively for Ida (0.31 / 0.30 / 0.34) and negatively for Michael (-0.32 / -0.40 / -0.40;
   its baseline is 2021, three years after the storm). The storm-year change alone tracks gust for Ida
   (0.38 / 0.29 / 0.28) and Laura (0.40 / 0.34 / 0.21) but not for Michael
   (0.08 / -0.03 / -0.09, every interval includes 0; NDVI loss 0.31). So Michael's
   embedding-gust relation at 5 km comes from the 2021 baseline (possibly salvage logging and regrowth in the destroyed
   forest; not tested here), and Ida's storm-year signal is cancelled by subtracting 2019. This applies to all three encoders equally and
   qualifies the parish-level results of the storm study.
4. **Distance to the track.** Prithvi's effect falls off most steeply away from the eye: mean z within 50 km minus beyond
   100 km is 0.48 / 0.07 / -0.07 (Ida), 0.60 / 0.50 / 0.44
   (Laura) and 0.71 / 0.34 / 0.35 (Michael), the largest for Prithvi in every storm.
5. **Forest damage mapped by the US Forest Service: Prithvi is the best encoder in every storm.** With the storm effect
   the AUCs (damaged vs undamaged forest) are 0.70 / 0.50 / 0.47 (Ida), 0.66 / 0.65 / 0.64
   (Laura) and 0.84 / 0.72 / 0.62 (Michael). The **storm-year change alone** separates them better for every
   encoder: 0.86 / 0.77 / 0.72, 0.79 / 0.74 / 0.69 and
   0.94 / 0.85 / 0.72. Here Prithvi is reliably ahead of both other encoders in all three storms. The
   model-free NDVI loss reaches 0.95, 0.75 and 0.95:
   as good as or better than Prithvi for Ida and Michael, worse for Laura.
6. **False alarms from crops.** Where the wind was weakest, cropland has the most negative storm effect for Prithvi
   (z -0.48, against -0.22 / -0.09). Its
   baseline-year change on crops is the largest (1.58 / 1.05 /
   0.41). Prithvi is the most sensitive of the three to harvest timing, so crop patches need a
   land-cover control.

**What this means for the outage pipeline.** No encoder beats Prithvi on any test (Step 7); TerraMind-L ties on several,
DOFA-L is behind on most. The weak point is the design rather than the encoder: subtracting one baseline year can remove
real storm signal (Ida) or add after-effects of the storm itself (Michael). The storm-year change alone matched the
independent damage survey best; cropland needs separate handling. In the storm study gust was the stronger county-level
predictor of outages; the embeddings add detail within counties.

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as a second reference

1. **The larger Prithvi is slightly weaker on the ground, not stronger.** Against 600M-TL, Prithvi-300M-TL is reliably
   better in 15 of 21 tests and worse in 1 (near (<50 km) − far (>100 km), Laura).
   The margins are small (a few hundredths of ρ or AUC), but consistent across storms and tests.
2. **It still beats TerraMind-L and DOFA-L clearly.** TerraMind-L is reliably worse than 600M-TL in 11 of
   21 tests (better in 2), DOFA-L in 17 (better in none). On the forest survey, the storm-year
   change of 600M-TL separates damaged from undamaged forest with AUC 0.84 / 0.77 /
   0.94 (Ida / Laura / Michael), close to 300M-TL (0.86 / 0.79 /
   0.94) and well above TerraMind-L (0.77 / 0.74 /
   0.85) and DOFA-L.
3. **So the Prithvi advantage here is the pretraining, not the size**: both Prithvi sizes lead, and doubling the
   encoder adds nothing.

**Caveat.** 600M-TL's patches are 420 m: its cosine distances were area-averaged onto the 480 m grid, which mixes in
neighbouring patches and smooths the patch signal a little. Small deficits of 600M-TL in patch-level tests may partly
come from that; the parish-level comparison (storm notebook) is not affected.
{% endraw %}

---
layout: tutorial
title: "Filling clouds after a hurricane: a geospatial look at Prithvi, TerraMind and DOFA"
permalink: /geoai/foundation-models/cloud-reconstruction-geospatial/
description: "Map the reconstruction error of every hidden patch and test whether the ranking holds across space, distance to visible ground, land cover, gust and the forest-damage survey."
track: foundation-models
number: 7
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_reconstruction_geospatial.ipynb
image: /assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-01.webp
minutes: 16
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Map the reconstruction error of every hidden patch and test whether the ranking holds across space, distance to visible ground, land cover, gust and the forest-damage survey.

| **Question** | Does the cloud-filling ranking hold across the map, land cover and storm exposure? |
| **Data** | The cloud-test patches, with land cover, gust, distance to the track and the forest-damage survey |
| **Notebook** | [`notebooks/cloud_reconstruction_geospatial.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_reconstruction_geospatial.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

The comparison notebook ([cloud reconstruction comparison](/geoai/foundation-models/cloud-reconstruction/)) gave one error per method, pooled over all hidden
patches. Here every hidden 480 m patch is put back on the map to ask **where** each method works:

1. **Maps.** Is the error spread evenly, or concentrated in some places, and does the gap between encoders follow geography?
2. **Spatial dependence.** Neighbouring patches share fields, clouds and wind, so they are not independent tests. How much
   does that widen the intervals of the main comparison (block bootstrap)?
3. **Distance to visible ground.** How fast does the error grow with distance from the nearest patch the model could see?
4. **Land cover.** Forest, wetland, marsh, crops, pasture, towns.
5. **Storm exposure.** Error and recovered damage against the measured gust and the distance to the hurricane's track.
6. **Independent damage survey.** On forest patches mapped by the US Forest Service as hurricane-damaged or undamaged, does
   the filled image keep the damage contrast that the real image shows?

**Data.** The same test as the comparison notebook (Ida, Laura, Michael; 4 HLS tiles each; partly and fully hidden clear
post-storm chips) with the same per-patch scores (Prithvi-600M-TL + head added as a second Prithvi): three seeds of each encoder + the shared reconstruction head, and the four
reference methods. Per patch, `cloud_geo_layers.py` adds its position, county, main land cover (USDA Cropland Data
Layer of the storm year, ≥ 60 % of the patch, else "mixed"), tree cover (USFS Tree Canopy Cover), highest gust (NOAA URMA,
2.5 km, one day before to two days after landfall; only inside the storm's state, which the URMA file covers), distance to the NHC best track (HURDAT2), the US Forest Service
aerial damage survey of the storm year (Region 8), and, for partly hidden chips, the distance to the nearest patch visible
in the target image.

**Statistics.** Intervals are 95 % **block bootstrap** intervals that resample 20 × 20 km blocks of ground (all patches of
a block together), so spatial dependence is respected; differences between methods are paired (same patches in every
replicate). Spatial clustering is measured with Moran's I (8 nearest neighbours, permutation p).

|  |  | patches | chips | blocks | gust_min | gust_max |
|---|---|---|---|---|---|---|
| storm | scenario |  |  |  |  |  |
| Ida (2021) | full | 55604 | 306 | 82 | 14.600000 | 49.799999 |
| partial | 33974 | 306 | 82 | 14.600000 | 49.599998 |  |
| Laura (2020) | full | 32480 | 178 | 59 | 25.700001 | 54.299999 |
| partial | 21674 | 178 | 58 | 25.700001 | 53.900002 |  |
| Michael (2018) | full | 100925 | 545 | 102 | 23.700001 | 54.500000 |
| partial | 54285 | 545 | 101 | 23.700001 | 54.500000 |  |

## Step 1 · Where the test chips are

Each square is one 6.7 km test chip, coloured by the highest gust it received; the line is the hurricane's best track.
Grey lines: county/parish borders. The chips lie in the four HLS tiles of each storm's landfall area that the storm study
used for its cloud tests.

![Where the test chips are](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-01.webp){: loading="lazy"}

## Step 2 · Error maps

Per test chip, the mean error of its hidden patches on the **fully hidden** version of the chip (every chip has one, and
then all methods are judged on exactly the same patches with no visible ground to copy from). Left: error of Prithvi-300M-TL +
head. Middle and right: TerraMind-L + head and DOFA-L + head **minus** Prithvi-300M-TL + head (red = Prithvi better).
Moran's I says whether neighbouring chips have similar values (0 = no spatial pattern).

![Error maps](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-02.webp){: loading="lazy"}

|  | storm | map | moran_I | p | chips | mean | share_positive |
|---|---|---|---|---|---|---|---|
| 0 | Ida (2021) | prithvi_eo_v2_300_tl | 0.537 | 0.001 | 306 | 238.026001 | 1.000 |
| 1 | Ida (2021) | d_tm | 0.158 | 0.001 | 306 | 17.608999 | 0.889 |
| 2 | Ida (2021) | d_do | 0.226 | 0.001 | 306 | 56.721001 | 0.990 |
| 3 | Laura (2020) | prithvi_eo_v2_300_tl | 0.664 | 0.001 | 178 | 294.398987 | 1.000 |
| 4 | Laura (2020) | d_tm | 0.014 | 0.278 | 178 | 20.172001 | 0.910 |
| 5 | Laura (2020) | d_do | 0.341 | 0.001 | 178 | 61.935001 | 0.989 |
| 6 | Michael (2018) | prithvi_eo_v2_300_tl | 0.740 | 0.001 | 545 | 235.854996 | 1.000 |
| 7 | Michael (2018) | d_tm | 0.184 | 0.001 | 545 | 17.462000 | 0.908 |
| 8 | Michael (2018) | d_do | 0.442 | 0.001 | 545 | 59.554001 | 0.976 |

## Step 3 · Does spatial dependence change the main comparison?

The comparison notebook's intervals resampled test chips. Chips that lie close together share clouds, land and wind,
so here the same paired differences (method − Prithvi-300M-TL + head, per storm and scenario) are recomputed with the
20 km **block bootstrap**. If a difference stays clear of zero with blocks, it does not rest on one patch of landscape.

![Does spatial dependence change the main comparison?](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-03.webp){: loading="lazy"}

|  | storm | scenario | method | diff | chip_lo | chip_hi | block_lo | block_hi | blocks | chips | widening | excludes_0_block |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | Ida (2021) | full | Prithvi MAE decoder | 15.400000 | 9.6 | 20.8 | 6.0 | 25.5 | 82 | 306 | 1.7 | True |
| 4 | Ida (2021) | full | TerraMind-L + head | 17.000000 | 15.3 | 18.8 | 14.5 | 19.4 | 82 | 306 | 1.4 | True |
| 5 | Ida (2021) | full | DOFA-L + head | 56.000000 | 53.4 | 58.7 | 52.3 | 59.8 | 82 | 306 | 1.4 | True |
| 6 | Ida (2021) | full | Prithvi-600M-TL + head | -5.000000 | -6.3 | -3.7 | -7.2 | -2.6 | 82 | 306 | 1.7 | True |
| 10 | Ida (2021) | partial | Prithvi MAE decoder | -64.900002 | -67.7 | -62.1 | -68.9 | -61.3 | 82 | 306 | 1.4 | True |
| 11 | Ida (2021) | partial | TerraMind-L + head | 19.000000 | 17.4 | 20.7 | 17.2 | 21.3 | 82 | 306 | 1.2 | True |
| 12 | Ida (2021) | partial | DOFA-L + head | 64.800003 | 62.1 | 67.8 | 61.1 | 68.8 | 82 | 306 | 1.3 | True |
| 13 | Ida (2021) | partial | Prithvi-600M-TL + head | -1.300000 | -2.7 | 0.1 | -3.6 | 1.5 | 82 | 306 | 1.8 | False |
| 17 | Laura (2020) | full | Prithvi MAE decoder | 39.599998 | 30.7 | 49.8 | 25.2 | 55.4 | 59 | 178 | 1.6 | True |
| 18 | Laura (2020) | full | TerraMind-L + head | 19.799999 | 17.2 | 22.3 | 17.1 | 22.9 | 59 | 178 | 1.1 | True |
| 19 | Laura (2020) | full | DOFA-L + head | 62.200001 | 58.1 | 66.4 | 55.5 | 68.9 | 59 | 178 | 1.6 | True |
| 20 | Laura (2020) | full | Prithvi-600M-TL + head | -3.800000 | -5.7 | -1.9 | -5.9 | -1.5 | 59 | 178 | 1.2 | True |
| 24 | Laura (2020) | partial | Prithvi MAE decoder | -68.900002 | -74.3 | -64.0 | -75.2 | -62.9 | 58 | 178 | 1.2 | True |
| 25 | Laura (2020) | partial | TerraMind-L + head | 21.600000 | 19.3 | 24.1 | 19.3 | 24.2 | 58 | 178 | 1.0 | True |
| 26 | Laura (2020) | partial | DOFA-L + head | 68.000000 | 64.6 | 71.3 | 61.9 | 73.8 | 58 | 178 | 1.8 | True |
| 27 | Laura (2020) | partial | Prithvi-600M-TL + head | -1.500000 | -3.3 | 0.4 | -3.7 | 0.5 | 58 | 178 | 1.1 | False |
| 31 | Michael (2018) | full | Prithvi MAE decoder | 36.700001 | 32.1 | 41.5 | 27.2 | 45.5 | 102 | 545 | 1.9 | True |
| 32 | Michael (2018) | full | TerraMind-L + head | 17.299999 | 16.0 | 18.6 | 15.1 | 19.4 | 102 | 545 | 1.7 | True |
| 33 | Michael (2018) | full | DOFA-L + head | 59.200001 | 56.6 | 61.6 | 54.4 | 64.1 | 102 | 545 | 1.9 | True |
| 34 | Michael (2018) | full | Prithvi-600M-TL + head | -6.500000 | -7.5 | -5.6 | -7.6 | -5.4 | 102 | 545 | 1.1 | True |
| 38 | Michael (2018) | partial | Prithvi MAE decoder | -62.799999 | -65.2 | -60.8 | -66.8 | -58.5 | 101 | 545 | 1.9 | True |
| 39 | Michael (2018) | partial | TerraMind-L + head | 18.900000 | 17.9 | 19.9 | 16.9 | 21.0 | 101 | 545 | 2.0 | True |
| 40 | Michael (2018) | partial | DOFA-L + head | 72.599998 | 70.3 | 75.3 | 67.5 | 77.9 | 101 | 545 | 2.1 | True |
| 41 | Michael (2018) | partial | Prithvi-600M-TL + head | -3.500000 | -4.2 | -2.7 | -4.5 | -2.3 | 101 | 545 | 1.4 | True |

## Step 4 · Error and distance to visible ground (partly hidden chips)

For each hidden patch of a partly hidden chip: the chessboard distance (in 480 m patches) to the nearest patch the model
could see in the post-storm target image. Distance 1 = next to visible ground; 4 or more = deep inside the cloud.

![Error and distance to visible ground (partly hidden chips)](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-04.webp){: loading="lazy"}

| mid | 1.0 | 2.0 | 3.0 | 4.0 | 5.0 |
|---|---|---|---|---|---|
| Copy before-image | 284.0 | 278.0 | 279.0 | 266.0 | 267.0 |
| DOFA-L + head | 294.0 | 292.0 | 296.0 | 287.0 | 285.0 |
| Prithvi-300M-TL + head | 221.0 | 225.0 | 229.0 | 226.0 | 227.0 |
| Prithvi-600M-TL + head | 219.0 | 222.0 | 227.0 | 223.0 | 222.0 |
| Prithvi MAE decoder | 143.0 | 169.0 | 179.0 | 180.0 | 185.0 |
| TerraMind-L + head | 242.0 | 243.0 | 248.0 | 242.0 | 240.0 |

## Step 5 · Error by land cover

Main land cover of each hidden patch from the USDA Cropland Data Layer of the storm year (a class needs ≥ 60 % of the
patch; otherwise "mixed"). Both hiding scenarios pooled. Classes with fewer than 1,000 hidden patches are left out.

![Error by land cover](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-05.webp){: loading="lazy"}

| method | Copy before-image | Colour-matched before | Similar land | Prithvi MAE decoder | Prithvi-300M-TL + head | TerraMind-L + head | DOFA-L + head | Prithvi-600M-TL + head |
|---|---|---|---|---|---|---|---|---|
| woody wetland | 206.0 | 180.0 | 176.0 | 169.0 | 163.0 | 174.0 | 210.0 | 158.0 |
| forest | 188.0 | 171.0 | 169.0 | 166.0 | 175.0 | 190.0 | 228.0 | 172.0 |
| pasture, hay, grass | 257.0 | 246.0 | 244.0 | 229.0 | 249.0 | 271.0 | 318.0 | 247.0 |
| mixed | 278.0 | 257.0 | 258.0 | 241.0 | 252.0 | 273.0 | 323.0 | 245.0 |
| marsh | 346.0 | 325.0 | 323.0 | 286.0 | 314.0 | 343.0 | 384.0 | 324.0 |
| developed | 204.0 | 202.0 | 196.0 | 279.0 | 333.0 | 362.0 | 397.0 | 329.0 |
| crop | 547.0 | 497.0 | 505.0 | 402.0 | 388.0 | 414.0 | 470.0 | 386.0 |
| other | 907.0 | 797.0 | 825.0 | 664.0 | 605.0 | 626.0 | 623.0 | 619.0 |

## Step 6 · Storm exposure: gust, distance to the track, and recovered damage

**a, b:** error against the highest gust and the distance to the track (fully hidden chips, so no method can copy
post-storm pixels from beside the patch). **c:** on hidden patches where the real NDVI fell by more than 0.1 since the
before-image (damage), the share of that loss each method reproduces, (NDVI_before − NDVI_filled) / (NDVI_before −
NDVI_true), median per gust class, both scenarios. 0 = the fill shows the pre-storm state, 1 = the full loss.

![Storm exposure: gust, distance to the track, and recovered damage](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-06.webp){: loading="lazy"}

| mid | 19.730 | 27.500 | 32.500 | 37.500 | 47.285 |
|---|---|---|---|---|---|
| Copy before-image | 222.0 | 256.0 | 268.0 | 246.0 | 297.0 |
| DOFA-L + head | 278.0 | 305.0 | 291.0 | 256.0 | 310.0 |
| Prithvi-300M-TL + head | 216.0 | 247.0 | 235.0 | 211.0 | 262.0 |
| Prithvi-600M-TL + head | 212.0 | 242.0 | 228.0 | 204.0 | 259.0 |
| Prithvi MAE decoder | 237.0 | 262.0 | 259.0 | 244.0 | 299.0 |
| TerraMind-L + head | 235.0 | 266.0 | 251.0 | 224.0 | 277.0 |

## Step 7 · Forest damage mapped from the air (US Forest Service survey)

The US Forest Service's Region 8 aerial survey maps hurricane-damaged forest each year. A hidden patch is **damaged**
when ≥ 50 % of it lies in a hurricane-damage polygon of the storm year, **undamaged** when ≥ 90 % lies in surveyed area
without damage (Michael's very large region-wide polygons are not used, as in the storm study). Only forest
patches (USFS tree cover ≥ 50 %) are compared, so the contrast is not one between forest and other land. For each method: the
mean NDVI change (filled − before) of damaged minus that of undamaged hidden patches, next to the same contrast in the
real post-storm image. A method that keeps the damage shows a contrast as negative as the truth.

| survey | damaged | undamaged |
|---|---|---|
| Ida (2021) | 3177 | 28351 |
| Laura (2020) | 579 | 17549 |
| Michael (2018) | 457 | 6236 |

![Forest damage mapped from the air (US Forest Service survey)](/assets/portfolio/tutorials/foundation-models--cloud-reconstruction-geospatial-07.webp){: loading="lazy"}

| storm | ida2021 | laura2020 | michael2018 | pooled |
|---|---|---|---|---|
| Copy before-image | -0.00 | -0.00 | -0.00 | -0.00 |
| DOFA-L + head | 0.41 | 0.19 | 0.08 | 0.30 |
| Prithvi MAE decoder | 0.29 | 0.32 | 0.34 | 0.31 |
| Prithvi-300M-TL + head | 0.25 | 0.67 | 0.71 | 0.44 |
| Prithvi-600M-TL + head | 0.42 | 0.66 | 0.56 | 0.54 |
| Real post-storm image | 1.00 | 1.00 | 1.00 | 1.00 |
| TerraMind-L + head | 0.32 | 0.84 | 0.69 | 0.50 |

|  | storm | method | minus_prithvi | d_lo | d_hi |
|---|---|---|---|---|---|
| 2 | ida2021 | TerraMind-L + head | -0.002 | -0.006 | 0.002 |
| 3 | ida2021 | DOFA-L + head | -0.005 | -0.012 | 0.003 |
| 4 | ida2021 | Prithvi-600M-TL + head | -0.005 | -0.012 | 0.002 |
| 5 | ida2021 | Prithvi MAE decoder | -0.001 | -0.007 | 0.005 |
| 9 | laura2020 | TerraMind-L + head | -0.005 | -0.013 | 0.004 |
| 10 | laura2020 | DOFA-L + head | 0.013 | 0.005 | 0.024 |
| 11 | laura2020 | Prithvi-600M-TL + head | 0.000 | -0.003 | 0.004 |
| 12 | laura2020 | Prithvi MAE decoder | 0.009 | -0.000 | 0.018 |
| 16 | michael2018 | TerraMind-L + head | 0.001 | -0.010 | 0.010 |
| 17 | michael2018 | DOFA-L + head | 0.036 | -0.004 | 0.046 |
| 18 | michael2018 | Prithvi-600M-TL + head | 0.008 | 0.004 | 0.015 |
| 19 | michael2018 | Prithvi MAE decoder | 0.021 | 0.014 | 0.031 |
| 23 | pooled | TerraMind-L + head | -0.002 | -0.006 | 0.001 |
| 24 | pooled | DOFA-L + head | 0.005 | -0.004 | 0.016 |
| 25 | pooled | Prithvi-600M-TL + head | -0.004 | -0.010 | 0.002 |
| 26 | pooled | Prithvi MAE decoder | 0.005 | -0.001 | 0.010 |

## Findings

1. **Error is a property of the landscape; the encoder ranking is not.** Prithvi-300M-TL + head's chip errors are
   strongly clustered on the map (Moran's I 0.54-0.74, all p < 0.01): some areas are
   hard for every method. The gap to TerraMind-L is almost unclustered (I 0.01-0.18)
   and positive on 89%-91% of chips; the gap to DOFA-L is positive on
   98%-99% of chips. Prithvi's advantage is spread over the whole
   landfall areas, not concentrated in one place.
2. **Spatial dependence widens the intervals but changes no encoder conclusion.** Resampling 20 km blocks instead of
   chips makes the intervals 1.0-2.3 times wider. Every TerraMind-L and DOFA-L
   difference to Prithvi still excludes zero (smallest lower bound +14).
   Of the 24 comparisons of reference methods, 1 changes verdict (before vs Prithvi head, Ida partial).
3. **Distance to visible ground matters for Prithvi's pretrained decoder, not for the heads.** On partly hidden chips the
   MAE decoder's error grows from 143 next to visible ground to 185
   at ≥ 2.4 km, but it stays the best method at every distance. The errors of the three heads hardly depend on distance
   (Prithvi 221-229, TerraMind-L 240-248,
   DOFA-L 285-296), so they gain little from visible neighbours.
4. **Same order on every land cover.** TerraMind-L + head is worse than Prithvi + head on every main land cover (+11
   to +29), DOFA-L on every one (+47 to +82).
   For Prithvi + head, crops and towns are the hardest main covers and woody wetland and forest the easiest. Prithvi's MAE
   decoder beats the Prithvi head clearly in developed land (-55) and is worse on
   crops (+14).
5. **Storm exposure.** Prithvi + head has the lowest error in every gust class and every distance-to-track class.
   Error is largest within 20 km of the track and beyond 100 km for every method; because gust and track distance are
   tied to place (and so to land cover), these curves are not a clean storm-intensity effect. On damaged patches the three heads reproduce about half of the real NDVI loss at
   every gust (0.50-0.56 for Prithvi). Prithvi's pretrained decoder reproduces
   0.44 at the weakest gusts but only 0.12 at the strongest: it
   returns the hardest-hit ground towards its pre-storm state.
6. **Forest damage mapped by the US Forest Service.** In the real post-storm image, survey-damaged forest lost
   0.038 more NDVI than undamaged forest (pooled). The fills keep
   44% (Prithvi + head), 50% (TerraMind-L + head),
   30% (DOFA-L + head) and 31% (MAE decoder) of
   that contrast. TerraMind-L and Prithvi do not differ reliably in any storm.

**Caveats.** Gust and track distance are tied to place, so their curves also reflect land cover. Twenty-kilometre blocks
remove most but not all spatial dependence. The survey labels whole polygons, not single patches.

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as a second reference

1. **Its small advantage over 300M-TL survives the block bootstrap.** Fully hidden chips: -6.5 to
   -3.8 RMSE, reliable in all three storms. Partly hidden chips: -3.5 to -1.3, reliable only
   in Michael. Resampling 20 km blocks instead of chips changes none of these verdicts.
2. **It holds on the common land covers, not on all.** 600M-TL is reliably better on mixed patches, woody wetland, forest and
   crops (-6.8 to -3.0), level on pasture, developed land and marsh, and
   reliably worse on the rare "other" class (+13.7, 1,801 patches).
3. **No dependence on the storm.** Its mean error is below 300M-TL's in every gust, track-distance and
   distance-to-visible-ground class. The share of real NDVI loss it reproduces is about the same
   (0.51-0.58 vs 0.50-0.56).
4. **Forest-damage survey: no reliable overall gain.** The fills keep 54% of the real damaged-undamaged
   contrast against 44% for 300M-TL, but the pooled difference includes zero, and in Michael 600M-TL keeps
   reliably less.

**Caveat.** 600M-TL's head works on a finer token grid (14 px instead of 16 px), so the gain may come from the grid rather than
from the larger encoder.
{% endraw %}

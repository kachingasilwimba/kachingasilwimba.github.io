---
layout: tutorial
title: "Hurricane damage seen by frozen embeddings: Prithvi-EO-2.0 against TerraMind and DOFA"
permalink: /geoai/foundation-models/storm-embeddings/
description: "Repeat the storm-embedding analysis with frozen TerraMind-L and DOFA-L on exactly the same images, and compare how each encoder's change tracks wind and power outages."
track: foundation-models
number: 4
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embedding_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--storm-embeddings-01.webp
minutes: 12
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Repeat the storm-embedding analysis with frozen TerraMind-L and DOFA-L on exactly the same images, and compare how each encoder's change tracks wind and power outages.

| **Question** | Is seeing hurricane damage in frozen embeddings special to Prithvi, or does any same-size model see it? |
| **Data** | HLS composites, chips and 480 m patches of the storm study for Ida, Laura and Michael; URMA gust; EAGLE-I outages |
| **Notebook** | [`notebooks/storm_embedding_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embedding_comparison.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** In the storm-embedding study, the frozen Prithvi-EO-2.0-300M-TL encoder, with no damage labels and no
fine-tuning, changed more between pre- and post-storm images in the parishes/counties that the strongest winds hit than
in quiet ones. Is that a property of Prithvi, or does any Earth-observation foundation model of the same size see the
storm? We repeat the analysis with **TerraMind-1.0-large** (305 M encoder parameters) and **DOFA-large** (337 M) on
**exactly the same images, chips and 480 m patches**, for three hurricanes. As a second reference we add the largest
Prithvi, **Prithvi-EO-2.0-600M-TL** (631 M), whose embeddings the storm study also made: its patches are 14 px (420 m),
so its patch distances are area-averaged onto the same 480 m grid before scoring.

| Storm | Landfall | Area | Storm-year windows vs baseline year | Chips (224 × 224 px, 6.7 km) |
|---|---|---|---|---|
| **Ida** | 29 Aug 2021, Louisiana | Louisiana parishes | 2021 vs 2019 | 5,376 |
| **Laura** | 27 Aug 2020, Louisiana | Louisiana parishes | 2020 vs 2022 | 4,352 |
| **Michael** | 10 Oct 2018, Florida panhandle | Florida counties | 2018 vs 2021 | 4,096 |

**Data (from the storm study, unchanged).** Harmonized Landsat-Sentinel (HLS, 30 m) surface reflectance, six bands
(blue, green, red, NIR, SWIR 1, SWIR 2), composited over a pre-storm and a post-storm window in the storm year and over
the same calendar windows in a baseline year without a storm. Pixels without a clear view are set to the band mean.
Per parish/county: the storm's maximum wind gust (URMA analysis) and the peak share of customers without power
(EAGLE-I).
**Hit** = the 10 parishes/counties with the highest storm gust, **control** = 10 with the lowest (for Michael: the
lowest among north Florida counties), the storm study's design.

**Method (identical for every encoder).**
1. Each chip and window goes through the frozen encoder; the last-layer patch tokens are kept (14 × 14 patches of
   16 px = 480 m; both Prithvi-TL models also get the date and location, TerraMind and DOFA take no such inputs).
2. Per patch: change in the storm year Δ<sub>storm</sub> = 1 − cos(pre, post), and the same for the baseline year;
   **storm effect = Δ<sub>storm</sub> − Δ<sub>baseline</sub>** (removes ordinary seasonal change).
3. Patches kept exactly as in the storm study: ≥ 90 % clear in all four windows, < 30 % water, inside a parish/county;
   a parish/county needs ≥ 100 such patches. Its score is the mean patch effect. All encoders are scored on the
   same patches and parishes.

**How we compare.** Cosine distances of different encoders are on different scales, so only scale-free measures are
used: (a) **AUC**, the probability that a hit parish scores above a control parish (0.5 = no signal), and Cohen's d;
(b) **Spearman ρ** of the parish score with gust and with outage (and of outage given gust); (c) **agreement** between
encoders (Spearman ρ over patches and over parishes). Intervals are 95 % bootstraps over parishes. The Prithvi numbers
are recomputed from the study's saved patch table and checked to equal its published parish scores.

| storm | 2021_pre | 2021_post | 2019_pre | 2019_post | 2020_pre | 2020_post | 2022_pre | 2022_post | 2018_pre | 2018_post |
|---|---|---|---|---|---|---|---|---|---|---|
| Ida | 2021-07-30 to 2021-08-28 | 2021-08-30 to 2021-09-28 | 2019-07-30 to 2019-08-28 | 2019-08-30 to 2019-09-28 | NaN | NaN | NaN | NaN | NaN | NaN |
| Laura | NaN | NaN | NaN | NaN | 2020-07-27 to 2020-08-23 | 2020-08-28 to 2020-09-13 | 2022-07-27 to 2022-08-23 | 2022-08-28 to 2022-09-13 | NaN | NaN |
| Michael | 2021-09-10 to 2021-10-08 | 2021-10-12 to 2021-11-10 | NaN | NaN | NaN | NaN | NaN | NaN | 2018-09-10 to 2018-10-08 | 2018-10-12 to 2018-11-10 |

## Step 1 · Where does each encoder see change?

Each square is one 6.7 km chip, coloured by the mean storm effect of its good patches. To put the encoders on one
colour scale the patch effects are z-scored per encoder and storm (0 = average patch, units = standard deviations).
Black line: the storm's track (NOAA HURDAT2). Thick outlines: hit (red) and control (blue) parishes/counties.

![Where does each encoder see change?](/assets/portfolio/tutorials/foundation-models--storm-embeddings-01.webp){: loading="lazy"}

## Step 2 · Do hit parishes change more than control parishes?

AUC = probability that a randomly chosen hit parish/county has a larger storm effect than a randomly chosen control one
(0.5 = no difference, 1 = every hit above every control). Cohen's d = difference of the group means in units of their
pooled standard deviation. Bars: 95 % bootstrap intervals resampling parishes within each group. With 10 + 10
parishes per storm the intervals are wide.

![Do hit parishes change more than control parishes?](/assets/portfolio/tutorials/foundation-models--storm-embeddings-02.webp){: loading="lazy"}

|  | storm | model | n_hit | n_control | hit_mean | control_mean | auc | auc_lo | auc_hi | cohen_d | d_lo | d_hi | mw_p | within_hit_wilcoxon_p |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | ida2021 | Prithvi-300M-TL | 10 | 10 | 0.025 | -0.001 | 0.85 | 0.63 | 1.00 | 1.586 | 0.907 | 3.115 | 0.009 | 0.010 |
| 1 | ida2021 | TerraMind-L | 10 | 10 | 0.034 | -0.002 | 0.75 | 0.48 | 0.97 | 0.967 | 0.082 | 2.700 | 0.064 | 0.064 |
| 2 | ida2021 | DOFA-L | 10 | 10 | 0.014 | -0.005 | 0.72 | 0.46 | 0.94 | 0.693 | -0.147 | 2.181 | 0.104 | 0.193 |
| 3 | ida2021 | Prithvi-600M-TL | 10 | 10 | 0.017 | -0.001 | 0.81 | 0.55 | 1.00 | 1.443 | 0.705 | 2.973 | 0.021 | 0.020 |
| 4 | laura2020 | Prithvi-300M-TL | 10 | 10 | -0.003 | -0.009 | 0.61 | 0.34 | 0.84 | 0.626 | -0.227 | 1.509 | 0.427 | 0.557 |
| 5 | laura2020 | TerraMind-L | 10 | 10 | -0.011 | -0.027 | 0.67 | 0.40 | 0.91 | 0.650 | -0.197 | 1.836 | 0.212 | 0.322 |
| 6 | laura2020 | DOFA-L | 10 | 10 | -0.018 | -0.025 | 0.58 | 0.31 | 0.84 | 0.230 | -0.636 | 1.405 | 0.571 | 0.193 |
| 7 | laura2020 | Prithvi-600M-TL | 10 | 10 | -0.003 | -0.009 | 0.67 | 0.40 | 0.89 | 0.716 | -0.145 | 1.652 | 0.212 | 0.375 |
| 8 | michael2018 | Prithvi-300M-TL | 10 | 10 | 0.006 | -0.006 | 0.88 | 0.68 | 1.00 | 1.488 | 0.807 | 2.570 | 0.005 | 0.064 |
| 9 | michael2018 | TerraMind-L | 10 | 10 | 0.010 | -0.032 | 0.84 | 0.65 | 0.97 | 1.408 | 0.775 | 2.379 | 0.011 | 0.232 |
| 10 | michael2018 | DOFA-L | 10 | 10 | 0.010 | -0.026 | 0.80 | 0.58 | 0.96 | 1.236 | 0.544 | 2.262 | 0.026 | 0.375 |
| 11 | michael2018 | Prithvi-600M-TL | 10 | 10 | 0.004 | -0.005 | 0.86 | 0.65 | 1.00 | 1.366 | 0.671 | 2.338 | 0.007 | 0.084 |

## Step 3 · Does the change grow with the wind and with outages?

Spearman ρ between the parish/county storm effect and (a) the storm's maximum gust, (b) the peak share of customers
without power, over all parishes/counties with enough clear patches. Panel c: ρ with outage after removing what gust
explains (partial Spearman; permutation p). Bars: 95 % bootstrap intervals resampling parishes.

![Does the change grow with the wind and with outages?](/assets/portfolio/tutorials/foundation-models--storm-embeddings-03.webp){: loading="lazy"}

|  | vs | gust | outage | outage \| gust |
|---|---|---|---|---|
| storm | model |  |  |  |
| ida2021 | DOFA-L | -0.079 | -0.060 | -0.008 |
| Prithvi-300M-TL | 0.064 | 0.205 | 0.224 |  |
| Prithvi-600M-TL | 0.035 | 0.151 | 0.176 |  |
| TerraMind-L | -0.026 | 0.054 | 0.099 |  |
| laura2020 | DOFA-L | 0.062 | 0.323 | 0.462 |
| Prithvi-300M-TL | 0.163 | 0.279 | 0.252 |  |
| Prithvi-600M-TL | 0.193 | 0.332 | 0.303 |  |
| TerraMind-L | 0.180 | 0.338 | 0.331 |  |
| michael2018 | DOFA-L | 0.550 | 0.445 | -0.057 |
| Prithvi-300M-TL | 0.723 | 0.630 | 0.039 |  |
| Prithvi-600M-TL | 0.692 | 0.614 | 0.064 |  |
| TerraMind-L | 0.649 | 0.574 | 0.052 |  |

|  | storm | model | vs | rho_model_minus_prithvi600 | lo | hi | p_two_sided |
|---|---|---|---|---|---|---|---|
| 0 | ida2021 | Prithvi-300M-TL | gust | 0.029 | -0.023 | 0.091 | 0.327 |
| 1 | ida2021 | Prithvi-300M-TL | outage | 0.054 | 0.004 | 0.124 | 0.034 |
| 2 | ida2021 | TerraMind-L | gust | -0.061 | -0.130 | 0.004 | 0.063 |
| 3 | ida2021 | TerraMind-L | outage | -0.097 | -0.184 | -0.023 | 0.004 |
| 4 | ida2021 | DOFA-L | gust | -0.114 | -0.255 | 0.018 | 0.092 |
| 5 | ida2021 | DOFA-L | outage | -0.211 | -0.375 | -0.075 | 0.000 |
| 6 | laura2020 | Prithvi-300M-TL | gust | -0.030 | -0.103 | 0.042 | 0.406 |
| 7 | laura2020 | Prithvi-300M-TL | outage | -0.053 | -0.126 | 0.021 | 0.163 |
| 8 | laura2020 | TerraMind-L | gust | -0.013 | -0.148 | 0.120 | 0.887 |
| 9 | laura2020 | TerraMind-L | outage | 0.006 | -0.127 | 0.143 | 0.895 |
| 10 | laura2020 | DOFA-L | gust | -0.131 | -0.310 | 0.063 | 0.162 |
| 11 | laura2020 | DOFA-L | outage | -0.008 | -0.142 | 0.140 | 0.896 |
| 12 | michael2018 | Prithvi-300M-TL | gust | 0.031 | -0.018 | 0.110 | 0.272 |
| 13 | michael2018 | Prithvi-300M-TL | outage | 0.016 | -0.037 | 0.083 | 0.550 |
| 14 | michael2018 | TerraMind-L | gust | -0.042 | -0.216 | 0.103 | 0.595 |
| 15 | michael2018 | TerraMind-L | outage | -0.040 | -0.210 | 0.120 | 0.608 |
| 16 | michael2018 | DOFA-L | gust | -0.142 | -0.363 | 0.018 | 0.094 |
| 17 | michael2018 | DOFA-L | outage | -0.170 | -0.408 | -0.004 | 0.042 |

## Step 4 · Do the encoders see the same change?

Each dot is one parish/county: its storm effect from Prithvi-300M-TL (x) against TerraMind-L, DOFA-L or
Prithvi-600M-TL (y). The table gives the
agreement over all good patches (480 m) and over parishes/counties.

![Do the encoders see the same change?](/assets/portfolio/tutorials/foundation-models--storm-embeddings-04.webp){: loading="lazy"}

|  | storm | a | b | patch_rho | parish_rho | n_patches | n_parishes |
|---|---|---|---|---|---|---|---|
| 0 | ida2021 | Prithvi-300M-TL | TerraMind-L | 0.702 | 0.943 | 340241 | 63 |
| 1 | ida2021 | Prithvi-300M-TL | DOFA-L | 0.383 | 0.848 | 340241 | 63 |
| 2 | ida2021 | Prithvi-300M-TL | Prithvi-600M-TL | 0.863 | 0.985 | 340241 | 63 |
| 3 | ida2021 | TerraMind-L | DOFA-L | 0.400 | 0.934 | 340241 | 63 |
| 4 | ida2021 | TerraMind-L | Prithvi-600M-TL | 0.689 | 0.975 | 340241 | 63 |
| 5 | ida2021 | DOFA-L | Prithvi-600M-TL | 0.399 | 0.896 | 340241 | 63 |
| 6 | laura2020 | Prithvi-300M-TL | TerraMind-L | 0.690 | 0.929 | 144485 | 51 |
| 7 | laura2020 | Prithvi-300M-TL | DOFA-L | 0.360 | 0.826 | 144485 | 51 |
| 8 | laura2020 | Prithvi-300M-TL | Prithvi-600M-TL | 0.871 | 0.984 | 144485 | 51 |
| 9 | laura2020 | TerraMind-L | DOFA-L | 0.370 | 0.920 | 144485 | 51 |
| 10 | laura2020 | TerraMind-L | Prithvi-600M-TL | 0.665 | 0.935 | 144485 | 51 |
| 11 | laura2020 | DOFA-L | Prithvi-600M-TL | 0.368 | 0.832 | 144485 | 51 |
| 12 | michael2018 | Prithvi-300M-TL | TerraMind-L | 0.705 | 0.892 | 231350 | 39 |
| 13 | michael2018 | Prithvi-300M-TL | DOFA-L | 0.419 | 0.853 | 231350 | 39 |
| 14 | michael2018 | Prithvi-300M-TL | Prithvi-600M-TL | 0.855 | 0.987 | 231350 | 39 |
| 15 | michael2018 | TerraMind-L | DOFA-L | 0.411 | 0.942 | 231350 | 39 |
| 16 | michael2018 | TerraMind-L | Prithvi-600M-TL | 0.677 | 0.926 | 231350 | 39 |
| 17 | michael2018 | DOFA-L | Prithvi-600M-TL | 0.427 | 0.898 | 231350 | 39 |

## Findings

1. **All three encoders see the hurricanes, and they largely agree.** Over parishes/counties the storm effects of
   the three encoders correlate at ρ = 0.83-0.94 (Step 4). At the level of single 480 m patches,
   TerraMind-L agrees with Prithvi far more (ρ = 0.69-0.70) than DOFA-L does
   (ρ = 0.36-0.42).
2. **Hit vs control: Prithvi is the clearest in two of three storms.** For Ida and Michael,
   Prithvi has the highest AUC (0.85 and 0.88; Mann-Whitney p =
   0.009 and 0.005); TerraMind-L (0.75,
   0.84) and DOFA-L (0.72,
   0.80) come next. For Laura no encoder separates the groups (all p > 0.05): the
   storm study already found Laura's post-storm composites cloudy; there TerraMind-L's AUC
   (0.67) is above Prithvi's (0.61), but neither is
   distinguishable from chance.
3. **Dose-response.** For Michael all three encoders' storm effects rise with gust and with outages (all p < 0.05),
   most strongly for Prithvi (ρ with gust 0.72, with outage 0.63) and
   least for DOFA-L (0.55, 0.44). For Ida no
   encoder tracks outages. For Laura the outage correlations are similar across encoders (0.28 /
   0.34 / 0.32), and once gust is held fixed
   TerraMind-L (+0.33, p = 0.020) and DOFA-L
   (+0.46, p = 0.001) keep a partial correlation with outages that
   Prithvi does not reach at p < 0.05 (+0.25, p = 0.075).
4. **No encoder is reliably better than Prithvi.** In the paired bootstrap of ρ(encoder) − ρ(Prithvi) over the same
   parishes, 2 of 12 differences exclude zero, and both favour
   Prithvi (TerraMind-L vs outage, Ida: -0.15, DOFA-L vs outage, Ida: -0.27).
   The other differences are too uncertain with 36-62 parishes per storm. Overall: TerraMind-L ≈ Prithvi, DOFA-L
   somewhat weaker.

5. **The largest Prithvi, 600M-TL, sees the same thing as 300M-TL.** Their parish scores correlate at
   ρ = 0.98-0.99 and their 480 m patch scores at
   ρ = 0.86-0.87, far closer than any other pair. Its hit-vs-control AUC (Ida
   0.81, Laura 0.67, Michael 0.86) lies between Prithvi-300M-TL's and
   TerraMind-L's. Against 600M-TL as the reference, 4 of 18 paired ρ differences exclude zero; the only
   one above zero is Prithvi-300M-TL's, TerraMind-L and DOFA-L are never reliably ahead: Prithvi-300M-TL vs outage, Ida: +0.05, TerraMind-L vs outage, Ida: -0.10, DOFA-L vs outage, Ida: -0.21, DOFA-L vs outage, Michael: -0.17.
   Doubling Prithvi's size therefore adds nothing measurable to the storm signal (on Ida's outages the smaller model is
   even slightly ahead).

**Caveats.** Three storms; parishes and counties are few and large; 600M-TL's 420 m patches were area-averaged onto the
480 m grid; both Prithvi-TL models also receive the date and location,
the others do not; TerraMind and DOFA were given HLS data (TerraMind's L2A statistics, DOFA the HLS statistics), not
the Sentinel-2 data they were pretrained on.
{% endraw %}

---
layout: tutorial
title: "Pre-storm embeddings as exposure features for outage forecasts"
permalink: /geoai/storm-embeddings/prestorm-exposure/
redirect_from: /tutorials/storm-embeddings/prestorm-exposure/
description: "Post-storm change only exists after landfall. A forecast needs information available *before* landfall. This tutorial asks whether the pre-storm embedding, a description of what is on the ground, explains outages beyond gust and beyond the exposure features an outage model already has."
track: storm-embeddings
number: 7
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/07_prestorm_exposure.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-cross-storm-prithvi-eo-v2-300-tl-fig-prestorm-exposure.webp
minutes: 3
level: "Advanced"
compute: "CPU, minutes"
---
{% raw %}
> Post-storm change only exists after landfall. A forecast needs information available *before* landfall. This
> tutorial asks whether the pre-storm embedding, a description of what is on the ground, explains outages beyond gust
> and beyond the exposure features an outage model already has.

| **Question** | Do pre-storm Prithvi embeddings capture vulnerability, and do they improve outage prediction for a new storm? |
| **Data** | 149 unit × storm rows (63 Ida, 52 Laura, 34 Michael); storm-year pre-window embeddings; TC-OPM exposure rasters (tree canopy, canopy height, population, distribution-line density) |
| **Code** | [`scripts/06_prestorm_exposure.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/06_prestorm_exposure.py), [`notebooks/cross_storm/prithvi_eo_v2_300_tl/prestorm_exposure_prithvi_eo_v2_300_tl.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/cross_storm/prithvi_eo_v2_300_tl/prestorm_exposure_prithvi_eo_v2_300_tl.ipynb) |
| **Compute** | CPU, minutes |
| **Level** | Advanced |

## What you will learn

- How to compress 1,024-number embeddings into a few interpretable components with PCA, without leaking outage data.
- How to evaluate a feature the way a forecast is used: **leave one storm out**.
- Why a feature can carry real signal and still not help prediction.

## Step 1: Build the features

- **Outcome:** peak share of customers out, on a logit scale after clipping to [0.002, 0.998].
- **Prithvi exposure:** county mean of the last-layer pre-storm embedding (chips ≥ 90% clear in the pre window),
  reduced by PCA fitted on all pre-storm chips of all storms. PCA uses no outage data, and pre-storm imagery exists
  before landfall, so this is not leakage.
- **TC-OPM exposure:** tree canopy (area- and line-weighted), canopy height, share of canopy > 20 m, log population
  density, log line density.
- **Image baseline:** county mean pre-storm NDVI and water %.

## Step 2: Models and evaluation

Ridge regression on standardised features. Gust and gust² always enter; every exposure feature enters alone and as
gust × feature, because exposure should change *how strongly* outages respond to wind.

```bash
python 06_prestorm_exposure.py prithvi_eo_v2_300_tl 5      # 5 principal components (3 and 10 as checks)
```

| Scheme | Train on | Predict | Question |
|---|---|---|---|
| Leave one storm out | two storms | the third | does it help for a **new** storm (the forecast case)? |
| Leave one unit out | pooled, intercept per storm | one unit | does it explain differences between units within known storms? |

## Results

![Pre-storm exposure](/assets/portfolio/tutorials/storm-embeddings--figures-cross-storm-prithvi-eo-v2-300-tl-fig-prestorm-exposure.webp){: loading="lazy"}

- **The components are landscape axes, learned without labels.** PC2 is tree cover (ρ with canopy −0.81), PC1 separates
  water/wetland from land (ρ with water −0.77), PC5 follows population and line density (ρ +0.58, +0.53).
- **They carry outage signal beyond gust within storms:** PC2 partial ρ = −0.20 (p = 0.03), PC3 +0.23 (p = 0.01).
  More forest, more outages at the same gust: the tree-fall mechanism.
- **They do not transfer to a new storm.** Leave one storm out, adding them changes mean ρ by **−0.151
  [−0.245, −0.063]** (Laura falls from 0.81 to 0.44). TC-OPM's own exposure features add +0.006 [−0.046, +0.063].
- Within the pooled storms, the gain is small: +0.024 [−0.007, +0.058].

## Interpreting the result

- From one cloud-free summer composite, the embedding reproduces the exposure maps an outage model builds from separate
  canopy, population and line rasters.
- With two training storms, a model learns storm-specific landscape–outage relations (and state/year differences in
  the imagery) that do not hold for the third. Exposure effects need many storms to estimate.
- The right test is the full TC-OPM storm set (hundreds of storm × state pairs): add the components next to the canopy
  features and judge them with its leave-one-storm-out evaluation.

## Try it yourself

1. Fit PCA on **one** storm's chips only and transform the others. Do the components still mean the same thing?
2. Replace ridge with a gradient-boosted model. Does leave-one-storm-out performance get better or worse?

## Key takeaways

- Pre-storm embeddings are a label-free exposure map (forest, water, settlement).
- They explain outages beyond gust within storms, but hurt prediction for a new storm with only three storms.
- Evaluate forecast features with leave-one-storm-out, never only within the storms you trained on.

**Previous:** [Tutorial 6](/geoai/storm-embeddings/within-county-detail/) · **Next:** [Tutorial 8: Embeddings step by step](/geoai/storm-embeddings/embeddings-step-by-step/)
{% endraw %}

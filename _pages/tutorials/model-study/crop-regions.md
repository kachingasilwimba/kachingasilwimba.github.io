---
layout: tutorial
title: "Does crop accuracy hold up across US regions?"
permalink: /geoai/model-study/crop-regions/
redirect_from: /tutorials/model-study/crop-regions/
description: "A single test score averages over very different places. Splitting it by region, and by distance to the nearest training chip, shows where the model can be trusted."
track: model-study
number: 14
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/14_crop_regions.md
image: /assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A7-regional-accuracy-A7-1-regional-accuracy.webp
minutes: 3
level: "Intermediate"
compute: "CPU, about 1 minute (optional GPU part: about 1 minute more)"
---
{% raw %}
> A single test score averages over very different places. Splitting it by region, and by distance to the nearest
> training chip, shows where the model can be trusted.

| **Question** | Does accuracy differ by region, and does it drop far from the training data? |
| **Data** | Per-chip confusion matrices of the 600M-TL crop run, chip coordinates, US Census county boundaries |
| **Notebook** | [`multicrop/additional_600m_tl/A7_regional_accuracy.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/additional_600m_tl/A7_regional_accuracy.ipynb) |
| **Compute** | CPU, about 1 minute (optional GPU part: about 1 minute more) |
| **Level** | Intermediate |

## What you will learn

- How to place chips in states and regions with a **point-in-polygon join**.
- How to compute grouped scores with bootstrap intervals from per-chip confusion matrices.
- Why regional differences must be read together with each region's **class mix**.

## Background

The model was fine-tuned on chips from across the contiguous US, and the test chips come from the same regions. A good
average score can hide regions where it is poor. Two questions:

1. **Regions:** is accuracy similar in the Midwest, South, West and Northeast?
2. **Distance:** are test chips far from any training chip predicted worse? If so, the test set flatters the model for
   new areas.

## Step 1: Assign every chip to a state and Census region

```python
meta = pd.read_csv(RUN_RES / "chip_metadata.csv")                    # chip_id, lat, lon, study_split
meta = au.assign_states(meta, COUNTY_ZIP)                              # adds state and region (needs geopandas)
```

## Step 2: Score each group

```python
REG = au.group_scores(CMS0, T.region.values)      # mIoU and overall accuracy (OA) with bootstrap CIs per region
```

Scores are computed from the **pooled** confusion matrix of the group's chips, the same way as the overall score.

## Step 3: Distance to the nearest training chip

The great-circle (haversine) distance from each test chip to every training or validation chip, keeping the minimum:

```python
def hav_km(lat1, lon1, lat2, lon2):
    p1, p2 = np.radians(lat1)[:, None], np.radians(lat2)[None]
    dl = np.radians(lon2)[None] - np.radians(lon1)[:, None]
    a = np.sin((p2 - p1) / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2) ** 2
    return 2 * 6371 * np.arcsin(np.sqrt(a))
T["nearest_train_km"] = hav_km(T.lat, T.lon, train.lat, train.lon).min(1)
```

## Step 4 (optional, GPU): Does the location input help anywhere?

Rerun the test set with the date and location inputs removed and compare per region.

## Results

![Regional accuracy](/assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A7-regional-accuracy-A7-1-regional-accuracy.webp){: loading="lazy"}

| Region | Test chips | Training chips | mIoU [95% interval] | Overall accuracy |
|---|---|---|---|---|
| Midwest | 465 | 1,749 | 0.547 [0.532, 0.565] | 0.73 |
| South | 207 | 876 | 0.456 [0.433, 0.477] | 0.65 |
| West | 75 | 370 | 0.407 [0.377, 0.435] | 0.66 |
| Northeast | 24 | 88 | 0.395 [0.350, 0.414] | 0.64 |

| Distance to nearest training chip | Test chips | mIoU [95% interval] |
|---|---|---|
| 5–10 km | 536 | 0.516 [0.504, 0.527] |
| 10–20 km | 135 | 0.533 [0.507, 0.556] |
| 20–40 km | 81 | 0.549 [0.523, 0.568] |
| > 40 km | 19 | 0.472 [0.416, 0.511] |

Removing the date and location inputs changes regional mIoU by −0.002 to −0.007 (largest in the West).

## Interpreting the result

- **The Midwest is clearly best.** It has most of the training data, and its classes (corn, soybeans) are the easiest.
- **Check the class mix before blaming the region.** The West has no soybeans and many "Other", alfalfa and fallow
  pixels, which are hard everywhere; the South has all the cotton. Part of each region's lower mIoU is its crop mix. The
  gap in overall accuracy (0.64–0.73) is smaller than the gap in mIoU.
- **Accuracy does not fall with distance over most of the range** (Spearman ρ = +0.14 between distance and chip
  accuracy). No test chip is within 5 km of a training chip, so every test chip is already "new ground".
- **The 19 chips more than 40 km away score lower (0.47)**, but the group is small and the interval wide. Holding out
  whole regions during training is the test that would settle this.
- **Location input barely matters,** consistent with the study's earlier finding (−0.002 overall).

## Try it yourself

1. Recompute the regional comparison using only the five classes present in every region. Does the Midwest still lead?
2. Plot chip accuracy against latitude. Is there a north–south gradient within the Midwest?

## Key takeaways

- Split scores by region and by distance to training data; report both with intervals.
- Regional mIoU ranges from 0.40 (Northeast) to 0.55 (Midwest), partly because of different crop mixes.
- There is no general drop in accuracy with distance; only the few chips more than 40 km away score lower.

**Previous:** [Tutorial 13](/geoai/model-study/crop-field-edges/) · **Next:** [Tutorial 15: Can the crop confidence be trusted?](/geoai/model-study/crop-confidence/)
{% endraw %}

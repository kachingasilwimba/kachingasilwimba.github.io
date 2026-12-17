---
layout: tutorial
title: "Landslide errors by terrain"
permalink: /geoai/model-study/landslide-terrain/
redirect_from: /tutorials/model-study/landslide-terrain/
description: "The landslide model sees only six optical bands, but the dataset also has slope and elevation. Are the model's false alarms on terrain where landslides are unlikely, and would a simple slope rule remove them?"
track: model-study
number: 10
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/10_landslide_terrain.md
image: /assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A2-errors-by-slope-A2-1-errors-by-terrain.webp
minutes: 3
level: "Intermediate"
compute: "GPU once (validation predictions, then cached), about 2 minutes"
---
{% raw %}
> The landslide model sees only six optical bands, but the dataset also has slope and elevation. Are the model's false
> alarms on terrain where landslides are unlikely, and would a simple slope rule remove them?

| **Question** | Where (by slope and elevation) are the false alarms and misses? Does a slope filter help? |
| **Data** | Saved test probabilities (800 tiles), slope and elevation layers of Landslide4Sense, validation predictions from the same checkpoint |
| **Notebook** | [`landslide/additional_600m_tl/A2_errors_by_slope.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/additional_600m_tl/A2_errors_by_slope.ipynb) |
| **Compute** | GPU once (validation predictions, then cached), about 2 minutes |
| **Level** | Intermediate |

## What you will learn

- How to break errors down by an external variable using **quantile bins**.
- How to test a post-processing rule honestly: **choose it on validation, apply it once to test**, and judge the change
  with a paired bootstrap.
- Why a gain in pixel F1 can come with more false-alarm objects.

## Background

Landslides need slope. If many false alarms sat on flat ground (riverbeds, fields, roads), a rule like "no landslide
where slope < s" would remove them for free, and it would also suggest adding terrain as an input when training.

Slope and elevation are used in the dataset's own (normalised) units. That is fine here: every comparison uses
**quintiles** (five bins with 20% of the test pixels each), so the units never matter.

## Step 1: Read terrain for every test tile

```python
SLOPE_I = ALL_BANDS.index("SLOPE"); DEM_I = ALL_BANDS.index("DEM")         # layers 12 and 13
ter = np.stack([load_raw("test", t)[0][..., [SLOPE_I, DEM_I]] for t in tid])
hat = (prob >= THR) & valid          # predicted landslide (THR = validation-tuned 0.325)
ref = (mask == 1) & valid            # real landslide
```

## Step 2: Errors per quintile

For each slope quintile: the share of all landslide pixels, false alarms (`hat & ~ref`) and misses (`~hat & ref`) that
fall in it, plus the false-alarm rate (share of background predicted as landslide) and miss rate.

If errors were spread like pixels, each quintile would hold 20% of them.

## Step 3: A slope filter, chosen on validation

```python
cands = [-np.inf] + list(np.nanpercentile(slope_v[mask_v == 1], [0, 1, 2, 5, 10, 15, 20, 30]))
vt = [au.pixel_scores(*au.pixel_counts(prob_v, mask_v, THR, keep=slope_v >= s)) for s in cands]
S_MIN = cands[argmax F1]                                              # chosen on validation only
d, lo, hi, p = su.paired_bootstrap_diff(cm_no_filter, cm_filter, F1)  # applied once to test
```

The candidates are low percentiles of slope under **real** validation landslides, so the rule never removes more than a
small share of true landslide pixels.

## Results

![Errors by terrain](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A2-errors-by-slope-A2-1-errors-by-terrain.webp){: loading="lazy"}

| Slope quintile | Landslide pixels | False alarms | False-alarm rate | Miss rate | Precision |
|---|---|---|---|---|---|
| Q1 (flattest) | 11% | 20% | 1.1% | 45% | 0.35 |
| Q2 | 17% | 19% | 1.0% | 37% | 0.53 |
| Q3 | 20% | 19% | 1.0% | 33% | 0.57 |
| Q4 | 24% | 21% | 1.0% | 31% | 0.60 |
| Q5 (steepest) | 28% | 21% | 1.0% | 35% | 0.63 |

![Slope by outcome](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A2-errors-by-slope-A2-2-slope-by-outcome.webp){: loading="lazy"}

![Slope filter](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A2-errors-by-slope-A2-3-slope-filter.webp){: loading="lazy"}

The filter chosen on validation (slope ≥ 0.49) changes test scores by:

| Metric | Change | 95% interval |
|---|---|---|
| Precision | +0.015 | [+0.012, +0.020] |
| Recall | −0.011 | [−0.014, −0.008] |
| F1 | **+0.004** | [+0.001, +0.008] |
| IoU | +0.004 | [+0.001, +0.008] |

False-alarm objects go **up**, from 1,305 to 1,456, and 3 of 2,074 real landslides are lost.

## Interpreting the result

- **False alarms are not concentrated on flat ground.** Each slope quintile holds about 20% of them, and the false-alarm
  rate is about 1% everywhere. What changes with slope is the number of real landslides (11% in the flattest quintile,
  28% in the steepest), which is why precision is low on flat ground.
- **The slope filter barely helps.** F1 rises by 0.004: statistically real, practically negligible. Removing low-slope
  pixels also cuts some predicted blobs into pieces, which **increases** the number of false-alarm objects.
- **Misses are highest on flat ground (45%).** Landslides on gentle slopes (runout zones, deposits) look different from
  scarps, and the model finds them less often.
- **Conclusion:** the false alarms sit on slopes like real landslides, so terrain as a post-hoc rule cannot fix them.
  Terrain as a training input is a different question that this analysis does not answer.

## Try it yourself

1. Repeat Step 2 for **elevation** (the notebook already saves `errors_by_elevation.csv`). Are misses concentrated
   anywhere?
2. Apply the filter at the **object** level instead: drop predicted objects whose **median** slope is below `S_MIN`.
   Does that avoid creating extra fragments?

## Key takeaways

- Quantile bins make error breakdowns unit-free and easy to read: compare each bin's share with 20%.
- Choose any post-processing rule on validation and test it once, with a paired interval.
- For this model, slope does not separate false alarms from real landslides.

**Previous:** [Tutorial 9](/geoai/model-study/landslide-small-vs-baselines/) · **Next:** [Tutorial 11: Can the landslide probabilities be trusted?](/geoai/model-study/landslide-confidence/)
{% endraw %}

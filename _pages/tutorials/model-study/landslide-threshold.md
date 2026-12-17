---
layout: tutorial
title: "Choosing a threshold for landslide maps"
permalink: /geoai/model-study/landslide-threshold/
redirect_from: /tutorials/model-study/landslide-threshold/
description: "A segmentation model outputs a probability for every pixel; a map needs a yes/no. Where you cut decides which landslides you find and how many false alarms you accept."
track: model-study
number: 8
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/08_landslide_threshold.md
image: /assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A4-threshold-and-small-landslides-A4-1-threshold-tradeoff.webp
minutes: 3
level: "Beginner"
compute: "CPU, under 1 minute"
explorer: threshold
---
{% raw %}
> A segmentation model outputs a probability for every pixel; a map needs a yes/no. Where you cut decides which
> landslides you find and how many false alarms you accept.

| **Question** | How does the threshold trade small-landslide detection against false alarms? |
| **Data** | Saved test probabilities of the fine-tuned 600M-TL landslide model (800 tiles) |
| **Notebook** | [`landslide/additional_600m_tl/A4_threshold_and_small_landslides.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/additional_600m_tl/A4_threshold_and_small_landslides.ipynb) |
| **Compute** | CPU, under 1 minute |
| **Level** | Beginner |

## What you will learn

- How to score a map at the **pixel** level (precision, recall, F1, IoU) and at the **object** level (landslides found).
- Why a threshold that is best for pixel F1 can still miss most small landslides.
- How to read a threshold sweep, and why the test set must not be used to pick the threshold.

## Before you start

Read [Tutorial 0](/geoai/model-study/getting-started/) for the saved predictions and the helper module `additional_utils` (`au`).

## Background: pixels vs objects

A pixel score treats every pixel equally. A 5-hectare landslide has 500 pixels; a 0.05 ha one has 5. Pixel IoU is
therefore dominated by large landslides, and a model can score well while missing almost every small one.

An **object** score counts landslides instead. Connected groups of reference pixels are labelled as individual
landslides; a landslide is **found** if at least one predicted pixel touches it. A **false-alarm object** is a connected
group of predicted pixels that touches no real landslide.

The study tuned the threshold on the **validation** set to maximise pixel F1: **0.325**. The default for a probability
is 0.5.

## Step 1: Load the predictions and label the landslides

```python
pred = np.load(RUN_STORE / "test_predictions.npz", allow_pickle=True)
prob, mask = pred["prob"].astype(np.float32), pred["mask"]      # (800, 128, 128)
THR_T = au.tuned_threshold(RUN_RES)                               # 0.325, saved by the study
labels, objs = au.reference_objects(mask)                         # one id per landslide, with its area
```

`objs` has one row per landslide (2,074 on the test set) with its area in pixels and a size class
(< 0.1 ha, 0.1–0.25, 0.25–1, 1–4, > 4 ha; one pixel is 0.01 ha).

## Step 2: Sweep the threshold

For each threshold from 0.10 to 0.90, compute pixel scores, the share of landslides found per size, and the number
of false-alarm objects:

```python
for t in grid:
    p = prob >= t
    scores = au.pixel_scores(*au.pixel_counts(prob, mask, t))          # precision, recall, F1, IoU
    by_size = au.size_recall(objs, au.object_hits(labels, objs, p))     # share found per size class
    po = au.predicted_objects(p, mask)                                  # connected predicted objects
    false_alarm_objects = int((~po.touches_ref).sum())
```

## Step 3: Check which threshold a saved figure used

The study's figure L5 states its by-size panel is at 0.5. Comparing the saved table with the sweep shows which
threshold produced it:

```python
saved = pd.read_csv(RUN_RES / "object_recall_by_size.csv", index_col=0).recall_any
# compare with the sweep at 0.5 and at 0.325
```

It matches **0.325**, not 0.5. This is also why two IoU values circulate for the same run: 0.421 (at 0.5) and 0.425
(at 0.325).

## Results

![Threshold trade-off](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A4-threshold-and-small-landslides-A4-1-threshold-tradeoff.webp){: loading="lazy"}

**How to read it.** Each panel has the same x-axis (threshold). The black dotted line is the validation-tuned 0.325, the
grey one is 0.5.

- **(a) Landslides found, by size.** Large landslides (> 1 ha, dark lines) are found at almost any threshold. The
  smallest (< 0.1 ha, lightest line) fall from 55% at 0.10 to 20% at 0.325 and 10% at 0.5.
- **(b) False alarms.** False-alarm objects rise steeply as the threshold drops: 755 at 0.5, 1,305 at 0.325, 3,245 at 0.10.
- **(c) Pixel scores.** F1 and IoU are flat between about 0.3 and 0.5: moving the threshold there hardly changes the
  headline score but changes the small-landslide count by a factor of two.

| Threshold | Pixel F1 | Pixel IoU | < 0.1 ha found | False-alarm objects |
|---|---|---|---|---|
| 0.50 (default) | 0.593 | 0.421 | 10% | 755 |
| 0.325 (validation-tuned) | 0.596 | 0.425 | 20% | 1,305 |
| 0.10 | 0.43 | — | 55% | 3,245 |

<div class="explorer-slot" data-explorer="threshold"></div>

## Interpreting the result

- **Small landslides are not rescued by a lower threshold.** Finding half of them needs a threshold of 0.10, which more
  than doubles the false alarms and drops pixel F1 to 0.43. The model does not rank small landslides much above the
  background; it mostly does not see them. [Tutorial 9](/geoai/model-study/landslide-small-vs-baselines/) asks whether other models do
  better.
- **Report the threshold with every number.** A map at 0.5 and a map at 0.325 have nearly the same IoU but very
  different object counts.
- **Do not tune on the test set.** On this test set F1 peaks near 0.40 (0.604). Choosing that value would make the test
  score optimistic; the sweep is a sensitivity analysis, and the threshold stays the validation-tuned one.

## Try it yourself

1. Add a curve for **object precision** (share of predicted objects that touch a real landslide) to panel (c). At which
   threshold do half of the predicted objects become real?
2. Use a **size-aware rule**: keep predicted objects smaller than 10 pixels only if their mean probability is above a
   higher threshold. Does it cut false alarms without losing large landslides?

## Key takeaways

- Pixel scores hide small objects; always look at object-level detection by size.
- Between 0.3 and 0.5 the headline IoU barely moves, while small-landslide detection halves.
- Figure L5(b) uses the validation-tuned threshold (0.325), not 0.5.

**Previous:** [Tutorial 7](/geoai/model-study/crop-step-by-step/) · **Next:** [Tutorial 9: Small landslides vs baselines](/geoai/model-study/landslide-small-vs-baselines/)
{% endraw %}

---
layout: tutorial
title: "Can the landslide probabilities be trusted?"
permalink: /geoai/model-study/landslide-confidence/
redirect_from: /tutorials/model-study/landslide-confidence/
description: "A map is more useful when it also says where it is unsure. This tutorial checks whether the model's probabilities mean what they say, and whether \"unsure\" pixels are where the mistakes are."
track: model-study
number: 11
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/11_landslide_confidence.md
image: /assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A8-landslide-confidence-A8-1-landslide-calibration.webp
minutes: 3
level: "Beginner"
compute: "CPU, under 1 minute"
---
{% raw %}
> A map is more useful when it also says where it is unsure. This tutorial checks whether the model's probabilities
> mean what they say, and whether "unsure" pixels are where the mistakes are.

| **Question** | Are the 600M-TL landslide probabilities calibrated, and can they flag errors for review? |
| **Data** | Saved test probabilities (800 tiles, about 13 million pixels) |
| **Notebook** | [`landslide/additional_600m_tl/A8_landslide_confidence.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/additional_600m_tl/A8_landslide_confidence.ipynb) |
| **Compute** | CPU, under 1 minute |
| **Level** | Beginner |

## What you will learn

- What **calibration** means and how to read a **reliability diagram**.
- Two summary numbers: **ECE** (expected calibration error) and **Brier skill**.
- How to test whether uncertain pixels can be used as a **review flag**.

## Background: calibration

A model is calibrated if, among all pixels it gives a probability of about 0.7, about 70% really are landslide. To
check, group pixels into probability bins (0–0.1, 0.1–0.2, …) and compare each bin's **mean probability** with the
**share that is landslide**. Plotting one against the other gives the reliability diagram; a calibrated model lies on
the diagonal.

- **ECE** is the average gap between the two, weighted by the number of pixels per bin (0 = perfect).
- **Brier score** is the mean squared error of the probabilities. **Brier skill** compares it with a model that always
  predicts the overall landslide share: 0 = no better, 1 = perfect.

The model was trained with **focal loss**, which down-weights easy pixels and is known to distort probabilities, so some
miscalibration is expected.

## Step 1: Reliability and Brier skill

```python
p, y = prob[valid], mask[valid] == 1
tab, ece = au.reliability(p, y, n_bins=10)               # mean probability, observed share, count per bin
brier = np.mean((p - y) ** 2)
brier_ref = np.mean((y.mean() - y) ** 2)                 # always predict the landslide share
skill = 1 - brier / brier_ref
```

## Step 2: Predicted area per tile

Two ways to estimate landslide area in a tile: count pixels above the threshold, or **sum the probabilities** (the
expected number of landslide pixels). Compare both with the reference area.

## Step 3: Flag pixels near the threshold

For pixels close to the [decision threshold](/geoai/model-study/landslide-threshold/), a small change in
probability could flip the predicted class. Flag pixels within a distance `w` of that threshold and measure
what share of all errors falls inside the flagged area.

```python
THR = 0.325  # selected on the validation set
err = ((prob >= THR) != (mask == 1)) & valid
for w in np.arange(0.02, 0.30, 0.02):
    flagged = (np.abs(prob - THR) < w) & valid
    print(w, flagged.mean(), (flagged & err).sum() / err.sum())
```

## Results

![Landslide calibration](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A8-landslide-confidence-A8-1-landslide-calibration.webp){: loading="lazy"}

| Probability bin | Mean probability | Observed landslide share |
|---|---|---|
| 0.3–0.4 | 0.35 | 0.25 |
| 0.5–0.6 | 0.55 | 0.44 |
| 0.7–0.8 | 0.75 | 0.70 |
| 0.8–0.9 | 0.85 | 0.86 |
| 0.9–1.0 | 0.93 | 0.97 |

- **ECE 0.042**, **Brier skill 0.34**.
- **(a)** Below 0.8 the curve lies **below** the diagonal: the model gives landslide probabilities that are too high
  there. Above 0.85 it is slightly under-confident.
- **(b)** Summed probabilities rank tiles with landslides by their landslide area with Spearman ρ = 0.79. But tiles
  with **no** landslide still get a summed area of about 700–1,000 pixels (the horizontal band at the left): a small
  background probability summed over 16,384 pixels adds up.
- **(c)** Flagging the **4.9%** of pixels closest to the threshold captures **62%** of all pixel errors.

## How much of the map should you review?

Suppose you can check up to **5% of the pixels**. Which row captures the most errors within that budget?

| Distance from 0.325 | Pixels flagged | Share of all errors flagged |
|---|---|---|
| Under 0.10 | 1.2% | 29.0% |
| Under 0.20 | 3.1% | 52.4% |
| Under 0.24 | 4.9% | 61.8% |
| Under 0.26 | 7.1% | 67.2% |

Choose **0.24**. That flags pixels with probabilities between 0.085 and 0.565. For every 100 errors
on the map, about 62 are inside the flagged area and 38 are outside. To find the fraction of flagged
pixels that are wrong, divide the flagged error count by the number of flagged pixels.

These figures describe the test tiles. For a new map, choose the width on validation data, then check
how well it works on independent tiles.

## Interpreting the result

- **Check the bin around the threshold.** Among 68,376 pixels with probabilities from 0.3 to 0.4,
  the mean prediction was 34.7% and the observed landslide share was 24.6%.
- **Check empty tiles.** Compare the area above the threshold with the sum of probabilities. Small
  background probabilities can inflate the total across an entire tile.
- **Test recalibration.** Temperature scaling can improve calibration while preserving the ranking of
  binary predictions. It changes the probabilities, so recheck the decision threshold on validation data.

## Try it yourself

1. Fit a temperature `T` on the validation predictions (minimise the log-loss of `softmax(logits / T)`) and redraw the
   reliability diagram on test.
2. Compute the flag curve per landslide **size**: are small-landslide errors also inside the flag?

## Key takeaways

- Calibration is checked with a reliability diagram; ECE summarises it.
- This model is over-confident in the middle range (ECE 0.042) but its uncertainty is useful: 5% of pixels hold 62% of
  the errors.
- Summed probabilities overestimate area where there are no landslides.

**Previous:** [Tutorial 10](/geoai/model-study/landslide-terrain/) · **Next:** [Tutorial 12: Which date matters?](/geoai/model-study/crop-dates/)
{% endraw %}

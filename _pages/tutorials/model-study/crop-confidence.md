---
layout: tutorial
title: "Can the crop model's confidence be trusted?"
permalink: /geoai/model-study/crop-confidence/
redirect_from: /tutorials/model-study/crop-confidence/
description: "For every pixel, the crop model reports how sure it is of the class it picked. If that confidence tracks accuracy, it can tell users which pixels, and which chips, to check."
track: model-study
number: 15
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/15_crop_confidence.md
image: /assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A8-crop-confidence-A8-1-crop-confidence.webp
minutes: 3
level: "Beginner"
compute: "CPU, under 1 minute"
---
{% raw %}
> For every pixel, the crop model reports how sure it is of the class it picked. If that confidence tracks accuracy,
> it can tell users which pixels, and which chips, to check.

| **Question** | Is the confidence calibrated, and can it flag wrong pixels and bad chips? |
| **Data** | Saved test predictions and confidences of the 600M-TL crop model (771 chips, about 38 million pixels) |
| **Notebook** | [`multicrop/additional_600m_tl/A8_crop_confidence.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/additional_600m_tl/A8_crop_confidence.ipynb) |
| **Compute** | CPU, under 1 minute |
| **Level** | Beginner |

## What you will learn

- Calibration for a **multi-class** model: confidence = the probability of the winning class.
- The **risk–coverage** curve: accuracy when only the most confident pixels are kept.
- How to use chip-level confidence to find the worst chips, measured with **AUROC**.

## Background

[Tutorial 11](/geoai/model-study/landslide-confidence/) introduced reliability diagrams and ECE for a two-class model. With 13 classes,
the model outputs 13 probabilities per pixel; its **confidence** is the largest one, and the pixel is **correct** if
that class matches the label. A calibrated model is right 70% of the time on pixels with confidence 0.7.

## Step 1: Reliability

```python
conf, correct = pred["conf"][valid], (pred["pred"] == mask)[valid]
tab, ece = au.reliability(conf, correct, n_bins=15)
```

The notebook also computes the gap (mean confidence − accuracy) per **predicted** class.

## Step 2: Risk–coverage

Sort pixels from most to least confident, keep the top share (the "coverage"), and measure accuracy on what is kept:

```python
cov = au.risk_coverage(conf, correct)        # accuracy at 5%, 10%, ..., 100% coverage
```

## Step 3: Flag chips

Average confidence per chip and correlate it with chip accuracy. Then ask how well mean confidence picks out the
**10% least accurate chips**: AUROC is the probability that a random bad chip has lower confidence than a random good one
(0.5 = chance, 1 = perfect).

## Results

![Crop confidence](/assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A8-crop-confidence-A8-1-crop-confidence.webp){: loading="lazy"}

- **Calibration:** mean confidence 0.739 vs accuracy 0.699; **ECE 0.040**. The model is slightly over-confident overall
  **(a)**.
- **By predicted class:** over-confidence is largest for Alfalfa (+0.20), Fallow/Idle Cropland (+0.17), Sorghum (+0.16)
  and Cotton (+0.14), the classes with the lowest accuracy. Forest, Corn and Natural Vegetation are slightly
  under-confident (−0.02 to −0.04).

| Pixels kept (most confident first) | Accuracy of kept pixels |
|---|---|
| 100% (all) | 69.9% |
| 80% | 77.9% |
| 50% | 89.2% |
| 20% | 97.0% |

- **Chips (c):** chip mean confidence vs chip accuracy, Spearman **ρ = 0.93**. It finds the 10% worst chips with
  **AUROC 0.97**.

## Interpreting the result

- **Confidence is a strong ranking signal.** Keeping the most confident half of the pixels raises accuracy from 70% to
  89%. A map can show low-confidence pixels as "uncertain" and be right much more often on the rest.
- **Chip confidence is an excellent quality flag** (AUROC 0.97). In a production pipeline, chips with low mean
  confidence can be routed to review automatically.
- **Over-confidence is concentrated in hard classes.** When the model says "alfalfa" with confidence 0.71, it is right
  only about half the time. Per-class calibration or temperature scaling would fix the numbers without changing the map.

## Try it yourself

1. Repeat the reliability diagram separately for edge and interior pixels (see [Tutorial 13](/geoai/model-study/crop-field-edges/)).
   Is the over-confidence mainly at boundaries?
2. Combine chip confidence and region ([Tutorial 14](/geoai/model-study/crop-regions/)): are low-confidence chips concentrated in the
   West and Northeast?

## Key takeaways

- The crop model is slightly over-confident (ECE 0.040), mostly in its weakest classes.
- Confidence ranks pixels well: the top 50% are 89% accurate.
- Chip mean confidence identifies the worst chips almost perfectly (AUROC 0.97).

**Previous:** [Tutorial 14](/geoai/model-study/crop-regions/) · **Next:** [Tutorial 16: Seed variance](/geoai/model-study/seed-variance/)
{% endraw %}

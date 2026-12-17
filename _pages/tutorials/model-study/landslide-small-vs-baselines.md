---
layout: tutorial
title: "Small landslides — a Prithvi problem or everyone's problem?"
permalink: /geoai/model-study/landslide-small-vs-baselines/
redirect_from: /tutorials/model-study/landslide-small-vs-baselines/
description: "Prithvi finds few landslides smaller than 0.1 ha. Before blaming its coarse patches, compare it with models that see every pixel, under fair conditions."
track: model-study
number: 9
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/09_landslide_small_vs_baselines.md
image: /assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A3-small-landslides-vs-baselines-A3-1-size-recall-as-run.webp
minutes: 3
level: "Intermediate"
compute: "CPU, about 2 minutes"
---
{% raw %}
> Prithvi finds few landslides smaller than 0.1 ha. Before blaming its coarse patches, compare it with models that see
> every pixel, under fair conditions.

| **Question** | Do models with full-resolution features (U-Net, ResNet) find more small landslides than Prithvi? |
| **Data** | Saved results and test probabilities of every landslide run in the study: 4 Prithvi backbones, seed repeats, and the ResNet-50 and U-Net baselines at 100% and 5% of the labels |
| **Notebook** | [`landslide/additional_600m_tl/A3_small_landslides_vs_baselines.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/additional_600m_tl/A3_small_landslides_vs_baselines.ipynb) |
| **Compute** | CPU, about 2 minutes |
| **Level** | Intermediate |

## What you will learn

- Why comparing models "as run" can be unfair, and how to compare them at **equal precision**.
- How to compare per-object detection between models with a bootstrap over landslides.

## Background: why Prithvi might miss small landslides

Prithvi splits its input into square **patches** and turns each into one token (see the patch embedding: a `Conv3d`
whose kernel equals its stride). Landslide tiles are resized from 128 to 224 pixels, and the 600M model uses 14-pixel
patches, so one token covers **8 × 8 original pixels ≈ 80 m × 80 m ≈ 0.64 ha**. A landslide under 0.1 ha (fewer than 10
pixels) fills less than a sixth of one token. The decoder upsamples the features back to full resolution, but fine
detail lost at the token stage is hard to recover.

A U-Net, by contrast, keeps full-resolution features through skip connections. If patch size were the cause, a U-Net
should find many more small landslides.

## Background: a fair comparison

Each run has its own validation-tuned threshold. A model that predicts more landslide pixels overall finds more small
landslides, but also makes more false alarms. To remove that effect, set each run's threshold so that its **pixel
precision is the same (0.60)**, then count small landslides found. This uses the test set to set the threshold, so it is
a diagnostic, not a model score.

## Step 1: Collect the runs

```python
runs = []
for m in su.MODELS:                                            # 4 Prithvi backbones
    runs.append(dict(arch=m, fraction=1.0, seed=0, res=..., store=...))
for arch in ("prithvi_eo_v2_300", "resnet50_imagenet", "unet_scratch"):
    for f in su.FRACTIONS:                                     # label-efficiency runs, 3 seeds each
        ...
```

## Step 2: As run

Read each run's `object_recall_by_size.csv` (saved by the study at that run's own threshold) and average over seeds.

## Step 3: At equal precision

```python
TARGET = 0.60
thr = au.threshold_for_precision(p, m, TARGET)        # lowest threshold with pixel precision >= 0.60
hit = au.object_hits(labels, objs, p >= thr) > 0      # found / not found, per landslide
```

Every run is scored on the same 2,074 landslides. The difference between two models is the mean of
`hit_model − hit_prithvi300` over the landslides in a size class, with a bootstrap interval over landslides.

## Results

![As run](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A3-small-landslides-vs-baselines-A3-1-size-recall-as-run.webp){: loading="lazy"}

**As run** (each at its own threshold), all training labels, landslides < 0.1 ha found:

| Model | Found | Runs |
|---|---|---|
| U-Net (from scratch) | 18% | 3 |
| ResNet-50 + UperNet | 16% | 3 |
| Prithvi 600M | 15% | 1 |
| Prithvi 600M-TL | 14% | 4 |
| Prithvi 300M-TL | 13% | 1 |
| Prithvi 300M | 12% | 4 |

![Equal precision](/assets/portfolio/tutorials/model-study--landslide-additional-600m-tl-figures-A3-small-landslides-vs-baselines-A3-2-size-recall-equal-precision.webp){: loading="lazy"}

**At equal precision (0.60):** every model finds **8–11%** of the smallest landslides. U-Net minus Prithvi-300M is
+0.4 percentage points, 95% interval [−2.0, +2.8]: no difference.

## Interpreting the result

- **The "as run" advantage of U-Net disappears at equal precision.** U-Net found more small landslides because its
  threshold made it predict more landslide pixels, not because it sees them better.
- **Small landslides are hard for every model here.** At ~10 m resolution a landslide under 0.1 ha is a handful of
  pixels, and its outline in the labels is uncertain. The limit is the data, not Prithvi's patch size.
- **Where Prithvi does differ:** with only 5% of the labels (panel b), Prithvi-300M and U-Net are similar, while
  ResNet-50 finds clearly fewer landslides of every size.

## Try it yourself

1. Repeat the equal-precision comparison at a precision of 0.5 and 0.7. Does the ranking change?
2. Compare the models on **0.1–0.25 ha** landslides, where the table shows Prithvi-600M ahead of Prithvi-300M
   (+5 points, interval [+2.5, +8.3]).

## Key takeaways

- Compare detectors at equal precision (or along a full precision–recall curve), never at their own thresholds alone.
- At equal precision, all six models find about the same 8–11% of landslides under 0.1 ha.
- Improving small-landslide detection needs better data (resolution, labels), not a different backbone.

**Previous:** [Tutorial 8](/geoai/model-study/landslide-threshold/) · **Next:** [Tutorial 10: Errors by terrain](/geoai/model-study/landslide-terrain/)
{% endraw %}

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

With all training labels and a **pixel precision target of 0.60**, the six models averaged **8–11%**
recall on the smallest landslides, depending on the model. How can a model reach 60% precision and
still miss about nine in ten small landslides?

## Count pixels and landslides separately

The precision target means at least 60 of every 100 pixels marked as landslide overlap the reference map.
For **object recall**, count each reference landslide once if the model finds even one of its pixels.
Of the 2,074 mapped landslides, **383** were smaller than 0.1 ha.

| Model | Small landslides found in each run | Mean recall |
|---|---|---|
| Prithvi-300M | 29, 40, 31, 44 | 9.4% |
| U-Net | 51, 14, 48 | 9.8% |

Prithvi found an average of 36 small landslides per run. Divide 36 by 383 to get 9.4%.
U-Net led by 0.4 percentage points, with a 95% bootstrap interval from −2.0 to +2.8 points.
The interval includes zero, so these results give no clear advantage to either model.

## Interpreting the result

- **The threshold matters.** The six-point gap between U-Net and Prithvi-300M at their original thresholds
  shrinks to less than half a point when the models aim for the same pixel precision.
- **Image resolution is a possible limit.** Each small landslide covers fewer than ten pixels.
  A one-pixel shift in its outline can change whether it counts as a hit.
- **The label budget matters too.** With only 5% of the training labels, U-Net found 9.9% of the smallest
  landslides and Prithvi-300M found 5.9%. Check panel (b) before applying the full-data result to a new project.

## Try it yourself

1. Repeat the equal-precision comparison at a precision of 0.5 and 0.7. Does the ranking change?
2. Among the **514 landslides of 0.1–0.25 ha**, Prithvi-600M led Prithvi-300M by 5.3 percentage points
   (95% interval from +2.5 to +8.3 points). How many extra landslides does that represent on average?

## Key takeaways

- Compare detectors at equal precision (or along a full precision–recall curve), never at their own thresholds alone.
- With all labels, the six models average 8–11% recall for landslides under 0.1 ha at matched pixel precision.
- To test whether resolution limits detection, repeat the comparison with finer imagery of the same landslides.

**Previous:** [Tutorial 8](/geoai/model-study/landslide-threshold/) · **Next:** [Tutorial 10: Errors by terrain](/geoai/model-study/landslide-terrain/)
{% endraw %}

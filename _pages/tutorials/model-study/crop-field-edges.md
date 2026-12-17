---
layout: tutorial
title: "Field edges or real confusions?"
permalink: /geoai/model-study/crop-field-edges/
redirect_from: /tutorials/model-study/crop-field-edges/
description: "Many crop-map errors sit on the border between two classes, where a 30 m pixel mixes both and the label itself is uncertain. Separating those from errors inside fields shows what the model really gets wrong."
track: model-study
number: 13
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/13_crop_field_edges.md
image: /assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A6-field-edges-A6-1-field-edges.webp
minutes: 3
level: "Beginner"
compute: "CPU, under 1 minute"
---
{% raw %}
> Many crop-map errors sit on the border between two classes, where a 30 m pixel mixes both and the label itself is
> uncertain. Separating those from errors inside fields shows what the model really gets wrong.

| **Question** | How many errors are at class boundaries, and how good is the model away from them? |
| **Data** | Saved test predictions of the four Prithvi crop models (771 chips) |
| **Notebook** | [`multicrop/additional_600m_tl/A6_field_edges.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/additional_600m_tl/A6_field_edges.ipynb) |
| **Compute** | CPU, under 1 minute |
| **Level** | Beginner |

## What you will learn

- How to compute each pixel's **distance to the nearest label boundary** with a distance transform.
- How to score a model on **interior** pixels only.
- Why a high interior score must be read together with how many pixels are interior.

## Background

The labels come from the USDA **Cropland Data Layer (CDL)**, itself a classified map at 30 m. At a boundary between two
fields, a pixel can contain both crops, and the CDL and the HLS image can be offset by a fraction of a pixel. Errors
there say little about whether the model can tell crops apart.

## Step 1: Distance to the nearest boundary

A pixel is on a **boundary** if one of its four neighbours has a different (valid) label. The Euclidean distance
transform then gives every pixel its distance, in pixels, to the nearest boundary pixel:

```python
from scipy import ndimage

def label_boundary(lab):
    v = lab >= 0
    b = np.zeros(lab.shape, bool)
    diff = (lab[:, 1:] != lab[:, :-1]) & v[:, 1:] & v[:, :-1]; b[:, 1:] |= diff; b[:, :-1] |= diff   # left/right
    diff = (lab[1:] != lab[:-1]) & v[1:] & v[:-1];             b[1:] |= diff;    b[:-1] |= diff      # up/down
    return b

D = ndimage.distance_transform_edt(~label_boundary(mask))   # 0 on a boundary
```

(The notebook uses `au.edge_distance`, which does exactly this.)

## Step 2: Errors by distance

Bin pixels by distance (0, 1, 2, 3–5, 6–10, > 10 px) and compare each bin's share of pixels with its share of errors.

## Step 3: Interior scores

Build per-chip confusion matrices from pixels at least 2 px from any boundary and compute per-class IoU with bootstrap
intervals. Repeat for the other Prithvi backbones.

## Results

![Field edges](/assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A6-field-edges-A6-1-field-edges.webp){: loading="lazy"}

| Distance to boundary | Share of pixels | Share of errors | Error rate |
|---|---|---|---|
| 0 (on a boundary) | 49% | 81% | 49% |
| 1 px | 23% | 13% | 16% |
| 2 px | 9% | 3% | 9% |
| 3–5 px | 13% | 3% | 7% |
| 6–10 px | 5% | 1% | 5% |
| > 10 px | 1% | 0.1% | 3% |

- **73%** of labelled pixels are within 1 px of a boundary, and they hold **93%** of all errors.
- On interior pixels (≥ 2 px from a boundary, **27%** of pixels), mIoU rises from **0.525 to 0.842**. Alfalfa goes from
  0.41 to 0.80, Developed/Barren from 0.45 to 0.91.
- The largest interior confusions are Winter Wheat → Other (6% of Winter Wheat), Sorghum → Other and Cotton → Other.

| Backbone | mIoU, all pixels | mIoU, interior |
|---|---|---|
| 300M | 0.510 | 0.831 |
| 300M-TL | 0.510 | 0.838 |
| 600M | 0.530 | 0.847 |
| 600M-TL | 0.525 | 0.842 |

## Interpreting the result

- **The labels are very fragmented.** Half of all labelled pixels sit right on a class boundary. That is far more than
  field shapes alone would give; it reflects the speckled, pixel-by-pixel nature of the CDL and of natural classes such as
  vegetation, wetlands and developed land.
- **Most errors are boundary errors.** Inside homogeneous areas the model is accurate (error rate 3–7%).
- **Read 0.84 with care.** Interior pixels are a minority (27%) and are, by construction, the easy ones: large
  homogeneous patches. 0.84 is the model's accuracy on clear cases, not a corrected overall score.
- **The 600M advantage holds on interior pixels** (0.847 vs 0.831 for 300M), so it reflects better crop identification,
  not just sharper edges.
- **The remaining interior confusions** are mostly crops predicted as "Other", a mixed class: these are the model's real
  identification limits.

## Try it yourself

1. Use a 3 px interior margin. How do the share of pixels and the interior mIoU change?
2. Smooth the labels with a 3 × 3 majority filter before scoring. How much of the boundary is label noise?

## Key takeaways

- A distance transform turns "errors at edges" into a measurable quantity.
- 93% of errors are within 1 px of a label boundary; interior mIoU is 0.84.
- Interior scores describe the easy 27% of pixels; report them alongside, not instead of, the overall score.

**Previous:** [Tutorial 12](/geoai/model-study/crop-dates/) · **Next:** [Tutorial 14: Accuracy across US regions](/geoai/model-study/crop-regions/)
{% endraw %}

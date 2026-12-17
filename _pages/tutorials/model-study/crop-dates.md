---
layout: tutorial
title: "Which date matters for crop mapping?"
permalink: /geoai/model-study/crop-dates/
redirect_from: /tutorials/model-study/crop-dates/
description: "The crop model sees three images from one growing season. Changing the inputs at test time, without retraining, reveals which image carries the signal and whether the model relies on their order."
track: model-study
number: 12
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/12_crop_dates.md
image: /assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A5-which-date-matters-A5-1-which-date-matters.webp
minutes: 3
level: "Intermediate"
compute: "GPU, about 3 minutes"
---
{% raw %}
> The crop model sees three images from one growing season. Changing the inputs at test time, without retraining,
> reveals which image carries the signal and whether the model relies on their order.

| **Question** | Which of the three dates matters most, and does the model use the order of the dates? |
| **Data** | 771 test chips of the multi-temporal crop dataset, the fine-tuned 600M-TL checkpoint |
| **Notebook** | [`multicrop/additional_600m_tl/A5_which_date_matters.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/additional_600m_tl/A5_which_date_matters.ipynb) |
| **Compute** | GPU, about 3 minutes |
| **Level** | Intermediate |

## What you will learn

- How to run an **input ablation**: change one part of the input at test time and measure the drop.
- How to separate "what the images show" from "where they sit in the sequence".
- How to read per-class effects from a heatmap.

## Background: how the model sees time

The input is a stack of shape (6 bands, 3 dates, 224, 224). Prithvi's patch embedding cuts each date into 16 × 16
patches separately, so a 3-date chip becomes 3 × 16 × 16 = 768 tokens. The model knows which date a token comes from
in two ways:

1. a **position embedding** that encodes the token's slot (first, second, third);
2. the **date input** (year, day of year) of the -TL model.

An earlier study figure showed that repeating one date three times drops mIoU from 0.52 to 0.24–0.32, so the season
matters. This tutorial asks *which* date and *how* it is used.

## Step 1: A prediction function that accepts a transform

```python
@torch.inference_mode()
def predict_cms(transform=None, use_meta=True):
    for b in DataLoader(ds, batch_size=16):
        x = (b["image"].to(device) - MEAN) / STD                   # (B, 6, 3, 224, 224), normalised
        tc = b["temporal_coords"].to(device).clone()               # (B, 3, 2): year, day of year
        if transform is not None:
            x, tc = transform(x, tc)
        ...                                                        # forward pass, per-chip confusion matrices
```

Before any change, the notebook checks that the unchanged run reproduces the study's saved mIoU.

## Step 2: Define the variants

```python
def blank(t):                                     # replace one date by the dataset mean (0 after normalising)
    def f(x, tc): x[:, :, t] = 0.0; return x, tc
    return f
def reverse_both(x, tc):   return x.flip(2), tc.flip(1)   # latest image first, with its true date
def reverse_images(x, tc): return x.flip(2), tc           # images reversed, date inputs not
```

Blanking a date measures what that date adds **beyond the other two**. The two reversals keep every image; they only
change its position.

## Step 3: Score each variant

For each variant: mIoU with a bootstrap interval over chips, the **paired** change from normal, and the change in each
class's IoU.

## Results

![Which date matters](/assets/portfolio/tutorials/model-study--multicrop-additional-600m-tl-figures-A5-which-date-matters-A5-1-which-date-matters.webp){: loading="lazy"}

| Variant | mIoU | Change from normal [95% interval] |
|---|---|---|
| All 3 dates (normal) | 0.525 | — |
| Early date blanked | 0.437 | −0.088 [−0.092, −0.085] |
| Middle date blanked | 0.427 | −0.098 [−0.102, −0.093] |
| **Late date blanked** | 0.340 | **−0.185** [−0.193, −0.177] |
| Order reversed (dates follow images) | 0.308 | −0.217 [−0.226, −0.208] |
| Images reversed, dates not | 0.310 | −0.215 [−0.224, −0.206] |

**Panel (b)** shows which classes need which date. Without the late date, Winter Wheat (−0.32), Cotton (−0.31) and
Sorghum (−0.31) lose the most; Corn and Soybeans lose about 0.2. Wetlands depend most on the **early** date (−0.21).

## Interpreting the result

- **The late date carries the most information.** A likely reason is that late-season images separate crops by harvest
  timing and senescence (winter wheat is already harvested while cotton and sorghum are still standing).
- **The model relies on position, not on reading the season.** Reversing the order costs more than blanking any single
  date, even when the date inputs move with the images. Reversing only the images gives the same drop, so the date inputs
  make no difference: the model has learned "slot 1 = early season" from the training data.
- **Practical consequence:** inputs must always arrive in the training order. A pipeline that sorts images differently,
  or a region where the season is shifted, will degrade the map silently.

## Try it yourself

1. **Swap only the first two dates.** Is the drop smaller than for a full reversal?
2. **Shift the date inputs by ±30 days** without touching the images. If the model ignored dates, nothing changes.
3. Combine with [Tutorial 14](/geoai/model-study/crop-regions/): is the late date more important in the South, where the season starts
   earlier?

## Key takeaways

- Input ablations at test time are cheap and need no retraining.
- The late-season image matters most (−0.185 mIoU when removed).
- The model uses the **position** of each image, not the date inputs, to know the season.

**Previous:** [Tutorial 11](/geoai/model-study/landslide-confidence/) · **Next:** [Tutorial 13: Field edges vs real confusions](/geoai/model-study/crop-field-edges/)
{% endraw %}

---
layout: tutorial
title: "The crop model, step by step"
permalink: /geoai/model-study/crop-step-by-step/
redirect_from: /tutorials/model-study/crop-step-by-step/
description: "Follow one HLS chip, seen on three dates of the 2022 season, through the fine-tuned Prithvi-EO-2.0-600M-TL crop model: why three dates matter, how dates and location enter, what the encoder describes, and how good the map is."
track: model-study
number: 7
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/07_crop_step_by_step.md
image: /assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C1-the-data.webp
minutes: 3
level: "Beginner"
compute: "1 GPU for a few minutes (nothing is trained)"
---
{% raw %}
> Follow one HLS chip, seen on three dates of the 2022 season, through the fine-tuned Prithvi-EO-2.0-600M-TL crop
> model: why three dates matter, how dates and location enter, what the encoder describes, and how good the map is.

| **Question** | How does the model turn a season of images into a crop map, and does it really use the season? |
| **Data** | One test chip chosen by a fixed rule, plus the saved predictions and result tables of the 600M-TL crop run |
| **Notebook** | [`multicrop/explained_600m_tl/multicrop_600m_tl_step_by_step.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/explained_600m_tl/multicrop_600m_tl_step_by_step.ipynb) |
| **Compute** | 1 GPU for a few minutes (nothing is trained) |
| **Level** | Beginner |

## What you will learn

- How a 6-band × 3-date input becomes 768 tokens, plus date and location embeddings.
- How to check that the encoder's description of a place becomes more crop-specific through the season.
- How to read per-class scores and the "one date only" test.

## Step 1: One chip, three dates, one label

The chip (224 × 224 pixels of 30 m, 6.7 km across, near 39.8° N, 85.5° W) was seen on 2022-04-17, 2022-06-21 and
2022-07-21. The label is the USDA Cropland Data Layer, grouped into 13 classes; this chip has 10 of them.

![The data](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C1-the-data.webp){: loading="lazy"}

## Step 2: Why three dates matter

![Why three dates matter](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C2-why-three-dates-matter.webp){: loading="lazy"}

Corn (NDVI 0.32 → 0.60) and soybeans (0.33 → 0.63) green up, soybeans later; winter wheat falls from 0.43 to 0.30 as
it ripens. On any one date several crops have the same greenness; across three dates their paths differ.

## Step 3: How the season enters the model

1. Normalise each band; stack to **6 bands × 3 dates × 224 × 224**.
2. Cut each date into 16 × 16 patches of 14 px: **768 tokens** (256 per date).
3. Add the **date** (year, day of year) of each image and the chip's **latitude/longitude** (the -TL inputs).
4. 32 encoder blocks; UperNet reads blocks 8, 16, 24 and 32 and outputs 13 class scores per pixel.

Running the model live matched the study's saved predictions on 99.5% of pixels, so this is exactly the trained model.

![How the model reads a season](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C3-how-the-model-reads-a-season.webp){: loading="lazy"}

## Step 4: Inside the encoder

The last block's tokens are squeezed to 3 numbers per patch with PCA (one fit per date) and shown as colour. A direct
test is printed under each panel: for what share of patches is the most similar other patch the **same crop**?

```python
tok = tap.tokens(31, 3 * 256)                                       # last block, (768, 1280), date-major
emb = [X.pca_rgb(tok[t * 256:(t + 1) * 256], (16, 16)) for t in range(3)]   # one PCA per date
```

![Inside the encoder](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C4-inside-the-encoder.webp){: loading="lazy"}

The share rises from **60%** (April) to 72% (June) and 73% (July): as crops become distinct in the field, the encoder's
description becomes crop-specific.

## Step 5: The prediction for this chip

![Prediction for one chip](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C5-prediction-for-one-chip.webp){: loading="lazy"}

The map matches the label on 79% of pixels. Most disagreements are thin lines along field edges and roads. The winning
class's probability is a useful flag: 0.85 on average where the model is right, 0.62 where it is wrong.

## Step 6: All 771 test chips, crop by crop

![Accuracy per crop](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C6-accuracy-per-crop.webp){: loading="lazy"}

Overall accuracy 0.70, mean IoU 0.53 (0.525). Easiest: open water (0.71), corn (0.67), soybeans (0.64). Hardest:
alfalfa (0.41), fallow/idle (0.42), sorghum (0.44). The commonest mix-ups are forest ↔ wetlands (15% and 14%) and
alfalfa → natural vegetation (12%).

## Step 7: Does it use the season, and the date/location?

![Does it use the season](/assets/portfolio/tutorials/model-study--multicrop-explained-600m-tl-figures-C7-does-it-use-the-season.webp){: loading="lazy"}

- **One date repeated three times:** mean IoU drops from 0.53 to 0.24 (April), 0.32 (June) or 0.32 (July).
- **Date and location removed:** −0.002. The season comes from the images, not the date stamps.

## Try it yourself

1. In Step 4, fit **one** PCA on all three dates together. Can you now compare colours across dates?
2. Pick a chip dominated by winter wheat and repeat Steps 1–5. Is the April date more useful there?

## Key takeaways

- 3 dates × 256 patches = 768 tokens, plus date and location embeddings, through 32 blocks.
- The encoder's description of a place becomes more crop-specific as the season goes on.
- The model depends on the season (−0.21 to −0.29 mIoU with one date), not on the date/location inputs (−0.002).

**Previous:** [Tutorial 6](/geoai/model-study/landslide-step-by-step/) · **Next:** [Tutorial 8: Choosing a threshold for landslide maps](/geoai/model-study/landslide-threshold/)
{% endraw %}

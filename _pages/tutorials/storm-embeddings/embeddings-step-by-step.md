---
layout: tutorial
title: "Prithvi storm embeddings, step by step"
permalink: /geoai/storm-embeddings/embeddings-step-by-step/
redirect_from: /tutorials/storm-embeddings/embeddings-step-by-step/
description: "Rebuild the storm signal in the simplest possible way: two single satellite images per year, one tile, one chip at a time, showing every step from pixels to a damage map."
track: storm-embeddings
number: 8
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/08_embeddings_step_by_step.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig2-tile-overview.webp
minutes: 3
level: "Beginner"
compute: "1 GPU for a few minutes"
---
{% raw %}
> Rebuild the storm signal in the simplest possible way: two single satellite images per year, one tile, one chip at
> a time, showing every step from pixels to a damage map.

| **Question** | What exactly happens between a satellite image and a "storm effect" number? |
| **Data** | Hurricane Michael, tile T16RFU (Panama City, Mexico Beach, Tyndall AFB); four single HLS overpasses (Ida is also run) |
| **Code** | [`scripts/07_scout_scenes.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/07_scout_scenes.py), [`notebooks/michael2018/explained/01_embeddings_step_by_step.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/michael2018/explained/01_embeddings_step_by_step.ipynb) |
| **Compute** | 1 GPU for a few minutes |
| **Level** | Beginner |

## What you will learn

- How Prithvi turns a chip into 196 patch vectors, and what each step does to the numbers.
- How to look at embeddings as colours with PCA.
- How the single-image result compares with the main composite-based analysis.

## Step 1: Choose the images

`07_scout_scenes.py` lists every overpass of the tile with its clear fraction per chip. One image per window is picked
so that as many chips as possible are clear in all four, preferring a post-storm image soon after landfall.

- Storm year: **Sentinel-2 2018-10-04** (6 days before landfall) and **2018-10-12** (2 days after).
- Baseline: Sentinel-2 2021-09-23 and 2021-10-26.
- Only **60 of 256 chips** are ≥ 90% clear in all four images.

![Tile overview](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig2-tile-overview.webp){: loading="lazy"}

## Steps 2–5: From pixels to patches

1. **Cut a chip:** 224 × 224 px = 6.7 km. The followed chip is picked automatically as the clear, mostly-land chip whose
   NDVI fell most relative to the baseline.
2. **Normalise:** `input = (value − band mean) / band std`, with Prithvi's own statistics. Cloud pixels are set to 0.
3. **Cut into patches:** 14 × 14 patches of 16 × 16 px (480 m). Each patch is 16 × 16 × 6 = **1,536 numbers**.
4. Prithvi's first layer multiplies them by a learned matrix to get **1,024 numbers per patch**, and adds three codes:
   position in the chip, date (year, day of year) and location (latitude, longitude).

![Patches](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig5-patches.webp){: loading="lazy"}

## Step 6–7: Run Prithvi and look at the embeddings

The 196 vectors pass through 24 blocks; in each, every patch attends to all the others, so its vector ends up
describing the patch **in its surroundings**. The last block's 196 × 1,024 table is the chip's embedding. PCA squeezes
each vector to 3 numbers shown as colour (one PCA fitted on all four dates):

![Embedding colours](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig6-embedding-colours.webp){: loading="lazy"}

In the storm-year after-image the forest patches switch colour; in the baseline year they barely change.

## Steps 8–9: Change per patch, minus the baseline

```python
change = 1 - cosine_similarity(pre_tokens, post_tokens)        # per patch
storm_effect = change_storm_year - change_baseline_year
```

Over 126 clear patches of this chip, embedding change and NDVI change are strongly related (Spearman −0.68), but not
identical: the embedding also reacts to texture, water, bare soil and a patch's surroundings.

![Baseline effect](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig8-baseline-effect.webp){: loading="lazy"}

## Steps 10–11: The whole tile

![Tile effect map](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-explained-e1-fig9-tile-effect-map.webp){: loading="lazy"}

Repeating the recipe for every chip that is at least half clear (79 chips, 12,326 clear patches):

- the storm effect is positive for **89%** of patches;
- it agrees with the main composite analysis on the same patches (**Spearman 0.83**), despite one overpass vs a month;
- it tracks single-date NDVI change (Spearman −0.78);
- the strongest effect is a band along the Apalachicola River valley.

## Interpreting the result

- Single images close to landfall give a sharper, fresher picture than monthly composites, but only where the sky was
  clear on all four days. Michael is a favourable case; **Laura has no usable single-date set** (at most one chip
  clear on all four dates), so it is not run.
- The agreement (ρ = 0.83) shows the main analysis's composites do not wash out the signal.

## Try it yourself

1. Follow a chip over **water or marsh** instead of forest. How do the embedding colours behave?
2. Pick a later post-storm image (two weeks after landfall). Does the effect shrink as the forest is cleared or regrows?

## Key takeaways

- Chip → 196 patches of 1,536 numbers → 1,024-number tokens (+ position, date, location) → 24 blocks → embedding.
- Storm effect per patch = (1 − cos) in the storm year − (1 − cos) in the baseline year.
- Single-date and composite results agree (ρ = 0.83) where single dates are clear.

**Previous:** [Tutorial 7](/geoai/storm-embeddings/prestorm-exposure/) · **Next:** [Tutorial 9: Reconstruction under clouds](/geoai/storm-embeddings/reconstruction-under-clouds/)
{% endraw %}

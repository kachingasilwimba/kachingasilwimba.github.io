---
layout: tutorial
title: "The landslide model, step by step"
permalink: /geoai/model-study/landslide-step-by-step/
redirect_from: /tutorials/model-study/landslide-step-by-step/
description: "Follow one Sentinel-2 tile through the fine-tuned Prithvi-EO-2.0-600M-TL model: bands in, patches, tokens inside the encoder, probabilities out, and a landslide map. Then see how the model does on all 800 test tiles."
track: model-study
number: 6
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/06_landslide_step_by_step.md
image: /assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L1-the-data.webp
minutes: 3
level: "Beginner"
compute: "1 GPU for a few minutes (nothing is trained; the checkpoint from Tutorial 1 is loaded)"
---
{% raw %}
> Follow one Sentinel-2 tile through the fine-tuned Prithvi-EO-2.0-600M-TL model: bands in, patches, tokens inside
> the encoder, probabilities out, and a landslide map. Then see how the model does on all 800 test tiles.

| **Question** | What happens inside the fine-tuned model, and where does it work or fail? |
| **Data** | One test tile chosen by a fixed rule, plus the saved test predictions of the 600M-TL run |
| **Notebook** | [`landslide/explained_600m_tl/landslide_600m_tl_step_by_step.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/explained_600m_tl/landslide_600m_tl_step_by_step.ipynb) |
| **Compute** | 1 GPU for a few minutes (nothing is trained; the checkpoint from Tutorial 1 is loaded) |
| **Level** | Beginner |

## What you will learn

- The path from 6 bands to one probability per pixel, with the real sizes at every step.
- How to read the encoder's tokens with a forward hook, and what cosine similarity to a "landslide token" shows.
- How to read a map of hits, false alarms and misses.

## Step 1: The data

The walk-through tile is chosen by a rule in the code (landslide cover 2–5%, model F1 near the top of that group), so
it is typical, not hand-picked. In false colour, fresh landslide scars show as pink-brown bare ground on green slopes.

![The data](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L1-the-data.webp){: loading="lazy"}

## Step 2: How the tile enters the model

1. Choose the 6 Prithvi bands and **normalise** each with the dataset mean and standard deviation.
2. **Resize** 128 × 128 → 224 × 224 px.
3. **Cut into patches:** 224 / 14 = 16 per side, so **256 patches** of 14 × 14 px; each becomes one 1,280-number token.
4. The **encoder** (32 blocks, 631M parameters) lets every patch attend to every other one. The decoder reads blocks
   8, 16, 24 and 32 and outputs a landslide probability per pixel.

![How the model reads a tile](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L2-how-the-model-reads-a-tile.webp){: loading="lazy"}

## Step 3: Inside the encoder

A forward hook keeps every block's output. The notebook averages the tokens of patches that are mostly landslide and
colours every patch by its cosine similarity to that average:

```python
import explained_600m_tl_utils as X
tap = X.EncoderTap(net.encoder)                       # forward hook on the fine-tuned encoder
net(x)                                                # one forward pass fills tap.out
tok = tap.tokens(15, 256)                             # (256, 1280) tokens after block 16
ref = tok[ls_patch].mean(0)                           # average token of mostly-landslide patches
sim = X.cosine_to(tok, ref).reshape(16, 16)           # bright = looks like a landslide patch
```

![Inside the encoder](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L3-inside-the-encoder.webp){: loading="lazy"}

The similarity gap between landslide and other patches is +0.38 at block 8, **+0.51 at block 16**, +0.49 at block 24
and +0.30 at block 32. The middle of the network separates landslides best, which is one reason the decoder reads
several depths, not only the last block.

## Step 4: From probability to map

![Probability to map](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L4-probability-to-map.webp){: loading="lazy"}

Pixels at or above 0.5 become the map. **Orange = hit, blue = false alarm, yellow = miss.** The main landslide is
found, its edge is slightly over-drawn, and a narrow tail and a tiny strip are missed: errors sit at boundaries and in
thin or small pieces.

## Step 5: All 800 test tiles

![Test-set performance](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L5-test-set-performance.webp){: loading="lazy"}

At threshold 0.5: precision 0.68, recall 0.53, F1 0.59 and IoU 0.42. Counted as whole landslides, about two thirds are
at least partly found; 20% of those under 0.1 ha and 98% of those over 4 ha.

> **Note on panel (b).** The share of landslides found by size was computed at the validation-tuned threshold (0.325),
> not at 0.5. [Tutorial 8](/geoai/model-study/landslide-threshold/) shows both thresholds.

## Step 6: Where it works and fails

![Where it works and fails](/assets/portfolio/tutorials/model-study--landslide-explained-600m-tl-figures-L6-where-it-works-and-fails.webp){: loading="lazy"}

Four tiles chosen by rule: a large, clear landslide mapped well; a small one partly found; a small one at the tile edge
missed; and a landslide-free tile where fresh bare ground is mistaken for a landslide.

## Interpreting the result

The model has learned "fresh bare ground on a slope". Things that look like that (cleared land, eroded banks,
riverbeds) are its main false alarms, and things smaller than a patch or two are its main misses.

## Try it yourself

1. Change the selection rule in Step 1 to a tile with **< 0.5%** landslide cover. How does the similarity map look?
2. Plot the similarity gap for **all 32 blocks**, not only the four the decoder reads. Where does it peak?

## Key takeaways

- 6 bands → 256 patches of 14 px → 32 blocks → UperNet → a probability per pixel → threshold → map.
- Landslide patches are already distinct inside the encoder, most clearly in the middle blocks.
- Errors are mostly edges, thin parts and small landslides, plus bright bare ground.

**Previous:** [Tutorial 5](/geoai/model-study/baselines-label-efficiency/) · **Next:** [Tutorial 7: The crop model, step by step](/geoai/model-study/crop-step-by-step/)
{% endraw %}

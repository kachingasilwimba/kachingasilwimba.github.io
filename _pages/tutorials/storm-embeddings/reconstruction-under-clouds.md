---
layout: tutorial
title: "Can Prithvi fill clouds and show the damage underneath?"
permalink: /geoai/storm-embeddings/reconstruction-under-clouds/
redirect_from: /tutorials/storm-embeddings/reconstruction-under-clouds/
description: "Prithvi was pre-trained to repaint hidden patches. Here the full masked autoencoder (encoder + decoder) is given cloudy post-storm images, and controlled tests with known answers ask whether what it paints under a cloud shows real storm damage."
track: storm-embeddings
number: 9
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/09_reconstruction_under_clouds.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-ida2021-explained-e2-fig1-warmup-clear.webp
minutes: 4
level: "Intermediate"
compute: "1 GPU, minutes per storm"
---
{% raw %}
> Prithvi was pre-trained to repaint hidden patches. Here the full masked autoencoder (encoder + decoder) is given
> cloudy post-storm images, and controlled tests with known answers ask whether what it paints under a cloud shows
> real storm damage.

| **Question** | If clouds hide part of a post-storm image, does Prithvi's reconstruction recover the damage? |
| **Data** | Single-date HLS chips of all three storms (clear and partly cloudy, before and after landfall) |
| **Notebooks** | [`notebooks/<storm>/explained/02_reconstruction_before_after.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/ida2021/explained/02_reconstruction_before_after.ipynb) (Ida, Laura, Michael) |
| **Compute** | 1 GPU, minutes per storm |
| **Level** | Intermediate |

## What you will learn

- How a masked autoencoder works, and how to load Prithvi's decoder from the checkpoint.
- How to design a test with a known answer: hide clear patches and compare the fill with the truth.
- The difference between an **observation** and an **inference**.

## Background

During pre-training, 75% of each image's patches were hidden and Prithvi learned to predict the missing pixels from the
visible ones (and, with several dates, from the other dates). The **encoder** makes the embeddings used elsewhere; the
**decoder** paints the missing pixels. Both come with the checkpoint.

> **The main analysis does not use reconstruction.** It handles clouds before Prithvi, with composites and the
> patch-level clear mask. This notebook asks what would happen if we let Prithvi fill the gaps instead.

A TerraTorch bug needs a one-line workaround: `decoder.pos_embed` is aliased to `decoder.decoder_pos_embed`
(in `scripts/explained_utils.py`).

## Part B: Warm-up on a clear image

![Warm-up](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-explained-e2-fig1-warmup-clear.webp){: loading="lazy"}

With 25% hidden, Prithvi's fill is close to the truth (error 92 vs 210 for an average fill, reflectance × 10,000; NDVI
correlation 0.98). Roads and rivers continue across hidden patches, but detail is blurred: trained on squared error,
the model paints a smooth average where it is unsure.

## Part C: Real clouds after the storm

Every patch < 90% clear is hidden, and Prithvi fills it from (a) the after-image only, or (b) the after-image plus a
clear before-image of the same place.

![Real clouds](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-explained-e2-fig2-real-clouds.webp){: loading="lazy"}

With the before-image, structure (rivers, roads, fields) comes from before, and colour shifts toward the visible
after-patches. It looks plausible, but nobody can check it here.

## Part D: A controlled test with known answers

Take chips that are clear before **and** after the storm, hide part of the after-image, and compare each fill's NDVI
change with the true change. Slope ≈ 1 = damage recovered; slope ≈ 0 = pre-storm landscape repeated.

![Controlled test](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-explained-e2-fig3-controlled-scatter.webp){: loading="lazy"}

| Ida: 47 chips, 3,844 hidden patches | Slope (recovered / true NDVI change) |
|---|---|
| Copy the before-image | 0 |
| Prithvi, **before only** (whole after-image hidden) | −0.01 (puts back 9% of the NDVI loss) |
| Prithvi, after only (random half hidden) | 0.91 |
| Prithvi, before + after (random half hidden) | 0.92 (most accurate) |
| Prithvi, before + after, one 3.8 km block hidden | 0.85 (r 0.90), local detail 0.74 |
| Simple analogue: "land like this changed like that nearby" | r 0.73 |

![Block test](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-explained-e2-fig5-block-distance.webp){: loading="lazy"}

Across all three storms, for patches that truly lost more than 0.1 NDVI: with no view of the post-storm land, Prithvi
puts back only 5–9% of the loss; with part of the after-image visible, 94–97% (figure R4 in
[Tutorial 10](/geoai/storm-embeddings/publication-figures/)).

## Interpreting the result

- **Prithvi does not see damage it is not shown.** With the whole after-image hidden, it reproduces the pre-storm
  landscape. It knows the date and place, but nothing about the storm.
- **With partial views it infers damage:** the before-image says what kind of land each hidden patch is, and the visible
  after-patches say how that kind of land changed nearby. It does this better than a simple analogue rule.
- **For the storm study:** score only pixels that were actually observed clear. Reconstruction would repeat the change
  visible elsewhere and hide the unusual, local damage we want to find. Radar (Sentinel-1) is the way through clouds.
- Reconstruction is useful for gap-free display images, or small holes, always flagged as filled.

## Try it yourself

1. In Part D2, make the hidden block larger (12 × 12 patches). How fast does recovery fall toward the centre?
2. Run Part D on Laura's chips. Is recovery lower where the visible after-patches are mostly farmland?

## Key takeaways

- A filled-in cloud is a prediction, not an observation.
- Before-only reconstruction recovers 5–9% of real damage; with partial views, 94–97%, by inference from neighbours.
- The main analysis is right to use only observed clear pixels.

**Previous:** [Tutorial 8](/geoai/storm-embeddings/embeddings-step-by-step/) · **Next:** [Tutorial 10: Publication figures](/geoai/storm-embeddings/publication-figures/)
{% endraw %}

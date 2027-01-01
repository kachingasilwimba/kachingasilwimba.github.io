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
| **Data** | HLS images before and after landfall for Ida, Laura and Michael, with up to four dates in the follow-up test |
| **Notebooks** | [`notebooks/<storm>/explained/02_reconstruction_before_after.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/ida2021/explained/02_reconstruction_before_after.ipynb) (Ida, Laura, Michael) |
| **Follow-up** | [Cloud filling and confidence](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/cross_storm/cloud_filling/cloud_filling_all_storms.ipynb) and [Prithvi capabilities, sections 5.7–5.10](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/prithvi_eo_capabilities/Prithvi_storm_capabilities.ipynb) |
| **Compute** | 1 GPU, minutes per storm |
| **Level** | Intermediate |

## What you will learn

- How a masked autoencoder works, and how to load Prithvi's decoder from the checkpoint.
- How to design a test with a known answer: hide clear patches and compare the fill with the truth.
- How to decide which estimates to show on a map and which to flag as uncertain.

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

Take chips that are clear before **and** after the storm, hide part of the after-image, and compare the estimated
change in vegetation greenness (NDVI) with the observed change. A slope near 1 means the model captures the
size of the change on average. A slope near 0 means it captures little of the variation between patches.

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

For patches that lost more than 0.1 NDVI, Prithvi recovered 5–9% of the median loss using the before-image
alone and 94–97% with half the after-image visible. These percentages describe the size of the median
loss. They do not tell us how many individual patches Prithvi identified correctly (figure R4 in
[Tutorial 10](/geoai/storm-embeddings/publication-figures/)).

## What if the entire chip is hidden?

Give Prithvi up to four dates at the same location. Start with the before-image and the cloudy target,
then add up to two more images taken after landfall. Hide an entire clear target chip so that you can
check the predictions against the original. The table shows mean absolute error in NDVI. Lower is better.

| Method | Ida | Laura | Michael |
|---|---:|---:|---:|
| Copy the nearest clear date | 0.025 | 0.046 | 0.018 |
| Prithvi with several dates | 0.026 | 0.050 | 0.021 |
| Add overlapping windows | 0.013 | 0.021 | 0.011 |
| Also adapt Prithvi to the scene | 0.010 | 0.020 | 0.007 |

**Look at Laura.** Copying a clear date beat the initial model. Shifting each window by half a chip
and averaging predictions brought nearby clear ground into view and more than halved the model's
error. Training briefly on clear parts of the same scene reduced it a little further. The test chips
stayed out of training.

Some of those extra images came from *after* the target date. In a separate test with larger cloud
patterns and only images available by that day, the adapted model's error for Laura was 0.033.
Use that test when planning a map for a response team.

## Which estimates should appear on the map?

In a separate confidence check, a model trained on Ida and Michael estimated the likely error of
each fill for Laura. It kept patches whose predicted 80% upper bound on absolute error was at most
0.05 NDVI. Across partly and fully hidden chips, **69% of patches passed**. Their mean absolute
error was 0.021, compared with 0.077 for the flagged patches.

Show the mask alongside the map. A reader needs to know where imagery was clear, where Prithvi
estimated the missing values and where the estimate was too uncertain to display.

## Interpreting the result

- **Prithvi does not see damage it is not shown.** With the whole after-image hidden, it reproduces the pre-storm
  landscape. It knows the date and place, but nothing about the storm.
- **With partial views it infers damage:** the before-image says what kind of land each hidden patch is, and the visible
  after-patches say how that kind of land changed nearby. It does this better than a simple analogue rule.
- **For the original county analysis**, the study used clear observations. For Laura, filling gaps in
  the post-storm image could increase land coverage from 28% to 41%. The follow-up tested the
  [embeddings of reconstructed patches](/geoai/storm-embeddings/publication-figures/) but did not
  repeat the county analysis.
- For a comparison using the same reconstruction head on different encoders, see
  [Prithvi, TerraMind and DOFA under clouds](/geoai/foundation-models/cloud-reconstruction/).

## Try it yourself

1. For each storm, calculate how much error falls when you add overlapping windows. Which storm gains most from the extra training step?
2. Run Part D on Laura's chips. Is recovery lower where the visible after-patches are mostly farmland?

## Key takeaways

- Mark every reconstructed patch as an estimate.
- Compare with copying a clear date, then test whether nearby clear ground improves the result.
- Report the share of the map retained alongside the error on those patches.

**Previous:** [Tutorial 8](/geoai/storm-embeddings/embeddings-step-by-step/) · **Next:** [Tutorial 10: Publication figures](/geoai/storm-embeddings/publication-figures/)
{% endraw %}

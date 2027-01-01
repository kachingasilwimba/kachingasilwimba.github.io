---
layout: tutorial
title: "The publication figures, and how to read them"
permalink: /geoai/storm-embeddings/publication-figures/
redirect_from: /tutorials/storm-embeddings/publication-figures/
description: "Nine figures summarise the project: five on storm embeddings (E1–E5) and four on reconstruction under clouds (R1–R4). This tutorial shows how they are made from the pipeline's outputs and what each one says."
track: storm-embeddings
number: 10
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/10_publication_figures.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-publication-E1-how-an-embedding-is-made.webp
minutes: 3
level: "Beginner"
compute: "1 GPU, a few minutes"
---
{% raw %}
> Nine figures summarise the project: five on storm embeddings (E1–E5) and four on reconstruction under clouds
> (R1–R4). This tutorial shows how they are made from the pipeline's outputs and what each one says.

| **Question** | How do the project's results fit into a small set of figures, and where does each one come from? |
| **Data** | Single-date Michael chips (E1–E3, R1–R3, computed live); saved patch and parish tables of all three storms (E4, E5, R4) |
| **Code** | [`scripts/make_pub_figures.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/make_pub_figures.py), [`notebooks/publication/publication_figures.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/publication/publication_figures.ipynb) |
| **Follow-up** | [Prithvi capabilities, sections 5.10 and 5.11](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/prithvi_eo_capabilities/Prithvi_storm_capabilities.ipynb) |
| **Compute** | 1 GPU, a few minutes |
| **Level** | Beginner |

## What you will learn

- How to build figures that can be rebuilt from code, with captions stored next to them.
- What each figure shows, and which pipeline step made its data.

## Step 1: Build the figures

The notebook runs exactly the code of `make_pub_figures.py`, one figure per section, with a note before each figure
naming its data and the step that made it. Every figure is saved as a 300 dpi PNG and a PDF in `figures/publication/`,
and its caption goes into `captions.md`. Each figure carries a label naming its hurricane.

```bash
python build_pub_figures_notebook.py            # rebuild the notebook after changing the script
sbatch --gres=gpu:1 --export=ALL run_step.sbatch notebook ../notebooks/publication/publication_figures.ipynb
```

## The embedding figures

**E1: how an embedding is made.** A 6.7 km chip, 196 patches of 480 m, the frozen encoder, 1,024 numbers per patch
([Tutorial 8](/geoai/storm-embeddings/embeddings-step-by-step/)).

![E1](/assets/portfolio/tutorials/storm-embeddings--figures-publication-E1-how-an-embedding-is-made.webp){: loading="lazy"}

**E2: before/after change** of forest along the Apalachicola River, 2 days after Michael. **E3: removing seasonal
change**: the same chip in 2021, a storm-free year, changes far less.

![E3](/assets/portfolio/tutorials/storm-embeddings--figures-publication-E3-removing-seasonal-change.webp){: loading="lazy"}

**E4: one map per storm**, per 480 m patch, from monthly composites ([Tutorials 2](/geoai/storm-embeddings/embeddings-and-storm-effect/)
and [4](/geoai/storm-embeddings/laura-patch-level/)).

![E4 Michael](/assets/portfolio/tutorials/storm-embeddings--figures-publication-E4-map-michael2018.webp){: loading="lazy"}

**E5: hit vs far, all storms.** The storm effect is larger in the 10 hardest-hit units than in 10 far from the storm for
Ida and Michael; for Laura only the landfall core stands out ([Tutorials 3–5](/geoai/storm-embeddings/ida-detection/)).

![E5](/assets/portfolio/tutorials/storm-embeddings--figures-publication-E5-hit-vs-far-all-storms.webp){: loading="lazy"}

## The reconstruction figures

**R1: how Prithvi learned** (75% of patches hidden and painted back). **R2: filling real clouds** four days after
Michael, when 44% of patches are cloud or shadow. **R3: Prithvi cannot see hidden damage**: with the after-image
hidden, it paints back the healthy pre-storm forest.

![R3](/assets/portfolio/tutorials/storm-embeddings--figures-publication-R3-prithvi-cannot-see-hidden-damage.webp){: loading="lazy"}

**R4: how much damage Prithvi paints back**, on clear chips where the true answer is known (patches that lost more than
0.1 NDVI; median reconstructed / median true change):

| Storm | Before only (after-image hidden) | Before + part of the after-image |
|---|---|---|
| Ida | 0.09 [0.08–0.09] | 0.96 [0.91–1.02] |
| Laura | 0.05 [0.02–0.07] | 0.94 [0.85–1.07] |
| Michael | 0.08 [0.08–0.09] | 0.97 [0.94–0.99] |

![R4](/assets/portfolio/tutorials/storm-embeddings--figures-publication-R4-how-much-damage-prithvi-paints-back.webp){: loading="lazy"}

## Can the reconstructed image support a change map?

For Laura, R4 shows that Prithvi recovered 94% of the median loss with a partial view.
The next question is whether it located that loss correctly. A follow-up hid entire chips and
compared **embeddings** from three versions of the same scene. The score (AUC) is the probability
that a patch with a drop in greenness above 0.1 NDVI ranks higher than one without such a drop.

| Image used to compute change | Laura AUC |
|---|---:|
| Nearest clear date copied into the gap | 0.56 |
| Prithvi reconstruction with several dates and overlapping windows | 0.86 |
| Original clear image | 0.89 |

The reconstructed image preserved much of the ranking. This experiment measured loss of
greenness, which can also follow harvest. It cannot establish what caused the loss.

## What can radar recover?

When clouds hide every optical view after landfall, Sentinel-1 radar provides another measurement.
Researchers trained Prithvi to use radar and wind data on other tiles from the same hurricane.
They then compared the estimates with clear observations they had withheld.

| Mean absolute NDVI error | Michael | Laura |
|---|---:|---:|
| Copy the pre-storm image | 0.089 | 0.063 |
| Prithvi with radar and wind | 0.040 | 0.035 |
| TerraMind images generated from radar | 0.098 | 0.079 |

Two details matter. Prithvi detected only 61% of patches with strong loss for Michael and 58% for
Laura, even with the lower average error. And the comparison used 30 m radar with TerraMind as
released, although its training data used 10 m radar. A test at its native resolution could differ.

## Interpreting the figures

- E1–E5 make one argument: a frozen foundation model, with a storm-free baseline year, maps hurricane damage without
  labels, clearly for Ida and Michael and only at the core for Laura.
- R1–R4 make a second one: reconstruction under clouds is inference from visible neighbours, not observation
  ([Tutorial 9](/geoai/storm-embeddings/reconstruction-under-clouds/)).

## Try it yourself

1. Change the hurricane in E1–E3 to Ida (the explained notebooks include an Ida chip set). Which chip would you follow?
2. Add a figure E6 from the within-county analysis ([Tutorial 6](/geoai/storm-embeddings/within-county-detail/)) in the same style.

## Key takeaways

- Every figure is rebuilt from code, with its caption, data source and pipeline step recorded.
- E-figures: the storm signal, and why the baseline matters. R-figures: what reconstruction can and cannot show.

**Previous:** [Tutorial 9](/geoai/storm-embeddings/reconstruction-under-clouds/) · **Next:** [Tutorial 11: Storm signal by encoder block](/geoai/storm-embeddings/storm-signal-by-encoder-block/)
{% endraw %}

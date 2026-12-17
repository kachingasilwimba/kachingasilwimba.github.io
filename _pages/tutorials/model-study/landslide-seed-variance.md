---
layout: tutorial
title: "How much does retraining change the landslide score?"
permalink: /geoai/model-study/landslide-seed-variance/
redirect_from: /tutorials/model-study/landslide-seed-variance/
description: "The backbone comparison used one training run per model. Here 300M and 600M-TL are each trained four times with different random seeds, to measure how much a score moves when nothing but the seed changes."
track: model-study
number: 4
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/04_landslide_seed_variance.md
image: /assets/portfolio/tutorials/model-study--landslide-model-comparison-seed-variance-figures-figS1-seed-scores.webp
minutes: 3
level: "Intermediate"
compute: "6 extra training runs (seeds 1–3 for each model, about 1 h each), then CPU"
---
{% raw %}
> The backbone comparison used one training run per model. Here 300M and 600M-TL are each trained four times with
> different random seeds, to measure how much a score moves when nothing but the seed changes.

| **Question** | Is seed-to-seed variation as large as the gaps between backbones, and does 600M-TL still beat 300M once it is counted? |
| **Data** | Landslide4Sense, 800 test tiles; 4 seeds each of 300M and 600M-TL |
| **Notebook** | [`landslide/model_comparison/seed_variance/landslide_seed_variance.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/model_comparison/seed_variance/landslide_seed_variance.ipynb) |
| **Compute** | 6 extra training runs (seeds 1–3 for each model, about 1 h each), then CPU |
| **Level** | Intermediate |

## What you will learn

- What a seed changes in fine-tuning: decoder initialisation, batch order and augmentation.
- How a **two-level bootstrap** resamples seeds and test tiles together.
- How to check whether the validation score can be trusted to pick a model or a checkpoint.

## Step 1: Make the seed runs

`scripts/make_seed_notebooks.py` copies a per-model notebook and changes only the seed and the output folders. Seed 0
is the original run:

```bash
python make_seed_notebooks.py prithvi_eo_v2_300 1 2 3
python make_seed_notebooks.py prithvi_eo_v2_600_tl 1 2 3
```

## Step 2: Two-level bootstrap

Each resample draws seeds (with replacement, separately for each model) **and** test tiles (shared by both models),
then compares the seed-averaged scores:

```python
obs, lo, hi, p = su.two_level_bootstrap(cms_300m_by_seed, cms_600mtl_by_seed,
                                        lambda cm: su.scores_from_confusion(cm)["iou"][1])
```

## Results

![Scores across seeds](/assets/portfolio/tutorials/model-study--landslide-model-comparison-seed-variance-figures-figS1-seed-scores.webp){: loading="lazy"}

| Test landslide IoU | Mean ± SD over 4 seeds | Range | Seed 0 rank |
|---|---|---|---|
| 300M | 0.401 ± 0.018 | 0.378–0.419 | 1 of 4 |
| 600M-TL | 0.404 ± 0.020 | 0.379–0.425 | 1 of 4 |

- **Seed variance is as large as the backbone gaps** (~0.05 range within one model vs ~0.03 between backbones).
- **The original runs were lucky draws:** both seed-0 runs were the best of four.
- **No difference once seeds are counted:** 600M-TL − 300M = **+0.003 [−0.026, +0.031]**, p = 0.90.

![Difference with seed variance](/assets/portfolio/tutorials/model-study--landslide-model-comparison-seed-variance-figures-figS2-backbone-difference-with-seed-variance.webp){: loading="lazy"}

**Small landslides.** The single run suggested 600M-TL finds more small landslides. Across seeds, 600M-TL's recall for
0.1–0.25 ha ranges 0.21–0.53, against 0.40–0.43 for 300M: the advantage does not replicate, and 600M-TL is much less stable.

**Validation vs test.** Across the 8 runs, validation IoU at the kept checkpoint does not predict test IoU
(Spearman ρ = 0.19, p = 0.65). The kept epoch ranges from 2 to 37.

![Validation vs test](/assets/portfolio/tutorials/model-study--landslide-model-comparison-seed-variance-figures-figS4-validation-vs-test.webp){: loading="lazy"}

## Interpreting the result

- On landslides, **one run per model cannot rank backbones**: any two runs could differ by up to 0.05 IoU by chance.
- The 245-tile validation split is too small and noisy to choose checkpoints or models reliably.
- Compare with crops ([Tutorial 16](/geoai/model-study/seed-variance/)), where seed SD is ≤ 0.004 and the 600M gain survives. With
  far fewer positive pixels, landslides are much noisier.

## Try it yourself

1. Compute the two-level bootstrap for **average precision** instead of IoU. Does the conclusion change?
2. Drop seed 0 from both models. How do the means shift?

## Key takeaways

- Repeat runs before ranking models; report the seed SD alongside bootstrap intervals.
- On landslides, 300M and 600M-TL are equal (+0.003 IoU [−0.026, +0.031]).
- A noisy validation split makes checkpoint selection part of the seed noise.

**Previous:** [Tutorial 3](/geoai/model-study/backbone-comparison/) · **Next:** [Tutorial 5: Baselines and label efficiency](/geoai/model-study/baselines-label-efficiency/)
{% endraw %}

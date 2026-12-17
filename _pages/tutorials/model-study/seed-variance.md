---
layout: tutorial
title: "Is a bigger model really better? Seed variance"
permalink: /geoai/model-study/seed-variance/
redirect_from: /tutorials/model-study/seed-variance/
description: "Training the same model twice with a different random seed gives a slightly different score. A comparison between two models is only convincing if their gap is larger than that run-to-run noise."
track: model-study
number: 16
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/16_seed_variance.md
image: /assets/portfolio/tutorials/model-study--multicrop-model-comparison-seed-variance-figures-A9-1-crop-seed-variance.webp
minutes: 3
level: "Advanced"
compute: "4 GPU training runs (about 1.2 h for 300M and 2 h for 600M on an A100, run in parallel), then CPU, under 1 minute"
---
{% raw %}
> Training the same model twice with a different random seed gives a slightly different score. A comparison between
> two models is only convincing if their gap is larger than that run-to-run noise.

| **Question** | Is the 600M model's advantage over 300M on crop mapping larger than seed-to-seed variation? |
| **Data** | 3 training runs each of Prithvi-EO-2.0 300M and 600M (seeds 0, 1, 2), 771 test chips |
| **Notebooks** | Seed runs: `multicrop/<model>/seed_<N>/multicrop_<model>_seed<N>.ipynb`; summary: [`multicrop/model_comparison/seed_variance/multicrop_seed_variance.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/model_comparison/seed_variance/multicrop_seed_variance.ipynb) |
| **Compute** | 4 GPU training runs (about 1.2 h for 300M and 2 h for 600M on an A100, run in parallel), then CPU, under 1 minute |
| **Level** | Advanced |

## What you will learn

- What a random seed changes in fine-tuning, and why one run per model is not enough.
- How to set up seed repeats that differ **only** in the seed.
- How a **two-level bootstrap** combines two sources of uncertainty: which seeds, and which test chips.

## Background: what the seed changes

The pre-trained encoder weights are the same in every run. The seed changes:

- the random initialisation of the **decoder and head** (they start from scratch);
- the **order** in which training chips are shown;
- the random **flips** applied as augmentation.

Each of these nudges training to a slightly different end point. With one run per model, a difference of 0.02 mIoU
could be a real gain or a lucky seed.

## Step 1: Create the seed runs

The main run is seed 0. The script copies the main crop notebook and changes only the seed and the output folders:

```bash
# on the cluster, inside a job (the login node cannot import torch)
python make_multicrop_seed_notebooks.py prithvi_eo_v2_300 1 2
python make_multicrop_seed_notebooks.py prithvi_eo_v2_600 1 2
```

```python
for old, new in [
    ('OUT_DIR = su.STUDY_DIR / "multicrop" / MODEL ', f'... / MODEL / "seed_{seed}" '),
    ('STORE_OUT = su.STORE_DIR / "multicrop" / MODEL ', f'... / MODEL / "seed_{seed}" '),
    ("SEED = 0", f"SEED = {seed}"),
]:
    assert src.count(old) == 1        # fail loudly if the notebook changed
    src = src.replace(old, new)
```

Each run then trains for 50 epochs with the same recipe as the main run and saves its per-chip confusion matrices.

## Step 2: The two-level bootstrap

Two things are uncertain: which seeds we happened to get, and which test chips we happened to have. Each bootstrap
round resamples **both**:

1. draw 3 seeds with replacement for each model (independently);
2. draw 771 test chips with replacement (the **same** chips for both models, so the comparison stays paired);
3. average each model's score over its drawn seeds and take the difference.

```python
obs, lo, hi, p = su.two_level_bootstrap(cms_300, cms_600, miou, n_boot=2000)
# cms_300, cms_600: lists with one (771, 13, 13) array per seed
```

## Results

![Seed variance](/assets/portfolio/tutorials/model-study--multicrop-model-comparison-seed-variance-figures-A9-1-crop-seed-variance.webp){: loading="lazy"}

| Model | Seed 0 | Seed 1 | Seed 2 | Mean | SD |
|---|---|---|---|---|---|
| 300M | 0.510 | 0.506 | 0.506 | 0.508 | 0.0024 |
| 600M | 0.530 | 0.528 | 0.533 | 0.531 | 0.0024 |

- **600M − 300M = +0.023 mIoU**, 95% interval **[+0.019, +0.026]**, p < 0.001, including seed variance.
- 600M is better on **all 13 classes** when averaged over seeds; the largest gains are Developed/Barren (+0.033), Open
  Water (+0.033) and Wetlands, Soybeans and Corn (about +0.026 each).

## Interpreting the result

- **Seed noise is small for crops.** The standard deviation over seeds (0.0024) is about a tenth of the gap between the
  models (0.023).
- **The 600M gain is real.** Every 600M seed beats every 300M seed, the interval excludes zero, and the gain appears in
  every class. It is modest, though: about two points of mIoU for twice the parameters and about 1.7× the training time.
- **Seed variance depends on the task.** On landslides, with far fewer positive pixels, the study's four-seed repeats
  gave an SD of about 0.02 IoU, as large as the gaps between backbones, and 600M-TL − 300M was +0.003 IoU
  [−0.026, +0.031]: no difference. The same model comparison can be clear on one task and noise on another.

## Try it yourself

1. Compare **300M vs 300M-TL** the same way (add two seeds for 300M-TL). Do the date and location inputs help once seed
   variance is included?
2. Compute the two-level bootstrap with **chips only** (fix the seeds) and with **seeds only** (fix the chips). Which
   source of uncertainty dominates?

## Key takeaways

- A model comparison needs repeated runs; the seed changes the decoder start, data order and augmentation.
- A two-level bootstrap accounts for both seed and test-set uncertainty.
- For crop mapping, 600M beats 300M by +0.023 mIoU [+0.019, +0.026], well beyond seed noise.

**Previous:** [Tutorial 15](/geoai/model-study/crop-confidence/) · **Back to the [tutorial index](/geoai/#model-study)**
{% endraw %}

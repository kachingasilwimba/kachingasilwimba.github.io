---
layout: tutorial
title: "Does Prithvi beat standard models, and does it need fewer labels?"
permalink: /geoai/model-study/baselines-label-efficiency/
redirect_from: /tutorials/model-study/baselines-label-efficiency/
description: "Compare Prithvi-EO-2.0-300M with two standard baselines, an ImageNet ResNet-50 and a U-Net trained from scratch, using all the training labels and only 5%, 10% or 25% of them. 72 training runs in total."
track: model-study
number: 5
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/05_baselines_label_efficiency.md
image: /assets/portfolio/tutorials/model-study--multicrop-label-efficiency-figures-figL2-label-efficiency-curves.webp
minutes: 3
level: "Advanced"
compute: "72 GPU training runs, packed into 7 Slurm jobs"
explorer: labels
---
{% raw %}
> Compare Prithvi-EO-2.0-300M with two standard baselines, an ImageNet ResNet-50 and a U-Net trained from scratch,
> using all the training labels and only 5%, 10% or 25% of them. 72 training runs in total.

| **Question** | Is a geospatial foundation model better than ordinary models, especially when labels are scarce? |
| **Data** | Both tasks; training sets subsampled to 5, 10, 25 and 100%, 3 seeds per point; full validation and test sets |
| **Notebooks** | [`landslide/label_efficiency/landslide_baselines_and_label_efficiency.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/label_efficiency/landslide_baselines_and_label_efficiency.ipynb), [`multicrop/label_efficiency/multicrop_baselines_and_label_efficiency.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/label_efficiency/multicrop_baselines_and_label_efficiency.ipynb) |
| **Compute** | 72 GPU training runs, packed into 7 Slurm jobs |
| **Level** | Advanced |

## What you will learn

- How to set up a fair baseline comparison (same pipeline, learning rate chosen on validation).
- How to subsample labels without changing the training length.
- How to read a label-efficiency curve and ask "how many labels does the baseline need to match Prithvi?".

## Background: the baselines

| Model | Pre-training | Decoder |
|---|---|---|
| Prithvi-EO-2.0-300M | HLS imagery (geospatial) | UperNet |
| ResNet-50 | ImageNet photos (generic) | UperNet, the same as Prithvi |
| U-Net (ResNet-34 encoder) | none, trained from scratch | U-Net |

All use the same data pipeline, loss, optimiser, epochs, checkpoint selection and evaluation. Each baseline's learning
rate is picked on validation from two candidates (the recipe's and 1e-3).

## Step 1: Subsample labels fairly

A run on 5% of the tiles would also see 20× fewer batches. `subsample_train` repeats the chosen tiles so every run takes
the same number of optimisation steps; the seed also picks which tiles:

```python
su.subsample_train(data_module, fraction=0.05, seed=1)
# training subset: 190 of 3799 samples (5%), repeated to 3799 per epoch
```

## Step 2: Plan and run the grid

```bash
python plan_label_efficiency.py        # writes scripts/jobs/<name>.txt, one notebook per line
sbatch --job-name=le_ls_unet run_many.sbatch $(cat jobs/le_ls_unet.txt)   # runs the notebooks one after another
```

Each job runs a baseline's learning-rate search first, then its runs, so later runs read the chosen learning rate.

## Results: crops

![Crop label efficiency](/assets/portfolio/tutorials/model-study--multicrop-label-efficiency-figures-figL2-label-efficiency-curves.webp){: loading="lazy"}

| Crop test mIoU | 5% | 10% | 25% | 100% |
|---|---|---|---|---|
| Prithvi-300M | **0.405** | **0.432** | **0.470** | **0.508** |
| ResNet-50 (ImageNet) | 0.349 | 0.387 | 0.429 | 0.456 |
| U-Net (scratch) | 0.391 | 0.415 | 0.427 | 0.433 |

- **Prithvi is best at every budget**, and every difference excludes zero (two-level bootstrap).
- **Prithvi with 25% of the labels (0.470) beats both baselines trained on all of them.**
- To match Prithvi at 5%, the ResNet needs about 15% of the labels: **~3× fewer labels for Prithvi**.
- The U-Net saturates early (+0.041 from 5% to 100%); the pre-trained models keep improving.

## Results: landslides

![Landslide label efficiency](/assets/portfolio/tutorials/model-study--landslide-label-efficiency-figures-figL2-label-efficiency-curves.webp){: loading="lazy"}

| Landslide test IoU | 5% | 10% | 25% | 100% |
|---|---|---|---|---|
| Prithvi-300M | 0.331 | 0.344 | 0.380 | 0.401 |
| ResNet-50 (ImageNet) | 0.279 | 0.303 | 0.332 | 0.380 |
| U-Net (scratch) | 0.338 | 0.376 | 0.385 | 0.398 |

- **Prithvi is not better than a from-scratch U-Net** at any label budget (all intervals contain zero; the point
  estimates are negative at 5–25%).
- It is ahead of the ImageNet ResNet by about 0.04–0.05 IoU with few labels, but no interval excludes zero.

![Prithvi minus each baseline, landslides](/assets/portfolio/tutorials/model-study--landslide-label-efficiency-figures-figL3-prithvi-advantage.webp){: loading="lazy"}

<div class="explorer-slot" data-explorer="labels"></div>

## Interpreting the result

- **The foundation model pays off where its pre-training matches the task.** Crop mapping uses 30 m HLS time series,
  exactly what Prithvi was pre-trained on. Landslides are single-date 10 m Sentinel-2 tiles, resized, with small
  objects: a U-Net learns them just as well from scratch.
- Generic ImageNet pre-training helps less than geospatial pre-training on both tasks.
- With 3 seeds, differences below ~0.03 IoU at a single landslide fraction are within noise.

## Try it yourself

1. Read `labels_needed_to_match.csv` for both tasks. Where does the U-Net never reach Prithvi's score?
2. Look at `per_class_iou_frac005.csv` (crops). Which classes suffer most when only 5% of the labels are used?

## Key takeaways

- Fair baselines share everything but the network; tune their learning rate on validation.
- Crops: Prithvi needs ~3× fewer labels than an ImageNet ResNet and beats both baselines at every budget.
- Landslides: a from-scratch U-Net matches Prithvi at every budget.

**Previous:** [Tutorial 4](/geoai/model-study/landslide-seed-variance/) · **Next:** [Tutorial 6: The landslide model, step by step](/geoai/model-study/landslide-step-by-step/)
{% endraw %}

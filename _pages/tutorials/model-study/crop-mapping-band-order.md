---
layout: tutorial
title: "Multi-temporal crop mapping, and the band-order bug"
permalink: /geoai/model-study/crop-mapping-band-order/
redirect_from: /tutorials/model-study/crop-mapping-band-order/
description: "Fine-tune Prithvi-EO-2.0 on three HLS images from one growing season to map 13 crop and land-cover classes. Along the way, find and fix a bug in TerraTorch that scrambles the bands and dates, and measure what it cost."
track: model-study
number: 2
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/02_crop_mapping_band_order.md
image: /assets/portfolio/tutorials/model-study--multicrop-prithvi-eo-v2-300-tl-figures-fig3-phenology.webp
minutes: 4
level: "Intermediate"
compute: "1 A100 GPU, about 70 minutes for 50 epochs (300M-TL)"
---
{% raw %}
> Fine-tune Prithvi-EO-2.0 on three HLS images from one growing season to map 13 crop and land-cover classes. Along
> the way, find and fix a bug in TerraTorch that scrambles the bands and dates, and measure what it cost.

| **Question** | How well does Prithvi-EO-2.0 map crops from a three-date time series, and does it use the dates? |
| **Data** | HLS multi-temporal crop classification (contiguous US, 2022): 224 × 224 chips of 30 m pixels, 3 dates × 6 bands, 13 USDA Cropland Data Layer classes |
| **Notebooks** | [`multicrop/prithvi_eo_v2_300_tl/multicrop_prithvi_eo_v2_300_tl.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/prithvi_eo_v2_300_tl/multicrop_prithvi_eo_v2_300_tl.ipynb); bug control run in [`terratorch_original_band_order/`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/multicrop/prithvi_eo_v2_300_tl/terratorch_original_band_order/multicrop_prithvi_eo_v2_300_tl_original_band_order.ipynb) |
| **Compute** | 1 A100 GPU, about 70 minutes for 50 epochs (300M-TL) |
| **Level** | Intermediate |

## What you will learn

- How a time series enters Prithvi: a 5-D input (batch, bands, dates, height, width) and, for -TL models, dates and location.
- Why the official example's "test" score was inflated, and how to set up an honest test split.
- How a silent data-loading bug can cost more than any model choice, and how to catch one.
- How to test whether a model uses an input: remove it at test time and see what breaks.

## Background: why three dates?

On any one day, many crops look alike. What separates them is **timing**: when they green up and when they are
harvested. Corn and soybeans start bare and green up through the summer; winter wheat does the opposite.

![Crop phenology](/assets/portfolio/tutorials/model-study--multicrop-prithvi-eo-v2-300-tl-figures-fig3-phenology.webp){: loading="lazy"}

## Step 1: An honest split

TerraTorch's example picks its checkpoint on the official validation set and then reports "test" results on **that same
set**. The study holds out 10% of the training chips for checkpoint selection, so the official validation set becomes an
untouched test set:

| Split | Chips | Used for |
|---|---|---|
| train | 2,775 | training (90% of the official training chips) |
| validation | 308 | choosing the checkpoint (the other 10%) |
| test | 771 | final scores only (the official validation set) |

## Step 2: Fix two TerraTorch bugs

**Band order.** Each GeoTIFF stores its 18 layers date by date: Blue…SWIR-2 of date 1, then date 2, then date 3.
TerraTorch 0.99.8 reshapes them as if they were stored band by band. So the model's "Blue over three dates" is really
Blue, Green and Red of date 1, and so on. The fix is one pattern in a subclass:

```python
# scripts/study_utils.py: fixed_crop_dataset_class()
image = rearrange(image, "(time channels) h w -> channels time h w", channels=6)   # TerraTorch had "(channels time)"
```

**Padding.** TerraTorch 0.99.8 crashes on any multi-temporal input because `pad_images` reads the frame count as a tuple.
`su.patch_terratorch_pad_images()` swaps in a corrected function at runtime, without editing the installed package.

```python
import study_utils as su
su.patch_terratorch_pad_images()
data_module.dataset_class = su.fixed_crop_dataset_class()     # how the notebooks plug in the fix
```

## Step 3: Build and train the model

The only differences from the landslide model are three frames, the time dimension in the neck, a class-weighted
cross-entropy loss and, for -TL models, `use_metadata=True` so the dates and the chip's latitude/longitude reach the encoder:

```python
backbone_args = dict(backbone_pretrained=True, backbone="prithvi_eo_v2_300_tl",
                     backbone_bands=BANDS, backbone_num_frames=3)
model_args = dict(**backbone_args, decoder="UperNetDecoder", decoder_channels=256, num_classes=13,
                  necks=[dict(name="SelectIndices", indices=[5, 11, 17, 23]),
                         dict(name="ReshapeTokensToImage", effective_time_dim=3)])
model = SemanticSegmentationTask(model_args=model_args, loss="ce", class_weights=CLASS_WEIGHTS,
                                 lr=2e-4, optimizer="AdamW", optimizer_hparams=dict(weight_decay=0.1))
```

Validation mIoU keeps rising to the end (kept epoch 49, validation 0.508), and the test score (0.510) is almost the
same, so selecting on 10% of the training chips did not inflate it.

## Results

| Test metric (771 chips) | 300M-TL, corrected order | 300M-TL, TerraTorch's original order |
|---|---|---|
| Overall accuracy | 0.685 [0.679–0.691] | — |
| **mIoU (13 classes)** | **0.510** [0.501–0.518] | **0.463** [0.455–0.472] |
| Macro F1 | 0.670 [0.662–0.678] | — |

![Per-class performance](/assets/portfolio/tutorials/model-study--multicrop-prithvi-eo-v2-300-tl-figures-fig6-per-class-performance.webp){: loading="lazy"}

- **Easiest:** open water (0.68), corn (0.66), soybeans (0.62). **Hardest:** alfalfa (0.39), cotton (0.42),
  fallow/idle (0.43). The largest confusion is forest ↔ wetlands.
- **The band-order fix is worth +0.046 mIoU**, more than twice the gain from a 300M → 600M encoder
  ([Tutorial 3](/geoai/model-study/backbone-comparison/)). Every class improves, most of all soybeans (+0.070) and corn (+0.059),
  the crops that depend on the seasonal trajectory.

![Band-order check](/assets/portfolio/tutorials/model-study--multicrop-model-comparison-figures-figC7-band-order-check.webp){: loading="lazy"}

## Step 4: Does the model use the time series and the metadata?

Without retraining, feed each test chip **one date repeated three times**, or remove the date/location inputs:

```python
x = x[:, :, t:t + 1].expand(-1, -1, 3, -1, -1)     # date t copied into all three frames
logits = net(x, temporal_coords=tc, location_coords=loc).output
```

![Capability tests](/assets/portfolio/tutorials/model-study--multicrop-prithvi-eo-v2-300-tl-figures-fig9-capability-tests.webp){: loading="lazy"}

- **One date only:** mIoU falls to 0.23–0.31, a loss of 0.20–0.28. The model relies heavily on the season.
- **No dates or location:** mIoU drops by only 0.005. The season is already visible in the three images.
- The scrambled-order model collapses to 0.06–0.14 with a single date: it never learned coherent per-date features.

## Interpreting the result

- The corrected model learned what agronomy predicts: timing separates crops, and classes with little seasonal change
  (fallow, "other") stay hard.
- The bug was silent: training ran, scores looked reasonable (0.463), and only reading the dataset README revealed it.
  **Check the layer order of any multi-date dataset against its documentation.**
- Single-date scores are upper bounds on the loss, because the model was never trained on repeated frames.

## Try it yourself

1. Load one chip with TerraTorch's original class and with `fixed_crop_dataset_class()`, and plot "Blue" for each of
   the three frames. Which version shows the same band on three dates?
2. Compare Figure 7 (confusion matrix) of the two runs. Which confusions does the fix remove?

## Key takeaways

- Keep the test set untouched: choose checkpoints on a split of the training data.
- A data-loading bug cost 0.046 mIoU, more than doubling the model size gained.
- The model depends on the time series (−0.20 to −0.28 mIoU with one date) but hardly on the date/location inputs (−0.005).

**Previous:** [Tutorial 1](/geoai/model-study/landslide-finetuning/) · **Next:** [Tutorial 3: Comparing four backbones](/geoai/model-study/backbone-comparison/)
{% endraw %}

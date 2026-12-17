---
layout: tutorial
title: "Fine-tuning Prithvi-EO-2.0 for landslide mapping"
permalink: /geoai/model-study/landslide-finetuning/
redirect_from: /tutorials/model-study/landslide-finetuning/
description: "Take a pre-trained Prithvi-EO-2.0 encoder, add a decoder, train both on Landslide4Sense, and evaluate the result honestly: pixel scores with confidence intervals, a threshold tuned on validation, and a count of individual landslides found."
track: model-study
number: 1
source: https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/tutorials/01_landslide_finetuning.md
image: /assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig1-dataset-overview.webp
minutes: 4
level: "Beginner"
compute: "1 A100 GPU, about 70 minutes for 40 epochs (600M-TL)"
---
{% raw %}
> Take a pre-trained Prithvi-EO-2.0 encoder, add a decoder, train both on Landslide4Sense, and evaluate the result
> honestly: pixel scores with confidence intervals, a threshold tuned on validation, and a count of individual
> landslides found.

| **Question** | How well does a fine-tuned Prithvi-EO-2.0 model map landslides in Sentinel-2 imagery? |
| **Data** | Landslide4Sense: 3,799 training, 245 validation and 800 test tiles (128 × 128 px, ~10 m) |
| **Notebook** | [`landslide/prithvi_eo_v2_600_tl/landslide_prithvi_eo_v2_600_tl.ipynb`](https://github.com/kachingasilwimba/prithvi-eo2-model-study/blob/main/landslide/prithvi_eo_v2_600_tl/landslide_prithvi_eo_v2_600_tl.ipynb) (one per backbone) |
| **Compute** | 1 A100 GPU, about 70 minutes for 40 epochs (600M-TL) |
| **Level** | Beginner |

## What you will learn

- How TerraTorch turns a Prithvi encoder into a segmentation model (encoder → neck → UperNet decoder → head).
- Why accuracy is meaningless for landslides, and which scores to report instead.
- How to choose the probability threshold on validation, and how to count **objects** (whole landslides), not just pixels.

## Background

**Prithvi-EO-2.0** is a vision transformer that NASA and IBM pre-trained as a masked autoencoder on millions of HLS
(Harmonized Landsat–Sentinel-2) images. It comes in four versions: 300M and 600M parameters, each with and without
**-TL** (extra inputs for the image's date, **T**ime, and **L**ocation). Pre-training taught it general features of
the land surface; **fine-tuning** trains it further, together with a new decoder, on a labelled task.

**Landslide4Sense** tiles have 14 layers (12 Sentinel-2 bands plus slope and elevation). The model uses the six bands
Prithvi was pre-trained on: Blue, Green, Red, NIR, SWIR-1 and SWIR-2. Landslides cover only **1.7–2.3% of all
pixels**, so a model that predicts "no landslide" everywhere would be 98% accurate and useless.

![Dataset overview](/assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig1-dataset-overview.webp){: loading="lazy"}

## Step 1: Build the model

TerraTorch's `SemanticSegmentationTask` wires everything together. The neck takes the outputs of four evenly spaced
transformer blocks (blocks 8, 16, 24 and 32 for the 600M models) and reshapes the tokens back into image grids, so the
UperNet decoder can combine coarse and fine features:

```python
BANDS = ["BLUE", "GREEN", "RED", "NIR_BROAD", "SWIR_1", "SWIR_2"]
model_args = dict(
    backbone_pretrained=True, backbone="prithvi_eo_v2_600_tl", backbone_bands=BANDS, backbone_num_frames=1,
    decoder="UperNetDecoder", decoder_channels=256, decoder_scale_modules=True,
    num_classes=2, head_dropout=0.1, head_channel_list=[128, 64], rescale=True,
    necks=[dict(name="SelectIndices", indices=[7, 15, 23, 31]), dict(name="ReshapeTokensToImage")])
model = SemanticSegmentationTask(
    model_args=model_args, loss="focal", lr=1e-4, optimizer="AdamW",
    optimizer_hparams=dict(weight_decay=0.1),
    scheduler="StepLR", scheduler_hparams={"step_size": 10, "gamma": 0.9},
    ignore_index=-1, freeze_backbone=False, model_factory="EncoderDecoderFactory")
```

- **Focal loss** down-weights the easy background pixels, which helps with the 98:2 class imbalance.
- Tiles are **resized from 128 to 224 px**, the size Prithvi was pre-trained on. Training adds random horizontal flips.
- The original TerraTorch example misspells `val_transform`/`test_transform`, so validation and test tiles were
  never resized. The study fixes that typo.

## Step 2: Train and keep the best checkpoint

```python
checkpoint = ModelCheckpoint(monitor="val/Multiclass_Jaccard_Index", mode="max", save_top_k=1, save_weights_only=True)
trainer = pl.Trainer(devices=1, precision="bf16-mixed", max_epochs=40,
                     callbacks=[checkpoint, su.ComputeTracker(RES_DIR / "train_compute.json")])
trainer.fit(model, datamodule=data_module)
```

`ComputeTracker` (in `scripts/study_utils.py`) records training time and peak GPU memory, so model cost can be compared later.

![Learning curves](/assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig4-learning-curves.webp){: loading="lazy"}

Training IoU climbs to 0.65 while validation IoU peaks at 0.32 (epoch 35): the 600M model fits the training tiles much
more closely than new ones. Validation IoU also jumps by several hundredths between epochs, so the kept epoch is partly
luck. Keep that in mind; [Tutorial 4](/geoai/model-study/landslide-seed-variance/) measures it.

## Step 3: Evaluate on the native grid with bootstrap intervals

Predictions are resized back to 128 × 128 and compared with the original masks. One 2 × 2 confusion matrix is kept per
test tile, which makes a **bootstrap** over tiles possible: resample the 800 tiles with replacement 1,000 times and
take the middle 95% of the recomputed scores.

```python
point, lo, hi = su.bootstrap_ci(tile_cms, lambda cm: su.scores_from_confusion(cm)["iou"][1])
```

The threshold is chosen where **validation** F1 is highest (0.325 for this run), never on the test set.

![Test performance](/assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig5-test-performance.webp){: loading="lazy"}

## Results

| Test metric (landslide class) | Threshold 0.50 | Validation-tuned 0.325 |
|---|---|---|
| Precision | 0.680 [0.642–0.710] | 0.552 [0.513–0.584] |
| Recall | 0.526 [0.444–0.604] | 0.649 [0.550–0.739] |
| **F1** | **0.593** [0.533–0.641] | **0.596** [0.545–0.639] |
| **IoU** | **0.421** [0.363–0.472] | **0.425** [0.374–0.470] |
| Average precision (no threshold) | 0.629 (no-skill level 0.019) | |

**Counting landslides.** Each connected group of reference pixels is one landslide. Of 2,074 test landslides, **67%**
are touched by a prediction, but only **20% of those under 0.1 ha** are found, against 98% of those over 4 ha.
Of the predicted objects, 49% touch no real landslide; most are small.

![Object-level detection](/assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig8-object-level.webp){: loading="lazy"}

## Interpreting the result

- **Threshold choice barely matters for F1 and IoU** (F1 is within 0.01 of its maximum from 0.33 to 0.47). It does shift
  the balance: a lower threshold finds more landslides and raises more false alarms.
- **False alarms are bright, bare surfaces**: riverbeds, gravel bars and road cuts, which look like fresh landslide scars.
  Slope or a pre-event image would help separate them; the model gets neither.
- **Size is the main limit.** Small landslides are a few 10 m pixels, blurred further by resizing and by the 14 × 14
  pixel patches of the encoder.

![Prediction gallery](/assets/portfolio/tutorials/model-study--landslide-prithvi-eo-v2-600-tl-figures-fig7-prediction-gallery.webp){: loading="lazy"}

## Try it yourself

1. Open the 300M notebook (`landslide/prithvi_eo_v2_300/`) and compare its Figure 4 with this one. Does the smaller
   model overfit as much?
2. In the object-level cell, require **≥ 50% of a landslide's area** to count it as found. How much does object recall drop?

## Key takeaways

- Report landslide-class precision, recall, F1, IoU and average precision, never pixel accuracy.
- Tune the threshold on validation; report the test set once, with bootstrap intervals over tiles.
- Fine-tuned 600M-TL reaches landslide IoU 0.42 and finds two thirds of landslides, but few of the smallest ones.

**Previous:** [Tutorial 0](/geoai/model-study/getting-started/) · **Next:** [Tutorial 2: Crop mapping and the band-order bug](/geoai/model-study/crop-mapping-band-order/)
{% endraw %}

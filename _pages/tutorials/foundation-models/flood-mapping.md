---
layout: tutorial
title: "Flood mapping with Earth-observation foundation models: Prithvi-EO-2.0 and four others"
permalink: /geoai/foundation-models/flood-mapping/
description: "Train TerraMind, DOFA, Satlas and SSL4EO with Prithvi's exact recipe on Sen1Floods11, then test label efficiency, band choice, frozen encoders, radar and model size."
track: foundation-models
number: 1
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/flood_foundation_model_comparison.ipynb
image: /assets/portfolio/tutorials/foundation-models--flood-mapping-01.webp
minutes: 18
level: "Intermediate"
compute: "Training: 1 A100 GPU, minutes per run; notebook: CPU"
---
{% raw %}
> Train TerraMind, DOFA, Satlas and SSL4EO with Prithvi's exact recipe on Sen1Floods11, then test label efficiency, band choice, frozen encoders, radar and model size.

| **Question** | Would any Earth-observation foundation model map floods as well as Prithvi-EO-2.0? |
| **Data** | Sen1Floods11: 252 training and 90 test chips, plus 15 chips of the held-out Bolivia flood |
| **Notebook** | [`notebooks/flood_foundation_model_comparison.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/flood_foundation_model_comparison.ipynb) |
| **Compute** | Training: 1 A100 GPU, minutes per run; notebook: CPU |
| **Level** | Intermediate |

## The question and the set-up

**Question.** Prithvi-EO-2.0 maps floods well on Sen1Floods11 (water IoU about 0.82 on the test chips). Is that
Prithvi, or would any Earth-observation foundation model do as well? We add four models built in different ways and
train them with Prithvi's exact recipe:

| Model | How it was pretrained | Bands it gets here |
|---|---|---|
| **Prithvi-EO-2.0-300M** / **600M-TL** | masked autoencoder on 4.2 M HLS (Landsat + Sentinel-2) samples, 6 bands | 6 (B2 B3 B4 B8A B11 B12) |
| **TerraMind-1.0-base** | any-to-any generation across Sentinel-1, Sentinel-2 L1C/L2A, elevation, land cover, NDVI | all 13 L1C bands |
| **DOFA-base** | one patch embedding for any sensor, conditioned on each band's wavelength | 9 (B2-B8, B11, B12) |
| **TerraMind-1.0-large** / **DOFA-large** (step 11) | as their Base versions, about 3.5 × larger (305 M / 337 M encoder parameters, size-matched to Prithvi-300M) | as their Base versions |
| **Satlas Swin-B** (Sentinel-2) | supervised on SatlasPretrain's 137 label types | 9 (B2-B8, B11, B12) |
| **SSL4EO-S12 ResNet-50** | MoCo contrastive learning on Sentinel-2 L1C | all 13 L1C bands |
| ResNet-50 (ImageNet) / U-Net | ordinary photographs / no pretraining (reference points) | 6 |

**What is held fixed.** Data, splits, crops, augmentation, decoder (UperNet), optimiser, schedule, epochs, checkpoint
rule, tiled inference, normalisation rule and label subsets are identical for every model. Each model gets the
Sentinel-2 bands it was pretrained on; a **6-band control** run per new model gives it Prithvi's six bands instead, to
separate "better encoder" from "more bands". The learning rate of every model was chosen on validation from
{1e-4, 1e-3}. Prithvi, ResNet-50 and U-Net runs come from the earlier Prithvi study (TerraTorch 0.99.8); the new models
need TerraTorch 1.2.11, and a re-run of Prithvi-300M in 1.2.11 checks that the version change does not move the
scores (step 2).

**Scores.** Water IoU (intersection over union of the water class), pooled over all chips of a split. Two splits: the
90 **test** chips from the 10 other flood events, and the 15 **Bolivia** chips, a whole flood event no model saw in training.
Intervals are 95 % bootstrap intervals resampling chips (and, where several seeds exist, seeds).

## Step 1 · Learning rate of each model

Every model was trained once at 1e-4 and once at 1e-3 on all training chips (seed 0); the rate with the higher
validation mIoU is used for all its other runs. Test chips play no part in this choice.

| model | val mIoU, lr 1e-04 | val mIoU, lr 1e-03 | chosen |
|---|---|---|---|
| Prithvi-300M | 0.9013 | 0.8422 | 1e-04 (Prithvi recipe; grid from the study) |
| TerraMind-B | 0.9033 | 0.8560 | 1e-04 |
| DOFA-B | 0.8972 | 0.8619 | 1e-04 |
| Satlas Swin-B | 0.9001 | 0.8951 | 1e-04 |
| SSL4EO ResNet-50 | 0.8966 | 0.8879 | 1e-04 |

## Step 2 · Does the TerraTorch version change Prithvi's score?

The new models need TerraTorch 1.2.11; the Prithvi, ResNet-50 and U-Net runs were made with 0.99.8. Prithvi-300M was
trained again in 1.2.11 with the same data, recipe and seed number. The two versions draw different random numbers
(decoder start, crop order), so even with no version effect the two runs differ like two seeds do. The test is
therefore: is the version gap larger than the gap between two seeds of the same Prithvi model in the study?

| split | TerraTorch 0.99.8 (study) | TerraTorch 1.2.11 (here) | difference | lo | hi | p | seed_gap_median | seed_gap_max | version_gap_within_seed_range |
|---|---|---|---|---|---|---|---|---|---|
| test | 0.8218 | 0.8176 | -0.0042 | -0.0085 | -0.0003 | 0.038 | 0.0043 | 0.0176 | True |
| bolivia | 0.7871 | 0.7635 | -0.0237 | -0.0578 | -0.0090 | 0.001 | 0.0419 | 0.1004 | True |

## Step 3 · All training chips: which model maps water best?

Each dot is the mean of three seeds; the bar is its 95 % interval (resampling seeds and chips); the small open
circles are the three seeds.

![All training chips: which model maps water best?](/assets/portfolio/tutorials/foundation-models--flood-mapping-01.webp){: loading="lazy"}

## Step 4 · Is any model reliably better or worse than Prithvi-300M?

Differences to Prithvi-300M (other − Prithvi), averaged over seeds, with a two-level bootstrap: seeds are resampled
separately for each model, chips are resampled together (the same chips for both models). An interval that excludes
zero is a difference larger than seed-to-seed and chip-to-chip chance; with 8 comparisons per panel, a p near 0.05
should be read with care.

![Is any model reliably better or worse than Prithvi-300M?](/assets/portfolio/tutorials/foundation-models--flood-mapping-02.webp){: loading="lazy"}

## Step 5 · With fewer labelled chips

Labels are the costly part of flood mapping. Each model was trained on 10 % (25 chips), 25 % (63 chips) and 100 %
(252 chips) of the training set, three seeds each; at a given fraction and seed every model saw the same chips.

![With fewer labelled chips](/assets/portfolio/tutorials/foundation-models--flood-mapping-03.webp){: loading="lazy"}

## Step 6 · Encoder or bands? The 6-band control

The new models get more bands than Prithvi (9 or 13 against 6). Each was also trained with Prithvi's six bands (all
chips, seed 0, same learning rate). Satlas was pretrained without B8A, so in its 6-band run that one input starts from
new weights. The difference "own bands − six bands" is paired over the same chips.

![Encoder or bands? The 6-band control](/assets/portfolio/tutorials/foundation-models--flood-mapping-04.webp){: loading="lazy"}

|  |  | own_bands | six_bands | own_minus_six | lo | hi | p |
|---|---|---|---|---|---|---|---|
| label | split |  |  |  |  |  |  |
| TerraMind-B | test | 0.8181 | 0.8161 | 0.0020 | -0.0029 | 0.0072 | 0.406 |
| bolivia | 0.7845 | 0.7730 | 0.0115 | -0.0005 | 0.0227 | 0.061 |  |
| DOFA-B | test | 0.8114 | 0.8061 | 0.0052 | 0.0008 | 0.0105 | 0.023 |
| bolivia | 0.7912 | 0.7618 | 0.0294 | 0.0187 | 0.0402 | 0.000 |  |
| Satlas Swin-B | test | 0.8115 | 0.8067 | 0.0048 | -0.0053 | 0.0222 | 0.593 |
| bolivia | 0.5369 | 0.6665 | -0.1296 | -0.1579 | -0.0892 | 0.000 |  |
| SSL4EO ResNet-50 | test | 0.8042 | 0.8110 | -0.0068 | -0.0252 | 0.0064 | 0.515 |
| bolivia | 0.8021 | 0.7341 | 0.0680 | 0.0354 | 0.1300 | 0.000 |  |

## Step 7 · Cost

Training time for one run with all chips (100 epochs on one A100-80GB, seed 0) and the time to map one 512 × 512 chip
(nine windows, batch of nine). Parameters are for the whole network (encoder, UperNet decoder and head).

![Cost](/assets/portfolio/tutorials/foundation-models--flood-mapping-05.webp){: loading="lazy"}

| label | model | params_M | train_minutes | seconds_per_chip | peak_train_gpu_GB | test_water_IoU_mean |
|---|---|---|---|---|---|---|
| Prithvi-300M | prithvi_eo_v2_300 | 319.337 | 17.219 | 0.172 | 9.470 | 0.823 |
| TerraMind-B | terramind_v1_base | 99.930 | 6.123 | 0.094 | 3.983 | 0.817 |
| DOFA-B | dofa_base | 123.766 | 6.085 | 0.052 | 4.146 | 0.810 |
| Satlas Swin-B | satlas_swinb_s2 | 98.444 | 8.701 | 0.078 | 6.003 | 0.807 |
| SSL4EO ResNet-50 | ssl4eos12_resnet50 | 39.726 | 7.311 | 0.081 | 2.183 | 0.802 |
| ResNet-50 (ImageNet) | resnet50_imagenet | 37.655 | 6.658 | 0.061 | 2.144 | 0.799 |
| Prithvi-600M-TL | prithvi_eo_v2_600_tl | 650.261 | 23.924 | 0.163 | 19.222 | 0.825 |
| U-Net (no pretraining) | unet_scratch | 24.446 | 5.088 | 0.044 | 1.168 | 0.828 |

## Step 8 · What the maps look like

The two chips (one test, one Bolivia) on which the models disagree most, mapped by each model trained on all chips
(seed 0). Orange marks correctly mapped water, beige marks correctly mapped land, blue marks false alarms and red marks missed water. Grey areas have no label because of cloud cover or missing data.

![What the maps look like](/assets/portfolio/tutorials/foundation-models--flood-mapping-06.webp){: loading="lazy"}

## Step 9 · Frozen encoders: how good is each representation before fine-tuning?

Fine-tuning can hide differences between encoders: a weak representation can be repaired by changing all its weights.
Here each encoder is **frozen** and only the UperNet decoder and head (10-14 M parameters) are trained, with the same
recipe (learning rate chosen on validation from {1e-4, 1e-3}). Prithvi-300M's frozen runs come from the study.
Shown: all chips and 10 % of chips, three seeds each.

![Frozen encoders: how good is each representation before fine-tuning?](/assets/portfolio/tutorials/foundation-models--flood-mapping-07.webp){: loading="lazy"}

|  |  |  | fine_tuned | frozen | frozen_minus_fine_tuned | lo | hi | share_kept |
|---|---|---|---|---|---|---|---|---|
| label | fraction | split |  |  |  |  |  |  |
| Prithvi-300M | 0.1 | test | 0.819 | 0.804 | -0.014 | -0.027 | -0.001 | 0.983 |
| bolivia | 0.759 | 0.760 | 0.002 | -0.044 | 0.044 | 1.002 |  |  |
| 1.0 | test | 0.823 | 0.819 | -0.005 | -0.011 | 0.002 | 0.994 |  |
| bolivia | 0.771 | 0.768 | -0.002 | -0.048 | 0.051 | 0.997 |  |  |
| TerraMind-B | 0.1 | test | 0.819 | 0.803 | -0.016 | -0.027 | -0.006 | 0.980 |
| bolivia | 0.785 | 0.569 | -0.217 | -0.401 | -0.081 | 0.724 |  |  |
| 1.0 | test | 0.817 | 0.806 | -0.011 | -0.029 | -0.001 | 0.987 |  |
| bolivia | 0.781 | 0.794 | 0.013 | -0.008 | 0.050 | 1.016 |  |  |
| DOFA-B | 0.1 | test | 0.808 | 0.793 | -0.014 | -0.029 | 0.003 | 0.982 |
| bolivia | 0.765 | 0.742 | -0.023 | -0.095 | 0.044 | 0.970 |  |  |
| 1.0 | test | 0.810 | 0.800 | -0.010 | -0.021 | 0.002 | 0.988 |  |
| bolivia | 0.788 | 0.783 | -0.005 | -0.025 | 0.013 | 0.994 |  |  |
| Satlas Swin-B | 0.1 | test | 0.807 | 0.783 | -0.024 | -0.047 | -0.005 | 0.970 |
| bolivia | 0.653 | 0.505 | -0.148 | -0.344 | 0.012 | 0.773 |  |  |
| 1.0 | test | 0.807 | 0.795 | -0.012 | -0.029 | 0.006 | 0.985 |  |
| bolivia | 0.635 | 0.383 | -0.252 | -0.390 | -0.093 | 0.603 |  |  |
| SSL4EO ResNet-50 | 0.1 | test | 0.805 | 0.766 | -0.039 | -0.107 | -0.000 | 0.952 |
| bolivia | 0.778 | 0.697 | -0.081 | -0.140 | -0.024 | 0.896 |  |  |
| 1.0 | test | 0.802 | 0.808 | 0.006 | -0.020 | 0.041 | 1.007 |  |
| bolivia | 0.781 | 0.780 | -0.001 | -0.032 | 0.027 | 0.999 |  |  |

## Step 10 · Radar: mapping floods through cloud

Floods come with cloud, and optical images then see nothing; radar sees through it. Sen1Floods11 has a Sentinel-1
chip (VV and VH backscatter) for every optical chip, on the same grid and with the same labels. Each model gets its
**Sentinel-1 weights** where it has them (TerraMind S1 GRD, Satlas Sentinel-1, SSL4EO-S12 Sentinel-1; DOFA reads radar
through its wavelength embedding). Prithvi was pretrained on optical data only, so its two radar inputs start from new
weights: this asks whether its optical pretraining still helps on radar. References: a U-Net trained from scratch,
and the classical method, one threshold on VH backscatter (water is dark to radar) chosen on the training chips.
TerraMind is also run with radar and optical together.

![Radar: mapping floods through cloud](/assets/portfolio/tutorials/foundation-models--flood-mapping-08.webp){: loading="lazy"}

| split | optical | radar | radar + optical | fusion_minus_optical | lo | hi | p |
|---|---|---|---|---|---|---|---|
| test | 0.817 | 0.689 | 0.823 | 0.006 | -0.001 | 0.016 | 0.072 |
| bolivia | 0.781 | 0.580 | 0.792 | 0.011 | -0.016 | 0.059 | 0.464 |

## Step 11 · Size-matched models: TerraMind-L and DOFA-L

TerraMind-B (about 86 M encoder parameters) and DOFA-B (about 86 M) are a quarter the size of Prithvi-300M (304 M).
Is that why they do not beat it? **TerraMind-1.0-large** (305 M) and **DOFA-large** (337 M) are the open models
closest to Prithvi-300M's size. They were trained with exactly the same grid: own learning-rate search ({1e-4, 1e-3},
validation only), 10 / 25 / 100 % of the chips × 3 seeds, a frozen-encoder run (10 % and 100 %, 3 seeds) and a 6-band
control (all chips, seed 0). Bands as for their Base versions (TerraMind 13 L1C bands, DOFA 9).

| model | val mIoU, lr 1e-04 | val mIoU, lr 1e-03 | chosen |
|---|---|---|---|
| TerraMind-L | 0.9064 | 0.8570 | 1e-04 |
| DOFA-L | 0.8973 | 0.8582 | 1e-04 |
| TerraMind-L (frozen) | 0.9027 | 0.9027 | 1e-04 |
| DOFA-L (frozen) | 0.8929 | 0.8915 | 1e-04 |

|  |  | mean | lo | hi | minus_prithvi300 | d_lo | d_hi | d_p |
|---|---|---|---|---|---|---|---|---|
| label | split |  |  |  |  |  |  |  |
| Prithvi-300M | test | 0.8235 | 0.7485 | 0.8760 | NaN | NaN | NaN | NaN |
| bolivia | 0.7709 | 0.6021 | 0.8530 | NaN | NaN | NaN | NaN |  |
| TerraMind-B | test | 0.8167 | 0.7380 | 0.8719 | -0.0067 | -0.0178 | 0.0034 | 0.168 |
| bolivia | 0.7812 | 0.6075 | 0.8625 | 0.0103 | -0.0200 | 0.0406 | 0.511 |  |
| TerraMind-L | test | 0.8200 | 0.7435 | 0.8758 | -0.0035 | -0.0133 | 0.0037 | 0.475 |
| bolivia | 0.7942 | 0.6457 | 0.8620 | 0.0233 | -0.0017 | 0.0684 | 0.085 |  |
| DOFA-B | test | 0.8101 | 0.7337 | 0.8663 | -0.0134 | -0.0244 | -0.0050 | 0.001 |
| bolivia | 0.7878 | 0.6523 | 0.8598 | 0.0169 | -0.0090 | 0.0631 | 0.244 |  |
| DOFA-L | test | 0.8100 | 0.7338 | 0.8663 | -0.0135 | -0.0240 | -0.0064 | 0.000 |
| bolivia | 0.7907 | 0.6452 | 0.8605 | 0.0198 | -0.0079 | 0.0677 | 0.201 |  |

|  |  |  | large_minus_base | d_lo | d_hi | d_p |
|---|---|---|---|---|---|---|
| label | fraction | split |  |  |  |  |
| TerraMind-L − TerraMind-B | 0.10 | test | -0.0005 | -0.0102 | 0.0099 | 0.903 |
| bolivia | -0.0244 | -0.0634 | 0.0080 | 0.144 |  |  |
| 0.25 | test | 0.0088 | -0.0124 | 0.0283 | 0.280 |  |
| bolivia | 0.0108 | -0.0460 | 0.0807 | 0.662 |  |  |
| 1.00 | test | 0.0032 | -0.0043 | 0.0098 | 0.306 |  |
| bolivia | 0.0130 | -0.0066 | 0.0534 | 0.260 |  |  |
| DOFA-L − DOFA-B | 0.10 | test | -0.0054 | -0.0241 | 0.0105 | 0.485 |
| bolivia | -0.0141 | -0.0704 | 0.0400 | 0.506 |  |  |
| 0.25 | test | -0.0053 | -0.0201 | 0.0083 | 0.461 |  |
| bolivia | 0.0114 | -0.0422 | 0.0757 | 0.694 |  |  |
| 1.00 | test | -0.0001 | -0.0050 | 0.0040 | 0.995 |  |
| bolivia | 0.0029 | -0.0193 | 0.0274 | 0.830 |  |  |

![Size-matched models: TerraMind-L and DOFA-L](/assets/portfolio/tutorials/foundation-models--flood-mapping-09.webp){: loading="lazy"}

![Size-matched models: TerraMind-L and DOFA-L](/assets/portfolio/tutorials/foundation-models--flood-mapping-10.webp){: loading="lazy"}

|  |  |  | fine_tuned | frozen | lo | hi | share_kept |
|---|---|---|---|---|---|---|---|
| label | fraction | split |  |  |  |  |  |
| TerraMind-L | 0.1 | test | 0.819 | 0.807 | -0.026 | 0.000 | 0.985 |
| bolivia | 0.761 | 0.751 | -0.085 | 0.043 | 0.986 |  |  |
| 1.0 | test | 0.820 | 0.814 | -0.014 | 0.001 | 0.992 |  |
| bolivia | 0.794 | 0.757 | -0.091 | -0.014 | 0.953 |  |  |
| DOFA-L | 0.1 | test | 0.802 | 0.791 | -0.032 | 0.011 | 0.986 |
| bolivia | 0.751 | 0.719 | -0.095 | 0.024 | 0.957 |  |  |
| 1.0 | test | 0.810 | 0.809 | -0.012 | 0.014 | 0.999 |  |
| bolivia | 0.791 | 0.786 | -0.023 | 0.019 | 0.994 |  |  |

|  |  | own_bands | six_bands | own_minus_six | lo | hi | p |
|---|---|---|---|---|---|---|---|
| label | split |  |  |  |  |  |  |
| TerraMind-L | test | 0.8181 | 0.8159 | 0.0022 | -0.0090 | 0.0135 | 0.664 |
| bolivia | 0.7815 | 0.6311 | 0.1504 | 0.0683 | 0.2653 | 0.000 |  |
| DOFA-L | test | 0.8100 | 0.8086 | 0.0014 | -0.0011 | 0.0043 | 0.305 |
| bolivia | 0.8079 | 0.7932 | 0.0146 | 0.0059 | 0.0330 | 0.000 |  |

| label | params_M | train_minutes | seconds_per_chip | peak_train_gpu_GB |
|---|---|---|---|---|
| Prithvi-300M | 319.337 | 17.219 | 0.172 | 9.470 |
| TerraMind-B | 99.930 | 6.123 | 0.094 | 3.983 |
| TerraMind-L | 320.850 | 9.914 | 0.145 | 10.092 |
| DOFA-B | 123.766 | 6.085 | 0.052 | 4.146 |
| DOFA-L | 352.602 | 8.508 | 0.075 | 10.030 |

## Step 12 · Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference

Prithvi-EO-2.0-600M-TL (ViT-H, about 630 M encoder parameters, pretrained with time and location embeddings; its runs
come from the Prithvi study with exactly this recipe and these label subsets) is the strongest Prithvi on the label-poor
end of step 5. Here every model, including the size-matched TerraMind-L and DOFA-L, is compared with it instead of with
Prithvi-300M: differences other − 600M-TL with the same two-level paired bootstrap.

![Against the largest Prithvi: Prithvi-EO-2.0-600M-TL as reference](/assets/portfolio/tutorials/foundation-models--flood-mapping-11.webp){: loading="lazy"}

| split | bolivia | test |
|---|---|---|
| DOFA-B | 0.0376 | -0.0152 |
| DOFA-L | 0.0404 | -0.0153 |
| Prithvi-300M | 0.0206 | -0.0018 |
| ResNet-50 (ImageNet) | 0.0156 | -0.0261 |
| SSL4EO ResNet-50 | 0.0303 | -0.0231 |
| Satlas Swin-B | -0.1152 | -0.0181 |
| TerraMind-B | 0.0309 | -0.0086 |
| TerraMind-L | 0.0440 | -0.0053 |
| U-Net (no pretraining) | 0.0314 | 0.0030 |

## Summary

* **Test chips (10 flood events).** Best: U-Net (no pretraining) (0.828); within 0.01 of it: U-Net (no pretraining), Prithvi-600M-TL, Prithvi-300M. Prithvi-300M 0.823. Reliably above Prithvi-300M: none; reliably below: DOFA-B, Satlas Swin-B, SSL4EO ResNet-50, ResNet-50 (ImageNet).
* **Bolivia (unseen flood event).** Best: DOFA-B (0.788); within 0.01 of it: DOFA-B, U-Net (no pretraining), TerraMind-B, SSL4EO ResNet-50. Prithvi-300M 0.771. Reliably above Prithvi-300M: none; reliably below: Satlas Swin-B.
* **10% of chips, test chips:** best Prithvi-600M-TL (0.826), Prithvi-300M 0.819, lowest ResNet-50 (ImageNet) (0.798).
* **10% of chips, bolivia:** best U-Net (no pretraining) (0.807), Prithvi-300M 0.759, lowest Satlas Swin-B (0.653).
* **25% of chips, test chips:** best Prithvi-600M-TL (0.825), Prithvi-300M 0.821, lowest ResNet-50 (ImageNet) (0.792).
* **25% of chips, bolivia:** best SSL4EO ResNet-50 (0.772), Prithvi-300M 0.767, lowest ResNet-50 (ImageNet) (0.718).
* **Bands (test):** own bands minus Prithvi's six: TerraMind-B +0.002 [-0.003, +0.007]; DOFA-B +0.005 [+0.001, +0.010]; Satlas Swin-B +0.005 [-0.005, +0.022]; SSL4EO ResNet-50 -0.007 [-0.025, +0.006].
* **Frozen encoders, all chips, test chips:** share of the fine-tuned score kept: Prithvi-300M 99%; TerraMind-B 99%; DOFA-B 99%; Satlas Swin-B 99%; SSL4EO ResNet-50 101%.
* **Frozen encoders, all chips, bolivia:** share of the fine-tuned score kept: Prithvi-300M 100%; TerraMind-B 102%; DOFA-B 99%; Satlas Swin-B 60%; SSL4EO ResNet-50 100%.
* **Radar, all chips, test chips:** best TerraMind-B, radar + optical (0.823); U-Net from scratch 0.653; VH threshold 0.524; best optical model 0.828.
* **Radar, all chips, bolivia:** best TerraMind-B, radar + optical (0.792); U-Net from scratch 0.622; VH threshold 0.531; best optical model 0.788.
* **Cost:** fastest to train U-Net (no pretraining) (5 min); Prithvi-300M 17 min.
* **Size-matched, all chips, test chips:** TerraMind-L 0.820 (-0.004 vs Prithvi-300M [-0.013, +0.004]); DOFA-L 0.810 (-0.013 vs Prithvi-300M [-0.024, -0.006]); Large − Base: TerraMind-L +0.003 [-0.004, +0.010]; DOFA-L -0.000 [-0.005, +0.004].
* **Size-matched, all chips, bolivia:** TerraMind-L 0.794 (+0.023 vs Prithvi-300M [-0.002, +0.068]); DOFA-L 0.791 (+0.020 vs Prithvi-300M [-0.008, +0.068]); Large − Base: TerraMind-L +0.013 [-0.007, +0.053]; DOFA-L +0.003 [-0.019, +0.027].
* **Against Prithvi-600M-TL, all chips, test chips:** reliably above: none; reliably below: DOFA-B, Satlas Swin-B, SSL4EO ResNet-50, ResNet-50 (ImageNet), DOFA-L.
* **Against Prithvi-600M-TL, all chips, bolivia:** reliably above: none; reliably below: Satlas Swin-B.

## Findings: size-matched models (Step 11)

1. **Making TerraMind or DOFA as large as Prithvi-300M does not change the picture.** No Large − Base difference is
   reliable at any label fraction or on either split; with all chips, test: TerraMind-L − B
   +0.003, DOFA-L − B -0.000.
2. **Against Prithvi-300M**, with all chips on the test chips TerraMind-L is level
   (-0.004 [-0.013, +0.004]) and DOFA-L is reliably
   below (-0.013 [-0.024, -0.006]), exactly like
   their Base versions. On the unseen Bolivia flood both Large models score about 0.02 higher than Prithvi
   (TerraMind-L 0.794, DOFA-L 0.791, Prithvi 0.771),
   but neither difference is reliable on 15 chips.
3. **Frozen Large encoders** keep 95%-100% of the fine-tuned score with all
   chips, as the Base models do: water is easy for every encoder.
4. **Bands matter for TerraMind-L on Bolivia.** With Prithvi's six bands instead of its 13, TerraMind-L's test score
   barely moves (+0.002), but on Bolivia it falls from 0.781 to 0.631
   (own − six +0.150 [+0.068, +0.265]; seed 0 only).
5. **Cost.** The Large models train in 10 (TerraMind-L) and 9 min (DOFA-L) against
   17 min for Prithvi-300M, with about the same peak GPU memory (≈10 GB).

<!-- findings600 -->
## Findings: Prithvi-EO-2.0-600M-TL as reference (Step 12)

1. **On floods the largest Prithvi is no better than Prithvi-300M.** With all chips it scores 0.825 on the
   test chips (0.823 for 300M) and 0.750 on Bolivia (0.771); none of the six
   600M-TL − 300M differences (3 label fractions × 2 splits) is reliable (largest: test at 10 %,
   +0.008). Its Bolivia seeds spread widely
   (0.750 ± 0.051 SD).
2. **Nothing reliably beats 600M-TL on the test chips.** DOFA-B, DOFA-L, ResNet-50 (ImageNet), SSL4EO ResNet-50, Satlas Swin-B are reliably below it at every label fraction
   (by 0.015-0.033); Prithvi-300M, TerraMind-B, TerraMind-L, U-Net (no pretraining) are level with it. The same models fall below Prithvi-300M, though against 300M
   DOFA-B and Satlas Swin-B are reliably below at only some fractions. Water is mapped equally
   well by both Prithvi sizes, TerraMind (either size) and a U-Net trained from scratch.
3. **On the unseen Bolivia flood** only 3 differences are reliable: with 10 % of the chips
   TerraMind-B (+0.031) and U-Net (no pretraining) (+0.053) are above 600M-TL, and Satlas
   Swin-B with all chips is below it (-0.115). With 15 chips these are fragile.
{% endraw %}

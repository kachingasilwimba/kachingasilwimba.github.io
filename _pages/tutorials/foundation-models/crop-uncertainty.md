---
layout: tutorial
title: "How sure is Prithvi about a crop map? Aleatoric and epistemic uncertainty from seed ensembles"
permalink: /geoai/foundation-models/crop-uncertainty/
description: "Ensemble the crop models' seeds, measure calibration and the two kinds of uncertainty from 5 % to 100 % of the labels, and look at rare crops."
track: foundation-models
number: 9
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/crop_uncertainty.ipynb
image: /assets/portfolio/tutorials/foundation-models--crop-uncertainty-01.webp
minutes: 10
level: "Advanced"
compute: "No new training; seed predictions: 1 GPU; notebook: CPU"
---
{% raw %}
> Ensemble the crop models' seeds, measure calibration and the two kinds of uncertainty from 5 % to 100 % of the labels, and look at rare crops.

| **Question** | How calibrated are the crop maps, and where does epistemic uncertainty come from? |
| **Data** | The crop comparison's three seeds per model and label fraction, on the 771 test chips |
| **Notebook** | [`notebooks/crop_uncertainty.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/crop_uncertainty.ipynb) |
| **Compute** | No new training; seed predictions: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## When can you trust a crop prediction?

Imagine a crop map with 100 pixels marked as maize, each with 80% confidence. If the model is well calibrated for this group, about 80 should actually be maize. To check calibration across a map, group pixels by how confident the model is in its top prediction. Compare each group’s mean confidence with its accuracy and average the absolute gaps, weighting each group by its size. This gives the **expected calibration error** (ECE).

On 771 test images, the Prithvi-300M ensemble produced these results.

| Share of training chips labelled | Calibration error | Pixels classified incorrectly |
|---|---:|---:|
| 5% | 7.31% | 36.78% |
| 100% | 1.51% | 30.03% |

**How can calibration error be 1.51% when almost a third of the pixels are wrong?** A model can correctly estimate how often it will make mistakes. Calibration measures how closely its confidence matches its success rate. A map user still needs to know where the errors occur.

## The question and the set-up

**Question.** The crop comparison scored every model by its mean IoU over 13 land-cover and crop classes. Here we ask
how well the models' class probabilities are calibrated, how their uncertainty splits into **aleatoric** uncertainty
(the data itself is ambiguous: mixed field edges, crops that look alike on three dates, label noise; more labels of the
same kind do not remove it) and **epistemic** uncertainty (what the model has not learned; more labels should reduce
it), whether uncertainty points at the wrong pixels, and whether epistemic uncertainty is larger for rare classes and
with fewer labels. This is the crop counterpart of [flood uncertainty](/geoai/foundation-models/flood-uncertainty/).

**Data.** HLS multi-temporal crop classification (three dates × six bands, 224 × 224 px chips at 30 m, US 2022 season,
13 classes); test = the official validation set, **771 chips**. There is no held-out region or season, so unlike the flood
study there is no out-of-distribution test; rare classes and small label fractions play that role.

**No new training.** Every grid point of the crop comparison (5 / 10 / 25 / 100 % of the training chips, seeds 0-2) is
used as a three-member **deep ensemble**. `crop_uq.py` reloads the three seeds side by side and predicts the test chips
exactly as the original evaluation did; each seed's predicted classes match those stored by its original run (0 pixels
differ in 47 of the 51 runs, including the Prithvi study's Prithvi-300M runs from TerraTorch 0.99.8; at most 3 of the
38.7 million test pixels in the other four, all Prithvi-600M-TL runs, bf16 rounding). Full 13-class probability
maps would take ~100 GB, so each chip is reduced on the GPU to the statistics below (maps are kept for 12 chips).

**Decomposition** (per pixel, entropies in bits, between 0 and log2 13 = 3.70). With <i>p<sub>s</sub></i> the 13 class probabilities of
seed <i>s</i> and <i>p̄</i> their mean: total <i>H(p̄)</i>; aleatoric <i>⅓Σ<sub>s</sub> H(p<sub>s</sub>)</i>; epistemic = total − aleatoric
(the mutual information, i.e. how much the seeds disagree).

**Caveats.** Three members give a rough (low) estimate of epistemic uncertainty. At 5-25 % each seed was trained on its
own random draw of chips (the Prithvi study's subsets, shared by every model), so there the disagreement includes the
choice of training data; at 100 % only the decoder's initialisation and the batch order differ. The models were trained
with class-weighted cross-entropy (the study's weights favour rare classes), which shifts probabilities towards rare
classes and so affects calibration.

**Scores.** *Calibration:* expected calibration error of the top-class confidence (ECE, 15 bins), negative log-likelihood
(NLL) and multi-class Brier score. *Error detection:* AUROC of each uncertainty for telling the ensemble's wrong pixels
from its right ones; share of wrong pixels among the 90 % / 80 % least uncertain pixels. *Intervals:* 95 % bootstrap over
test chips (2,000 resamples; paired when two models or two label fractions are compared).

**Models.** Prithvi-EO-2.0-300M (the study's runs), Prithvi-EO-2.0-600M-TL, TerraMind-1.0-large, DOFA-large at every
label fraction; Prithvi-300M with the dates encoded separately (as TerraMind and DOFA do) at 100 % only.

|  |  | mIoU_seed | mIoU_ens | ECE_seed | ECE_ens | NLL_ens | aleatoric_mean | epistemic_mean | epistemic_share | total_AUROC | epistemic_AUROC | error_rate | total_err_keep90 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fraction | label |  |  |  |  |  |  |  |  |  |  |  |  |
| 0.05 | Prithvi-300M | 0.4046 | 0.4406 | 0.1773 | 0.0731 | 1.2214 | 0.8432 | 0.2520 | 0.2301 | 0.7615 | 0.7147 | 0.3678 | 0.3316 |
| 0.10 | Prithvi-300M | 0.4322 | 0.4688 | 0.1247 | 0.0390 | 1.0399 | 1.0058 | 0.2047 | 0.1691 | 0.7695 | 0.7141 | 0.3451 | 0.3081 |
| 0.25 | Prithvi-300M | 0.4696 | 0.4976 | 0.0783 | 0.0211 | 0.9357 | 1.0707 | 0.1334 | 0.1108 | 0.7796 | 0.7156 | 0.3218 | 0.2842 |
| 1.00 | Prithvi-300M | 0.5080 | 0.5244 | 0.0465 | 0.0151 | 0.8690 | 1.0830 | 0.0800 | 0.0688 | 0.7886 | 0.7224 | 0.3003 | 0.2617 |
| 0.05 | Prithvi-600M-TL | 0.4291 | 0.4645 | 0.1641 | 0.0702 | 1.1229 | 0.8233 | 0.2278 | 0.2167 | 0.7700 | 0.7228 | 0.3460 | 0.3085 |
| 0.10 | Prithvi-600M-TL | 0.4602 | 0.4902 | 0.0969 | 0.0326 | 0.9569 | 1.0370 | 0.1472 | 0.1243 | 0.7768 | 0.7209 | 0.3233 | 0.2857 |
| 0.25 | Prithvi-600M-TL | 0.4949 | 0.5200 | 0.0836 | 0.0322 | 0.8862 | 0.9610 | 0.1257 | 0.1157 | 0.7901 | 0.7357 | 0.3013 | 0.2623 |
| 1.00 | Prithvi-600M-TL | 0.5221 | 0.5455 | 0.0551 | 0.0124 | 0.8355 | 1.0006 | 0.1091 | 0.0983 | 0.7940 | 0.7236 | 0.2846 | 0.2452 |
| 0.05 | TerraMind-L | 0.3829 | 0.4177 | 0.0782 | 0.0087 | 1.1527 | 1.5120 | 0.1781 | 0.1054 | 0.7428 | 0.6601 | 0.3933 | 0.3599 |
| 0.10 | TerraMind-L | 0.4147 | 0.4470 | 0.0947 | 0.0222 | 1.0629 | 1.2466 | 0.1627 | 0.1154 | 0.7595 | 0.6910 | 0.3650 | 0.3295 |
| 0.25 | TerraMind-L | 0.4586 | 0.4808 | 0.0681 | 0.0224 | 0.9728 | 1.1982 | 0.1036 | 0.0796 | 0.7747 | 0.7028 | 0.3387 | 0.3016 |
| 1.00 | TerraMind-L | 0.5019 | 0.5148 | 0.0559 | 0.0299 | 0.8943 | 1.0568 | 0.0633 | 0.0565 | 0.7879 | 0.7220 | 0.3097 | 0.2713 |
| 0.05 | DOFA-L | 0.3616 | 0.3987 | 0.1066 | 0.0138 | 1.1990 | 1.4541 | 0.2063 | 0.1242 | 0.7356 | 0.6637 | 0.4093 | 0.3768 |
| 0.10 | DOFA-L | 0.3996 | 0.4337 | 0.0991 | 0.0194 | 1.1013 | 1.2961 | 0.1785 | 0.1210 | 0.7508 | 0.6839 | 0.3777 | 0.3433 |
| 0.25 | DOFA-L | 0.4449 | 0.4723 | 0.0812 | 0.0225 | 0.9962 | 1.1707 | 0.1327 | 0.1018 | 0.7679 | 0.6984 | 0.3451 | 0.3089 |
| 1.00 | DOFA-L | 0.4915 | 0.5085 | 0.0706 | 0.0354 | 0.9181 | 1.0318 | 0.0864 | 0.0772 | 0.7856 | 0.7211 | 0.3156 | 0.2772 |
| Prithvi-300M (per date) | 0.5095 | 0.5244 | 0.0598 | 0.0299 | 0.8688 | 1.0096 | 0.0709 | 0.0657 | 0.7917 | 0.7289 | 0.3006 | 0.2617 |  |

## 1. What the uncertainty looks like

Three test chips with Prithvi-300M's ensemble (100 % of the training chips): the middle date in true colour, the label
(black = no label), the ensemble's class, and aleatoric and epistemic uncertainty (bits; note the different scales). The
chips shown are those, among the 12 whose maps were kept, with the highest, middle and lowest mean epistemic uncertainty.

![1. What the uncertainty looks like](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-01.webp){: loading="lazy"}

## 2. Calibration: is a 70 % sure class right 70 % of the time?

Reliability of the ensembles' top-class confidence with all training chips and with 5 %. Points below the diagonal are
over-confident.

![2. Calibration: is a 70 % sure class right 70 % of the time?](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-02.webp){: loading="lazy"}

## 3. How large are the two kinds of uncertainty, and how do they change with the number of labels?

Left: mean aleatoric and epistemic uncertainty per pixel at 100 % and 5 % of the training chips (epistemic share
printed). Right: mean epistemic uncertainty against the share of training chips.

![3. How large are the two kinds of uncertainty, and how do they change with the number of labels?](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-03.webp){: loading="lazy"}

## 4. Rare classes

For each of the 13 classes (pixels of that true class, Prithvi-300M ensemble, 100 % and 5 %): mean epistemic and
aleatoric uncertainty against the class's share of the training pixels, and the class IoU against its mean total
uncertainty.

![4. Rare classes](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-04.webp){: loading="lazy"}

|  |  | epi_vs_share | alea_vs_share | iou_vs_total |
|---|---|---|---|---|
| model | fraction |  |  |  |
| prithvi_eo_v2_300 | 1.00 | -0.20 | 0.34 | -0.52 |
| prithvi_eo_v2_600_tl | 1.00 | -0.35 | 0.19 | -0.77 |
| terramind_v1_large | 1.00 | -0.30 | 0.37 | -0.50 |
| dofa_large | 1.00 | -0.24 | 0.35 | -0.52 |
| prithvi_eo_v2_300 | 0.05 | -0.43 | 0.04 | -0.92 |
| prithvi_eo_v2_600_tl | 0.05 | -0.43 | -0.05 | -0.97 |
| terramind_v1_large | 0.05 | -0.27 | 0.12 | -0.79 |
| dofa_large | 0.05 | -0.37 | -0.09 | -0.94 |

## 5. Does uncertainty find the wrong pixels?

Left: AUROC of total, aleatoric and epistemic uncertainty for wrong pixels (100 % bars, 5 % diamonds). Right:
risk-coverage, the share of wrong pixels among those kept when the most uncertain (total) are set aside.

![5. Does uncertainty find the wrong pixels?](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-05.webp){: loading="lazy"}

## 6. The ensemble, and the models against Prithvi-300M

Left: what the three-seed ensemble gains over a single seed (mean IoU, points; NLL, %) at each label fraction. Right:
each model minus Prithvi-300M at every label fraction on mIoU, ECE, epistemic uncertainty and AUROC of total
uncertainty (paired bootstrap over chips; filled = interval excludes zero).

![6. The ensemble, and the models against Prithvi-300M](/assets/portfolio/tutorials/foundation-models--crop-uncertainty-06.webp){: loading="lazy"}

## Findings

1. **Crop maps are far less certain than flood maps, and their uncertainty finds errors less well.** With all labels
   about 28-32 % of test pixels are wrong and the mean
   aleatoric uncertainty is about 1 bit (of at most 3.7); the AUROC of total uncertainty for wrong pixels is
   0.786-0.794, against 0.943-0.953 on floods.
   Setting aside Prithvi-300M's 10 % most uncertain pixels lowers its error rate only from 30.0 % to
   26.2 %: many crop errors are not marked as unusually uncertain.
2. **Epistemic uncertainty is a larger share than for floods and falls with labels.** It is
   5.7-9.8 % of the total with all labels (floods: 2-4 %) and
   10.5-23.0 % with 5 %; every model's mean epistemic uncertainty is
   2.1-3.2 times larger at 5 % than at 100 % (all reliable).
3. **Calibration depends on the number of labels, and the ranking flips.** With 5 % of the labels both Prithvi models
   are over-confident in every confidence bin (ensemble ECE 0.073 and 0.070;
   a single Prithvi-300M seed 0.177), while TerraMind-L (0.009) and DOFA-L
   (0.014) are close to calibrated, reliably better at 5 % and 10 %. With all labels Prithvi-300M is
   the best calibrated (0.015; TerraMind-L 0.030, DOFA-L 0.035,
   both reliably worse). Encoding the dates separately leaves Prithvi's mIoU unchanged but doubles its calibration error
   (0.030, reliable): joint space-time attention helps calibration, not accuracy.
4. **With few labels, Prithvi's members are sure but disagree.** At 5 % Prithvi-300M has much lower aleatoric
   (0.84 bits) and higher epistemic (0.25) uncertainty than
   TerraMind-L (1.51 / 0.18); as labels grow, Prithvi's
   aleatoric uncertainty rises and TerraMind-L's and DOFA-L's fall. A single fine-tuned Prithvi with few labels is
   therefore over-confident; averaging three seeds removes more than half of its calibration error
   (0.177 to 0.073) but leaves it worse calibrated than TerraMind-L.
5. **The ensemble pays off more on crops than on floods.** Mean IoU of the three-seed ensemble exceeds the single-seed
   mean by 3.5-3.7 points at 5 % and 1.3-2.3 at 100 % (floods: 0.2-0.5 points
   with all chips); Prithvi-300M's NLL drops 26 % at 5 %.
6. **Prithvi's uncertainty finds errors better than TerraMind-L's and DOFA-L's.** Its AUROC is reliably higher than
   both at 5-25 % of the labels; with all labels it is level with TerraMind-L (-0.001) and still above DOFA-L
   (+0.003). Prithvi-600M-TL is reliably best at every fraction.
7. **Rare crops carry the most epistemic uncertainty when labels are scarce.** With 5 % of the labels, cotton
   (0.43 bits) and sorghum (0.38), about 2 % of
   the training pixels each, are more uncertain than every class above 8 % (0.18-0.26);
   open water, also rare but spectrally distinct, is the least uncertain at every fraction. Across the 13 classes,
   epistemic uncertainty and training share correlate only weakly (Spearman -0.43 to
   -0.27 at 5 %, -0.35 to -0.20 at 100 %), but a
   class's mean uncertainty predicts its IoU well (Spearman -0.97 to -0.79
   at 5 %).
8. **Chips: total uncertainty tracks errors, epistemic less so.** Across the 771 chips, mean total uncertainty and the
   share of wrong pixels have a Spearman correlation of 0.83-0.92;
   epistemic alone 0.47-0.72.
{% endraw %}

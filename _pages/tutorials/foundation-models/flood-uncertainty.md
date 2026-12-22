---
layout: tutorial
title: "How sure is Prithvi about a flood map? Aleatoric and epistemic uncertainty from seed ensembles"
permalink: /geoai/foundation-models/flood-uncertainty/
description: "Use the three seeds of every flood model as a deep ensemble, split each pixel's uncertainty into aleatoric and epistemic parts, and test calibration, error detection and the unseen Bolivia flood."
track: foundation-models
number: 8
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/flood_uncertainty.ipynb
image: /assets/portfolio/tutorials/foundation-models--flood-uncertainty-01.webp
minutes: 9
level: "Advanced"
compute: "No new training; seed predictions: 1 GPU; notebook: CPU"
---
{% raw %}
> Use the three seeds of every flood model as a deep ensemble, split each pixel's uncertainty into aleatoric and epistemic parts, and test calibration, error detection and the unseen Bolivia flood.

| **Question** | How sure is each model about its flood map, and does its uncertainty point at the wrong pixels? |
| **Data** | The flood comparison's three fine-tuned seeds per model and training fraction, on the test chips and Bolivia |
| **Notebook** | [`notebooks/flood_uncertainty.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/flood_uncertainty.ipynb) |
| **Compute** | No new training; seed predictions: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** The flood comparison scored every model by its water IoU. A map used in an emergency also needs to say
*where it may be wrong*. We ask (1) how well each model's water probabilities are calibrated, (2) how its uncertainty
splits into **aleatoric** uncertainty (noise in the data itself: mixed pixels at shorelines, cloud shadow, flooded
vegetation, label errors; more training data does not remove it) and **epistemic** uncertainty (what the model has not
learned; more or more varied training data should reduce it), (3) whether uncertainty points at the wrong pixels, and
(4) whether epistemic uncertainty rises on a flood the model has never seen (Bolivia).

**No new training.** Every grid point of the flood comparison (10 %, 25 % and 100 % of the 252 training chips) was
fine-tuned with three seeds. These three runs are used as a **deep ensemble** (Lakshminarayanan et al., 2017).
`flood_ens_predict.py` reloaded each seed's best checkpoint and predicted the validation, test and Bolivia chips exactly
as the original evaluation did (nine overlapping 224 px windows, softmax averaged); its 0.5-thresholded maps match the
stored confusion matrices of every run (0 pixels differ).

**Decomposition** (per pixel, entropies in bits, each between 0 and 1). With <i>p<sub>s</sub></i> the water probability of seed <i>s</i> and
<i>p̄ = ⅓Σ<sub>s</sub> p<sub>s</sub></i> the ensemble prediction:

| Uncertainty | formula | meaning |
|---|---|---|
| total | <i>H(p̄)</i> | how unsure the ensemble's map is |
| aleatoric | <i>⅓Σ<sub>s</sub> H(p<sub>s</sub>)</i> | the uncertainty each member already expresses |
| epistemic | <i>H(p̄) - ⅓Σ<sub>s</sub> H(p<sub>s</sub>)</i> | the mutual information: how much the members disagree |

**Caveats.** Three members give a rough estimate of epistemic uncertainty (it is a lower bound on the disagreement of a
larger ensemble). At 10 % and 25 % each seed was also trained on its own random draw of chips, so there the
disagreement includes the choice of training data (as in bagging); at 100 % only initialisation of the decoder and the
order of batches differ. Probabilities were stored as float16, so a pixel's entropy cannot fall below ~0.006 bits unless
<i>p</i> is exactly 0 or 1.

**Scores** (pixels with label −1 are ignored, as in the IoU). *Calibration:* expected calibration error (ECE, 15 equal
bins of <i>p̄</i>; the mean gap between predicted water probability and observed water frequency), negative
log-likelihood (NLL) and Brier score. *Error detection:* AUROC of each uncertainty measure for telling the ensemble's
wrong pixels from its right ones, and the water IoU over the 90 % / 95 % of pixels with the lowest uncertainty.
*Intervals:* 95 % bootstrap over chips (2,000 resamples; paired, same chips, when two models are compared; 500 when
Bolivia's 15 chips are compared with the 90 test chips).

**Models.** The size-matched set of the comparison (Prithvi-EO-2.0-300M, TerraMind-1.0-large, DOFA-large), the
second Prithvi reference (600M-TL) and the best model on floods, a U-Net trained from scratch; the Base-size models,
Satlas, SSL4EO and ResNet-50 are in the tables and the last comparison figure.

## 1. What the uncertainty looks like

Two chips: the test chip and the Bolivia chip on which Prithvi-300M's ensemble (100 % of the training chips) is most
uncertain on average among chips with at least 5 % water. Columns: true-colour image, label (grey = ignored), the
ensemble's water probability, aleatoric and epistemic uncertainty (bits; note the different colour scales).

![1. What the uncertainty looks like](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-01.webp){: loading="lazy"}

## 2. Calibration: does a predicted 70 % chance of water mean water 70 % of the time?

Reliability diagrams of the ensembles (100 % of the training chips). Each point is one of 15 probability bins; points on
the diagonal are perfectly calibrated. Most pixels fall into the outermost bins (sure water, sure land), so the ECE is
dominated by them; the middle bins show how the models behave where they are unsure.

![2. Calibration: does a predicted 70 % chance of water mean water 70 % of the time?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-02.webp){: loading="lazy"}

## 3. How large are the two kinds of uncertainty?

Mean aleatoric and epistemic uncertainty per pixel (100 % of the training chips), on the test chips and on Bolivia,
for every model; the share of the total that is epistemic is printed on each bar.

![3. How large are the two kinds of uncertainty?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-03.webp){: loading="lazy"}

## 4. Does epistemic uncertainty fall with more training data, and rise on an unseen flood?

Epistemic uncertainty should be largest with few training chips and on Bolivia, a flood event held out of all splits.
Left: mean epistemic uncertainty against the share of training chips. Right: Bolivia minus test, with 95 % intervals
(bootstrap over chips of both sets); an interval right of zero means more epistemic uncertainty on the unseen event.

![4. Does epistemic uncertainty fall with more training data, and rise on an unseen flood?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-04.webp){: loading="lazy"}

## 5. Does uncertainty find the wrong pixels?

**A blank test chip.** The Sentinel-2 image of test chip `Paraguay_34417` has no data at all (all 13 bands are 0), yet
its label marks 50,026 water pixels (drawn from the radar image). Every model sees an empty input and says "no water"
with near-certainty, so the chip adds about 50,000 confidently wrong pixels to every model's test score (it lowers every
model's test water IoU by about 0.015, the same for all, so the original comparison is unaffected). An uncertainty
estimate from seed disagreement cannot flag missing input: all seeds agree on it. Because a few models happen to be
less sure on this empty input, it shifts the error-detection scores, so this section uses the test chips **without**
it (89 chips); `summary.csv` has both.

Left: AUROC of total, aleatoric and epistemic uncertainty for separating the ensemble's wrong pixels from its right
ones (0.5 = chance). Right: risk-coverage curves: the share of wrong pixels among those kept when the most uncertain
ones (by total uncertainty) are set aside for a person to check.

![5. Does uncertainty find the wrong pixels?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-05.webp){: loading="lazy"}

## 6. What does the ensemble itself buy, and how do the models compare with Prithvi-300M?

Left: the gain of the three-seed ensemble over a single seed (mean of the three) in water IoU, NLL and ECE, test chips,
100 %. Right: every model minus Prithvi-300M on the ensemble's ECE, mean epistemic uncertainty and the AUROC of total
uncertainty (test chips without the blank chip, and Bolivia; 100 %), with paired 95 % bootstrap intervals (filled =
excludes zero).

![6. What does the ensemble itself buy, and how do the models compare with Prithvi-300M?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-06.webp){: loading="lazy"}

## 7. Chips: are the uncertain chips the bad ones?

Each point is one test or Bolivia chip (Prithvi-300M, 100 %): mean epistemic uncertainty against the share of the
ensemble's wrong pixels. The table gives Spearman correlations of each uncertainty measure with the chip error rate for
the main models (all test chips).

![7. Chips: are the uncertain chips the bad ones?](/assets/portfolio/tutorials/foundation-models--flood-uncertainty-07.webp){: loading="lazy"}

|  | measure | aleatoric | epistemic | total |
|---|---|---|---|---|
| key | split |  |  |  |
| dofa_large | bolivia | 0.95 | 0.88 | 0.95 |
| test | 0.88 | 0.84 | 0.88 |  |
| prithvi_eo_v2_300 | bolivia | 0.91 | 0.95 | 0.91 |
| test | 0.91 | 0.83 | 0.91 |  |
| prithvi_eo_v2_600_tl | bolivia | 0.91 | 0.91 | 0.92 |
| test | 0.89 | 0.83 | 0.89 |  |
| terramind_v1_large | bolivia | 0.95 | 0.98 | 0.95 |
| test | 0.94 | 0.83 | 0.94 |  |
| unet_scratch | bolivia | 0.90 | 0.88 | 0.90 |
| test | 0.78 | 0.73 | 0.78 |  |

## Findings

1. **Every model is well calibrated on the test events and worse on the unseen one.** The three-seed ensembles'
   calibration error (ECE) on the test chips is 0.005–0.008 (Prithvi-300M 0.005);
   on Bolivia it is 0.010–0.048 (Prithvi-300M 0.023). On Bolivia 7 of the 10
   models (all but ResNet-50 (ImageNet), SSL4EO ResNet-50 and U-Net) under-predict water in **every** probability bin: the error is a bias, not
   scatter, and averaging seeds cannot remove it. TerraMind-L (-0.008) and DOFA-L (-0.013)
   are reliably better calibrated than Prithvi-300M there.
2. **Most of the uncertainty is aleatoric.** With all training chips, epistemic uncertainty (seed disagreement) is only
   2.0–3.7 % of the total on the test chips; the rest sits on water edges, mixed
   pixels and cloud borders (Figure U1), which more training of the same kind would not remove. With 10 % of the chips
   the epistemic share is 8.8–14.2 %, and every model's mean epistemic uncertainty on
   the test chips is more than twice as large at 10 % as at 100 % (Prithvi-300M 0.0068
   vs 0.0017 bits). (At 10 % and 25 % the seeds also drew different chips.)
3. **Epistemic uncertainty rises on the unseen flood.** With all chips every model's mean epistemic uncertainty is
   higher on Bolivia than on the test chips, reliably for 9 of 10 (not for SSL4EO ResNet-50); Prithvi-300M goes
   from 0.0017 to 0.0044 bits. The rise is small in absolute
   terms, so seed disagreement signals "new conditions" only weakly.
4. **Uncertainty finds the wrong pixels; here pretraining matters even where it did not for accuracy.** The AUROC of total
   uncertainty for wrong pixels is 0.923–0.959 on the test chips (Prithvi-300M
   0.953; no model reliably higher); setting aside Prithvi-300M's 10 % most uncertain pixels cuts the share of
   wrong pixels from 2.1 % to 0.32 %. On Bolivia TerraMind-L's uncertainty separates errors
   better than Prithvi's (+0.012, reliable). The U-Net trained from scratch, which has the best test water IoU
   (0.833), has the least useful uncertainty: AUROC -0.030 (test) and
   -0.021 (Bolivia) below Prithvi-300M, both reliable, and the highest aleatoric uncertainty.
5. **The ensemble itself is a small gain with all chips, a larger one with few.** Water IoU of the three-seed ensemble
   exceeds the single-seed mean by 0.002–0.005 at 100 % and by 0.008–0.016
   at 10 %; NLL improves by 3–8 % and 10–18 %.
6. **Prithvi-600M-TL is less settled than 300M.** Its seeds disagree more (epistemic +0.0005 bits on test,
   +0.0037 on Bolivia, both reliable) and it is worse calibrated on Bolivia (+0.004 ECE).
7. **One test chip has no optical data.** `Paraguay_34417`'s Sentinel-2 image is empty (all bands 0) while its label
   marks 50,026 water pixels. Every model predicts "no water" there with almost no uncertainty: seed disagreement cannot
   flag missing input. The chip lowers every model's test water IoU by 0.015–0.016 (same for
   all, so the earlier comparisons stand) and distorts error-detection scores (with it, TerraMind-L's test AUROC looked
   higher than Prithvi-300M's; without it, lower), so Section 5 leaves it out. A real map product should check input validity separately.
8. **Uncertain chips are the bad chips.** Across chips, mean total uncertainty and the share of wrong pixels have a
   Spearman correlation of 0.78–0.96 (10 models, test and Bolivia, 100 %).
{% endraw %}

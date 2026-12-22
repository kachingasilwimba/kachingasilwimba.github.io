---
layout: tutorial
title: "How sure is Prithvi about a landslide map? Aleatoric and epistemic uncertainty from seed ensembles"
permalink: /geoai/foundation-models/landslide-uncertainty/
description: "Read back every landslide run's probabilities as seed ensembles, for the four foundation models and two baselines, and test uncertainty per pixel and per landslide."
track: foundation-models
number: 10
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/landslide_uncertainty.ipynb
image: /assets/portfolio/tutorials/foundation-models--landslide-uncertainty-01.webp
minutes: 9
level: "Advanced"
compute: "No new training: saved probabilities; CPU only"
---
{% raw %}
> Read back every landslide run's probabilities as seed ensembles, for the four foundation models and two baselines, and test uncertainty per pixel and per landslide.

| **Question** | Are the landslide probabilities calibrated, and are the landslides a model misses marked as uncertain? |
| **Data** | The landslide comparison's saved test probabilities: three seeds per model and label fraction, 2,074 test landslides |
| **Notebook** | [`notebooks/landslide_uncertainty.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/landslide_uncertainty.ipynb) |
| **Compute** | No new training: saved probabilities; CPU only |
| **Level** | Advanced |

## The question and the set-up

**Question.** The landslide comparison scored every model by its landslide IoU. Here we ask what the models' landslide
probabilities are worth beyond the 0.5 threshold:
- Are the probabilities **calibrated**: does a pixel given 30 % turn out to be a landslide 30 % of the time?
- How does the uncertainty split into **aleatoric** and **epistemic** parts?
  - Aleatoric: the data itself is ambiguous, for example a landslide edge, a fresh scar that looks like bare soil or a
    road, or a label that is uncertain. More labels of the same kind do not remove it.
  - Epistemic: what the model has not learned. More labels should reduce it.
- Does uncertainty point at the wrong pixels, and at the **landslides the model misses**?
- How does all this change with fewer labels?

This is the landslide counterpart of [flood uncertainty](/geoai/foundation-models/flood-uncertainty/) and [crop uncertainty](/geoai/foundation-models/crop-uncertainty/).

**Data.** Landslide4Sense: 800 test tiles of 128 × 128 Sentinel-2 pixels (10 m). Landslides cover 1.9 % of the test
pixels and appear in 536 tiles; there are 2,074 separate landslides (8-connected, as in the Prithvi study).

**No new training.** Every landslide run saved its landslide probabilities for the test tiles on the 128 px scoring
grid. The three seeds (0–2) of each grid point (5 / 10 / 25 / 100 % of the training tiles) are read back and used as a
three-member **deep ensemble**. Check: thresholding each seed's saved probabilities at 0.5 reproduces the confusion
matrices its run stored. At most 2.5 in 100,000 pixels differ, because the probabilities were saved as float16 and a
few land exactly on 0.5.

**Decomposition** (per pixel, entropies in bits, between 0 and 1). With <i>p<sub>s</sub></i> the landslide probability of seed <i>s</i> and
<i>p̄</i> their mean:
- total = <i>H(p̄)</i>
- aleatoric = <i>⅓Σ<sub>s</sub> H(p<sub>s</sub>)</i>
- epistemic = total − aleatoric: the mutual information, i.e. how much the seeds disagree.

**Caveats.**
- Three members give a rough, low estimate of epistemic uncertainty.
- At 5–25 % each seed was trained on its own random draw of tiles (the study's subsets, shared by every model), so
  there the disagreement includes the choice of training data. At 100 % only the decoder's initialisation and the batch
  order differ.
- All models were trained with **focal loss**, which down-weights pixels the model already gets right. It is known to
  pull probabilities away from 0 and 1, so we expect *under-confident* probabilities and a large aleatoric part (Section 2).

**Scores.**
- *Calibration:* expected calibration error of the landslide probability (ECE, 15 bins), negative log-likelihood (NLL)
  and Brier score.
- *Error detection:* AUROC of each uncertainty for telling the ensemble's wrong pixels from its right ones, and the share
  of all wrong pixels among the 5 % most uncertain.
- *Landslides as objects:* the share of landslides that the ensemble touches with at least one pixel, and the mean
  uncertainty over each landslide.
- *Intervals:* 95 % bootstrap over test tiles (2,000 resamples; paired when two models, two label fractions, or ensemble
  and single seed are compared).

**Models.**
- Foundation models: Prithvi-EO-2.0-300M (the study's runs), Prithvi-EO-2.0-600M-TL, TerraMind-1.0-large and DOFA-large.
- The study's two baselines: ResNet-50 (ImageNet) + UperNet and a U-Net trained from scratch. In the study the U-Net
  matched Prithvi's IoU.

## 1. What the uncertainty looks like

Three test tiles, Prithvi-300M's ensemble with all training tiles. The tiles are chosen by a fixed rule: among tiles with
2–10 % landslide, those at the 25th, 50th and 75th percentile of the ensemble's IoU on the tile. Columns:
- the false-colour image (SWIR 2, NIR, red)
- the ensemble's map at 0.5: black = found, red = false alarm, blue = missed
- the ensemble's landslide probability
- aleatoric uncertainty
- epistemic uncertainty

Uncertainty sits on landslide edges and on bright bare ground. Most of it is aleatoric: the members agree that these
pixels are unclear.

![1. What the uncertainty looks like](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-01.webp){: loading="lazy"}

## 2. Calibration: is a 30 % landslide pixel a landslide 30 % of the time?

Reliability of the ensembles' landslide probability with all training tiles and with 5 %. The x axis is the mean
probability in each of 15 equal bins; the y axis is the share of those pixels that are landslides. Points below the
diagonal mean the model says "landslide" too readily.

The lowest bin (p < 0.067) holds 70–90 % of all pixels: almost all background. It sits at about 0.05 while its true
landslide rate is about 0.001. At the top end the true rate is higher than p. This S-shape is **under-confidence**:
probabilities are pulled towards 0.5 at both ends, as focal loss does. All three seeds share it, so averaging them does
not remove it (panel c: the ensemble's ECE is no lower than a single seed's).

![2. Calibration: is a 30 % landslide pixel a landslide 30 % of the time?](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-02.webp){: loading="lazy"}

## 3. How large are the two kinds of uncertainty, and how do they change with the number of labels?

- (a) Mean aleatoric and epistemic uncertainty per pixel, with 100 % and 5 % of the training tiles; the epistemic share
  is printed.
- (b) Mean epistemic uncertainty against the share of training tiles.
- (c) Mean aleatoric uncertainty against the share of training tiles.

Epistemic uncertainty is a small part of the total, 1–8 %. Aleatoric uncertainty *rises* with more labels, the same
pattern as the rising calibration error in Figure LU2c.

![3. How large are the two kinds of uncertainty, and how do they change with the number of labels?](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-03.webp){: loading="lazy"}

## 4. Does uncertainty find the wrong pixels?

- (a) AUROC of total, aleatoric and epistemic uncertainty for telling the ensemble's wrong pixels from its right ones:
  bars with 100 % of the training tiles, diamonds with 5 %.
- (b) Share of all wrong pixels caught when the most uncertain pixels (total uncertainty) are flagged for review.

Wrong pixels are rare (1.3–1.7 % of all pixels) and almost all lie on or near landslides, so ranking pixels by
uncertainty finds them well.

![4. Does uncertainty find the wrong pixels?](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-04.webp){: loading="lazy"}

## 5. Landslides as objects: are the missed ones marked as uncertain?

Pixel errors concentrate where the model is unsure, but what matters in practice is whether whole landslides go
unnoticed. Each of the 2,074 test landslides is classed by size, using the study's classes (10 m pixels, 1 ha = 100 px).
Ensembles with all training tiles:
- (a) Share of landslides that the ensemble touches with at least one pixel.
- (b) Prithvi-300M: mean total uncertainty over a landslide's pixels, for found and missed landslides. The dashed line is
  the mean over the ensemble's right pixels, which are almost all background.
- (c) Share of landslides found by one or two of the three seeds, but not all three. This is the seeds' disagreement at
  the level of objects.

![5. Landslides as objects: are the missed ones marked as uncertain?](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-05.webp){: loading="lazy"}

## 6. The ensemble, and the models against Prithvi-300M

- (a) What the three-seed ensemble gains over a single seed in landslide IoU (points), at each label fraction. Open
  markers: the interval includes zero.
- (b) Each model minus Prithvi-300M at every label fraction on landslide IoU, ECE, mean epistemic uncertainty and AUROC of
  total uncertainty (paired bootstrap over tiles; filled = the interval excludes zero).

![6. The ensemble, and the models against Prithvi-300M](/assets/portfolio/tutorials/foundation-models--landslide-uncertainty-06.webp){: loading="lazy"}

## Findings

1. **Every model's landslide probabilities are under-confident, in the same way for every seed.** Background pixels
   get probabilities of about 0.05-0.06 in the lowest bin, where the true landslide
   rate is at most 0.1 %, and the reliability curves bend away from the diagonal at both
   ends. This is the signature of focal loss. Because all three seeds share it, averaging them leaves calibration
   unchanged: the ensemble's ECE is within 0.003 of a single seed's at every grid point. More labels make it worse:
   from 5 % to 100 % of the training tiles, ECE and mean aleatoric uncertainty rise reliably for all six models
   (Prithvi-300M ECE 0.037 to 0.062). The absolute aleatoric numbers
   (about 0.34-0.39 bits per pixel with all labels, while only
   1.3-1.6 % of pixels are wrong) mostly reflect the training loss, not the data.
2. **Epistemic uncertainty is small.** It is 0.8-3.1 % of the
   total with all labels and 3.2-7.8 % with 5 % (crops 6-23 %),
   and falls reliably with more labels for five of the six models. Prithvi-600M-TL is the exception: its seeds disagree
   more with all labels than with 5 %.
3. **Uncertainty finds the wrong pixels.** AUROC of total uncertainty for wrong pixels is
   0.945-0.979 with all labels. The 5 % most uncertain pixels hold
   76.3-84.4 % of all wrong pixels, so a reviewer who checks
   one pixel in twenty sees about four in five errors. Prithvi-300M has the lowest AUROC of the six
   (0.945; others 0.969-0.979), but the difference is reliable
   only against Prithvi-600M-TL (+0.034).
4. **Missed landslides are not flagged.** Taking each of the 2,074 test landslides as one object, the landslides an
   ensemble misses carry *less* uncertainty than the ones it finds: the AUROC of mean total uncertainty for "missed" is
   0.09-0.23 at every grid point, far below 0.5, and epistemic
   uncertainty alone does no better than chance (0.14-0.53). For
   Prithvi-300M with all labels, missed landslides average 0.66 bits, found ones 0.89,
   and right pixels 0.35. Uncertainty marks the edges of landslides the model sees, not
   landslides it does not see. Small landslides (< 0.1 ha) are mostly missed (2.3-19.1 %
   found, TerraMind-L best). The seeds disagree on 14.8-28.3 % of
   the landslides (found by one or two of the three): far more than the small pixel-level epistemic share suggests.
   False alarms are somewhat more uncertain than true detections (AUROC 0.62-0.78),
   but epistemic uncertainty alone does not separate them (0.43-0.64).
5. **The ensemble improves landslide IoU.** With all labels, the three-seed ensemble beats the single-seed mean by
   0.9-5.1 points for every model (reliable). The largest
   gain is Prithvi-600M-TL (39.1 to 44.2); Prithvi-300M gains
   1.6. The exception is DOFA-L at 5 % (-1.1).
6. **TerraMind-L's ensemble has the highest landslide IoU at every label fraction** (0.390 at 5 %,
   0.454 at 100 %). It is reliably above Prithvi-300M at 5 % and 10 %, not at 25 % or 100 %. As
   ensembles, the U-Net from scratch (0.444) and Prithvi-300M (0.425) remain
   level with all labels.
7. **Tiles:** the mean total uncertainty of a tile and its share of wrong pixels have a Spearman correlation of
   0.46-0.85.

**What follows for using these maps.** Uncertainty from these models is useful for pointing a reviewer at doubtful
*pixels* (edges, bright bare ground), but not for finding landslides the model missed, and the probabilities should be
recalibrated (e.g. temperature scaling on the validation tiles) before being read as probabilities.
{% endraw %}

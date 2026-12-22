---
layout: tutorial
title: "How sure can we be that a forest patch was damaged? Uncertainty of storm-damage probes on frozen embeddings"
permalink: /geoai/foundation-models/storm-uncertainty/
description: "Turn each encoder's change signal into a damage probability with bootstrap probe ensembles, within a storm and transferred to an unseen one."
track: foundation-models
number: 11
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_uncertainty.ipynb
image: /assets/portfolio/tutorials/foundation-models--storm-uncertainty-01.webp
minutes: 7
level: "Advanced"
compute: "Probe ensembles: CPU only"
---
{% raw %}
> Turn each encoder's change signal into a damage probability with bootstrap probe ensembles, within a storm and transferred to an unseen one.

| **Question** | Can frozen-encoder change signals give trustworthy damage probabilities, and do they warn on an unseen storm? |
| **Data** | Each encoder's per-patch storm change, with the US Forest Service damage survey for Ida, Laura and Michael |
| **Notebook** | [`notebooks/storm_uncertainty.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_uncertainty.ipynb) |
| **Compute** | Probe ensembles: CPU only |
| **Level** | Advanced |

## The question and the set-up

**Question.** The storm comparison measured how much each frozen encoder's embedding of a 480 m patch changes across a
hurricane. The encoders were never trained on damage, so their signal has no probability and no uncertainty attached.
Here we turn each encoder's signal into a **probability of forest damage** and ask how much to trust it:
- Are the probabilities **calibrated**?
- How does their uncertainty split into **aleatoric** and **epistemic** parts?
  - Aleatoric: damaged and undamaged forest give the same signal, for example light damage, harvest or seasonal change.
  - Epistemic: the probes disagree because the training patches do not pin the relation down.
- Does epistemic uncertainty rise for an **unseen storm**?
- Which encoder gives the most useful probabilities?

**Labels.** The US Forest Service aerial damage survey of the storm year (Region 8). The patches are exactly those of the
geospatial notebook's survey test:
- forest only (USFS tree cover ≥ 50 %)
- *damaged*: in a mapped damage polygon
- *undamaged*: surveyed, with no damage polygon
- unsurveyed patches are left out.

Damage is rare: 2,058 of 174,842 forest patches for Ida (1.2 %), 5,108 of 72,909 for Laura (7.0 %) and 556 of 115,765
for Michael (0.5 %).

**Probe.** For one encoder at a time, a logistic regression on cubic splines of its three per-patch numbers:
- the storm-year change (cosine distance, pre to post)
- the baseline-year change
- the storm effect

These are exactly the numbers the storm comparison tested; per-patch token vectors were not kept. The probabilities are
not re-weighted, so they keep the survey's base rate.

**Ensemble.** 10 probes, each fitted on a bootstrap resample of 20 km blocks of ground. Resampling blocks rather than
patches respects spatial dependence; the blocks are those of the geospatial notebooks. Per patch, with <i>p<sub>m</sub></i> the members'
probabilities and <i>p̄</i> their mean (bits, 0 to 1): total <i>H(p̄)</i>, aleatoric <i>1/10 Σ<sub>m</sub> H(p<sub>m</sub>)</i>, epistemic
= total − aleatoric.

**Two settings.**
- **Within a storm:** 5 spatial folds of 20 km blocks. Every patch is predicted by probes that never saw its block.
- **Transfer:** probes fitted on the two *other* storms are applied to the third. This is an unseen storm, the
  storm-scale counterpart of the Bolivia test for floods.

**Encoders.** The four of the storm comparison: Prithvi-EO-2.0-300M-TL (the study's embeddings), Prithvi-EO-2.0-600M-TL,
TerraMind-1.0-large and DOFA-large.

**Statistics.** 95 % block bootstrap intervals over 20 km blocks (300 resamples), paired between encoders and between
the two settings.

**Caveats.** The survey maps damage polygons from the air: it misses light or scattered damage and is coarse at the
edges, so some "undamaged" patches are damaged, which counts against every encoder. The probe sees only three numbers
per patch: it measures how usable each encoder's change signal is, not everything the embeddings hold.

## 1. What the probabilities and uncertainties look like on the map

Laura, the storm with the most surveyed damage, with the Prithvi-300M-TL probe ensemble predicting within the storm.
Panels:
- the survey (red = damaged)
- the probe's damage probability
- aleatoric uncertainty
- epistemic uncertainty

Each dot is a surveyed 480 m forest patch (tree cover ≥ 50 %).

![1. What the probabilities and uncertainties look like on the map](/assets/portfolio/tutorials/foundation-models--storm-uncertainty-01.webp){: loading="lazy"}

## 2. How good and how calibrated are the damage probabilities?

- (a) AUROC for damaged patches by encoder and storm: within the storm (bars) and transferred from the two other storms
  (diamonds).
- (b) Reliability within each storm, for all encoders: 10 bins with equal numbers of patches, so that the rare high
  probabilities still get a bin.
- (c) The same after transfer.

Points above the diagonal mean the probe under-states damage.

![2. How good and how calibrated are the damage probabilities?](/assets/portfolio/tutorials/foundation-models--storm-uncertainty-02.webp){: loading="lazy"}

## 3. How large are the two kinds of uncertainty, and does an unseen storm raise the epistemic part?

- (a) Mean aleatoric and epistemic uncertainty per patch, by encoder and storm, within the storm.
- (b) The same after transfer from the two other storms.
- (c) Epistemic uncertainty after transfer minus within, with paired block-bootstrap intervals (filled = the interval
  excludes zero).

![3. How large are the two kinds of uncertainty, and does an unseen storm raise the epistemic part?](/assets/portfolio/tutorials/foundation-models--storm-uncertainty-03.webp){: loading="lazy"}

## 4. Where is the uncertainty?

Within each storm, Prithvi-300M-TL's probe ensemble, by distance from the storm track (top) and tree-cover class
(bottom). Distance is used rather than gust because the gust analysis covers each storm's state only, and all of
Michael's mapped damage lies in Georgia, outside it. For each class the panels show:
- the share of patches that are damaged (bars)
- the mean predicted probability (line)
- mean aleatoric and epistemic uncertainty

Damage concentrates near the track, and that is where the probes are least sure.

![4. Where is the uncertainty?](/assets/portfolio/tutorials/foundation-models--storm-uncertainty-04.webp){: loading="lazy"}

## 5. Encoders against Prithvi-300M-TL, and what the ensemble adds

- (a) Each encoder minus Prithvi-300M-TL, within each storm and after transfer, on four measures:
  - AUROC and average precision (AP) for damaged patches
  - expected calibration error (ECE)
  - mean epistemic uncertainty

  Paired block-bootstrap intervals; filled = the interval excludes zero.
- (b) What the 10-probe ensemble gains over a single probe in AUROC, and how much its NLL falls.

![5. Encoders against Prithvi-300M-TL, and what the ensemble adds](/assets/portfolio/tutorials/foundation-models--storm-uncertainty-05.webp){: loading="lazy"}

## Findings

*Forest patches (tree cover >= 50 %) classed by the US Forest Service aerial survey; 10-probe ensembles on each encoder's
three per-patch change numbers; 95 % block-bootstrap intervals over 20 km blocks; "reliable" = the interval excludes zero.*

1. **Within a storm the damage probabilities are calibrated.** The mean probability is 0.84-1.14 times the
   surveyed damage share, and the expected calibration error is below 0.011 in every storm for every encoder except
   DOFA-L on Laura (0.024). AUROC for damaged patches is 0.63-0.93: best for Michael, worst for Laura.
2. **On an unseen storm the probes still rank patches, but their probabilities are wrong.** Trained on the two other
   storms, AUROC changes by at most 0.035 (3 of 12 changes reliable). The
   probabilities carry the other storms' base rate: for Ida and Michael they average 2.1-4.3
   times the damage share; for Laura, the storm with the most damage, only 0.19-0.28
   times. Calibration error rises reliably in 10 of 12 encoder-storm cases.
3. **Almost all of the uncertainty is aleatoric, and an unseen storm does not raise the epistemic part.** The epistemic
   share is 0.3%-4.8% of the total. After transfer, mean epistemic uncertainty is reliably
   *lower* than within the storm in 10 of 12 cases. It is reliably higher only for Ida with Prithvi-300M-TL and
   TerraMind-L, by at most 0.9 millibits. The ensemble therefore gives no warning
   that it is applied to a new storm. A three-number probe is simple enough that bootstrap resamples agree, even where its
   probabilities are off by a factor of 2-5.
4. **Uncertainty is highest near the storm track, where the damage is** (Figure SU4). Aleatoric uncertainty follows the
   probability; since damage is rare, the uncertainty mostly marks where damage is likely, not where the probe is wrong.
5. **Prithvi-300M-TL and Prithvi-600M-TL give the most useful probabilities.** One of the two has the highest AUROC in
   all six storm-setting cases. Prithvi-600M-TL is level with Prithvi-300M-TL except for 2 reliable (small)
   AUROC losses. TerraMind-L (-0.091 to -0.051) and DOFA-L (-0.237 to -0.085)
   are reliably below Prithvi-300M-TL in AUROC in every storm and setting.
6. **The ensemble matters most where damage is rarest.** It lowers the negative log-likelihood against a single probe
   by 0.3%-14.8%, most for Michael (0.5 % damaged). There one bootstrap probe of Prithvi-300M-TL
   reaches an AUROC of only 0.63, against 0.92 for the ensemble.

**What follows for using these probabilities.** Within a surveyed storm the probes give calibrated damage probabilities.
For a new storm they rank patches about as well, but the probabilities need the new storm's damage rate, for example
recalibration on a small surveyed sample. Epistemic uncertainty from bootstrap ensembles will not flag the shift.
{% endraw %}

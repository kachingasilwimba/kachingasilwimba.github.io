---
layout: tutorial
title: "How sure is a cloud fill? Aleatoric and epistemic uncertainty of cloud reconstruction from frozen encoders"
permalink: /geoai/foundation-models/cloud-uncertainty/
description: "Retrain the cloud head to predict a mean and a variance per pixel, ensemble three seeds and test interval coverage, error detection and where the intervals fail."
track: foundation-models
number: 12
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_uncertainty.ipynb
image: /assets/portfolio/tutorials/foundation-models--cloud-uncertainty-01.webp
minutes: 9
level: "Advanced"
compute: "Heads: 12 GPU runs; notebook: CPU"
---
{% raw %}
> Retrain the cloud head to predict a mean and a variance per pixel, ensemble three seeds and test interval coverage, error detection and where the intervals fail.

| **Question** | Can a cloud fill come with an honest error bar, and does it flag the worst fills? |
| **Data** | The cloud comparison's chips, with mean-and-variance heads retrained on the same frozen encoders and seeds |
| **Notebook** | [`notebooks/cloud_uncertainty.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/cloud_uncertainty.ipynb) |
| **Compute** | Heads: 12 GPU runs; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** The cloud comparison filled hidden 16-pixel patches of post-hurricane HLS chips from a frozen encoder's
tokens of the visible part and of a pre-storm image, with a small trained head. It reported only the error of the fill.
Here every fill also gets an **uncertainty**, and we ask:
- Is that uncertainty **calibrated**?
- How does it split into **aleatoric** and **epistemic** parts?
  - Aleatoric: the visible pixels and the pre-storm image cannot determine the hidden ground, for example new damage,
    flooding or a change of season.
  - Epistemic: the head is unsure because its training does not pin the answer down.
- Does it point at the worst fills?
- Which encoder gives the most useful uncertainty?

**Heads.** The same head as the cloud comparison, on the same frozen encoders, data, steps and seeds, with one change: it
predicts a **mean and a variance** for every pixel and band. It is trained with the β-NLL loss (β = 1, Seitzer et al.,
2022), whose gradient for the mean equals that of the squared error, so the fill is learnt as before. The training step is
chosen on validation squared error, as before. A first try with β = 0.5 and the step chosen on validation likelihood
stopped early and filled 7-38 % worse; it is kept aside, not used.

**Ensemble.** The three seeds of each encoder form a deep ensemble. Per pixel and band:
- the mean of the seeds' means is the fill
- **aleatoric** variance = mean of the seeds' predicted variances
- **epistemic** variance = variance of the seeds' means
- total = aleatoric + epistemic

The predictive distribution is the equal mixture of the three Gaussians. Its calibration is checked with the
probability integral transform (PIT) and the share of clear pixels inside its central 50 % and 90 % intervals.

**Scoring.** As in the cloud comparison:
- the 298,942 hidden, clear, non-water 16-pixel test patches of the three storms
- RMSE in reflectance × 10⁴
- two scenarios: chips with part of the target hidden, and fully hidden ones that only have the pre-storm image

**Encoders.** Prithvi-EO-2.0-300M-TL, Prithvi-EO-2.0-600M-TL, TerraMind-1.0-large, DOFA-large.

**Statistics.** 95 % block bootstrap over 20 km blocks (1,000 resamples), paired between encoders.

**Caveat.** Three seeds give a rough estimate of epistemic variance, and all seeds share the same frozen encoder: they
cannot disagree about what the encoder itself misses.

|  |  | patches | rmse_orig | rmse_seed | rmse_ens | alea_sd | epi_sd | tot_sd | epi_share_var | cov50_ens | cov90_ens | cov90_seed | rho_tot_sd_rmse | rmse_keep90 | rmse_keep90_oracle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| model | scenario |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| prithvi_eo_v2_300_tl | all | 298942 | 236.737 | 242.917 | 236.234 | 195.431 | 47.854 | 203.408 | 0.064 | 0.577 | 0.909 | 0.881 | 0.830 | 208.437 | 199.686 |
| full | 189009 | 244.402 | 250.146 | 243.265 | 196.918 | 49.211 | 205.217 | 0.067 | 0.567 | 0.902 | 0.872 | 0.807 | 215.388 | 205.858 |  |
| partial | 109933 | 223.558 | 230.488 | 224.145 | 192.874 | 45.521 | 200.296 | 0.059 | 0.594 | 0.922 | 0.896 | 0.870 | 196.700 | 189.356 |  |
| prithvi_eo_v2_600_tl | all | 298942 | 232.301 | 238.988 | 231.715 | 189.826 | 48.365 | 198.141 | 0.071 | 0.575 | 0.908 | 0.878 | 0.829 | 203.617 | 194.543 |
| full | 189009 | 238.788 | 244.858 | 237.484 | 190.701 | 49.212 | 199.227 | 0.073 | 0.567 | 0.901 | 0.871 | 0.811 | 209.297 | 199.559 |  |
| partial | 109933 | 221.147 | 228.894 | 221.798 | 188.321 | 46.908 | 196.274 | 0.068 | 0.590 | 0.920 | 0.891 | 0.861 | 194.011 | 186.135 |  |
| terramind_v1_large | all | 298942 | 255.065 | 260.679 | 255.515 | 214.575 | 43.559 | 220.859 | 0.046 | 0.574 | 0.909 | 0.887 | 0.820 | 227.623 | 216.842 |
| full | 189009 | 262.069 | 267.007 | 261.670 | 214.951 | 44.790 | 221.529 | 0.048 | 0.564 | 0.901 | 0.878 | 0.796 | 233.974 | 222.430 |  |
| partial | 109933 | 243.021 | 249.800 | 244.933 | 213.927 | 41.443 | 219.707 | 0.041 | 0.591 | 0.922 | 0.902 | 0.863 | 216.746 | 207.388 |  |
| dofa_large | all | 298942 | 299.373 | 302.361 | 298.982 | 259.740 | 37.894 | 263.792 | 0.023 | 0.573 | 0.912 | 0.900 | 0.787 | 271.756 | 258.647 |
| full | 189009 | 303.165 | 305.897 | 302.456 | 259.963 | 38.400 | 264.058 | 0.024 | 0.569 | 0.909 | 0.896 | 0.776 | 275.622 | 261.680 |  |
| partial | 109933 | 292.853 | 296.281 | 293.011 | 259.357 | 37.025 | 263.335 | 0.021 | 0.582 | 0.919 | 0.906 | 0.807 | 265.108 | 253.467 |  |

## 1. What a fill and its uncertainty look like

One partly hidden test chip per storm (the first saved example with 30-70 % hidden), Prithvi-300M-TL's ensemble. Columns:
- the pre-storm image
- the target with the hidden patches shaded
- the true target
- the ensemble's fill
- the absolute error of the fill
- the aleatoric SD
- the epistemic SD

The last three are means over the six bands, in reflectance × 10⁴, inside the hidden area. Natural colour, with the same
stretch in each row.

![1. What a fill and its uncertainty look like](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-01.webp){: loading="lazy"}

## 2. Are the intervals right?

- (a) PIT histograms of the ensemble for every encoder, partly hidden chips. A calibrated predictive distribution gives
  a flat histogram at 0.1 per bin:
  - a U shape means the intervals are too narrow (over-confident)
  - a hump means they are too wide
- (b) The same for fully hidden chips.
- (c) Share of clear pixel-bands inside the central 90 % interval (ideal 0.90; marked by the line): a single head
  (light) and the ensemble (dark).

![2. Are the intervals right?](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-02.webp){: loading="lazy"}

## 3. How large are the two kinds of uncertainty, and what does predicting them cost?

- (a) Mean aleatoric and epistemic SD per clear pixel-band, by encoder and scenario.
- (b) The epistemic share of the predictive variance.
- (c) RMSE for each scenario, in three versions:
  - the original squared-error heads of the cloud comparison (hatched)
  - the new heads, one at a time (light)
  - the new three-head ensemble (dark)

![3. How large are the two kinds of uncertainty, and what does predicting them cost?](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-03.webp){: loading="lazy"}

## 4. Does the uncertainty point at the worst fills?

Set aside the most uncertain test patches, ranked by their mean predicted total SD, and score the rest. This is
sparsification. If the uncertainty ranked patches perfectly, the RMSE of the patches kept would follow the oracle (dashed),
which sets aside the patches with the largest error.
- (a) Partly hidden chips, all encoders.
- (b) Fully hidden chips.
- (c) The same within Prithvi-300M-TL, ranking by total, aleatoric or epistemic SD.

![4. Does the uncertainty point at the worst fills?](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-04.webp){: loading="lazy"}

## 5. Where is the uncertainty?

Prithvi-300M-TL's ensemble:
- (a) in partly hidden chips, by distance (in patches) from the hidden patch to the nearest visible one
- (b) by land cover
- (c) by highest storm gust

Each panel shows the RMSE (bars) and the mean total and epistemic SD (lines; the epistemic SD is on the right axis).
Classes with at least 500 test patches.

![5. Where is the uncertainty?](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-05.webp){: loading="lazy"}

## 6. Encoders against Prithvi-300M-TL, and what the ensemble adds

- (a) Each encoder minus Prithvi-300M-TL, for partly and fully hidden chips, on four measures:
  - the ensemble's RMSE
  - its 90 % interval coverage
  - its mixture negative log-likelihood (NLL, lower is better)
  - its mean epistemic SD

  Paired block-bootstrap intervals; filled = the interval excludes zero.
- (b) Within each encoder: the ensemble's RMSE minus a single head's, and the single new head's RMSE minus the original
  squared-error head's.

![6. Encoders against Prithvi-300M-TL, and what the ensemble adds](/assets/portfolio/tutorials/foundation-models--cloud-uncertainty-06.webp){: loading="lazy"}

## Findings

*Hidden, clear, non-water 16-pixel test patches of the three hurricanes (298,942); three-seed ensembles of mean-and-variance
heads; reflectance x 1e4; 95 % block-bootstrap intervals over 20 km blocks; "reliable" = the interval excludes zero.*

1. **Predicting a variance costs one head a little, and the ensemble wins it back.** A single mean-and-variance head fills
   2.7-7.7 worse in RMSE than the original squared-error head (reliable for every
   encoder and scenario). The three-head ensemble is 3.3-7.4 better than one head,
   which brings it within 1.9 of the original heads (Prithvi-300M-TL: 224.1 partly /
   243.3 fully hidden, against 223.6 / 244.4).
2. **The 90 % intervals are right; the centre is too wide.** The ensemble's 90 % intervals hold 0.901-0.922 of the clear
   pixel-bands. A single head holds less (0.871-0.906; only 0.871-0.896 on fully hidden chips), and the
   ensemble adds 1.2-3.1 points (reliable everywhere). The 50 % intervals hold 0.564-0.594, and the PIT
   histogram is humped in the middle with thin first bins. The errors are heavier-tailed than a Gaussian: most pixels are
   filled closer than the SD says, a few much worse. The fills are not biased: the truth lies below the predictive median
   for 48-52 % of the pixel-bands.
3. **Almost all of the uncertainty is aleatoric.** Epistemic variance is 2.1-7.3 % of the total. It is
   largest for Prithvi-600M-TL and smallest for DOFA-L, whose heads agree most and fill worst. Mean SDs: aleatoric
   188-260, epistemic 37-49.
4. **The uncertainty points at the bad fills.** Over patches, the predicted total SD has a Spearman correlation of
   0.78-0.87 with the patch RMSE; the epistemic SD alone ranks less well (0.63-0.82).
   Setting aside the 10 % most uncertain patches lowers the RMSE of the rest by 27-28, against 35-41 for
   the oracle that knows the errors (66-79 % of the possible gain).
5. **Where the intervals fail** (Prithvi-300M-TL): in the strongest winds (gust > 40 m/s) the 90 % interval holds only
   0.825 (fully) / 0.880 (partly hidden), and over marsh 0.811 / 0.847: storm change
   there is larger than the head expects. Over forest and woody wetland the intervals hold > 0.90. The distance from a
   hidden patch to visible ground barely matters (RMSE 222-229).
6. **Encoders:** Prithvi-600M-TL's ensemble is reliably best in RMSE (-2.3 / -5.8 against
   Prithvi-300M-TL) and in NLL. TerraMind-L (RMSE +20.8 / +18.4) and DOFA-L
   (+68.9 / +59.2) are reliably worse in RMSE and NLL. All four reach about the
   same coverage (differences < 0.01): each head learns how wrong it is, so a weaker encoder gives wider intervals, not
   worse-calibrated ones.

**What follows for using these fills.** The ensemble's per-pixel SD gives usable 90 % intervals and flags the worst
fills, at no cost in fill quality. Read it with care where the storm changed the ground most (strongest winds, marsh),
where the intervals are too narrow.
{% endraw %}

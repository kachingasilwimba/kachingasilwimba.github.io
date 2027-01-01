---
layout: tutorial
title: "Does Prithvi get better with several dates, or with fine-tuning?"
permalink: /geoai/soil-moisture/fine-tuning/
description: "Give Prithvi-600M-TL one or three dates, frozen and lightly fine-tuned, and compare it with fine-tuned TerraMind-L and a small network trained from scratch."
track: soil-moisture
number: 6
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_fine_tuning.ipynb
image: /assets/portfolio/tutorials/soil-moisture--fine-tuning-01.webp
minutes: 9
level: "Advanced"
compute: "Training: GPU; notebook: CPU"
---
{% raw %}
> Give Prithvi-600M-TL one or three dates, frozen and lightly fine-tuned, and compare it with fine-tuned TerraMind-L and a small network trained from scratch.

| **Question** | Does Prithvi read soil moisture better with several dates, or after light training on the task? |
| **Data** | 10,253 HLS images at 117 stations, each with two earlier clear images at most 60 days back |
| **Notebook** | [`notebooks/soil_moisture_fine_tuning.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_fine_tuning.ipynb) |
| **Compute** | Training: GPU; notebook: CPU |
| **Level** | Advanced |

## What you will learn

- Design a fair comparison when only some satellite images have clear earlier observations.
- Calculate the change in soil moisture error from fine-tuning and interpret its uncertainty.
- Distinguish a model that tracks wetting and drying from one that estimates the average wetness of a new site.

## The question and the set-up

**Question.** So far every soil moisture estimate used one image and a *frozen* model, which means that Prithvi itself was never trained on soil moisture. Two things could bring out more of what it can do: showing it how the ground changed over the last weeks, and training it lightly on the task (*fine-tuning*).

**Main findings**
1. **Fine-tuning helps.** With one image, the error of Prithvi-600M-TL in an unseen year falls from 0.0612 to 0.0572 m³/m³, and it falls at 91 of 117 stations.
2. **More dates do not reliably help,** neither before fine-tuning nor after it.
3. **Pretraining is worth a lot.** A small network trained from scratch on the same images reaches only 0.0703, worse than Prithvi without any fine-tuning.
4. **Fine-tuned Prithvi beats fine-tuned TerraMind-L** (0.0658) on these HLS images, the kind Prithvi was pretrained on.
5. **The gain remains when weather is added:** 0.0561 becomes 0.0532. Weather alone scores 0.0606.

**In practice:** use one image and spend the effort on fine-tuning.

## 1. Methods
**Data.** 10,253 clear HLS images (30 m, six bands, April to October 2017-2024) at 117 New York State Mesonet stations, each with two earlier clear images of the same year, at most 60 days back. Every version is scored on the same images. Target: soil moisture at 5 cm.

**Models.** Prithvi-600M-TL and TerraMind-L, both pretrained, and a small network (ResNet-18) that starts from random weights. Each image is summarised as the average of the patches at the station, joined with the average of all patches.

**Three ways to use the dates.** One date; three dates read separately and then joined; three dates in one input, which lets Prithvi compare them inside the model.

**Frozen and fine-tuned.** *Frozen*: only a ridge regression on top is fitted. *Fine-tuned*: small added layers (LoRA, rank 8) in every attention block are trained together with the regression, which starts from the frozen solution. The original weights stay fixed, to limit overfitting.

**Tests.** *Unseen year*: known stations, train on seven years, test on the eighth; the model predicts the departure from the station mean of the training years. *Unseen station*: ten groups of whole stations left out, scored on the changes only (the mean error of each station is taken off). The score is the RMSE per station, averaged over stations.

**Runs.** Trained models ran twice in the unseen year test with different random seeds and once in the unseen station test. The error of each station is averaged over the two runs; the predictions are not averaged, because that would favour the trained models.

**Settings.** Learning rate and number of epochs were chosen per model by a rule fixed in advance, on 2022 and 2019 with 2018 and 2023 left out. Because 2019 and 2022 are also test years, section 5 repeats the tests on 2018 and 2023 alone.

| Model | Learning rate | Epochs |
|---|---|---|
| Prithvi-600M-TL, one date | 0.0003 | 7 |
| Prithvi-600M-TL, three dates | 0.0003 | 8 |
| TerraMind-L, one date | 0.0003 | 8 |
| small network, one date | 0.001 | 14 |

**Fixed before any score was seen.** Six main tests in an unseen year with images alone: Wilcoxon signed-rank test over stations with Holm correction. Intervals are 95 %, from 10,000 resamples of the stations, and not corrected. Everything else is exploratory.

## 2. The result at a glance

![2. The result at a glance](/assets/portfolio/tutorials/soil-moisture--fine-tuning-01.webp){: loading="lazy"}

**Figure F1.** Error in a year left out of training, known stations. Fine-tuning lowers the error of Prithvi clearly; two earlier images change it little. HLS images (30 m, six bands), mean over 117 stations. Trained models: mean of two runs.

RMSE in m³/m³, images alone.

| Input | Training | Unseen year | Unseen station (changes only) |
|---|---|---|---|
| Prithvi, one date | frozen | 0.0612 | 0.0590 |
| Prithvi, three dates read separately | frozen | 0.0609 | 0.0591 |
| Prithvi, three dates in one input | frozen | 0.0610 | 0.0585 |
| Prithvi, one date repeated three times | frozen | 0.0621 | 0.0607 |
| Prithvi, one date | fine-tuned | 0.0572 | 0.0544 |
| Prithvi, three dates in one input | fine-tuned | 0.0566 | 0.0540 |
| TerraMind-L, one date | frozen | 0.0679 | 0.0646 |
| TerraMind-L, three dates read separately | frozen | 0.0675 | 0.0645 |
| TerraMind-L, one date | fine-tuned | 0.0658 | 0.0619 |
| Small network, one date | from scratch | 0.0703 | 0.0674 |
| No image: station mean only | no image | 0.0874 | 0.0831 |

**Interpretation**
- **Fine-tuning lowers Prithvi's error by about 7 %** with one date, and by 8 % at unseen stations. So the frozen scores in the earlier notebooks understate what Prithvi can do.
- **The order of the models stays the same** with fine-tuning: Prithvi, TerraMind-L, small network. TerraMind-L also gains (-0.0021 [-0.0029, -0.0013]), but less than Prithvi.
- **One date repeated three times is slightly worse than one date** when frozen. Three real dates beat the repeated one (-0.0012 [-0.0020, -0.0004]), so the earlier images do carry some information. It only makes up for the less suitable input.

**Try the calculation.** In the “Unseen year” column, compare the two rows labelled “Prithvi, one date”. The reduction in root mean squared error (RMSE) is **0.0612 − 0.0572 = 0.0040 m³/m³**. Divide by 0.0612 to get a relative reduction of **6.5%**. Adding earlier dates to the fine-tuned model reduces error by just 0.0006 m³/m³. Which difference is large enough to distinguish from sampling variation?

## 3. The six main tests

![3. The six main tests](/assets/portfolio/tutorials/soil-moisture--fine-tuning-02.webp){: loading="lazy"}

**Figure F2.** Dot: mean change over 117 stations; line: 95 % interval from resampled stations. Blue: reliable after correcting for six tests (Holm); grey: not reliable.

| Test | Change of RMSE [95 % interval] | Stations better | p (Holm) |
|---|---|---|---|
| T1 frozen: three dates in one input - one date | -0.0003 [-0.0009, +0.0003] | 64 of 117 | 0.82 |
| T2 frozen: three in one input - three read separately | +0.0000 [-0.0006, +0.0006] | 59 of 117 | 0.82 |
| T3 Prithvi one date: fine-tuned - frozen | -0.0040 [-0.0050, -0.0030] | 91 of 117 | < 0.0001 |
| T4 fine-tuned Prithvi: three dates - one date | -0.0006 [-0.0014, +0.0002] | 70 of 117 | 0.35 |
| T5 one date: fine-tuned Prithvi - network from scratch | -0.0131 [-0.0147, -0.0114] | 109 of 117 | < 0.0001 |
| T6 one date: fine-tuned Prithvi - fine-tuned TerraMind-L | -0.0086 [-0.0100, -0.0072] | 104 of 117 | < 0.0001 |

**Interpretation**
- **Fine-tuning, pretraining and the choice of model matter; the number of dates does not reliably.** If three dates help a fine-tuned Prithvi, the gain is at most about 0.0014.
- **Why do earlier images add so little?** Likely reasons, not tested here: clear images are often many days apart, so rain in between wipes out what the earlier one showed; and the current image already reflects the past weeks through the state of the plants.
- **The small network is not a fair measure of all training from scratch.** It is much smaller than Prithvi. A large one would need far more data than these stations offer.

Read the intervals for T3 and T4 together. T3 stays below zero, so the evidence favours fine-tuning. T4 spans −0.0014 to +0.0002 m³/m³, leaving room for both a small gain and a small loss from adding dates.

## 4. Where fine-tuning helps

![4. Where fine-tuning helps](/assets/portfolio/tutorials/soil-moisture--fine-tuning-03.webp){: loading="lazy"}

**Figure F3.** Known stations, scored on years left out of training, images alone. Blue: the error falls with fine-tuning; grey: it rises.

**Interpretation**
- **The gain is spread over the whole state.** It does not come from a few stations or one region.
- **Most stations where the error rises change only slightly.** Many of them lie in the middle of the state; we did not test why.

## 5. Check on years the settings never saw

The learning rates and epochs were chosen on 2019 and 2022. Here the tests use only 2018 and 2023.

| Test | Change of RMSE [95 % interval] |
|---|---|
| Frozen Prithvi: three dates - one | +0.0001 [-0.0014, +0.0016] |
| Prithvi, one date: fine-tuned - frozen | -0.0053 [-0.0070, -0.0036] |
| Fine-tuned Prithvi: three dates - one | -0.0004 [-0.0021, +0.0013] |
| Fine-tuned Prithvi - small network | -0.0156 [-0.0182, -0.0131] |
| Fine-tuned Prithvi - fine-tuned TerraMind-L | -0.0089 [-0.0114, -0.0064] |

**Interpretation.** All conclusions hold, and the gain from fine-tuning is not smaller. It does not come from choosing the settings on test years.

## 6. With weather added

![6. With weather added](/assets/portfolio/tutorials/soil-moisture--fine-tuning-04.webp){: loading="lazy"}

**Figure F4.** Each image estimate is averaged with the same weather model. One date. At new stations the average wetness is taken as known, so only the ups and downs are scored.

Change of RMSE, each image estimate averaged with the same weather model:

| Comparison | Unseen year | Unseen station (changes only) |
|---|---|---|
| weather + fine-tuned Prithvi, one date - weather alone | -0.0074 [-0.0085, -0.0063] | -0.0026 [-0.0036, -0.0016] |
| weather + Prithvi, one date: fine-tuned - frozen | -0.0028 [-0.0035, -0.0022] | -0.0023 [-0.0031, -0.0014] |
| weather + fine-tuned Prithvi: three dates - one date | -0.0002 [-0.0006, +0.0002] | -0.0002 [-0.0007, +0.0003] |
| weather + one date: fine-tuned Prithvi - fine-tuned TerraMind-L | -0.0043 [-0.0051, -0.0035] | -0.0028 [-0.0035, -0.0020] |

**Interpretation**
- **Fine-tuned Prithvi adds more to weather than frozen Prithvi.** At known stations it takes 12 % off the error of weather alone; frozen it takes 8 %.
- **At new stations the changes are now followed reliably better than with weather alone.** TerraMind-L, even fine-tuned, hardly improves on weather there.
- This section was not one of the main tests.

At new stations, the experiment measured only **changes around each station’s mean**. For example, a model that consistently overestimates moisture by 0.04 m³/m³ could still track every wetting and drying event perfectly. Removing the mean error would hide that offset.

This explains why fine-tuning can help track changes at new stations while the [earlier comparison](/geoai/soil-moisture/model-comparison/) found it difficult to estimate their average wetness. A map of absolute soil moisture must get both right.

## 7. Conclusions
- Light fine-tuning is the largest improvement to the image models found in this project so far, apart from giving TerraMind-L its full Sentinel-2 bands.
- Extra dates are not worth their cost here: they triple the input for no reliable gain.
- Pretraining matters: with this little data, Prithvi without fine-tuning already beats a network trained from scratch.

The choice of imagery also matters. The [Sentinel-2 experiment](/geoai/soil-moisture/where-to-look/) found that frozen TerraMind-L benefited from extra spectral bands. A comparison of fine-tuned models on those twelve-band images would require a separate test.

## 8. Limits
- **The average wetness of a new station is still unsolved.** The unseen station scores here cover the changes only.
- **HLS images only.** They are Prithvi's home format. On 10 m Sentinel-2 with all bands, frozen TerraMind-L was ahead; the fine-tuned models were not compared there.
- OlmoEarth-L was not fine-tuned, and TerraMind-L only with one date.
- Only light fine-tuning with few settings was tried. Two runs per model give a rough idea of the spread between runs, no more.
- Clear days only. Images at least two clear dates into the season are needed, so the scores differ slightly from earlier notebooks.

## 9. Files
In `scripts/dates/`: `lib.py` holds the design and the rules, `pack.py` prepares the images, `frozen.py` scores the frozen models, `tune.py` trains, `pick.py` chooses the settings, `finals.sh` runs the jobs, `compare.py` computes the tests, `clean_years.py` and `weather.py` make sections 5 and 6. `scripts/figures_dates.py` draws the figures (in `figures/dates/`) and `scripts/build_notebook_dates.py` builds this notebook. Scores are in `results/dates_*.csv`. Images, predictions and Mesonet readings are not included.
{% endraw %}

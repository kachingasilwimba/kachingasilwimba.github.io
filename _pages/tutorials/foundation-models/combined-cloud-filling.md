---
layout: tutorial
title: "Combining Prithvi's fill with a trained network"
permalink: /geoai/foundation-models/combined-cloud-filling/
description: "Give the plain network Prithvi's filled image as a first guess and let it learn when to trust it."
track: foundation-models
number: 22
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/combined_cloud_filling_new_york.ipynb
image: /assets/portfolio/tutorials/foundation-models--combined-cloud-filling-01.webp
minutes: 7
level: "Advanced"
compute: "Training: GPU; notebook: CPU"
---
{% raw %}
> Give the plain network Prithvi's filled image as a first guess and let it learn when to trust it.

| **Question** | Can one method be best under both partial and full cloud cover? |
| **Data** | The same images, clouds and test stations as in the lesson before |
| **Notebook** | [`notebooks/combined_cloud_filling_new_york.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/combined_cloud_filling_new_york.ipynb) |
| **Compute** | Training: GPU; notebook: CPU |
| **Level** | Advanced |

## What you will learn

- Design a control that tests whether a model benefits from Prithvi’s reconstruction.
- Interpret error differences and their uncertainty across stations.
- Choose a reconstruction method for reflectance, vegetation greenness or soil moisture.

## The question and the set-up

**Question.** In the [New York cloud experiment](/geoai/foundation-models/everyday-cloud-filling/), Prithvi’s decoder performed best under partial cover. A locally trained U-Net did better when clouds hid the entire scene. Can one method handle both conditions?

**Idea.** Give the plain network (U-Net) the six bands reconstructed by Prithvi as a first guess. Compare it with a U-Net given a simpler guess from the last clear observation. Both networks have the same number of inputs. A difference between them tells us whether the source of that first guess matters.

**Main findings**
1. **The combination has the lowest error for every cloud size:** 126 under small clouds, 133 under large ones and 168 with full cover.
2. **Under partial cloud it beats Prithvi's decoder** by 5 on average, and the plain network by 29.
3. **With everything hidden it is about as good as the plain network.** The gain of 1 is reliable but tiny.
4. **Prithvi's fill is what helps.** A simple guess in its place brings only 2.
5. **It is not better at everything.** Prithvi's decoder alone stays more exact on greenness, and soil moisture estimates do not improve.

**In practice:** use the combination where the error of the reflectance matters, and Prithvi's decoder alone if you only need NDVI under partial cloud.

## 1. Methods
**Data, clouds and score** are those of the earlier notebook: HLS images (30 m, six bands) around 121 weather stations; clear images hidden with real cloud shapes (small: 10-40 %, large: 60-90 %) or entirely; 80 stations to train (6,627 images), 11 to choose the training step, 30 to test (2,749 images). Score: RMSE of reflectance x 10,000 over hidden land pixels, averaged within stations, then over stations.

**Methods compared**

| Method | First guess given to the network |
|---|---|
| Plain network (from the earlier notebook) | none |
| Plain network + simple guess | last clear image, colours shifted to match the visible part |
| **Combined** | fill of Prithvi-300M-TL's own decoder |
| Prithvi's own decoder (from the earlier notebook) | no network |

**Equal conditions.** The first guess enters as six extra bands. All networks use the same images, clouds, number of steps (6,000) and three starting points. The weights of the extra bands start at zero, so each run starts as the plain network. Prithvi is not trained. If the network does not see the second earlier image in a training step, Prithvi does not see it either.

**Fixed before any score was seen.** Three main tests, paired over the 30 test stations: Wilcoxon signed-rank test with Holm correction, and 95 % intervals from 10,000 resamples of the stations. Everything else is exploratory.

**Checks before the runs.** Prithvi's fills, now made in batches, equal the stored ones to within one unit of reflectance x 10,000. The new training code repeats the first 500 steps of the earlier plain network closely.

## 2. Which method fills best?

![2. Which method fills best?](/assets/portfolio/tutorials/foundation-models--combined-cloud-filling-01.webp){: loading="lazy"}

**Figure C1.** Mean error at 30 test stations never used in training. Green: the plain network gets Prithvi's fill as a first guess. Light grey: it gets a simple guess instead, the last clear image with its colours adjusted to the visible part. With full cover, the lead over the plain network is small but reliable.

| Method | Small clouds | Large clouds | Fully covered |
|---|---|---|---|
| Plain network | 157.2 | 159.5 | 169.1 |
| Plain network + simple guess | 154.5 | 157.3 | 169.0 |
| Prithvi's own decoder | 131.3 | 138.1 | 238.5 |
| Plain network + Prithvi's fill | 126.2 | 133.3 | 168.1 |

**Work through the large-cloud case.** Giving U-Net a simple guess reduces error by 2.2 units. Giving it Prithvi’s fill reduces error by 26.2 units. If you already use Prithvi alone, however, the additional benefit of U-Net is 138.1 − 133.3, or just 4.8 units. The baseline matters when deciding whether the extra computation is worthwhile.

**Interpretation**
- **The network learns when to trust Prithvi.** Under partial cloud it improves Prithvi's fill. With full cover, where that fill is poor (239), it largely ignores it and fills like the plain network.
- **It also beats switching by hand,** that is, using Prithvi's decoder under partial cloud and the plain network under full cover: -3.6 [-5.7, -1.4] over the three sizes.

## 3. The three main tests

| Test | Change of error [95 % interval] | Stations better | p (Holm) |
|---|---|---|---|
| Partly hidden: combined instead of Prithvi's decoder | -5.0 [-8.0, -1.5] | 22 of 30 | 0.003 |
| Fully covered: combined instead of the plain network | -1.0 [-1.5, -0.5] | 23 of 30 | < 0.001 |
| Partly hidden: Prithvi's fill instead of a simple guess | -26.2 [-30.9, -22.2] | 30 of 30 | < 0.001 |

**Interpretation**
- **All three hold,** also without the 151 images on which HLS missed a lake (-5.2 [-8.4, -1.7], -1.1 [-1.6, -0.6], -26.1 [-30.9, -22.1]).
- **The gain over Prithvi's decoder is modest and not universal:** about 4 %, and at 8 of 30 stations the decoder alone is better.
- **The third test shows that the kind of guess matters.** The simple guess uses the same visible pixels, but only shifts the colours of the whole image. Prithvi's fill adapts from place to place.

With full cover, the gain over U-Net was less than 1%. Would that improvement justify running a second model for every scene?

## 4. What the filled ground looks like

![4. What the filled ground looks like](/assets/portfolio/tutorials/foundation-models--combined-cloud-filling-02.webp){: loading="lazy"}

**Figure C2.** True colour, 6.7 km wide, HLS at 30 m. Grey: hidden from the model. The same three images as in the earlier notebook; they were chosen there by a fixed rule, before the combination existed.

**Interpretation**
- **Colours closer to Prithvi, detail closer to the plain network.** We measured this on 150 test images under partial cloud: the mean colours of the 480 m patches lie closer to Prithvi's fill, the detail inside them closer to the plain network's. With full cover, both lie closer to the plain network's (`combo_closeness.py`, added after the scores).
- **Sudden changes stay hard.** In the spring example, none of the methods shows how green the slope on the right has become.

## 5. Sharpness, greenness and soil moisture

![5. Sharpness, greenness and soil moisture](/assets/portfolio/tutorials/foundation-models--combined-cloud-filling-03.webp){: loading="lazy"}

**Figure C3.** Left: strength of the fine texture in the filled pixels, compared with the real image. Right: mean error of the vegetation index NDVI in 480 m patches. Exploratory.

Soil moisture error (m³/m³) when the filled image replaces the real one; the real image gives 0.057:

| Filled by | Small clouds | Large clouds | Fully covered |
|---|---|---|---|
| Plain network | 0.0579 | 0.0620 | 0.0669 |
| Plain network + simple guess | 0.0582 | 0.0625 | 0.0675 |
| Prithvi's own decoder | 0.0579 | 0.0611 | 0.0738 |
| Plain network + Prithvi's fill | 0.0585 | 0.0613 | 0.0669 |

**Interpretation**
- **The combination keeps 92 % of the fine texture,** against 77 % for Prithvi's smoother fills.
- **Greenness is the price.** Its NDVI error is 0.016, against 0.012 for Prithvi alone. The network was trained on the error of the single bands, not on their ratio; that may be the reason, but it was not tested.
- **Soil moisture does not gain.** Under large clouds the combination and Prithvi's decoder are level (+0.0002 [-0.0014, +0.0018]). Under small clouds it is even slightly behind the plain network (+0.0006 [+0.0002, +0.0011]).

**Why can the scores disagree?** NDVI is the difference between near-infrared and red reflectance divided by their sum. A model can reduce average error across six bands and still distort the ratio of these two.

## 6. Conclusions
- One method now covers all cloud sizes, with the lowest reflectance error of all methods tested.
- Prithvi adds real value here as a complete model: its fill helps the network far more than its frozen features did in the earlier notebook.
- A lower reflectance error does not automatically make a better NDVI or soil moisture estimate.

For another use of the same imagery, see [fine-tuning Prithvi for soil moisture](/geoai/soil-moisture/fine-tuning/). To assess confidence in each filled pixel, see [uncertainty in cloud reconstruction](/geoai/foundation-models/cloud-uncertainty/).

## 7. Limits
- **The idea came from results on the same 30 test stations.** The three tests were fixed before the new scores, but the gain should be confirmed on other places.
- **Simulated clouds,** without shadows or haze at their edges; one state, April to October; two earlier clear images needed.
- **Cost.** Prithvi has to run for each image, in training too.
- Some of these images may have been in Prithvi's pretraining data.

## 8. Files
In `scripts/cloud_ny/`: `combo.py` holds the design and trains, `combo.sbatch` and `combo_score.sbatch` run the jobs, `soil.py` estimates soil moisture, `compare_combo.py` computes the tests, `combo_figures.py` draws the figures and `build_notebook_combo.py` builds this notebook. Tables: `results/cloud_ny/combo_*.csv`; figures: `figures/cloud_ny_combined/`. Images, fills and soil moisture readings are not included.
{% endraw %}

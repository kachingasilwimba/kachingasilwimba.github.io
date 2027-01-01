---
layout: tutorial
title: "Filling everyday clouds: do Prithvi, TerraMind and OlmoEarth help?"
permalink: /geoai/foundation-models/everyday-cloud-filling/
description: "Hide clear images with real cloud shapes, then compare a plain network, the same network with frozen Prithvi, TerraMind or OlmoEarth features, and Prithvi's own decoder."
track: foundation-models
number: 21
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/everyday_cloud_filling_new_york.ipynb
image: /assets/portfolio/tutorials/foundation-models--everyday-cloud-filling-01.webp
minutes: 10
level: "Advanced"
compute: "Training: GPU; notebook: CPU"
---
{% raw %}
> Hide clear images with real cloud shapes, then compare a plain network, the same network with frozen Prithvi, TerraMind or OlmoEarth features, and Prithvi's own decoder.

| **Question** | Do foundation models fill everyday clouds better than a plain network that sees the same images? |
| **Data** | HLS images around 121 New York weather stations, hidden with real cloud shapes; 80 stations to train, 30 others to test |
| **Notebook** | [`notebooks/everyday_cloud_filling_new_york.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/everyday_cloud_filling_new_york.ipynb) |
| **Compute** | Training: GPU; notebook: CPU |
| **Level** | Advanced |

## What you will learn

- Test a reconstruction by hiding pixels whose true values you know.
- Distinguish a model that fills missing pixels from one that supplies features to a second network.
- Check how a change in the amount of visible ground affects the choice of method.

## The question and the set-up

Imagine you have two clear satellite images of a field from earlier this season. Today a cloud covers most of the field. Would you get a better estimate by copying the last image, training a network on local data, or using Prithvi as it is?

Start with a **clear** image from the Harmonized Landsat Sentinel-2 (HLS) archive. Lay a cloud shape from another day over it. This gives you the one thing a real cloudy image cannot provide, a reference observation of the ground on that same day.

The [earlier reconstruction study](/geoai/foundation-models/cloud-reconstruction/) compared the features that different models extracted after hurricanes. Here we train a U-Net directly on pixels from New York State. This gives us a baseline for testing whether a foundation model adds information.

**Main findings**
1. **Prithvi's own decoder is the best way to fill a partly cloudy image.** Without any training here, it has an error of 131 under small and 138 under large clouds. The plain network trained on local images has 157 and 160.
2. **It needs something to see.** When the whole image is hidden, it does far worse than the plain network (239 against 169), and no better than copying the last clear image (230).
3. **Adding frozen features to a network that already sees the pixels brings almost nothing.** Prithvi features lower the error by 0.6 and TerraMind features by 0.3. Both are reliable but under half a percent. OlmoEarth features make no reliable difference.
4. **A second earlier image helps much more** than any added feature: the error falls by 11.
5. **Filled images stay useful for soil moisture.** Under large clouds the estimate loses little against the real image, and a good fill beats a copy.

**In practice:** use Prithvi's decoder when part of the ground is visible, and a small trained network when nothing is.

## 1. Methods
**Images.** Harmonized Landsat Sentinel-2 (HLS), 30 m, six bands, 224 x 224 pixels (6.7 km) around 121 weather stations, April to October 2017-2024. Every image has two earlier clear images of the same year, at most 60 days back.

**Hiding.** We take clear images and hide parts of them, so the truth is known. The shapes are real clouds from other days, in patches of 16 pixels: *small* hides 10-40 % of the image, *large* 60-90 %, *full* everything.

**Split by station.** 80 stations to train (6,627 images), 11 to choose the training step (320 images used), 30 to test (2,749 images). The nearest other station is 18.5 km from a test station, so the images do not overlap.

**Methods compared**

| Method | Foundation model | Trained here |
|---|---|---|
| Copy of the last clear image | none | no |
| The same copy, colours adjusted to the visible part | none | no |
| Plain network: a U-Net that sees the visible part, two earlier images, the masks and the dates | none | yes |
| The same network plus frozen features of all three images | Prithvi-600M-TL, TerraMind-L or OlmoEarth-L | yes |
| Prithvi's own decoder, which was pretrained to fill hidden patches; three images | Prithvi-300M-TL | no |

**Training.** 6,000 steps of 16 images, the same images and clouds for every network, three random starting points each.

**Score.** RMSE of reflectance x 10,000, all six bands together, over hidden, clear land pixels. We average within each station, then over the 30 test stations. The three starting points are scored separately and averaged.

**Fixed before any score was seen.** Five main tests, paired over the 30 test stations: Wilcoxon signed-rank test with Holm correction, and 95 % intervals from 10,000 resamples of the stations. Everything else is exploratory.

## 2. Which method fills best?

![2. Which method fills best?](/assets/portfolio/tutorials/foundation-models--everyday-cloud-filling-01.webp){: loading="lazy"}

**Figure N1.** Mean error at 30 test stations never used in training. Prithvi's own decoder (blue) was pretrained to fill hidden patches and was not trained here. The plain network (dark) was trained on 80 other stations and uses no foundation model. Each method gets two earlier clear images; the two copy methods use the last one. With everything hidden there are no colours to adjust to, so both copies are equal.

| Method | Small clouds | Large clouds | Fully covered |
|---|---|---|---|
| Copy the last clear image | 228.6 | 229.8 | 229.8 |
| Copy, colours adjusted | 174.4 | 176.7 | 229.8 |
| Plain network, trained here | 157.2 | 159.5 | 169.1 |
| Prithvi's own decoder | 131.3 | 138.1 | 238.5 |
| Plain network + Prithvi | 156.5 | 158.6 | 168.8 |
| Plain network + TerraMind | 156.8 | 159.1 | 169.0 |
| Plain network + OlmoEarth | 156.9 | 159.4 | 169.2 |

**Read the last two columns together.** Under large clouds, Prithvi reduces error by 21.4 units compared with U-Net (159.5 − 138.1). Hide the last visible patches and the result reverses. U-Net now leads by 69.4 units.

**Interpretation**
- **The visible part is worth a lot.** Simply shifting the colours of the last image to match it cuts the error of a copy from 230 to 177 under large clouds.
- **Prithvi's decoder uses the visible part best.** A likely reason is its pretraining, which was exactly this task on images from all over the world. Haze and light differ between dates, and the visible patches show by how much. This explanation was not tested.
- **With nothing visible, the decoder fails.** It was never pretrained on a date that is completely hidden. The plain network had such cases in its training.
- **The plain network gains little from seeing part of the image:** 169 with everything hidden, 157 under small clouds. A larger network or longer training might use it better.

## 3. The five main tests

![3. The five main tests](/assets/portfolio/tutorials/foundation-models--everyday-cloud-filling-02.webp){: loading="lazy"}

**Figure N2.** The five main tests. Bar: mean change over 30 test stations; black line: 95 % interval from resampled stations. To the left is better. Bold: reliable after correcting for five tests (Holm). The first bar averages small and large clouds; the others also include full cover. The second bar compares two earlier images with one.

| Test | Change of error [95 % interval] | Stations better | p (Holm) |
|---|---|---|---|
| Prithvi features added | -0.62 [-0.80, -0.44] | 27 of 30 | < 0.001 |
| TerraMind features added | -0.28 [-0.45, -0.11] | 23 of 30 | 0.007 |
| OlmoEarth features added | -0.07 [-0.25, +0.11] | 18 of 30 | 0.503 |
| Plain network: two earlier images instead of one | -10.87 [-12.45, -9.33] | 30 of 30 | < 0.001 |
| Prithvi's own decoder instead of the plain network (small and large clouds) | -23.65 [-31.00, -17.23] | 29 of 30 | < 0.001 |

**Interpretation**
- **Frozen features add almost nothing once a network sees the pixels.** The pixels and the earlier images already hold what is needed to guess the hidden ground. This does not mean the features are poor; they are redundant here.
- **Among the three, Prithvi's features help most,** but the differences between the models are below 1 in an error of about 160.
- **The earlier hurricane study showed larger differences between the models.** There, each model's features were the only input, so it measured how much of the image each model keeps.
- **Data beat features:** one more earlier image lowers the error by about 6 %.

## 4. What the filled ground looks like

Cover the rightmost column in the figure and look at the May scene. Which hillside turned green since the previous clear observation? Uncover the reference and check your answer.

![4. What the filled ground looks like](/assets/portfolio/tutorials/foundation-models--everyday-cloud-filling-03.webp){: loading="lazy"}

**Figure N3.** True colour, 6.7 km wide, HLS at 30 m. Grey: hidden from the model. Outside the grey area the filled images show the real pixels. Chosen by a fixed rule: places without lakes where the ground had changed much since the last clear image, and where the gain of the decoder over the network is typical for that part of the season.

**Interpretation**
- **Both methods keep fields and roads in place,** because they can take them from the earlier images.
- **Sudden changes stay hard.** In the spring example, neither fill shows how green the slope on the right has become. Only small parts of the image were visible.
- **Prithvi's fills are smoother than reality.** Their fine texture is 77 % as strong as in the real images under large clouds; the plain network keeps 91 %. Use them with care where small details matter.
- **Greenness is filled well too.** The NDVI error under large clouds is 0.012 with the decoder, 0.021 with the plain network and 0.047 with a copy.

## 5. Is a filled image good enough for soil moisture?

![5. Is a filled image good enough for soil moisture?](/assets/portfolio/tutorials/foundation-models--everyday-cloud-filling-04.webp){: loading="lazy"}

**Figure N4.** Soil moisture at 5 cm, estimated by a frozen Prithvi-600M-TL with a regression trained on real images of other stations; 30 test stations, departures from the mean of each station. "No image at all" always predicts the station mean. An exploratory result.

Change of the soil moisture error (m³/m³), exploratory:

| Filled image | Against the real image | Against a copy |
|---|---|---|
| Prithvi's decoder, small clouds | +0.0013 [+0.0005, +0.0021] | -0.0025 [-0.0039, -0.0010] |
| Prithvi's decoder, large clouds | +0.0045 [+0.0034, +0.0057] | -0.0064 [-0.0085, -0.0041] |
| Prithvi's decoder, fully covered | +0.0171 [+0.0147, +0.0197] | -0.0002 [-0.0019, +0.0017] |
| Plain network, small clouds | +0.0013 [+0.0004, +0.0022] | -0.0024 [-0.0033, -0.0016] |
| Plain network, large clouds | +0.0054 [+0.0042, +0.0067] | -0.0054 [-0.0068, -0.0040] |
| Plain network, fully covered | +0.0103 [+0.0086, +0.0121] | -0.0071 [-0.0089, -0.0052] |

**Interpretation**
- **Under small clouds almost nothing is lost,** about 0.001 m³/m³.
- **Under large clouds a good fill clearly beats a copy.** The decoder and the plain network do not differ reliably here (-0.0009 [-0.0027, +0.0009]), although the decoder's pixels are closer to the truth.
- **With everything hidden, the plain network's fill still beats having no image** (0.067 against 0.079). It cannot know that day's weather, so this gain must come from the earlier images and the date.
- **Only changes are scored here,** not the average wetness of a new station.

This test assumes the station’s mean is known. The [soil moisture comparison](/geoai/soil-moisture/model-comparison/) shows why estimating that mean at a new location is a different problem.

## 6. Check: lakes that the satellite product missed
Water is left out of the score, using the water flag of HLS. On some dates the flag misses a lake, for example because of sun glint. We dropped the 151 test images with at least 1 % of missed water and repeated the main tests.

| Test | All images | Without missed lakes |
|---|---|---|
| Prithvi features added | -0.62 [-0.80, -0.44] | -0.62 [-0.82, -0.43] |
| TerraMind features added | -0.28 [-0.45, -0.11] | -0.29 [-0.46, -0.12] |
| OlmoEarth features added | -0.07 [-0.25, +0.11] | -0.07 [-0.26, +0.13] |
| Plain network: two earlier images instead of one | -10.87 [-12.45, -9.33] | -10.92 [-12.43, -9.42] |
| Prithvi's own decoder instead of the plain network (small and large clouds) | -23.65 [-31.00, -17.23] | -23.30 [-30.79, -16.71] |

**Interpretation.** Nothing changes. This check was added after the scores had been seen.

## 7. Conclusions
- Prithvi's strength in cloud filling lies in its complete, pretrained encoder and decoder, not in its frozen features.
- TerraMind and OlmoEarth features, used frozen, are not worth their cost for this task.
- The best method depends on how much ground you can see. The [next experiment](/geoai/foundation-models/combined-cloud-filling/) tests what happens when U-Net gets Prithvi’s reconstruction as a first guess.

**Try it yourself.** A forecast needs an image every week. Which method would you choose for a fully hidden week? What happens if the fields changed rapidly since the last clear observation? Compare your reasoning with the [test of sudden landscape change](/geoai/foundation-models/cloud-reconstruction/).

## 8. Limits
- **Simulated clouds.** Real clouds also cast shadows and leave haze at their edges, which hidden clear images do not show.
- **Two earlier clear images are needed,** at most 60 days old.
- **The comparison of decoders is one-sided.** OlmoEarth has no image decoder that fits this task, and TerraMind's generative version was not tested.
- **Prithvi was pretrained on HLS.** Some of these places or dates may have been in its pretraining data; we could not check this.
- **The plain network is small** (7.5 million weights), and its error was still falling slightly at the last step. It can probably be improved.
- One state, April to October.

## 9. Files
In `scripts/cloud_ny/`: `lib.py` holds the design, `prep.py` makes masks and cloud shapes, `train.py` trains the networks, `simple.py` runs the copies and Prithvi's decoder, `soil.py` estimates soil moisture, `compare.py` computes the tests, `water_check.py` makes section 6, `figures.py` draws the figures and `build_notebook.py` builds this notebook. Tables are in `results/cloud_ny/`, figures in `figures/cloud_ny/`. Images, fills and soil moisture readings are not included.
{% endraw %}

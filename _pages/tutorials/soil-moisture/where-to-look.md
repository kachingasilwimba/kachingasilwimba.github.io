---
layout: tutorial
title: "Where should the model look?"
permalink: /geoai/soil-moisture/where-to-look/
description: "Change what the models look at: windows from 160 m to 2.2 km, open ground only, and the departure from the usual look of the place."
track: soil-moisture
number: 5
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_where_to_look.ipynb
image: /assets/portfolio/tutorials/soil-moisture--where-to-look-01.webp
minutes: 9
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Change what the models look at: windows from 160 m to 2.2 km, open ground only, and the departure from the usual look of the place.

| **Question** | Do the estimates get better if the models look only at the ground close to the station? |
| **Data** | 9,344 Sentinel-2 images at 10 m around 119 stations, with ESA WorldCover land cover |
| **Notebook** | [`notebooks/soil_moisture_where_to_look.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_where_to_look.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** A soil moisture sensor measures one spot, but the image models describe ground up to kilometres away. The notebook on ground images found that moisture shows most clearly within 200 m of the station. Do the estimates get better if the models look only there?

**Main findings**
1. **No: zooming in makes the estimates worse.** With 320 m instead of 960 m around the station, the error in an unseen year rises for Prithvi-600M-TL and TerraMind-L. For OlmoEarth-L there is no reliable difference.
2. **Looking only at open ground does not help at 960 m.** Leaving out forest and buildings makes no reliable difference for any model.
3. **Comparing an image with the usual look of the place helps.** The gain is small (0.0006 to 0.0016 m³/m³) but reliable for all three models. Part of it may come from knowing the season.
4. **None of this beats the earlier input in an unseen year.** That input joins the 960 m around the station with the average of the whole 6.7 km image.
5. **More bands made TerraMind-L better on Sentinel-2; finer pixels helped it less.** For OlmoEarth-L it is the other way round.

**In practice:** keep the wide view, and give TerraMind-L all twelve bands.

## 1. Methods
**Data.** 9,344 clear Sentinel-2 images (10 m, April to October 2017-2024) at the 119 New York State Mesonet stations with at least 30 images, the same as in section 10 of [soil moisture model comparison](/geoai/soil-moisture/model-comparison/), with soil moisture at 5 cm.

**Models.** Prithvi-600M-TL (six bands), TerraMind-L and OlmoEarth-L (twelve bands), all frozen.

**Windows.** Each model reads a tile of 2.24 km with the station in the middle. It turns the tile into one vector per patch; we average the patches in a square of 160, 320, 480, 960 or 2240 m. *Open ground* keeps only the part of each patch on grass, cropland, shrub or bare land (ESA WorldCover); where less than 10 % is open, all ground is used.

**Compared with normal.** The usual vector of the station and the usual course of the season are taken off the image vector. The model then predicts how far the moisture is from its seasonal course:


<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>&#x003B8;</mi><mrow><mi>s</mi><mi>d</mi></mrow></msub><mo>&#x0003D;</mo><msub><mi>&#x003BC;</mi><mi>s</mi></msub><mo>&#x0002B;</mo><mi>h</mi><mo stretchy="false">&#x00028;</mo><mi>d</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0002B;</mo><mi>f</mi><mspace width="0.167em" /><mo stretchy="false">&#x00028;</mo><msub><mi>z</mi><mrow><mi>s</mi><mi>d</mi></mrow></msub><mo>&#x02212;</mo><msub><mrow><mi mathvariant="normal">m</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">n</mi></mrow><mi>s</mi></msub><mo stretchy="false">&#x00028;</mo><mi>z</mi><mo stretchy="false">&#x00029;</mo><mo>&#x02212;</mo><mi>g</mi><mo stretchy="false">&#x00028;</mo><mi>d</mi><mo stretchy="false">&#x00029;</mo><mo stretchy="false">&#x00029;</mo></mrow></math></div>


where <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003B8;</mi></mrow></math> is soil moisture, <i>z</i> the image vector, <i>s</i> the station, <i>d</i> the day, <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>&#x003BC;</mi><mi>s</mi></msub></mrow></math> the station mean, <i>h</i> and <i>g</i> seasonal curves and <i>f</i> a ridge regression.

**Tests.** *Unseen year*: known stations, train on seven years, test on the eighth. *Unseen station*: ten folds of whole stations, three repeats, scored on the changes only (the mean error of each station is taken off), because the average level of a new station cannot be read from images. The score is the RMSE per station, averaged over stations.

**Fixed before any score was seen.** Nine main tests: three questions for three models, in an unseen year with images alone, each against 960 m, all ground, plain vector. They use a paired t test over stations with Holm correction. Intervals are 95 %, from 10,000 resamples of the stations, and not corrected. Everything else is exploratory.

**A fair choice of window.** One version picks its window inside the training data of each fold, so that the result is not flattered by choosing the winner afterwards.

**Check.** The new code repeats the earlier scores of all three models in an unseen year to within 0.0001 m³/m³.

## 2. The nine main tests

![2. The nine main tests](/assets/portfolio/tutorials/soil-moisture--where-to-look-01.webp){: loading="lazy"}

**Figure E2.** The nine tests fixed in advance: known stations in an unseen year, images alone, each against 960 m, all ground, plain embedding. Bars: 95 % bootstrap intervals over 119 stations. Filled: reliable after Holm correction for nine tests; hollow: not.

Change of RMSE in m³/m³; below zero is better. "Not reliable": p ≥ 0.05 after Holm correction.

| | Prithvi-600M-TL | TerraMind-L | OlmoEarth-L |
|---|---|---|---|
| 320 m instead of 960 m | +0.0032 [+0.0021, +0.0042] | +0.0016 [+0.0006, +0.0025] | +0.0002 [-0.0006, +0.0009] (not reliable) |
| open ground only | +0.0004 [-0.0002, +0.0010] (not reliable) | -0.0000 [-0.0006, +0.0006] (not reliable) | -0.0003 [-0.0009, +0.0002] (not reliable) |
| compared with normal | -0.0015 [-0.0020, -0.0010] | -0.0006 [-0.0010, -0.0002] | -0.0016 [-0.0025, -0.0009] |

**Interpretation**
- **Zooming in** costs Prithvi most: the error falls at only 31 of 119 stations.
- **Open ground** makes no reliable difference: every interval includes zero.
- **Comparing with normal** helps all three. This version also knows the date, which the plain version does not, so the gain is not all due to the image. But the date alone is far from enough: without any image it scores 0.0975.

## 3. Every window

![3. Every window](/assets/portfolio/tutorials/soil-moisture--where-to-look-02.webp){: loading="lazy"}

**Figure E1.** Error of soil moisture from images alone, by the width of the window around the station that is averaged. a to c, known stations in an unseen year; d to f, stations left out of training (changes only: the mean error of each station is taken off). Open ground: only patches on grass, cropland, shrub or bare land. Against normal: the embedding minus the usual one of the station and season. Dotted: the earlier input, 960 m plus the mean of the whole 6.7 km image.

**Interpretation**
- **Wider is mostly better,** most clearly for Prithvi: 0.0726 at 160 m, 0.0662 at 960 m and 0.0646 at 2240 m in an unseen year. OlmoEarth-L hardly changes beyond 320 m.
- **Why might a local signal need a wide view?** Two likely reasons, not tested here: averaging many patches removes noise, and rain and drying affect the whole landscape, so distant fields also tell something about the station.
- **This does not contradict the ground images.** There, single colours were compared with moisture at each distance. Here a model uses many features at once.
- **Open ground helps only in the widest window,** where much forest can be left out, and reliably only for TerraMind-L and OlmoEarth-L. This was not one of the main tests.
- **The window picked in training was the same in every fold and for every model:** 2240 m, open ground, compared with normal. In an unseen year it scores Prithvi-600M-TL 0.0621, TerraMind-L 0.0585, OlmoEarth-L 0.0613. The earlier input is better or equal: Prithvi-600M-TL 0.0608, TerraMind-L 0.0579, OlmoEarth-L 0.0603.
- **At unseen stations** the picked window improves Prithvi's estimate of the changes by -0.0016 [-0.0028, -0.0005] against the earlier input. For the other two there is no reliable difference.

## 4. With weather added

RMSE in an unseen year when the image estimate is averaged with a weather model. Weather alone scores 0.0620.

| Input | Prithvi-600M-TL | TerraMind-L | OlmoEarth-L |
|---|---|---|---|
| 320 m | 0.0596 | 0.0573 | 0.0581 |
| 960 m | 0.0584 | 0.0566 | 0.0582 |
| window picked in training | 0.0565 | 0.0553 | 0.0563 |
| earlier input: 960 m + whole image | 0.0556 | 0.0553 | 0.0558 |
| 960 m + whole image, compared with normal | 0.0556 | 0.0550 | 0.0554 |

**Interpretation**
- **Images still add to weather,** whatever the window: with the picked window the error falls by 0.0055, 0.0067, 0.0058 (in the order of the table).
- **The choice of window matters less than having an image at all.** All rows with a wide view lie close together.
- **Near view plus whole image, compared with normal,** scores best or equal best for each model. Its lead over the earlier input is reliable only for OlmoEarth-L (-0.0005 [-0.0008, -0.0001]), and it was not a main test.

## 5. Pixels or bands?

![5. Pixels or bands?](/assets/portfolio/tutorials/soil-moisture--where-to-look-03.webp){: loading="lazy"}

**Figure E3.** Pixels or bands? TerraMind-L and OlmoEarth-L read the same Sentinel-2 images with 30 m or 10 m pixels and with six or twelve bands. a, error in an unseen year. b, average effect of finer pixels and of more bands, with 95 % bootstrap intervals over stations; below zero: better.

The earlier Sentinel-2 test could not say why TerraMind-L improved so much from HLS-like images (30 m, six bands) to full Sentinel-2 (10 m, twelve bands). Here both are varied separately.

| Effect on RMSE, images alone | TerraMind-L | OlmoEarth-L |
|---|---|---|
| finer pixels, unseen year | -0.0030 [-0.0037, -0.0023] | -0.0032 [-0.0039, -0.0024] |
| more bands, unseen year | -0.0072 [-0.0081, -0.0061] | -0.0013 [-0.0020, -0.0007] |
| finer pixels, unseen station | -0.0029 [-0.0055, -0.0004] | -0.0008 [-0.0040, +0.0022] |
| more bands, unseen station | -0.0097 [-0.0126, -0.0069] | -0.0034 [-0.0050, -0.0017] |

Unlike in section 3, the unseen station score here includes the average level.

**Interpretation**
- **TerraMind-L gains mostly from the bands.** The six extra ones include the red edge, which responds to leaf condition; which band matters was not tested. TerraMind-L was also pretrained with all twelve, so six bands may simply be an unfamiliar input.
- **OlmoEarth-L gains more from finer pixels** in an unseen year. At unseen stations only the bands help it reliably.
- **Pixel size also changes the area seen at once:** 2.24 km at 10 m, 6.7 km at 30 m. The two cannot be separated here.

## 6. Conclusions
- A narrow view around the station does not improve soil moisture estimates from these models. The simple input used before, near view plus whole image, remains a good choice.
- Describing an image as a departure from normal is a small, reliable improvement on the plain 960 m vector.
- For TerraMind-L, use all twelve Sentinel-2 bands.
- How to pool the image is not what limits the estimates. The average wetness of a new station stays the open problem.

## 7. Limits
- **A small window is not a small image.** Each patch has already exchanged information with the whole 2.24 km tile inside the model. A truly cropped image was not tested.
- The patches are 140 m wide in Prithvi, 160 m in TerraMind-L and 80 m in OlmoEarth-L, so the smallest windows are blurred.
- 10 m images are not what Prithvi was pretrained on.
- Clear days only, April to October. Land cover is from 2021 for all years.
- Sections 3 to 5 compare many versions without correction.

## 8. Files
`embed_look.py` makes the vectors, `look_test.py` scores them, `merge_fact.py` prepares the versions of section 5, `compare_look.py` computes the differences, `run_look.sh` runs the jobs, `figures_look.py` draws the figures (in `figures/where_to_look/`), `build_notebook_look.py` builds this notebook. Scores per station are in `results/look_*.csv`. The images, image vectors and Mesonet readings are not included. Contains modified Copernicus Sentinel data 2017-2024; land cover © ESA WorldCover project 2021.
{% endraw %}

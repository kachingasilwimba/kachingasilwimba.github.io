---
layout: tutorial
title: "Which image model reads soil moisture best? Prithvi-600M-TL, TerraMind-L and OlmoEarth-L"
permalink: /geoai/soil-moisture/model-comparison/
description: "Compare frozen Prithvi-600M-TL, TerraMind-L and OlmoEarth-L on the same images, then repeat the test with original Sentinel-2 images."
track: soil-moisture
number: 3
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_model_comparison.ipynb
image: /assets/portfolio/tutorials/soil-moisture--model-comparison-01.webp
minutes: 17
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Compare frozen Prithvi-600M-TL, TerraMind-L and OlmoEarth-L on the same images, then repeat the test with original Sentinel-2 images.

| **Question** | Which image model reads soil moisture best, and does the answer depend on the kind of image? |
| **Data** | 13,306 HLS images of 121 stations, and 9,398 original Sentinel-2 images of the same overpasses |
| **Notebook** | [`notebooks/soil_moisture_model_comparison.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_model_comparison.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Question.** Three frozen image models see the same 13,306 satellite images of 121 soil moisture stations in New York State. Which embedding predicts soil moisture best, does any of them add to weather and soil maps, and do the models see the same things?

**Main findings**
1. **On HLS images, Prithvi-600M-TL is the best of the three** wherever the images carry the prediction. At known stations in an unseen year its error is 0.060 m³/m³, against 0.065 (OlmoEarth-L) and 0.067 (TerraMind-L). Both differences are reliable.
2. **At known stations, images add to weather.** All three models lower the error reliably; Prithvi most, from 0.061 to 0.055, and at 105 of 121 stations.
3. **At new stations, no model adds reliably** to soil maps and weather (0.086). Images alone are worse than that, for every model.
4. **The average wetness of a new place stays unsolved.** No model predicts it reliably better than a guess of the state average.
5. **The three models arrange the images in much the same way** (similarity 0.77 to 0.80). Giving OlmoEarth-L the real month changes its embedding more (similarity 0.67 to its own version with a fixed month) than swapping one model for another.
6. **The lead of Prithvi belongs to the image format, not to the model alone.** On original Sentinel-2 images at 10 m with all twelve bands, TerraMind-L overtakes Prithvi and OlmoEarth-L catches up at known stations (section 10). With Sentinel-2 cut down to the HLS format, Prithvi keeps its lead.

**How to read "reliable":** the 95 % interval of a paired difference excludes zero. Intervals come from resampling the 121 stations and are not corrected for the number of comparisons.

**Keep in mind:** Sections 3 to 9 use HLS images, on which Prithvi was pretrained and the other two were not. They say which model to use *on HLS*. Section 10 tests what happens on original Sentinel-2.

## 1. Setup
Scores are read from `results/`. The maps also need the private station list on the cluster, because the Mesonet readings may not be shared.

## 2. Methods

**Images.** Harmonized Landsat Sentinel-2 (HLS), six bands, 30 m, 224 x 224 pixels (6.7 km) around each station, April to October 2017-2024. An image is used if the pixels at the station are clear: 13,306 images. Every model gets exactly these.

**Models, all frozen**

| Model | Pretrained on | Input here | Numbers per footprint |
|---|---|---|---|
| Prithvi-EO-2.0-600M-TL | HLS | six bands | 1,280 |
| TerraMind-L | Sentinel-1, Sentinel-2, maps | six bands | 1,024 |
| OlmoEarth-L | Sentinel-1, Sentinel-2, Landsat | six bands, missing bands filled from the nearest band; month | 1,024 |

Dates and coordinates are not given to Prithvi. OlmoEarth-L always reads a month. In the main comparison it gets July for every image, so that no model is told the season; the version with the real month is shown as an extra row.

**Embedding.** Two footprints per image, joined: the patches around the station (32 x 32 pixels, 28 x 28 for Prithvi) and the mean of the whole image.

**From embedding to soil moisture.** The moisture <i>y<sub>sd</sub></i> of station <i>s</i> on day <i>d</i> is split in two parts:


<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>y</mi><mrow><mi>s</mi><mi>d</mi></mrow></msub><mo>&#x0003D;</mo><munder><mrow><msub><mi>&#x003BC;</mi><mi>s</mi></msub></mrow><mrow><mtext>level</mtext></mrow></munder><mo>&#x0002B;</mo><munder><mrow><mo stretchy="false">&#x00028;</mo><msub><mi>y</mi><mrow><mi>s</mi><mi>d</mi></mrow></msub><mo>&#x02212;</mo><msub><mi>&#x003BC;</mi><mi>s</mi></msub><mo stretchy="false">&#x00029;</mo></mrow><mrow><mtext>change</mtext></mrow></munder></mrow></math></div>


- *Level*: the station mean of the other years if the station is known; else ridge regression on soil maps (POLARIS), on the mean embedding of the station, or the average of both predictions.
- *Change*: a random forest on weather and season, ridge regression on the embedding, or the average of both predictions.
- *Images alone, one model*: ridge regression from the embedding straight to <i>y<sub>sd</sub></i>, as in the pilot. At a known station, "images alone" means the known level plus changes from the images.

Ridge penalties are chosen inside the training data, by leaving out groups of stations or years.

**Three tests.** *Unseen year*: train on seven years, test on the eighth, stations known. *Unseen station*: ten folds of whole stations, three repeats. *Unseen region*: ten regions left out in turn.

**Score.** RMSE at each station, then the mean over stations, so that every station counts the same. Models are compared station by station: the difference in RMSE, with a 95 % interval from 10,000 resamples of the stations.

**The bar.** The best input without images: weather with the known level (0.061), or weather with the level from soil maps (0.086 at unseen stations, 0.086 in unseen regions).

**Similarity of embeddings.** Linear centred kernel alignment for centred matrices <i>X</i>, <i>Y</i> of the same images:


<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mrow><mi mathvariant="normal">C</mi><mi mathvariant="normal">K</mi><mi mathvariant="normal">A</mi></mrow><mo>&#x0003D;</mo><mfrac><mrow><mi>&#x0007C;</mi><mi>&#x0007C;</mi><msup><mi>Y</mi><mi>T</mi></msup><mi>X</mi><mi>&#x0007C;</mi><msubsup><mi>&#x0007C;</mi><mi>F</mi><mn>2</mn></msubsup></mrow><mrow><mi>&#x0007C;</mi><mi>&#x0007C;</mi><msup><mi>X</mi><mi>T</mi></msup><mi>X</mi><mi>&#x0007C;</mi><msub><mi>&#x0007C;</mi><mi>F</mi></msub><mspace width="0.167em" /><mi>&#x0007C;</mi><mi>&#x0007C;</mi><msup><mi>Y</mi><mi>T</mi></msup><mi>Y</mi><mi>&#x0007C;</mi><msub><mi>&#x0007C;</mi><mi>F</mi></msub></mrow></mfrac></mrow></math></div>


It is 1 if two models arrange the images alike, whatever the direction of their axes.

**Original Sentinel-2.** Section 10 repeats the main tests with original Sentinel-2 images of the same overpasses; its methods are given there.

**What was fixed before the scores.** Images, footprints, tests, baselines and the month rule. For section 10, also the three kinds of image and the measure (the change of Prithvi's lead). Section 5 has one check that was added afterwards, and says so.

![2. Methods](/assets/portfolio/tutorials/soil-moisture--model-comparison-01.webp){: loading="lazy"}

**Figure B1.** Design of the comparison. The same satellite images pass through three frozen encoders. A simple model on top predicts the level of a station and the changes around it, and is tested on years, stations and regions that it never saw.

## 3. Which model predicts best?

![3. Which model predicts best?](/assets/portfolio/tutorials/soil-moisture--model-comparison-02.webp){: loading="lazy"}

**Figure B2.** Error of soil moisture for three frozen encoders. a, stations known from other years; b, stations and c, regions left out of training. Dashed line and grey band: the best input without images (weather, with the known level in a and the level from soil maps in b, c). Bars: 95 % bootstrap intervals over stations. Hollow: OlmoEarth-L with the real month of each image.

![3. Which model predicts best?](/assets/portfolio/tutorials/soil-moisture--model-comparison-03.webp){: loading="lazy"}

**Figure B3.** Paired differences in error, 95 % bootstrap intervals over stations. a, against Prithvi-600M-TL: left of zero, the other model is better. b, against the best input without images: left of zero, the images help. An interval that does not touch zero marks a reliable difference.

| Test and input | Prithvi-600M-TL | TerraMind-L | OlmoEarth-L | OlmoEarth-L, real month | no images |
|---|---|---|---|---|---|
| Unseen year: images alone | 0.060 | 0.067 | 0.065 | 0.065 | 0.061 |
| Unseen year: weather + images | 0.055 | 0.058 | 0.057 | 0.058 | 0.061 |
| Unseen station: images alone | 0.094 | 0.105 | 0.104 | 0.102 | 0.086 |
| Unseen station: soil level, weather + images | 0.086 | 0.088 | 0.088 | 0.087 | 0.086 |
| Unseen station: soil + image level, weather + images | 0.084 | 0.088 | 0.088 | 0.087 | 0.086 |
| Unseen region: images alone | 0.096 | 0.107 | 0.105 | 0.103 | 0.086 |
| Unseen region: soil level, weather + images | 0.086 | 0.088 | 0.089 | 0.087 | 0.086 |

### Interpretation
- **Known stations.** Prithvi follows the changes better: TerraMind-L is +0.007 [+0.006, +0.008] behind and OlmoEarth-L +0.005 [+0.004, +0.006]. With images alone, Prithvi is as good as weather measured at the station (-0.001 [-0.003, +0.000]); the other two are reliably worse than weather.
- **Images and weather complement each other.** Averaging both lowers the error by 0.006 with Prithvi, 0.004 with OlmoEarth-L and 0.003 with TerraMind-L, all reliable. An image shows how the land responded; weather says what fell on it.
- **Unseen stations.** With images alone, Prithvi keeps its lead (TerraMind-L +0.012 [+0.008, +0.015], OlmoEarth-L +0.010 [+0.005, +0.015]), but all models miss the bar. Once soil maps and weather are used, Prithvi changes nothing (+0.000 [-0.002, +0.002]), and the other two tend to add a little error. The lowest error of all, 0.084 with Prithvi in both parts, is not reliably below the bar (-0.002 [-0.005, +0.002]).
- **The month helps OlmoEarth-L a little** at unseen stations, not at known ones, and does not close the gap to Prithvi in either.

**What this does not show.** That Prithvi understands soil moisture better. Its lead may come from having been trained on HLS. Section 10 tests that with the same places as original Sentinel-2 images.

## 4. How alike are the embeddings, and what do they know?

![4. How alike are the embeddings, and what do they know?](/assets/portfolio/tutorials/soil-moisture--model-comparison-04.webp){: loading="lazy"}

**Figure B4.** The embeddings themselves. a, similarity of two models (linear CKA; 1: the images are arranged alike) over all images, over the changes at each station, and over station averages; bars: range over random halves of the stations. b, soil, terrain and mean moisture read from the station average of the embeddings by ridge regression, for stations left out of training, with 95 % bootstrap intervals (cut at the lower edge of the panel). 0: no better than the average of all stations.

### Interpretation
- **The models largely agree.** Over all images the similarity is 0.77 to 0.80, and for the changes at a station 0.83 to 0.87. They react to the same events. The lead of Prithvi may therefore come from a small part of the embedding or from less noise; this was not tested.
- **The month is a strong input.** The same images with the real month instead of July give OlmoEarth-L embeddings that are only 0.67 similar, less than two different models. The station averages barely move (0.99), because every station has images from all months. Changes in OlmoEarth-L embeddings between months must not be read as changes of the land.
- **Elevation can be read well,** best from Prithvi (R² 0.80, against 0.62 and 0.57). Sand and water conductivity are read weakly (0.23 to 0.32), the wetness index not at all.
- **Mean moisture can not** (R² 0.04 to 0.10, all intervals include zero). This is why images do not solve the level of a new station.

**What this does not show.** Elevation may be read through what grows and is built at a given height, not from the shape of the land. The soil values come from maps that have errors of their own. With only 121 stations, the similarity of station averages is pushed up by the small number and should not be compared with the other two groups.

## 5. Does the longer Prithvi embedding explain its lead?
*This check was added after the scores were seen.* Prithvi gives 1,280 numbers per footprint, the others 1,024. Here 1,024 of the 1,280 were kept at random, five times, and the unseen-year test with images alone was repeated.

|  | RMSE (m³/m³) |
|---|---|
| all 1280 | 0.0598 |
| 1024, draw 1 | 0.0602 |
| 1024, draw 2 | 0.0601 |
| 1024, draw 3 | 0.0598 |
| 1024, draw 4 | 0.0600 |
| 1024, draw 5 | 0.0600 |
| OlmoEarth-L | 0.0645 |
| TerraMind-L | 0.0666 |

### Interpretation
**No.** With equal length the error changes by +0.0002 [+0.0000, +0.0004], and Prithvi stays ahead of OlmoEarth-L (+0.005 [+0.003, +0.006]) and TerraMind-L (+0.007 [+0.005, +0.008]).

**What this does not show.** That model size plays no role: Prithvi-600M-TL has more weights than the other two, and this check only shortens its output. In the ten-station pilot, the smaller Prithvi-300M-TL was also ahead of TerraMind-L at known stations (0.063 against 0.068), which speaks against size as the only reason.

## 6. Where do images help at known stations?

![6. Where do images help at known stations?](/assets/portfolio/tutorials/soil-moisture--model-comparison-05.webp){: loading="lazy"}

**Figure B5.** Where images help at known stations in an unseen year. Blue: adding the embeddings to weather lowers the error of the station; red: it raises the error.

### Interpretation
Adding Prithvi to weather lowers the error at 105 of 121 stations, OlmoEarth-L at 89 and TerraMind-L at 76. The gain is spread over the whole state, so it does not hang on a few places. Where one model helps, the others often do too (correlation of the gains between models at least 0.81).

**What this does not show.** Why a single station gains or loses. One station has about a hundred images, so single dots are noisy.

## 7. How large is the error at unseen stations?

![7. How large is the error at unseen stations?](/assets/portfolio/tutorials/soil-moisture--model-comparison-06.webp){: loading="lazy"}

**Figure B6.** Error at every station when it is left out of training. The level comes from soil maps and the changes from weather and the images of the named model. Dark: large error. The number is the median over stations.

### Interpretation
The three maps are almost the same (correlation between models at least 0.98). Stations that are hard for one model are hard for all, because the error is mostly a wrong level, which here comes from the same soil maps. The mean error (0.086 for Prithvi) is above the median on the map: a few stations are missed badly.

**What this does not show.** How good a map of soil moisture would be between the stations. The test covers places where a station stands, mostly open grassy sites.

## 8. Which model works where?

![8. Which model works where?](/assets/portfolio/tutorials/soil-moisture--model-comparison-07.webp){: loading="lazy"}

**Figure B7.** Which model works where? Unseen stations, images alone. a, b, error of the other model minus that of Prithvi-600M-TL; red: Prithvi is better, blue: the other model is better. c, model with the lowest error at each station, with the number of stations. The lowest error can win by a hair, so c shows a pattern, not a test.

### Interpretation
With images alone, Prithvi has the lowest error at 73 of 121 stations, OlmoEarth-L at 28 and TerraMind-L at 20. The winners are mixed over the state, with no region that clearly belongs to another model.

**What this does not show.** That one should pick the model by station. Panel c counts wins, however small. The reliable statement is the mean difference in section 3.

## 9. Can an image show how wet a place is on average?

![9. Can an image show how wet a place is on average?](/assets/portfolio/tutorials/soil-moisture--model-comparison-08.webp){: loading="lazy"}

**Figure B8.** Can an image show how wet a place is on average? Size of the error of the station level when it is predicted from the average embedding of the station alone, without soil maps or weather, for stations left out of training. Dark: large error. The number is the mean over stations.

### Interpretation
**Hardly.** Guessing the average of all training stations misses the level of a new station by 0.067 m³/m³. The images bring this to 0.063 (Prithvi), 0.065 (TerraMind-L) and 0.065 (OlmoEarth-L). For Prithvi the gain is -0.004 [-0.011, +0.002]: no model is reliably better than that guess. Soil maps alone are in the same position (-0.005 [-0.011, +0.001]), and Prithvi and soil maps do not differ reliably (+0.001 [-0.006, +0.007]).

This explains sections 3 and 7: a model can follow the wetting and drying at a new place and still be off by a constant.

**What this does not show.** That the level cannot be seen from space at all. The models were trained on optical images. Radar, which reacts to water in the top soil, was not tested.

## 10. Is the lead of Prithvi a home advantage?
**Why.** Prithvi was pretrained on HLS. TerraMind-L and OlmoEarth-L were pretrained on original Sentinel-2 images, with finer pixels and more bands. The comparison so far was played on Prithvi's home ground.

**Methods.** HLS is made from Landsat and Sentinel-2. For the Sentinel-2 part, the original images (Level-2A) of the same overpasses were downloaded, for exactly the same ground. Of the 9,398 clear, complete pairs, 9,344 came from the 119 stations with at least 30 pairs each. We used those 9,344 pairs to compare three versions of each image.

| Version | Pixels | Bands | What changes from the version before |
|---|---|---|---|
| HLS | 30 m | six | - |
| Sentinel-2, HLS format | 30 m (averaged) | six | only the processing (correction of the atmosphere, viewing angle and band differences) |
| Sentinel-2, own format | 10 m, nine tiles | twelve for TerraMind-L and OlmoEarth-L, six for Prithvi | finer pixels and, for two models, more bands |

Stations, days, folds, weather and the simple models on top are the same in all versions. The scores for HLS differ slightly from section 3, because Landsat days are left out. The measure was fixed before the scores: how much does the lead of Prithvi change from HLS to Sentinel-2?

![10. Is the lead of Prithvi a home advantage?](/assets/portfolio/tutorials/soil-moisture--model-comparison-09.webp){: loading="lazy"}

**Figure B9.** Is the lead of Prithvi a home advantage? Matched HLS and original Sentinel-2 images from 119 stations. a to c, error of each model; dashed: the best input without images. d to f, error of the other model minus that of Prithvi-600M-TL on the same kind of image; below zero, the other model is better. Bars: 95 % bootstrap intervals over stations. * At 10 m, TerraMind-L and OlmoEarth-L read all twelve bands, Prithvi its six.

RMSE in m³/m³. P: Prithvi-600M-TL, T: TerraMind-L, O: OlmoEarth-L; S2: Sentinel-2.

| Test | P, HLS | P, S2 30 m | P, S2 10 m | T, HLS | T, S2 30 m | T, S2 10 m | O, HLS | O, S2 30 m | O, S2 10 m | no images |
|---|---|---|---|---|---|---|---|---|---|---|
| Unseen year: images alone | 0.0602 | 0.0610 | 0.0608 | 0.0672 | 0.0680 | 0.0579 | 0.0646 | 0.0648 | 0.0603 | 0.0620 |
| Unseen year: weather + images | 0.0560 | 0.0562 | 0.0556 | 0.0589 | 0.0594 | 0.0553 | 0.0575 | 0.0575 | 0.0558 | 0.0620 |
| Unseen station: images alone | 0.0953 | 0.0957 | 0.0974 | 0.1054 | 0.1050 | 0.0923 | 0.1045 | 0.1049 | 0.1007 | 0.0861 |
| Unseen station: soil level, weather + images | 0.0864 | 0.0866 | 0.0862 | 0.0882 | 0.0884 | 0.0852 | 0.0886 | 0.0884 | 0.0869 | 0.0861 |
| Unseen region: images alone | 0.0941 | 0.0958 | 0.1006 | 0.1055 | 0.1050 | 0.0927 | 0.1039 | 0.1043 | 0.1005 | 0.0870 |

### Interpretation
- **The processing of HLS is not the main reason.** On Sentinel-2 in the HLS format, the lead of Prithvi in an unseen year (images alone) changes by +0.0001 [-0.0007, +0.0009] against TerraMind-L and -0.0007 [-0.0014, +0.0001] against OlmoEarth-L. Both intervals include zero, and Prithvi stays reliably ahead. A small effect exists: Prithvi itself loses +0.0008 [+0.0003, +0.0013] without the HLS processing, and in unseen regions its lead over TerraMind-L shrinks by 0.0023 of 0.0115.
- **The format is.** With 10 m pixels and all bands, the error of TerraMind-L falls from 0.067 to 0.058 and that of OlmoEarth-L from 0.065 to 0.060. Prithvi gains nothing reliable (+0.0006 [-0.0004, +0.0015]). TerraMind-L is then reliably better than Prithvi on the same images, in an unseen year (-0.0029 [-0.0040, -0.0019]) and at unseen stations (-0.0051 [-0.0082, -0.0019]). OlmoEarth-L is level with Prithvi in an unseen year (-0.0005 [-0.0015, +0.0005]); at unseen stations it is still behind, but only just reliably (+0.0033 [+0.0000, +0.0066]).
- **Each model on its own kind of image** is the fairest comparison: Prithvi on HLS, the others on 10 m Sentinel-2. In an unseen year TerraMind-L is ahead by a small, reliable margin (-0.0024 [-0.0032, -0.0015] with images alone, -0.0007 [-0.0012, -0.0003] with weather). At unseen stations the two do not differ reliably (-0.0029 [-0.0062, +0.0004]). OlmoEarth-L equals Prithvi in an unseen year and is behind at unseen stations (+0.0054 [+0.0020, +0.0089]).
- **With weather added, the choice of model matters little.** All three then reach 0.055 to 0.056 at 10 m in an unseen year.
- **New stations stay unsolved.** Better images do not change that: no model on any version is reliably better than soil maps and weather, nor predicts the level of a new station reliably better than a guess of the average.

**What this does not show.**
- *Whether the finer pixels or the extra bands help.* Both change in the same step here. A [follow-up experiment](/geoai/soil-moisture/where-to-look/) varied them separately. In a held-out year, TerraMind-L gained more from the extra bands, while OlmoEarth-L gained more from finer pixels.
- *How good Prithvi could be at 10 m.* It was pretrained at 30 m and gets six bands, so the 10 m version is foreign to it.
- *Anything about Landsat days.* HLS also has those, which gives more images per station. Original Sentinel-2 does not.

## 11. Conclusions
1. **Give each model the images it was trained on.** On HLS, use Prithvi-600M-TL: it leads in every test in which the images carry the prediction. If original Sentinel-2 at 10 m with all bands is available, TerraMind-L is as good or slightly better.
2. **Use images where a station already has a record.** There they add to weather, reliably and across the state: for example to fill gaps or extend a record.
3. **Do not expect images to replace a local measurement at a new place.** Soil maps and weather are as good there, and the level remains the main error.

## 12. Limits
- **Home advantage:** sections 3 to 9 favour Prithvi, which was pretrained on HLS; OlmoEarth-L also had to fill missing bands there. Section 10 tests this, but cannot tell finer pixels from extra bands.
- **Weather is measured at the station.** Gridded weather would be weaker, and images could then look more useful.
- **Clear days only,** April to October. Wet, cloudy days are missing for every model.
- **Fixed 50:50 average** of weather and images; no weights were tuned.
- **Many comparisons,** no correction. Differences near the edge of their interval should be read with care.
- **Frozen models.** The [fine-tuning experiment](/geoai/soil-moisture/fine-tuning/) adapts Prithvi and TerraMind-L to soil moisture on HLS. It uses a smaller set of dates so that each image has two earlier clear observations.

## 13. Files
`embed_all.py` and `embed_compare.py` compute the embeddings, `image_test_model.py` the scores of one model, `compare_models.py` the paired differences, similarity and probes, `size_check.py` the check of section 5, `download_s2.py`, `check_s2.py`, `embed_s2.py` and `compare_s2.py` the Sentinel-2 test of section 10, `figures_model_comparison.py` the figures (PNG at 600 dpi and PDF, at most 180 mm wide, in `figures/model_comparison/`), and `build_notebook_model_comparison.py` this notebook.
{% endraw %}

---
layout: tutorial
title: "Soil moisture from HLS images with Prithvi: pilot at ten stations"
permalink: /geoai/soil-moisture/pilot-ten-stations/
description: "Predict soil moisture at ten stations from frozen Prithvi embeddings, weather and simple indices, in unseen years and at unseen stations."
track: soil-moisture
number: 1
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_pilot.ipynb
image: /assets/portfolio/tutorials/soil-moisture--pilot-ten-stations-01.webp
minutes: 13
level: "Intermediate"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Predict soil moisture at ten stations from frozen Prithvi embeddings, weather and simple indices, in unseen years and at unseen stations.

| **Question** | Can a pretrained image model estimate soil moisture, and does it add anything to weather data? |
| **Data** | 1,306 clear HLS images of ten New York State Mesonet stations, April to October 2017-2024 |
| **Notebook** | [`notebooks/soil_moisture_pilot.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_pilot.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Intermediate |

## The question and the set-up

**Question.** Satellite images show the surface, not the water in the soil. Can a pretrained image model (Prithvi-EO-2.0) still estimate soil moisture at 5 cm depth from HLS images, and does it add anything to ordinary weather data?

**Main findings**
1. **Known station, unseen year:** Prithvi images work well (RMSE 0.063 m³/m³, *r* 0.74), clearly better than season, spectral indices or raw reflectance.
2. **Weather is a strong competitor.** Rain, temperature, sunshine and season, without any image, reach RMSE 0.068 and *r* 0.75. The gap to Prithvi is not reliable.
3. **Together they are best:** averaging the two gives RMSE 0.059 and *r* 0.80, reliably better than either alone. So the images carry information that the weather does not.
4. **Unseen station:** Prithvi does not transfer yet. It misses the level of the new station and its predictions move far too little. Weather is reliably better, and adding images does not help.
5. **A few local readings help a lot:** three readings at a new station cut the weather model's error from 0.129 to 0.081. Prithvi's falls from 0.156 to 0.102, but that is no better than season alone.

**How to read "reliable":** the 95 % interval of a difference excludes zero. Intervals come from resampling the ten stations.

## 1. Setup
The notebook reads the saved score tables in `results/` and, for the pictures and the worked example, the private data folder on the cluster (`DATA`). The Mesonet readings and the HLS chips are not in the repository.

## 2. Data

**Target.** Soil moisture at 5 cm from the New York State Mesonet, in m³ of water per m³ of soil. The value is the mean from 15:00 to 17:00 UTC, when Landsat and Sentinel-2 pass over.

**Images.** Harmonized Landsat Sentinel-2 (HLS) at 30 m, six bands (blue, green, red, near infrared, two shortwave infrared), cut to 224 x 224 pixels (6.7 km) around each station.

**How dates were chosen**
1. April to October, 2017-2024, soil not frozen, whole image tile at most 20 % cloudy: 1,632 dates.
2. Cloud mask checked at the station: the 3 x 3 pixels there must be clear, and at least 80 % of the chip.
3. This leaves 1,306 chips.

**Stations.** Ten, spread over the state and from dry to wet. They were chosen among stations with complete and plausible records, so this is a favourable case.

| station | chips | mean | sd | lowest | highest | lat | lon |
|---|---|---|---|---|---|---|---|
| CHAZ | 101 | 0.16 | 0.05 | 0.07 | 0.27 | 44.90 | -73.46 |
| EDWA | 140 | 0.42 | 0.13 | 0.11 | 0.59 | 44.32 | -75.24 |
| ELDR | 80 | 0.13 | 0.05 | 0.01 | 0.21 | 41.54 | -74.88 |
| ESSX | 129 | 0.35 | 0.15 | 0.06 | 0.58 | 44.31 | -73.37 |
| FRED | 126 | 0.31 | 0.12 | 0.11 | 0.58 | 42.42 | -79.37 |
| JORD | 135 | 0.24 | 0.10 | 0.05 | 0.45 | 43.07 | -76.47 |
| KIND | 193 | 0.29 | 0.10 | 0.09 | 0.52 | 42.41 | -73.72 |
| OWEG | 98 | 0.33 | 0.14 | 0.07 | 0.56 | 42.03 | -76.26 |
| SCHA | 150 | 0.13 | 0.06 | 0.02 | 0.27 | 42.90 | -73.61 |
| SOUT | 154 | 0.17 | 0.07 | 0.05 | 0.34 | 41.04 | -72.47 |

![2. Data](/assets/portfolio/tutorials/soil-moisture--pilot-ten-stations-01.webp){: loading="lazy"}

**What it shows.** Two different things must be predicted: the **level** (some stations are always wetter, because of soil, slope and drainage) and the **changes over time** (rain and drying). The two are of similar size here. This is why the notebook uses two tests and reports two scores.

*Figure not shown here: it plots individual station readings. The data can be requested from the [New York State Mesonet](https://nysmesonet.org/).*

**What it shows.** The same place on four dates, from dry to wet. The first three dates look alike to the eye although soil moisture goes from 0.13 to 0.50. The spring image looks very different, mainly because the trees have no leaves. The signal of water is subtle and the season is strong, so a model can look good just by learning the season. That is why season is a baseline below.

## 3. Methods

**Inputs compared**

| Input | What it contains |
|---|---|
| Training mean | No information: always the average |
| Season | Day of the year as two smooth yearly waves |
| Indices | NDVI, NDMI and two shortwave-infrared dryness indices, at the station and over the chip |
| Reflectance | The six bands, at the station and over the chip |
| Rain | Season, plus rain today before 15 UTC, over the past 1 to 60 days, and days since the last real rain |
| Weather | Rain, plus air temperature and sunshine of the past 1, 7 and 30 days |
| Prithvi and other encoders | Frozen embeddings: the mean of the four patches at the station and the mean of the whole chip. Image only, no date or place |

**Frozen embedding.** The image model is used as it was pretrained and is never trained on soil moisture. It turns each chip into a list of numbers; only a simple model on top is trained.

**The simple model** is ridge regression, a straight-line fit that keeps its weights small. How small is chosen inside the training data only. Because soil responds to rain in a curved way, weather and reflectance also get a random forest.

**Two tests**
* **Unseen year, known station:** leave out one whole year, train on the other seven. The average level of each station is known from the training years. Simple inputs get their own fit per station, so that they are not at a disadvantage.
* **Unseen station:** leave out one whole station, train on the other nine.

Dates are never split at random: neighbouring dates look alike, and the score would be too good.

**Two scores**, computed per station and then averaged: **RMSE**, the typical error in m³/m³ (lower is better), and ***r***, how well the ups and downs are followed (1 is perfect).

### Worked example: one station left out

## 4. Main results

![4. Main results](/assets/portfolio/tutorials/soil-moisture--pilot-ten-stations-03.webp){: loading="lazy"}

**Known station, unseen year** (* = reliable; negative = better than the reference)

| input | RMSE | r | RMSE minus Prithvi-300M-TL | RMSE minus weather |
|---|---|---|---|---|
| training mean | 0.100 | NaN | +0.036 [+0.023, +0.050] * | +0.032 [+0.020, +0.043] * |
| season | 0.096 | 0.14 | +0.033 [+0.019, +0.046] * | +0.028 [+0.017, +0.038] * |
| indices | 0.083 | 0.52 | +0.019 [+0.010, +0.029] * | +0.015 [+0.007, +0.023] * |
| reflectance | 0.078 | 0.56 | +0.015 [+0.007, +0.023] * | +0.010 [+0.002, +0.018] * |
| rain | 0.075 | 0.64 | +0.012 [-0.002, +0.030] | +0.007 [-0.004, +0.023] |
| weather (forest) | 0.068 | 0.75 | +0.005 [-0.000, +0.010] | - |
| Prithvi-300M-TL | 0.063 | 0.74 | - | -0.005 [-0.010, +0.000] |
| weather + Prithvi (average) | 0.059 | 0.80 | -0.004 [-0.007, -0.001] * | -0.009 [-0.011, -0.007] * |

**Unseen station** (* = reliable; negative = better than the reference)

| input | RMSE | r | RMSE minus Prithvi-300M-TL | RMSE minus weather |
|---|---|---|---|---|
| training mean | 0.145 | NaN | -0.011 [-0.028, +0.003] | +0.017 [-0.000, +0.031] |
| season | 0.139 | 0.45 | -0.017 [-0.031, -0.005] * | +0.010 [-0.002, +0.021] |
| indices | 0.147 | 0.31 | -0.009 [-0.031, +0.011] | +0.019 [-0.003, +0.037] |
| reflectance | 0.145 | 0.33 | -0.011 [-0.032, +0.014] | +0.016 [-0.007, +0.040] |
| rain | 0.134 | 0.71 | -0.022 [-0.034, -0.011] * | +0.005 [-0.007, +0.014] |
| weather (forest) | 0.129 | 0.76 | -0.028 [-0.042, -0.014] * | - |
| Prithvi-300M-TL | 0.156 | 0.57 | - | +0.028 [+0.014, +0.042] * |
| weather + Prithvi (average) | 0.138 | 0.76 | -0.018 [-0.024, -0.012] * | +0.009 [+0.003, +0.017] * |

**How to read the figure.** Small dots are the ten stations, diamonds their mean. Grey: simple inputs. Orange: weather. Blue: Prithvi. Green: both together.

**Known station, unseen year (a, b).** Prithvi is reliably better than season, indices and reflectance: the pretrained features hold moisture information that band values and indices do not give directly. Weather does nearly as well without any image, and the small gap is not reliable. The average of the two is reliably better than each, so images and weather complement each other.

**Unseen station (c, d).** All errors roughly double, because the level of a new station is unknown. Weather has the best *r* and the lowest error. Prithvi's *r* of 0.57 looks fair, but *r* does not notice when predictions move in the right direction by far too little; section 5 shows that this is the case. Its error is reliably larger than that of weather, and mixing it in makes the weather model slightly worse.

**A correction to the first pilot summary.** Without a weather baseline, Prithvi looked like the clear winner. With it, the fair statement is: *the images add information at stations with a record, but they do not replace weather data.*

## 5. What the predictions look like

*Figure not shown here: it plots individual station readings. The data can be requested from the [New York State Mesonet](https://nysmesonet.org/).*

*Figure not shown here: it plots individual station readings. The data can be requested from the [New York State Mesonet](https://nysmesonet.org/).*

|  | Known station, unseen year | Unseen station |
|---|---|---|
| Prithvi-300M-TL | 0.86 | 0.22 |
| weather (forest) | 0.86 | 0.95 |

**What it shows.** In (a) the points follow the line: level and changes are about right. In (b) they do not. Each colour is one station, and most form a nearly flat band: the predictions go up and down at the right times but by far too little (see the table). The level is wrong too: `EDWA`, the wettest station, gets the lowest predictions. The model has learned what its training stations look like, not a general rule. The curves show three stations in a held-out year; they are examples, not evidence.

## 6. Which stations, months and conditions are hard?

![5. What the predictions look like](/assets/portfolio/tutorials/soil-moisture--pilot-ten-stations-06.webp){: loading="lazy"}

**What it shows (known station, unseen year).** (b) All models are too wet on the driest days and too dry on the wettest: they pull towards the average. This is normal for regression, but it matters if the aim is to find drought or saturated soil. (c) The station with the lowest *r* for Prithvi is `ELDR`, whose soil moisture also varies little.

## 7. Is it special to Prithvi-300M?

**Known station, unseen year**

| input | RMSE | r | RMSE minus Prithvi-300M-TL | RMSE minus weather |
|---|---|---|---|---|
| Prithvi-300M-TL | 0.063 | 0.74 | - | -0.005 [-0.010, +0.000] |
| Prithvi-600M-TL | 0.059 | 0.77 | -0.004 [-0.007, -0.001] * | -0.009 [-0.015, -0.003] * |
| TerraMind-L | 0.068 | 0.69 | +0.004 [+0.002, +0.007] * | -0.000 [-0.005, +0.005] |
| DOFA-L | 0.074 | 0.60 | +0.011 [+0.007, +0.016] * | +0.006 [+0.002, +0.011] * |
| Prithvi, station patches only | 0.065 | 0.73 | +0.002 [-0.000, +0.004] | -0.003 [-0.008, +0.003] |
| Prithvi, whole chip only | 0.064 | 0.73 | +0.001 [-0.001, +0.004] | -0.003 [-0.009, +0.002] |
| Prithvi with date and place | 0.061 | 0.75 | -0.002 [-0.003, -0.001] * | -0.007 [-0.012, -0.002] * |

**Unseen station**

| input | RMSE | r | RMSE minus Prithvi-300M-TL | RMSE minus weather |
|---|---|---|---|---|
| Prithvi-300M-TL | 0.156 | 0.57 | - | +0.028 [+0.014, +0.042] * |
| Prithvi-600M-TL | 0.142 | 0.62 | -0.014 [-0.019, -0.008] * | +0.014 [+0.003, +0.026] * |
| TerraMind-L | 0.160 | 0.42 | +0.004 [-0.005, +0.018] | +0.032 [+0.011, +0.059] * |
| DOFA-L | 0.148 | 0.35 | -0.008 [-0.023, +0.005] | +0.020 [+0.004, +0.034] * |
| Prithvi, station patches only | 0.144 | 0.48 | -0.012 [-0.021, -0.005] * | +0.016 [+0.004, +0.029] * |
| Prithvi, whole chip only | 0.158 | 0.59 | +0.002 [-0.006, +0.011] | +0.029 [+0.010, +0.052] * |
| Prithvi with date and place | 0.158 | 0.59 | +0.002 [-0.006, +0.012] | +0.030 [+0.015, +0.045] * |

**Encoders.** All received the same chips and the same ridge model.
* The larger **Prithvi-600M-TL** is reliably better than 300M-TL in both tests. At known stations it is also reliably better than weather alone; at unseen stations weather still wins.
* **TerraMind-L and DOFA-L** are reliably behind Prithvi-300M-TL at known stations. At unseen stations the differences in error are not reliable.
* Prithvi was pretrained on HLS, the data used here, which may favour it.

**Where the information sits.** The four patches at the station and the whole chip do almost equally well at known stations. At unseen stations the station patches alone have a reliably lower error than both together, but still lose to weather. Giving the model date and place helps slightly there, but not at an unseen station.

## 8. What would fix the level at a new station?

![5. What the predictions look like](/assets/portfolio/tutorials/soil-moisture--pilot-ten-stations-07.webp){: loading="lazy"}

| k | 0 | 1 | 2 | 3 | 5 | 10 | 20 |
|---|---|---|---|---|---|---|---|
| Prithvi-300M-TL | 0.156 | 0.122 | 0.108 | 0.102 | 0.098 | 0.094 | 0.092 |
| season | 0.139 | 0.120 | 0.107 | 0.101 | 0.096 | 0.093 | 0.091 |
| training mean | 0.145 | 0.131 | 0.117 | 0.110 | 0.106 | 0.102 | 0.099 |
| weather (forest) | 0.129 | 0.097 | 0.086 | 0.081 | 0.077 | 0.074 | 0.072 |
| weather + Prithvi (average) | 0.138 | 0.100 | 0.087 | 0.082 | 0.079 | 0.076 | 0.074 |

**(a) Local readings.** The model stays as it is; only its average error on a few random readings is subtracted. One to three readings remove most of the level error, and after about ten there is little more to gain. Weather stays clearly best. Prithvi ends up level with season alone, because its predictions at a new station move too little. Random dates are a kind case: readings from a single week would help less.

**(b) More stations.** Going from three to nine training stations does **not** lower the error. An image does not show soil texture or drainage well enough, at least with so few stations. Soil and terrain maps, or a few local readings, look more promising than simply adding stations, but 122 stations have not been tried.

## 9. Sanity checks

* **Shuffled target.** When each station's readings are shuffled among its dates, the skill disappears. (*r* is slightly negative, not zero: when a wet year is left out, the average of the other years is too dry, and the reverse.) The test therefore does not create skill by itself.
* **Not only season.** After removing each station's own seasonal cycle, Prithvi still follows what is left with *r* = 0.70, against 0.36 for reflectance (`results/checks_first_pilot.log`).
* **Rain data.** The Mesonet rain counter's first reading of each day still holds the previous day's total. Left in, it doubled the yearly rain (about 2,000 mm instead of about 1,100 mm). It is removed here and the totals are realistic.

## 10. Limits
* Ten stations, chosen for good records. The intervals resample these ten and say little about other regions.
* Only clear days from April to October. Cloudy days, often the wettest, are missing.
* One sensor at a point is compared with 30 m pixels and 480 m patches.
* Weather comes from the station itself. Away from stations it would come from radar or a model and be less exact, which may make the images more valuable. This was not tested.
* Several inputs and models were compared on the same ten stations, so small differences should be read with care.

## 11. Next steps
1. Add soil type and terrain, to predict the level of a new station.
2. Replace the station weather by gridded weather, to test the realistic case without a station.
3. Run all 122 stations (about 13,000 chips), with Prithvi-600M-TL.
4. Add Sentinel-1 radar, which responds to surface water more directly.
{% endraw %}

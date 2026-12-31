---
layout: tutorial
title: "Soil moisture at unseen stations: 121 stations, soil maps and terrain"
permalink: /geoai/soil-moisture/all-stations-soil-maps/
description: "Set the bar that satellite images have to beat, with weather, soil maps and terrain at 121 stations."
track: soil-moisture
number: 2
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_all_stations.ipynb
image: /assets/portfolio/tutorials/soil-moisture--all-stations-soil-maps-01.webp
minutes: 9
level: "Intermediate"
compute: "Notebook: CPU"
---
{% raw %}
> Set the bar that satellite images have to beat, with weather, soil maps and terrain at 121 stations.

| **Question** | Do soil maps, terrain or more training stations fix the failure at new stations? |
| **Data** | 121 stations with weather, POLARIS soil maps and terrain; no images |
| **Notebook** | [`notebooks/soil_moisture_all_stations.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_all_stations.ipynb) |
| **Compute** | Notebook: CPU |
| **Level** | Intermediate |

## The question and the set-up

**Question.** The [pilot](/geoai/soil-moisture/pilot-ten-stations/) with ten stations failed at new stations: it could follow the ups and downs, but not the *level* (how wet a place is on average). Do soil and terrain maps fix this, and do more training stations help?

This notebook uses **no images**. It sets the bar that satellite images have to beat. The same test with images from three frozen models is in [soil_moisture_model_comparison.ipynb](/geoai/soil-moisture/model-comparison/).

**Main findings**
1. **Soil maps help reliably, but little.** Taking the level from soil maps lowers the error at unseen stations from 0.092 to 0.086 m³/m³. They explain only 19 % of the differences in level between stations.
2. **Terrain adds nothing** that can be measured here.
3. **More stations help up to about 40.** With weather, soil and terrain, the error falls from 0.101 (9 stations) to 0.089 (40), and stays there (0.089 with 108).
4. **The changes over time are the easy part.** Weather alone follows them with a mean correlation of 0.85. The level remains the unsolved part.

**How to read "reliable":** the 95 % interval of a difference excludes zero. Intervals come from resampling the 121 stations.

## 1. Setup
Scores are read from `results/`. The maps and scatter plots also need the private data folder on the cluster, because the Mesonet readings may not be shared.

## 2. Data

| Data | Source | Used as |
|---|---|---|
| Soil moisture at 5 cm | New York State Mesonet, mean of 15:00 to 17:00 UTC | target |
| Rain, air temperature, sunshine | the same stations | changes over time |
| Clay, silt, sand, organic matter, density, water conductivity, water content limits, pH; 0-5 and 30-60 cm | POLARIS soil maps, 30 m, mean of 3 x 3 pixels | level |
| Elevation, slope, wetness index, position above the surroundings, roughness, convergence, landform | station record and Geomorpho90m, 90 m | level |

**Days.** April to October, 2017-2024, soil not frozen, satellite image at most 20 % cloudy: 16,708 station-days. Days with images were chosen so that images can be added on the same days.

**Stations.** 121. One of 122 (`LKPL`) was dropped before any test because it has one year of data only. The pilot stations were picked for good records; here all others are included, so this is the harder and more realistic case.

![2. Data](/assets/portfolio/tutorials/soil-moisture--all-stations-soil-maps-01.webp){: loading="lazy"}

**Figure A1.** The 121 stations of the New York State Mesonet used here. a, mean 5 cm soil moisture on clear days, April to October 2017-2024; circles: the ten pilot stations. b, sand content from the POLARIS soil map. c, error of the station level when it is predicted from soil maps for stations that were left out of training. Soil moisture in m³ of water per m³ of soil.

**What it shows.** The level differs strongly between stations (standard deviation 0.084 m³/m³), often between neighbours. There is no smooth pattern over the state that a model could follow; the level is a local property. In (c), blue and red also sit side by side: the remaining error is local too.

## 3. Methods

**Two parts of the problem.** Soil moisture at a station is split into its **level** (the mean of the station) and the **changes** around it.

* **One model:** a random forest (200 trees) gets all inputs at once and predicts soil moisture directly.
* **Two parts:** a ridge regression predicts the level from the maps, one value per station. A random forest predicts the changes from season and weather. The two are added. This avoids a weakness of the one-model version: with only about 109 training stations, a forest can recognise each station by its map values and learn it by heart. A forest for the level was also tried (see the full table).

**Weather inputs.** Rain of today before 15 UTC and of the past 1 to 60 days, days since the last real rain, three rain indices that fade with time, and mean temperature and sunshine of the past 1, 7 and 30 days. They end before the satellite passes.

**Tests.** The station that is scored is never in the training data.
* **Single stations left out:** ten groups of 12 or 13 random stations, three different draws, averaged.
* **Whole regions left out:** ten compact regions. A neighbour can then not give the answer away.

**Scores**, per station and then averaged: **RMSE** (typical error, lower is better), **error of the level** (size of the mean error), ***r*** (how well the changes are followed), **amplitude** (size of the predicted changes; 1 is right), and **level R²** (share of the level differences between stations that is explained; 0 means no better than the average).

**Fixed before scoring:** inputs, models, groups and random draws. The scoring script was first run on made-up data with a known answer (`all_test.py selftest`), which it recovered.

## 4. Do soil and terrain maps help at a new station?

![4. Do soil and terrain maps help at a new station?](/assets/portfolio/tutorials/soil-moisture--all-stations-soil-maps-02.webp){: loading="lazy"}

**Figure A2.** Error at stations that were not used for training, by input (no images). a, root mean square error. b, size of the mean error of a station (its level). c, difference to weather alone; left of zero is better. Means over 121 stations with 95 % bootstrap intervals over stations. Last three rows: the level comes from a linear model of the maps and the changes over time from weather; all other rows with several inputs: one random forest on everything.

**Table 1. All scores**

**Interpretation**

* **Soil maps are the only addition that helps reliably**, and only when they are used for the level alone: -0.006 [-0.010, -0.002] with single stations left out and -0.007 [-0.011, -0.003] with whole regions left out. That the gain survives in unseen regions suggests a real link between soil and moisture, not a neighbour effect.
* **The gain is small.** The error of the level falls from 0.066 to 0.060 m³/m³. It is still the larger problem: if every level were right, the total error would be about 0.054 instead of 0.086.
* **How the maps are used matters.** In one big forest, soil and terrain bring no reliable gain (-0.003 [-0.009, +0.003]).
* **Terrain does not help** (-0.001 [-0.003, +0.001]). At 90 m, the maps may be too coarse for a sensor that sits in one spot.
* **Coordinates do not help either** (+0.000 [-0.002, +0.003]), as expected from the patchy map.

**What this does not show.** The soil values come from a map, not from the ground at the sensor. A poor result for the map does not mean that soil is unimportant.

## 5. Why is the level so hard?

![5. Why is the level so hard?](/assets/portfolio/tutorials/soil-moisture--all-stations-soil-maps-03.webp){: loading="lazy"}

**Figure A3.** Why the level of a station is hard to predict. a, rank correlation of the station level (mean soil moisture) with soil properties (brown) and terrain (green), with 95 % bootstrap intervals; filled: the interval excludes zero. b, level against sand content, one point per station. c, level of stations left out of training, predicted from soil maps, against the measured level; the line marks perfect agreement.

**Interpretation**

* **The links make physical sense.** Stations on clay and silt are wetter; sandy soils that drain fast are drier. Hollows tend to be wetter than rises.
* **But each link is weak**, with rank correlations of about 0.4 at most. At the same sand content, levels differ by 0.2 m³/m³ and more (b).
* **Predictions stay near the average** (c). Very wet stations are predicted too dry and dry ones too wet (correlation of error and level -0.91). The largest errors are at `BSPA` and `JOHN`, both much wetter than their soil suggests; the smallest are at `ILAK` and `HART`, close to average.

**Possible reasons**, not tested here: the map differs from the soil at the station; the local water table; the plants around the sensor; and differences between single sensors. The last one would set a limit that no map or image can pass.

## 6. Do more training stations help?

![6. Do more training stations help?](/assets/portfolio/tutorials/soil-moisture--all-stations-soil-maps-04.webp){: loading="lazy"}

**Figure A4.** Do more training stations help? Error at unseen stations against the number of stations used for training (random draws, three repeats). a, all 121 stations. b, only the ten stations of the pilot, which was trained on nine. c, paired change against training on nine stations, all 121 stations; filled: the interval excludes zero. Bars: 95 % bootstrap intervals over stations.

**Interpretation**

* **Yes, up to about 40 stations.** Going from 9 to 40 changes the error by -0.012 [-0.017, -0.007] with weather, soil and terrain. From 40 to 108 the change is -0.000 [-0.004, +0.003], not reliable. For weather alone the gain is smaller (-0.008 [-0.010, -0.006] from 9 to 108).
* **This corrects the pilot.** With three to nine stations, it saw no gain from adding stations. It was too small to see one.
* **The maps need stations.** With nine stations they do not help at all (0.101 against 0.100): nine points are too few to learn how soil relates to moisture.
* **For the ten pilot stations** (b) the intervals are too wide to say anything. They are also harder than average, so the pilot's errors at new stations look worse than those of the whole network.

**Note.** These errors are not directly comparable with the pilot notebook: that one kept only days that were clear at the station itself.

## 7. What this means

* **Bar for the images.** At an unseen station, Prithvi has to beat 0.086 m³/m³ (soil for the level, weather for the changes), not the weaker weather-only score.
* **Where images could help.** Weather already follows the changes well, so the open question is whether an image shows something about the *level* that soil maps miss.
* **For use today.** For a place without a sensor, combine a soil map with weather and expect a typical error near 0.09 m³/m³. A few local readings helped far more in the pilot than any map does here.

## 8. Limits
* New York State only, clear days from April to October.
* The weather was measured at the station itself. Gridded weather would be less exact, so these errors are optimistic for a place without a station.
* Several inputs were compared without correction for the number of comparisons. The soil result holds in both tests; small differences between other rows should not be read as real.
* Which of the two ways of using the maps is better was seen in these same data. Both were planned in advance.

## 9. Files
`static_all.py` and `weather_all.py` read the inputs, `all_test.py` computes the scores, `figures_all_stations.py` draws the figures (PNG at 600 dpi and PDF, at most 180 mm wide, in `figures/all_stations/`), and `build_notebook_all_stations.py` writes this notebook. `download_all.py` and `embed_all.py` belong to the image test in [soil moisture model comparison](/geoai/soil-moisture/model-comparison/).
{% endraw %}

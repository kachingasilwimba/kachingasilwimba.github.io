---
layout: tutorial
title: "Getting started"
permalink: /geoai/soil-moisture/getting-started/
description: "What the soil moisture project asks, how the tests are kept honest, and what has been found so far."
track: soil-moisture
number: 0
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/README.md
image: /assets/portfolio/tutorials/soil-moisture--ground-from-above-01.webp
minutes: 3
level: "Beginner"
compute: ""
---
{% raw %}
> What the soil moisture project asks, how the tests are kept honest, and what has been found so far.

| **Question** | Can satellite images tell how wet the top 5 cm of the soil is, and do they add anything to weather and soil maps? |
| **Repository** | [soil-moisture-hls-prithvi](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi) |
| **Level** | Beginner |

## Why this is hard

Satellites that take ordinary images see plants and bare ground, not the water in the soil. Two different things must be predicted. The **level** is how wet a place is on average, which depends on soil, slope and drainage. The **changes** are the ups and downs with rain and drying. A model can do well on one and fail on the other.

## How the tests are kept honest

- **Whole years or whole stations are left out**, never random days, because neighbouring days look alike.
- **The image models are frozen in every lesson but the last.** They were pretrained on other data and never see a soil moisture reading; a simple regression sits on top. The last lesson trains them lightly.
- **Every result is compared with a version without images:** weather with the known level, or weather with soil maps.
- **Differences are paired by station**, with 95 % intervals. A difference is called reliable if its interval excludes zero.

## What has been found so far

1. **Where a station already has a record, images add to weather.** The error in an unseen year falls from 0.061 to 0.055 m³/m³ with Prithvi-600M-TL.
2. **Which model is best depends on the image.** Prithvi leads on HLS, the kind it was pretrained on; TerraMind-L leads on original 10 m Sentinel-2 with all bands.
3. **New places stay unsolved.** No image model reliably beats soil maps and weather there, because the average wetness of a new place cannot be read from the images.
4. **The visible signal is local and weak.** Single colours follow moisture best within 200 m of the station.
5. **Yet the models need the wide view.** Averaging their features over 320 m instead of 960 m does not help any model, and makes two of three worse.
6. **Light training helps, extra dates do not.** Fine-tuning lowers the error of Prithvi on HLS in an unseen year from 0.061 to 0.057 m³/m³, from images alone. Two earlier images add nothing reliable.

## The lessons in this series

1. [Soil moisture from HLS images with Prithvi: pilot at ten stations](/geoai/soil-moisture/pilot-ten-stations/): Predict soil moisture at ten stations from frozen Prithvi embeddings, weather and simple indices, in unseen years and at unseen stations.
2. [Soil moisture at unseen stations: 121 stations, soil maps and terrain](/geoai/soil-moisture/all-stations-soil-maps/): Set the bar that satellite images have to beat, with weather, soil maps and terrain at 121 stations.
3. [Which image model reads soil moisture best? Prithvi-600M-TL, TerraMind-L and OlmoEarth-L](/geoai/soil-moisture/model-comparison/): Compare frozen Prithvi-600M-TL, TerraMind-L and OlmoEarth-L on the same images, then repeat the test with original Sentinel-2 images.
4. [What does the ground around the stations look like?](/geoai/soil-moisture/ground-from-above/): Look at the stations from above: dry and wet days, the seasons, land cover, and how far from the station the moisture signal reaches.
5. [Where should the model look?](/geoai/soil-moisture/where-to-look/): Change what the models look at: windows from 160 m to 2.2 km, open ground only, and the departure from the usual look of the place.
6. [Does Prithvi get better with several dates, or with fine-tuning?](/geoai/soil-moisture/fine-tuning/): Give Prithvi-600M-TL one or three dates, frozen and lightly fine-tuned, and compare it with fine-tuned TerraMind-L and a small network trained from scratch.

## Data and credits

Soil moisture and weather: New York State Mesonet, on request; the readings are not published here. Images: NASA Harmonized Landsat Sentinel-2, and modified Copernicus Sentinel data 2017-2024. Land cover: © ESA WorldCover project 2021. Soil: POLARIS. Terrain: Geomorpho90m.
{% endraw %}

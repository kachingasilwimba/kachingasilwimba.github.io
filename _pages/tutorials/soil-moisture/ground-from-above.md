---
layout: tutorial
title: "What does the ground around the stations look like?"
permalink: /geoai/soil-moisture/ground-from-above/
description: "Look at the stations from above: dry and wet days, the seasons, land cover, and how far from the station the moisture signal reaches."
track: soil-moisture
number: 4
source: https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_ground_images.ipynb
image: /assets/portfolio/tutorials/soil-moisture--ground-from-above-01.webp
minutes: 8
level: "Beginner"
compute: "No training of the image models; notebook: CPU"
---
{% raw %}
> Look at the stations from above: dry and wet days, the seasons, land cover, and how far from the station the moisture signal reaches.

| **Question** | What does the ground around the stations look like, and can soil moisture be seen? |
| **Data** | 9,398 Sentinel-2 images at 10 m; the 119 stations with at least 30 images are analysed; ESA WorldCover land cover |
| **Notebook** | [`notebooks/soil_moisture_ground_images.ipynb`](https://github.com/kachingasilwimba/soil-moisture-hls-prithvi/blob/main/notebooks/soil_moisture_ground_images.ipynb) |
| **Compute** | No training of the image models; notebook: CPU |
| **Level** | Beginner |

## The question and the set-up

**Question.** The models in the other notebooks turn images into numbers. Here we look at the images themselves: what surrounds the 119 soil moisture stations, how it changes with the season and between dry and wet days, and whether soil moisture can be seen at all.

**Main findings**
1. **Stations stand on open ground, in a wooded state.** Within 50 m, 63 % of the land is grass and 27 % cropland. Within 3.3 km, 64 % is trees.
2. **Dry and wet days can look clearly different, on grass.** Lawns and meadows turn brown while the forest next to them hardly changes. On crop fields, sowing and harvest can hide the effect of water.
3. **On dry days the ground is brighter in red and shortwave infrared,** on wet days darker. The changes are a few per cent.
4. **The signal is local.** It is strongest within 200 m of the station and mostly gone beyond 500 m.
5. **The look of a place says little about how wet it is on average.** Stations on grass and on cropland have nearly the same median moisture, with a wide spread in both.

**How to read "reliable":** the 95 % interval, from resampling the stations, excludes zero.

## 1. Methods
**Images.** 9,398 original Sentinel-2 images (Level-2A, 10 m), April to October 2017-2024, clear at the station; the same as in the Sentinel-2 test of [soil moisture model comparison](/geoai/soil-moisture/model-comparison/). All true-colour images have the same brightness scale, so they can be compared. Clouds, their edges and shadows are taken out of the numbers with the HLS mask of the same overpass.

**Land cover.** ESA WorldCover 2021, 10 m.

**Choice of the examples.** By rule, not by hand; the rule is in each caption.

**Indices.** Greenness and leaf water, from reflectance <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mi>&#x003C1;</mi></mrow></math>:


<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><mrow><mi mathvariant="normal">N</mi><mi mathvariant="normal">D</mi><mi mathvariant="normal">V</mi><mi mathvariant="normal">I</mi></mrow><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>&#x003C1;</mi><mrow><mi>N</mi><mi>I</mi><mi>R</mi></mrow></msub><mo>&#x02212;</mo><msub><mi>&#x003C1;</mi><mrow><mi>r</mi><mi>e</mi><mi>d</mi></mrow></msub></mrow><mrow><msub><mi>&#x003C1;</mi><mrow><mi>N</mi><mi>I</mi><mi>R</mi></mrow></msub><mo>&#x0002B;</mo><msub><mi>&#x003C1;</mi><mrow><mi>r</mi><mi>e</mi><mi>d</mi></mrow></msub></mrow></mfrac><mo>&#x0002C;</mo><mspace width="2em" /><mrow><mi mathvariant="normal">N</mi><mi mathvariant="normal">D</mi><mi mathvariant="normal">M</mi><mi mathvariant="normal">I</mi></mrow><mo>&#x0003D;</mo><mfrac><mrow><msub><mi>&#x003C1;</mi><mrow><mn>0.87</mn></mrow></msub><mo>&#x02212;</mo><msub><mi>&#x003C1;</mi><mrow><mn>1.6</mn></mrow></msub></mrow><mrow><msub><mi>&#x003C1;</mi><mrow><mn>0.87</mn></mrow></msub><mo>&#x0002B;</mo><msub><mi>&#x003C1;</mi><mrow><mn>1.6</mn></mrow></msub></mrow></mfrac></mrow></math></div>



**Link with soil moisture.** Median reflectance is taken in rings around each station. At each station the season (yearly and half-yearly wave) is removed from both the image value and the 5 cm moisture, and the two remainders are correlated. Every distance uses the same images. Then the mean over stations is taken, with a 95 % interval from 10,000 resamples of the stations.

## 2. The stations from above

![2. The stations from above](/assets/portfolio/tutorials/soil-moisture--ground-from-above-01.webp){: loading="lazy"}

**Figure D1.** What the ground looks like in summer: 18 of the stations, at equal steps from the driest to the wettest average soil moisture. For each the June to August image with the least haze. True colour, 10 m pixels, 1.28 km wide; all images have the same brightness scale. Ring: the station. Title: station code and the most common land cover within 100 m (ESA WorldCover 2021).

### Interpretation
Most stations stand on a small open patch: a meadow, a field edge, the grounds of a school or an airfield. Forest, roads, roofs or water begin within a few hundred metres. From the driest to the wettest station there is no trend that the eye could use: green meadows appear in every row.

**What this does not show.** Drainage, soil type and ground water, which set the average moisture, are below the surface.

## 3. The same ground, dry and wet

![3. The same ground, dry and wet](/assets/portfolio/tutorials/soil-moisture--ground-from-above-02.webp){: loading="lazy"}

**Figure D2.** The same ground on a dry and on a wet day: the four stations with the largest contrast in 5 cm soil moisture between two nearly cloud-free images at most 20 days apart within the year (years can differ), May to September. First two columns: true colour. Next two: shortwave infrared, near infrared and red shown as red, green and blue; green is dense vegetation, pink to brown is bare or dry ground. Last: change of the leaf water index NDMI; blue is wetter. 0.96 km wide; ring: the station.

### Interpretation
- **SOME** is the clearest case: on the dry day lawns and fields are brown, on the wet day green. The forest to the west looks the same on both days, because trees reach deeper water.
- **WALL** shows the same more weakly, mainly on the meadows in the south.
- **ESSX** is mixed. Several fields are greener on the wet day, but others were bare then, so the leaf water index falls there.
- **WARS** goes the other way: the large field next to the station shows less leaf water on the wet day. What stood on the field differed between the two years, and that outweighs the water in the soil.

**What this does not show.** The typical size of the effect. These are the largest contrasts of all stations, and most pairs come from different years, so crops and mowing differ as well. Section 6 uses all images.

## 4. The year seen from above

![4. The year seen from above](/assets/portfolio/tutorials/soil-moisture--ground-from-above-03.webp){: loading="lazy"}

**Figure D3.** The year seen from above at four stations: those with the largest share of trees, grass, cropland and built-up land within 300 m. For each month, from any year: the image closest to the 15th among the less hazy half of the nearly cloud-free ones. True colour, same brightness scale, 0.96 km wide; ring: the station.

### Interpretation
The season changes the look of the ground more than moisture does. Leaves open between May and June and colour in October; grass is pale in April; crop fields change from strip to strip. A model that reads soil moisture from images must first tell these changes from those caused by water. This is why the season is removed in section 6.

**What this does not show.** One single year: the images of a row can come from different years.

## 5. What covers the ground?

![5. What covers the ground?](/assets/portfolio/tutorials/soil-moisture--ground-from-above-04.webp){: loading="lazy"}

**Figure D4.** What covers the ground (ESA WorldCover 2021, 10 m). a, mean share of each cover around the stations, for three distances. b, average soil moisture (days with a clear image) of each station by the main cover within 50 m; line: median; in brackets: number of stations. Covers that lead at fewer than five stations are not shown.

### Interpretation
- **The station is not like its surroundings.** Trees cover 9 % of the land within 50 m, 47 % within 500 m and 64 % within 3.3 km. The average of a whole 6.7 km image therefore describes mostly forest, while the sensor lies under grass.
- **Cover does not give the level.** The median moisture is 0.245 m³/m³ on grass and 0.255 on cropland, but stations with the same cover differ by 0.081 (standard deviation). This fits the finding that no image model predicts the level of a new station.

**What this does not show.** Moisture under forest: only 7 stations have mainly trees within 50 m. The map is from 2021 and can confuse grass and cropland.

## 6. Can soil moisture be seen?

![6. Can soil moisture be seen?](/assets/portfolio/tutorials/soil-moisture--ground-from-above-05.webp){: loading="lazy"}

**Figure D5.** Can soil moisture be seen? a, correlation over time between what the image shows and 5 cm soil moisture, after the season is taken out of both; mean of 119 stations with 95 % bootstrap intervals, by distance from the station. b, change of reflectance within 50 m of the station from the driest to the wettest fifth of its days, in % of the station mean; season taken out as in a. Bands: 95 % intervals of the outer two fifths.

### Interpretation
- **Yes, but weakly.** Within 50 m, wetter soil goes with more leaf water (+0.26 [+0.22, +0.29]), more green (+0.19 [+0.15, +0.23]), less red light (-0.18 [-0.22, -0.15]) and less shortwave infrared (-0.27 [-0.30, -0.23]). All are reliable. A single index explains only a small part of the changes, so the image models must combine many cues.
- **The signal is local.** At 0.5 to 1.5 km the link with greenness and leaf water is gone (-0.01 [-0.05, +0.03] for leaf water). The drop from the first ring is reliable for all four measures. A weak link with shortwave infrared remains (-0.08 [-0.12, -0.04]).
- **The colours fit.** On the driest fifth of days, shortwave infrared (2.2 µm) is +7.0 % [+5.7, +8.4] and red +7.3 % [+5.6, +9.1] against the station mean; on the wettest fifth -6.9 % [-8.0, -5.8] and -6.5 % [-7.9, -5.1]. Near infrared moves the other way. This is the pattern of plants that lose water and green, and of darker wet soil.

**What follows for the models.** The station patch of 960 m that they read is much wider than the area that carries the signal. A smaller patch of 200 to 400 m from the 10 m images may work better. This was not tested.

**What this does not show.**
- *Whether the satellite sees water in the soil or plants reacting to it.* Under grass, probably mostly the plants.
- *Why the signal fades with distance.* Rain differs little over 1 km, but the share of trees rises, and trees react less. Both distance and cover may play a part.
- *Cause.* Haze, mowing and temperature also change the colours.

## 7. Conclusions
1. **Look close to the station.** The useful signal lies within about 200 m, on open ground.
2. **Expect images to follow changes, not levels.** Dry spells are visible; the average wetness of a place is not.
3. **Next test:** give the models a smaller station patch at 10 m and see if the error falls.

## 8. Limits
- Clear days only, April to October; thin haze can remain.
- Stations stand mostly on grass, so forest is hardly covered.
- Several measures and distances were compared without correction.

## 9. Files
`ground_features.py` measures the rings, `worldcover.py` fetches the land cover, `figures_ground.py` draws the figures (PNG at 600 dpi and PDF, in `figures/ground/`), `build_notebook_ground.py` builds this notebook. The images and the Mesonet readings are not included. Contains modified Copernicus Sentinel data 2017-2024; land cover © ESA WorldCover project 2021.
{% endraw %}

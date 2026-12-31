---
layout: tutorial
title: "What moves a Prithvi-EO-2.0-600M-TL embedding: the image, the date, the location, or the satellite?"
permalink: /geoai/foundation-models/date-location-stability/
description: "Switch the date and location inputs of Prithvi-600M-TL on and off, then measure how far its embedding of a place moves between clear days and between satellites."
track: foundation-models
number: 19
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_date_location_stability.ipynb
image: /assets/portfolio/tutorials/foundation-models--date-location-stability-01.webp
minutes: 16
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Switch the date and location inputs of Prithvi-600M-TL on and off, then measure how far its embedding of a place moves between clear days and between satellites.

| **Question** | What moves an embedding: the image, the date, the location or the satellite? |
| **Data** | HLS images of the three hurricane study areas; nothing new downloaded |
| **Notebook** | [`notebooks/prithvi600_date_location_stability.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/prithvi600_date_location_stability.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Two questions.** (1) The model is told the date and location of every image. How much of the embedding comes from them? (2) How much does the embedding of a place move from one clear day to another when nothing much has happened on the ground? The answers set the noise level for every use of these embeddings to detect change.

## Findings

1. **The date input is switched off in the released model.** Its learned weight is 3.4 x 10^-7 (location: 0.024). A wrong month or year changes the embedding by no more than rounding error. The smaller 300M-TL model has the same property (1.3 x 10^-6).
2. **The location input has a small effect.** Leaving it out moves an embedding by 0.2-0.4 % of the distance between two places. It adds -0.01 to +0.05 to the R² with which latitude and longitude can be read back, which is 0.51-0.77 without it: most of what the embedding knows about location comes from the image.
3. **The hurricane damage results do not depend on either input.** Without them the forest-damage AUC changes by at most 0.002.
4. **Embeddings are stable, but not perfectly.** Two clear looks at one place within four weeks differ by 11-13 % of the distance between two places, and 49-70 % of images find the same place again among thousands, against 2-5 % for plain reflectance.
5. **The satellite matters.** Landsat and Sentinel-2 images of one place on one day differ by 1.0-1.3 x 0.001, in two of three areas more than two Landsat images 16-30 days apart. Most of this is one fixed shift; removing it cuts the difference by 84-87 %.
6. **At the scale of whole chips, a hurricane does not stand out from the season.** The change across landfall is no larger than across the same dates of a storm-free year, where that can be tested (Ida, Michael).

## Methods

**Model.** Prithvi-EO-2.0-600M-TL, frozen (no training). The input is a 224 x 224 px image (6.7 km) with six HLS bands at 30 m. The date (year, day of year) and the location (latitude, longitude) are turned into wave patterns, multiplied by one learned weight each, and added to every image patch before the first layer. The embedding of a chip is the mean of its last-layer patch tokens.

**Images.** Harmonized Landsat Sentinel-2 images of the three hurricane study areas: Ida (Louisiana, 2021; storm-free year 2019), Laura (Louisiana, 2020; 2022) and Michael (Florida and neighbours, 2018; 2021). Nothing new was downloaded.

**Distance.** 1 − cosine similarity: 0 means the same embedding. The numbers are small, so each is compared with the median distance between two different places of the same area.

| | Test 1: date and location | Test 2: repeated looks |
|---|---|---|
| Images | four-week cloud-free composites before and after landfall | single overpasses |
| Chips | 1,652.0 / 311.0 / 1,852.0 (Ida / Laura / Michael): at least 75 % clear and on land in all four composites | 1,309.0 / 1,076.0 / 868.0 chips, 6,995.0 / 3,797.0 / 6,994.0 images: at least 98 % clear, under 30 % water, seen at least twice |
| Change | the same image with a wrong, or no, date or location | the same place on another day, or from the other satellite on the same day |
| Held fixed | the image | the place; also repeated with one and the same date for all images, and with no date and location |
| Compared with | distance before-after, distance between places | distance between places; change across landfall |

**Further measures.**
* *Location and tree cover from the embedding:* ridge regression with whole 40 km blocks held out (5 folds); R².
* *Forest damage:* AUC of the storm effect (change in the storm year minus change in the storm-free year) for patches the US Forest Service mapped as damaged against undamaged, recomputed without date and location.
* *Satellite offset:* the mean difference between the Sentinel-2 and the Landsat embedding of the same chip on the same day, estimated on other blocks of ground (or on the other two hurricanes) and added to the Landsat embedding.
* *Finding a place again:* for up to 2,000 images per area, the most similar image from any other day; a hit is within 1 km.
* *Storm against noise:* pairs of Sentinel-2 images only, so that the satellite offset cannot pass for damage.

**Uncertainty.** 95 % intervals from 2,000 bootstrap draws of whole blocks of ground (40 km; 20 km for forest patches), because neighbouring chips are not independent; 500 draws for the offset. A chip with many image pairs counts once. Differences between two settings are paired. There is no correction for the number of comparisons.

**Checks.** The recomputed embeddings match the stored ones (largest distance below 10^-6). Everything runs in 32-bit precision, because the effects are small. The weights were read directly from the released checkpoint file. If the area has more usable images than 7,000, chips seen by both satellites on one day are taken first and the rest are drawn at random. Unclear pixels are set to the chip's own mean in test 2.
Test 2 was planned with the date fixed as a control; the satellite offset and its removal were added after the first result.

# Test 1 · Date and location
## Step 1 · Same image, different date or location

**How to read it.** Panel a has a logarithmic scale: each grid line is ten times the previous one. In panels b-e compare filled with open marks: the same height means that the input does not matter.

![Test 1 · Date and location](/assets/portfolio/tutorials/foundation-models--date-location-stability-01.webp){: loading="lazy"}

**Figure M1.** What the date and location inputs do in Prithvi-EO-2.0-600M-TL. a, Distance between the embedding of an image with its correct date and location and the embedding of the same image with one input changed (median over 1652.0 / 311.0 / 1852.0 chips for Ida / Laura / Michael; 95 % intervals from 40 km blocks, mostly smaller than the marks). Shaded: changes of the date; its learned weight in the released model is 3.4 × 10⁻⁷. Below the line, for scale: the after image instead of the before image, and the median distance between two different places. b-d, R² of ridge regressions from the embedding on held-out 40 km blocks, with (filled) and without (open) date and location. e, Separation of damaged from undamaged forest by the storm effect, with and without the inputs; line: guessing. Bars: 95 % intervals.

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| before to after (as used) | 26.931 % | 15.316 % | 21.151 % |
| before to after, no date or location | 27.304 % | 15.267 % | 21.203 % |
| other image, same date and location | 26.931 % | 15.312 % | 21.151 % |
| pre\|1 degree north | 0.006 % | 0.004 % | 0.006 % |
| pre\|Central Europe | 0.647 % | 0.500 % | 0.780 % |
| pre\|another chip's location | 0.014 % | 0.004 % | 0.009 % |
| pre\|date of after | 0.000 % | 0.000 % | 0.000 % |
| pre\|half a year off | 0.000 % | 0.000 % | 0.000 % |
| pre\|no date | 0.000 % | 0.000 % | 0.000 % |
| pre\|no location | 0.382 % | 0.206 % | 0.188 % |
| pre\|none | 0.382 % | 0.206 % | 0.188 % |
| pre\|other state | 0.050 % | 0.027 % | 0.040 % |
| pre\|year of storm-free | 0.000 % | 0.000 % | 0.000 % |

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| canopy | 0.001 [0.000, 0.001] | 0.001 [-0.001, 0.004] | 0.001 [0.000, 0.001] |
| lat | 0.034 [0.025, 0.046] | -0.012 [-0.028, 0.001] | 0.011 [0.007, 0.017] |
| lon | 0.047 [0.035, 0.063] | 0.020 [0.011, 0.037] | 0.052 [0.037, 0.077] |

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| d_base | 0.0012 [0.0003, 0.0021] | 0.0013 [0.0007, 0.0019] | 0.0009 [-0.0003, 0.0051] |
| d_storm | -0.0006 [-0.0010, 0.0001] | 0.0005 [0.0001, 0.0010] | -0.0003 [-0.0012, 0.0007] |
| effect | -0.0017 [-0.0026, -0.0005] | -0.0001 [-0.0007, 0.0005] | 0.0003 [-0.0007, 0.0034] |

### Interpretation

**The date does nothing.** With the date of another month, another season or another year the embedding stays the same to about ten decimal places, which is rounding error. The reason is visible in the model: during pretraining the weight of the date signal shrank to 3.4 x 10^-7. This is a property of the released model and not a fault in our code; the weight was read from the original file.

**Location does a little.** Without it, embeddings move by 0.2-0.4 % of the distance between two places; claiming that the image lies in Central Europe moves them by 0.5-0.8 %. The input is used, though: with it, latitude and longitude can be read slightly better (reliably in five of six tests, by up to 0.05 in R²).
But even without it R² is 0.51-0.77. The model recognises regions by their landscape.

**Consequences.** The before-to-after changes and the damage scores of this project come from the images: AUC of the storm effect 0.65 / 0.63 / 0.81 with and 0.65 / 0.63 / 0.81 without the inputs (Ida / Laura / Michael). This is the opposite of OlmoEarth-L, where the month alone produced 91-95 % of the change.

**What it does not show.** The test covers frozen embeddings of single images. In fine-tuning, the weights could grow again. It also means that the model cannot use the date to tell a normal autumn from a hurricane; it has to see the season in the image.

# Test 2 · Repeated looks at the same ground
## Step 2 · An example

![Test 2 · Repeated looks at the same ground](/assets/portfolio/tutorials/foundation-models--date-location-stability-02.webp){: loading="lazy"}

**Figure M2.** Repeated looks at one 6.7 km chip (tile T17RLN, autumn 2021, no hurricane between the images). a, Sentinel-2; b, Landsat on the same day; c, Sentinel-2 20 days later; d, another chip at the median distance from a. Bottom, distance of each 480 m patch from image a. Same brightness scale in all images. Chosen by a fixed rule: the chip whose same-day distance is closest to the median of its storm, among those with a third clear look.

### Interpretation

The two images of the same day show the same ground, yet the embedding differs a little nearly everywhere, by a similar amount in most patches. After 20 days with the same satellite the whole-chip distance is 0.9 x 0.001 against 1.0 x 0.001 on the same day, but here it is concentrated in a few patches, such as the pond at the left edge, which has changed colour.
Another place is about 10 times farther away. One chip only illustrates; the next steps measure this over all chips.

## Step 3 · How far does an embedding move when no storm has passed?

**How to read it.** Lower is more stable. "Same day" has only the two satellites as a cause. Logarithmic scale.

![How far does an embedding move when no storm has passed?](/assets/portfolio/tutorials/foundation-models--date-location-stability-03.webp){: loading="lazy"}

**Figure M3.** Distance between two looks at the same chip on different days, with no hurricane between them (both images inside one four-week window), by days apart and by satellite pair. Marks: median over chips (mean over the pairs of a chip); bars: 95 % intervals from 40 km blocks. Dashed: median distance between two different chips. Classes with fewer than 20 chips are left out. Logarithmic scale.

|  | storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|---|
| sensors | days |  |  |  |
| Landsat and Sentinel-2 | 1-5 | 1.61 [1.53, 1.70] | 1.62 [1.49, 1.70] | 1.46 [1.38, 1.60] |
| 11-15 | 2.88 [2.69, 3.28] | 1.80 [1.71, 2.04] | 1.66 [1.53, 1.95] |  |
| 16-30 | 3.10 [2.87, 3.76] | 2.43 [1.69, 3.99] | 1.64 [1.50, 1.78] |  |
| 6-10 | 3.02 [2.03, 4.17] | 1.30 [1.27, 1.34] | 2.27 [1.68, 2.87] |  |
| same day | 1.27 [1.18, 1.34] | 1.33 [1.25, 1.40] | 1.02 [0.95, 1.08] |  |
| Landsat twice | 1-5 | too few chips | 0.61 [0.54, 0.81] | 0.19 [0.10, 0.81] |
| 16-30 | 1.25 [0.90, 1.99] | 0.60 [0.48, 0.90] | 0.29 [0.26, 0.35] |  |
| 6-10 | 1.75 [1.20, 3.07] | 0.78 [0.72, 0.82] | 0.56 [0.34, 1.25] |  |
| Sentinel-2 twice | 1-5 | 0.82 [0.70, 0.94] | 1.01 [0.58, 1.35] | 1.20 [1.01, 1.47] |
| 11-15 | 1.19 [0.95, 1.48] | 1.89 [1.49, 2.47] | 0.85 [0.67, 1.03] |  |
| 16-30 | 2.37 [2.12, 2.79] | too few chips | 1.36 [1.21, 1.58] |  |
| 6-10 | 1.90 [1.42, 2.40] | 1.36 [1.13, 1.90] | 0.77 [0.59, 1.13] |  |
| all | 1-5 | 1.34 [1.25, 1.44] | 1.41 [1.28, 1.55] | 1.18 [1.05, 1.38] |
| 11-15 | 1.74 [1.50, 1.99] | 1.84 [1.71, 2.13] | 1.16 [1.03, 1.31] |  |
| 16-30 | 2.31 [2.08, 2.56] | 0.69 [0.50, 1.14] | 1.33 [1.18, 1.47] |  |
| 6-10 | 1.86 [1.54, 2.47] | 1.24 [1.02, 1.34] | 1.02 [0.76, 1.57] |  |
| all | 1.72 [1.53, 1.87] | 1.39 [1.33, 1.48] | 1.20 [1.08, 1.36] |  |
| same day | 1.27 [1.18, 1.34] | 1.33 [1.25, 1.40] | 1.02 [0.95, 1.08] |  |

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| no date or location | 1.73 [1.55, 1.89] | 1.40 [1.33, 1.48] | 1.20 [1.09, 1.37] |
| own date and location | 1.72 [1.53, 1.87] | 1.39 [1.33, 1.48] | 1.20 [1.08, 1.36] |
| same date for all | 1.72 [1.53, 1.87] | 1.39 [1.33, 1.48] | 1.20 [1.08, 1.36] |

### Interpretation

**A place stays recognisable.** Over all pairs within four weeks the distance is 1.2-1.7 x 0.001, or 11-13 % of the distance between two places.

**There is a floor that has nothing to do with the ground.** On the same day the two satellites already differ by 1.0-1.3 x 0.001. Two Landsat images 16-30 days apart differ by 0.3-1.3 x 0.001: less than the same-day difference for Laura and Michael, and about the same for Ida. For small changes, the choice of satellite can matter more than weeks of time.

**Time adds to it, unevenly.** Distances do not grow steadily with the days, because each class holds different chips and dates; haze, sun angle and wet ground also differ. The classes should not be read as a growth curve.

**The date input plays no part**, as expected from step 1: with one date for all images the numbers are the same.

## Step 4 · The satellite offset, and finding a place again

![The satellite offset, and finding a place again](/assets/portfolio/tutorials/foundation-models--date-location-stability-04.webp){: loading="lazy"}

**Figure M4.** The two satellites and the identity of a place. a, Distance between a Landsat and a Sentinel-2 image of the same chip on the same day: as is, after adding one fixed vector to all Landsat embeddings (estimated on other blocks of ground), and with that vector estimated on the other two hurricanes only. b, Share of the squared same-day difference that is identical for all chips. c, Share of images whose most similar image taken on another day shows the same place (within 1 km), out of 6,995.0 / 3,797.0 / 6,994.0 images; chance is about 0.1 %. Bars: 95 % intervals from 40 km blocks.

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| common share | 84 [82, 86] | 73 [68, 80] | 80 [78, 83] |
| offset of the other storms removed | 0.42 [0.35, 0.55] | 0.34 [0.32, 0.40] | 0.31 [0.28, 0.33] |
| offset removed | 0.19 [0.15, 0.21] | 0.18 [0.16, 0.22] | 0.17 [0.15, 0.20] |
| raw | 1.27 [1.18, 1.34] | 1.31 [1.22, 1.40] | 1.02 [0.94, 1.08] |

| storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| Prithvi, no date or location | 65 [60, 71] | 49 [44, 52] | 70 [68, 75] |
| Prithvi | 64 [60, 71] | 49 [44, 52] | 70 [67, 74] |
| reflectance | 3 [1, 4] | 2 [1, 3] | 5 [4, 8] |

### Interpretation

**The satellite difference is mostly one fixed shift.** 73-84 % of it is the same for every chip. Adding one vector to all Landsat embeddings cuts the same-day distance by 84-87 %. The vector carries over: learned on the other two hurricanes, it still removes 67-74 %.
The likely cause is that the two sensors measure slightly different colours even after harmonisation; the test cannot separate this from the different viewing angle.

**Practical use.** When single Landsat and Sentinel-2 images are compared, compare within one satellite or remove the shift first. The hurricane results of this project use composites that mix both satellites in all but one of 216 tile windows. This dilutes the shift, but does not guarantee that it cancels.

**Embeddings identify places.** 49-70 % of images have the same place as their nearest neighbour, among 3,797-6,995 images, against 2-5 % for mean reflectance. The location input adds nothing to this. The comparison is a low bar, since six mean colours hold no spatial pattern.
Laura scores lowest; its chips have fewer other days to be matched with (median 3 clear days per chip, against 5 for Ida and 7 for Michael).

## Step 5 · Is a hurricane larger than the normal movement?

**How to read it.** Panel a: a storm that stands out would be higher on the right than in the middle. Panel b: above 1 means more change across landfall than without a storm.

![Is a hurricane larger than the normal movement?](/assets/portfolio/tutorials/foundation-models--date-location-stability-05.webp){: loading="lazy"}

**Figure M5.** Hurricane change against the normal movement of the embedding, Sentinel-2 images only. a, Distance between two looks 16-30 days apart: inside one four-week window, across the calendar date of landfall in the storm-free year, and across landfall. b, Median change of forest patches across landfall divided by the median change of the same patches between images without a storm between them (first two groups: inside one window; third: across the same date of the storm-free year). Line: no difference. Groups with fewer than 20 chips (a), 50 patches or 5 blocks (b) are left out; surveyed damage with enough clear single images exists for Laura only. Bars: 95 % intervals.

|  |  |  | patches | chips | blocks | ratio |
|---|---|---|---|---|---|---|
| Storm | reference | survey |  |  |  |  |
| Ida 2021 | quiet | undamaged | 6739.0 | 64.0 | 37.0 | 1.48 [1.39, 1.60] |
| Laura 2020 | quiet | damaged | 903.0 | 43.0 | 13.0 | 1.43 [0.99, 1.67] |
| undamaged | 18420.0 | 201.0 | 63.0 | 1.12 [1.01, 1.21] |  |  |
| Michael 2018 | quiet | undamaged | 23533.0 | 257.0 | 116.0 | 1.38 [1.28, 1.49] |
| season | undamaged | 22018.0 | 234.0 | 107.0 | 0.84 [0.77, 0.93] |  |

### Interpretation

**Whole chips do not show the storm.** Across landfall the embeddings move by 2.8 (Ida) and 1.9 (Michael) x 0.001, against 3.3 and 2.7 across the same dates of the storm-free year. Laura has too few such pairs.

**Forest patches change more across landfall than within one window, damaged or not.** For undamaged forest the ratio is 1.48 / 1.12 / 1.38 (Ida / Laura / Michael). So a ratio above 1 is not evidence of damage: images across landfall also lie further apart in time (median 20-25 days against 7-15). For Michael, the same patches changed even more across the same dates of the storm-free year (ratio 0.84; median 30 days apart against 25).
For Laura's damaged forest the ratio is 1.43 [0.99, 1.67]: higher than undamaged, but uncertain, with only 13 blocks of ground.

**What this means.** A single before-after pair is not enough to call a change a hurricane effect. Subtracting a storm-free year, comparing places inside one storm, and averaging several dates, as in the earlier notebooks, are necessary steps and not refinements.

**What it does not show.** Ida and Michael have too few surveyed damaged patches with enough clear single images, so this step cannot say how strongly real damage stands out for them. Only clear days are included, and clear days differ from cloudy ones.
{% endraw %}

---
layout: tutorial
title: "Hurricane embeddings of Prithvi-EO-2.0-600M-TL, OlmoEarth-L and TerraMind-L"
permalink: /geoai/foundation-models/three-model-hurricane-embeddings/
description: "Look inside the embeddings of Prithvi-600M-TL, OlmoEarth-L and TerraMind-L: damage, similarity, maps and what can be read from them."
track: foundation-models
number: 17
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embeddings_prithvi600_olmoearth_terramind.ipynb
image: /assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-01.webp
minutes: 23
level: "Advanced"
compute: "Embeddings: 1 GPU; notebook: CPU"
---
{% raw %}
> Look inside the embeddings of Prithvi-600M-TL, OlmoEarth-L and TerraMind-L: damage, similarity, maps and what can be read from them.

| **Question** | Whose embeddings change where the hurricane did damage, and do the models organise landscapes in the same way? |
| **Data** | HLS chips before and after Ida, Laura and Michael, with the Forest Service survey, gusts and land cover |
| **Notebook** | [`notebooks/storm_embeddings_prithvi600_olmoearth_terramind.ipynb`](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/notebooks/storm_embeddings_prithvi600_olmoearth_terramind.ipynb) |
| **Compute** | Embeddings: 1 GPU; notebook: CPU |
| **Level** | Advanced |

## The question and the set-up

**Questions.** (A) Whose embeddings change where the hurricane did damage? (B) Do the three models organise the same landscapes in the same way, and what can be read from their embeddings?

Every step has a figure, a table where exact numbers matter, and an interpretation. The findings are at the end. Figures are drawn at journal width (180 mm) by `scripts/pub_storm_three.py` and saved as 600 dpi PNG and as PDF with editable text in `figures/storm_embeddings_three_models/`.

![Hurricane embeddings of Prithvi-EO-2.0-600M-TL, OlmoEarth-L and TerraMind-L](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-01.webp){: loading="lazy"}

**Figure T0a.** Design of the comparison. Three frozen encoders see the same HLS images before and after three hurricanes and over the same weeks of a storm-free year. Part A tests where the embeddings of 480 m patches change; part B compares the embeddings of 6.7 km chips themselves. No encoder is trained.

## Methods

### 1. Data and models

| | Prithvi-EO-2.0-600M-TL | OlmoEarth-v1-Large | TerraMind-1.0-large |
|---|---|---|---|
| Encoder size | 631 M | 308 M | 304 M |
| Pretraining | masked autoencoder on HLS | predicting hidden data in feature space; Sentinel-1/2, Landsat, maps | any-to-any generation across sensors |
| Patch size; tokens per chip | 14 px; 16 x 16 | 8 px; 28 x 28 | 16 px; 14 x 14 |
| Input besides the image | date and location | month | none |
| Normalisation | its own HLS statistics | its own Sentinel-2 statistics | its own Sentinel-2 statistics |

**Images.** Harmonized Landsat Sentinel-2 (HLS) surface reflectance, 30 m, six bands (blue, green, red, near infrared, two short-wave infrared). For each storm there are four cloud-screened composites: before and after landfall in the storm year, and the same weeks of a storm-free year
(Ida 2021 / 2019, Laura 2020 / 2022, Michael 2018 / 2021). They are cut into chips of 224 x 224 px (6.7 km). Pixels without a clear observation are set to the band mean.

**Frozen encoders.** No encoder is trained. All see the same chips. OlmoEarth-L has no HLS input: the six bands go in as Sentinel-2, bands that HLS lacks copy the nearest band, and the 60 m group is masked.

**A common 480 m grid.** TerraMind-L's patches are 480 m. For OlmoEarth-L the four 240 m distances inside each patch are averaged; Prithvi-600M-TL's 420 m distances are averaged by area.

### 2. Part A: where does the embedding change?

For patch <i>p</i> with embedding <i>z</i>, the change in a year is the cosine distance between before and after, and the storm effect removes the ordinary change of the season:



<div class="equation"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow><msub><mi>d</mi><mrow><mtext>year</mtext></mrow></msub><mo stretchy="false">&#x00028;</mo><mi>p</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><mn>1</mn><mo>&#x02212;</mo><mfrac><mrow><msub><mi>z</mi><mrow><mtext>before</mtext></mrow></msub><mo>&#x000B7;</mo><msub><mi>z</mi><mrow><mtext>after</mtext></mrow></msub></mrow><mrow><mi>&#x0007C;</mi><mi>&#x0007C;</mi><msub><mi>z</mi><mrow><mtext>before</mtext></mrow></msub><mi>&#x0007C;</mi><mi>&#x0007C;</mi><mspace width="0.167em" /><mi>&#x0007C;</mi><mi>&#x0007C;</mi><msub><mi>z</mi><mrow><mtext>after</mtext></mrow></msub><mi>&#x0007C;</mi><mi>&#x0007C;</mi></mrow></mfrac><mo>&#x0002C;</mo><mspace width="2em" /><mi>e</mi><mo stretchy="false">&#x00028;</mo><mi>p</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0003D;</mo><msub><mi>d</mi><mrow><mtext>storm&#x000A0;year</mtext></mrow></msub><mo stretchy="false">&#x00028;</mo><mi>p</mi><mo stretchy="false">&#x00029;</mo><mo>&#x02212;</mo><msub><mi>d</mi><mrow><mtext>storm-free&#x000A0;year</mtext></mrow></msub><mo stretchy="false">&#x00028;</mo><mi>p</mi><mo stretchy="false">&#x00029;</mo></mrow></math></div>



Patches need 90 % clear pixels in all four images and less than 30 % water.

| Test | Compared with | Unit | Score | Interval |
|---|---|---|---|---|
| Forest survey | US Forest Service aerial survey; damaged = at least half the patch in a hurricane-damage polygon; tree cover at least 50 % | 480 m patch | AUC: the chance that a damaged patch scores above an undamaged one; 0.5 = guessing | bootstrap over 20 km blocks |
| Gust, whole state | highest gust of the storm (URMA) | 5 km cell, at least 10 patches | Spearman correlation | bootstrap over 20 km blocks |
| Gust, within counties | the same after subtracting each county's mean | 5 km cell | Spearman correlation | bootstrap over 20 km blocks |
| Hard-hit counties | ten counties with the highest against ten with the lowest gust | county | AUC | bootstrap over counties |

*NDVI loss*, the drop in greenness, is the reference without a model. The storm-free year alone serves as a placebo: it should not find the damage.

### 3. Part B: how alike are the embeddings?

One vector per chip and date: the mean of the last-layer tokens, scaled to length 1. A chip needs at least 147 of its 196 patches clear and on land in all four images, and only one chip is kept where satellite tiles overlap. The reference without a model is the mean reflectance of the six bands.

| Question | Measure | Definition |
|---|---|---|
| Do two models arrange the chips alike? | CKA (centred kernel alignment) | <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mrow><mi mathvariant="normal">H</mi><mi mathvariant="normal">S</mi><mi mathvariant="normal">I</mi><mi mathvariant="normal">C</mi></mrow><mo stretchy="false">&#x00028;</mo><mi>K</mi><mo>&#x0002C;</mo><mi>L</mi><mo stretchy="false">&#x00029;</mo><mo>&#x0002F;</mo><msqrt><mrow><mrow><mi mathvariant="normal">H</mi><mi mathvariant="normal">S</mi><mi mathvariant="normal">I</mi><mi mathvariant="normal">C</mi></mrow><mo stretchy="false">&#x00028;</mo><mi>K</mi><mo>&#x0002C;</mo><mi>K</mi><mo stretchy="false">&#x00029;</mo><mspace width="0.167em" /><mrow><mi mathvariant="normal">H</mi><mi mathvariant="normal">S</mi><mi mathvariant="normal">I</mi><mi mathvariant="normal">C</mi></mrow><mo stretchy="false">&#x00028;</mo><mi>L</mi><mo>&#x0002C;</mo><mi>L</mi><mo stretchy="false">&#x00029;</mo></mrow></msqrt></mrow></math>, with <i>K, L</i> the matrices of similarities between chips; 1 = same up to rotation and scale, 0 = unrelated. The unbiased HSIC estimate is used, because the usual one is inflated when vectors are long and chips few |
| Do they agree on the most similar places? | Shared neighbours | share of the 10 most similar chips in common; chips within 20 km are excluded, since nearby land is alike anyway |
| How spread out are the embeddings? | Participation ratio | <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><mo stretchy="false">&#x00028;</mo><mo>&#x02211;</mo><msub><mi>&#x003BB;</mi><mi>i</mi></msub><msup><mo stretchy="false">&#x00029;</mo><mn>2</mn></msup><mo>&#x0002F;</mo><mo>&#x02211;</mo><msubsup><mi>&#x003BB;</mi><mi>i</mi><mn>2</mn></msubsup></mrow></math> over the variances <math xmlns="http://www.w3.org/1998/Math/MathML" display="inline"><mrow><msub><mi>&#x003BB;</mi><mi>i</mi></msub></mrow></math> along the main directions |
| What do they hold? | Linear probe | ridge regression to tree cover, cropland, wetland and location; whole 40 km blocks held out (5 folds), penalty chosen inside the training folds; <i>R^2</i> |
| Does the direction of change hold the wind? | Linear probe with a placebo | ridge regression from the change vector to the highest gust, 100 km blocks held out; Spearman correlation, minus that of the storm-free year |

CKA is also computed for the change vectors (after minus before).

### 4. How models are compared

* **Paired:** two models are always scored on the same patches, cells, counties or chips, and with the same bootstrap draws. The interval belongs to the *difference*, not to the two scores, so two models can differ reliably although their own intervals overlap.
* **Blocks:** neighbouring patches are alike and must not count as independent. Whole blocks of ground are redrawn, 2,000 times. For CKA, where repeated chips would inflate the score, a jackknife over 20 groups of 40 km blocks is used instead.
* **Reliable** means that the 95 % interval of the difference excludes zero (filled marks in the figures, * in the tables). There is no correction for the number of comparisons; a lone reliable difference among many should be read with care.
* **Fixed beforehand:** the tests of part A come from earlier notebooks, those of part B were fixed before their first result was seen. Added afterwards: the common part of the change, the month check (step 4), and the worked example (step 0). Cropland and wetland were first scored wrongly, counting chips
  without labels as zero; this was corrected and only labelled chips are used.

# Part A · Where the hurricane did damage

## Step 0 · A worked example

One chip per storm, chosen by a fixed rule and not by eye: among the clear chips, the one whose surveyed damaged and undamaged patches are most balanced. Darker violet means that the patch changed more than most patches of that storm.

![A worked example](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-02.webp){: loading="lazy"}

**Figure T0b.** A worked example. One 6.7 km chip per storm, chosen by a fixed rule (the clear chip whose surveyed damaged and undamaged patches are most balanced): natural colour before (a) and after (b) landfall, US Forest Service survey (c), and the change of each 480 m patch seen by the three encoders (d-f), as its percentile among all patches of that storm. Red outline: surveyed damage; white: patch not usable. Ida 30.46° N, 90.39° W; Laura 32.35° N, 92.18° W; Michael 31.01° N, 85.00° W.

| storm | damaged | undamaged | Prithvi-600M-TL | OlmoEarth-L | TerraMind-L |
|---|---|---|---|---|---|
| Ida 2021 | 59 | 82 | 0.34 | 0.26 | 0.40 |
| Laura 2020 | 68 | 111 | 0.53 | 0.64 | 0.55 |
| Michael 2018 | 22 | 28 | 0.24 | 0.24 | 0.30 |

<!-- interpretation 0 -->
**Interpretation.** **Inside a single chip, the change does not single out the surveyed damage.** Michael's chip lies among the most changed places of the storm for all three encoders (median percentile 79-88), and the browning of the forest is visible to the eye. But damaged patches do not stand out from
undamaged ones: AUC 0.26-0.40 for Ida and 0.24-0.30 for Michael, below guessing, and 0.53-0.64 for Laura.

Two reasons are likely. The survey is drawn from the air as broad polygons, so ground just outside one may be damaged too: Michael's strip mapped as undamaged changed even more than the damaged corner. And fields and wetland also change within weeks.

Laura's damage in this chip is hardly visible in the images, and all models rate it as little changed. Three chips illustrate; the scores follow in step 1.

## Step 1 · Does the change mark damaged forest?

**How to read it.** Top: higher is better, the line at 0.5 is guessing; in the placebo (c) a good result is *near* 0.5. Bottom: right of the line the first model of the pair is better.

![Does the change mark damaged forest?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-03.webp){: loading="lazy"}

**Figure T1.** Separation of damaged from undamaged forest. a-c, area under the ROC curve (AUC; line at 0.5: guessing) for the storm effect, the storm-year change alone and the storm-free year alone. d-f, paired differences between models. Bars: 95 % bootstrap intervals over 20 km blocks. Damaged forest patches: Ida 2,058 of 174,842; Laura 5,108 of 72,909; Michael 556 of 115,765.

|  | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| OlmoEarth-L minus Prithvi-600M-TL | +0.03 [-0.01, +0.06] | +0.10 [+0.08, +0.12] * | +0.09 [+0.07, +0.11] * |
| TerraMind-L minus Prithvi-600M-TL | -0.15 [-0.17, -0.13] * | +0.02 [+0.00, +0.04] * | -0.09 [-0.13, -0.05] * |
| OlmoEarth-L minus TerraMind-L | +0.18 [+0.13, +0.21] * | +0.07 [+0.06, +0.10] * | +0.18 [+0.13, +0.21] * |

<!-- interpretation 1 -->
**Interpretation.** **OlmoEarth-L marks damaged forest best, TerraMind-L least well.** Storm effect, Ida / Laura / Michael: OlmoEarth-L 0.68 / 0.73 / 0.90, Prithvi-600M-TL 0.65 / 0.63 / 0.81, TerraMind-L 0.50 / 0.65 / 0.72. The new direct test puts OlmoEarth-L reliably ahead of
TerraMind-L in all three storms (+0.18 / +0.07 / +0.18), and also without the subtraction (+0.10 / +0.05 / +0.08).

**Prithvi-600M-TL and OlmoEarth-L see the damage almost equally well in the storm year itself** (0.84 / 0.77 / 0.94 against 0.86 / 0.79 / 0.93). Subtracting the storm-free year costs Prithvi more. TerraMind-L drops to guessing for Ida, because its change in the storm-free year
already singles out the same forest (panel c).

The drop in greenness (NDVI), which needs no model, beats all three for Ida.

**What it does not show.** An AUC ranks patches; it does not say how much forest was lost. In Michael only 556 of 115,765 forest patches are damaged, all in Georgia, at the edge of the study area.

## Step 2 · Does it follow the wind, and does it separate hard-hit counties?

**How to read it.** Panel a mixes two things: hard-hit against spared regions, and the pattern inside them. Panel b keeps only the second. Panel c rests on twenty counties, hence the long bars.

![Does it follow the wind, and does it separate hard-hit counties?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-04.webp){: loading="lazy"}

**Figure T2.** Storm effect against the wind. a, b, Spearman correlation with the highest gust in 5 km cells (Ida 4,295, Laura 2,654, Michael 2,591 cells), over the whole state and after subtracting county means. c, AUC of ten hard-hit against ten spared counties (line at 0.5: guessing). d-f, paired differences between models. Bars: 95 % bootstrap intervals over 20 km blocks (a, b, d, e) or counties (c, f).

|  | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| OlmoEarth-L minus Prithvi-600M-TL | +0.03 [+0.00, +0.05] * | +0.05 [+0.01, +0.09] * | +0.12 [+0.09, +0.15] * |
| TerraMind-L minus Prithvi-600M-TL | -0.06 [-0.08, -0.03] * | -0.03 [-0.07, +0.01] | +0.01 [-0.03, +0.04] |
| OlmoEarth-L minus TerraMind-L | +0.08 [+0.05, +0.12] * | +0.08 [+0.05, +0.11] * | +0.11 [+0.08, +0.14] * |

<!-- interpretation 2 -->
**Interpretation.** **Over the whole state OlmoEarth-L follows the wind reliably better than both others in all three storms** (0.04 / 0.32 / 0.54; Prithvi-600M-TL 0.02 / 0.27 / 0.43; TerraMind-L -0.04 / 0.24 / 0.44). For Ida this means little: no encoder's own interval excludes zero.
**Inside counties all three are level**, and only Laura shows a clear correlation. The embeddings locate the damaged region, not the pattern of the wind within it.

On ten hit against ten spared counties the only reliable difference is OlmoEarth-L over TerraMind-L for Ida.

**Why the two views differ.** Only 5%-11% of the variation in gust lies within counties, against 85%-88% of the variation in the storm effect (Prithvi-600M-TL). Most local change must therefore have other causes than wind, such as fields, water or forest type.

## Step 3 · Maps of the storm effect

**How to read it.** Compare the red areas with the strongest gusts in the first column. Each map is scaled to its own model and storm, so colours show *where* a model sees change, not which model sees more.

![Maps of the storm effect](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-05.webp){: loading="lazy"}

**Figure T3.** Highest gust (a) and storm effect of the three encoders (b-d), mean per 6.7 km chip; storm effect standardised per model and storm. Red: more change than in the storm-free year, relative to the state; blue: less. Dashed line: best track (HURDAT2); star: landfall; white: no clear image, or water.

<!-- interpretation 3 -->
**Interpretation.** The three maps show the same places: south-east Louisiana for Ida, the south-west and north-west for Laura, a narrow band inland from Michael's landfall. OlmoEarth-L has the strongest contrast and TerraMind-L the weakest. All three share the same false alarm in the far north of Louisiana for Ida,
and the same blue areas, which changed more in the storm-free year than in the storm year.

**Against the gust** (first column) the match is good for Michael, partial for Laura and poor for Ida away from the coast: much of the red in western and northern Louisiana lies where gusts were weak. This is what the low correlation of step 2 means on the ground.

# Part B · The embeddings themselves

## Step 4 · How spread out are the embeddings, and what makes them change?

**How to read it.** Panel b puts the models on one scale: 1 means that a chip moves as far between the two dates as two different chips lie apart. Panel c: the common part is the same for every chip and cannot tell a damaged place from another. Panel d tests its cause for OlmoEarth-L, which is told
the month: the same image was encoded with both months, and both images with the same month.

![How spread out are the embeddings, and what makes them change?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-06.webp){: loading="lazy"}

**Figure T4.** Spread and change of the chip embeddings. a, number of independent directions that carry the differences between chips (participation ratio). b, median change from before to after, divided by the median distance between two chips. c, share of the squared change that is the same for every chip. Filled: storm year; open: storm-free year. d, cosine distance between two OlmoEarth-L encodings of a chip with only the month, only the image or both changed (line: median; bar: 10th to 90th percentile; 300 / 300 / 300 chips).

|  |  | chips | cosine between chips | directions in use | variance in top 3 | change / spread, storm year | change / spread, storm-free year | common part, storm year | common part, storm-free year |
|---|---|---|---|---|---|---|---|---|---|
| Storm | Model |  |  |  |  |  |  |  |  |
| Ida 2021 | Prithvi-600M-TL | 1652 | 0.987 | 3.091 | 0.773 | 0.270 | 0.278 | 0.515 | 0.465 |
| OlmoEarth-L | 1652 | 0.998 | 8.824 | 0.485 | 2.180 | 2.170 | 0.861 | 0.857 |  |
| TerraMind-L | 1652 | 0.970 | 6.234 | 0.573 | 0.369 | 0.362 | 0.467 | 0.389 |  |
| Laura 2020 | Prithvi-600M-TL | 311 | 0.982 | 2.601 | 0.823 | 0.153 | 0.513 | 0.499 | 0.684 |
| OlmoEarth-L | 311 | 0.998 | 6.891 | 0.571 | 1.907 | 1.889 | 0.879 | 0.818 |  |
| TerraMind-L | 311 | 0.963 | 4.169 | 0.678 | 0.199 | 0.783 | 0.375 | 0.631 |  |
| Michael 2018 | Prithvi-600M-TL | 1852 | 0.986 | 2.164 | 0.837 | 0.212 | 0.277 | 0.528 | 0.569 |
| OlmoEarth-L | 1852 | 0.998 | 7.331 | 0.531 | 1.702 | 1.683 | 0.843 | 0.849 |  |
| TerraMind-L | 1852 | 0.973 | 3.516 | 0.634 | 0.214 | 0.257 | 0.410 | 0.482 |  |

| storm | same image, other month | other image, same month | both (as used) |
|---|---|---|---|
| Ida 2021 | 0.00361 | 0.00046 | 0.00379 |
| Laura 2020 | 0.00357 | 0.00034 | 0.00394 |
| Michael 2018 | 0.00307 | 0.00053 | 0.00338 |

<!-- interpretation 4 -->
**Interpretation.** **Prithvi-600M-TL sorts landscapes along very few directions, OlmoEarth-L along the most** (directions in use 3.1 / 2.6 / 2.2 against 8.8 / 6.9 / 7.3; TerraMind-L 6.2 / 4.2 / 3.5). This does not mean that Prithvi knows less (step 7): a few strong directions can still carry fine differences. To all three, chips look alike in absolute terms (cosine above 0.96), so raw distances cannot be compared between models.

**OlmoEarth-L's embeddings shift by 1.7-2.2 times the usual distance between two chips, in the storm-free year just as much, and 82%-88% of that shift is the same for every chip.** The month check shows why: changing only the month, with the image untouched, already
gives 91%-95% of the distance measured with both changed. Most of OlmoEarth-L's raw change is therefore a date stamp, not a change on the ground.

**This does not favour any place in part A.** Within a storm all tiles have the same two months, and the same two in the storm-free year, so the stamp is about the same everywhere and largely cancels in the storm effect. But OlmoEarth-L's raw change should not be read as an amount of change, and tiles with different months should
not be compared.

## Step 5 · Do the models arrange the same landscapes alike?

**How to read it.** Above the line: pairs of models. Below: each model against plain reflectance, which shows how far a model has moved away from its input. Panels d-g repeat the comparison under other choices; the conclusion should not depend on them.

![Do the models arrange the same landscapes alike?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-07.webp){: loading="lazy"}

**Figure T5.** Agreement between encoders on the same chips (1,652 for Ida, 311 for Laura, 1,852 for Michael). a, b, debiased linear CKA of the embeddings before the storm and of the change vectors (1: same arrangement up to rotation and scale; 0: unrelated). c, share of the 10 most similar chips that two encoders have in common, chips within 20 km excluded (black ticks: chance). Bars: 95 % intervals over 40 km blocks (a, b jackknife; c bootstrap). d-g, the pairs of encoders under other choices: the broad trend with location removed, chips at least half clear instead of three quarters, and OlmoEarth-L fed four 112 px crops (grey line: range of the storms).

|  | Storm | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|---|
| Vectors | Pair |  |  |  |
| before the storm | OlmoEarth-L and TerraMind-L | 0.74 [0.69, 0.79] | 0.77 [0.73, 0.82] | 0.78 [0.73, 0.84] |
| OlmoEarth-L and reflectance | 0.61 [0.56, 0.67] | 0.68 [0.59, 0.77] | 0.63 [0.58, 0.68] |  |
| Prithvi-600M-TL and OlmoEarth-L | 0.71 [0.65, 0.77] | 0.77 [0.71, 0.83] | 0.75 [0.69, 0.81] |  |
| Prithvi-600M-TL and TerraMind-L | 0.90 [0.88, 0.93] | 0.95 [0.91, 0.98] | 0.94 [0.93, 0.96] |  |
| Prithvi-600M-TL and reflectance | 0.93 [0.92, 0.94] | 0.95 [0.91, 0.98] | 0.93 [0.91, 0.95] |  |
| TerraMind-L and reflectance | 0.82 [0.79, 0.86] | 0.89 [0.81, 0.97] | 0.85 [0.82, 0.88] |  |
| change | OlmoEarth-L and TerraMind-L | 0.58 [0.53, 0.63] | 0.47 [0.35, 0.59] | 0.49 [0.44, 0.53] |
| OlmoEarth-L and reflectance | 0.41 [0.28, 0.54] | 0.22 [0.15, 0.29] | 0.36 [0.28, 0.43] |  |
| Prithvi-600M-TL and OlmoEarth-L | 0.51 [0.41, 0.61] | 0.33 [0.23, 0.42] | 0.40 [0.33, 0.47] |  |
| Prithvi-600M-TL and TerraMind-L | 0.73 [0.67, 0.79] | 0.61 [0.50, 0.73] | 0.74 [0.63, 0.85] |  |
| Prithvi-600M-TL and reflectance | 0.87 [0.82, 0.93] | 0.80 [0.73, 0.88] | 0.90 [0.87, 0.93] |  |
| TerraMind-L and reflectance | 0.61 [0.51, 0.72] | 0.51 [0.39, 0.63] | 0.72 [0.62, 0.82] |  |

<!-- interpretation 5 -->
**Interpretation.** **Prithvi-600M-TL and TerraMind-L arrange the landscapes almost identically (CKA 0.90-0.95); OlmoEarth-L stands apart** (0.71-0.77 with Prithvi-600M-TL, 0.74-0.78 with TerraMind-L). The nearest neighbours say the same: Prithvi-600M-TL and TerraMind-L share 31%-53% of them, more than
either shares with OlmoEarth-L, and every pair is far above chance.

**The models agree less on what changed than on what is there**: for the change vectors CKA falls to 0.61-0.74 for Prithvi-600M-TL and TerraMind-L and to 0.33-0.51 for Prithvi-600M-TL and OlmoEarth-L.

**Prithvi-600M-TL stays closest to plain reflectance** (0.93-0.95), OlmoEarth-L is furthest from it (0.61-0.68). This fits their training: Prithvi rebuilds pixels, OlmoEarth predicts features. The test cannot prove that this is the cause.

**Checks.** The order holds without the broad location trend, so Prithvi's location input does not explain it, and with less clear chips (panels e, f). Fed as four crops, OlmoEarth-L comes closer to Prithvi-600M-TL (panel g; 0.75-0.84): part of its distance comes from how it is fed, but it remains the odd one out.

## Step 6 · Maps of how each model sees the land

**How to read it.** Places of the same colour look alike to the model. The colours themselves have no meaning. Tree cover is shown for orientation.

![Maps of how each model sees the land](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-08.webp){: loading="lazy"}

**Figure T6.** How each encoder groups the land. a, tree cover for orientation. b-d, the three main directions of the embeddings before the storm as red, green and blue; OlmoEarth-L and TerraMind-L are rotated onto Prithvi-600M-TL (orthogonal Procrustes), so remaining colour differences are differences between encoders. White: no sufficiently clear chip, or water.

<!-- interpretation 6 -->
**Interpretation.** The same broad regions stand out in every map. Prithvi-600M-TL and TerraMind-L are nearly interchangeable. OlmoEarth-L's maps are grainier, and a cluster of chips in south-central Louisiana (Ida) gets a clearly different colour. Clear chips are scarce for Laura, so its row shows only
part of the state. Colours show three directions only, which hold much less of OlmoEarth-L's variation than of Prithvi's (step 4).

## Step 7 · What can be read from the embeddings?

**How to read it.** 1 = perfect, 0 = no better than always guessing the mean. **Location:** Prithvi-600M-TL is given the coordinates of each chip, but this helps it little: without them its R² for latitude and longitude changes by at most 0.05 ([prithvi600 date location stability](/geoai/foundation-models/date-location-stability/)). Cropland and wetland shares come from the USDA Cropland Data Layer, which was prepared for a few tiles only; they are tested where at least 300
chips have labels, which is Michael.

![What can be read from the embeddings?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-09.webp){: loading="lazy"}

**Figure T7.** What a linear probe reads from the embeddings before the storm. a-d, R² on held-out 40 km blocks for tree cover, cropland and wetland share (Michael only, 594 chips with labels) and location; intervals cut at -0.5. Prithvi-600M-TL receives the location as input. e-h, paired differences between models; note the different scales. Bars: 95 % bootstrap intervals over 40 km blocks.

|  | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| OlmoEarth-L minus Prithvi-600M-TL | -0.153 [-0.198, -0.121] * | -0.175 [-0.360, -0.094] * | -0.312 [-0.379, -0.261] * |
| TerraMind-L minus Prithvi-600M-TL | -0.148 [-0.191, -0.115] * | -0.496 [-0.798, -0.199] * | -0.286 [-0.360, -0.237] * |
| OlmoEarth-L minus TerraMind-L | -0.005 [-0.043, +0.030] | +0.321 [-0.004, +0.611] | -0.026 [-0.070, +0.021] |

<!-- interpretation 7 -->
**Interpretation.** **All three models hold tree cover almost perfectly** (R2 0.95-0.97), far better than plain reflectance (0.57-0.75). Differences of 0.02 or less are of no practical weight.

**Cropland and wetland can be read from all three as well** (Michael; cropland 0.94 / 0.91 / 0.92, wetland 0.68 / 0.68 / 0.69 for Prithvi-600M-TL / OlmoEarth-L / TerraMind-L), reliably better than from plain reflectance. The only reliable difference
between models is a small one, Prithvi-600M-TL over OlmoEarth-L on cropland. The different arrangement of step 5 therefore does not mean that OlmoEarth-L misses the land cover. Ida and Laura have too few labelled chips.

**Prithvi-600M-TL knows best where a chip lies**, as expected from a model that is told. OlmoEarth-L and TerraMind-L reach R2 of about 0.5-0.7 for latitude from the image alone, because land cover itself varies across a state.

## Step 8 · Does the direction of change hold the wind?

Part A uses only *how far* an embedding moves. Here the whole change vector is used, so also *in which direction* it moves.

**How to read it.** Only panel c counts for the storm. The placebo (b) cannot know the storm, only where a chip lies; what it predicts is geography.

![Does the direction of change hold the wind?](/assets/portfolio/tutorials/foundation-models--three-model-hurricane-embeddings-10.webp){: loading="lazy"}

**Figure T8.** Highest gust predicted from the whole change vector, Spearman correlation of predicted and actual gust on held-out 100 km blocks (997 / 268 / 799 chips for Ida / Laura / Michael). a, storm year. b, placebo: the change of the storm-free year, which cannot know the storm. c, their difference, the part that can be credited to the storm. d-f, paired differences between models. Bars: 95 % bootstrap intervals over 40 km blocks.

|  | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| OlmoEarth-L minus Prithvi-600M-TL | -0.07 [-0.28, +0.14] | -0.38 [-0.61, -0.09] * | +0.16 [+0.01, +0.31] * |
| TerraMind-L minus Prithvi-600M-TL | -0.03 [-0.21, +0.16] | +0.03 [-0.22, +0.23] | +0.04 [-0.08, +0.15] |
| OlmoEarth-L minus TerraMind-L | -0.04 [-0.16, +0.09] | -0.41 [-0.75, +0.05] | +0.12 [+0.02, +0.24] * |

<!-- interpretation 8 -->
**Interpretation.** **Only for Ida does the change vector hold wind information beyond the placebo**, and there for all three models alike (storm year minus placebo, Ida / Laura / Michael: Prithvi-600M-TL 0.36 / 0.26 / -0.18, OlmoEarth-L 0.29 / -0.12 / -0.03, TerraMind-L 0.33 / 0.29 / -0.15).

**Without the placebo the picture would mislead.** Panel a alone suggests a good gust prediction for Ida and Michael, with Prithvi-600M-TL clearly best for Ida. Much of it is location: for Michael the storm-free year predicts the gust at least as well as the storm year. That year (2021) lies after the storm, so lasting damage may add to it.
Differences between models change sign from storm to storm; none is favoured. Laura rests on few chips.

For Ida the direction adds something: the distance used in part A does not follow Ida's gust at all.

## Findings

1. **For hurricane damage: OlmoEarth-L first, Prithvi-600M-TL second, TerraMind-L third.** Damaged forest, AUC for Ida / Laura / Michael: 0.68 / 0.73 / 0.90, 0.65 / 0.63 / 0.81 and 0.50 / 0.65 / 0.72. OlmoEarth-L is reliably ahead of TerraMind-L in every storm, and of Prithvi-600M-TL for Laura and Michael. TerraMind-L is
   slightly ahead of Prithvi-600M-TL for Laura.
2. **Using the storm year alone, OlmoEarth-L and Prithvi-600M-TL are nearly equal** (0.86 / 0.79 / 0.93 against 0.84 / 0.77 / 0.94); TerraMind-L stays behind (0.77 / 0.74 / 0.85).
3. **Prithvi-600M-TL and TerraMind-L organise the same landscapes almost identically** (CKA 0.90-0.95); **OlmoEarth-L does it differently** (0.71-0.78). All models agree less on what changed (0.33-0.74).
4. **A different arrangement is not a poorer one.** Tree cover can be read almost perfectly from all three, and cropland and wetland (tested for Michael only) nearly equally well.
5. **Most of OlmoEarth-L's raw change is its month input**: the same image with another month gives 91%-95% of the full distance. Here all tiles share the same months, so the comparison of places stands.
6. **The embeddings find the damaged region, not the local wind.** Inside counties no model differs from another, and the direction of change adds wind information beyond the placebo only for Ida.

**What it means for use.** For storm damage, OlmoEarth-L or Prithvi-600M-TL; with OlmoEarth-L, compare only places whose images share the same months (encoding both images with one month would avoid the stamp; its effect on the damage scores was not tested). Prithvi-600M-TL and TerraMind-L see landscapes so alike that combining them promises little; OlmoEarth-L is the more promising partner. That combination was not tested.

**Caveats.** Three storms in the south-eastern United States. Part A works on 480 m patches, part B on 6.7 km chips, so B does not explain A directly. Prithvi-600M-TL got date and location, OlmoEarth-L the month and copied stand-ins for missing bands, TerraMind-L nothing. Whole-chip averages hide detail, and CKA is ruled by the few
strongest directions. Many comparisons were made without correction. NDVI loss, without any model, beats all three for Ida's forest.
{% endraw %}

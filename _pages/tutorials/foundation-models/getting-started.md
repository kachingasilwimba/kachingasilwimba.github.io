---
layout: tutorial
title: "Comparing Earth observation foundation models"
permalink: /geoai/foundation-models/getting-started/
description: "How the comparison is set up: which foundation models, what is held fixed, how the statistics work and where the code and results live."
track: foundation-models
number: 0
source: https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models/blob/main/README.md
image: /assets/portfolio/tutorials/foundation-models--five-tasks-01.webp
minutes: 7
level: "Beginner"
compute: ""
---
{% raw %}
> How the comparison is set up: which foundation models, what is held fixed, how the statistics work and where the code and results live.

| **Question** | Is Prithvi-EO-2.0's skill special to Prithvi, or would any Earth-observation foundation model do as well? |
| **Repository** | [prithvi-vs-eo-foundation-models](https://github.com/kachingasilwimba/prithvi-vs-eo-foundation-models) |
| **Level** | Beginner |

## How to read a model comparison

Suppose you have enough computing time to train one model. Should you choose the same one for mapping floodwater and identifying crops? Start by checking how the models perform on each task and how much their scores vary. [Compare the results by task](/research/model-comparison/) to explore accuracy, uncertainty and GPU use.

The original comparison used Prithvi-300M, TerraMind-L and DOFA-L. These encoders have roughly 300 million encoder parameters each. In three mapping experiments we fine-tuned them on the same training examples. For the other two tasks we kept the encoders frozen and tested how well their features captured change or helped reconstruct missing pixels.

Later experiments added **OlmoEarth-L** for [landslide mapping](/geoai/foundation-models/olmoearth-landslides/) and for [forest damage and cloud reconstruction](/geoai/foundation-models/olmoearth-hurricanes-clouds/). The figure below shows the original comparison. The [updated results table](/research/#foundation-models) includes OlmoEarth-L wherever it was tested.

![Five tasks compared with Prithvi-300M](/assets/portfolio/tutorials/foundation-models--five-tasks-01.webp){: loading="lazy"}

The blue line marks the reference model, Prithvi-300M for mapping and its 300M-TL variant for the frozen tests. Points to the right favour the other model. The horizontal lines show 95% intervals. If a line crosses zero, the comparison leaves room for either model to be better. Each panel has its own scale.

| Task | What the comparison shows |
|---|---|
| [Flood mapping](/geoai/foundation-models/flood-mapping/) | Prithvi scored 0.823 for water overlap. A U-Net trained from scratch scored 0.828, a close result worth checking before paying for a larger model. |
| [Landslide mapping](/geoai/foundation-models/landslide-mapping/) | TerraMind-L scored 0.438 and Prithvi scored 0.408. The interval for that difference crossed zero. OlmoEarth-L scored 0.434 in the follow-up study. |
| [Crop mapping](/geoai/foundation-models/crop-mapping/) | Prithvi scored 0.508 across 13 classes, ahead of TerraMind-L at 0.502 and DOFA-L at 0.491. The lead grew with fewer labels. |
| [Hurricane damage](/geoai/foundation-models/storm-embeddings-geospatial/) | Changes in Prithvi’s embeddings separated damaged and undamaged forest more clearly than changes in the two other encoders. |
| [Cloud reconstruction](/geoai/foundation-models/cloud-reconstruction/) | Prithvi-300M-TL had the lowest error in the original comparison. OlmoEarth-L reduced RMSE from 223.56 to 219.54 on the same partly hidden images. |

**Try comparing panels b and c.** TerraMind’s lead on landslides is larger than Prithvi’s lead on crops. Which difference is more reliable? The crop result has a tighter interval that stays on one side of zero. The size of a difference alone cannot tell you how certain it is.

For a closer look at how the choice of experiment changes a conclusion, see [tuning each model separately](/geoai/foundation-models/recipe-tuning/) and [testing cloud filling against a local U-Net](/geoai/foundation-models/everyday-cloud-filling/).

## How the flood comparison is kept fair

* **Same everything but the encoder.** Data, official splits, 224 px random crops with flips/turns, UperNet decoder,
  AdamW (weight decay 0.1), StepLR, 100 epochs, batch 16, bf16, best checkpoint on validation mIoU, tiled inference
  (nine 224 px windows per 512 px chip), per-band z-score from the training split, and the same label subsets for
  every model (`scripts/fm_flood.py`).
* **Each model's own bands**, plus a **6-band control** per new model (Prithvi's six bands) to separate a better
  encoder from more bands.
* **Learning rate** chosen per model on validation from {1e-4, 1e-3}.
* **Label efficiency:** 10 %, 25 % and 100 % of the 252 training chips, three seeds each.
* **Two test sets:** 90 test chips from the 10 other flood events, and the 15 chips of the Bolivia flood (an event held out of
  all training).
* **Statistics:** water IoU pooled over chips; 95 % bootstrap intervals over chips and seeds; differences to
  Prithvi-300M with a two-level paired bootstrap.
* **Software check:** TerraMind needs TerraTorch ≥ 1.0, the Prithvi study used 0.99.8; Prithvi-300M is re-trained in
  1.2.11 to check that the version does not move the scores.

![Flood mapping on Sen1Floods11: water IoU of every model](/assets/portfolio/tutorials/foundation-models--getting-started.webp){: loading="lazy"}

## The lessons in this series

1. [Flood mapping with Earth-observation foundation models: Prithvi-EO-2.0 and four others](/geoai/foundation-models/flood-mapping/): Train TerraMind, DOFA, Satlas and SSL4EO with Prithvi's exact recipe on Sen1Floods11, then test label efficiency, band choice, frozen encoders, radar and model size.
2. [Landslide mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA](/geoai/foundation-models/landslide-mapping/): Compare Prithvi-300M with size-matched TerraMind-L and DOFA-L on landslides, from 5 % of the labels to all of them, with frozen and 6-band controls.
3. [Crop-type mapping: Prithvi-EO-2.0 against size-matched TerraMind and DOFA](/geoai/foundation-models/crop-mapping/): Map 13 crop and land-cover classes with Prithvi-300M, TerraMind-L and DOFA-L, and use a date-by-date Prithvi control to find where the difference comes from.
4. [Hurricane damage seen by frozen embeddings: Prithvi-EO-2.0 against TerraMind and DOFA](/geoai/foundation-models/storm-embeddings/): Repeat the storm-embedding analysis with frozen TerraMind-L and DOFA-L on exactly the same images, and compare how each encoder's change tracks wind and power outages.
5. [Hurricane damage in frozen embeddings, on the ground: Prithvi-EO-2.0 vs TerraMind vs DOFA](/geoai/foundation-models/storm-embeddings-geospatial/): Put every 480 m patch on the map and test each encoder against local gust, distance to the track, a forest damage survey, a no-hurricane placebo and land cover.
6. [Filling clouds after a hurricane: Prithvi-EO-2.0 against TerraMind and DOFA](/geoai/foundation-models/cloud-reconstruction/): Give Prithvi, TerraMind-L and DOFA-L the same trained reconstruction head and compare how well each fills cloud-hidden ground, and whether the fill keeps the storm damage.
7. [Filling clouds after a hurricane: a geospatial look at Prithvi, TerraMind and DOFA](/geoai/foundation-models/cloud-reconstruction-geospatial/): Map the reconstruction error of every hidden patch and test whether the ranking holds across space, distance to visible ground, land cover, gust and the forest-damage survey.
8. [How sure is Prithvi about a flood map? Aleatoric and epistemic uncertainty from seed ensembles](/geoai/foundation-models/flood-uncertainty/): Use the three seeds of every flood model as a deep ensemble, split each pixel's uncertainty into aleatoric and epistemic parts, and test calibration, error detection and the unseen Bolivia flood.
9. [How sure is Prithvi about a crop map? Aleatoric and epistemic uncertainty from seed ensembles](/geoai/foundation-models/crop-uncertainty/): Ensemble the crop models' seeds, measure calibration and the two kinds of uncertainty from 5 % to 100 % of the labels, and look at rare crops.
10. [How sure is Prithvi about a landslide map? Aleatoric and epistemic uncertainty from seed ensembles](/geoai/foundation-models/landslide-uncertainty/): Read back every landslide run's probabilities as seed ensembles, for the four foundation models and two baselines, and test uncertainty per pixel and per landslide.
11. [How sure can we be that a forest patch was damaged? Uncertainty of storm-damage probes on frozen embeddings](/geoai/foundation-models/storm-uncertainty/): Turn each encoder's change signal into a damage probability with bootstrap probe ensembles, within a storm and transferred to an unseen one.
12. [How sure is a cloud fill? Aleatoric and epistemic uncertainty of cloud reconstruction from frozen encoders](/geoai/foundation-models/cloud-uncertainty/): Retrain the cloud head to predict a mean and a variance per pixel, ensemble three seeds and test interval coverage, error detection and where the intervals fail.
13. [Does the comparison survive when every model gets its own training recipe?](/geoai/foundation-models/recipe-tuning/): Tune Prithvi-300M, TerraMind-L, DOFA-L and Prithvi-600M-TL separately with the same budget, then repeat the landslide and crop comparisons.
14. [OlmoEarth-v1-Large on landslides, against Prithvi, TerraMind and DOFA](/geoai/foundation-models/olmoearth-landslides/): Add OlmoEarth-L to the landslide comparison: scores by share of labels, kinds of error, landslide size and cost.
15. [Prithvi-EO-2.0-600M-TL against OlmoEarth, TerraMind and DOFA: three hurricanes and cloud filling](/geoai/foundation-models/prithvi-600m-hurricanes-clouds/): Take Prithvi-600M-TL as the reference and compare how four frozen encoders respond to hurricane damage and fill cloud gaps.
16. [OlmoEarth-L against Prithvi-EO-2.0-300M-TL: three hurricanes and cloud filling](/geoai/foundation-models/olmoearth-hurricanes-clouds/): Compare OlmoEarth-L with the Prithvi of the same size on three hurricanes and on cloud filling.
17. [Hurricane embeddings of Prithvi-EO-2.0-600M-TL, OlmoEarth-L and TerraMind-L](/geoai/foundation-models/three-model-hurricane-embeddings/): Look inside the embeddings of Prithvi-600M-TL, OlmoEarth-L and TerraMind-L: damage, similarity, maps and what can be read from them.
18. [What do Earth-observation encoders know about elevation and slope?](/geoai/foundation-models/elevation-and-slope/): Probe four frozen encoders for elevation, relief and slope, without giving any of them height or location.
19. [What moves a Prithvi-EO-2.0-600M-TL embedding: the image, the date, the location, or the satellite?](/geoai/foundation-models/date-location-stability/): Switch the date and location inputs of Prithvi-600M-TL on and off, then measure how far its embedding of a place moves between clear days and between satellites.
20. [Does Prithvi-EO-2.0-600M-TL see more when it reads several dates at once?](/geoai/foundation-models/several-dates/): Compare reading several dates in one input with reading each date alone and combining the embeddings afterwards.
21. [Filling everyday clouds: do Prithvi, TerraMind and OlmoEarth help?](/geoai/foundation-models/everyday-cloud-filling/): Hide clear images with real cloud shapes, then compare a plain network, the same network with frozen Prithvi, TerraMind or OlmoEarth features, and Prithvi's own decoder.
22. [Combining Prithvi's fill with a trained network](/geoai/foundation-models/combined-cloud-filling/): Give the plain network Prithvi's filled image as a first guess and let it learn when to trust it.

## Where things live

```
scripts/fm_flood.py        data, models (MODELS), run folders, tiled prediction, scores, bootstrap
scripts/train.py           one run:  python scripts/train.py <model> <fraction> <seed>  |  <model> lr <lr>
scripts/run_many.sbatch    several runs in one GPU job (TerraTorch 1.2.11 environment)
scripts/build_notebook.py  builds notebooks/flood_foundation_model_comparison.ipynb (CPU)
scripts/fm_tasks.py, train_task.py   landslide / crop models, recipes and one run: train_task.py <task> <model> <fraction> <seed>
scripts/build_task_notebooks.py      builds the landslide and crop notebooks
scripts/fm_tune.py, build_tuning_notebook.py   per-model recipe tuning (search space, stages, validation-only choice)
scripts/build_olmoearth_notebook.py  builds notebooks/olmoearth_landslide_comparison.ipynb
scripts/olmo_task.py, olmo_env.py    OlmoEarth-v1-Large on landslides (own environment)
scripts/olmo_hls.py, olmo_hls.sbatch  OlmoEarth-v1-Large on six-band HLS chips (used by storm_embed.py, cloud_train.py, elevation_embed.py)
scripts/compare_600.py, build_600_storm_cloud_notebook.py   hurricanes and cloud filling with Prithvi-600M-TL as the reference
scripts/compare_600.py ... ref300tl, build_300_olmo_notebook.py   the same tests with Prithvi-300M-TL as the reference
scripts/storm_geometry.py, storm_month_check.py, pub_storm_three.py (figures), build_three_model_storm_notebook.py   Prithvi-600M-TL, OlmoEarth-L and TerraMind-L: damage tests, similarity of the embeddings, month check
scripts/elevation_prep.py, elevation_embed.py, elevation_probe.py, elevation_compare.py, build_elevation_notebook.py   elevation and slope
scripts/write_interpretations.py     Methods and interpretation cells of the landslide, crop and tuning notebooks (asserted)
scripts/storm_embed.py, storm_compare.py, build_storm_notebook.py       storm embeddings
scripts/cloud_prep.py, cloud_train.py, build_cloud_notebook.py           cloud reconstruction
scripts/cloud_ny/          everyday cloud filling in New York State: plain network, frozen features, Prithvi's own decoder, and the combination (combo.py)
scripts/*_geo_layers.py, geo_stats.py, build_*_geo_notebook.py          geospatial follow-up
scripts/flood_ens_predict.py, flood_uq.py, build_flood_uq_notebook.py     flood-map uncertainty (seed ensembles)
scripts/crop_uq.py, build_crop_uq_notebook.py                            crop-map uncertainty (seed ensembles)
scripts/landslide_uq.py, build_landslide_uq_notebook.py                  landslide-map uncertainty (seed ensembles)
scripts/storm_uq.py, build_storm_uq_notebook.py                          storm-damage uncertainty (probe ensembles)
scripts/cloud_uq_train.py, cloud_uq.py, build_cloud_uq_notebook.py      cloud-fill uncertainty (mean + variance head ensembles)
scripts/worker.sbatch, queue_pop.py  GPU workers that take runs from a queue file (one line per run)
scripts/write_findings.py  writes each notebook's Findings cell from its tables (every claim checked by an assert)
scripts/make_report.py     builds Prithvi_vs_EO_Foundation_Models_Report.pdf from results/ (needs reportlab)
scripts/figstyle.py        model colours, names, figure style
runs/<model>/...           per run: key_numbers.json, chip_confusion.npz, learning_curves.csv, train_compute.json
results/, figures/         tables and figures written by the notebook
```

Checkpoints, training logs and probability maps are kept on lab storage
(on the cluster), not in git.

## Reproducing the results

```bash
sbatch --job-name=fm run_many.sbatch dofa_base:lr:1e-4 dofa_base:lr:1e-3 dofa_base:0.1:0 ...   # see the notebook
python scripts/build_notebook.py
sbatch --job-name=fm_nb scripts/run_notebook.sbatch notebooks/flood_foundation_model_comparison.ipynb
```

Weights: TerraMind from Hugging Face (`ibm-esa-geospatial/TerraMind-1.0-base`); DOFA, Satlas and SSL4EO-S12 through
torchgeo's weight registry (Hugging Face `torchgeo/*`).
{% endraw %}

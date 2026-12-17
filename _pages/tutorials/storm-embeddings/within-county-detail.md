---
layout: tutorial
title: "Within-county detail: does the storm effect show what the gust field cannot?"
permalink: /geoai/storm-embeddings/within-county-detail/
redirect_from: /tutorials/storm-embeddings/within-county-detail/
description: "At county level the embedding mostly re-measures the wind. Downscaling county outage predictions needs something else: a signal that varies *inside* counties, where the 2.5 km gust field is nearly flat. This tutorial puts the patch storm effect on the gust grid and tests whether its detail is real."
track: storm-embeddings
number: 6
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/06_within_county_detail.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig8-within-county.webp
minutes: 3
level: "Advanced"
compute: "CPU, minutes per storm"
---
{% raw %}
> At county level the embedding mostly re-measures the wind. Downscaling county outage predictions needs something
> else: a signal that varies *inside* counties, where the 2.5 km gust field is nearly flat. This tutorial puts the
> patch storm effect on the gust grid and tests whether its detail is real.

| **Question** | Does the storm effect vary inside parishes/counties more than noise does, and differently from gust? |
| **Data** | Good patches from Tutorial 4; hourly URMA 10 m gust on its 2.5 km grid |
| **Code** | [`scripts/05_within_county.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/05_within_county.py) (run inside each storm notebook as section 10 by `append_within_county.py`) |
| **Compute** | CPU, minutes per storm |
| **Level** | Advanced |

## What you will learn

- How to put two fields on one grid and split their variance into between-county and within-county parts.
- How to use control counties as a **noise floor**.
- How Moran's I measures whether neighbouring cells agree.

## Steps

| Step | What is done |
|---|---|
| 1. Gust | Storm gust per URMA cell = maximum hourly gust from one day before to two days after landfall. Its county mean agrees with the outage table's gust (ρ = 0.90–0.94). |
| 2. Cells | Good patches are assigned to the nearest URMA cell centre (≤ 2 km); a cell needs ≥ 10 patches, a county ≥ 8 cells. |
| 3. Variance split | Share of cell-level variance within counties, for gust, storm effect and NDVI change. |
| 4. Signal vs noise | Within-county SD of the effect, hit vs control (one-sided Mann–Whitney); Moran's I of the county-demeaned effect (permutation within counties). |
| 5. Drivers | Spearman ρ of the demeaned effect with demeaned gust, pre-storm NDVI, NDVI change and baseline clear fraction. |
| 6. Downscaling view | In each hit county, the share of its top-20% effect cells that are also its top-20% gust cells (20% by chance). |

```bash
export STORM=michael2018
sbatch --job-name=se_within --export=ALL run_step.sbatch append_within_county.py prithvi_eo_v2_300_tl
python write_interpretations.py --within
```

## Results

![Ida within-parish detail](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig8-within-county.webp){: loading="lazy"}

| | Ida | Laura | Michael |
|---|---|---|---|
| Within-unit share of variance (hit), effect / gust | 79% / 32% | 80% / 45% | 78% / 23% |
| Within-unit SD, hit vs control | **2.6×**, p < 0.001 | 1.3×, p = 0.02 | 1.6×, p = 0.09 |
| Moran's I, hit vs control | **0.74** vs 0.34 | 0.46 vs 0.43 | 0.50 vs 0.36 |
| ρ with demeaned gust (hit) | +0.15 | +0.18 | −0.00 |
| ρ with demeaned NDVI change (hit) | −0.51 | −0.25 | −0.64 |
| Top-20% effect cells also top-20% gust | 25% | 31% | 26% |
| Verdict | clear sub-parish detail | little above noise | some detail |

![Michael within-county detail](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-prithvi-eo-v2-300-tl-fig8-within-county.webp){: loading="lazy"}

For Michael the effect is a narrow strip of flattened forest along the Apalachicola valley that crosses county lines,
matched by NDVI loss, while gust is a smooth field peaking at the coast.

## Interpreting the result

- **Most of the effect's variation is inside counties, but so is most of the noise** (controls are 78–91% within).
  The test that matters is whether hit units vary *more* and *more coherently* than controls.
- **The detail is not the wind field:** it is unrelated to gust inside counties, so gust-weighted and effect-weighted
  downscaling would put outages in different places.
- **It follows vegetation loss**, and residual cloud in the baseline is a secondary noise source (lower effect where
  the baseline pre window was less clear), which is why controls are the right comparison.
- There are no sub-county outage records, so this shows the detail is **real and different from gust**, not that it
  predicts where outages occur.

## Try it yourself

1. Change the cell rule to ≥ 20 patches per cell. Does Laura's hit vs control SD ratio change?
2. Replace the storm effect with NDVI change throughout. Is the within-county signal stronger or weaker?

## Key takeaways

- Use control counties as a noise floor for any within-county signal.
- Ida shows strong, coherent sub-parish detail; Michael some; Laura little above noise.
- The detail follows vegetation loss, not gust; validating it for outages needs feeder-level or outage-map data.

**Previous:** [Tutorial 5](/geoai/storm-embeddings/michael-and-model-comparison/) · **Next:** [Tutorial 7: Pre-storm embeddings as exposure features](/geoai/storm-embeddings/prestorm-exposure/)
{% endraw %}

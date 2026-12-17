---
layout: tutorial
title: "A third storm (Michael), and 300M-TL vs 600M-TL"
permalink: /geoai/storm-embeddings/michael-and-model-comparison/
redirect_from: /tutorials/storm-embeddings/michael-and-model-comparison/
description: "Run the same pipeline on Hurricane Michael in Florida, the first storm outside Louisiana, compare the three storms, and test whether the bigger 600M-TL encoder measures damage any better than 300M-TL."
track: storm-embeddings
number: 5
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/05_michael_and_model_comparison.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-michael2018-prithvi-eo-v2-300-tl-fig7-patch-level.webp
minutes: 3
level: "Intermediate"
compute: "Download, composites and embeddings as in Tutorials 1–2; notebooks on CPU"
explorer: storms
---
{% raw %}
> Run the same pipeline on Hurricane Michael in Florida, the first storm outside Louisiana, compare the three storms,
> and test whether the bigger 600M-TL encoder measures damage any better than 300M-TL.

| **Question** | Does the method transfer to a new state and storm type, and does model size matter? |
| **Data** | Michael 2018 composites (baseline 2021), Florida counties; the same pipeline run with both encoders for every storm |
| **Notebooks** | [`notebooks/michael2018/prithvi_eo_v2_300_tl/michael2018_storm_embeddings_prithvi_eo_v2_300_tl.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/michael2018/prithvi_eo_v2_300_tl/michael2018_storm_embeddings_prithvi_eo_v2_300_tl.ipynb), [`notebooks/<storm>/model_comparison/`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/michael2018/model_comparison/michael2018_model_comparison.ipynb) |
| **Compute** | Download, composites and embeddings as in Tutorials 1–2; notebooks on CPU |
| **Level** | Intermediate |

## What you will learn

- How to add a storm: one entry in `STORMS` (state, unit type, windows, baseline year, hit/control units).
- How to compare two models whose embeddings live in different spaces, using scale-free statistics.

## Step 1: Add the storm

```python
"michael2018": {"storm_year": 2018, "base_year": 2021,
                "windows": {"pre": ("09-10", "10-08"), "post": ("10-12", "11-10")},
                "state_fp": "12", "unit": "county", "units": "counties", ...}
```

Michael is an autumn storm, so the baseline also absorbs normal September–November senescence and harvest. The Florida
outage table has no record for Calhoun County, so it is scored but kept out of the hit/control design.

```bash
export STORM=michael2018   # then the same chain: 01 → 02 → 03 (both models) → 04 → notebooks
```

## Results: Michael

![Michael patch level](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-prithvi-eo-v2-300-tl-fig7-patch-level.webp){: loading="lazy"}

- **Clear detection** at patch level: hit − control **+0.0114 [+0.0052, +0.0179]**, p = 0.005; 8 of 10 hit counties
  positive, every control ≤ +0.0003.
- **Largest effects in the forested counties on and east of the track:** Calhoun (+0.0345), Gulf, Jackson, matching
  Michael's known timber damage. Coastal Bay and Franklin score lower: their damage is partly structural, on the coast,
  and masked by clouds in the 2021 baseline.
- **Strongest dose–response of the three storms:** ρ = +0.72 with gust and **+0.63 with outages** (36 counties).
- **Nothing beyond gust:** partial ρ = +0.04, p = 0.82. Gust alone explains Michael's outages (ρ = +0.85).
- Without the 2021 baseline, the correlation with gust disappears (ρ = +0.08): autumn change dominates the raw signal.

## Three storms compared (patch level, 300M-TL)

| | Ida 2021 | Laura 2020 | Michael 2018 |
|---|---|---|---|
| Gust vs outage ρ | 0.69 | 0.80 | 0.85 |
| Hit − control p | 0.009 | 0.43 | 0.005 |
| Adds to gust for outages? | yes (chip level, partial ρ +0.42) | no | no |

The embedding adds information beyond gust only for Ida, the storm where gust explains outages least. Image change is
most useful where flooding, surge or other non-wind damage matters, and least for a dry wind storm like Michael.

## Step 2: Compare 300M-TL and 600M-TL

Embedding distances are on different scales in the two models, so the comparison uses **standardised** hit − control
differences (Cohen's d) and **rank** correlations, with paired bootstraps over parishes.

![Michael model agreement](/assets/portfolio/tutorials/storm-embeddings--figures-michael2018-model-comparison-figC3-model-agreement.webp){: loading="lazy"}

| | Ida | Michael |
|---|---|---|
| Parish/county ranks, 300M-TL vs 600M-TL | ρ = 0.99 | ρ = 1.00 (patch level) |
| ρ with outages, 300M-TL / 600M-TL | +0.51 / +0.48 | +0.63 / +0.63 |
| 600M − 300M, ρ with outages | −0.023 [−0.082, +0.018] | +0.051 [−0.030, +0.174] (chip level) |

The 600M-TL effects are about 27% smaller in absolute value, a scale difference between embedding spaces, not a
difference in what the models detect.

<div class="explorer-slot" data-explorer="storms"></div>

## Interpreting the result

- **The two models are interchangeable** for this task. 300M-TL is half the size and faster, so it is the recommended
  choice, matching the landslide result of the companion backbone study.
- **The method transfers** to a new state and storm type when imagery is clean, but the information beyond gust
  depends on the storm.

## Try it yourself

1. Add a fourth storm (for example Ian 2022 or Helene 2024) to `STORMS`. Pick a baseline year with no storm in the
   same weeks, and justify it in `base_note`.
2. In the comparison notebook, compute Cohen's d for the middle-layer embeddings. Does the middle layer differ more
   between models than the last one?

## Key takeaways

- Michael: clear detection (p = 0.005), ρ = 0.63 with outages, but no information beyond gust.
- Across three storms, the embedding adds to gust only where gust explains outages least (Ida).
- 300M-TL and 600M-TL rank units almost identically (ρ ≥ 0.98); use 300M-TL.

**Previous:** [Tutorial 4](/geoai/storm-embeddings/laura-patch-level/) · **Next:** [Tutorial 6: Within-county detail](/geoai/storm-embeddings/within-county-detail/)
{% endraw %}

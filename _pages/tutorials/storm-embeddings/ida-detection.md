---
layout: tutorial
title: "Detecting Hurricane Ida's footprint, and relating it to gusts and outages"
permalink: /geoai/storm-embeddings/ida-detection/
redirect_from: /tutorials/storm-embeddings/ida-detection/
description: "Score every Louisiana parish with the storm effect, then ask three questions: are hit parishes different from controls, does the effect rise with gust, and does it add anything beyond gust for predicting power outages?"
track: storm-embeddings
number: 3
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/03_ida_detection.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig5-hit-vs-control.webp
minutes: 3
level: "Intermediate"
compute: "CPU, a few minutes"
---
{% raw %}
> Score every Louisiana parish with the storm effect, then ask three questions: are hit parishes different from
> controls, does the effect rise with gust, and does it add anything beyond gust for predicting power outages?

| **Question** | Does the embedding change detect Ida, follow its gust, and help explain outages? |
| **Data** | Chip storm effects from Tutorial 2; parish gust (URMA) and peak share of customers out (EAGLE-I) |
| **Notebook** | [`notebooks/ida2021/prithvi_eo_v2_300_tl/ida2021_storm_embeddings_prithvi_eo_v2_300_tl.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/ida2021/prithvi_eo_v2_300_tl/ida2021_storm_embeddings_prithvi_eo_v2_300_tl.ipynb) |
| **Compute** | CPU, a few minutes |
| **Level** | Intermediate |

## What you will learn

- How to test detection with small samples: bootstrap intervals over parishes and a Mann–Whitney test.
- How to test dose–response with Spearman ρ, and added value with a **partial** Spearman correlation.
- Why a simple vegetation index (NDVI) is the fair comparison for any learned damage score.

## Background: three tests

| Test | Question | Statistic |
|---|---|---|
| Detection | Is the storm effect higher in the 10 hit than the 10 control parishes? | Difference of means, bootstrap 95% CI, Mann–Whitney p |
| Dose–response | Does it rise with gust and with outages, across all scored parishes? | Spearman ρ with bootstrap CI |
| Added value | Does it explain outages beyond what gust explains? | Partial Spearman of outage on effect given gust, permutation p |

With 20 and about 50 parishes, rank-based statistics and resampling are used throughout, with no normality assumption.

## Step 1: Parish scores and the detection test

A parish's score is the mean storm effect of its good chips (≥ 5 chips). Then:

```python
h, c = parish.effect[parish.group == "hit"], parish.effect[parish.group == "control"]
p = stats.mannwhitneyu(h, c).pvalue
```

![Hit vs control](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig5-hit-vs-control.webp){: loading="lazy"}

**Detection: yes.** Hit parishes +0.0089, controls −0.0017; difference **+0.0105 [+0.0059, +0.0158]**, Mann–Whitney
p < 0.001 (8 hit, 10 control parishes). 7 of 8 hit parishes are positive, led by Lafourche, Plaquemines and Jefferson.
Two hit parishes (Livingston, St. John the Baptist) had too few cloud-free chips to score.

## Step 2: Dose–response and added value

The partial Spearman correlation ranks all three variables, removes the part of each rank that gust explains, and
correlates what is left:

```python
def partial_spearman(y, x, z, n_perm=5000):
    ry, rx, rz = (stats.rankdata(v) for v in (y, x, z))
    res = lambda a: a - np.polyval(np.polyfit(rz, a, 1), rz)      # remove the gust trend
    ey, ex = res(ry), res(rx); obs = np.corrcoef(ey, ex)[0, 1]
    perm = np.array([np.corrcoef(ey, rng.permutation(ex))[0, 1] for _ in range(n_perm)])
    return obs, (np.abs(perm) >= abs(obs)).mean()
```

![Dose-response](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig6-dose-response.webp){: loading="lazy"}

| Across 46 parishes | ρ [95% CI] | p |
|---|---|---|
| Storm effect vs gust | +0.37 [+0.04, +0.64] | 0.01 |
| Storm effect vs outages | **+0.51** [+0.21, +0.72] | < 0.001 |
| Gust vs outages | +0.41 [+0.09, +0.65] | 0.004 |
| Storm effect vs outages, given gust (partial) | **+0.42** | 0.004 |
| NDVI change vs outages | −0.49 [−0.70, −0.20] | < 0.001 |

## Step 3: Severity, water and robustness

- **Outage shares are bimodal**: parishes either kept power or lost almost all of it. Among the 10 hard-hit parishes
  (> 50% out), nothing ranks the outage share (median 89%), so Figure 6 mostly reflects *which* parishes were hit.
- **Not only water:** chips with < 10% water still separate hit (+0.0087) from control (−0.0016) parishes. The effect
  grows with water fraction, consistent with damaged marsh and flooding, but also with turbidity.
- **Robustness:** the hit − control difference is positive under every chip filter (+0.0051 to +0.0160). The outage
  correlation depends on the water limit (0.26 with < 10% water, because the hard-hit coastal chips are removed).

## Interpreting the result

- With no labels and no fine-tuning, the frozen encoder detects Ida's footprint and tracks which parishes lost power,
  at least as well as gust, and adds information beyond gust.
- **But NDVI does about as well.** At parish scale, much of what the embedding captures is vegetation loss.
- The imagery is post-event, so as an outage feature it can serve damage assessment or restoration estimates, not a
  pre-landfall forecast ([Tutorial 7](/geoai/storm-embeddings/prestorm-exposure/) tests a forecast-mode feature).

## Try it yourself

1. Repeat the detection test with the **90th-percentile** chip effect per parish (`effect_p90`). Is it stronger?
2. Drop the baseline (use `d_storm` only) and recompute the partial correlation with outages.

## Key takeaways

- Ida: hit − control +0.0105 [+0.0059, +0.0158], p < 0.001; ρ with outages +0.51; partial ρ given gust +0.42.
- NDVI change is the honest benchmark and does about as well at parish scale.
- Small samples call for rank statistics, bootstrap intervals and permutation tests.

**Previous:** [Tutorial 2](/geoai/storm-embeddings/embeddings-and-storm-effect/) · **Next:** [Tutorial 4: Laura and the patch-level cloud mask](/geoai/storm-embeddings/laura-patch-level/)
{% endraw %}

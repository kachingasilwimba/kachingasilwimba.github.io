---
layout: tutorial
title: "When clouds win: Hurricane Laura and the patch-level cloud mask"
permalink: /geoai/storm-embeddings/laura-patch-level/
redirect_from: /tutorials/storm-embeddings/laura-patch-level/
description: "The whole-chip filter that worked for Ida leaves Laura's landfall parishes with no usable chip. Scoring parishes from individual 480 m patches that were clear in all four windows recovers them, and shows where the method's limits are."
track: storm-embeddings
number: 4
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/04_laura_patch_level.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-laura2020-prithvi-eo-v2-300-tl-fig7-patch-level.webp
minutes: 3
level: "Intermediate"
compute: "CPU, minutes (no new model runs)"
---
{% raw %}
> The whole-chip filter that worked for Ida leaves Laura's landfall parishes with no usable chip. Scoring parishes
> from individual 480 m patches that were clear in all four windows recovers them, and shows where the method's
> limits are.

| **Question** | Can we score a storm when scattered clouds remove whole chips, and does Laura's result match Ida's? |
| **Data** | Laura 2020 composites (baseline 2022), patch tokens saved by `03_embed.py`, parish gust and outages |
| **Code** | [`scripts/04_patches.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/04_patches.py); notebook section 8 of [`laura2020_storm_embeddings_prithvi_eo_v2_300_tl.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/laura2020/prithvi_eo_v2_300_tl/laura2020_storm_embeddings_prithvi_eo_v2_300_tl.ipynb) |
| **Compute** | CPU, minutes (no new model runs) |
| **Level** | Intermediate |

## What you will learn

- Why a 6.7 km chip that must be 90% clear in four images is a demanding filter under summer cumulus.
- How to score at the level of single Prithvi tokens, and what "cloud leakage" through attention means.
- How to tell a coverage failure from a real absence of signal.

## Background: what went wrong at chip level

Laura's post window was only 17 days (Hurricane Sally followed), and the only storm-free baseline year, 2022, had a
cloudy pre window (73% median scene cloud). With the chip filter, **5 hit and 1 control parish** were scored, and the
landfall parishes had **zero** good chips. The chip-level result (hit − control −0.0032, p = 0.67) is therefore
not evidence of no effect.

## Step 1: Build a patch table

`03_embed.py` already saved the pre/post cosine similarity of every patch token. `04_patches.py` adds, per patch, its
parish, valid-pixel fraction per window, water fraction and NDVI:

```python
t["d_storm"] = 1 - cos_storm[idx]; t["d_base"] = 1 - cos_baseline[idx]
t["effect"] = t.d_storm - t.d_base
```

## Step 2: Keep patches clear in all four windows, then score parishes

```python
def patch_ok(df, pv=0.9, wmax=30, chip_min=0.0):
    ok = np.all([df[f"valid_{w}"] >= pv for w in WINS], axis=0) \
       & np.all([df[f"chip_valid_{w}"] >= chip_min for w in WINS], axis=0)
    return ok & (df.water_pct < wmax) & df.GEOID.notna()
parish = PT[patch_ok(PT)].groupby("GEOID").effect.agg(["size", "mean"])
parish = parish[parish["size"] >= 100]          # >= 100 good patches (~20 km² of clear land)
```

**Caveat: cloud leakage.** A token is not computed from its own pixels alone; attention mixes in the rest of the chip,
where cloud gaps were filled with the band mean. The robustness check also requires the *parent chip* to be ≥ 50% or
≥ 75% clear (`chip_min`).

## Results

![Laura patch level](/assets/portfolio/tutorials/storm-embeddings--figures-laura2020-prithvi-eo-v2-300-tl-fig7-patch-level.webp){: loading="lazy"}

- **Coverage restored:** all 20 design parishes are scored (Calcasieu 1,978 good patches vs 0 good chips), 51 in total.
- **The signal is confined to the landfall core:** Cameron (+0.0267), Calcasieu (+0.0198) and Vermilion (+0.0142) are the
  highest in Louisiana, and all 4 parishes with gust ≥ 48 m/s are positive.
- **No detection over the 10-vs-10 design:** hit − control +0.0062 [−0.0018, +0.0148], p = 0.43. Six hit parishes had
  38–46 m/s gusts inland, in rice, pasture and forest, and all are negative.
- **Weak dose–response:** vs outage ρ = +0.28, p = 0.05, and it vanishes when the parent chip must be ≥ 75% clear.
  Gust alone predicts Laura's outages with ρ = +0.80.

**Check on Ida.** On Ida, where both methods work, the patch-level mask reproduces the chip-level detection (hit − control
+0.0266, p = 0.009; parish ranks ρ = 0.83 between the two methods).

## Interpreting the result

- **Cloud cover decides whether the method works.** Ida's post window had 96% clear coverage and a median of 4 clear
  observations per pixel; Laura's had 66% and 1.
- **The baseline year is a weaker reference for Laura.** South-west Louisiana's rice and pasture change a lot every
  late summer, so subtracting 2022 removes most of the hit–control difference.
- Patch-level scoring is the better default when clouds are scattered, but it admits more noise, so it needs the
  leakage check.

## Try it yourself

1. Re-run the parish scores with `chip_min=0.5` and `0.75`. How many parishes survive, and what happens to ρ with outages?
2. Use several baseline years (for example the median Δ of 2016–2019 and 2022–2023) instead of one.

## Key takeaways

- Scoring from single clear patches recovers parishes that whole-chip filters lose.
- Laura's footprint is visible only in the landfall core; no reliable parish-scale detection or dose–response.
- Always check whether a null result is a coverage failure.

**Previous:** [Tutorial 3](/geoai/storm-embeddings/ida-detection/) · **Next:** [Tutorial 5: Michael, and 300M-TL vs 600M-TL](/geoai/storm-embeddings/michael-and-model-comparison/)
{% endraw %}

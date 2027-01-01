---
layout: tutorial
title: "From composites to embeddings and a storm effect"
permalink: /geoai/storm-embeddings/embeddings-and-storm-effect/
redirect_from: /tutorials/storm-embeddings/embeddings-and-storm-effect/
description: "Cut every composite into 224 × 224 chips, run the frozen Prithvi encoder on each, and turn the before/after embeddings into a storm effect that removes normal seasonal change."
track: storm-embeddings
number: 2
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/02_embeddings_and_storm_effect.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig3-tile-T15RYP.webp
minutes: 3
level: "Beginner"
compute: "1 GPU, about 7 minutes for Ida with 300M-TL (9 minutes with 600M-TL)"
---
{% raw %}
> Cut every composite into 224 × 224 chips, run the frozen Prithvi encoder on each, and turn the before/after
> embeddings into a storm effect that removes normal seasonal change.

| **Question** | How do we turn four images of a place into one number for "how much more did it change than usual"? |
| **Data** | The four composites per tile from Tutorial 1; for Ida, 5,376 chips × 4 windows |
| **Code** | [`scripts/03_embed.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/03_embed.py) |
| **Follow-up** | [Prithvi capabilities, section 5.2](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/prithvi_eo_capabilities/Prithvi_storm_capabilities.ipynb) |
| **Compute** | 1 GPU, about 7 minutes for Ida with 300M-TL (9 minutes with 600M-TL) |
| **Level** | Beginner |

## What you will learn

- How to load a pre-trained Prithvi encoder with TerraTorch and pass it the date and location.
- What cosine distance between embeddings measures, and why it needs a baseline year.
- Why the raw before/after change is not a damage map.

## Step 1: Cut chips and handle missing pixels

Each tile is cut into a 16 × 16 grid of 224 × 224 px chips (6.72 km). Each chip records its parish (at the chip
centre), its valid-pixel fraction per window and its water fraction. Pixels without a clear observation are set to the
**band mean**, which becomes 0 after normalisation, the most neutral value.

## Step 2: Run the frozen encoder

```python
from terratorch.models.backbones import prithvi_vit
model = getattr(prithvi_vit, "prithvi_eo_v2_300_tl")(pretrained=True, ckpt_path=CKPT, num_frames=1).eval()
x = (chips - MEAN) / STD                              # (B, 6, 1, 224, 224), the model's own band statistics
tc = torch.tensor([[[year, day_of_year]]] * B)        # composite's mean acquisition day
out = model.forward_features(x, temporal_coords=tc, location_coords=lat_lon)
tokens = out[-1][:, 1:]                               # last block, class token dropped: (B, 196, 1024)
chip_embedding = tokens.mean(1)                       # one 1,024-number vector per chip and window
```

- 300M-TL uses 16 px patches, so each chip has 14 × 14 = **196 tokens** of 480 m. 600M-TL uses 14 px patches:
  16 × 16 = 256 tokens of 420 m and 1,280 numbers each.
- The script also saves the middle block (12 of 24) as a check, and the per-patch cosine similarity for both pairs of
  windows, used later at patch level ([Tutorial 4](/geoai/storm-embeddings/laura-patch-level/)).

## Step 3: Change and storm effect

For each chip, Δ = 1 − cos(e<sub>pre</sub>, e<sub>post</sub>): 0 when the description is unchanged, larger when it changed.

```
storm effect = Δ(storm year) − Δ(baseline year)
```

Positive = the place changed **more than it normally does** over those weeks.

## Step 4: Quality filter

Keep chips with **≥ 90% valid pixels in all four composites**, **< 30% water**, and ≥ 50% of the chip inside its
parish. A parish needs ≥ 5 good chips to be scored. Water is excluded because open water changes with turbidity, not
damage: Lake Pontchartrain turned brown with sediment after Ida.

## Results (Ida)

![Tile T15RYP](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig3-tile-T15RYP.webp){: loading="lazy"}

Per 480 m patch, the storm effect is positive along the north shore of Lake Pontchartrain and in the marshes south-east
of New Orleans, east of Ida's track, where a northward-moving hurricane's strongest winds are.

![Change maps](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig4-change-maps.webp){: loading="lazy"}

- **(a) The raw 2021 change is not a damage map.** It is high in the agricultural north-east (Morehouse, West Carroll),
  where crops are harvested every late August–September and Ida's winds were weak.
- **(b) Subtracting 2019 removes that.** The north-east turns neutral or blue (it changed even more in 2019), and what
  remains red is concentrated near landfall: Lafourche, Jefferson, Plaquemines and St. Charles.
- Without the baseline, parish change still follows gust (ρ = +0.52) but not outages (partial on gust ρ = +0.09).

## Does the baseline always help?

The answer depends on the land cover. Harvest can change the appearance of a field every year.
Subtracting a storm-free year helps remove that signal. In a forest with little seasonal change, the
second year can add noise.

To test this, compare pairs of forest patches from a US Forest Service aerial survey, one damaged and
one undamaged. The area under the ROC curve (AUC) measures how often the damaged patch gets the higher
score. An AUC of 0.50 corresponds to chance.

| Forest survey | Storm-year change alone | After subtracting the baseline |
|---|---:|---:|
| Ida | 0.71 | 0.61 |
| Laura | 0.82 | 0.69 |
| Michael | 0.91 | 0.85 |

For Michael, the raw change ranked the damaged patch higher in about 91 out of 100 pairs.
Keep both scores when you build a map. The survey tested forest damage only, so these results
cannot tell us which score works better on farmland or near power lines.

## Interpreting the result

- Cosine distance compares the directions of the vectors. A large value tells us the image features changed.
  Identifying the cause requires other evidence.
- Choose a baseline year with no storm near the area in those weeks (`base_note` in `storm_config.py` records the reasons).

## Try it yourself

1. Compute the storm effect from the **middle block** (`emb_mid.npy`). Does the map change?
2. Replace 1 − cos with the Euclidean distance between the vectors. Which parishes move up or down the ranking?

## Key takeaways

- A frozen encoder plus cosine distance gives a label-free change score per chip.
- Subtracting a baseline helps account for harvest. On surveyed forest, storm-year change alone ranked damage more accurately.
- Filter chips on cloud gaps and water before scoring.

**Previous:** [Tutorial 1](/geoai/storm-embeddings/hls-download-and-composites/) · **Next:** [Tutorial 3: Detecting Ida's footprint](/geoai/storm-embeddings/ida-detection/)
{% endraw %}

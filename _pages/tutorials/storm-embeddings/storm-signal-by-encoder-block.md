---
layout: tutorial
title: "Measuring hurricane damage at different depths of the Prithvi encoder"
permalink: /geoai/storm-embeddings/storm-signal-by-encoder-block/
redirect_from: /tutorials/storm-embeddings/storm-signal-by-encoder-block/
description: "The storm study measures how much each 480 m patch changed across a hurricane, using the **last** layer of the frozen Prithvi encoder. This tutorial repeats the measurement at four depths and asks whether an earlier layer sees the storm better."
track: storm-embeddings
number: 11
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/11_storm_signal_by_encoder_block.md
image: /assets/portfolio/tutorials/storm-embeddings--notebooks-cross-storm-encoder-blocks-figures-A1-storm-signal-by-block.webp
minutes: 5
level: "Intermediate"
compute: "GPU, about 5–7 minutes per storm; notebook on CPU, a few minutes"
---
{% raw %}
> The storm study measures how much each 480 m patch changed across a hurricane, using the **last** layer of the frozen
> Prithvi encoder. This tutorial repeats the measurement at four depths and asks whether an earlier layer sees the storm
> better.

| **Question** | Is the hurricane signal stronger at an intermediate encoder block than at the last one? |
| **Data** | Cloud-free HLS composites for Hurricanes Ida (2021), Laura (2020) and Michael (2018), the study's patch tables, URMA gusts and power-outage records |
| **Model** | Prithvi-EO-2.0-300M-TL, **frozen** (no fine-tuning), 24 transformer blocks |
| **Code** | [`scripts/08_embed_blocks.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/08_embed_blocks.py) and [`notebooks/cross_storm/encoder_blocks/storm_signal_by_encoder_block.ipynb`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/notebooks/cross_storm/encoder_blocks/storm_signal_by_encoder_block.ipynb) |
| **Compute** | GPU, about 5–7 minutes per storm; notebook on CPU, a few minutes |
| **Level** | Intermediate |

## What you will learn

- What an encoder **block** is, and how to read token embeddings from any block.
- How the study turns embeddings into a per-patch **storm effect** with a storm-free baseline year.
- How to compare layers fairly with **scale-free** statistics (AUC, Spearman ρ, partial ρ).

## Background: blocks, tokens and embeddings

Prithvi's first layer cuts a 224 × 224 image (6 bands, 30 m pixels, 6.72 km across) into 16 × 16-pixel patches and turns
each into one **token**: a vector of 1,024 numbers. That gives 14 × 14 = 196 tokens per image, each covering
480 m × 480 m.

The tokens then pass through **24 transformer blocks**. Every block takes all 196 tokens, lets them exchange information
(attention), and outputs 196 refined tokens of the same size. So "block 6" means "the tokens after six layers".

Prithvi was pre-trained as a **masked autoencoder**: it learned to fill in hidden patches. The last blocks are therefore
shaped for reconstructing pixels, while middle blocks tend to hold more general features of the land surface. In the
landslide study, landslides and background separated best in the middle of the encoder. Does the same hold for
hurricane damage?

> **Blocks are not channels.** Channels are the 6 input bands, or the 1,024 numbers in a token. Blocks are layers in
> depth. Every block sees all 6 bands, already mixed by the first layer.

## Background: the storm effect

For each storm, the study builds four cloud-free composites of the same area:

| | Before | After |
|---|---|---|
| **Storm year** | pre-landfall weeks | post-landfall weeks |
| **Baseline year** (no storm) | same calendar weeks | same calendar weeks |

For each 480 m patch:

```
storm change    = 1 − cos(token before, token after)        in the storm year
baseline change = 1 − cos(token before, token after)        in the baseline year (season only)
storm effect    = storm change − baseline change
```

Cosine similarity compares the direction of two token vectors (1 = identical). Subtracting the baseline removes normal
seasonal change. Patches are kept only if they are at least 90% clear in all four composites and less than 30% water,
and a parish or county is scored only if it has at least 100 good patches.

**Hit** units are the 10 parishes or counties with the highest storm gusts; **control** units are the 10 with the
lowest.

## Step 1: Embed at four blocks

`08_embed_blocks.py` runs the frozen encoder on exactly the inputs of the study's `03_embed.py` and keeps the tokens of
blocks 6, 12, 18 and 24 (a quarter of the depth each):

```python
BLOCKS = [SPEC["depth"] // 4 * k - 1 for k in (1, 2, 3, 4)]          # 0-based: 5, 11, 17, 23
out = model.forward_features(x, temporal_coords=tc, location_coords=loc)   # list: one output per block
tok = {bl: out[bl][:, 1:] for bl in BLOCKS}                           # drop the class token -> (B, 196, 1024)
cs = torch.nn.functional.cosine_similarity(tok_before[bl], tok_after[bl], dim=-1).reshape(B, 14, 14)
```

It saves `patch_cos_{storm,baseline}_b{block}.npy` and checks that block 24 reproduces the study's saved values:

```
check vs 03_embed.py (last block, storm pair): r = 1.00000, mean |diff| = 0.00001
```

Run it once per storm:

```bash
cd ~/nasa_project/Prithvi_Storm_Embedding/scripts
for s in ida2021 laura2020 michael2018; do
  STORM=$s sbatch --job-name=se_blocks_$s --gres=gpu:1 --cpus-per-task=8 --mem=64G --time=6:00:00 \
      --export=ALL run_step.sbatch 08_embed_blocks.py prithvi_eo_v2_300_tl
done
```

## Step 2: Score each block

The notebook loops over storms and blocks. For each block it rebuilds the per-unit storm effect with the study's
filters and computes:

- **Hit-vs-control AUC**: the probability that a random hit unit has a larger storm effect than a random control unit
  (0.5 = no separation, 1 = perfect), with a Mann–Whitney p-value and a bootstrap interval.
- **Spearman ρ** between the storm effect and gust, and between the storm effect and the peak share of customers without
  power, over all scored units.
- **Partial ρ with outage given gust**: does the embedding add information about outages beyond what the gust already
  explains? (Both are ranked, gust is regressed out of each, and the residuals are correlated.)

These statistics are **scale-free**: cosine distances are larger in some blocks than others, but ranks and AUCs can be
compared directly.

```python
auc = stats.mannwhitneyu(hit, control).statistic / (len(hit) * len(control))
rho, p = stats.spearmanr(effect, outage)
```

## Results

![Storm signal by encoder block](/assets/portfolio/tutorials/storm-embeddings--notebooks-cross-storm-encoder-blocks-figures-A1-storm-signal-by-block.webp){: loading="lazy"}

| Storm | Block | Hit vs control AUC [95% interval] | ρ with outage | Partial ρ given gust |
|---|---|---|---|---|
| Ida | 6 | **0.91** [0.73, 1.00], p = 0.002 | 0.31 | **0.31**, p = 0.016 |
| Ida | 24 (study) | 0.85 [0.63, 1.00], p = 0.009 | 0.21 | 0.22, p = 0.081 |
| Laura | 6 | 0.66 [0.38, 0.88], p = 0.24 | 0.26 | 0.21, p = 0.14 |
| Laura | 24 (study) | 0.61 [0.34, 0.84], p = 0.43 | 0.28 | 0.25, p = 0.082 |
| Michael | 18 | 0.88 [0.68, 1.00], p = 0.005 | 0.66 | 0.07, p = 0.71 |
| Michael | 24 (study) | 0.88 [0.69, 1.00], p = 0.005 | 0.63 | 0.04, p = 0.82 |

## Interpreting the result

- **The depth barely matters for detection.** For each storm, the AUC changes by at most 0.06 between blocks, and the
  intervals overlap almost completely. Ida and Michael are detected at every block; Laura at none.
- **No single block wins for all storms.** Block 6 is best for Ida, block 18 for Michael (by a hair), and Laura is
  flat. With 10 hit and 10 control units per storm, these differences are within noise.
- **One lead worth following:** for Ida, block 6 relates to outages beyond gust (partial ρ = 0.31, p = 0.016), more
  than the last block (0.22, p = 0.081). One storm out of three is not enough to change the method, but it is a reason to
  keep earlier blocks in future outage models.
- **Michael's outages are explained by gust alone** (ρ = 0.85), so the embedding cannot add anything there at any depth.
- **Conclusion:** keeping the last block, as the study does, is fine.

## Try it yourself

1. Combine blocks: average the storm effect over blocks 6–24. Does the AUC become more stable?
2. Repeat with the **600M-TL** encoder (32 blocks: use 8, 16, 24, 32). Is the pattern the same?
3. Instead of cosine distance between whole tokens, use the distance along the first principal component of the
   baseline-year changes. Does that isolate damage better?

## Key takeaways

- A transformer's blocks are layers in depth; any block's tokens can be read with `forward_features`.
- Compare layers with scale-free statistics (AUC, ranks), not raw distances.
- For hurricane damage, the block barely changes the result; Ida's block 6 outage signal is a lead to test on more storms.

**Previous:** [Tutorial 10](/geoai/storm-embeddings/publication-figures/) · **Back to the [tutorial index](/geoai/#storm-embeddings)**
{% endraw %}

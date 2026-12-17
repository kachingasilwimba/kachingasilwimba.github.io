---
layout: tutorial
title: "Downloading HLS imagery and building cloud-free composites"
permalink: /geoai/storm-embeddings/hls-download-and-composites/
redirect_from: /tutorials/storm-embeddings/hls-download-and-composites/
description: "Find every Harmonized Landsat–Sentinel-2 (HLS) image of the storm area in four windows, download only the bands Prithvi needs, and combine each window into one cloud-free median image per tile."
track: storm-embeddings
number: 1
source: https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/tutorials/01_hls_download_and_composites.md
image: /assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig2-composite-quality.webp
minutes: 3
level: "Beginner"
compute: "CPU only: download up to a day (16 parallel streams), composites a few hours on 8 cores"
---
{% raw %}
> Find every Harmonized Landsat–Sentinel-2 (HLS) image of the storm area in four windows, download only the bands
> Prithvi needs, and combine each window into one cloud-free median image per tile.

| **Question** | How do we get one clean, comparable image of every tile before and after the storm, and in a normal year? |
| **Data** | NASA HLS v2.0 (S30 = Sentinel-2, L30 = Landsat), 30 m, MGRS tiles of ~110 km; for Ida, 21 tiles and 1,002 images |
| **Code** | [`scripts/estimate_download_size.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/estimate_download_size.py), [`scripts/01_download_hls.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/01_download_hls.py), [`scripts/02_composite.py`](https://github.com/kachingasilwimba/Prithvi_Storm_Embeddings/blob/main/scripts/02_composite.py) |
| **Compute** | CPU only: download up to a day (16 parallel streams), composites a few hours on 8 cores |
| **Level** | Beginner |

## What you will learn

- How to search NASA's CMR catalogue for HLS granules by area and date.
- How to read the HLS **Fmask** quality layer bit by bit.
- Why a **median composite** of a month of images beats any single post-storm image.

## Background

HLS puts Landsat 8/9 and Sentinel-2 on the same 30 m grid with the same corrections, so images from both satellites can
be stacked directly. That gives an image every 2–3 days, which matters after a hurricane, when most days are cloudy.
Prithvi was pre-trained on six HLS bands:

```python
BANDS = {"HLSS30": ["B02", "B03", "B04", "B8A", "B11", "B12"],   # Blue, Green, Red, NIR narrow, SWIR-1, SWIR-2
         "HLSL30": ["B02", "B03", "B04", "B05", "B06", "B07"]}   # the same bands on Landsat
QA = "Fmask"
```

## Step 1: Estimate the size, then search and download

`estimate_download_size.py` runs the search only and prints the expected volume. `01_download_hls.py` then searches
the CMR catalogue page by page:

```python
r = requests.get("https://cmr.earthdata.nasa.gov/search/granules.umm_json", params={
    "short_name": "HLSS30", "version": "2.0", "provider": "LPCLOUD",
    "bounding_box": "west,south,east,north", "temporal": f"{t0}T00:00:00Z,{t1}T23:59:59Z", "page_size": 2000})
```

It keeps **whole tiles** and **all images** (no cloud filter at this stage), downloads only the six bands and Fmask,
and writes the granule list to `results/<storm>/hls_granules.csv`. Finished files are skipped on a re-run, and the work
can be split into shards (`01_download_hls.py <shard> <n_shards>`).

## Step 2: Read Fmask

Fmask packs several flags into one byte per pixel. A pixel is used only if it is not cloud, next to cloud, cloud shadow,
snow/ice, or high aerosol:

```python
def clear_mask(fmask):                      # scripts/storm_config.py
    bad = ((fmask >> 1) & 1) | ((fmask >> 2) & 1) | ((fmask >> 3) & 1) | ((fmask >> 4) & 1)
    high_aerosol = ((fmask >> 6) & 3) == 3
    return (bad == 0) & ~high_aerosol & (fmask != 255)

def water_mask(fmask):
    return ((fmask >> 5) & 1).astype(bool) & (fmask != 255)
```

## Step 3: Median composite per tile and window

For every pixel, the clear observations of the window are stacked and their **median** taken, band by band:

```python
stack[k] = np.where(clear[k] & (a != NODATA), a, np.nan)      # one layer per image
med = np.nanmedian(stack, axis=0)                              # ignores cloudy pixels
```

Each composite has 8 bands: the 6 reflectances, the **number of clear observations**, and the **water frequency**
(share of valid observations flagged as water). Pixels with no clear observation are set to −9999.

## Results (Ida)

![Composite quality](/assets/portfolio/tutorials/storm-embeddings--figures-ida2021-prithvi-eo-v2-300-tl-fig2-composite-quality.webp){: loading="lazy"}

| Window | Mean share of tile pixels with ≥ 1 clear observation |
|---|---|
| 2021 pre | 87% |
| 2021 post | 96% |
| 2019 pre (baseline) | 80% |
| 2019 post (baseline) | 93% |

- Each window has 236–260 images over 21 tiles (about 12 per tile, 70% Sentinel-2).
- The median pixel has only **2–4 clear observations** per window, so composites are medians of few values.
- The **pre-storm windows are the cloudiest** (late-summer thunderstorms). The 2019 pre window clouded over part of
  tile T15RYP, which later removes two parishes from the analysis.

## Interpreting the result

- A month-long median removes most clouds and noise, but it mixes days 1–30 after landfall, so damage, flooding and
  early recovery are blended.
- Cloud cover is the main limitation of the whole method. For Laura, the short post window (17 days, before Hurricane
  Sally) and a cloudy baseline year left 66% clear coverage and a median of **one** clear observation
  ([Tutorial 4](/geoai/storm-embeddings/laura-patch-level/)).

## Try it yourself

1. Open one composite in QGIS and display band 7 (number of clear observations). Where are the gaps?
2. Change `clear_mask` to also drop moderate aerosol (level 2). How much coverage is lost?

## Key takeaways

- Download whole tiles and all images; filter clouds per pixel later, with Fmask.
- A per-pixel median over a window gives a near cloud-free image from 2–4 clear looks.
- Record clear-observation counts and water frequency with every composite; later steps filter on them.

**Previous:** [Tutorial 0](/geoai/storm-embeddings/getting-started/) · **Next:** [Tutorial 2: From composites to embeddings](/geoai/storm-embeddings/embeddings-and-storm-effect/)
{% endraw %}

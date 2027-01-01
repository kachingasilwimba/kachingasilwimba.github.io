"""Settings of the soil moisture series for make_site_fm_lessons.py (only the names in capitals are read)."""
TRACK = "soil-moisture"
REPO_URL, BRANCH = "https://github.com/kachingasilwimba/soil-moisture-hls-prithvi", "main"
TITLE = "Soil moisture from satellite images with Earth-observation foundation models"
BLURB = ("Estimating soil moisture at 5 cm depth at New York State Mesonet stations with Prithvi-EO-2.0, TerraMind "
         "and OlmoEarth, frozen and fine-tuned, tested on years and stations the models never saw, against weather and soil maps.")
_CPU = "No training of the image models; notebook: CPU"
_EMB = "Embeddings: 1 GPU; notebook: CPU"
_P1, _P2 = "Part 1 · Pilot and baseline", "Part 2 · Comparing models and images"
LESSONS = [
    ("soil_moisture_pilot", "pilot-ten-stations", _P1, "Intermediate", _EMB,
     "1,306 clear HLS images of ten New York State Mesonet stations, April to October 2017-2024",
     "Can a pretrained image model estimate soil moisture, and does it add anything to weather data?",
     "Predict soil moisture at ten stations from frozen Prithvi embeddings, weather and simple indices, in unseen years "
     "and at unseen stations.",
     "In an unseen year, images and weather together are best (RMSE 0.059 m³/m³, r 0.80). At an unseen station Prithvi "
     "misses how wet the place is."),
    ("soil_moisture_all_stations", "all-stations-soil-maps", _P1, "Intermediate", "Notebook: CPU",
     "121 stations with weather, POLARIS soil maps and terrain; no images",
     "Do soil maps, terrain or more training stations fix the failure at new stations?",
     "Set the bar that satellite images have to beat, with weather, soil maps and terrain at 121 stations.",
     "Soil maps help reliably but little (RMSE 0.092 to 0.086 m³/m³), terrain adds nothing measurable, and more than about "
     "40 training stations bring no further gain."),
    ("soil_moisture_model_comparison", "model-comparison", _P2, "Advanced", _EMB,
     "13,306 HLS images of 121 stations, and 9,398 original Sentinel-2 images of the same overpasses",
     "Which image model reads soil moisture best, and does the answer depend on the kind of image?",
     "Compare frozen Prithvi-600M-TL, TerraMind-L and OlmoEarth-L on the same images, then repeat the test with original "
     "Sentinel-2 images.",
     "On HLS, Prithvi is reliably best. On 10 m Sentinel-2 with all bands TerraMind-L overtakes it. At new stations no model "
     "reliably beats soil maps and weather."),
    ("soil_moisture_ground_images", "ground-from-above", _P2, "Beginner", _CPU,
     "9,398 Sentinel-2 images at 10 m; the 119 stations with at least 30 images are analysed; ESA WorldCover land cover",
     "What does the ground around the stations look like, and can soil moisture be seen?",
     "Look at the stations from above: dry and wet days, the seasons, land cover, and how far from the station the "
     "moisture signal reaches.",
     "Wetter soil goes with more leaf water and less shortwave infrared, but weakly (correlations up to 0.27). The signal is "
     "strongest within 200 m of the station and mostly gone beyond 500 m."),
    ("soil_moisture_where_to_look", "where-to-look", _P2, "Advanced", _EMB,
     "9,344 Sentinel-2 images at 10 m around 119 stations, with ESA WorldCover land cover",
     "Do the estimates get better if the models look only at the ground close to the station?",
     "Change what the models look at: windows from 160 m to 2.2 km, open ground only, and the departure from the usual look "
     "of the place.",
     "No. Looking at 320 m instead of 960 m makes Prithvi and TerraMind-L worse. Comparing an image with the usual look of "
     "the station gives a small, reliable gain. TerraMind-L owes its Sentinel-2 result mostly to the extra bands."),
    ("soil_moisture_fine_tuning", "fine-tuning", "Part 3 · Training the models", "Advanced", "Training: GPU; notebook: CPU",
     "10,253 HLS images at 117 stations, each with two earlier clear images at most 60 days back",
     "Does Prithvi read soil moisture better with several dates, or after light training on the task?",
     "Give Prithvi-600M-TL one or three dates, frozen and lightly fine-tuned, and compare it with fine-tuned TerraMind-L and a "
     "small network trained from scratch.",
     "Fine-tuning lowers Prithvi's error in an unseen year from 0.061 to 0.057 m³/m³. Extra dates bring no reliable gain. "
     "Pretraining pays: a small network trained from scratch reaches only 0.070."),
]
# These figures plot single dated readings of named Mesonet stations. The data must be requested from the Mesonet, so they stay out of the public pages.
SKIP_IMAGES = {"soil_moisture_pilot": (2, 4, 5)}
SKIP_NOTE = ("*Figure not shown here: it plots individual station readings. The data can be requested from the "
             "[New York State Mesonet](https://nysmesonet.org/).*")
START = {
    "summary": "What the soil moisture project asks, how the tests are kept honest, and what has been found so far.",
    "image_of": 4,
    "body": """> @SUMMARY@

| **Question** | Can satellite images tell how wet the top 5 cm of the soil is, and do they add anything to weather and soil maps? |
| **Repository** | [soil-moisture-hls-prithvi](@REPO@) |
| **Level** | Beginner |

## Why this is hard

Satellites that take ordinary images see plants and bare ground, not the water in the soil. Two different things must be predicted. The **level** is how wet a place is on average, which depends on soil, slope and drainage. The **changes** are the ups and downs with rain and drying. A model can do well on one and fail on the other.

## How the tests are kept honest

- **Whole years or whole stations are left out**, never random days, because neighbouring days look alike.
- **The image models are frozen in every lesson but the last.** They were pretrained on other data and never see a soil moisture reading; a simple regression sits on top. The last lesson trains them lightly.
- **Every result is compared with a version without images:** weather with the known level, or weather with soil maps.
- **Differences are paired by station**, with 95 % intervals. A difference is called reliable if its interval excludes zero.

## What has been found so far

1. **Where a station already has a record, images add to weather.** The error in an unseen year falls from 0.061 to 0.055 m³/m³ with Prithvi-600M-TL.
2. **Which model is best depends on the image.** Prithvi leads on HLS, the kind it was pretrained on; TerraMind-L leads on original 10 m Sentinel-2 with all bands.
3. **New places stay unsolved.** No image model reliably beats soil maps and weather there, because the average wetness of a new place cannot be read from the images.
4. **The visible signal is local and weak.** Single colours follow moisture best within 200 m of the station.
5. **Yet the models need the wide view.** Averaging their features over 320 m instead of 960 m does not help any model, and makes two of three worse.
6. **Light training helps, extra dates do not.** Fine-tuning lowers the error of Prithvi on HLS in an unseen year from 0.061 to 0.057 m³/m³, from images alone. Two earlier images add nothing reliable.

## The lessons in this series

@LESSONS@

## Data and credits

Soil moisture and weather: New York State Mesonet, on request; the readings are not published here. Images: NASA Harmonized Landsat Sentinel-2, and modified Copernicus Sentinel data 2017-2024. Land cover: © ESA WorldCover project 2021. Soil: POLARIS. Terrain: Geomorpho90m.
""",
}

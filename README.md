# kachingasilwimba.com

Kachinga Silwimba’s research portfolio and GeoAI Projects lessons run on Jekyll and GitHub Pages.

## Structure

| Path | Purpose |
| --- | --- |
| `_layouts/portfolio.html` | Shared navigation, metadata and footer |
| `_includes/home-intro.html`, `_pages/about.html` | Homepage introduction, research highlights, publications, GeoAI lessons and profile |
| `_includes/home-header.html`, `_includes/home-footer.html` | Site-wide navigation, footer links and homepage credits |
| `_pages/research.html`, `assets/portfolio/research-chart.js` | Full project summaries, model comparisons, interactive chart and links to the research gallery |
| `_data/model_comparison.yml`, `_pages/model-comparison.html` | Interactive model comparison, measurements, experiment notes and sources |
| `_data/image_comparisons.yml`, `_includes/image-comparison.html` | Aligned windows into original study figures for lessons and the dashboard |
| `_data/research.yml` | Publications and research writing, including citation details |
| `_data/research_gallery.yml`, `_layouts/study.html` | Case studies, figure descriptions, credits and links |
| `_data/activities.yml` | Talks, training, outreach, datasets and software |
| `_pages/cv.html`, `assets/Kachinga_Silwimba_Resume.pdf` | Web and downloadable résumés |
| `_data/tutorials.yml`, `_pages/tutorials/`, `_layouts/tutorial.html` | Tutorial index, lesson content and template |
| `assets/portfolio/` | Fonts, images, styles, JavaScript and chart data |
| `terratorch-learning-lab/` | TerraTorch and Prithvi-EO learning lab with the shared portfolio layout |

## Updating content

- Edit the nine homepage research cards in reading order in `_data/featured_research.yml`. The GeoAI Projects links open the lesson list at `/geoai/#lessons`.
- Add a paper to `publications` in `_data/research.yml`. Set `kind: Journal article` for journal articles. Use a consistent topic and list authors in publication order, separated by commas with “, and ” before the last author. The library builds its filters and citations from these fields.
- Set the optional `study` field to the matching project ID to link a publication to a case study. For a new project, add its figures to `_data/research_gallery.yml` and a page under `_pages/` using `emulation.html` as a template. Keep project and figure IDs stable for shared links.
- Add talks, training and datasets to the matching lists in `_data/activities.yml`. Keep the web résumé and PDF in sync.
- The interactive chart on `/research/` and the tutorial charts share `assets/portfolio/tutorials/data/explorers.json`. Some recorded outage ratios exceed one. Verify the denominators before interpreting ratios as percentages or removing the provisional notice. The research index plots wind gust and storm effect only.
- The public tutorials link to private project repositories. Keep access labels up to date if their visibility changes.

The homepage uses the first three journal articles in the publication list. Edit the featured lesson paths and titles in the front matter of `_pages/about.html`. The original project bookmarks are handled in `assets/portfolio/home.js`.

The interactive globe in `assets/portfolio/globe.js` uses a local [NASA Blue Marble texture](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-blue-marble.jpg) and [cloud opacity layer](https://github.com/turban/webgl-earth/blob/master/images/fair_clouds_4k.png). A static first frame loads before the interactive canvas. Credits for [city lights](https://science.nasa.gov/earth/earth-observatory/the-i-95-corridor-at-night-90129/), [the Adirondacks](https://science.nasa.gov/earth/earth-observatory/autumn-in-the-adirondacks-150482/) and the other imagery appear in the footer. Update `assets/portfolio/home-share.jpg` after major changes to the homepage introduction.

## Model comparisons

- Each task in `_data/model_comparison.yml` contains an ordered list of measures. Keep the task and measure IDs stable for shared links. Each measure names the study lesson, direction, units, decimal precision, score per model, finding and any experimental caveat. Only compare scores from compatible evaluations. The chart, accessible table and CSV download use these same values.
- To add a lesson image comparison, supply its lesson URLs, source figure filename, native width and square crop positions in `_data/image_comparisons.yml`. Use aligned views of the same location. The first two views open by default. Check the boundaries and captions against the original figure, including any colour key.
- `assets/portfolio/model-comparison.js` selects a scene for each task. The linked examples use the same data and image controls as the lessons. Without JavaScript, the dashboard shows the scores and lesson links and the lesson panels appear side by side.

## Tutorial library

The two study repositories supply the original lessons and figures through `_tools/make_site_tutorials.py`. The following files keep presentation edits separate from regenerated content.

- `_tools/make_site_fm_lessons.py` builds the model-comparison lessons from executed notebooks. With `_tools/soil_moisture_lessons.py` as its third argument it builds the soil moisture series.
- The notebook generators replace the Markdown and figures for a series. Generate in a separate checkout and review the diff to preserve the worked examples, comparisons and links added to the website. The five-task overview figure comes from the first chart in `notebooks/publication_figures.ipynb`.
- `_data/lesson_index.yml` lists the projects, levels and interactive charts. Keep the original project IDs for bookmarks.
- `_data/lesson_editorial.yml` maps lesson URLs to display titles, summaries, optional reading times and either paired images or a chart. A lesson with no entry uses its original title and introduction.
- `_data/lesson_figures.yml` holds captions and intrinsic dimensions by image filename. Check the dimensions after a figure is replaced. The layout reserves space for images while they load.
- `_data/lesson_panels.yml` defines square excerpts of the study figures in original pixels. The crop comparison uses two views of the same fields from the crop walkthrough. Keep the image first and prediction second.
- `assets/portfolio/lesson.css` contains the reading theme, charts and lesson layout. `tutorial-index.css` adds the library layout. Source Serif 4 is self-hosted under the SIL Open Font License.

Reading preferences, the last section and completion records stay in local browser storage. The lesson list, articles and figures remain readable without JavaScript.

## Preview locally

```sh
bundle install
bundle exec jekyll serve
```

Open http://localhost:4000. Run `JEKYLL_ENV=production bundle exec jekyll build` to check the production build.

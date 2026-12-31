# kachingasilwimba.com

Kachinga Silwimba’s research portfolio and GeoAI Projects lessons run on Jekyll and GitHub Pages.

## Structure

| Path | Purpose |
| --- | --- |
| `_layouts/portfolio.html` | Shared navigation, metadata and footer |
| `_includes/home-intro.html`, `_pages/about.html` | Homepage introduction, projects, satellite comparison and profile |
| `_data/research.yml` | Publications and research writing, including citation details |
| `_data/research_gallery.yml`, `_layouts/study.html` | Case studies, figure descriptions, credits and links |
| `_data/activities.yml` | Talks, training, outreach, datasets and software |
| `_pages/cv.html`, `assets/Kachinga_Silwimba_Resume.pdf` | Web and downloadable résumés |
| `_data/tutorials.yml`, `_pages/tutorials/`, `_layouts/tutorial.html` | Tutorial index, lesson content and template |
| `assets/portfolio/` | Fonts, images, styles, JavaScript and chart data |
| `terratorch-learning-lab/` | Standalone TerraTorch and Prithvi-EO learning lab |

## Updating content

- Add a paper to `publications` in `_data/research.yml`. Set `kind: Journal article` for journal articles. Use a consistent topic and list authors in publication order, separated by commas with “, and ” before the last author. The library builds its filters and citations from these fields.
- Set the optional `study` field to the matching project ID to link a publication to a case study. For a new project, add its figures to `_data/research_gallery.yml` and a page under `_pages/` using `emulation.html` as a template. Keep project and figure IDs stable for shared links.
- Add talks, training and datasets to the matching lists in `_data/activities.yml`. Keep the web résumé and PDF in sync.
- The homepage and tutorial charts share `assets/portfolio/tutorials/data/explorers.json`. Some recorded outage ratios exceed one. Verify the denominators before interpreting ratios as percentages or removing the provisional notice. The homepage uses wind gust and storm effect only.
- The public tutorials link to private project repositories. Keep access labels up to date if their visibility changes.

The homepage photograph shows Hurricane Ida on August 28, 2021, taken from the International Space Station. Credit to [NASA / Johnson Space Center, ISS065-E-319769](https://images.nasa.gov/details/iss065e319769).

## Tutorial library

The two study repositories supply the original lessons and figures through `_tools/make_site_tutorials.py`. The following files keep presentation edits separate from regenerated content.

- `_tools/make_site_fm_lessons.py` builds the model-comparison lessons from executed notebooks. With `_tools/soil_moisture_lessons.py` as its third argument it builds the soil moisture series.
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

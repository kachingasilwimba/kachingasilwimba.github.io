# kachingasilwimba.com

Kachinga Silwimba’s research portfolio and tutorials run on Jekyll and GitHub Pages.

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

## Preview locally

```sh
bundle install
bundle exec jekyll serve
```

Open http://localhost:4000. Run `JEKYLL_ENV=production bundle exec jekyll build` to check the production build.

# kachingasilwimba.com

Personal site of Kachinga Silwimba: data scientist working on machine learning, geospatial data, and scientific computing. Built with Jekyll and served by GitHub Pages.

## Structure

| Path | What it holds |
| --- | --- |
| `_pages/` | Pages: home (`about.html`), research, talks, data and software, writing, training, résumé, contact, 404 |
| `_data/research.yml` | Publications, preprints, and SIAM News articles |
| `_data/research_gallery.yml` | Research highlights carousel on the homepage |
| `_data/activities.yml` | Talks, training, outreach, and Zenodo data/software |
| `_layouts/portfolio.html` | The single site layout (header, nav, footer, meta tags) |
| `_includes/` | Entry templates, research sub-navigation, gallery |
| `assets/portfolio/` | Stylesheet, fonts, images, gallery script |
| `assets/Kachinga_Silwimba_Resume.pdf` | Downloadable résumé |
| `terratorch-learning-lab/` | Standalone TerraTorch / Prithvi-EO learning lab |

## Updating content

Most updates only need a YAML edit:

- **New paper:** add an entry at the top of `publications:` in `_data/research.yml`. Use `kind: Journal article` to list it under journal articles; anything else lists under preprints.
- **New talk, training, article, or dataset:** add an entry at the top of the matching list in `_data/activities.yml`.

## Preview locally

```sh
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.

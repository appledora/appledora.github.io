# appledora.github.io

Personal academic site of Nazia Tasnim: <https://appledora.github.io>

Built with Jekyll on a heavily modified [al-folio](https://github.com/alshedivat/al-folio) theme. The look is a game-style "terminal": a START page, a publications list with animated thumbnails, a questlog for news, an artifacts page for tools and datasets, an interactive map linking papers and events by topic, and a BONUS page.

## Pages

| Tab | File | What drives it |
|---|---|---|
| ⚔️ START | `_pages/about.md`, `_layouts/about.html` | Front matter holds the status board, stat table and venue links. The body is the bio. |
| 🪶 PUBLICATIONS | `_pages/publications.md` | `_bibliography/papers.bib` |
| 🗺️ MAP | `_pages/map.md`, `assets/js/map.js`, `_layouts/bib_map.html` | `tags` / `mapid` in `papers.bib` and `tags` / `papers` in `news.yml` |
| 📜 QUESTLOG | `_pages/news.md` | `_data/news.yml` |
| 🏺 ARTIFACTS | `_pages/projects.md` | `_data/projects.yml` |
| 🏆 BONUS | `_pages/cv.md`, `_layouts/cv.html` | `_data/cv.yml` (education, experience, interests) |

Hidden pages: `blog.md` and `accolades.md` (`nav: false`).

## Updating content

- **Status board, stats, bio, venue links:** edit the front matter and body of `_pages/about.md`.
- **A paper:** add an entry to `_bibliography/papers.bib`.
  - `selected = {true}` puts it in the Selected Publications block on the START page.
  - `preview = {file.png}` is the thumbnail, from `assets/img/publication_preview/`. A GIF or animated image works too.
  - `abbr` sets the small tag next to the title.
- **News:** add an item at the top of `_data/news.yml`.
- **Tools and datasets:** add to `_data/projects.yml`. `category: dataset` puts an entry in the datasets panel; everything else goes in the projects panel.
- **Education, experience, interests:** edit `_data/cv.yml`.
- **CV:** replace `assets/pdf/cv.pdf`.

## The map

The MAP tab is a d3 graph of topics, papers and events. There is no separate data file: you only edit `_bibliography/papers.bib` and `_data/news.yml`, and nothing is fetched.

**Papers** (`papers.bib`): add two fields to an entry.

```bibtex
mapid = {recast},
tags  = {research/Efficient adaptation, life/PhD at BU},
```

**News** (`news.yml`): add `tags:`, and `papers:` to link an item to papers by their `mapid`. Items without `tags` stay off the map.

```yaml
- date: 2025-01-22
  tags: ["research/Efficient adaptation", "life/PhD at BU"]
  papers: [recast]
```

How the tags work:
- **A tag is a topic.** Every distinct tag becomes a hub; anything that shares a tag connects to it. Two topics are linked when some paper or event carries both (that is how Teaching connects to PhD at BU).
- **`domain/Topic`** sets the colour and the region of the map. Use the same domain every time you write a topic. Spelling is matched case-insensitively. A tag with no domain goes in an "Other" region.
- **Domains** can be any word. `research`, `languages`, `applied` and `life` have fixed colours; new ones get the next spare colour.
- **`mapid`** is a short id for a paper, used by `papers:` in news items. It defaults to the bibtex key.

## Running locally

```bash
bundle install
bundle exec jekyll serve        # http://localhost:4000
```

A Dockerfile and `docker-compose.yml` from the upstream theme are still here if you would rather use Docker (`docker-compose up`, then <http://localhost:8080>).

## Where the styling lives

- `_sass/_terminal-theme.scss`: START, publications, questlog, artifacts and map.
- `_sass/_bonus-theme.scss`: the BONUS page.
- `assets/js/retro-8bit.js`: small retro effects used across pages.
- `assets/img/nazia_dp_dither.png`: pre-dithered copy of the profile photo. It must sit next to `nazia_dp.jpg` with `_dither` added to the name.

## Deployment

Pushing to `master` runs `.github/workflows/deploy.yml`, which builds with Jekyll and publishes `_site` to GitHub Pages.

## Credits

Theme: [al-folio](https://github.com/alshedivat/al-folio) by Maruan Al-Shedivat and contributors, released under the MIT license (see `LICENSE`).

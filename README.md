# appledora.github.io

Personal academic site of Nazia Tasnim: <https://appledora.github.io>

Built with Jekyll on a heavily modified [al-folio](https://github.com/alshedivat/al-folio) theme. The look is a game-style "terminal": a START page, a publications list with animated thumbnails, a questlog for news, an artifacts page for tools and datasets, an interactive research atlas, and a BONUS page.

## Pages

| Tab | File | What drives it |
|---|---|---|
| ⚔️ START | `_pages/about.md`, `_layouts/about.html` | Front matter holds the status board, stat table and venue links. The body is the bio. |
| 🪶 PUBLICATIONS | `_pages/publications.md` | `_bibliography/papers.bib` |
| 🗺️ ATLAS | `_pages/atlas.md`, `assets/js/atlas.js` | `assets/bibliography/atlas/*.json` (see [Atlas](#atlas)) |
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

## Atlas

The ATLAS tab is a d3 map of my papers grouped by topic, with what each builds on and who cites it. The data comes from OpenAlex and is rebuilt by a small pipeline in `bin/`:

```
OpenAlex ──fetch_atlas_data.py──▶ assets/bibliography/datasheet/{nodes,citation_edges}.csv
                                  ──build_atlas_data.py──▶ assets/bibliography/atlas/{graph,abstracts}.json
```

| File | Job |
|---|---|
| `bin/atlas_papers.json` | Which OpenAlex works count as mine (`include` / `exclude`), plus name searches that only *report* candidates. |
| `bin/atlas_topics.json` | The topic list, and which topic each of my papers sits under. Edited by hand. |
| `bin/fetch_atlas_data.py` | Downloads papers, references and citers into the two CSVs. `--dry-run` to preview. |
| `bin/build_atlas_data.py` | Turns the CSVs into the JSON the page loads. |

**Adding a paper to the atlas:** add its OpenAlex ID to `include` in `atlas_papers.json`, then add a line for it under `papers` in `atlas_topics.json`. A paper with no topic shows up in an "Unsorted" column until you do.

**Refresh by hand:**

```bash
python3 bin/fetch_atlas_data.py     # set OPENALEX_EMAIL for faster rate limits (optional)
python3 bin/build_atlas_data.py
```

**Refresh automatically:** `.github/workflows/refresh-atlas.yml` runs on the 1st of every other month (and on demand from the Actions tab). It opens a pull request with the data diff and the fetch report. Merging it deploys the site. This needs *Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"*.

More detail on the data columns: `assets/bibliography/datasheet/README.md`.

## Running locally

```bash
bundle install
bundle exec jekyll serve        # http://localhost:4000
```

A Dockerfile and `docker-compose.yml` from the upstream theme are still here if you would rather use Docker (`docker-compose up`, then <http://localhost:8080>).

## Where the styling lives

- `_sass/_terminal-theme.scss`: START, publications, questlog, artifacts and atlas.
- `_sass/_bonus-theme.scss`: the BONUS page.
- `assets/js/retro-8bit.js`: small retro effects used across pages.
- `assets/img/nazia_dp_dither.png`: pre-dithered copy of the profile photo. It must sit next to `nazia_dp.jpg` with `_dither` added to the name.

## Deployment

Pushing to `master` runs `.github/workflows/deploy.yml`, which builds with Jekyll and publishes `_site` to GitHub Pages.

## Credits

Theme: [al-folio](https://github.com/alshedivat/al-folio) by Maruan Al-Shedivat and contributors, released under the MIT license (see `LICENSE`).

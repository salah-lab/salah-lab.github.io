# Profolio

The French and English views are rendered by static HTML, CSS and JavaScript. Both read the same approved `data/portfolio.json`. The header language links use `?lang=fr` and `?lang=en` so you can share either version. The base URL opens in French.

The English view reads approved English project copy from `data/portfolio.json` when available. The translation catalogue in `data/portfolio.en.json` maps other published phrases to their English translations. Dates, technical skills, counts, employers and certification names use the shared data. New or edited French phrases appear in French until there is a matching translation.

Use `#case-<project-id>` to link directly to a project. Include `?lang=en` before the fragment to open the English view.

## Preview and test

Serve the repository root over HTTP so the browser can load JSON and JavaScript modules.

```bash
python -m http.server 8080
npm ci --ignore-scripts
npm test
```

Open `http://localhost:8080/` for French or `http://localhost:8080/?lang=en` for English. The tests cover both views, language links, translation fallback, safe rendering, project filters, printing and email copying.

## Deployment

Configure GitHub Pages to use GitHub Actions. The deployment workflow packages the site and translation catalogue from the triggering `main` commit. Portfolio updates come from an approved PR in the private synchronization repository. That job updates the shared portfolio data and verifies the Pages deployment. Review translation edits as website changes in this repository.

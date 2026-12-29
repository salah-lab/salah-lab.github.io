# Profolio

The French and English views are rendered by static HTML, CSS and JavaScript. Both read the same approved `data/portfolio.json`. The header language links use `?lang=fr` and `?lang=en` so you can share either version. The base URL opens in French.

The English view uses `data/portfolio.en.json` to translate the current public text. Each entry maps an exact published phrase to its English translation. Dates, technical skills, counts, employers and certification names use the shared data. New or edited French phrases appear in French in the English view until their translation is added to the catalogue.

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

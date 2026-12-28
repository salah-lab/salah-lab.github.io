# Profolio

The French portfolio is rendered by static HTML, CSS and JavaScript from `data/portfolio.json`. The seed file was migrated from the original site and preserves the existing project filters, details, printing, email copy and MIFI statement.

## Preview and test

Serve the repository root over HTTP so the browser can load JSON and JavaScript modules.

```bash
python -m http.server 8080
npm ci --ignore-scripts
npm test
```

Open `http://localhost:8080/`. The test suite covers rendering, safe URLs, project filters, printable details, email copying, schema version handling and French/English label selection.

## Deployment

Configure GitHub Pages to use GitHub Actions. The deployment workflow packages the site from the triggering `main` commit. Review and merge the website migration once. Subsequent portfolio updates come from an approved PR in the private synchronization repository. That job changes `data/portfolio.json` and verifies the Pages deployment. Keep the original CV, AI prompts, credentials and proposed portfolio previews inside the private repository.

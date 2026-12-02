# maluhia-psy.ch

Static site on GitHub Pages. Bea (owner) merges the pull requests herself.

- Every change goes in Spanish, English and French.
- `index.html` is the Spanish home page and the source for `/en/index.html` and `/fr/index.html`.
  After ANY change to `index.html` (texts in the `T` object included), regenerate them:
  `node tools/build-lang-homes.js` (needs Playwright). Never edit `/en/index.html` or `/fr/index.html` by hand.
- Blog posts live in `/blog/<slug>/`, `/en/blog/<slug>/`, `/fr/blog/<slug>/` (static HTML). New pages go in `sitemap.xml`.
- No external services, cookies or analytics. No em dashes in texts.
- Titles: "psicóloga y neuropsicóloga" (not "psicóloga clínica"); do not claim colegiación.

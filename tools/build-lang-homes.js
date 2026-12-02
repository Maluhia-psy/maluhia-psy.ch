// Builds /en/index.html and /fr/index.html from /index.html (the Spanish home page is the source).
// Run from anywhere after ANY change to index.html:   node tools/build-lang-homes.js
// Needs Playwright (require('playwright')). The script renders the home page, switches it to each
// language with setLang(), makes every link absolute, sets the head for that language and saves it.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://maluhia-psy.ch';
const HEAD = {
  en: {
    title: 'Online psychologist in Spanish and English · Maluhia · Free first session',
    desc: 'Psychologist and neuropsychologist offering online therapy in Spanish and English. Anxiety, depression, ADHD in adults, burnout, life abroad and postpartum. Free first session.',
    ogTitle: 'Online psychologist in Spanish and English · Maluhia',
    ogDesc: 'Online therapy in Spanish and English, wherever you live. Free 30-minute first session.',
    locale: 'en_GB',
    jobTitle: 'Psychologist and neuropsychologist',
    offer: 'Free 30-minute first session',
  },
  fr: {
    title: 'Psychologue en ligne en espagnol et en anglais · Maluhia · Première séance gratuite',
    desc: 'Psychologue et neuropsychologue, séances en ligne en espagnol et en anglais. Anxiété, dépression, TDAH chez l’adulte, burn-out, expatriation et post-partum. Première séance gratuite.',
    ogTitle: 'Psychologue en ligne en espagnol et en anglais · Maluhia',
    ogDesc: 'Thérapie en ligne en espagnol et en anglais, où que vous viviez. Première séance gratuite de 30 minutes.',
    locale: 'fr_CH',
    jobTitle: 'Psychologue et neuropsychologue',
    offer: 'Première séance gratuite de 30 minutes',
  },
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(data);
  });
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch();
  for (const lang of Object.keys(HEAD)) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
    const html = await page.evaluate(({ lang, h, site }) => {
      setLang(lang);
      const url = `${site}/${lang}/`;
      document.title = h.title;
      const set = (sel, attr, v) => { const e = document.querySelector(sel); if (!e) throw new Error('missing ' + sel); e.setAttribute(attr, v); };
      set('meta[name="description"]', 'content', h.desc);
      set('link[rel="canonical"]', 'href', url);
      set('meta[property="og:url"]', 'content', url);
      set('meta[property="og:title"]', 'content', h.ogTitle);
      set('meta[property="og:description"]', 'content', h.ogDesc);
      set('meta[property="og:locale"]', 'content', h.locale);
      // structured data
      const main = document.querySelector('script[type="application/ld+json"]:not(#faq-ld)');
      const ld = JSON.parse(main.textContent);
      ld.url = url;
      if (ld.founder) ld.founder.jobTitle = h.jobTitle;
      if (ld.makesOffer) ld.makesOffer.name = h.offer;
      main.textContent = '\n' + JSON.stringify(ld, null, 2) + '\n';
      const t = T[lang], qa = [];
      for (let i = 1; t['faq' + i + '_q']; i++) qa.push({ '@type': 'Question', name: t['faq' + i + '_q'], acceptedAnswer: { '@type': 'Answer', text: t['faq' + i + '_a'] } });
      document.getElementById('faq-ld').textContent = '\n' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: qa }, null, 2) + '\n';
      // every relative link becomes absolute, so it works from /en/ and /fr/
      const rel = v => v && !/^(\/|#|[a-z][a-z0-9+.-]*:)/i.test(v);
      for (const el of document.querySelectorAll('*')) {
        for (const a of ['href', 'src', 'data-href-es', 'data-href-en', 'data-href-fr']) {
          const v = el.getAttribute(a);
          if (rel(v)) el.setAttribute(a, '/' + v);
        }
      }
      return '<!DOCTYPE html>\n' + document.documentElement.outerHTML + '\n';
    }, { lang, h: HEAD[lang], site: SITE });
    if (errors.length) throw new Error(lang + ': ' + errors.join('; '));
    fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
    fs.writeFileSync(path.join(ROOT, lang, 'index.html'), html);
    console.log('written', lang + '/index.html', html.length, 'bytes');
    await page.close();
  }
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });

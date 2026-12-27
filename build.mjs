import fs from 'node:fs'
import { build } from 'esbuild'
import * as L from 'lucide'
import sharp from 'sharp'
import { guides } from './guides.mjs'
import { tr } from './packing.mjs'
const origin = (process.env.SITE_ORIGIN || 'https://packflow.lknzmzd.com').replace(/\/$/, '')
if (!/^https:\/\/[a-z\d][a-z\d.-]*[a-z\d]$/i.test(origin))
  throw Error('Use an HTTPS origin without a path.')
const dist = 'dist'
fs.rmSync(dist, { recursive: true, force: true })
const write = (name, body) => {
  const path = dist + '/' + name
  fs.mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  fs.writeFileSync(path, body)
}
for (const asset of ['logo.svg', 'PackFlow-example.csv']) write(asset, fs.readFileSync(asset))
write(
  'font.woff2',
  fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
)
write(
  'licenses.txt',
  [
    '@fontsource-variable/inter/LICENSE',
    'lucide/LICENSE',
    'preact/LICENSE',
    'papaparse/LICENSE',
    'jspdf/LICENSE',
  ]
    .map((p) => p + '\n' + fs.readFileSync('node_modules/' + p, 'utf8'))
    .join('\n\n'),
)
await build({
  entryPoints: ['app.jsx', 'style.css'],
  bundle: true,
  external: ['/font.woff2'],
  splitting: true,
  jsx: 'automatic',
  jsxImportSource: 'preact',
  minify: true,
  format: 'esm',
  target: ['es2022'],
  outdir: dist,
  legalComments: 'eof',
})
const icons =
  'Bookmark Box Boxes Check ChevronDown ChevronLeft ChevronRight CircleAlert CircleCheck CircleHelp Copy Cuboid Database Download EllipsisVertical FileText FolderOpen Globe Grid3X3 HardDrive Image Info Layers List Minus MousePointer2 Package PackageOpen Pencil Plus RotateCcw Ruler Settings SlidersHorizontal Sparkles Trash2 Upload X Minimize2 Maximize2 Pause Play ChartPie Weight Wallet Scale LayoutDashboard'.split(
    ' ',
  )
const sprite =
  '<svg aria-hidden="true" width="0" height="0" class="sprite" xmlns="http://www.w3.org/2000/svg">' +
  icons
    .map(
      (n) =>
        '<symbol id="i-' +
        n +
        '" viewBox="0 0 24 24">' +
        L[n][2]
          .map(
            ([tag, props]) =>
              '<' +
              tag +
              ' ' +
              Object.entries(props)
                .map(([k, v]) => k + '="' + v + '"')
                .join(' ') +
              '/>',
          )
          .join('') +
        '</symbol>',
    )
    .join('') +
  '</svg>'
const cover = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="DejaVu Sans,sans-serif"><rect width="1200" height="630" fill="#f3f6fa"/><text x="78" y="146" font-size="31" font-weight="bold" fill="#df540c">LKNZMZD</text><text x="72" y="292" font-size="96" font-weight="bold" fill="#17202e">PackFlow</text><text x="76" y="393" fill="#48576e" font-size="40">Compare box sizes.</text><text x="76" y="456" fill="#48576e" font-size="40">Plan your parcel in 3D.</text><g transform="translate(665 89) scale(10.2)">${fs
    .readFileSync('logo.svg', 'utf8')
    .replace(/<svg[^>]*>/, '')
    .replace('</svg>', '')}</g></svg>`,
)
await sharp(cover).png({ palette: true }).toFile('dist/social.png')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
const url = (lang, id) => (lang === 'de' ? '/de/' : '/') + (id ? id + '/' : '')
const urls = []
for (const lang of ['en', 'de']) {
  const t = (s) => tr(s, lang),
    home = url(lang, ''),
    alt = lang === 'de' ? 'en' : 'de'
  for (const [id, title, desc, h1, p1, h2, p2, cta] of guides) {
    const path = url(lang, id),
      canonical = origin + path,
      name = t(title) + ' | LKNZMZD PackFlow'
    const content = `<article class="guide"><div class="guideTop"><a class="brand" href="${home}"><img width="35" height="36" src="/logo.svg" alt="">PackFlow</a><a href="${url(alt, id)}" lang="${alt}">${lang === 'de' ? 'English' : 'Deutsch'}</a></div>
 <div class="guideBox"><h1>${t(title)}</h1><p>${t(desc)}</p><a class="btn primary" href="${home}#${cta}">${t(cta === 'boxes' ? 'Open box library|Kartonbibliothek öffnen' : 'Open packing planner|Packplaner öffnen')}</a>
 <h2>${t(h1)}</h2><p>${t(p1)}</p><h2>${t(h2)}</h2><p>${t(p2)}</p>
 ${id === 'csv-packing-list' ? '<a href="/PackFlow-example.csv" download>' + t('Download example CSV|Beispiel-CSV herunterladen') + '</a>' : ''}
 <h2>${t('More from PackFlow|Weitere Funktionen')}</h2><div class="links">${guides
   .filter((g) => g[0] !== id)
   .map((g) => '<a href="' + url(lang, g[0]) + '">' + t(g[1]) + '</a>')
   .join(
     '',
   )}</div></div><footer>LKNZMZD · PackFlow 1.0 · <a href="/licenses.txt">${t('Licenses|Lizenzen')}</a></footer></article>`
    const json = {
      '@context': 'https://schema.org',
      '@type': id ? 'WebPage' : 'WebApplication',
      name: id ? t(title) : 'PackFlow',
      url: canonical,
      description: t(desc),
      inLanguage: lang,
      publisher: { '@type': 'Organization', name: 'LKNZMZD' },
      ...(!id
        ? {
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Any',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          }
        : {}),
    }
    const meta = ['en', 'de', 'x-default']
      .map((l) => '<link rel="alternate" hreflang="' + l + '" href="' + origin + url(l, id) + '">')
      .join('')
    const body = id
      ? content
      : sprite +
        '<div id="root"></div><details class="guideLink"><summary>' +
        t('PackFlow guides and calculators|PackFlow-Ratgeber und Rechner') +
        '</summary>' +
        content +
        '</details><noscript>' +
        t('Enable JavaScript to plan an order.|Aktiviere JavaScript zum Planen einer Sendung.') +
        '</noscript>'
    const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)}</title><meta name="description" content="${escape(t(desc))}"><link rel="canonical" href="${canonical}">${meta}<link rel="preload" href="/font.woff2" as="font" type="font/woff2" crossorigin><link rel="icon" href="/logo.svg"><link rel="stylesheet" href="/style.css"><meta name="theme-color" content="#f5601b"><meta property="og:url" content="${canonical}"><meta property="og:site_name" content="PackFlow"><meta property="og:title" content="${escape(name)}"><meta property="og:type" content="website"><meta property="og:description" content="${escape(t(desc))}"><meta property="og:image" content="${origin}/social.png"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(json)}</script>${id ? '' : '<script type="module" src="/app.js"></script>'}</head><body>${body}</body></html>`
    write(path.slice(1) + 'index.html', html)
    urls.push(canonical)
  }
}
write(
  '404.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found | PackFlow</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><main class="empty"><h1>Page not found</h1><a class="btn primary" href="/">Open PackFlow</a></main></html>',
)
write(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '<url><loc>' + u + '</loc></url>').join('\n') +
    '\n</urlset>',
)
write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
write(
  '_headers',
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; form-action 'none'
/font.woff2
  Cache-Control: public, max-age=604800
`,
)
console.log('Built', urls.length, 'localized pages for', origin)

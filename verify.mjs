import fs from 'node:fs'
import assert from 'node:assert/strict'
import { guides } from './guides.mjs'
const origin = (process.env.SITE_ORIGIN || 'https://packflow.lknzmzd.com').replace(/\/$/, '')
const file = (path) => 'dist' + path + (path.endsWith('/') ? 'index.html' : '')
const read = (path) => fs.readFileSync(file(path), 'utf8')
const checkFile = (path) =>
  assert.ok(fs.existsSync(file(path)) && fs.statSync(file(path)).size > 0, 'Missing output ' + path)
for (const name of [
  'app.js',
  'style.css',
  'social.png',
  'logo.svg',
  'font.woff2',
  'licenses.txt',
  'PackFlow-example.csv',
  '_headers',
  'robots.txt',
  'sitemap.xml',
  '404.html',
])
  checkFile('/' + name)
assert.match(read('/404.html'), /noindex/)
assert.match(read('/_headers'), /Content-Security-Policy/)
assert.ok(read('/robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
assert.ok(!fs.existsSync('dist/review.html'))
const urls = Array.from(read('/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1])
const titles = new Set(),
  descriptions = new Set()
assert.equal(urls.length, 16)
assert.equal(new Set(urls).size, 16)
for (const [id] of guides) {
  const path = '/' + (id ? id + '/' : '')
  for (const lang of ['en', 'de']) {
    const page = (lang === 'en' ? '' : '/de') + path
    const canonical = origin + page
    assert.ok(urls.includes(canonical), canonical)
    const html = read(page)
    assert.ok(html.includes('<html lang="' + lang + '">'))
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'))
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'))
    assert.ok(!html.includes('noindex'))
    assert.match(html, /<h1>[^<]+<\/h1>/)
    for (const alt of ['en', 'de', 'x-default']) {
      const dest = origin + (alt === 'de' ? '/de' : '') + path
      assert.ok(html.includes('hreflang="' + alt + '" href="' + dest + '"'))
    }
    titles.add(html.match(/<title>(.+?)<\/title>/)[1])
    descriptions.add(html.match(/name="description" content="(.+?)"/)[1])
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema.url, canonical)
    assert.equal(schema.inLanguage, lang)
    assert.equal(schema['@type'], id ? 'WebPage' : 'WebApplication')
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const target = new URL(href, canonical)
      assert.equal(target.origin, origin)
      checkFile(target.pathname)
    }
    if (!id) assert.ok(html.includes('src="/app.js"'))
  }
}
assert.equal(titles.size, urls.length)
assert.equal(descriptions.size, urls.length)
const modules = fs.readdirSync('dist').filter((n) => n.endsWith('.js'))
for (const name of modules) {
  for (const [, chunk] of read('/' + name).matchAll(/["']\.\/([\w.-]+\.js)["']/g)) checkFile('/' + chunk)
}
console.log(
  'Verified',
  urls.length,
  'localized URLs, metadata, structured data, internal links and',
  modules.length,
  'JavaScript modules.',
)

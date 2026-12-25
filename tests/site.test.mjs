import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { build } from '../build.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))

test('static pages are linked, independently indexable and usable without a router', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'visuri-site-'))
  t.after(() => fs.rmSync(temp, {recursive:true, force:true}))
  for (const name of ['src','site.json']) {
    fs.cpSync(path.join(project,name), path.join(temp,name), {recursive:true})
  }
  const site = JSON.parse(fs.readFileSync(path.join(temp, 'site.json'), 'utf8'))
  const dist = build(temp)
  const read = name => fs.readFileSync(path.join(dist, name), 'utf8')
  const sitemap = read('sitemap.xml')
  const titles = new Set()
  const origin = 'https://' + site.domain
  for (const [file, meta] of Object.entries(site.pages)) {
    const html = read(file)
    const url = new URL(file.replace(/index\.html$/, ''), origin)
    assert.equal(html.match(/<h1(?: |>|\n)/g)?.length, 1, file)
    assert(!html.includes('{{'), file)
    assert(html.includes(`<link rel="canonical" href="${url}">`), file)
    assert.equal(sitemap.includes(`<loc>${url}</loc>`), meta.index !== false, file)
    titles.add(html.match(/<title>(.+)<\/title>/)[1])
    const [company, page] = [...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)]
      .map(match => JSON.parse(match[1]))
    assert.equal(page.url, url.href)
    assert.equal(company.taxID, site.company.taxID)
    assert.equal(company['@id'], page.publisher['@id'])
    assert(html.includes('https://wa.me/' + site.company.phone.slice(1) + '?text='))
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const target = new URL(href, url)
      if (target.origin !== origin) continue
      const filename = target.pathname.slice(1) + (target.pathname.endsWith('/') ? 'index.html' : '')
      assert(fs.existsSync(path.join(dist, filename)), file + ' → ' + href)
      if (target.hash) assert(read(filename).includes(`id="${target.hash.slice(1)}"`), file + ' → ' + href)
    }
  }
  assert.equal(titles.size, Object.keys(site.pages).length)
  build(temp)
  assert.equal(read('sitemap.xml'), sitemap)
})

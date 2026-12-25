import { layout, organization } from './src/layout.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, domainToASCII } from 'node:url'
import { createHash } from 'node:crypto'

export function domainOf(input) {
  const raw = String(input ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')
  if (!/^[\p{L}\p{N}.-]+$/u.test(raw)) throw Error('Scrie domeniul fără cale sau port.')
  const host = domainToASCII(raw).toLowerCase()
  if (host.length > 253 || !/^[a-z]/.test(host.split('.').at(-1)) || !host.includes('.') ||
      host.split('.').some(s => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))) {
    throw Error('Domeniu invalid. Exemplu: atelier.ro')
  }
  return host
}
export const escape = s => String(s).replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
const read = file => fs.readFileSync(file, 'utf8')
function write(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive:true})
  if (!fs.existsSync(file) || read(file) !== value) fs.writeFileSync(file, value)
}
function files(base, dir='') {
  return fs.readdirSync(path.join(base, dir), {withFileTypes:true}).flatMap(entry => {
    const name = path.join(dir, entry.name)
    if (entry.name.startsWith('.')) return []
    if (entry.isDirectory()) return files(base, name)
    if (!entry.isFile()) throw Error('Fișier nesuportat: ' + name)
    return [name]
  }).sort()
}
const cleanText = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g,' ').trim()
  .replace(/&(amp|quot|lt|gt|#39|nbsp);/g, (_,e) =>
    ({amp:'&',quot:'"',lt:'<',gt:'>','#39':"'",nbsp:' '})[e])
const elementText = (html,tag) => cleanText(html.match(new RegExp(
  '<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1] || '')
const encodePath = file => file.split('/').map(encodeURIComponent).join('/')
const sha = data => createHash('sha256').update(data).digest('hex')

function robots(domain) {
  // Keep the existing public crawl policy for unlisted agents as well.
  return `# Traditional and AI search
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
Allow: /

User-agent: *
Allow: /

Sitemap: https://${domain}/sitemap.xml
`
}

function render(site, file, source, assets) {
  const root = '../'.repeat(file.split('/').length-1) || './'
  const url = 'https://' + site.domain + '/' + encodePath(file.replace(/(^|\/)index\.html$/, '$1'))
  const meta = site.pages?.[file] || {}
  const content = source.replaceAll('{{name}}', ()=>escape(site.name))
    .replaceAll('{{domain}}', site.domain).replaceAll('{{root}}', root)
  const body = layout(site, file, content, root)
  const heading = elementText(content, 'h1')
  if (!heading) throw Error('Lipsește h1 în ' + file)
  const title = meta.title || (heading === site.name ? heading : heading+' — '+site.name)
  const desc = meta.description || elementText(body, 'p').slice(0, 170) ||
    [heading, site.domain].join(' · ')
  const image = meta.image || site.image
  if (image && !assets.includes(image)) throw Error('Imagine socială inexistentă: '+image)
  const imageAlt = meta.imageAlt || site.imageAlt
  const social = image ? 'https://'+site.domain+'/assets/'+encodePath(image) : ''
  const type = meta.type || (file === 'index.html' ? 'WebSite' : 'WebPage')
  const company = JSON.stringify(organization(site)).replaceAll('<','\\u003c')
  const schema = JSON.stringify({'@context':'https://schema.org','@type':type,
    '@id':url+(type === 'WebSite' ? '#website' : '#webpage'),
    name:type === 'WebSite' ? site.name : title,
    description:desc, url, inLanguage:site.lang, image:social || undefined,
    publisher:site.organizationId ? {'@id':'https://'+site.domain+'/'+site.organizationId} : undefined})
    .replaceAll('<','\\u003c')
  const e = escape
  const font = site.font ? 'https://fonts.googleapis.com/css2?family='+
    encodeURIComponent(site.font).replaceAll('%20','+')+':wght@'+Number(site.weight)+'&display=swap' : ''
  return {url, index:meta.index !== false, html:`<!doctype html>
<html lang="${e(site.lang)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(title)}</title>
  <meta name="description" content="${e(desc)}">
  <meta name="robots" content="${meta.index === false ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
  <link rel="canonical" href="${url}">
  <link rel="icon" type="image/png" href="${root}assets/floare-cupru.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${e(site.name)}">
  <meta property="og:title" content="${e(title)}">
  <meta property="og:description" content="${e(desc)}">
  <meta property="og:url" content="${url}">
  ${social ? `<meta property="og:image" content="${social}">` : ''}
  ${social && imageAlt ? `<meta property="og:image:alt" content="${e(imageAlt)}">` : ''}
  <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${e(title)}">
  <meta name="twitter:description" content="${e(desc)}">
  ${social ? `<meta name="twitter:image" content="${social}">` : ''}
  ${social && imageAlt ? `<meta name="twitter:image:alt" content="${e(imageAlt)}">` : ''}
  <script type="application/ld+json">${company}</script>
  <script type="application/ld+json">${schema}</script>
  ${font ? `<link rel="stylesheet" href="${e(font)}" media="print" onload="this.media='all'">` : ''}
  <link rel="stylesheet" href="${root}assets/style.css">
  <script defer src="${root}assets/main.js"></script>
  ${file === 'proiecte/index.html' ? `<script defer src="${root}assets/projects.js"></script>` : ''}
</head>
<body>
${body.trim()}
</body>
</html>
`}
}

export function build(dir) {
  const site = JSON.parse(read(path.join(dir,'site.json')))
  site.domain = domainOf(site.domain)
  if (!site.name?.trim()) throw Error('Lipsește numele site-ului.')
  const pages = path.join(dir,'src/pages'), assets = path.join(dir,'src/assets')
  const list = files(assets)
  for (const required of ['style.css','main.js']) {
    if (!list.includes(required)) throw Error('Lipsește '+required)
  }
  const sources = files(pages).filter(f=>f.endsWith('.html'))
  if (!sources.includes('index.html')) throw Error('Lipsește src/pages/index.html.')
  const stateFile = path.join(dir,'.seo.json')
  const previous = fs.existsSync(stateFile) ? JSON.parse(read(stateFile)) : {}
  const next = {}, entries = [], output = new Map()
  const hashes = new Map(list.map(f=>[f,sha(fs.readFileSync(path.join(assets,f)))]))
  for (const file of sources) {
    const {url,html,index} = render(site,file,read(path.join(pages,file)),list)
    // Include shared assets as well as modules and images loaded on demand.
    const hash = sha(html+JSON.stringify([...hashes]))
    const date = previous[file]?.hash === hash ? previous[file].date : new Date().toISOString()
    next[file] = {hash,date}
    output.set(file,html)
    if (index) entries.push(`  <url><loc>${escape(url)}</loc><lastmod>${date}</lastmod></url>`)
  }
  output.set('CNAME',site.domain+'\n')
  output.set('.nojekyll','')
  output.set('robots.txt',robots(site.domain))
  output.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`)
  const dist = path.join(dir,'dist')
  const staging = fs.mkdtempSync(path.join(dir,'.build-'))
  try {
    for (const [file,content] of output) write(path.join(staging,file),content)
    for (const file of list) {
      const dest = path.join(staging,'assets',file)
      fs.mkdirSync(path.dirname(dest),{recursive:true})
      fs.copyFileSync(path.join(assets,file),dest)
    }
    fs.rmSync(dist,{recursive:true,force:true})
    fs.renameSync(staging,dist)
    write(path.join(dir,'CNAME'),site.domain+'\n')
    write(stateFile,JSON.stringify(next,null,2)+'\n')
  } finally { fs.rmSync(staging,{recursive:true,force:true}) }
  return dist
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log('Site și SEO actualizate:',build(path.dirname(fileURLToPath(import.meta.url))))
}

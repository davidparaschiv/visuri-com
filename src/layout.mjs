// Render navigation, identity and contact links into every HTML document at build time.
export function layout(site, file, body, root) {
  const c = site.company
  const home = file === 'index.html'
  const contact = file === 'contact/index.html'
  const current = page => page === file ? ' aria-current="page"' : ''
  const links = Object.entries(site.pages).filter(([,p]) => p.label).map(([page, p]) =>
    `<a href="${root}${page.replace(/index\.html$/, '')}"${current(page)}>${p.label}</a>`
  ).join('\n      ')
  const brand = `<a class="brand" href="${root}" aria-label="Visuri Web, acasă">
    <img src="${root}assets/floare-cupru.png" width="36" height="36" alt="">Visuri Web</a>`
  const whatsapp = 'https://wa.me/' + c.phone.slice(1) + '?text=' +
    encodeURIComponent('Bună! Mă interesează un site de prezentare pentru afacerea mea. Putem discuta?')
  const mailto = 'mailto:' + c.email + '?subject=' + encodeURIComponent('Site de prezentare pentru afacerea mea')
  const phone = c.phone.replace(/(\+40)(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4')
  const external = 'target="_blank" rel="noopener noreferrer"'
  const whatsappIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M4 17.4 2.7 22l4.8-1.3a9.6 9.6 0 1 0-3.5-3.3Z"/><path fill="currentColor" d="M8 6.7q1-.5 1.4.4l1 2.3q.2.5-.8 1.5-.2.2.1.7a9 9 0 0 0 3.2 2.8q.6.3.8 0l1-1.2q.3-.4.8-.2l2.2 1.1q.5.3.2 1.4c-.5 1.9-2.7 2.1-4.1 1.6-3.5-1.3-7.3-5-7.1-8.1q.1-1.6 1.3-2.3"/></svg>`
  const contactLinks = `<div class="contact-links">
    <a class="pill primary" href="${whatsapp}" data-contact="whatsapp" ${external}>
      ${whatsappIcon}
      Scrie-ne pe WhatsApp</a>
    <a class="pill" href="${mailto}" data-contact="email">
      <svg viewBox="0 0 24 18" aria-hidden="true"><path fill="#4285f4" d="M0 4h4v14H2a2 2 0 0 1-2-2z"/><path fill="#34a853" d="M20 4h4v12H20z"/><path fill="#ea4335" d="M4 1.5 12 7.5 20 1.5V6L12 12 4 6Z"/><path fill="#c5221f" d="M0 3a3 3 0 0 1 4-2v6L0 4z"/><path fill="#fbbc04" d="M20 1a3 3 0 0 1 4 2v1l-4 3z"/></svg>
      Scrie-ne pe mail</a>
    <a class="pill" href="${c.tiktok}" data-contact="tiktok" ${external}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2h3.6a5.4 5.4 0 0 0 5.4 5.4V11a9 9 0 0 1-5.4-1.8v6.2A6.8 6.8 0 1 1 9.8 8.6c.4 0 .8.03 1.2.1v3.75a3.2 3.2 0 1 0 2 2.95Z"/></svg>
      Scrie-ne pe TikTok</a>
  </div>`

  const content = body.replaceAll('{{contacts}}', contactLinks)
    .replaceAll('{{whatsappIcon}}', whatsappIcon)
    .replaceAll('{{whatsapp}}', whatsapp).replaceAll('{{phone}}', phone)
    .replace(/\{\{company\.(\w+)\}\}/g, (_, field) => c[field])
  return `<a class="skip" href="#continut">Mergi la conținut</a>
<header id="bar" class="${home ? 'over-lake' : 'solid'}">
  ${brand}
  <nav class="wide-nav" aria-label="Navigare principală">${links}</nav>
  <a class="bar-contact" href="${root}contact/"${current('contact/index.html')}>Contact</a>
  <details class="compact-nav">
    <summary aria-label="Meniu principal"><span></span><span></span></summary>
    <nav aria-label="Navigare pe mobil">${links}</nav>
  </details>
</header>
<main id="continut" tabindex="-1">${content.trim()}</main>
<footer>
  ${contact ? '' : `<section class="invitation" id="contact">
    <h2>Ai un proiect <em>în minte?</em></h2>
    ${contactLinks}
  </section>`}
  <div class="footer-nav">
    ${brand}
    <nav aria-label="Subsol">${links}
      <a href="${root}despre-noi/#cum-lucram">Cum lucrăm</a>
      <a href="${root}oferta/#intrebari">Întrebări frecvente</a>
    </nav>
  </div>
  <div class="credit">
    <a href="${root}despre-noi/#firma">${c.legalName} · CUI ${c.taxID} · ${c.registration}</a>
    <a href="${root}confidentialitate/"${current('confidentialitate/index.html')}>Confidențialitate</a>
    <a class="up" href="#continut">Înapoi sus</a>
  </div>
</footer>`
}

export function organization(site) {
  const c = site.company
  const url = 'https://' + site.domain + '/'
  return {
    '@context':'https://schema.org', '@type':'Organization', '@id':url + site.organizationId,
    name:site.name, legalName:c.legalName, url, logo:url+'assets/floare-cupru.png',
    taxID:c.taxID, identifier:{'@type':'PropertyValue', propertyID:'ONRC', value:c.registration},
    email:c.email, telephone:c.phone, sameAs:[c.tiktok],
    address:{'@type':'PostalAddress', streetAddress:c.street, addressLocality:c.city,
      addressRegion:c.district, addressCountry:'RO'},
    makesOffer:{'@type':'Offer', url:url+'oferta/', price:'300', priceCurrency:'EUR',
      itemOffered:{'@type':'Service', '@id':url+'#site-de-prezentare',
        provider:{'@id':url + site.organizationId}, name:'Creare site de prezentare',
        description:'Design pentru mobil și desktop, animații personalizate, SEO, configurarea găzduirii și publicare pe domeniul clientului.'}}
  }
}

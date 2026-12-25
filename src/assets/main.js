const select = selector => document.querySelector(selector)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const menu = select('.compact-nav')
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false
    menu.querySelector('summary').focus()
  }
})
function closeMenu(event) {
  if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false
}
document.addEventListener('click', closeMenu)
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target)) menu.open = false
})
addEventListener('pagehide', () => { menu.open = false })

// Carry only campaign labels along internal links. No cookie, visitor ID or analytics request.
const params = new URLSearchParams(location.search)
const campaign = {}
for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
  const value = params.get(key)
  if (value && /^[\p{L}\p{N} _.-]{1,80}$/u.test(value)) campaign[key] = value
}
if (Object.keys(campaign).length) {
  for (const link of document.links) {
    if (link.origin !== location.origin || link.getAttribute('href').startsWith('#')) continue
    const url = new URL(link.href)
    url.search = new URLSearchParams(campaign)
    link.href = url.href
  }
}
function record(event, fields = {}) {
  window.dataLayer ??= []
  window.dataLayer.push({event, page: location.pathname, ...campaign, ...fields})
}
record('page_view')
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-contact]')
  if (link) record('contact_click', {channel: link.dataset.contact})
})
const offer = select('[data-offer]')
if (offer) {
  const viewed = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      record('offer_view')
      viewed.disconnect()
    }
  }, {threshold: .2})
  viewed.observe(offer)
}

// Native page navigation works independently of these motion effects.
if (!reducedMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal.unobserve(entry.target)
      if (reducedMotion.matches) continue
      const delay = entry.target.matches('.process li') && innerWidth >= 900
        ? [...entry.target.parentElement.children].indexOf(entry.target) * 105 : 0
      entry.target.animate([
        {opacity:0, transform:'translateY(25px)'}, {opacity:1, transform:'translateY(0)'}
      ], {duration:700, delay, easing:'cubic-bezier(.16,.84,.22,1)', fill:'backwards'})
    }
  })
  document.querySelectorAll('.sample, .house-title, .plate, .viewer, .invitation h2, .process li')
    .forEach(element => reveal.observe(element))
}

const hero = select('.hero')
if (hero) {
  const header = select('#bar')
  const landscape = select('.landscape')
  const lake = select('.landscape img')
  function updateHero() {
    const {height, bottom} = hero.getBoundingClientRect()
    header.classList.toggle('solid', bottom <= header.offsetHeight + 1)
    const progress = Math.min(1, Math.max(0, 1 - bottom / height))
    landscape.style.transform = reducedMotion.matches ? '' : 'scale(' + (1 + .65 * progress ** 2) + ')'
  }
  addEventListener('scroll', updateHero, {passive: true})
  addEventListener('resize', updateHero)
  reducedMotion.addEventListener('change', updateHero)
  updateHero()
  if (lake.complete && lake.naturalWidth) animateWater()
  else lake.addEventListener('load', animateWater, {once: true})
}

// Only redraw the lake, leaving the full-resolution sky and mountains untouched.
function animateWater() {
  const image = select('.landscape img')
  const canvas = select('#water')
  const context = canvas.getContext('2d')
  if (!context) return
  canvas.width = image.naturalWidth
  canvas.height = Math.round(image.naturalHeight * 0.3)
  const start = image.naturalHeight - canvas.height
  let visible = false
  let frame
  let previous = 0

  function paint(time) {
    frame = requestAnimationFrame(paint)
    if (time - previous < 40) return
    previous = time
    const t = time / 1000
    for (let y = 0; y < canvas.height; y += 3) {
      const depth = y / canvas.height
      const wave = Math.sin(y * .14 + t * 1.8) + .65 * Math.sin(y * .042 - t * 2.2)
      const dx = wave * depth * 4
      context.drawImage(image, 0, start + y, canvas.width, 3, dx - 7, y, canvas.width + 14, 3)
    }
  }
  function sync() {
    cancelAnimationFrame(frame)
    canvas.hidden = reducedMotion.matches
    if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(paint)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(hero)
  reducedMotion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
}

// Count the page view without reading the cross-origin response or delaying startup.
void fetch('https://mjksxhimhginciznfksv.supabase.co/functions/v1/visit', {
  method: 'GET',
  mode: 'no-cors',
  cache: 'no-store',
  keepalive: true
}).catch(() => {})

const select = selector => document.querySelector(selector)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const hero = select('.hero')
const header = select('#bar')

// Local previews use the shared template, which omits the site's favicon.
if (!select('link[rel="icon"]')) {
  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.type = 'image/png'
  icon.href = 'assets/floare-cupru.png'
  document.head.append(icon)
}

function updateBar() {
  header.classList.toggle('solid', hero.getBoundingClientRect().bottom <= header.offsetHeight + 1)
}
addEventListener('scroll', updateBar, {passive: true})
addEventListener('resize', updateBar)
updateBar()

function onApproach(element, callback) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '400px'})
  observer.observe(element)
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
const lake = select('.landscape img')
if (lake.complete && lake.naturalWidth) animateWater()
else lake.addEventListener('load', animateWater, {once: true})

function loadAnimationScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/' + name + '.min.js'
    script.onload = resolve
    script.onerror = reject
    document.head.append(script)
  })
}

async function setupMotion() {
  await loadAnimationScript('gsap')
  await loadAnimationScript('ScrollTrigger')
  const {gsap, ScrollTrigger} = window
  gsap.registerPlugin(ScrollTrigger)
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.landscape', {
      scale: 1.65, ease: 'power1.in',
      scrollTrigger: {trigger: hero, start: 'top top', end: 'bottom top', scrub: .3}
    })
    for (const selector of ['.house-title', '.plate', '.viewer', 'footer h2']) {
      gsap.from(selector, {
        y: 38, scale: .94, duration: .85, ease: 'power3.out',
        scrollTrigger: {trigger: selector, start: 'top 95%', once: true}
      })
    }
  })
}
if (!reducedMotion.matches) setupMotion().catch(() => {
  // Native scrolling, controls and water motion also work without the CDN.
})

// Keep vertical movement available for scrolling through full-screen demos.
function horizontalDrag(target, move, finish) {
  let origin
  target.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    origin = {id: event.pointerId, x: event.clientX, y: event.clientY, active: false}
    target.setPointerCapture(event.pointerId)
    target.querySelector('input')?.focus({preventScroll: true})
    event.preventDefault()
  })
  target.addEventListener('pointermove', event => {
    if (origin?.id !== event.pointerId) return
    const dx = event.clientX - origin.x
    if (!origin.active) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - origin.y)) return
      origin.active = true
    }
    move(dx, event.clientX)
  })
  target.addEventListener('pointerup', event => {
    if (origin?.id !== event.pointerId) return
    finish(event.clientX - origin.x, event.clientX, origin.active)
    origin = null
  })
  target.addEventListener('pointercancel', () => { origin = null })
}

const light = select('#light')
const house = select('.forma')
function compare() {
  house.style.setProperty('--split', light.value + '%')
  light.setAttribute('aria-valuetext', light.value + '% zi, ' + (100 - light.value) + '% noapte')
}
function positionLight(dx, x) {
  const box = house.getBoundingClientRect()
  light.value = Math.round(100 * (x - box.left) / box.width)
  compare()
}
horizontalDrag(house, positionLight, positionLight)
light.addEventListener('input', compare)
compare()

const dishes = [
  ['Pappardelle', 'Roșii, busuioc, parmezan'],
  ['Carbonara', 'Guanciale, ou, pecorino'],
  ['Margherita', 'Roșii, mozzarella, busuioc'],
  ['Diavola', 'Salam picant, mozzarella, roșii'],
  ['Tiramisu', 'Pișcoturi, mascarpone, cafea'],
  ['Panna cotta', 'Vanilie, smântână, fructe de pădure']
]
const plate = select('.plate')
const dish = select('#dish')
const categories = [...document.querySelectorAll('.categories button')]
let currentDish = 0
let spin

function showDish(index) {
  const direction = Math.sign(index - currentDish)
  currentDish = (index + dishes.length) % dishes.length
  const [name, ingredients] = dishes[currentDish]
  categories.forEach((button, i) => button.setAttribute('aria-pressed', i === Math.floor(currentDish / 2)))
  dish.src = 'assets/dish-' + currentDish + '.webp'
  dish.alt = name
  select('.menu h3').textContent = name
  select('.menu p').textContent = ingredients
  spin?.cancel()
  if (!reducedMotion.matches && direction) {
    spin = dish.animate([
      {transform: 'rotate(' + (-85 * direction) + 'deg) scale(.8)', opacity: .35},
      {transform: 'rotate(0) scale(1)', opacity: 1}
    ], {duration: 520, easing: 'cubic-bezier(.16,.84,.22,1)'})
  }
}
categories.forEach((button, i) => button.addEventListener('click', () => showDish(i * 2)))
select('.prev').onclick = () => showDish(currentDish - 1)
select('.next').onclick = () => showDish(currentDish + 1)
horizontalDrag(plate, () => {}, (dx, x, active) => {
  if (active && Math.abs(dx) > 30) showDish(currentDish - Math.sign(dx))
})
onApproach(plate, () => {
  dishes.slice(1).forEach((_, index) => {
    const preload = new Image()
    preload.src = 'assets/dish-' + (index + 1) + '.webp'
  })
})

const viewer = select('.viewer')
const rotation = select('.viewer input')
const orbit = select('.orbit')
const finishes = [...document.querySelectorAll('.finishes button')]
let model
let color = finishes[0].dataset.color
let angle = 0
let autoFrame

finishes.forEach((button, index) => {
  button.onclick = () => {
    color = button.dataset.color
    for (const option of finishes) option.setAttribute('aria-pressed', option === button)
    select('.finish span').textContent = button.getAttribute('aria-label')
    select('.viewer img').style.filter = ['none', 'brightness(.5)', 'sepia(1) saturate(5) hue-rotate(335deg)'][index]
    model?.render(angle, color)
  }
})

function rotate(degrees) {
  angle = (degrees % 360 + 360) % 360
  rotation.value = Math.round(angle)
  rotation.setAttribute('aria-valuetext', Math.round(angle) + '°')
  model.render(angle, color)
}

function startRotation() {
  cancelAnimationFrame(autoFrame)
  if (reducedMotion.matches) return rotate(angle + 45)
  const start = performance.now()
  const initial = angle
  function turn(time) {
    const progress = Math.min(1, (time - start) / 2300)
    rotate(initial + 180 * (1 - Math.cos(progress * Math.PI)))
    if (progress < 1) autoFrame = requestAnimationFrame(turn)
  }
  autoFrame = requestAnimationFrame(turn)
}

onApproach(viewer, async () => {
  try {
    const {headphones} = await import('./axis.js')
    model = headphones(select('.viewer canvas'))
    rotate(0)
    viewer.classList.add('ready')
    rotation.disabled = orbit.disabled = false
    orbit.onclick = startRotation
    let initial
    viewer.addEventListener('pointerdown', () => {
      cancelAnimationFrame(autoFrame)
      initial = angle
    })
    rotation.addEventListener('input', () => {
      cancelAnimationFrame(autoFrame)
      rotate(Number(rotation.value))
    })
    horizontalDrag(viewer, dx => rotate(initial + 300 * dx / viewer.clientWidth), () => {})
  } catch {
    // The local product photograph and finish selector remain available without WebGL.
    orbit.hidden = true
  }
})

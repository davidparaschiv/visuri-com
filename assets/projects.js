// Both screenshots are available when scripting is disabled.
const devices = select('.devices')
const modes = devices.querySelectorAll('button')
function chooseMode(button) {
  for (const option of modes) {
    const active = option === button
    option.setAttribute('aria-pressed', active)
    document.getElementById(option.getAttribute('aria-controls')).hidden = !active
  }
}
for (const option of modes) option.onclick = () => chooseMode(option)
chooseMode(modes[matchMedia('(max-width: 640px)').matches ? 1 : 0])
devices.hidden = false

function onApproach(element, callback) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '400px'})
  observer.observe(element)
}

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
  dish.src = '../assets/dish-' + currentDish + '.webp'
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
    preload.src = '../assets/dish-' + (index + 1) + '.webp'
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

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

function magneticButton(button) {
  const moveX = gsap.quickTo(button, 'x', { duration: 0.35 })
  const moveY = gsap.quickTo(button, 'y', { duration: 0.35 })
  function move(event) {
    const rect = button.getBoundingClientRect()
    moveX((event.clientX - rect.left - rect.width / 2) * 0.12)
    moveY((event.clientY - rect.top - rect.height / 2) * 0.2)
  }
  function reset() {
    moveX(0)
    moveY(0)
  }
  button.addEventListener('pointermove', move)
  button.addEventListener('pointerleave', reset)
  return () => {
    button.removeEventListener('pointermove', move)
    button.removeEventListener('pointerleave', reset)
  }
}

function tiltCards() {
  const cards = document.querySelectorAll('.benefit')
  function move(event) {
    if (event.pointerType !== 'mouse') return
    const card = event.currentTarget
    const rect = card.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    card.style.setProperty('--light-x', x + 'px')
    card.style.setProperty('--light-y', y + 'px')
    card.style.setProperty('--tilt-x', (0.5 - y / rect.height) * 10 + 'deg')
    card.style.setProperty('--tilt-y', (x / rect.width - 0.5) * 10 + 'deg')
    card.classList.add('is-lit')
  }
  function reset() {
    this.classList.remove('is-lit')
    this.style.removeProperty('--tilt-x')
    this.style.removeProperty('--tilt-y')
  }
  for (const card of cards) {
    card.addEventListener('pointermove', move)
    card.addEventListener('pointerleave', reset)
  }
  return () => {
    for (const card of cards) {
      card.removeEventListener('pointermove', move)
      card.removeEventListener('pointerleave', reset)
      reset.call(card)
    }
  }
}

function revealBenefits() {
  for (const element of document.querySelectorAll('.benefits-heading, .benefit')) {
    gsap.from(element, {
      '--enter-y': '24px', opacity: 0, duration: .6, ease: 'power2.out',
      scrollTrigger: { trigger: element, start: 'top 94%', once: true },
    })
  }
}

function revealInvestment() {
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: '.price-stage', start: 'center 78%',
      toggleActions: 'play none none reverse',
    },
  })
  timeline.from('.price-stage .label', { opacity: 0, y: 10, duration: .38 })
    .from('.price', { opacity: 0, scale: .94, duration: .54, ease: 'power2.out' }, .12)
    .fromTo('.price', { '--flash': 0 }, {
      '--flash': 1, duration: .38, repeat: 1, yoyo: true, ease: 'sine.inOut',
    }, .16)
    .from('.investment-copy p', {
      opacity: 0, y: 12, duration: .5, stagger: .12, ease: 'power2.out',
    }, .45)
}

// The anchors live in document space. The canvas follows them without pinning
// the page, and the same progress value drives its camera and particle shader.
function positionNetwork(canvas, scene, core, constellation, planet) {
  const start = scene.getBoundingClientRect()
  const end = core.getBoundingClientRect()
  const map = constellation.getBoundingClientRect()
  const globe = planet.getBoundingClientRect()
  const width = start.width
  const height = start.height
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  const startX = start.left + width / 2
  const startY = start.top + scrollY + height / 2
  const endX = end.left + end.width / 2
  const endY = end.top + scrollY + end.height / 2
  const coreScale = end.width * 2.35 / width
  const mapX = map.left + map.width / 2
  const mapY = map.top + scrollY + map.height / 2
  const mapScale = map.width / width
  const planetX = globe.left + globe.width / 2
  const planetY = globe.top + scrollY + globe.height / 2
  const planetScale = globe.width / width
  const stacked = innerWidth <= 760
  return progress => {
    const opening = gsap.utils.clamp(0, 1, progress - 1)
    const orbit = Math.max(0, progress - 2)
    const flight = Math.min(progress, 1)
    const arc = Math.sin(flight * Math.PI)
    const rise = stacked ? gsap.utils.clamp(0, 1, (flight - .18) / .6) : flight
    let x = gsap.utils.interpolate(startX, endX, flight) - (stacked ? 0 : arc * innerWidth * .14)
    let y = gsap.utils.interpolate(startY, endY, rise)
    let scale = gsap.utils.interpolate(1, coreScale, flight) + arc * .32
    if (opening > 0) {
      const sweep = Math.sin(opening * Math.PI)
      const route = opening * opening * (3 - 2 * opening)
      x = gsap.utils.interpolate(endX, mapX, route) + (stacked ? 0 : sweep * innerWidth * .17)
      y = gsap.utils.interpolate(endY, mapY, route)
      scale = gsap.utils.interpolate(coreScale, mapScale, route) + sweep * (stacked ? .12 : .3)
    }
    if (orbit > 0) {
      const arc = Math.sin(orbit * Math.PI)
      const route = orbit * orbit * (3 - 2 * orbit)
      x = gsap.utils.interpolate(mapX, planetX, route) + (stacked ? 0 : arc * innerWidth * .05)
      y = gsap.utils.interpolate(mapY, planetY, stacked ? Math.min(1, orbit * 1.18) : route)
      scale = gsap.utils.interpolate(mapScale, planetScale, route) + arc * .22
    }
    canvas.style.transform = `translate(${x - width / 2}px, ${y - height / 2}px) scale(${scale})`
    canvas.style.setProperty('--reveal', gsap.utils.clamp(0, 1, (flight - .65) / .32))
    canvas.style.setProperty('--sky', opening)
    canvas.style.setProperty('--orbit', orbit)
    scene.style.setProperty('--figure-opacity', Math.max(0, 1 - flight * 2.7))
    const formed = gsap.utils.clamp(0, 1, (opening - .62) / .34)
    const visibility = formed * (1 - Math.min(1, orbit * 2.4))
    constellation.parentElement.style.setProperty('--formed', visibility)
    constellation.parentElement.toggleAttribute('data-faded', visibility < .15)
  }
}

export function animatePage() {
  const cover = document.querySelector('.cover')
  const scene = cover.querySelector('.scene')
  const canvas = document.querySelector('.network')
  const core = document.querySelector('.core-slot')
  const constellation = document.querySelector('.constellation')
  const planet = document.querySelector('.planet-slot')
  const astronaut = scene.querySelector('.astronaut')
  const media = gsap.matchMedia()

  media.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 761px) and (hover: hover) and (pointer: fine)',
  }, ({ conditions }) => {
    if (!conditions.motion) return
    const { desktop } = conditions
    const detachButtons = desktop ? [...document.querySelectorAll('.apply')].map(magneticButton) : []
    const detachCards = desktop ? tiltCards() : undefined
    revealBenefits()
    revealInvestment()
    gsap.from('.copy > *', {
      y: 10, duration: 0.65, stagger: 0.08, ease: 'power2.out',
    })

    let network
    let stopped = false
    let elapsed = 0
    let lastRender = 0
    let lastScroll = 0
    let x = 0
    let y = 0
    let targetX = 0
    let targetY = 0
    let progress = 0
    let position = positionNetwork(canvas, scene, core, constellation, planet)
    let flight = 0
    let opening = 0
    let orbit = 0
    const float = gsap.to(astronaut, {
      y: -9, duration: 3.6, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true,
    })

    function track(event) {
      targetX = event.clientX / innerWidth * 2 - 1
      targetY = event.clientY / innerHeight * 2 - 1
    }

    function render(_, delta) {
      const step = Math.min(delta, 50) / 1000
      elapsed += step
      // Keep scroll transitions fluid and reduce GPU work between gestures.
      if (!desktop && elapsed - lastScroll > .18 && elapsed - lastRender < 1 / 30) return
      lastRender = elapsed
      const ease = 1 - Math.exp(-step * 4)
      x += (targetX - x) * ease
      y += (targetY - y) * ease
      network.render(elapsed, x, y, progress)
    }

    function pause() {
      gsap.ticker.remove(render)
      float.pause()
    }

    function followScroll() {
      progress = flight + opening + orbit
      lastScroll = elapsed
      position(progress)
      sync()
    }

    ScrollTrigger.create({
      trigger: cover,
      start: 'top top',
      end: 'bottom 15%',
      onUpdate: trigger => {
        flight = trigger.progress
        followScroll()
      },
      onRefresh: trigger => {
        position = positionNetwork(canvas, scene, core, constellation, planet)
        flight = trigger.progress
        followScroll()
      },
    })

    ScrollTrigger.create({
      trigger: '.benefits',
      start: 'top top',
      end: 'clamp(bottom 30%)',
      onUpdate: trigger => {
        opening = trigger.progress
        followScroll()
      },
    })

    ScrollTrigger.create({
      trigger: '.modules',
      start: 'top top',
      end: 'clamp(bottom 12%)',
      onUpdate: trigger => {
        orbit = trigger.progress
        followScroll()
      },
    })

    const visibility = ScrollTrigger.create({
      trigger: planet,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: sync,
    })

    function sync() {
      if (!network) return
      if (document.hidden || (progress === 3 && !visibility.isActive)) {
        pause()
      } else {
        if (progress < .38) float.play()
        else float.pause()
        gsap.ticker.add(render)
      }
    }

    const resize = new ResizeObserver(() => network?.resize())
    function fallback() {
      pause()
      scene.classList.remove('live')
      canvas.classList.remove('live')
      resize.disconnect()
      network?.dispose()
      network = undefined
    }

    async function loadNetwork() {
      if (!canvas.getContext('webgl2', { alpha: true, antialias: false })) return
      const { createNetwork } = await import('./network.js')
      if (stopped) return
      network = createNetwork(canvas, !desktop)
      position(progress)
      network.render(0, 0, 0, progress)
      scene.classList.add('live')
      canvas.classList.add('live')
      resize.observe(canvas)
      sync()
    }

    document.addEventListener('visibilitychange', sync)
    canvas.addEventListener('webglcontextlost', fallback)
    if (desktop) cover.addEventListener('pointermove', track)
    loadNetwork().catch(fallback)

    return () => {
      stopped = true
      fallback()
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', fallback)
      cover.removeEventListener('pointermove', track)
      detachButtons.forEach(detach => detach())
      detachCards?.()
    }
  })
}

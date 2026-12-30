import { initModules } from './modules.js'
import { initApplication } from './application.js'

initModules()
initApplication()

// Give the HTML and the photograph a chance to paint before loading animation code.
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
async function start() {
  if (!motion.matches || document.hidden) return
  motion.removeEventListener('change', start)
  document.removeEventListener('visibilitychange', start)
  const { animatePage } = await import('./motion.js')
  animatePage()
}

motion.addEventListener('change', start)
document.addEventListener('visibilitychange', start)
requestAnimationFrame(() => requestAnimationFrame(start))

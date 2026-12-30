// Normalized coordinates shared by the interactive controls and the 3D field.
export const stars = [
  [.085, .65], [.21, .26], [.30, .55], [.405, .84], [.49, .48],
  [.54, .14], [.70, .30], [.66, .70], [.83, .82], [.91, .49], [.895, .15],
]

export const routes = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10],
  [0, 2], [1, 4], [2, 4], [3, 7], [4, 6], [4, 7], [6, 9], [6, 10], [7, 9],
]

export function initModules() {
  const section = document.querySelector('.modules')
  const map = section.querySelector('.constellation')
  const caption = section.querySelector('.module-caption')
  const list = section.querySelectorAll('.module-list button')
  const nodes = map.querySelectorAll('.node')
  const lines = routes.map(([a, b]) => {
    const [x, y] = stars[a]
    const dx = stars[b][0] - x
    const dy = (stars[b][1] - y) * 1088 / 1800
    const line = document.createElement('span')
    line.className = 'connection'
    line.setAttribute('aria-hidden', 'true')
    line.style.left = x * 100 + '%'
    line.style.top = y * 100 + '%'
    line.style.width = Math.hypot(dx, dy) * 100 + '%'
    line.style.rotate = Math.atan2(dy, dx) + 'rad'
    map.prepend(line)
    return line
  })

  function select(index) {
    section.dataset.active = index
    caption.textContent = list[index].querySelector('.module-name').textContent
    nodes.forEach((node, i) => {
      node.setAttribute('aria-pressed', i === index)
      list[i].setAttribute('aria-pressed', i === index)
    })
    lines.forEach((line, i) => line.classList.toggle('active', routes[i].includes(index)))
  }

  nodes.forEach((node, index) => {
    const [x, y] = stars[index]
    node.style.setProperty('--x', x * 100 + '%')
    node.style.setProperty('--y', y * 100 + '%')
    node.addEventListener('click', () => select(index))
    list[index].addEventListener('click', () => select(index))
  })
  select(0)
  section.classList.add('ready')
}

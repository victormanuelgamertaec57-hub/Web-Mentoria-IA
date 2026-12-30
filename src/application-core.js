const height = 280
const turn = Math.PI * 2

function makeParticles({ BufferGeometry, Float32BufferAttribute, Vector3 }) {
  const positions = []
  const lights = []
  const point = new Vector3()
  const axis = new Vector3()
  const side = new Vector3()
  const random = Math.random
  const direction = vector => vector.set(random() - .5, random() - .5, random() - .5).normalize()

  function particle(size, strength, orbit = 0, angle = random() * turn) {
    positions.push(point.x, point.y, point.z)
    lights.push(size, strength, orbit, angle)
  }

  // Each strand follows a different plane, with small ripples along its length.
  for (let strand = 0; strand < 76; strand++) {
    direction(axis)
    direction(side).cross(axis).normalize()
    const radius = 60 + random() * 17
    const phase = random() * turn
    const length = 1.5 + random() * 3.4
    const brightness = .16 + random() * .6
    for (let i = 0; i < 160; i++) {
      const angle = phase + length * i / 160
      const r = radius + 3 * Math.sin(angle * 6 + phase) + random() * 2
      point.copy(axis).multiplyScalar(Math.cos(angle) * r)
      point.addScaledVector(side, Math.sin(angle) * r)
      particle(2 + random() ** 4 * 3, brightness * Math.sin(Math.PI * i / 160))
    }
  }
  for (let i = 0; i < 2100; i++) {
    const r = 35 + random() ** 2 * 175
    direction(point).multiplyScalar(r)
    particle(1.5 + random() ** 6 * 6, (1 - r / 220) * random())
  }
  point.set(0, 0, 0)
  particle(245, .35)
  particle(135, .86)
  particle(76, 1.2)

  // The shader projects each circle from its own tilted plane.
  const orbits = [
    [192, .32, .37],
    [170, .46, -.48],
    [122, .42, 1.03],
  ]
  for (const [radius, tilt, rotation] of orbits) {
    point.set(radius, tilt, rotation)
    for (let i = 0; i < 1100; i++) {
      particle(2.5, .43, 1, turn * i / 1100)
    }
    particle(44, 1.4, 2)
    particle(13, 1.8, 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('light', new Float32BufferAttribute(lights, 4))
  return geometry
}

const vertexShader = `
  uniform float time;
  uniform float spin;
  uniform float scale;
  uniform float energy;
  attribute vec4 light;
  varying float brightness;

  mat2 rotate(float a) {
    return mat2(cos(a), sin(a), -sin(a), cos(a));
  }

  void main() {
    vec3 p = position;
    float size = light.x;
    float intensity = light.y;
    if (light.z > 0.0) {
      float head = position.z * 3.0 + time * (0.55 + position.y);
      float angle = light.z == 2.0 ? head : light.w;
      p = position.x * vec3(cos(angle), sin(angle) * position.y,
                            sin(angle) * sqrt(1.0 - position.y * position.y));
      p.xy = rotate(position.z + 0.07 * sin(spin + position.z)) * p.xy;
      float trail = exp(-fract((head - angle) / 6.283185) * 15.0);
      intensity *= 0.68 + 1.8 * trail + 0.22 * sin(angle * 4.0 + time);
      if (light.z == 2.0) intensity = light.y;
    } else {
      p.xz = rotate(spin) * p.xz;
      p.xy = rotate(spin * 0.44) * p.xy;
      intensity *= 0.85 + 0.15 * sin(light.w + time * 2.0);
    }
    brightness = energy * intensity * clamp(0.85 + p.z / 250.0, 0.45, 1.4);
    brightness *= 1.0 - smoothstep(110.0, 140.0, abs(p.y));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = max(1.5, size * scale);
  }
`

const fragmentShader = `
  varying float brightness;
  void main() {
    vec2 uv = 2.0 * gl_PointCoord - 1.0;
    float r = dot(uv, uv);
    float glow = max(0.0, exp(-4.5 * r) - 0.012);
    vec3 color = vec3(1.0, 0.22, 0.045) * glow;
    color += vec3(0.4, 0.68, 0.65) * exp(-28.0 * r);
    gl_FragColor = vec4(color, color.r) * brightness;
  }
`

export function initApplicationCore(canvas) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const uniforms = {
    time: { value: 0 },
    spin: { value: 0 },
    scale: { value: 1 },
    energy: { value: 1 },
  }
  let scene
  let camera
  let renderer
  let loading = false
  let visible = false
  let contextLost = false
  let frame
  let last = 0
  let step = 0
  let level = 0

  function render(now) {
    if (motion.matches) frame = requestAnimationFrame(render)
    const elapsed = now - last
    if (motion.matches && elapsed < 1000 / 30) return
    last = now
    const delta = Math.min(elapsed, 60) / 1000
    if (motion.matches) {
      level += (step - level) * (1 - Math.exp(-delta * 7))
      uniforms.time.value += delta
      uniforms.spin.value += delta * (.22 + level * .075)
    } else {
      level = step
    }
    uniforms.energy.value = 1 + level * .19
    renderer.render(scene, camera)
  }

  function sync() {
    cancelAnimationFrame(frame)
    if (visible && renderer && !contextLost && !document.hidden) {
      last = -Infinity
      render(performance.now())
      canvas.classList.add('live')
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: pixels } = canvas
    if (!width || !pixels) return
    camera.right = height * width / pixels / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, pixels, false)
    uniforms.scale.value = canvas.height / height
    sync()
  }

  async function load() {
    loading = true
    const context = canvas.getContext('webgl2', { alpha: true, antialias: false })
    if (!context) return
    const {
      AdditiveBlending, BufferGeometry, Float32BufferAttribute, OrthographicCamera,
      Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
    } = await import('three')
    scene = new Scene()
    camera = new OrthographicCamera(-230, 230, height / 2, -height / 2, 1, 800)
    camera.position.z = 400
    const material = new ShaderMaterial({
      uniforms, vertexShader, fragmentShader,
      blending: AdditiveBlending,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    })
    scene.add(new Points(makeParticles({ BufferGeometry, Float32BufferAttribute, Vector3 }), material))
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false })
    new ResizeObserver(resize).observe(canvas)
    resize()
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !renderer && !loading) {
      load().catch(() => {
        observer.disconnect()
        visible = false
        sync()
        canvas.classList.remove('live')
      })
      return
    }
    sync()
  })
  observer.observe(canvas)
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    contextLost = true
    sync()
    canvas.classList.remove('live')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false
    sync()
  })

  return index => {
    step = index
    if (!motion.matches) sync()
  }
}

import {
  AdditiveBlending, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute,
  PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import { stars, routes } from './modules.js'
import { createPlanet, planetGeometry } from './planet.js'

const width = 1800
const height = 1088
const distance = 1800
const travel = 3600
const secondTravel = 2350
const orbitTravel = 2100
const planetDepth = travel + secondTravel + orbitTravel

// Junctions follow the light sources in the photograph. Depth is measured
// towards the camera, so the filaments can pass in front of one another.
const nodes = [
  [850, 250, 130, 1], [930, 550, 20, 1.15], [1090, 510, -90, 1.2],
  [500, 590, -110, 0.8], [675, 845, 120, 0.9], [1170, 750, 120, 0.8],
  [390, 205, -270, 0.45], [1010, 225, -140, 0.55], [900, 940, -160, 0.5],
  [1420, 0, 80, 0.7], [680, 495, -180, 0.42], [975, 365, 40, 0.55],
  [670, 750, 20, 0.4], [1260, 360, -50, 0.5],
]

const connections = [
  [0, 7], [0, 11], [0, 10], [0, 6], [1, 11], [1, 2], [1, 3],
  [1, 4], [1, 5], [1, 8], [1, 10], [2, 5], [2, 11], [2, 13],
  [3, 10], [3, 12], [4, 8], [4, 12], [5, 8], [7, 11], [7, 13],
  [9, 13], [10, 12], [11, 13],
]

// The branches continue beyond the image, keeping the edges open during parallax.
const branches = [
  [0, 450, 30], [0, 655, -120], [0, 960, -150], [0, 1110, -60],
  [0, 470, 150], [1, 760, 355], [1, 580, 810], [2, 1450, 520],
  [3, 120, 430], [3, 130, 640], [3, 270, 810], [3, 570, 340],
  [4, 300, 950], [4, 550, 1150], [4, 710, 1150], [4, 840, 1040],
  [5, 1120, 1190], [5, 1290, 1160], [5, 1490, 930], [6, 255, 130],
  [6, 550, -90], [7, 1130, -80], [8, 780, 1200], [8, 1080, 1210],
  [9, 1630, 120], [9, 1230, 170], [10, 575, 255], [11, 1080, 80],
  [12, 455, 720], [13, 1110, 100], [13, 1680, -70],
]

function position(x, y, z) {
  const scale = (distance - z) / distance
  return new Vector3((x - width / 2) * scale, (height / 2 - y) * scale, z)
}

// Each filament keeps its particles together as it winds around the nucleus.
function coreGeometry(lights, random, spread) {
  const targets = new Float32Array(lights.length)
  const axis = new Vector3()
  const side = new Vector3()
  const point = new Vector3()
  let angle = 0
  let twist = 0
  let radius = 0
  let step = 0
  let remaining = 0
  let halos = 0
  for (let i = 0; i < lights.length; i += 4) {
    const size = lights[i]
    if (size > 50 && !lights[i + 3]) {
      // The original light sources gather into a soft center and a few hot spots.
      const center = halos++ < 3
      targets[i] = center ? 0 : spread() * 220
      targets[i + 1] = center ? 0 : spread() * 220
      targets[i + 2] = center ? 0 : spread() * 170
      targets[i + 3] = center ? size * 1.45 : size * .34
      continue
    }

    if (!lights[i + 3]) {
      // Dust extends beyond the shell, with a smaller cloud inside it.
      const distance = random() < .55 ? random() * 300 : 350 + random() ** 2 * 420
      point.set(spread(), spread(), spread()).normalize().multiplyScalar(distance)
      targets[i + 3] = size * .9
    } else {
      if (!remaining) {
        remaining = 100 + Math.floor(random() * 250)
        angle = random() * Math.PI * 2
        twist = random() * 5
        radius = random() < .12 ? 400 + random() * 95 : 300 + random() * 45
        step = (1 + random() * 4) / remaining
        axis.set(spread(), spread(), spread()).normalize()
        side.set(spread(), spread(), spread()).cross(axis).normalize()
      }
      const r = radius + 9 * Math.sin(angle * 5 + twist) + spread() * 9
      point.copy(axis).multiplyScalar(r * Math.cos(angle))
      point.addScaledVector(side, r * Math.sin(angle))
      targets[i + 3] = Math.min(12, size) * .82
      angle += step
      remaining--
    }
    point.toArray(targets, i)
  }
  return targets
}

// The same points that formed the nucleus now trace the curriculum.
function constellationGeometry(lights, random, spread) {
  const targets = new Float32Array(lights.length)
  const point = new Vector3()
  const positions = stars.map(([x, y]) => position(x * width, y * height, 0))
  for (let i = 0; i < lights.length; i += 4) {
    const size = lights[i]
    if (!lights[i + 3] && size > 50) {
      point.copy(positions[(i / 4) % stars.length])
      targets[i + 3] = size * .74
    } else if (random() < .27) {
      const [a, b] = routes[Math.floor(random() * routes.length)]
      point.lerpVectors(positions[a], positions[b], random())
      point.x += spread() * 10
      point.y += spread() * 10
      point.z = spread() * 18
      targets[i + 3] = 1 + random() * 2.4
    } else if (random() < .32) {
      const radius = 30 + random() ** 2 * 165
      point.copy(positions[Math.floor(random() * stars.length)])
      point.x += spread() * radius
      point.y += spread() * radius
      point.z = spread() * 125
      targets[i + 3] = 1 + random() ** 3 * 5
    } else {
      point.set(spread() * 800, spread() * 530, spread() * 300)
      targets[i + 3] = 1 + random() ** 6 * 9
    }
    point.toArray(targets, i)
  }
  return targets
}

function makeGeometry(mobile) {
  // Seeded motion keeps the composition stable between visits and resizes.
  let seed = 23
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const spread = () => random() + random() + random() - 1.5
  const positions = []
  const lights = []
  function particle(point, size, brightness, phase, pulse) {
    positions.push(point.x, point.y, point.z)
    lights.push(size, brightness, phase, pulse)
  }

  function filament(start, end, strength, branch) {
    const length = start.distanceTo(end)
    const normal = new Vector3(start.y - end.y, end.x - start.x, 0).normalize()
    const path = [start]
    for (let i = 1; i < 5; i++) {
      const bend = spread() * length * 0.16
      const point = start.clone().lerp(end, i / 5).addScaledVector(normal, bend)
      point.z += spread() * 90
      path.push(point)
    }
    path.push(end)
    const curve = new CatmullRomCurve3(path)
    const count = Math.ceil(length * (mobile ? 0.65 : 1.25))
    const phase = random() * 4
    const point = new Vector3()
    for (let i = 0; i < count; i++) {
      const t = i / count
      curve.getPoint(t, point)
      const taper = branch ? 1 - t * 0.85 : 1
      const intensity = strength * taper
      const thickness = 3 + 11 * intensity
      point.addScaledVector(normal, spread() * thickness)
      point.z += spread() * 10
      const size = 3 + random() ** 3 * 13
      particle(point, size, intensity * (0.18 + random() * 0.85), phase + t * length / 420, 1)

      // A diffuse sheath connects the bright specks even on low-density displays.
      if (i % 5 === 0) {
        curve.getPoint(t, point)
        particle(point, thickness * 4, intensity * 0.08, phase + t * length / 420, 1)
      }
    }
    if (branch && strength > 0.35) {
      const fork = curve.getPoint(0.25 + random() * 0.4)
      const tip = end.clone().addScaledVector(normal, spread() * 320)
      filament(fork, tip, strength * 0.48, true)
    }
  }

  const centers = nodes.map(([x, y, z]) => position(x, y, z))
  for (const [a, b] of connections) {
    filament(centers[a], centers[b], Math.min(nodes[a][3], nodes[b][3]), false)
  }
  for (const [a, x, y] of branches) {
    const end = position(x, y, spread() * 420)
    filament(centers[a], end, nodes[a][3] * 0.8, true)
  }

  centers.forEach((center, index) => {
    const strength = nodes[index][3]
    const phase = random() * 5
    particle(center, 520 * strength, 0.38, phase, 0)
    particle(center, 200 * strength, 0.85, phase, 0)
    particle(center, 92 * strength, 1.7, phase, 0)
    const count = (mobile ? 160 : 400) * strength
    for (let i = 0; i < count; i++) {
      const radius = (20 + random() ** 3 * 280) * strength
      const point = center.clone().add(new Vector3(spread(), spread(), spread()).multiplyScalar(radius))
      particle(point, 3 + random() ** 3 * 11, 0.25 + random() * 0.85, random() * 6, 0)
    }
  })

  // Sparse, soft-focus embers at different depths.
  for (let i = 0; i < (mobile ? 750 : 2200); i++) {
    const point = position(random() * width, random() * height, spread() * 480)
    const size = 2 + random() ** 5 * 18
    particle(point, size, (0.05 + random() * 0.45) * Math.min(1, 6 / size), random() * 6, 0)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('light', new Float32BufferAttribute(lights, 4))
  geometry.setAttribute('target', new Float32BufferAttribute(coreGeometry(lights, random, spread), 4))
  geometry.setAttribute('star', new Float32BufferAttribute(constellationGeometry(lights, random, spread), 4))
  geometry.setAttribute('planet', new Float32BufferAttribute(planetGeometry(lights, random, spread), 4))
  return geometry
}

const vertexShader = `
  uniform float time;
  uniform float scale;
  uniform float progress;
  uniform float travel;
  uniform float secondTravel;
  uniform float planetDepth;
  attribute vec4 light;
  attribute vec4 target;
  attribute vec4 star;
  attribute vec4 planet;
  varying float intensity;
  varying float spark;

  void main() {
    float beat = sin(time * 2.1 + position.y * 0.004);
    float wave = fract((light.z - time) / 3.8);
    float pulse = light.w * exp(-wave * 23.0) * smoothstep(0.0, 0.025, wave);
    float morph = smoothstep(0.22, 0.96, progress);
    float opening = clamp(progress - 1.0, 0.0, 1.0);
    float delay = 0.08 * sin(light.z * 3.0);
    float blend = smoothstep(0.18 + delay, 0.94 + delay * 0.5, progress);
    vec3 core = target.xyz;
    float spin = time * 0.16 + progress * 1.8;
    core.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * core.xz;
    core.z -= travel;
    vec3 point = mix(position, core, blend);
    float formation = smoothstep(0.07 + delay, 0.94 + delay * 0.5, opening);
    vec3 destination = star.xyz;
    destination.z -= travel + secondTravel;
    point = mix(point, destination, formation);
    float orbit = smoothstep(0.05 + delay, 0.95 + delay * 0.4, progress - 2.0);
    vec3 world = planet.xyz;
    float ring = smoothstep(590.0, 640.0, length(world)) * (1.0 - smoothstep(785.0, 805.0, length(world)));
    float angle = time * 0.07;
    world.xz = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * world.xz;
    world = mix(world, planet.xyz, ring);
    world.z -= planetDepth;
    point = mix(point, world, orbit);
    float sway = 1.0 - formation;
    point.xy *= 1.0 + 0.009 * beat * sway;
    point.z += 12.0 * beat * sway;
    point.y += (1.0 - light.w) * 3.0 * sin(time * 0.9 + light.z) * sway;
    vec4 view = modelViewMatrix * vec4(point, 1.0);
    gl_Position = projectionMatrix * view;
    float size = mix(mix(light.x, target.w, morph), star.w, formation);
    size = mix(size, planet.w, orbit);
    pulse *= 1.0 - formation * 0.85;
    gl_PointSize = max(1.0, size * scale * (1.0 + pulse * 2.8) / max(1.0, -view.z));
    intensity = light.y * (0.88 + 0.12 * beat + 0.13 * sin(time * 2.0 + light.z) + pulse * 2.2);
    float depth = clamp(0.65 + (point.z + travel) / 700.0, 0.25, 1.2);
    float energy = mix(1.0, 1.55, light.w);
    if (target.w > 120.0) energy = 2.2;
    intensity *= mix(1.0, depth * energy, morph);
    float shimmer = 0.65 + 0.35 * sin(time * 1.4 + star.x + star.y);
    float starlight = star.w > 30.0 ? 0.24 : 0.38 * shimmer;
    intensity = mix(intensity, starlight, formation);
    float limb = smoothstep(0.4, 0.97, length(planet.xy) / 365.0);
    float lightSide = clamp((planet.y - planet.x) / 500.0, 0.0, 1.0);
    float surface = .06 + .75 * limb * lightSide;
    float band = .24 + .42 * pow(max(0.0, sin(planet.x * .01 - time * .9)), 6.0);
    float glow = mix(surface, band, ring);
    if (planet.w > 50.0) glow = .32;
    intensity = mix(intensity, glow, orbit);
    intensity *= smoothstep(80.0, 450.0, -view.z);
    spark = pulse;
  }
`

const fragmentShader = `
  varying float intensity;
  varying float spark;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    float halo = max(0.0, exp(-4.0 * r) - 0.018);
    float core = exp(-25.0 * r);
    vec3 color = vec3(1.0, 0.21, 0.06) * halo;
    color += vec3(0.5, 0.72, 0.54) * core;
    color += vec3(0.2, 0.4, 0.3) * spark * halo;
    gl_FragColor = vec4(color * intensity, color.r * intensity);
  }
`

export function createNetwork(canvas, mobile) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false })
  const scene = new Scene()
  const camera = new PerspectiveCamera(2 * Math.atan(height / (2 * distance)) * 180 / Math.PI, width / height, 1, 4000)
  const geometry = makeGeometry(mobile)
  const material = new ShaderMaterial({
    uniforms: {
      time: { value: 0 }, scale: { value: 1 },
      progress: { value: 0 }, travel: { value: travel },
      secondTravel: { value: secondTravel },
      planetDepth: { value: planetDepth },
    },
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  })
  const particles = new Points(geometry, material)
  particles.frustumCulled = false
  scene.add(particles)
  const planet = createPlanet(planetDepth)
  scene.add(planet)

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, mobile ? 1.5 : 2)
    renderer.setPixelRatio(ratio)
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    material.uniforms.scale.value = distance * canvas.width / width
  }
  resize()
  return {
    resize,
    render(seconds, x, y, progress = 0) {
      material.uniforms.time.value = seconds
      material.uniforms.progress.value = progress
      const orbit = Math.max(0, progress - 2)
      const depth = travel * Math.min(1, progress)
        + secondTravel * Math.min(1, Math.max(0, progress - 1)) + orbitTravel * orbit
      const parallax = Math.max(0, Math.min(1, 2 - progress))
      planet.visible = orbit > .24
      if (planet.visible) {
        planet.rotation.y = seconds * .07
        planet.material.uniforms.opacity.value = Math.min(1, (orbit - .24) / .54)
        planet.scale.setScalar(.48 + .52 * orbit)
      }
      camera.position.set(x * 84 * parallax, -y * 65 * parallax, distance - depth)
      camera.lookAt(0, 0, -depth)
      renderer.render(scene, camera)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      planet.geometry.dispose()
      planet.material.dispose()
      renderer.dispose()
    },
  }
}

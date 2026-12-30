import { Mesh, ShaderMaterial, SphereGeometry } from 'three'

const radius = 365

// The constellation's particles settle into the orbital band, the surface
// and a sparse field of distant stars. Keep the band tilted in three axes.
export function planetGeometry(lights, random, spread) {
  const targets = new Float32Array(lights.length)
  const tilt = .18
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  for (let i = 0; i < lights.length; i += 4) {
    const angle = random() * Math.PI * 2
    const choice = random()
    if (lights[i] > 50 && !lights[i + 3]) {
      const arc = 1.4 + random() * 2
      targets[i] = Math.cos(arc) * radius
      targets[i + 1] = Math.sin(arc) * radius
      targets[i + 2] = -40
      targets[i + 3] = 70 + random() * 180
    } else if (choice < .48) {
      const r = 705 + spread() * (random() < .75 ? 14 : 75)
      const x = r * Math.cos(angle)
      const y = r * Math.sin(angle) * .32
      targets[i] = x * cos - y * sin
      targets[i + 1] = x * sin + y * cos + spread() * 4
      targets[i + 2] = -r * Math.sin(angle) * .94
      targets[i + 3] = 1.4 + random() ** 3 * 7
    } else if (choice < .83) {
      const z = random() * 2 - 1
      const r = radius + 3 + spread() * 6
      const projection = Math.sqrt(1 - z * z) * r
      targets[i] = Math.cos(angle) * projection
      targets[i + 1] = Math.sin(angle) * projection
      targets[i + 2] = z * r
      targets[i + 3] = 1 + random() ** 3 * 5
    } else {
      targets[i] = spread() * 840
      targets[i + 1] = spread() * 540
      targets[i + 2] = spread() * 280
      targets[i + 3] = 1 + random() ** 6 * 9
    }
  }
  return targets
}

const vertexShader = `
  varying vec3 surface;
  varying vec3 facing;
  varying vec3 eye;
  void main() {
    surface = normal;
    facing = normalMatrix * normal;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    eye = -view.xyz;
    gl_Position = projectionMatrix * view;
  }
`

const fragmentShader = `
  uniform float opacity;
  varying vec3 surface;
  varying vec3 facing;
  varying vec3 eye;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
               mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec3 n = normalize(facing);
    float edge = 1.0 - max(dot(n, normalize(eye)), 0.0);
    float light = max(0.0, dot(n, normalize(vec3(-0.65, 0.8, 0.05))));
    vec2 uv = (surface.xy + surface.z * vec2(0.6, -0.3)) * 6.0;
    float terrain = noise(uv) * .5 + noise(uv * 3.2) * .28
                  + noise(uv * 10.0) * .16 + noise(uv * 48.0) * .06;
    float ridges = smoothstep(0.47, 0.74, terrain) * (0.25 + 0.75 * noise(uv * 64.0));
    float glow = pow(edge, 5.0) * (0.08 + light * 1.1);
    float rim = pow(edge, 14.0) * (0.28 + light * 1.75);
    float rock = (0.025 + 0.65 * ridges) * (0.12 + light * light) * (0.22 + edge);
    vec3 color = vec3(1.0, 0.19, 0.045) * (glow + rock);
    color += vec3(1.0, 0.53, 0.24) * rim;
    gl_FragColor = vec4(color, opacity);
  }
`

export function createPlanet(depth) {
  const geometry = new SphereGeometry(radius, 80, 56)
  const material = new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true,
    uniforms: { opacity: { value: 0 } },
  })
  const planet = new Mesh(geometry, material)
  planet.position.z = -depth
  planet.renderOrder = -1
  planet.visible = false
  return planet
}

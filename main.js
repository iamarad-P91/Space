/* ============================================================
   INTERACTIVE UNIVERSE — main.js
   1 Data · 2 Procedural helpers · 3 Scene · 4 Builders
   5 Interaction & UI · 6 Camera + render loop · 7 Boot
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = s => document.querySelector(s);
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const SUN_R = 4.2;
const HOME_POS = new THREE.Vector3(0, 58, 120);
const HOME_TARGET = new THREE.Vector3(0, 0, 0);
const INTRO_FROM = new THREE.Vector3(-26, 3, 32);

/* ---------- 1. DATA ----------
   Sizes and distances are scaled for looks, not realism.
   The text values shown in the panel are the real approximate numbers. */
const PLANETS = [
  { name: 'Mercury', kind: 'TERRESTRIAL', size: .45, dist: 10, days: 88, tilt: .03, spin: .4, a0: .6, dot: '#b0a89a',
    tex: { type: 'rock', c: [0x8c8478, 0x5a554e, 0xb9b0a0], f: 2.4 }, glow: null, moons: [],
    info: { dist: '57.9 million km', diam: '4,879 km', period: '88 Earth days',
      desc: 'The smallest planet and the closest to the Sun. Its airless, cratered surface swings from scorching days to freezing nights.' } },
  { name: 'Venus', kind: 'TERRESTRIAL', size: .85, dist: 14, days: 225, tilt: .05, spin: -.12, a0: 2.4, dot: '#e6c27a',
    tex: { type: 'gas', c: [0xe9c88a, 0xc99556], f: 2, bands: 8, turb: 3 }, glow: { color: 0xffd39a, p: 2.2, k: 1.7 }, moons: [],
    info: { dist: '108 million km', diam: '12,104 km', period: '225 Earth days',
      desc: 'Wrapped in thick clouds of carbon dioxide and sulfuric acid, Venus is the hottest planet, with surface temperatures above 460 °C.' } },
  { name: 'Earth', kind: 'TERRESTRIAL', size: .9, dist: 19, days: 365, tilt: .41, spin: .6, a0: 4.0, dot: '#5aa8ff',
    tex: { type: 'earth', c: [0x123f86, 0x3f7d3a, 0x9a8651], f: 2.3 }, glow: { color: 0x5aa8ff, p: 2, k: 2.7 },
    moons: [{ r: .25, d: 1.9, speed: 1.4 }],
    info: { dist: '149.6 million km', diam: '12,742 km', period: '365 days',
      desc: 'Our home, the only known world with liquid oceans on its surface and life. A single large moon keeps its tilt stable.' } },
  { name: 'Mars', kind: 'TERRESTRIAL', size: .6, dist: 24, days: 687, tilt: .44, spin: .58, a0: 5.3, dot: '#d0663a',
    tex: { type: 'rock', c: [0xb5522f, 0x7a3420, 0xd9a070], f: 2.6 }, glow: { color: 0xff9a6a, p: 2.6, k: 1.1 },
    moons: [{ r: .12, d: 1.1, speed: 3 }, { r: .09, d: 1.6, speed: 2 }],
    info: { dist: '228 million km', diam: '6,779 km', period: '687 Earth days',
      desc: 'A cold desert world of iron-rich dust, home to Olympus Mons, the tallest volcano in the solar system, and two tiny moons.' } },
  { name: 'Jupiter', kind: 'GAS GIANT', size: 2.6, dist: 38, days: 4333, tilt: .05, spin: 1.1, a0: 1.2, dot: '#d9b48a',
    tex: { type: 'gas', c: [0xdcb88e, 0x8a5a3c], f: 2.2, bands: 26, turb: 4 }, glow: { color: 0xf2d6a8, p: 2.4, k: .9 },
    moons: [{ r: .34, d: 4.4, speed: 1.1 }, { r: .3, d: 5.4, speed: .8 }, { r: .4, d: 6.6, speed: .55 }],
    info: { dist: '778 million km', diam: '139,820 km', period: '11.9 Earth years',
      desc: 'A gas giant more massive than all other planets combined, with a centuries-old storm, the Great Red Spot, and dozens of moons.' } },
  { name: 'Saturn', kind: 'GAS GIANT', size: 2.1, dist: 53, days: 10759, tilt: .45, spin: .95, a0: 3.1, dot: '#e3cf9f', rings: true,
    tex: { type: 'gas', c: [0xe6d3a4, 0xb99d68], f: 2, bands: 18, turb: 2.5 }, glow: { color: 0xf0dcaa, p: 2.4, k: .9 },
    moons: [{ r: .3, d: 6.8, speed: .5 }],
    info: { dist: '1.43 billion km', diam: '116,460 km', period: '29.5 Earth years',
      desc: 'Famous for its brilliant rings of ice and rock. Saturn is so light that it would float in a big enough bath of water.' } },
  { name: 'Uranus', kind: 'ICE GIANT', size: 1.5, dist: 66, days: 30687, tilt: 1.7, spin: .7, a0: 4.7, dot: '#8fe3e6',
    tex: { type: 'gas', c: [0x9fe8ea, 0x6cc4d2], f: 1.6, bands: 6, turb: 1.5 }, glow: { color: 0x8ff4ff, p: 2, k: 1.9 }, moons: [],
    info: { dist: '2.87 billion km', diam: '50,724 km', period: '84 Earth years',
      desc: 'An ice giant that rolls around the Sun on its side, tilted about 98 degrees. Methane in its air tints it pale cyan.' } },
  { name: 'Neptune', kind: 'ICE GIANT', size: 1.45, dist: 78, days: 60190, tilt: .5, spin: .75, a0: .2, dot: '#4f7bff',
    tex: { type: 'gas', c: [0x3f66e0, 0x23358f], f: 2, bands: 10, turb: 3 }, glow: { color: 0x4f7bff, p: 2, k: 2.1 },
    moons: [{ r: .22, d: 2.7, speed: -.9 }],
    info: { dist: '4.50 billion km', diam: '49,244 km', period: '165 Earth years',
      desc: 'A dark, windy ice giant far from the Sun, with supersonic storms that tear along at over 2,000 km/h.' } },
];

/* ---------- 2. PROCEDURAL HELPERS ----------
   Everything (planet skins, nebulae, rings) is generated at runtime with
   3D value noise, so there are no image files to download. */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const smooth = t => t * t * (3 - 2 * t);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  return lerp(
    lerp(lerp(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), lerp(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    lerp(lerp(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), lerp(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm(x, y, z, oct = 4) {            // layered noise = natural-looking detail
  let a = .5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, z); n += a; x *= 2; y *= 2; z *= 2; a *= .5; }
  return s / n;
}

const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function canvasTex(cv, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* Equirectangular planet skin. We sample noise on the sphere's 3D surface
   position (not on flat x/y) so the texture has no seam or pole stretching in the noise. */
function makeTexture(t, seed = 0, W = 512) {
  const H = W / 2, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const [A, B, C = B] = t.c.map(rgb), o = seed * 13.7;
  for (let y = 0; y < H; y++) {
    const lat = (y / H - .5) * Math.PI, cy = Math.cos(lat), sy = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const lon = x / W * Math.PI * 2, px = cy * Math.cos(lon), pz = cy * Math.sin(lon);
      const n = fbm(px * t.f + o, sy * t.f + o, pz * t.f + o);
      let c;
      if (t.type === 'gas') {                       // horizontal bands bent by noise
        const b = Math.sin(sy * t.bands + n * t.turb) * .5 + .5;
        c = mix(A, B, b).map(v => v * (.82 + n * .36));
      } else if (t.type === 'earth') {
        if (Math.abs(sy) + n * .15 > .93) c = [240, 245, 255];                         // polar ice
        else if (n > .53) c = mix(B, C, fbm(px * 8 + o, sy * 8, pz * 8, 3));            // land
        else c = mix(A, [38, 118, 190], smooth(clamp((n - .4) / .13)));                 // ocean
      } else if (t.type === 'sun') {
        c = mix(A, B, smooth(clamp((n - .35) / .35)));
      } else {                                      // rock + dark patches
        const k = fbm(px * 9 + o, sy * 9, pz * 9, 3);
        c = mix(mix(A, B, n), C, smooth(clamp((k - .55) / .2)) * .7);
      }
      const i = (y * W + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return canvasTex(cv);
}

function nebulaTexture(c1, c2, seed) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const A = rgb(c1), B = rgb(c2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = x / S * 2 - 1, ny = y / S * 2 - 1;
    const fall = Math.max(0, 1 - (nx * nx + ny * ny));
    const n = fbm(nx * 2.2 + seed * 5, ny * 2.2 + seed * 5, seed, 5);
    const a = clamp((n - .36) * 2.4) * fall * fall;
    const c = mix(A, B, fbm(nx * 1.5 + seed * 9, ny * 1.5, 3, 3));
    const i = (y * S + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  return canvasTex(cv);
}

function ringTexture() {                           // 1D strip: radial bands with a gap
  const W = 512, cv = document.createElement('canvas');
  cv.width = W; cv.height = 4;
  const g = cv.getContext('2d'), img = g.createImageData(W, 4), d = img.data;
  for (let x = 0; x < W; x++) {
    const t = x / W;
    let a = clamp(fbm(t * 30, 1.3, 2.7, 3) * 1.7 - .25);
    a *= smooth(clamp(t / .08)) * smooth(clamp((1 - t) / .08));
    if (t > .62 && t < .67) a *= .08;                                        // Cassini-style gap
    const c = mix([165, 145, 115], [236, 222, 190], noise(t * 55, 4, 1));
    for (let y = 0; y < 4; y++) { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a * 255; }
  }
  g.putImageData(img, 0, 0);
  return canvasTex(cv);
}

function softDot() {                               // round glow used for stars, halos, belt
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(.25, 'rgba(255,255,255,.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return canvasTex(cv);
}
const SOFT = softDot();

/* Atmosphere: a slightly larger back-face shell that glows near the planet's
   edge and fades outward. It is brighter on the side facing the Sun. */
const UNIT = new THREE.SphereGeometry(1, 64, 48);
const LOW = new THREE.SphereGeometry(1, 12, 8);
function atmosphere(color, power, k, lit = 1) {
  return new THREE.Mesh(UNIT, new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, k: { value: k }, lit: { value: lit } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec3 vWP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vWP = (modelMatrix * vec4(position, 1.0)).xyz;
        vWN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 c; uniform float p; uniform float k; uniform float lit;
      varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec3 vWP;
      void main() {
        float d = clamp(-dot(normalize(vN), normalize(vV)), 0.0, 1.0);
        float f = pow(d, p) * k;
        float sunSide = smoothstep(-0.35, 0.6, dot(normalize(vWN), normalize(-vWP)));
        f *= mix(1.0, 0.15 + 0.85 * sunSide, lit);
        gl_FragColor = vec4(c * f, 1.0);
      }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }));
}

/* ---------- 3. SCENE ---------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x01020a);
const camera = new THREE.PerspectiveCamera(50, 1, .1, 6000);
camera.position.copy(INTRO_FROM);

// Post-processing: render -> bloom (glow) -> tone-map/output. MSAA keeps edges smooth.
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), .85, .7, .85));
composer.addPass(new OutputPass());

scene.add(new THREE.AmbientLight(0x4a5a8a, .6));

const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .06, rotateSpeed: .6, zoomSpeed: .8,
  minDistance: 2, maxDistance: 420, enablePan: false, autoRotateSpeed: .4 });

/* ---------- 4. BUILDERS ---------- */
const planets = [], hits = [], byName = {};
const deep = new THREE.Group();                    // stars + galaxies + nebulae drift together
scene.add(deep);
let sun, belt, moonMat;
const labelsEl = $('#labels');
const HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });   // invisible click targets

function buildSun() {
  sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 64, 48), new THREE.MeshBasicMaterial({
    map: makeTexture({ type: 'sun', c: [0xffd36a, 0xff5f12], f: 3.2 }, 3, 1024),
    color: new THREE.Color(1.6, 1.35, 1.05),      // values above 1 make the Sun trigger the bloom
  }));
  scene.add(sun);
  const corona = atmosphere(0xff9a40, 2, 2.4, 0);
  corona.scale.setScalar(SUN_R * 1.38);
  scene.add(corona);
  const halo = (size, color, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size); scene.add(s);
  };
  halo(34, 0xff9a3c, .7);
  halo(110, 0xff5a1a, .22);
  scene.add(new THREE.PointLight(0xfff0d8, 2.7, 0, 0));      // the Sun lights every planet
}

function makeStars(n, size, rMin, rMax, bright) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const r = rMin + Math.random() * (rMax - rMin), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    c.setHSL(Math.random() < .7 ? .6 : .08, .6 * Math.random(), .7 + .3 * Math.random());
    c.multiplyScalar(bright * (.5 + Math.random()));
    col.set(c.toArray(), i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({
    size: size * DPR, map: SOFT, vertexColors: true, sizeAttenuation: false,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  return pts;
}
let twinkle;
function buildStars() {
  deep.add(makeStars(3800, 1.7, 1600, 2400, .9));
  twinkle = makeStars(420, 3.6, 1600, 2400, 1.5);
  deep.add(twinkle);
}

function buildNebulae() {
  // Placed below the horizon so they sit behind the solar system in the starting view.
  [[[450, -450, -1100], 1300, 0xff4fa3, 0x6a4cff, 1],
   [[-700, -600, -1000], 1150, 0x2fd4d0, 0x2a5cff, 2],
   [[40, -900, -1000], 1000, 0xffa24a, 0xd23c8a, 3],
   [[300, 700, 900], 1000, 0x7a5cff, 0x2fb4ff, 4]].forEach(([p, s, c1, c2, seed]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nebulaTexture(c1, c2, seed), opacity: .32,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.position.set(...p); sp.scale.setScalar(s); deep.add(sp);
  });
}

function makeGalaxy(o) {
  const pos = new Float32Array(o.n * 3), col = new Float32Array(o.n * 3);
  const ci = new THREE.Color(o.inner), co = new THREE.Color(o.outer), c = new THREE.Color();
  const g3 = () => Math.random() + Math.random() + Math.random() - 1.5;     // bell-shaped random
  for (let i = 0; i < o.n; i++) {
    const t = Math.pow(Math.random(), 1.7), r = t * o.radius, a = (i % o.arms) / o.arms * Math.PI * 2 + t * o.twist;
    pos.set([Math.cos(a) * r + g3() * (10 + r * .18), g3() * (6 + (1 - t) * o.radius * .1), Math.sin(a) * r + g3() * (10 + r * .18)], i * 3);
    c.copy(ci).lerp(co, t).multiplyScalar(.5 + Math.random() * .9);
    col.set(c.toArray(), i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const grp = new THREE.Group();
  grp.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 8, map: SOFT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: o.inner, opacity: .45, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.scale.setScalar(o.radius * .7); grp.add(core);
  grp.position.set(...o.at); grp.rotation.set(...o.rot);
  return grp;
}
let galaxies = [];
function buildGalaxies() {
  galaxies = [
    makeGalaxy({ n: 7000, radius: 150, arms: 3, twist: 5, inner: 0xffe2b0, outer: 0x6a8cff, at: [-520, -420, -900], rot: [1.0, .3, .4] }),
    makeGalaxy({ n: 6000, radius: 115, arms: 2, twist: 6, inner: 0xffc0e0, outer: 0x8a5cff, at: [560, -330, -950], rot: [1.2, -.4, -.3] }),
  ];
  galaxies.forEach(g => deep.add(g));
}

function makeRings(size) {
  const inner = size * 1.35, outer = size * 2.4;
  const geo = new THREE.RingGeometry(inner, outer, 128, 1);
  const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {                   // remap UVs so the texture runs inner -> outer
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), .5);
  }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ringTexture(), color: 0xe8dcc4,
    transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

function buildPlanet(d) {
  const tex = makeTexture(d.tex, d.a0 * 10, d.size > 1.2 ? 1024 : 512);
  // Hierarchy: pivot (orbit) > holder (at distance) > tilt (axial tilt) > mesh (spins)
  const pivot = new THREE.Group(); pivot.rotation.y = d.a0; scene.add(pivot);
  const holder = new THREE.Group(); holder.position.x = d.dist; pivot.add(holder);
  const tilt = new THREE.Group(); tilt.rotation.z = d.tilt; holder.add(tilt);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .92, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(UNIT, mat); mesh.scale.setScalar(d.size); tilt.add(mesh);

  if (d.glow) { const a = atmosphere(d.glow.color, d.glow.p, d.glow.k); a.scale.setScalar(d.size * 1.17); holder.add(a); }
  if (d.rings) tilt.add(makeRings(d.size));

  const hit = new THREE.Mesh(LOW, HIT_MAT); hit.scale.setScalar(Math.max(d.size * 1.4, 1)); holder.add(hit);

  if (d.moons.length && !moonMat) moonMat = new THREE.MeshStandardMaterial({
    map: makeTexture({ type: 'rock', c: [0x9a9a9a, 0x6a6a6a, 0xc4c4c4], f: 3 }, 9, 256), roughness: 1 });
  const moons = d.moons.map(m => {
    const mp = new THREE.Group(); mp.rotation.y = Math.random() * 6.28; holder.add(mp);
    const mm = new THREE.Mesh(UNIT, moonMat); mm.scale.setScalar(m.r); mm.position.x = m.d; mp.add(mm);
    return { pivot: mp, speed: m.speed };
  });

  const pts = [];
  for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * d.dist, 0, Math.sin(a) * d.dist)); }
  const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x6f8fd8, transparent: true, opacity: .2 }));
  scene.add(line);

  const label = document.createElement('span');
  label.textContent = d.name.toUpperCase(); labelsEl.append(label);

  const P = { d, pivot, holder, mesh, mat, line, moons, label, world: new THREE.Vector3(), glow: 0,
    omega: .28 / Math.sqrt(d.days / 88),                      // closer planets move faster (compressed scale)
    focusDist: d.size * (d.rings ? 4.6 : 4.2) + 1.8 };
  hit.userData.P = P; hits.push(hit); planets.push(P); byName[d.name] = P;
}

function buildBelt() {
  const n = 2200, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = 29 + Math.random() * 6 + (Math.random() - .5) * 1.5;
    pos.set([Math.cos(a) * r, (Math.random() - .5) * 1.2, Math.sin(a) * r], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  belt = new THREE.Points(g, new THREE.PointsMaterial({ size: .45, map: SOFT, color: 0xa8a29a, transparent: true, opacity: .85, depthWrite: false }));
  scene.add(belt);
}

/* ---------- 5. INTERACTION & UI ---------- */
const S = { mode: 'boot', sel: null, hover: null, t: 0, focusT: 0 };
const info = $('#info'), focusBtn = $('#focus'), listEl = $('#list');
let lastInput = performance.now();

// Selection ring (a thin circle that always faces the camera)
const ring = new THREE.Mesh(new THREE.RingGeometry(.982, 1, 96), new THREE.MeshBasicMaterial({
  color: 0x9fe3ff, transparent: true, opacity: .8, depthTest: false, side: THREE.DoubleSide }));
ring.renderOrder = 10; ring.visible = false; scene.add(ring);

const listBtns = PLANETS.map((p, i) => {
  const li = document.createElement('li'), b = document.createElement('button');
  b.innerHTML = `<i style="--c:${p.dot}"></i><span>${p.name}</span><em>${String(i + 1).padStart(2, '0')}</em>`;
  b.addEventListener('click', () => select(byName[p.name]));
  li.append(b); listEl.append(li);
  return b;
});

function setMode(m) {
  S.mode = m; S.focusT = 0;
  focusBtn.textContent = m === 'focus' ? 'RELEASE FOCUS' : 'FOCUS ON PLANET';
  focusBtn.classList.toggle('on', m === 'focus');
}

function select(P) {
  S.sel = P;
  const i = P.d.info;
  $('#i-type').textContent = P.d.kind;
  $('#i-name').textContent = P.d.name;
  $('#i-dist').textContent = i.dist;
  $('#i-diam').textContent = i.diam;
  $('#i-per').textContent = i.period;
  $('#i-desc').textContent = i.desc;
  const body = $('#i-body');                         // restart the little fade-in animation
  body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap');
  info.classList.add('open');
  ring.visible = true;
  listBtns.forEach((b, n) => b.classList.toggle('active', planets[n] === P));
  if (S.mode === 'focus') S.focusT = 0;              // already following? glide to the new planet
  else if (S.mode === 'intro' || S.mode === 'reset') setMode('free');
}

function deselect() {
  S.sel = null;
  info.classList.remove('open');
  ring.visible = false;
  listBtns.forEach(b => b.classList.remove('active'));
  if (S.mode === 'focus') setMode('free');
}

focusBtn.addEventListener('click', () => { if (S.sel) setMode(S.mode === 'focus' ? 'free' : 'focus'); });
$('#close').addEventListener('click', deselect);
$('#reset').addEventListener('click', () => { deselect(); setMode('reset'); });
addEventListener('keydown', e => { if (e.key === 'Escape') deselect(); });

controls.addEventListener('start', () => {
  lastInput = performance.now();
  if (S.mode === 'intro' || S.mode === 'reset') setMode('free');   // the user takes over the camera
});
controls.addEventListener('end', () => { lastInput = performance.now(); });

// Picking: raycast against invisible spheres around each planet (easy to hit even when far away)
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(e) {
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const h = ray.intersectObjects(hits, false)[0];
  return h ? h.object.userData.P : null;
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 5) return;                              // it was a drag, not a click
  const P = pick(e);
  if (P) select(P); else deselect();
});
canvas.addEventListener('dblclick', e => { const P = pick(e); if (P) { select(P); setMode('focus'); } });
canvas.addEventListener('pointermove', e => {
  if (e.buttons) return;
  S.hover = pick(e);
  canvas.style.cursor = S.hover ? 'pointer' : '';
});

function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(DPR); renderer.setSize(w, h);
  composer.setPixelRatio(DPR); composer.setSize(w, h);
}
addEventListener('resize', resize);

/* ---------- 6. CAMERA + RENDER LOOP ---------- */
const clock = new THREE.Clock();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 2.6);                  // frame-rate independent smoothing
  if (S.mode === 'intro') {
    const u = Math.min(S.t / 7, 1), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // ease in-out
    camera.position.lerpVectors(INTRO_FROM, HOME_POS, e);
    controls.target.set(0, 0, 0);
    if (u >= 1) setMode('free');
  } else if (S.mode === 'reset') {
    controls.target.lerp(HOME_TARGET, k);
    camera.position.lerp(HOME_POS, k);
    if (camera.position.distanceTo(HOME_POS) < .1 && controls.target.length() < .02) setMode('free');
  } else if (S.mode === 'focus' && S.sel) {
    S.focusT += dt;
    const rate = 3 + 9 * Math.min(S.focusT / 2.5, 1);  // starts gentle, then locks on tightly
    _a.copy(controls.target);
    controls.target.lerp(S.sel.world, 1 - Math.exp(-dt * rate));
    camera.position.add(_b.subVectors(controls.target, _a));   // move the camera with the target
    if (S.focusT < 3) {                                // zoom toward the planet only during the transition
      _c.subVectors(camera.position, controls.target);
      _c.setLength(lerp(_c.length(), S.sel.focusDist, k));
      camera.position.copy(controls.target).add(_c);
    }
  }
  controls.autoRotate = S.mode === 'free' && !S.sel && performance.now() - lastInput > 8000;   // idle drift
  controls.update();
}

function frame() {
  const dt = Math.min(clock.getDelta(), .05), time = clock.elapsedTime;
  S.t += dt;

  deep.rotation.y += dt * .004;
  galaxies.forEach((g, i) => { g.rotation.y += dt * .01 * (i ? -1 : 1); });
  twinkle.material.size = (3.6 + Math.sin(time * 1.7) * .5) * DPR;
  sun.rotation.y += dt * .03;
  belt.rotation.y += dt * .012;

  for (const P of planets) {
    P.pivot.rotation.y += P.omega * dt;
    P.mesh.rotation.y += P.d.spin * dt;
    P.moons.forEach(m => { m.pivot.rotation.y += m.speed * dt; });
    P.holder.getWorldPosition(P.world);
  }

  updateCamera(dt);

  // Hover / selection highlight, labels
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  for (const P of planets) {
    const on = P === S.hover || P === S.sel;
    P.glow += ((on ? 1 : 0) - P.glow) * Math.min(dt * 8, 1);
    P.mat.emissiveIntensity = P.glow * .3;
    P.line.material.opacity = .2 + P.glow * .4;
    const v = _a.copy(P.world).project(camera);
    const r = P.d.size / camera.position.distanceTo(P.world) * (innerHeight / 2) / tanHalf;
    P.label.style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px,${(-v.y * .5 + .5) * innerHeight + r + 12}px) translateX(-50%)`;
    P.label.style.opacity = v.z < 1 ? '' : 0;
    P.label.classList.toggle('on', on);
  }
  if (S.sel) {
    ring.position.copy(S.sel.world);
    ring.quaternion.copy(camera.quaternion);
    const dist = camera.position.distanceTo(S.sel.world);
    ring.scale.setScalar(Math.max(S.sel.d.size * 1.3, dist * .03) * (1 + .03 * Math.sin(S.t * 3)));
  }

  composer.render();
}

/* ---------- 7. BOOT ----------
   Each step runs after the browser has painted, so the loading bar really moves. */
const wait = ms => new Promise(r => setTimeout(r, ms));
const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));

async function boot() {
  resize();
  const steps = [
    ['IGNITING THE SUN', buildSun],
    ['SCATTERING STARS', buildStars],
    ['PAINTING NEBULAE', buildNebulae],
    ['SPINNING GALAXIES', buildGalaxies],
    ...PLANETS.map(d => ['FORMING ' + d.name.toUpperCase(), () => buildPlanet(d)]),
    ['SEEDING THE ASTEROID BELT', buildBelt],
  ];
  for (let i = 0; i < steps.length; i++) {
    $('#bar').style.width = (i / steps.length * 100) + '%';
    $('#status').textContent = steps[i][0];
    await paint();
    steps[i][1]();
  }
  $('#bar').style.width = '100%';
  $('#status').textContent = 'READY';
  setMode('intro');
  renderer.setAnimationLoop(frame);                 // one single loop for everything
  await wait(900);
  $('#loader').classList.add('done');
  document.body.classList.add('ready');
  S.t = 0;                                          // the cinematic fly-in starts as the loader fades
}

boot().catch(err => {
  console.error(err);
  $('#status').textContent = 'WEBGL ERROR - SEE CONSOLE';
});
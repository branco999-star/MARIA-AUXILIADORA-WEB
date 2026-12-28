// 3D scenes for the pizzeria demo: the pizza that cooks on scroll and Tino, the cookie-stealing fox.
// Everything is modelled in code; the pizza textures are rendered with Blender by tools/pizzas-blender.py.
import * as THREE from './vendor/three.min.js';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss = (x, s) => Math.exp(-(x * x) / s);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const C = hex => new THREE.Color(hex);
const small = () => Math.min(innerWidth, innerHeight) < 620;

/* ---------- Noise (JS and GLSL) ---------- */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;
const GLSL = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){return n3(p)*.55+n3(p*2.1)*.3+n3(p*4.3)*.15;}
`;
let patchId = 0;
// Extends a standard material with small shader snippets. vP = object-space position.
function tune(mat, { uni = {}, vPars = '', vMain = '', fPars = '', fColor = '', fNormal = '', fRough = '' }) {
  const id = 'pz' + (++patchId);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\n' + vPars)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;\n' + vMain);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\n' + GLSL + fPars)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + fColor)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + fRough)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fNormal);
  };
  mat.customProgramCacheKey = () => id;
  return mat;
}
const std = o => new THREE.MeshStandardMaterial(o);
const grain = (k, f) => `normal=normalize(normal+${k}*(vec3(n3(vP*${f}),n3(vP*${f}+17.),n3(vP*${f}+41.))-.5));`;

/* ---------- Geometry helpers ---------- */
function build(pos, idx, extra = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k], extra[k].length / (pos.length / 3)));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Surface of revolution whose points can be displaced; wraps around so there is no visible seam
function revolve(rows, seg, fn) {
  const pos = [], idx = [], col = [], col2 = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) {
    const o = fn(i / (rows - 1), j / seg * TAU, i);
    pos.push(o.r * Math.cos(j / seg * TAU), o.y, o.r * Math.sin(j / seg * TAU));
    if (o.c) col.push(o.c.r, o.c.g, o.c.b);
    if (o.c2) col2.push(o.c2.r, o.c2.g, o.c2.b);
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  const ex = {}; if (col.length) ex.color = col; if (col2.length) ex.color2 = col2;
  return build(pos, idx, ex);
}
function displace(g, fn) {
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function merge(list) { // [{g, m (Matrix4), c (Color)}] -> one indexed geometry with vertex colours
  const pos = [], nor = [], col = [], idx = []; const v = V(); let base = 0;
  for (const { g, m, c } of list) {
    const nm = new THREE.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      if (K && !c) col.push(K.getX(i), K.getY(i), K.getZ(i)); else col.push(c.r, c.g, c.b);
    }
    if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < P.count; i++) idx.push(i + base);
    base += P.count;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx);
  return o;
}
const mat4 = (p, r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));
const mesh = (g, m, parent, p, cast = true) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = cast; o.receiveShadow = true; if (parent) parent.add(o); return o; };

/* ---------- Renderer, light and reflections ---------- */
function makeRenderer(canvas, shadows) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, small() ? 1.75 : 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  r.setClearColor(0, 0);
  r.shadowMap.enabled = shadows; r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}
function studio(renderer, scene) { // soft boxes used only for reflections and ambient light
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: C('#CDBFAE').multiplyScalar(.75), side: THREE.BackSide })));
  const panel = (x, y, z, w, h, k, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(0, 9, 2, 10, 8, 5); panel(-9, 3, 4, 5, 9, 3, '#FFE7C4'); panel(9, 4, -2, 4, 9, 4, '#FFF4E6'); panel(0, 2, -9, 12, 3, 2, '#FFD9B0');
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .03).texture; scene.environmentIntensity = .62; pm.dispose();
}

/* ---------- Pizza ---------- */
const R = 2;
// Textures rendered in Blender. Until they arrive (uTex = 0) the pizza keeps its simpler procedural look.
function blenderTextures() {
  const u = { uTex: { value: 0 } }, wait = [];
  for (const [k, file, srgb] of [['uTop', 'pizza', 1], ['uRel', 'relieve', 0], ['uPep', 'pepperoni', 1], ['uLeaf', 'hoja', 1]]) {
    const img = new Image(), t = new THREE.CanvasTexture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : ''; t.anisotropy = 8; u[k] = { value: t };
    wait.push(new Promise((ok, ko) => { img.onload = () => { t.needsUpdate = true; ok(); }; img.onerror = ko; })); img.src = `/paginas-web/ejemplos/pizzeria/img/textura-${file}.webp`;
  }
  const ready = Promise.all(wait).then(() => { u.uTex.value = 1; }, () => {}); return { u, ready };
}
const MAP = 'uniform float uTex;uniform sampler2D uTop,uRel;uniform mat3 normalMatrix;vec2 mapUv(vec3 p){float r=length(p.xz);p.xz*=1.-smoothstep(1.62,1.86,r)*max(0.,.36-p.y)*.62;return vec2(p.x,-p.z)*.955/4.4+.5;}vec3 mapNormal(vec3 p){vec3 q=texture2D(uRel,mapUv(p)).xyz*2.-1.;return normalize(normalMatrix*vec3(q.x,q.z,-q.y));}';
function doughGeometry(seg = 144) {
  const prof = [];
  for (let i = 0; i < 8; i++) prof.push([i / 7 * .9, 0]);
  for (let i = 1; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI * 1.28; prof.push([.9 + Math.cos(a) * .1, .098 + Math.sin(a) * .098]); }
  const last = prof[prof.length - 1];
  for (let i = 1; i <= 18; i++) { const t = i / 18; prof.push([lerp(last[0], 0, t), lerp(last[1], .075, smooth(0, .09, t))]); }
  const N = prof.length, raw = C('#F2DFB8'), raw2 = C('#E6CB98'), gold = C('#A9581A'), pale = C('#E2B473'), char = C('#4A210D');
  const g = revolve(N, seg, (t, a, i) => {
    let [r, y] = prof[i]; const cx = Math.cos(a), cz = Math.sin(a), w = smooth(.8, .9, r);
    const n = fbm(cx * 1.9 + 5, y * 2, cz * 1.9), bub = Math.pow(noise(cx * 4.5, 3 + y * 2, cz * 4.5), 3) + .55 * Math.pow(noise(cx * 11 + 7, 5 + y * 6, cz * 11), 4);
    r *= 1 + (n - .5) * .06 * w; y *= 1 + ((n - .5) * .75 + bub * .6) * w;
    const spots = smooth(.56, .74, fbm(cx * r * 6 + 9, y * 9, cz * r * 6)) * smooth(.1, .2, y) * smooth(.8, .9, r);
    const c = raw.clone().lerp(raw2, n * .8);
    const c2 = pale.clone().lerp(gold, clamp(y * 4.6 + n * .6 - .3)).lerp(char, spots * .7);
    return { r: r * R, y: y * R, c, c2 };
  });
  // Morph target: a resting ball of dough
  const ball = [], p = g.attributes.position;
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) {
    const f = Math.PI * i / (N - 1), a = j / seg * TAU, r = Math.sin(f) * 1.02, y = .72 - Math.cos(f) * (f < Math.PI / 2 ? .72 : .8);
    const k = 1 + (fbm(Math.cos(a) * r * 1.5 + 3, y * 1.5, Math.sin(a) * r * 1.5) - .5) * .12;
    ball.push(Math.cos(a) * r * k, y * (y > .5 ? k : 1), Math.sin(a) * r * k);
  }
  const bg = build(ball, [...g.index.array]);
  g.morphAttributes.position = [bg.attributes.position]; g.morphAttributes.normal = [bg.attributes.normal];
  return { g, count: p.count };
}
function disc(rings, seg, fn) { return revolve(rings, seg, (t, a) => fn(1 - t, a)); } // centre last so faces look up

const spread = (n, max, seed, jitter = .16) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + .5) / n) * max; return { x: Math.cos(a) * d + (r() - .5) * jitter, z: Math.sin(a) * d + (r() - .5) * jitter, ry: r() * TAU, s: .85 + r() * .35, d: r(), tx: (r() - .5) * .22, tz: (r() - .5) * .22 }; }); };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = V(), S3 = V();
class Drops { // toppings that fall into place one after another
  constructor(geo, mat, items, y, parent) { this.items = items; this.y = y; this.m = new THREE.InstancedMesh(geo, mat, items.length); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; parent.add(this.m); }
  set(k, out = 0, sy = 1, sxz = 1, dy = 0) {
    this.m.visible = k > 0 && out < 1; if (!this.m.visible) return;
    this.items.forEach((it, i) => {
      const t = clamp((k * 1.7 - it.d * .7)), land = 1 - Math.pow(1 - t, 2.2), b = t > .72 ? Math.abs(Math.sin((t - .72) / .28 * Math.PI)) * .16 * (1 - t) * 4 : 0;
      const o = out > 0 ? Math.pow(clamp(out * 1.5 - it.d * .5), 1.8) : 0;
      P3.set(it.x * (1 + o * .6), this.y + dy + (1 - land) * 6.5 + b + o * 8, it.z * (1 + o * .6));
      E.set(it.tx + (1 - land) * 5 * (it.d + .3) + o * 4, it.ry + o * 3, it.tz + (1 - land) * 3); Q.setFromEuler(E);
      const s = (t > 0 ? it.s : 0) * (o >= 1 ? 0 : 1); S3.set(s * sxz, s * sy, s * sxz);
      this.m.setMatrixAt(i, M4.compose(P3, Q, S3));
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const chunkGeo = (seed, flat = .5) => displace(new THREE.SphereGeometry(.15, 20, 14), v => { const k = .55 + fbm(v.x * 13 + seed, v.y * 13 + 4, v.z * 13) * .95; v.x *= 1.25 * k; v.z *= .85 * k; v.y *= flat * k; });
const pepperoniGeo = () => { const P = [[0, 0], [.18, 0], [.255, .02], [.285, .058], [.281, .078], [.268, .08], [.25, .058], [.21, .036], [.12, .026], [0, .025]]; return revolve(P.length, 48, (t, a, i) => { const [r, y] = P[i], w = 1 + (noise(Math.cos(a) * 2 + 4, Math.sin(a) * 2, 1) - .5) * .1; return { r: r * w, y: y + smooth(.13, .28, r) * .05 * (.65 + .35 * Math.sin(a * 2 + 1)) + (noise(Math.cos(a) * r * 22, 3, Math.sin(a) * r * 22) - .5) * .012 * smooth(.28, .2, r) }; }); };
function leafGeo() {
  const pos = [], idx = [], nx = 8, nz = 14;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const t = j / nz, u = i / nx * 2 - 1, w = .25 * Math.pow(Math.sin(Math.PI * Math.pow(t, .78)), .75) + .002;
    pos.push(u * w, Math.abs(u) * .055 + Math.sin(t * Math.PI) * .07 + Math.sin(t * 19 + Math.sign(u)) * .014 * Math.abs(u) - Math.pow(Math.abs(u), 2.4) * .13, (t - .5) * .74);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  return build(pos, idx);
}
function makePizza() {
  const tex = blenderTextures(), group = new THREE.Group(), u = { uBake: { value: 0 }, uSauce: { value: 0 }, ...tex.u };
  const { g } = doughGeometry(small() ? 110 : 144);
  const dough = mesh(g, tune(std({ roughness: .82, vertexColors: true }), { uni: u, vPars: 'attribute vec3 color2;varying vec3 vC2;', vMain: 'vC2=color2;', fPars: 'uniform float uBake;varying vec3 vC2;' + MAP,
    fColor: 'diffuseColor.rgb=mix(diffuseColor.rgb,vC2,uBake);diffuseColor.rgb*=.9+.2*n3(vP*24.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.72,.52),.12*smoothstep(.55,.85,n3(vP*6.+3.)));float up=smoothstep(.16,.42,vP.y),rm=smoothstep(1.56,1.72,length(vP.xz));diffuseColor.rgb*=mix(1.,.72+.56*fbm3(vP*vec3(9.,14.,9.)),uBake*rm);float leo=smoothstep(.6,.7,fbm3(vP*7.5+4.))*smoothstep(.35,.6,n3(vP*2.2+1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.016,.008),leo*up*rm*uBake*.86);float tiny=smoothstep(.78,.86,n3(vP*21.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.045,.015),tiny*up*rm*uBake*.6);float flour=smoothstep(.62,.8,fbm3(vP*11.+20.))*(1.-smoothstep(.05,.3,vP.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.82,.68),flour*.55*rm);float mk=uTex*uBake*max(smoothstep(.02,.16,vP.y),1.-rm);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uTop,mapUv(vP)).rgb*vec3(1.12,1.02,.92),mk);', fNormal: 'normal=normalize(mix(normal,mapNormal(vP),.5*mk));float pk=mix(.16,.34,uBake);normal=normalize(normal+pk*(vec3(n3(vP*26.),n3(vP*26.+17.),n3(vP*26.+41.))-.5)+pk*.8*(vec3(n3(vP*60.),n3(vP*60.+17.),n3(vP*60.+41.))-.5));' }), group);
  const sauceC = ['#93200A', '#5E0E04'];
  const sauce = mesh(disc(44, 120, (t, a) => { const e = .79 + (noise(Math.cos(a) * 3, Math.sin(a) * 3, 7) - .5) * .06, r = t * e; return { r: r * R, y: (.088 + .006 * Math.sin((r * 9 + a / TAU) * TAU) * smooth(0, .12, r) - smooth(.93, 1, t) * .03) * R }; }),
    tune(std({ color: C(sauceC[0]), roughness: .34 }), { uni: { ...u, uDark: { value: C(sauceC[1]) } }, fPars: 'uniform float uSauce;uniform vec3 uDark;',
      fColor: `float rr=length(vP.xz)/${R.toFixed(1)};float sp=(rr*9.+atan(vP.z,vP.x)/6.2832+.5)/8.6;if(sp+.03*n3(vP*7.)>uSauce)discard;diffuseColor.rgb=mix(diffuseColor.rgb,uDark,smoothstep(.4,.75,fbm3(vP*6.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.13,.03),.3*smoothstep(.62,.8,n3(vP*18.)));`, fNormal: grain('.34', '17.') }), group, null, false);
  const melted = mesh(disc(60, 150, (t, a) => {
    const r = t * .785, x = Math.cos(a) * r, z = Math.sin(a) * r;
    return { r: r * R, y: (.097 + .02 * fbm(x * 4.6 + 11, 2, z * 4.6) + .008 * fbm(x * 15, 5, z * 15) - smooth(.93, 1, t) * .04) * R };
  }), tune(std({ color: C('#E9B65E'), roughness: .3 }), { uni: u, fPars: 'uniform float uBake;' + MAP,
    fColor: 'diffuseColor.rgb*=.7+.6*fbm3(vP*6.);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uTop,mapUv(vP)).rgb*vec3(1.24,1.04,.74),uTex);', fRough: 'roughnessFactor=mix(.2,.5,smoothstep(.35,.65,fbm3(vec3(vP.x,1.,vP.z)*4.2)));', fNormal: 'normal=normalize(mix(normal,mapNormal(vP),.95*uTex));' }), group);
  const cheeseMat = tune(std({ color: C('#F3E3BF'), roughness: .42 }), { fColor: 'diffuseColor.rgb*=.86+.24*fbm3(vP*16.);', fNormal: grain('.4', '22.') });
  const chunks = new Drops(chunkGeo(3), cheeseMat, spread(72, 1.42, 4), .235, group);
  const sets = [];
  let pep = null, basil = null;
  const pepMat = tune(std({ color: C('#98200E'), roughness: .3 }), { uni: u, fPars: 'uniform float uBake,uTex;uniform sampler2D uPep;', fColor: `float pr=length(vP.xz)/.285;diffuseColor.rgb*=.78+.44*fbm3(vP*17.);
    float fat=smoothstep(.6,.72,fbm3(vP*vec3(30.,8.,30.)+6.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.27,.11),fat*.62);float sp=smoothstep(.8,.86,n3(vP*vec3(46.,10.,46.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.03,.01),sp*.7);
    float edge=smoothstep(.74+.1*(n3(vP*14.)-.5),1.,pr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.018,.008),edge*mix(.3,.88,uBake));diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uPep,vec2(vP.x,-vP.z)*1.56+.5).rgb*mix(1.15,mix(1.05,.3,edge),uBake),uTex);`,
    fRough: 'roughnessFactor=mix(.42,mix(.12,.45,smoothstep(.4,.62,fbm3(vP*9.+2.))),uBake);', fNormal: 'normal=normalize(normal+.3*(vec3(n3(vP*38.),n3(vP*38.+17.),n3(vP*38.+41.))-.5));' });
  {
    const r = rng(8), items = []; const ring = (n, d, o) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + o + (r() - .5) * .16; items.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * TAU, s: .98 + r() * .14, d: r(), tx: (r() - .5) * .16, tz: (r() - .5) * .16 }); } };
    ring(9, 1.2, .2); ring(5, .6, .5); ring(1, .04, 0); pep = new Drops(pepperoniGeo(), pepMat, items, .27, group); sets.push(pep);
  }
  const leafMat = tune(std({ color: C('#2A6320'), roughness: .5, side: THREE.DoubleSide }), { uni: u, fPars: 'uniform float uTex;uniform sampler2D uLeaf;', fColor: 'diffuseColor.rgb*=.7+.6*fbm3(vP*11.);float mv=1.-smoothstep(.0,.011,abs(vP.x));float sv=1.-smoothstep(.0,.16,abs(fract(vP.z*10.-abs(vP.x)*7.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.38,.1),max(mv*.75,sv*.3));diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uLeaf,vP.xz*vec2(1.237,1.267)+.5).rgb*1.1,uTex);', fNormal: 'float vn=sin((vP.z*10.-abs(vP.x)*7.)*6.2832);normal=normalize(normal+vec3(0.,0.,1.)*vn*.09+.2*(vec3(n3(vP*24.),n3(vP*24.+17.),n3(vP*24.+41.))-.5));' });
  { const it = spread(7, 1.15, 12, .3).map(o => ({ ...o, s: .72 + o.d * .28, tx: o.tx * 1.5, tz: o.tz * 1.5 })); basil = new Drops(leafGeo(), leafMat, it, .43, group); sets.push(basil); }
  return {
    group, ready: tex.ready,
    // s: ball, bake, sauce, cheese, pep, basil (0..1) and out (toppings flying away)
    set(s) {
      dough.morphTargetInfluences[0] = s.ball; u.uBake.value = s.bake; u.uSauce.value = s.sauce * 1.06; sauce.visible = s.sauce > 0 && s.ball < .02;
      melted.visible = s.bake > .01 && s.cheese > 0 && s.out <= 0; melted.position.y = lerp(-.1, 0, smooth(0, .8, s.bake));
      const melt = smooth(.1, .9, s.bake); cheeseMat.color.set('#F3E3BF').lerp(C('#E2A53C'), melt);
      chunks.set(s.cheese, s.out, lerp(1, .3, melt), lerp(1, 1.3, melt), s.out > 0 ? 0 : -.09 * smooth(.35, .95, s.bake)); chunks.m.visible &&= s.bake < .97 || s.out > 0;
      for (const d of sets) d.set(d === pep ? s.pep : s.basil, s.out, 1, 1, d === pep ? -.045 * s.bake * (s.out > 0 ? 0 : 1) : 0);
    },
  };
}

/* ---------- Fur: stacked shells that keep only the strands ---------- */
function fur(geo, { len = .12, density = 58, shells = small() ? 14 : 26, curl = .5, rough = .72 } = {}) {
  const g = new THREE.InstancedBufferGeometry(), n = geo.attributes.position.count; g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  if (!geo.attributes.furLen) g.setAttribute('furLen', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1));
  if (!geo.attributes.comb) g.setAttribute('comb', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 1 ? -1 : 0), 3));
  g.instanceCount = shells; g.setAttribute('shell', new THREE.InstancedBufferAttribute(new Float32Array(shells).map((_, i) => i / (shells - 1)), 1));
  const m = tune(std({ vertexColors: true, roughness: rough }), {
    vPars: 'attribute float shell;attribute float furLen;attribute vec3 comb;varying float vS;varying float vL;',
    vMain: `vS=shell;vL=furLen;float w=n3v(position*4.),w2=n3v(position*4.+9.);transformed+=objectNormal*shell*${len.toFixed(3)}*furLen*(.8+.4*w)+(comb+vec3(w-.5,w2-.5,0.)*.7)*pow(shell,1.6)*${(len * curl).toFixed(3)}*furLen;`,
    fPars: 'varying float vS;varying float vL;',
    fColor: `float tone=1.;if(vS>.001){if(vL<.03)discard;vec3 q=vP*${density.toFixed(1)};vec3 c=floor(q),f=fract(q)-.5;float best=0.;
      for(int i=0;i<2;i++){vec3 o=i==0?vec3(0.):sign(f);vec3 cc=c+o;vec3 j=(vec3(h31(cc),h31(cc+7.),h31(cc+13.))-.5)*.6;float d=length(q-cc-.5-j);float hgt=.5+.5*h31(cc+3.);float s=(1.-d*1.25)-vS/hgt*.7;if(s>best){best=s;tone=.86+.28*h31(cc+21.);}}
      if(best<=0.)discard;}
      float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));float wh=smoothstep(.45,.85,lum);diffuseColor.rgb*=mix(mix(.5,.98,wh),mix(1.1,1.34,wh),vS)*mix(tone,1.,wh*.6)*(.93+.14*n3(vP*5.));`,
  });
  const prev = m.onBeforeCompile; m.onBeforeCompile = s => { prev(s); s.vertexShader = s.vertexShader.replace('varying vec3 vP;', 'varying vec3 vP;\n' + GLSL + 'float n3v(vec3 p){return n3(p);}'); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
function paint(geo, fn) { // fn(v) -> [Color, furLength, combDirection?]
  const p = geo.attributes.position, col = [], len = [], comb = [], v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [c, l, k] = fn(v, i); col.push(c.r, c.g, c.b); len.push(l); if (k) comb.push(k.x, k.y, k.z); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('furLen', new THREE.Float32BufferAttribute(len, 1));
  if (comb.length) geo.setAttribute('comb', new THREE.Float32BufferAttribute(comb, 3));
  return geo;
}

/* ---------- Tino, the fox ---------- */
const FOX = { orange: C('#EE6A16'), light: C('#FF8A2E'), deep: C('#C24C0C'), white: C('#FFF8EE'), dark: C('#2E1A14'), lip: C('#3A1713') };
const EYE = V(.375, .17, .91).normalize(), RE = .3;
function headPoint(d) { // unit direction -> point on the head surface: round skull, puffy cheeks, small chin, short muzzle
  const ax = Math.abs(d.x), p = V(d.x * 1.02, d.y * (d.y > 0 ? 1.0 : .92), d.z * .9);
  p.x *= 1 - .36 * smooth(-.25, -1, d.y);
  const cheek = gauss(ax - .8, .06) * gauss(d.y + .24, .05) * smooth(-.5, .2, d.z); p.x += Math.sign(d.x) * cheek * .2; p.y -= cheek * .06;
  if (d.z > 0) { const mz = gauss(d.x, .1) * gauss(d.y + .22, .06); p.z += mz * .46; p.y += mz * .03; const puff = gauss(ax - .27, .02) * gauss(d.y + .27, .02); p.z += puff * .07; }
  return p;
}
const front = (x, y) => V(x, y, Math.sqrt(Math.max(.02, 1 - x * x - y * y)));
const MW = .43, lipTop = u => -.375 + .15 * u * u, lipLow = u => lipTop(u) - .3 * Math.pow(Math.max(0, 1 - u * u), .62);
const inMouth = d => { const u = d.x / MW; return d.z < .2 || Math.abs(u) >= 1 ? -1 : Math.min(lipTop(u) - d.y, d.y - lipLow(u)); };
function headGeometry(seg, open) {
  const g = new THREE.SphereGeometry(1, ...seg), p = g.attributes.position, dirs = [], f = V(0, -.28, .96).normalize(), q = V();
  for (let i = 0; i < p.count; i++) { // more vertices towards the face, where the detail is
    const d = V().fromBufferAttribute(p, i).normalize(), a = d.angleTo(f), b = a * (.42 + .58 * a / Math.PI); q.crossVectors(f, d); if (q.lengthSq() > 1e-8) d.copy(f).applyAxisAngle(q.normalize(), b); else if (a < 1) d.copy(f); dirs.push(d);
  }
  displace(g, (v, i) => {
    const d = dirs[i]; v.copy(headPoint(d));
    if (open && d.z > .2) { const m = smooth(-.012, .045, inMouth(d)); v.z -= m * .36; const u = clamp(Math.abs(d.x / MW)), low = smooth(lipTop(u) - .05, lipLow(u) - .02, d.y) * smooth(-1.05, -.7, d.y) * smooth(1.3, .6, Math.abs(d.x / MW)); v.y -= low * .05; }
  });
  { const n = g.attributes.normal, w = seg[0] + 1; for (let j = 0; j <= seg[1]; j++) { const a = j * w, b = a + seg[0], v = V().fromBufferAttribute(n, a).add(V().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } } // same normal on both sides of the seam
  const nose = headPoint(V(0, -.12, .99).normalize()), nn = g.attributes.normal, n = V();
  return paint(g, (v, i) => {
    const d = dirs[i], ax = Math.abs(d.x), mouth = open ? inMouth(d) : -1;
    const line = -.04 - .22 * smooth(0, .34, ax) + .3 * smooth(.42, .9, ax) + (fbm(d.x * 7, d.y * 7, 3) - .5) * .1;
    const white = smooth(line + .05, line - .05, d.y) * smooth(-.45, -.1, d.z);
    let c = FOX.orange.clone().lerp(FOX.light, gauss(d.x, .12) * smooth(.1, .7, d.y) * .6).lerp(FOX.deep, smooth(.3, -.7, d.z) * .5).lerp(FOX.white, white);
    if (mouth > -.012) c = FOX.lip.clone().lerp(C('#7A1A20'), smooth(.0, .05, mouth)).lerp(C('#3A080C'), smooth(.05, .16, mouth) * .6);
    const eye = d.distanceTo(V(Math.sign(d.x) * EYE.x, EYE.y, EYE.z)), mz = d.z > 0 ? gauss(d.x, .1) * gauss(d.y + .28, .1) : 0;
    let l = smooth(.24, .5, eye) * (1 - mz * .82) * (.7 + 1.5 * gauss(ax - .86, .05) * gauss(d.y + .2, .06)); if (open) l *= smooth(-.012, -.09, mouth); else if (d.z > 0) l *= 1 - .93 * gauss(d.y + .4, .004) * smooth(.4, .25, ax);
    n.fromBufferAttribute(nn, i); const k = v.clone().sub(nose).normalize(); k.addScaledVector(n, -k.dot(n)).multiplyScalar(1.5); k.y -= .25; // combed away from the nose
    return [c, mouth > -.012 ? 0 : Math.max(l, .06), k];
  });
}
function makeFox({ hat = false, harness = false } = {}) {
  const root = new THREE.Group(), head = new THREE.Group(); root.add(head);
  const seg = small() ? [76, 56] : [112, 84], opened = new THREE.Group(), closed = new THREE.Group(); head.add(opened, closed);
  opened.add(fur(headGeometry(seg, true), { len: .15, density: 62, curl: .75 })); closed.add(fur(headGeometry(seg, false), { len: .15, density: 62, curl: .75 }));
  // Tuft on the forehead
  for (const [x, r, s] of [[-.15, .6, .7], [-.07, .28, .95], [.01, .02, 1.1], [.09, -.26, .9], [.16, -.58, .68]]) { const t = paint(displace(new THREE.SphereGeometry(.13, 18, 14), v => { const k = 1 - (v.y / .13 + 1) * .32; v.set(v.x * .62 * k * k, v.y * 1.9 * s, v.z * .55 * k * k); }), () => [FOX.light, 1, V(0, 1.6, 0)]); const m = fur(t, { len: .07, density: 95 }); m.position.set(x, .98, .3); m.rotation.set(.5, 0, r); head.add(m); }

  const dark = std({ color: FOX.dark, roughness: .45 }), eyes = [], lids = [], brows = [], ears = [];
  const eyeMat = tune(std({ color: '#ffffff', roughness: .07 }), { fColor: `vec3 ed=normalize(vP);float ea=acos(clamp(ed.z,-1.,1.)),et=atan(ed.y,ed.x);float fib=.75+.5*n3(vec3(et*9.,ea*5.,2.));
    vec3 ir=mix(vec3(.22,.065,.012),vec3(.72,.30,.045),smoothstep(.2,-.55,ed.y/max(sin(ea),.05))*.8+.12)*fib;ir=mix(ir,vec3(.05,.014,.006),smoothstep(.6,.72,ea));ir=mix(vec3(.006,.004,.004),ir,smoothstep(.36,.4,ea));
    diffuseColor.rgb=mix(ir,vec3(.93,.92,.9)*mix(.72,1.,smoothstep(1.55,.9,ea)),smoothstep(.7,.735,ea));` });
  for (const s of [-1, 1]) {
    const c = headPoint(V(EYE.x * s, EYE.y, EYE.z)), e = new THREE.Group(); e.position.set(c.x, c.y, c.z - .17); e.rotation.y = s * .16; e.scale.set(1, 1.14, 1); head.add(e);
    const liner = mesh(new THREE.SphereGeometry(RE * 1.07, 32, 24), dark, e, [0, .012, -.045], false);
    const ball = mesh(new THREE.SphereGeometry(RE, 40, 30), eyeMat, e, null, false);
    const glint = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }); mesh(new THREE.SphereGeometry(.052, 14, 10).scale(1, 1, .4), glint, e, [-.075, .12, RE * .905], false); mesh(new THREE.SphereGeometry(.022, 10, 8).scale(1, 1, .4), glint, e, [.085, -.075, RE * .94], false);
    const lid = new THREE.Group(); e.add(lid); mesh(new THREE.SphereGeometry(RE * 1.06, 32, 16, 0, TAU, 0, Math.PI / 2), tune(std({ color: FOX.orange, roughness: .85, side: THREE.DoubleSide }), { fColor: `diffuseColor.rgb=mix(vec3(.03,.012,.008),diffuseColor.rgb*(.8+.3*n3(vP*40.)),smoothstep(.012,.03,vP.y));` }), lid, null, false);
    eyes.push(ball); lids.push(lid);
    // Thin arched eyebrow, thicker towards the nose
    const b = mesh(displace(new THREE.CapsuleGeometry(.046, .34, 8, 16).rotateZ(Math.PI / 2), v => { const t = v.x * s / .216; v.y *= 1 - .42 * smooth(-.4, 1, t); v.z *= .7; v.y -= t * t * .075; }), std({ color: '#4A2110', roughness: .8 }), head, null, false); b.position.copy(headPoint(V(.4 * s, .56, .74).normalize())).multiplyScalar(1.045); b.rotation.set(-.35, s * .35, 0); b.userData.y = b.position.y; brows.push(b);
    // Tall ears with a dark tip and a fluffy cream inside
    const ear = new THREE.Group(); ear.position.set(.6 * s, .68, -.08); ear.rotation.set(-.05, -s * .12, -s * .34); head.add(ear);
    const shape = (w, h, d) => displace(new THREE.SphereGeometry(1, 34, 30), v => { const t = (v.y + 1) / 2, k = Math.pow(1 - t * .95, .56) * 1.2 * (.82 + .3 * Math.sin(Math.PI * Math.min(1, t * 1.25))); v.set(v.x * w * k, (v.y + .55) * h, v.z * d * k); });
    const up = V(s * .25, .9, 0);
    ear.add(fur(paint(shape(.4, .72, .17), v => [FOX.orange.clone().lerp(FOX.dark, smooth(.56, .74, v.y + (fbm(v.x * 8, v.y * 8, 1) - .5) * .2)), .75, up]), { len: .09, density: 56 }));
    const inn = fur(paint(shape(.27, .6, .1), v => { const mid = gauss(v.x, .012) * smooth(.62, .05, v.y); return [FOX.white.clone().lerp(C('#C27A66'), mid * .85), .5 + .7 * smooth(.06, .2, Math.abs(v.x)), V(-Math.sign(v.x) * .5, .7, .3)]; }), { len: .09, density: 56 }); inn.position.set(0, .05, .13); ear.add(inn); ears.push(ear);
  }
  // Nose and mouth
  const tip = headPoint(V(0, -.15, .985).normalize());
  const nose = mesh(displace(new THREE.SphereGeometry(.14, 28, 22), v => { v.x *= 1.22 + v.y * 1.6; v.y *= .8; }), tune(std({ color: '#16100F', roughness: .28 }), { fNormal: grain('.12', '60.') }), head, [0, tip.y + .045, tip.z + .035], false);
  const on = (x, y, out = .012) => { const d = front(x, y).normalize(), p = headPoint(d); return p.addScaledVector(d, out); }, tube = (pts, r, m, to) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 8), m, to, null, false), lipM = std({ color: FOX.lip, roughness: .55 });
  tube([on(0, -.17, .03), on(0, -.27, .02), on(0, -.375, .012)], .013, lipM, head);
  const arc = (f, a, b, n, out) => Array.from({ length: n + 1 }, (_, i) => { const u = lerp(a, b, i / n); return on(u * MW, f(u), out); });
  tube(arc(lipTop, -1.12, 1.12, 24, .012), .019, lipM, opened); tube(arc(lipLow, -.985, .985, 30, .004).map((p, i) => { p.y -= .03 * Math.sin(i / 30 * Math.PI); return p; }), .017, lipM, opened);
  { // upper teeth, with two small fangs, and the tongue
    const pos = [], idx = [], n = 56; for (let i = 0; i <= n; i++) { const u = lerp(-.8, .8, i / n), h = .055 + .012 * Math.abs(Math.sin(u * 14)) + .055 * gauss(Math.abs(u) - .6, .0035), t = on(u * MW, lipTop(u) - .004, -.045); pos.push(t.x, t.y + .02, t.z, t.x, t.y - h * (1 - Math.pow(Math.abs(u) / .86, 6)), t.z - .012); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    mesh(build(pos, idx), std({ color: '#FFFDF5', roughness: .25, side: THREE.DoubleSide, emissive: '#FFF8EC', emissiveIntensity: .18 }), opened, null, false);
    const tg = mesh(displace(new THREE.SphereGeometry(1, 30, 22), v => { const c = gauss(v.x, .02); v.set(v.x * .2, v.y * .085 - c * .022 * (v.y > 0 ? 1 : 0), v.z * .2); }), tune(std({ color: '#E8655F', roughness: .38 }), { fNormal: grain('.12', '70.') }), opened, null, false); tg.position.copy(on(0, -.585, -.16)); tg.rotation.x = .5;
  }
  tube(arc(u => -.4 - .03 * u * u * 2, -.6, .6, 16, .03), .017, lipM, closed);

  // Body, tail and arms
  const body = new THREE.Group(); root.add(body);
  const bg = paint(displace(new THREE.SphereGeometry(1, 54, 40), v => { v.set(v.x * .74, v.y * 1.08, v.z * .7); v.x *= 1 - v.y * .2; }), v => { const w = smooth(.06, -.06, Math.abs(v.x) - .4 + (fbm(v.x * 5, v.y * 5, 1) - .5) * .2) * smooth(.1, .3, v.z); return [FOX.orange.clone().lerp(FOX.deep, smooth(.1, -.7, v.z) * .5).lerp(FOX.white, w), .8 + .7 * w]; });
  body.add(fur(bg, { len: .14, density: 46, curl: .9 }));
  const tail = new THREE.Group(); body.add(tail);
  const curve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(.12, .5, -.42), V(.42, 1.15, -.5), V(.75, 1.85, -.3), V(.85, 2.5, 0)]), along = V(.3, 1.1, .1);
  const tg = paint(displace(new THREE.CylinderGeometry(1, 1, 1, 30, 48, false), v => { const t = clamp(v.y + .5), r = .12 + .42 * Math.pow(Math.sin(Math.PI * clamp(t * .94 + .03)), .85) * (.5 + t * .62), c = curve.getPoint(t), a = Math.atan2(v.z, v.x), k = Math.hypot(v.x, v.z) * (t >= .999 ? .1 : r); v.set(c.x + Math.cos(a) * k, c.y + Math.sin(a) * k * .35, c.z + Math.sin(a) * k); }), v => { const w = smooth(1.66, 1.86, v.y + (fbm(v.x * 6, v.y * 3, v.z * 6) - .5) * .5); return [FOX.orange.clone().lerp(FOX.white, w), 1, along]; });
  tail.add(fur(tg, { len: .22, density: 42, curl: .9 }));
  const armGeo = (r0, r1, L, a, b, cut) => paint(new THREE.CylinderGeometry(r1, r0, L, 22, 14).translate(0, L / 2, 0), v => [a.clone().lerp(b, smooth(cut - .08, cut + .08, v.y / L + (fbm(v.x * 9, 2, v.z * 9) - .5) * .25)), .75, V(0, .9, 0)]);
  const L1 = .74, L2 = .78, arms = [];
  for (const s of [-1, 1]) {
    const up = fur(armGeo(.21, .165, L1, FOX.orange, FOX.orange, 2), { len: .08, density: 50 }), lo = fur(armGeo(.165, .15, L2, FOX.orange, FOX.dark, .34), { len: .07, density: 50 }), hand = new THREE.Group(), pm = FOX.dark;
    const elbow = fur(paint(new THREE.SphereGeometry(.172, 18, 14), () => [FOX.orange, .75]), { len: .08, density: 50 });
    const palm = fur(paint(new THREE.SphereGeometry(.21, 22, 18).scale(1, .92, .78), () => [pm, .5]), { len: .05, density: 55 }); hand.add(palm); const fingers = [];
    for (let i = 0; i < 4; i++) { const f = fur(paint(new THREE.CapsuleGeometry(.082, .07, 6, 14).translate(0, .08, 0), () => [pm, .4]), { len: .035, density: 60, shells: 9 }); const th = i === 3; f.position.set(th ? .165 : (i - 1) * .118, th ? .0 : .13 - Math.abs(i - 1) * .025, .03); f.rotation.z = th ? -1.1 : -(i - 1) * .16; hand.add(f); fingers.push(f); } // short, chubby paw
    root.add(up, lo, elbow, hand); arms.push({ s, up, lo, elbow, hand, fingers, sh: V(.56 * s, -.78, -.1), tgt: V(1.2 * s, -1.2, .8), bend: V(s * .8, -1, -.3) });
  }
  if (hat) {
    const h = new THREE.Group(); head.add(h); h.position.set(.03, .84, .02); h.rotation.set(-.12, 0, -.1); h.scale.setScalar(.74); const cloth = tune(std({ color: '#FFFDF8', roughness: .9, side: THREE.DoubleSide }), { fNormal: grain('.06', '40.') });
    mesh(new THREE.CylinderGeometry(.56, .54, .42, 48, 1, true), cloth, h, [0, .2, 0]);
    mesh(displace(new THREE.SphereGeometry(.76, 72, 40), v => { const a = Math.atan2(v.z, v.x), k = 1 + .075 * Math.sin(a * 9 + v.y * 2) * smooth(.75, .1, Math.abs(v.y)) + (fbm(v.x * 2, v.y * 2, v.z * 2) - .5) * .2; v.multiplyScalar(k); v.y *= .72; if (v.y < 0) { const q = lerp(1, .74, smooth(0, -.4, v.y)); v.x *= q; v.z *= q; } }), cloth, h, [0, .74, 0]);
    const sc = tune(std({ color: '#C4151F', roughness: .75 }), { fNormal: grain('.1', '30.') }), t = mesh(new THREE.TorusGeometry(.5, .13, 16, 56).rotateX(Math.PI / 2), sc, root, [0, -.93, -.02]); t.scale.set(1, .85, .9);
    for (const s of [-1, 1]) { const k = mesh(displace(new THREE.ConeGeometry(.16, .46, 16, 6), v => { v.z *= .4; }), sc, root, [s * .12, -1.2, .7]); k.rotation.set(-.35, 0, s * .35); } mesh(new THREE.SphereGeometry(.11, 18, 14), sc, root, [0, -.99, .6]);
  }
  let rope = null;
  if (harness) {
    const leather = std({ color: '#6B3A1E', roughness: .6 }), gold = std({ color: '#D9A441', metalness: .9, roughness: .28 });
    const b1 = mesh(new THREE.TorusGeometry(.8, .065, 10, 56), leather, body, [0, .3, 0]); b1.rotation.x = Math.PI / 2; b1.scale.set(1, .93, 1.6);
    rope = new THREE.Group(); root.add(rope); mesh(new THREE.TorusGeometry(.12, .035, 10, 26), gold, rope, [0, .1, 0]);
    mesh(new THREE.CylinderGeometry(.05, .05, 9, 12).translate(0, 4.7, 0), tune(std({ color: '#5E4630', roughness: .9 }), { fColor: 'float rs=fract(vP.y*5.+atan(vP.z,vP.x)/6.2832);diffuseColor.rgb*=.55+.75*smoothstep(.0,.5,rs)*smoothstep(1.,.6,rs)*2.;' }), rope);
  }

  const st = { lookX: 0, lookY: 0, lid: .1, lidLow: 0, brow: 0, smile: 1, wag: 1 }, dir = V(), mid = V(), ax = V(0, 1, 0);
  const place = (o, a, b) => { o.position.copy(a); dir.copy(b).sub(a).normalize(); o.quaternion.setFromUnitVectors(ax, dir); };
  return {
    root, head, body, tail, arms, rope, st, nose,
    pose(t) {
      eyes.forEach((e, i) => { e.rotation.set(-st.lookY * .42, st.lookX * .46 + (i ? -.13 : .13), 0); });
      const blink = Math.max(0, 1 - Math.abs(((t + 1.2) % 3.7) - .09) / .09), lid = Math.max(st.lid, blink);
      lids.forEach(l => { l.rotation.x = lerp(-1.3, 1.3, lid); });
      brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = -s * (.04 - st.brow * .42); b.position.y = b.userData.y + (st.brow > 0 ? -.05 : .06) * Math.abs(st.brow); });
      opened.visible = st.smile > .5; closed.visible = !opened.visible;
      ears.forEach((e, i) => { const tw = Math.max(0, Math.sin(t * 1.3 + i * 2.1) - .93) * 3; e.rotation.z = (i ? -1 : 1) * (.34 + tw * .4 + (st.earsBack || 0) * .6); });
      tail.rotation.z = Math.sin(t * 2.2 * st.wag) * .16 * st.wag;
      for (const a of arms) { // two-bone reach towards the target
        const d = a.tgt.clone().sub(a.sh), L = Math.min(d.length(), (L1 + L2) * .995); d.normalize(); const h = a.sh.clone().addScaledVector(d, L), c = (L1 * L1 + L * L - L2 * L2) / (2 * L), k = Math.sqrt(Math.max(0, L1 * L1 - c * c));
        mid.copy(a.bend).addScaledVector(d, -a.bend.dot(d)).normalize(); const el = a.sh.clone().addScaledVector(d, c).addScaledVector(mid, k);
        place(a.up, a.sh, el); place(a.lo, el, h); a.elbow.position.copy(el); a.hand.position.copy(h);
      }
    },
  };
}

/* ---------- Oven and box ---------- */
function makeOven() {
  const g = new THREE.Group(), r = rng(5), brick = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), n1 = 17, n2 = 21, m = tune(std({ vertexColors: false, roughness: .92 }), { fColor: 'diffuseColor.rgb*=.7+.55*n3(vP*7.);', fNormal: grain('.35', '14.') });
  const list = []; const arc = (n, rad, w, h, dz, z) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI; list.push({ p: V(Math.cos(a) * rad, Math.sin(a) * rad * .82, z), rz: a, s: [w, rad * Math.PI / n * .97, dz], c: r() }); } };
  arc(n1, 3.25, .85, 0, 1.2, 1.5); arc(n2, 4.0, .78, 0, .9, 1.4);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) list.push({ p: V(s * 3.65, -.32 - i * .52, 1.45), rz: 0, s: [1.7, .48, 1.05], c: r() });
  const im = new THREE.InstancedMesh(displace(brick, v => { const k = 1 - .05 * (Math.abs(v.x) > .4 && Math.abs(v.y) > .4 ? 1 : 0); v.multiplyScalar(k); v.y *= 1 + v.x * .24; }), m, list.length);
  list.forEach((b, i) => { im.setMatrixAt(i, M4.compose(b.p, Q.setFromEuler(E.set(0, 0, b.rz)), S3.set(...b.s))); im.setColorAt(i, C('#8E3B22').lerp(C(b.c > .6 ? '#B5653C' : '#5C2416'), b.c * .8)); }); g.add(im);
  const mortar = mesh(new THREE.TorusGeometry(3.66, .8, 8, 60, Math.PI), std({ color: '#1C0F0A', roughness: 1 }), g, [0, 0, 1.25], false); mortar.scale.set(1, .82, .5);
  const inside = new THREE.Mesh(new THREE.SphereGeometry(3.1, 40, 24, 0, TAU, 0, Math.PI / 2), tune(std({ color: '#5A2A18', roughness: 1, side: THREE.BackSide }), { fColor: 'vec3 bq=vec3(atan(vP.z,vP.x)*5.,vP.y*2.6,0.);bq.x+=.5*mod(floor(bq.y),2.);vec2 bf=abs(fract(bq.xy)-.5);diffuseColor.rgb*=.35+.75*(1.-smoothstep(.4,.48,max(bf.x,bf.y)))*(.7+.5*n3(vP*5.));' })); inside.scale.set(1, .84, 1.25); inside.position.z = -1.6; g.add(inside);
  const floor = mesh(new THREE.CylinderGeometry(4.6, 4.6, .3, 48), tune(std({ color: '#6A5648', roughness: .95 }), { fColor: 'diffuseColor.rgb*=.6+.6*fbm3(vP*3.);' }), g, [0, -.17, -.8], false);
  const uf = { uT: { value: 0 }, uK: { value: 1 } }, fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uf, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: GLSL + 'varying vec2 u;uniform float uT,uK;void main(){vec2 p=vec2(u.x*2.-1.,u.y);float n=fbm3(vec3(p.x*2.6,p.y*2.6-uT*1.9,uT*.5));float w=(1.-p.y)*.8+.05;float f=smoothstep(w,w*.15,abs(p.x+(n-.5)*.75*p.y*1.6));f*=smoothstep(1.,.25,p.y+(n-.5)*1.1)*smoothstep(0.,.08,p.y);vec3 c=mix(vec3(.9,.13,.01),vec3(1.,.62,.12),f);c=mix(c,vec3(1.,.93,.6),smoothstep(.65,1.,f*(1.2-p.y)));gl_FragColor=vec4(c*f*1.35*uK,f*uK);}' });
  for (const [x, z, w, h] of [[-1.9, -3, 2, 2.1], [1.95, -3.1, 1.9, 1.9], [-.65, -3.9, 2.3, 2.3], [.75, -3.8, 2.1, 2]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm); f.position.set(x, h / 2 - .1, z); g.add(f); }
  const logs = std({ color: '#2A1610', roughness: 1, emissive: '#B8330A', emissiveIntensity: .35 }); for (const [x, z, ry] of [[-1.9, -2.9, .5], [1.9, -3, -.4], [-.6, -3.7, .1], [.8, -3.6, -.15]]) { const l = mesh(new THREE.CylinderGeometry(.13, .15, 1.6, 10), logs, g, [x, .1, z], false); l.rotation.set(0, ry, Math.PI / 2); }
  const li = new THREE.PointLight('#FF7A22', 0, 14, 1.6); li.position.set(0, 1.7, -2.2); const l2 = new THREE.PointLight('#FF9A3C', 0, 12, 1.8); l2.position.set(0, 2.1, 1.2);
  return { g, lights: [li, l2], set(t, k) { uf.uT.value = t; uf.uK.value = k; const fl = .85 + .15 * Math.sin(t * 11) * Math.sin(t * 7.3); li.intensity = 95 * k * fl; l2.intensity = 15 * k * fl; } };
}
function lidTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#EBD699'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#8C0A12'; const q = 32;
  for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) if ((i + j) % 2 && (i < 2 || j < 2 || i > 29 || j > 29)) x.fillRect(i * q, j * q, q, q);
  // Fox face
  x.save(); x.translate(512, 372); const tri = (p, f) => { x.fillStyle = f; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  tri([[-190, -190], [-70, -110], [70, -110], [190, -190], [185, -10], [0, 170], [-185, -10]], '#C24A0E'); tri([[-185, -10], [-60, 30], [0, 170]], '#FBF3D0'); tri([[185, -10], [60, 30], [0, 170]], '#FBF3D0'); tri([[-160, -145], [-95, -98], [-150, -70]], '#1A100C'); tri([[160, -145], [95, -98], [150, -70]], '#1A100C');
  x.fillStyle = '#1A100C'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 70, -20, 15, 20, 0, 0, TAU); x.fill(); } x.beginPath(); x.ellipse(0, 150, 26, 20, 0, 0, TAU); x.fill(); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#8C0A12'; x.font = "700 190px 'Oleo Script', cursive"; x.fillText('Volpizza', 512, 735); x.fillStyle = '#1A100C'; x.font = "46px 'Anton', sans-serif"; x.fillText('CUIDADO: EL ZORRO YA PROBÓ UNA', 512, 850);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function makeBox() {
  const g = new THREE.Group(), W = 4.75, H = .62, kraft = tune(std({ color: '#C99B63', roughness: .92, side: THREE.DoubleSide }), { fColor: 'diffuseColor.rgb*=.86+.2*n3(vP*vec3(3.,60.,3.))+.08*n3(vP*30.);' }), out = std({ color: '#F4E7BE', roughness: .8 });
  mesh(new THREE.BoxGeometry(W, .05, W), kraft, g, [0, -.03, 0]);
  for (const [x, z, a, b] of [[0, W / 2, W, .05], [0, -W / 2, W, .05], [W / 2, 0, .05, W], [-W / 2, 0, .05, W]]) mesh(new THREE.BoxGeometry(a, H, b), [out, out, kraft, kraft, z > 0 ? out : kraft, z < 0 ? out : kraft], g, [x, H / 2 - .05, z]);
  const lid = new THREE.Group(); lid.position.set(0, H - .03, -W / 2); g.add(lid); const top = std({ map: lidTexture(), roughness: .85 });
  mesh(new THREE.BoxGeometry(W + .04, .05, W + .04), [out, out, top, kraft, out, out], lid, [0, 0, W / 2]); mesh(new THREE.BoxGeometry(W + .04, .34, .04), out, lid, [0, -.17, W + .02]);
  return { g, lid };
}

/* ---------- Scroll story ---------- */
// T runs 0..8: 0 cover, 1 dough, 2 sauce, 3 cheese, 4 pepperoni, 5 oven, 6 basil, 7-8 box
const CAM = [[[0, 1.95, 13.4], [0, 1.3, 0]], [[0, 4.4, 7.6], [0, .45, 0]], [[0, 7.4, 4.6], [0, .1, 0]], [[1.6, 4.2, 7], [0, .5, 0]], [[-2.4, 5.4, 5.8], [0, .2, 0]], [[0, 2.35, 8.6], [0, 1.15, -.4]], [[2.2, 4.2, 6], [0, .3, 0]], [[0, 5.4, 8.4], [0, .5, 0]], [[0, 5.2, 11.2], [0, 1.75, 0]]];
const BG = { light: C('#FBF6EA'), warm: C('#FBF3D0'), butter: C('#F5D183'), dark: C('#160B07') };
export function createStory(canvas, { onBackground = () => {} } = {}) {
  const renderer = makeRenderer(canvas, true), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 80); studio(renderer, scene);
  const key = new THREE.DirectionalLight('#FFF1DC', 2.7); key.position.set(-4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 5; scene.add(key);
  const rim = new THREE.DirectionalLight('#FFD2A0', 1.1); rim.position.set(5, 4, -6); scene.add(rim);
  const pizza = makePizza(), fox = makeFox({ hat: true }), oven = makeOven(), box = makeBox();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2, color: '#5A2A10' })); ground.receiveShadow = true; scene.add(ground, pizza.group, fox.root, oven.g, box.g, ...oven.lights); // lights stay in the scene: adding them later would recompile every material mid-scroll
  fox.root.scale.setScalar(.92); fox.tail.position.set(.35, -.7, -.5); fox.tail.rotation.y = -.4; fox.body.position.set(0, -1.75, -.15);
  let w = 0, h = 0; const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, a = V(), b = V(), bg = new THREE.Color();
  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === w && r.height === h)) return; w = r.width; h = r.height; renderer.setSize(w, h, false); }
  function render(T, time) {
    resize(); if (!w) return;
    const portrait = w / h < .95, i = Math.min(7, Math.floor(T)), f = smooth(i === 5 ? .6 : .05, .95, T - i); // the camera waits inside the oven
    ptr.sx = lerp(ptr.sx, ptr.x, .08); ptr.sy = lerp(ptr.sy, ptr.y, .08);
    a.set(...CAM[i][0]).lerp(b.set(...CAM[i + 1][0]), f); const look = V(...CAM[i][1]).lerp(b.set(...CAM[i + 1][1]), f);
    const far = portrait ? clamp(.8 / (w / h), 1, 2) * lerp(1.0, 1.02, smooth(0, 1, T)) : 1.08; a.sub(look).multiplyScalar(far).add(look); a.x += ptr.sx * .35; a.y -= ptr.sy * .2;
    cam.position.copy(a); cam.lookAt(look); cam.aspect = w / h;
    // Leave room for the text: left on wide screens, top on phones
    cam.setViewOffset(w, h, portrait ? 0 : -w * .17, portrait ? -h * lerp(.13, .12, smooth(0, 1, T)) : h * .01, w, h);
    const hero = 1 - smooth(.35, .95, T), inOven = smooth(4.85, 5.2, T) * (1 - smooth(5.82, 6.1, T));
    pizza.set({ ball: T < 1 ? smooth(.62, .98, T) : 1 - smooth(1.2, 1.72, T), bake: T < 1 ? 1 - smooth(.35, .62, T) : smooth(5.12, 5.48, T), sauce: T < 1 ? 1 - smooth(.42, .62, T) : smooth(1.95, 2.7, T), cheese: T < 1 ? 1 : clamp((T - 2.95) / .75), pep: T < 1 ? 1 : clamp((T - 3.95) / .7), basil: T < 1 ? 1 : clamp((T - 6.05) / .55), out: T < 1 ? smooth(.12, .62, T) : 0 });
    const g = pizza.group, toss = T < 1 ? 0 : Math.sin(clamp((T - 1.35) / .5) * Math.PI) * 1.3;
    g.rotation.set(hero * 1.18, 0, 0); g.rotateY(time * .1 * hero + T * .55 + (toss ? smooth(1.3, 1.9, T) * 5 : 0) * (T < 2 ? 1 : 0)); g.position.set(0, hero * -.12 + toss + (T >= .95 && T < 1.25 ? Math.abs(Math.cos((T - .95) / .3 * Math.PI * 1.5)) * (1.25 - T) * 2.2 : 0) + (T > 6.7 ? smooth(6.85, 7.05, T) * .03 : 0), hero * .5);
    // Fox: holds the pizza on the cover, comes back behind the box at the end
    const end = smooth(7.55, 7.9, T), show = T < 1.1 ? 1 - smooth(.3, .75, T) : end; fox.root.visible = show > .01;
    if (fox.root.visible) {
      const bob = Math.sin(time * 1.7) * .04, s = fox.st, e = T > 2;
      fox.root.position.set(0, (e ? lerp(-2.6, 2.15, show) : lerp(-2.8, 3.02, show)) + bob, e ? -2.75 : -1.05); fox.root.rotation.set(0, 0, 0);
      s.lookX = clamp(ptr.sx * 1.3 + Math.sin(time * .7) * .15, -1, 1); s.lookY = clamp(-ptr.sy * 1.1 - .12, -1, 1); fox.head.rotation.set(.1 + ptr.sy * .14, ptr.sx * .32, Math.sin(time * .9) * .05); s.brow = e ? -.35 : -.2; s.lid = .05; s.smile = 1;
      fox.arms.forEach(q => { q.sh.set(.6 * q.s, -.98, 0); q.tgt.set((e ? 1.15 : 1.3) * q.s, e ? -1.32 : -1.62 - bob, e ? .72 : 1.2); q.bend.set(q.s, .5, -.5); q.hand.rotation.set(e ? 1.2 : 1.05, 0, -q.s * .35); q.hand.scale.setScalar(1.12); q.fingers.forEach(k => { k.rotation.x = .65; }); });
      fox.pose(time);
    }
    oven.g.visible = inOven > .005; if (!oven.g.visible) oven.set(time, 0); else { oven.g.position.set(0, lerp(-7, 0, inOven), lerp(-3, 0, inOven)); oven.set(time, inOven); }
    key.intensity = lerp(2.7, 1.05, inOven); rim.intensity = lerp(1.1, .2, inOven); scene.environmentIntensity = lerp(.62, .2, inOven);
    const bi = smooth(6.7, 7.05, T); box.g.visible = bi > .01; box.g.position.set(0, lerp(-6, 0, bi), 0); box.lid.rotation.x = -lerp(1.95, 0, smooth(7.15, 7.6, T)); ground.visible = !oven.g.visible; ground.position.y = lerp(-.02, -.08, bi) - hero * 2.4; ground.material.opacity = .2 * (1 - hero);
    bg.copy(BG.light).lerp(BG.butter, smooth(.6, 1.1, T)).lerp(BG.warm, smooth(6.6, 7.2, T)).lerp(BG.dark, inOven); onBackground('#' + bg.getHexString(), inOven > .5);
    renderer.render(scene, cam);
  }
  renderer.compile(scene, cam); // everything is visible here, so the oven and the box are ready before they appear
  return { render, pointer(x, y) { ptr.x = x; ptr.y = y; }, renderer, ready: pizza.ready };
}

/* ---------- Cookie notice ---------- */
function cookieGeo() {
  const r = rng(77), P = [[0, 0], [.4, 0], [.5, .03], [.53, .075], [.49, .125], [.38, .15], [.2, .165], [0, .17]], base = C('#C67A32'), edge = C('#8F4C1A'), list = [];
  const d = revolve(P.length, 28, (t, a, i) => { let [q, y] = P[i]; const cx = Math.cos(a), cz = Math.sin(a), n = fbm(cx * q * 7 + 3, 1, cz * q * 7); q *= 1 + (noise(cx * 2.5, cz * 2.5, 9) - .5) * .12; if (y > .1) y += (n - .5) * .07; return { r: q, y, c: base.clone().lerp(edge, clamp(smooth(.36, .54, q) * .8 + (y < .03 ? .7 : 0) + (n - .5) * .7)) }; });
  list.push({ g: d, m: mat4(V()) });
  for (const [n, q0] of [[1, .04], [5, .22], [7, .39]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .7, q = q0 + (r() - .5) * .06, s = .055 + r() * .03; list.push({ g: displace(new THREE.SphereGeometry(s, 7, 5), v => { v.multiplyScalar(.85 + hash(v.x * 90, v.y * 90, v.z * 90) * .4); }), m: mat4(V(Math.cos(a) * q, .155 - smooth(.3, .5, q) * .02, Math.sin(a) * q), [r() * 3, r() * 3, 0], [1.15, .8, 1]), c: C('#3A190C') }); }
  const g = merge(list); g.translate(0, -.085, 0); g.rotateX(Math.PI / 2); return g; // faces the camera (+z)
}
export function createCookies(canvas) {
  const renderer = makeRenderer(canvas, true), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60); cam.position.z = 12; studio(renderer, scene);
  const key = new THREE.DirectionalLight('#FFF3E0', 2.8); key.position.set(-4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 24 }); key.shadow.bias = -.001; key.shadow.normalBias = .03; scene.add(key);
  const rim = new THREE.DirectionalLight('#FFC58A', 1.4); rim.position.set(5, 4, -5); scene.add(rim);
  const fox = makeFox({ harness: true }), root = fox.root; scene.add(root);
  fox.body.position.set(.78, .3, -1.35); fox.body.rotation.set(1.2, -.1, .42); fox.tail.position.set(.1, -.95, -.1); fox.tail.rotation.set(-1.25, 0, -.55); fox.rope.position.set(.42, 1.0, -.8);
  const cg = cookieGeo(), cm = tune(std({ vertexColors: true, roughness: .8 }), { fColor: 'diffuseColor.rgb*=.82+.36*n3(vP*22.);', fNormal: grain('.3', '26.') });
  const held = new THREE.Mesh(cg, cm); held.castShadow = true; held.scale.setScalar(1.25); held.position.set(-.1, -.42, .16); fox.arms[0].hand.add(held);
  // Glass of milk
  const glass = new THREE.Group(); fox.arms[1].hand.add(glass); glass.position.set(0, .25, .24); mesh(new THREE.CylinderGeometry(.27, .22, .72, 28), std({ color: '#FFFDF6', roughness: .35 }), glass, [0, -.02, 0], false); mesh(new THREE.CylinderGeometry(.31, .25, .95, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .28, roughness: .05, side: THREE.DoubleSide }), glass, null, false);
  const straw = std({ color: '#D21F2B', roughness: .4 }); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.05, .1, 0), V(.09, .85, 0), V(.16, .98, 0), V(.45, 1.05, 0)]), 30, .032, 10), straw, glass, null, false);
  // Heap: every cookie has a resting place and falls into it, bottom rows first
  const N = small() ? 190 : 300, items = [], q = rng(19), heap = new THREE.InstancedMesh(cg, cm, N); heap.castShadow = heap.receiveShadow = true; heap.frustumCulled = false; heap.visible = false; scene.add(heap);
  let w = 0, h = 0, L = null, mode = 'idle', t0 = 0, now = 0, hover = ''; const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  function layout() {
    const r = canvas.getBoundingClientRect(); if (!r.width || (r.width === w && r.height === h)) return; w = r.width; h = r.height; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const vh = 2 * 12 * Math.tan(15 * Math.PI / 180), vw = vh * cam.aspect, tall = cam.aspect < 1.05;
    L = tall ? { tall, vw, vh, fx: .1, fy: vh * .235, fs: clamp(vw / 5, .42, .82), hx: vw * .02, top: -vh * .14, half: vw * .95 } : { tall, vw, vh, fx: vw * .235, fy: vh * .1, fs: clamp(vw / 9.6, .7, 1.1), hx: vw * .27, top: -vh * .02, half: vw * .46 };
    const seed = rng(19), base = -vh / 2 - .3; items.length = 0; const prof = x => { const u = (x - L.hx) / L.half; return base + (L.top - base) * Math.exp(-u * u * 1.9); };
    for (let i = 0; i < N; i++) { const x = lerp(-vw / 2 + (tall ? 0 : vw * .2), vw / 2 + .5, seed()), t = Math.pow(seed(), .8), z = lerp(-1.1, 1.9, 1 - t) + seed() * .5, y = lerp(base, prof(x), t); items.push({ x, y: y - .1, z, rx: -.55 + (seed() - .5) * 1.3, ry: (x - L.hx) * .14 + (seed() - .5) * 1.3, rz: seed() * TAU, s: (tall ? .8 : 1.2) * (.95 + seed() * .3), sp: seed(), dx: (seed() - .5) * 1.5 }); }
    items.sort((m, n) => m.y - n.y);
  }
  const setMode = m => { mode = m; t0 = now; };
  function render(time) {
    now = time; layout(); if (!L) return; const e = time - t0, s = fox.st, [l, r] = fox.arms; ptr.sx = lerp(ptr.sx, ptr.x, .1); ptr.sy = lerp(ptr.sy, ptr.y, .1);
    const swing = Math.sin(time * 1.15) * .06; let x = L.fx, y = L.fy + Math.sin(time * 1.5) * .05, z = 0, rz = swing;
    const fall = mode === 'accept' ? clamp((e - .1) / 1.75) : 0;
    heap.visible = mode === 'accept'; held.visible = mode !== 'accept' || e < .5; glass.visible = false; fox.body.visible = true; fox.rope.visible = true;
    s.lookX = clamp(ptr.sx * 1.5, -1, 1); s.lookY = clamp(-ptr.sy * 1.3, -1, 1); s.brow = .15; s.lid = .14; s.smile = 1; s.wag = 1; s.earsBack = 0;
    fox.head.rotation.set(ptr.sy * .2, ptr.sx * .4 - .06, -swing * 1.5);
    l.sh.set(-.6, -.62, -.25); r.sh.set(.68, -.62, -.25); l.bend.set(-1, -.4, -.3); r.bend.set(1, -.7, -.2);
    l.tgt.set(-1.5 + Math.sin(time * 1.3) * .06, -.82 + Math.sin(time * 2.1) * .07, .75); l.hand.rotation.set(.1, 0, .25 + Math.sin(time * 2.1) * .1); r.tgt.set(.72, -1.5 + Math.sin(time * 1.7) * .05, .85); r.hand.rotation.set(.5, 0, 2.6); for (const k of [...l.fingers, ...r.fingers]) k.rotation.x = .25;
    if (mode === 'idle' && hover === 'accept') { s.brow = .8; s.lid = .32; r.tgt.set(1.35, -1.75 + Math.sin(time * 9) * .06, .9); r.hand.rotation.set(.3, 0, Math.PI - .4); l.tgt.y += Math.sin(time * 9) * .06; s.lookX = .5; s.lookY = -.8; s.wag = 2.2; }
    if ((mode === 'idle' && hover === 'reject') || mode === 'reject') { s.brow = -1; s.lid = .22; s.smile = 0; s.earsBack = 1; s.wag = .3; s.lookX = -.7; s.lookY = -.5; l.tgt.set(-.62, -1.12, 1.15); r.tgt.set(.3, -1.15, 1.2); r.hand.rotation.set(.4, 0, .5); fox.head.rotation.x += .16; fox.head.rotation.y = -.12 + Math.sin(time * 5) * .07; }
    if (mode === 'reject') y += Math.pow(clamp((e - .55) / .6), 2) * 7;
    if (mode === 'accept') {
      if (e < 1.7) { s.lid = .0; s.brow = -.8; s.lookY = .9; s.lookX = 0; l.tgt.set(-1.25, .75 + Math.sin(e * 24) * .18, .5); r.tgt.set(1.3, .8 + Math.sin(e * 21 + 1) * .18, .5); l.hand.rotation.set(0, 0, .3); r.hand.rotation.set(0, 0, -.3); rz += Math.sin(e * 17) * .07; y -= smooth(.7, 1.6, e) * (L.fy - L.top + 2.6 * L.fs); }
      else { // hidden, ears first, then eyes, then milk
        const ears = smooth(2.2, 2.7, e), eyes = smooth(3.1, 3.6, e), milk = smooth(4.9, 5.5, e), hx = L.hx - (L.tall ? 0 : .3); x = hx; z = -1.6; rz = 0; y = L.top + lerp(lerp(lerp(-2.4, -1.12, ears), -.05, eyes), .95, milk) * L.fs + (L.tall ? eyes * .2 : 0) + Math.sin(time * 1.6) * .03;
        fox.body.visible = false; fox.rope.visible = !L.tall; s.lookX = eyes < 1 ? 0 : milk > .2 ? .15 + ptr.sx : Math.sin(time * 1.6) * .9; s.lookY = milk > .2 ? .05 : .15; s.brow = milk > .5 ? .2 : -.5; s.lid = milk > .5 ? .1 : .05; s.smile = milk > .3 ? 1 : 0; fox.head.rotation.set(-.05, milk * -.1 + ptr.sx * .2, milk * .06);
        l.tgt.set(-.6, -2.2, 0); glass.visible = milk > .01; r.tgt.set(1.55, lerp(-1.7, -.12, milk) + Math.sin(time * 2) * .03, .55); r.bend.set(1, -1, 0); r.hand.rotation.set(0, 0, 0); r.fingers.forEach(k => { k.rotation.x = .1; });
      }
    }
    root.position.set(x, y, z); root.rotation.z = rz; root.scale.setScalar(L.fs); fox.pose(time);
    if (heap.visible) {
      items.forEach((it, i) => { const d = i / N * .78, t = clamp((fall - d) / .22), k = t * t, bounce = t >= 1 ? 0 : 0; P3.set(it.x + it.dx * (1 - k), it.y + (1 - k) * (L.vh + 1.5) + bounce, it.z + (1 - k) * it.sp * 2.4); E.set(it.rx + (1 - k) * 6 * it.sp, it.ry + (1 - k) * 4, it.rz); S3.setScalar(t > 0 ? it.s : 0); heap.setMatrixAt(i, M4.compose(P3, Q.setFromEuler(E), S3)); }); heap.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, cam);
  }
  return { render, setMode, hover(v) { hover = v; }, pointer(x, y) { ptr.x = x; ptr.y = y; }, dispose() { scene.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => m?.dispose()); }); renderer.dispose(); renderer.forceContextLoss(); } };
}

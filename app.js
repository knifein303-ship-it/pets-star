import * as T from "./three.module.min.js";
import { mergeGeometries } from "./merge.js";
const $ = (id) => document.getElementById(id),
  icon = (path) => '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const paw = icon(
  "M6 18 Q12 4 18 18 Q19 22 12 20 Q5 22 6 18 M4 9a2 2 0 1 0 .1 0 M9 4a2 2 0 1 0 .1 0 M15 4a2 2 0 1 0 .1 0 M20 9a2 2 0 1 0 .1 0",
);
$("home").innerHTML = icon(
  "M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5M12 9a3 3 0 1 0 .01 0",
);
let seed = 879;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const pi = Math.PI,
  V = T.Vector3,
  scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 30);
camera.position.z = 9;
const walkingCamera = new T.PerspectiveCamera(52, 1, 0.05, 8);
const haze = new T.FogExp2(0xffd9f3, 0.31);
const skyFocus = new T.Vector3(0, 1.254, 0);

const canvas = $("world"),
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const planet = new T.Group();
scene.add(planet, new T.HemisphereLight(0xfff8fc, 0xdbbafa, 1.58));
function sun(color, power, ...pos) {
  let l = new T.DirectionalLight(color, power);
  l.position.set(...pos);
  scene.add(l);
}
sun(0xffe2b2, 2.25, -4, 7, 3);
sun(0xffdbc1, 2, 2, 4, -4);
sun(0xa9bfff, 1.1, 4, -1, 1);
const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
const materials = new Map();
function mesh(g, geo, c, x, y, z) {
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 1 }));
  let m = new T.Mesh(geo, materials.get(c));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
const sphere = new T.SphereGeometry(1, 16, 12),
  box = new T.BoxGeometry(),
  rock = new T.DodecahedronGeometry(1, 0);
function shape(geo) {
  return (g, c, x, y, z, w, h = w, d = w) => {
    let m = mesh(g, geo, c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
}
const ball = shape(sphere),
  cube = shape(box),
  stone = shape(rock);
function cone(g, c, x, y, z, r, h, top = 0, n = 12) {
  return mesh(g, new T.CylinderGeometry(top, r, h, n), c, x, y, z);
}
const land = group(planet);
function at(g, a, b, depth = 1) {
  let obj = group(g);
  obj.position.setFromSphericalCoords(depth, pi / 2 - b, a);
  obj.rotation.order = "YXZ";
  obj.rotation.set(pi / 2 - b, a, 0);
  return obj;
}
const shell = mesh(land, new T.SphereGeometry(1, 100, 72), 0xc38dc9, 0, 0, 0);
const cream = 0xffecc4,
  rose = 0xf587bb,
  brown = 0x8b5150,
  wood = 0xad6860,
  gold = 0xffbd53,
  teal = 0x9082e2;

function tree(g, s, pink) {
  g.scale.setScalar(s);
  if (!pink) {
    for (let k = 0; k < 4; k++) {
      const h = 0.07 + rand() * 0.2;
      ball(
        g,
        [0x9792fb, 0xffacda, 0xb9e6fc, 0xffdf99][k],
        Math.sin(k * 4) * 0.04,
        h * 0.46,
        Math.cos(k * 4) * 0.04,
        0.034,
        h * 0.55,
        0.036,
      );
    }
    return;
  }
  cone(g, 0xc891b3, 0, 0.198, 0, 0.021, 0.42, 0.011);
  for (let j = 0; j < 13; j++) {
    const f = group(g, 0, 0.4, 0);
    f.rotation.y = j * 2.4;
    const vertices = [];
    const length = 0.22 + 0.13 * rand(),
      rise = 0.07 + 0.16 * rand();
    for (let i = 0; i < 28; i++) {
      const t = i / 28,
        x = length * t,
        y = rise * 3 * t - (rise * 3 + 0.092) * t * t;
      const width = 0.073 * Math.sin(t * pi) ** 0.64;
      for (const side of [-1, 1]) {
        vertices.push(
          x,
          y,
          0,
          x + 0.019,
          y + 0.002,
          0,
          x + 0.048,
          y - 0.046 - rand() * 0.026,
          side * width,
        );
      }
      vertices.push(
        x,
        y,
        0,
        x,
        y + 0.006,
        0,
        x + 0.018,
        rise * 3 * (t + 0.018 / length) -
          (rise * 3 + 0.092) * (t + 0.018 / length) ** 2,
        0,
      );
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    mesh(f, geo, [0xff8ace, 0xffbadd, 0xffdfca, 0xf697df][j % 4], 0, 0, 0);
  }
}
const houses = [];
function house(a, b, s, roof) {
  houses.push(new V().setFromSphericalCoords(1, pi / 2 - b, a));
  let g = at(land, a, b, 1.004);
  g.scale.setScalar(s);
  cone(g, cream, 0, 0.15, 0, 0.19, 0.3, 0.18, 24);
  cone(g, brown, 0, 0.04, 0, 0.2, 0.035, 0.2, 24);
  for (let i = 0; i < 3; i++)
    cone(
      g,
      roof,
      0,
      0.329 + i * 0.072,
      0,
      0.252 - i * 0.068,
      0.105,
      0.151 - i * 0.068,
      24,
    );
  for (let i = 0; i < 24; i++) {
    const angle = (i * pi) / 12;
    const scallop = group(g);
    scallop.rotation.y = angle;
    ball(
      scallop,
      i % 2 ? cream : 0xffd7ea,
      0,
      0.278,
      0.237,
      0.034,
      0.023,
      0.025,
    );
    ball(scallop, gold, 0, 0.256, 0.237, 0.009);
    if (i % 2 === 0) ball(scallop, cream, 0, 0.346, 0.174, 0.018, 0.012, 0.016);
  }
  ball(g, gold, 0, 0.545, 0, 0.025);
  cube(g, wood, 0.121, 0.42, -0.055, 0.062, 0.19, 0.065);
  cube(g, cream, 0.121, 0.516, -0.055, 0.079, 0.028, 0.08);
  for (let i = 0; i < 6; i++) {
    let f = group(g);
    f.rotation.y = (i * pi) / 3;
    if (i === 0) {
      cube(f, brown, 0, 0.104, 0.183, 0.104, 0.14, 0.027);
      ball(f, brown, 0, 0.17, 0.18, 0.052, 0.056, 0.017);
      ball(f, gold, 0.029, 0.109, 0.205, 0.009);
      cube(f, cream, 0, 0.044, 0.216, 0.151, 0.032, 0.065);
    } else {
      ball(f, wood, 0, 0.174, 0.178, 0.052, 0.06, 0.014);
      ball(f, 0xffca55, 0, 0.175, 0.188, 0.041, 0.05, 0.012);
      cube(f, brown, 0, 0.175, 0.2, 0.006, 0.1, 0.005);
      cube(f, brown, 0, 0.173, 0.2, 0.08, 0.006, 0.005);
    }
  }
}
house(-0.48, 0.64, 1.09, rose);
house(1.63, 0.22, 0.83, teal);
house(-1.75, 0.18, 0.79, 0x8666a4);
house(2.9, 0.62, 1, rose);
house(2, -0.47, 0.82, teal);
house(0.13, -1.43, 0.7, rose);
for (let i = 0; i < 85; i++) {
  let a = (i * 2 * pi) / 85,
    b = 0.18 * Math.sin(2 * a + 0.4) - 0.085;
  let g = at(land, a, b, 1.024);
  ball(g, 0xffc8d8, 0, 0, 0, 0.078, 0.016, 0.089);
  if (i % 3 === 0) stone(g, cream, 0, 0.016, 0, 0.04, 0.009, 0.024);
}
for (let i = 0; i < 62; i++) {
  let a = rand() * 6.28 - 3.14,
    b = Math.asin(rand() * 2 - 1);
  if (Math.abs(a) < 1.36 && b > -0.95 && b < 0.93) continue;
  tree(at(land, a, b), 0.43 + rand() * 0.52, i % 3 === 0);
}
for (let [a, b, s, f] of [
  [-1.08, 0.43, 0.91, 1],
  [-1.24, 0.26, 0.62],
  [0.75, 0.91, 0.91, 1],
  [0.61, 0.67, 0.7],
  [1.34, -0.24, 0.76, 1],
  [-0.89, -0.37, 0.6],
  [-1.2, -0.51, 0.91],
  [0.56, -0.68, 0.7],
  [0.77, -0.79, 0.82, 1],
  [-0.95, 1.04, 0.68, 1],
])
  tree(at(land, a, b), s, f);
let pond = at(land, -0.23, -0.68, 1.008);
ball(pond, cream, 0, 0, 0, 0.357, 0.056, 0.214);
ball(pond, 0x58cddb, 0, 0.019, 0, 0.327, 0.053, 0.191);
for (let i = 0; i < 8; i++)
  ball(
    pond,
    0xc6fcf6,
    (rand() - 0.5) * 0.36,
    0.072,
    (rand() - 0.5) * 0.17,
    0.034,
    0.003,
    0.006,
  );
for (let i = 0; i < 560; i++) {
  let a = rand() * 6.28 - 3.14,
    b = Math.asin(rand() * 2 - 1);
  if (
    Math.abs(b - 0.18 * Math.sin(2 * a + 0.4) + 0.085) < 0.115 ||
    (Math.abs(a + 0.23) < 0.43 && Math.abs(b + 0.68) < 0.24)
  )
    continue;
  let g = at(land, a, b, 1.027);
  if (i % 5 === 0) {
    stone(g, 0x8682da, 0, 0, 0, 0.056, 0.066, 0.058);
    stone(g, 0x84dccc, 0.043, 0, 0.024, 0.04);
  } else {
    let c = [cream, 0xffb25c, 0xff91a2][i % 3];
    for (let j = 0; j < 3; j++)
      stone(g, c, rand() * 0.038, 0.013 + rand() * 0.02, rand() * 0.04, 0.012);
  }
}
function batch(parent) {
  parent.updateMatrixWorld(true);
  let parts = [];
  parent.traverse((m) => {
    if (!m.isMesh) return;
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.deleteAttribute("uv");
    geo.applyMatrix4(m.matrixWorld);
    let colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3)
      m.material.color.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geo);
  });
  parent.clear();
  parent.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.49,
      }),
    ),
  );
}

// Ferris wheel and pearl lights
const fair = at(land, -0.23, 1.25);
fair.rotation.x = -0.48;
for (const side of [-1, 1])
  cube(fair, cream, 0.069 * side, 0.135, 0, 0.025, 0.34, 0.025).rotation.z =
    0.45 * side;
function ring(parent, r, t, y, color) {
  let m = mesh(parent, new T.TorusGeometry(r, t, 8, 64), color, 0, y, 0);
  return m;
}
const wheel = group(fair, 0, 0.29, 0.03);
ring(wheel, 0.23, 0.01, 0, 0xff97c7);
ring(wheel, 0.19, 0.006, 0, cream);
ball(wheel, gold, 0, 0, 0, 0.042);
for (let i = 0; i < 12; i++) {
  let spoke = group(wheel);
  spoke.rotation.z = (i * pi) / 6;
  cube(spoke, cream, 0, 0.115, 0, 0.006, 0.23, 0.006);
  ball(spoke, i % 2 ? 0xff9ccd : 0x9aeaff, 0, 0.23, 0, 0.041, 0.046, 0.04);
  ball(spoke, cream, 0, 0.234, 0.026, 0.029);
}
for (let i = 0; i < 90; i++) {
  let a = (i * pi) / 45;
  ball(
    at(land, a, 0.18 * Math.sin(2 * a + 0.4) + 0.004, 1.047),
    0xfff0af,
    0,
    0,
    0,
    0.009,
  );
}

tree(at(land, -0.032, 0.5), 1.15, true);
tree(at(land, 1.23, 0.72), 1.12, true);
batch(land);
// Build the ride at the origin so its geometry can be merged once and rotated as a unit.
const carousel = new T.Group();
const ivory = 0xfff3db,
  brass = 0xf8c679,
  petal = 0xff87c1;
cone(carousel, brass, 0, 0.052, 0, 0.284, 0.036, 0.284, 56);
cone(carousel, ivory, 0, 0.076, 0, 0.28, 0.016, 0.28, 56);
cone(carousel, petal, 0, 0.22, 0, 0.07, 0.3, 0.05, 24);
cone(carousel, ivory, 0, 0.354, 0, 0.308, 0.052, 0.315, 56);
for (let i = 0; i < 20; i++) {
  const part = group(carousel);
  part.rotation.y = (i * pi) / 10;
  const tent = new T.LatheGeometry(
    [
      new T.Vector2(0.314, 0.38),
      new T.Vector2(0.21, 0.417),
      new T.Vector2(0.097, 0.487),
      new T.Vector2(0.017, 0.59),
    ],
    4,
    -pi / 20,
    pi / 10,
  );
  mesh(part, tent, i % 2 ? 0xff95cb : 0xffe5f0, 0, 0, 0);
  ball(part, brass, 0, 0.358, 0.311, 0.054, 0.051, 0.014);
  ball(part, ivory, 0, 0.359, 0.322, 0.048, 0.045, 0.013);
  ball(part, i % 2 ? petal : 0xaaa0fa, 0, 0.36, 0.335, 0.023, 0.029, 0.006);
  ball(part, 0xfff898, 0, 0.36, 0.341, 0.009);
  ball(part, brass, 0, 0.308, 0.315, 0.008);
  ball(part, 0xffefa1, 0, 0.057, 0.285, 0.009);
  if (i % 2 === 0) {
    cone(part, brass, 0, 0.205, 0.209, 0.005, 0.265, 0.005);
    const horse = group(part, 0, 0.18 + Math.sin(i * 2) * 0.029, 0.209);
    const coat = i % 4 ? 0xfff5ea : 0xb5f0ff;
    ball(horse, coat, 0, 0, 0, 0.047, 0.022, 0.019);
    ball(horse, coat, 0.031, 0.025, 0, 0.017, 0.036, 0.016).rotation.z = -0.34;
    ball(horse, coat, 0.052, 0.052, 0, 0.025, 0.014, 0.015).rotation.z = -0.4;
    ball(horse, brown, 0.048, 0.056, 0.014, 0.003);
    ball(horse, petal, 0.021, 0.035, 0, 0.011, 0.026, 0.015).rotation.z = -0.39;
    ball(horse, petal, -0.052, -0.009, 0, 0.012, 0.033, 0.01).rotation.z = -0.8;
    ball(horse, petal, -0.009, 0.017, 0, 0.02, 0.01, 0.022);
    for (let side of [-1, 1])
      ball(
        horse,
        coat,
        0.034 * side,
        -0.023,
        0,
        0.008,
        0.03,
        0.008,
      ).rotation.z = side * 0.6;
  }
}
ball(carousel, brass, 0, 0.608, 0, 0.034);
batch(carousel);
const plaza = at(planet, 0.9, 0.32, 1.025);
plaza.add(carousel);
// Fade scenery that moves between the follow camera and the traveller.
const walkUniform = { value: 0 };
for (const obj of [land, carousel]) {
  obj.children[0].material.onBeforeCompile = (shader) => {
    shader.uniforms.onFoot = walkUniform;
    shader.vertexShader =
      "varying vec3 place;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n place=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      "uniform float onFoot;varying vec3 place;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
      if(onFoot>0.5 && place.z>0.12 && place.y>1.07){
        float fade=smoothstep(.12,.28,place.z)*(1.-smoothstep(.19,.45,abs(place.x)));
        if(fade>fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.56984))))discard;
      }`,
      );
  };
}
const floats = [];
for (let i = 0; i < 6; i++) {
  const chair = new T.Group();
  cube(chair, 0xffb1bf, 0, 0, 0, 0.126, 0.018, 0.118);
  for (let side of [-1, 1]) {
    cube(chair, brass, 0.05 * side, -0.053, 0.046, 0.009, 0.111, 0.009);
    cube(chair, brass, 0.05 * side, 0.005, -0.046, 0.009, 0.227, 0.009);
  }
  cube(chair, 0xffdad6, 0, 0.097, -0.046, 0.129, 0.052, 0.014);
  ball(chair, 0x94c2ff, 0, 0.018, 0, 0.061, 0.018, 0.052);
  batch(chair);
  const loc =
    i === 2
      ? at(planet, 0.36, 0.81, 1.83)
      : at(planet, -1.52 + i * 1.13, -0.3 - 0.38 * Math.cos(i * 2), 1.48);
  loc.add(chair);
  floats.push(chair);
}

// Color the meadow in flowing patches, with pale tips on each blade.
const vertices = [],
  colors = [];
const fields = [0x8997ee, 0xff90c9, 0x79cde6, 0xd699e4].map(
  (c) => new T.Color(c),
);
function meadowColor(n) {
  const mix =
    1.5 +
    Math.sin(n.y * 13 + n.x * 5 + Math.sin(n.z * 9) * 1.5) +
    0.49 * Math.cos(n.x * 12 + n.z * 4);
  const k = Math.floor(mix);
  return fields[k].clone().lerp(fields[k + 1], mix - k);
}
const turf = new T.SphereGeometry(1.011, 120, 84);
const turfColors = [];
for (let i = 0; i < turf.attributes.position.count; i++) {
  const point = new V()
    .fromBufferAttribute(turf.attributes.position, i)
    .normalize();
  turfColors.push(...meadowColor(point).multiplyScalar(0.72).toArray());
}
turf.setAttribute("color", new T.Float32BufferAttribute(turfColors, 3));
planet.add(new T.Mesh(turf, new T.MeshBasicMaterial({ vertexColors: true })));
for (let i = 0; i < 87000; i++) {
  const a = rand() * 2 * pi - pi,
    b = Math.asin(2 * rand() - 1);
  const n = new V().setFromSphericalCoords(1, pi / 2 - b, a);
  const path = Math.abs(b - 0.18 * Math.sin(2 * a + 0.4) + 0.085) < 0.081;
  const h = path ? 0.026 : 0.041 + 0.036 * rand();
  const base = n.clone().multiplyScalar(0.997);
  const tip = n.clone().multiplyScalar(1 + h);
  tip.x += 0.012 * Math.cos(n.z * 20);
  const edge = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5)
    .cross(n)
    .normalize()
    .multiplyScalar(0.006);
  const c = meadowColor(n).multiplyScalar(0.68 + rand() * 0.42);
  vertices.push(
    ...base.clone().sub(edge).toArray(),
    ...base.add(edge).toArray(),
    ...tip.toArray(),
  );
  colors.push(
    ...c.toArray(),
    ...c.toArray(),
    ...c.lerp(new T.Color(0xffe5fe), 0.45).toArray(),
  );
}
const meadowGeo = new T.BufferGeometry();
meadowGeo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
meadowGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
const grass = new T.Mesh(
  meadowGeo,
  new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
);
planet.add(grass);
const env = new T.TextureLoader().load("./dusk.png");
env.mapping = T.EquirectangularReflectionMapping;
env.colorSpace = T.SRGBColorSpace;
const chrome = new T.MeshPhysicalMaterial({
  envMap: env,
  metalness: 0.8,
  roughness: 0.105,
  envMapIntensity: 1.65,
  iridescence: 1,
  clearcoat: 1,
});
const pearls = [];
for (let i = 0; i < 36; i++) {
  const g = at(
    planet,
    rand() * pi * 2,
    Math.asin(rand() * 2 - 1),
    1.12 + rand() * 0.37,
  );
  const pearl = ball(g, cream, 0, 0, 0, 0.022 + rand() * 0.056);
  pearl.material = chrome;
  pearls.push(pearl);
}
const gleam = document.createElement("canvas");
gleam.width = gleam.height = 64;
const light = gleam.getContext("2d"),
  falloff = light.createRadialGradient(32, 32, 0, 32, 32, 32);
falloff.addColorStop(0, "#fff");
falloff.addColorStop(0.1, "#fff9da");
falloff.addColorStop(0.3, "#ffddb96a");
falloff.addColorStop(1, "#ffa0e600");
light.fillStyle = falloff;
light.fillRect(0, 0, 64, 64);
const lamp = new T.SpriteMaterial({
  map: new T.CanvasTexture(gleam),
  blending: T.AdditiveBlending,
  opacity: 0.71,
  depthWrite: false,
});
function glow(parent, x, y, z, size) {
  const sprite = new T.Sprite(lamp);
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
}
glow(carousel, 0, 0.632, 0, 0.26);
for (let i = 0; i < 20; i++) {
  const a = (i * pi) / 10;
  glow(carousel, 0.353 * Math.sin(a), 0.36, 0.353 * Math.cos(a), 0.13);
}
const sparks = new T.BufferGeometry();
const dots = [];
for (let i = 0; i < 430; i++)
  dots.push(
    ...new V()
      .setFromSphericalCoords(
        1.06 + rand() ** 4 * 0.46,
        Math.acos(2 * rand() - 1),
        rand() * pi * 2,
      )
      .toArray(),
  );
sparks.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
const dust = new T.Points(
  sparks,
  new T.PointsMaterial({
    sizeAttenuation: false,
    map: new T.CanvasTexture(gleam),
    size: 9,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
planet.add(dust);

const worlds = [
  {
    name: "绮梦乐园",
    color: "#ffadd9",
    tag: "木马转了一圈，粉色的草地还留着几个小爪印。",
    fog: 0xffd9f3,
  },
  {
    name: "萤火森林",
    color: "#89f7be",
    tag: "沿着蘑菇灯往前走，萤火虫在树下等你。",
    fog: 0x93e3d1,
  },
  {
    name: "极光雪境",
    color: "#92dfff",
    tag: "雪松悄悄抖落细雪，极光在冰晶上打了个结。",
    fog: 0xccedff,
  },
  {
    name: "浮鲸海湾",
    color: "#7eeeff",
    tag: "一头小鲸鱼游过屋顶，灯塔亮了起来。",
    fog: 0x8bdafb,
  },
  {
    name: "云上花田",
    color: "#ffce78",
    tag: "风车送来一阵花香，气球正慢慢升上云端。",
    fog: 0xffdbb9,
  },
];
const park = new T.Group();
park.add(...planet.children.filter((c) => c !== dust));
planet.add(park);
const sets = [{ root: park, houses: [...houses], motion: [] }];
const mineral = shape(new T.IcosahedronGeometry(1, 0));
const orb = shape(new T.SphereGeometry(1, 10, 7));
function makeWorld(k) {
  const root = new T.Group(),
    landscape = new T.Group(),
    homes = [],
    motion = [];
  const palette = [
    [],
    [0x194865, 0x217f78, 0x6ac794, 0xbfee88],
    [0x71aeec, 0x9acff1, 0xd2e9ff, 0xfffaff],
    [0x1746aa, 0x108dc2, 0x51d9dc, 0xb2fbf1],
    [0xf08e44, 0xffc044, 0xfada71, 0xfdf8af],
  ][k];
  const swatch = palette.map((c) => new T.Color(c));
  const surface = new T.SphereGeometry(1.035, 112, 80);
  const data = [],
    pos = surface.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const n = new V().fromBufferAttribute(pos, j).normalize();
    const u = n.x,
      v = n.y,
      w = n.z;
    let phase =
      1.45 +
      0.82 * Math.sin(v * 8 + u * 3 + Math.cos(6 * w)) +
      0.44 * Math.sin(u * 9 + w * 7 + v * 4) +
      0.15 * Math.sin(v * 23 + w * 13);
    let height = 0.009 * Math.sin(u * 7 + w * 6) * Math.cos(8 * v);
    if (k === 3) {
      phase =
        1.35 +
        0.8 * Math.sin(v * 11 + u * 5 + Math.sin(w * 6)) +
        0.45 * Math.cos(15 * w + v * 12) +
        0.25 * Math.sin(95 * v + 12 * u);
      height = 0.006 * Math.cos(v * 95 + u * 12);
    }
    phase = T.MathUtils.clamp(phase, 0, 2.999);
    const f = Math.floor(phase),
      col = swatch[f].clone().lerp(swatch[f + 1], phase - f);
    data.push(...col.multiplyScalar(0.82 + 0.13 * rand()).toArray());
    n.multiplyScalar(1.036 + height);
    pos.setXYZ(j, n.x, n.y, n.z);
  }
  surface.setAttribute("color", new T.Float32BufferAttribute(data, 3));
  surface.computeVertexNormals();
  root.add(
    new T.Mesh(
      surface,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: k === 3 ? 0.24 : 0.8,
      }),
    ),
  );
  function fir(g, h) {
    cone(g, wood, 0, 0.09 * h, 0, 0.034 * h, 0.18 * h, 0.026 * h, 7);
    for (let i = 0; i < 3; i++) {
      const r = (0.15 - i * 0.026) * h,
        y = (0.195 + i * 0.103) * h;
      cone(g, k === 2 ? 0x4179a7 : 0x1c8878, 0, y, 0, r, 0.27 * h, 0, 10);
      cone(
        g,
        k === 2 ? 0xecfcff : 0x8bdf79,
        0,
        y + 0.037 * h,
        0,
        r * 0.9,
        0.222 * h,
        0,
        10,
      );
    }
  }
  function mushroom(g, h, c) {
    g.scale.setScalar(h);
    cone(g, 0xffe2af, 0, 0.13, 0, 0.066, 0.26, 0.048, 16);
    orb(g, cream, 0, 0.228, 0, 0.163, 0.047, 0.163);
    orb(g, c, 0, 0.257, 0, 0.178, 0.135, 0.178);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        r = i % 2 ? 0.139 : 0.085;
      orb(
        g,
        0xffefcb,
        r * Math.cos(a),
        i % 2 ? 0.333 : 0.37,
        r * Math.sin(a),
        0.021,
        0.014,
        0.021,
      );
    }
  }
  function ice(g, h) {
    for (let i = -1; i <= 1; i++) {
      const t = group(g, i * 0.042 * h, 0, 0);
      t.rotation.z = -i * 0.38;
      const z = h * (i === 0 ? 1 : 0.62);
      cone(
        t,
        i === 0 ? 0x78e6ff : 0xc7bafa,
        0,
        z * 0.145,
        0,
        0.051 * z,
        z * 0.29,
        0.067 * z,
        5,
      );
      cone(t, 0xeaffff, 0, z * 0.34, 0, 0.067 * z, z * 0.103, 0, 5);
    }
  }
  function coral(g, h) {
    g.scale.setScalar(h);
    for (let i = -1; i <= 1; i++) {
      const t = group(g, i * 0.04, 0, 0);
      t.rotation.z = -i * 0.36;
      const y = i === 0 ? 0.17 : 0.12;
      orb(t, 0xff887d, 0, y, 0, 0.03, y, 0.03);
      orb(t, 0xffbaa4, 0.026, y * 1.29, 0, 0.021, 0.068, 0.019).rotation.z =
        -0.63;
      orb(t, 0xffd392, 0, y * 2, 0, 0.027);
    }
  }
  function daisy(g, h, c) {
    g.scale.setScalar(h);
    cone(g, 0x85a458, 0, 0.086, 0, 0.009, 0.17, 0.009, 6);
    const head = group(g, 0, 0.16, 0);
    head.rotation.x = -0.34;
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      orb(
        head,
        c,
        0.062 * Math.sin(a),
        0.062 * Math.cos(a),
        0,
        0.029,
        0.05,
        0.019,
      ).rotation.z = -a;
    }
    orb(head, 0xff9528, 0, 0, 0.013, 0.046, 0.046, 0.032);
    orb(g, 0x92c257, 0.024, 0.068, 0, 0.045, 0.015, 0.018).rotation.z = 0.53;
  }
  function home(a, b, size) {
    homes.push(new V().setFromSphericalCoords(1, pi / 2 - b, a));
    const g = at(landscape, a, b, 1.022);
    g.scale.setScalar(size);
    const wall = [0, 0xffda9b, 0x92b3f9, 0xffeee3, 0xfff0bd][k],
      roof = [0, 0xf16a59, 0x5966bf, 0xf04e5a, 0xd95c3e][k];
    cone(g, wall, 0, 0.159, 0, 0.2, 0.32, 0.171, 24);
    cone(g, cream, 0, 0.04, 0, 0.222, 0.052, 0.217, 24);
    for (let i = 0; i < 8; i++) {
      const f = group(g);
      f.rotation.y = (i * pi) / 4;
      if (i === 0) {
        cube(f, 0x854855, 0, 0.11, 0.19, 0.094, 0.145, 0.027);
        orb(f, 0x854855, 0, 0.18, 0.19, 0.047, 0.05, 0.015);
        orb(f, gold, 0.031, 0.129, 0.206, 0.01);
      } else {
        orb(f, 0x654369, 0, 0.172, 0.183, 0.046, 0.061, 0.015);
        orb(f, 0xffdf77, 0, 0.172, 0.192, 0.037, 0.05, 0.012);
        cube(f, cream, 0, 0.172, 0.201, 0.007, 0.101, 0.008);
        cube(f, cream, 0, 0.172, 0.201, 0.075, 0.007, 0.008);
      }
    }
    if (k === 1) {
      const hat = group(g, 0, -0.043, 0);
      mushroom(hat, 1.55, roof);
    } else if (k === 3) {
      for (let i = 0; i < 3; i++)
        cone(
          g,
          i % 2 ? cream : roof,
          0,
          0.362 + i * 0.097,
          0,
          0.163 - i * 0.022,
          0.1,
          0.142 - i * 0.022,
          24,
        );
      cone(g, 0x324783, 0, 0.626, 0, 0.15, 0.034, 0.15, 24);
      cone(g, 0xffef9e, 0, 0.705, 0, 0.097, 0.137, 0.097, 16);
      for (let j = 0; j < 8; j++)
        cube(
          g,
          0x524274,
          Math.sin((j * pi) / 4) * 0.1,
          0.705,
          Math.cos((j * pi) / 4) * 0.1,
          0.012,
          0.15,
          0.012,
        );
      cone(g, roof, 0, 0.811, 0, 0.142, 0.109, 0.018, 20);
      orb(g, gold, 0, 0.88, 0, 0.026);
    } else {
      cone(g, roof, 0, 0.454, 0, 0.252, 0.33, 0.022, 24);
      if (k === 2) {
        cone(g, 0xfcfaff, 0, 0.49, 0, 0.228, 0.29, 0.015, 24);
        for (let i = 0; i < 18; i++)
          orb(
            g,
            0xf3faff,
            Math.cos(i * 0.349) * 0.21,
            0.344,
            Math.sin(i * 0.349) * 0.21,
            0.04,
            0.049,
            0.04,
          );
        cube(g, 0x8399df, 0.108, 0.53, 0, 0.054, 0.227, 0.052);
        cube(g, cream, 0.108, 0.647, 0, 0.076, 0.027, 0.07);
      } else {
        const blades = new T.Group();
        for (let i = 0; i < 4; i++) {
          const b = group(blades);
          b.rotation.z = (i * pi) / 2;
          cube(b, wood, 0, 0.137, 0, 0.018, 0.274, 0.02);
          cube(b, cream, 0.029, 0.176, 0, 0.066, 0.207, 0.015);
          cube(b, roof, 0.029, 0.259, 0.006, 0.066, 0.024, 0.015);
        }
        orb(blades, 0xffb544, 0, 0, 0.025, 0.046);
        batch(blades);
        g.add(blades);
        blades.position.set(0, 0.346, 0.258);
        motion.push([blades, "mill"]);
      }
      orb(g, gold, 0, 0.628, 0, 0.034);
    }
  }
  home(-0.49, 0.56, 1);
  home(1.86, 0.1, 0.84);
  home(-2.37, -0.47, 0.88);
  home(0.51, -1.06, 0.72);
  const far = (a, b) => {
    const p = new V().setFromSphericalCoords(1, pi / 2 - b, a);
    return homes.every((v) => v.distanceTo(p) > 0.32);
  };
  for (let i = 0; i < 70; i++) {
    const a = rand() * pi * 2 - pi,
      b = Math.asin(rand() * 2 - 1);
    if (!far(a, b) || (Math.abs(a) < 1.18 && Math.abs(b) < 0.85)) continue;
    const g = at(landscape, a, b, 1.024),
      h = 0.42 + 0.65 * rand();
    if (k === 1)
      i % 3
        ? mushroom(g, h, [0xff7366, 0xffb442, 0xaa84ef, 0xe77fac][i % 4])
        : fir(g, h);
    if (k === 2) i % 4 ? fir(g, h) : ice(g, h);
    if (k === 3) coral(g, h);
    if (k === 4) daisy(g, h, [0xfff6df, 0xff7f6b, 0xffb52a][i % 3]);
  }
  for (const [a, b, s] of [
    [-1.12, 0.19, 0.93],
    [-0.89, 0.25, 0.62],
    [-1.34, -0.41, 0.86],
    [-0.52, -0.57, 0.52],
    [0.83, -0.41, 0.89],
    [1.06, -0.2, 0.67],
    [1.18, 0.28, 1.2],
    [0.82, 0.43, 0.72],
    [0.27, 0.98, 1.12],
    [-0.89, 1, 0.74],
    [-0.29, 1.32, 0.95],
  ]) {
    const g = at(landscape, a, b, 1.028);
    if (k === 1)
      b > 0.31
        ? fir(g, s)
        : mushroom(
            g,
            s,
            [0xff7059, 0xffb23d, 0xac83f7][Math.floor(rand() * 3)],
          );
    if (k === 2) a > 0.56 ? ice(g, s) : fir(g, s);
    if (k === 3) coral(g, s);
    if (k === 4) daisy(g, s, a < 0 ? 0xfff9dc : 0xff8567);
  }
  for (let j = 0; j < 80; j++) {
    const a = (j * pi) / 40,
      b = 0.16 * Math.sin(a * 2.4) - 0.126;
    const g = at(landscape, a, b, 1.041);
    orb(
      g,
      [0, 0xffd498, 0xc6eaff, 0xffcf95, 0xffedd0][k],
      0,
      0,
      0,
      0.056,
      0.013,
      0.046,
    );
  }
  for (let i = 0; i < 380; i++) {
    const a = rand() * 2 * pi,
      b = Math.asin(rand() * 2 - 1);
    if (Math.abs(b - 0.16 * Math.sin(a * 2.4) + 0.126) < 0.093) continue;
    const g = at(landscape, a, b, 1.04);
    if (k === 3) {
      const r = 0.014 + rand() * 0.035;
      orb(g, 0xc2fbff, 0, 0, 0, r, 0.007, 0.01);
      if (i % 8 === 0) orb(g, 0xc7ffff, 0, 0.067, 0.009, 0.017);
    } else if (k === 2) mineral(g, 0xf6faff, 0, 0, 0, 0.025, 0.018, 0.029);
    else {
      const c = i % 3 ? 0xfff8c8 : k === 1 ? 0xf989a4 : 0xff7765;
      orb(g, c, 0, 0.012, 0, 0.025, 0.018, 0.014);
      orb(g, c, 0, 0.012, 0, 0.014, 0.018, 0.025);
      orb(g, gold, 0, 0.029, 0, 0.008);
      if (i % 5 === 0)
        orb(g, 0x84cd7f, 0.03, 0.021, 0, 0.012, 0.041, 0.014).rotation.z =
          -0.48;
    }
  }
  // Keep the animated sails separate from the baked scenery.
  for (const [blade] of motion) {
    blade.updateWorldMatrix(true, false);
    root.attach(blade);
  }
  batch(landscape);
  root.add(landscape);
  landscape.children[0].material.onBeforeCompile =
    land.children[0].material.onBeforeCompile;
  if (k === 3) {
    const whale = new T.Group();
    orb(whale, 0x6aa2f6, 0, 0, 0, 0.33, 0.168, 0.164);
    orb(whale, 0xd9fcfc, -0.028, -0.055, 0, 0.292, 0.129, 0.158);
    orb(whale, 0x6aa2f6, 0.274, 0.042, 0, 0.178, 0.085, 0.077).rotation.z =
      0.29;
    for (const s of [-1, 1]) {
      orb(whale, 0x344070, -0.184, 0.008, 0.136 * s, 0.017);
      orb(whale, cream, -0.19, 0.015, 0.149 * s, 0.005);
      orb(whale, 0xffaac9, -0.147, -0.025, 0.145 * s, 0.035, 0.016, 0.01);
      orb(
        whale,
        0x5d8ff1,
        0.046,
        -0.085,
        s * 0.145,
        0.118,
        0.035,
        0.066,
      ).rotation.z = -0.58;
      orb(
        whale,
        0x558ce8,
        0.408,
        0.13,
        s * 0.089,
        0.066,
        0.041,
        0.151,
      ).rotation.x = -s * 0.42;
      for (let i = 0; i < 7; i++)
        orb(
          whale,
          0xbefaff,
          -0.076 + s * i * 0.018,
          0.16 + i * 0.057 - i * i * 0.007,
          0,
          0.012 + i * 0.001,
        );
    }
    batch(whale);
    root.add(whale);
    whale.position.set(0.99, 0.7, 0.8);
    whale.rotation.y = 0.46;
    whale.scale.setScalar(0.87);
    motion.push([whale, "whale"]);
  }
  if (k === 4) {
    for (let i = 0; i < 6; i++) {
      const balloon = new T.Group();
      for (let j = 0; j < 12; j++) {
        const t = (j * pi) / 6;
        orb(
          balloon,
          j % 2 ? 0xfff4cd : [0xff6977, 0x88ceea, 0xff992e][i % 3],
          0.078 * Math.cos(t),
          0,
          0.078 * Math.sin(t),
          0.074,
          0.177,
          0.074,
        );
      }
      for (const x of [-1, 1])
        cube(balloon, wood, 0.038 * x, -0.19, 0, 0.006, 0.108, 0.006);
      cone(balloon, 0xb9744b, 0, -0.257, 0, 0.048, 0.067, 0.061);
      batch(balloon);
      const g = at(root, 0.84 + i * 1.1, 0.57 - 0.84 * Math.sin(i * 4), 1.49);
      g.add(balloon);
      motion.push([balloon, "bob"]);
    }
  }
  if (k === 1 || k === 2) {
    const band = new T.Group();
    for (let i = 0; i < 3; i++) {
      const hoop = ring(
        band,
        1.4 + i * 0.041,
        0.004 + i * 0.001,
        0,
        k === 2
          ? [0x9ffff0, 0x99dbff, 0xe4c3ff][i]
          : [0xffac64, 0xffe0a5, 0xfff688][i],
      );
      hoop.rotation.x = pi / 2;
    }
    for (let j = 0; j < 44; j++) {
      const a = rand() * 2 * pi,
        r = 1.34 + rand() * 0.22;
      mineral(
        band,
        k === 2 ? 0x9bfaff : 0xffcf64,
        r * Math.sin(a),
        rand() * 0.06,
        r * Math.cos(a),
        0.012 + rand() ** 4 * 0.037,
      );
    }
    batch(band);
    root.add(band);
    band.rotation.set(0.24, 0, k === 2 ? -0.39 : 0.25);
    band.children[0].material.emissive.set(k === 2 ? 0x5bd6f7 : 0xff933d);
    motion.push([band, "orbit"]);
  }
  if (k === 4 || k === 2) {
    for (let i = 0; i < 6; i++) {
      const cloud = new T.Group();
      for (let j = -2; j <= 2; j++)
        orb(
          cloud,
          0xfff5fa,
          j * 0.077,
          0,
          0,
          0.103,
          0.134 - 0.035 * Math.abs(j),
          0.107,
        );
      batch(cloud);
      const q = at(root, 1.34 + (i * pi) / 3, 0.75 * Math.cos(i * 2), 1.39);
      q.add(cloud);
      motion.push([cloud, "bob"]);
    }
  }
  const motes = [];
  for (let i = 0; i < 450; i++) {
    const v = new V().setFromSphericalCoords(
      1.06 + Math.pow(rand(), 1.8) * 0.61,
      Math.acos(rand() * 2 - 1),
      rand() * pi * 2,
    );
    motes.push(...v.toArray());
  }
  const fine = new T.BufferGeometry();
  fine.setAttribute("position", new T.Float32BufferAttribute(motes, 3));
  const magic = new T.Points(
    fine,
    new T.PointsMaterial({
      map: lamp.map,
      color: [0, 0xffee76, 0xf4faff, 0x7efff0, 0xffeda9][k],
      sizeAttenuation: false,
      size: k === 1 ? 15 : 9,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(magic);
  motion.push([magic, "dust"]);
  return { root, houses: homes, motion };
}
function getWorld(index) {
  if (!sets[index]) sets[index] = makeWorld(index);
  return sets[index];
}
function animateWorld(set, now) {
  set.motion.forEach(([obj, kind], j) => {
    const phase = now * 0.00085 + j;
    if (kind === "dust") {
      obj.rotation.y = now * 0.000042;
      obj.rotation.x = now * 0.000032;
      obj.material.opacity = 0.78 + 0.21 * Math.sin(phase * 1.6);
    }
    if (kind === "mill") obj.rotation.z = phase * 0.67;
    if (kind === "bob") obj.position.y = 0.047 * Math.sin(phase);
    if (kind === "whale") {
      obj.rotation.x = walking ? 0.94 : 0;
      obj.position.y = 0.7 + 0.071 * Math.sin(phase);
      obj.rotation.z = 0.12 * Math.cos(phase);
    }
    if (kind === "orbit") obj.children[0].rotation.y = phase * 0.21;
  });
}

const art = {
  music:
    "M9 17V5l11-2v12M9 17a3.5 3 0 1 1 0-.1M20 15a3.5 3 0 1 1 0-.1M9 9l11-2",
  help: "M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17v.3",
  book: "M12 6C9 4 5 4 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9h2m8 0h2",
  plus: "M12 4v16M4 12h16",
  house: "M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9",
  pen: "M3 21q3-2 4-5l3 1q2 5-7 4M7 15Q18 1 21 3t-10 14z",
  share: "M12 16V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2",
  right: "M5 12h14m-6-6 6 6-6 6",
  left: "M19 12H5m6-6-6 6 6 6",
  heart: "M12 21 3 12C-2 4 8 0 12 7 16 0 26 4 21 12Z",
  walk: "M10 21l2-7-3-3 3-5 3 5 4 1M10 8l-4 2-1 4M12 14l5 2 1 5M15 2a1 1 0 1 1-.1 0",
  planet: "M12 4a8 8 0 1 0 .01 0M4 12q-7 10 10 2 13-7 5-6",
  speaker: "M3 10h4l5-4v12l-5-4H3zM15 8q4 4 0 8m3-11q7 7 0 14",
};
const glyph = (name) => icon(art[name]);
function face(p) {
  const c = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#ffdeb4";
  const bunny = p.type === "兔子",
    dog = p.type === "小狗",
    deep = ["#403546", "#995c42", "#857991"].includes(c);
  const ear = dog ? "#995338" : c;
  const eyes = deep ? "#fef5e2" : "#493041";
  return `<svg viewBox="0 0 56 58" class="portrait" aria-hidden="true">
 <circle cx="28" cy="31" r="24" fill="#fff0db"/>
 ${[-1, 1]
   .map(
     (i) => `<g transform="translate(28 0) scale(${i} 1)">
 ${bunny ? `<ellipse fill="${c}" cx="9" cy="19" rx="6" ry="14" transform="rotate(10 9 19)"/><ellipse cx="9" cy="18" rx="3" ry="10" fill="#ffb6be"/>` : dog ? `<ellipse cx="16" cy="30" rx="8.3" ry="12.5" fill="${ear}" transform="rotate(-15 16 30)"/>` : `<path d="M3 21 15 11Q18 10 18 29" fill="${c}"/><path d="M9 21 15 16 16 24" fill="#f19fa9"/>`}</g>`,
   )
   .join("")}
 <ellipse cx="28" cy="33" rx="18.3" ry="16.5" fill="${c}"/>
 ${p.stripes ? '<path d="M25 17 28 24 31 17 M20 18l4 5-1-6M36 18l-4 5 1-6" fill="#c07338"/>' : ""}
 ${p.patch ? '<ellipse cx="19" cy="28" rx="7" ry="8" fill="#966049"/>' : ""}
 <ellipse cx="28" cy="39" rx="10" ry="7.7" fill="#fff8e9"/>
 <g fill="${eyes}"><ellipse cx="20" cy="32" rx="2" ry="2.5"/><ellipse cx="36" cy="32" rx="2" ry="2.5"/></g>
 <path d="M25 36Q28 34 31 36Q28 41 25 36" fill="#633a46"/>
 <path d="M24 40q2 2 4-1 2 3 4 1" fill="none" stroke="#603443" stroke-width="1.1" stroke-linecap="round"/>
 <g fill="#ff96a5" opacity=".75"><ellipse cx="16" cy="37" rx="3" ry="1.8"/><ellipse cx="40" cy="37" rx="3" ry="1.8"/></g>
 <ellipse cx="28" cy="7" rx="12" ry="3.5" transform="rotate(-9 28 7)" stroke="#ffca58" fill="none" stroke-width="2.4"/></svg>`;
}
$("music").innerHTML = glyph("music");
$("info").innerHTML = glyph("help");
$("add").innerHTML = glyph("plus") + "<span>创建星球</span>";
$("prev").innerHTML = glyph("left");
$("more").innerHTML = glyph("right");
$("edit").innerHTML = glyph("pen") + "装扮星球";
$("share").innerHTML = glyph("share") + "探访码";
$("walk").innerHTML = paw + "开始漫步";
$("stroke").innerHTML = "<kbd>R</kbd>" + glyph("heart") + "摸摸";
$("call").insertAdjacentHTML("afterbegin", glyph("speaker"));
$("exit").innerHTML = glyph("left") + "全景";
// Local surface coordinates. Project the pet's direction onto the tangent plane at each step.
const up = new V(0, 1, 0),
  surfacePoint = (a, b) => new V().setFromSphericalCoords(1, pi / 2 - b, a);
const trail = [
  [0.5, 0.032, "sniff"],
  [0.13, -0.105, "look"],
  [-0.24, -0.19, "sniff"],
  [-0.55, 0.018, "rest"],
  [-0.23, 0.16, "look"],
  [0.045, 0.349, "sniff"],
  [0.38, 0.315, "rest"],
  [0.44, -0.14, "look"],
  [0.06, -0.29, "sniff"],
  [-0.34, -0.28, "look"],
  [-0.09, 0.041, "rest"],
];
const petState = {
  sniff: "闻闻花香",
  look: "四处张望",
  rest: "晒太阳",
  greet: "向你打招呼",
  wait: "陪在你身边",
  love: "好开心",
  follow: "跟着你",
  come: "向你跑来",
  home: "在屋里转悠",
};
function initCompanion(p) {
  p.legs = [];
  p.eyes = [];
  p.tail = group(p.g, 0, 0.085, -0.072);
  p.head.children.forEach((m) => {
    if (m.position.z > 0.099 && m.position.y > 0) p.eyes.push([m, m.scale.y]);
  });
  const rabbit = p.type === "兔子",
    dog = p.type === "小狗";
  if (rabbit) ball(p.tail, cream, 0, 0.006, -0.036, 0.044);
  else {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      ball(
        p.tail,
        i === 5 ? cream : p.color,
        0,
        (dog ? 0.077 : 0.145) * t * t,
        -0.018 - 0.095 * t,
        0.026 - t * 0.005,
      );
    }
  }
  for (let side of [-1, 1])
    for (let fore of [-1, 1]) {
      const limb = group(p.g, 0.049 * side, 0.064, 0.055 * fore);
      ball(limb, p.color, 0, -0.016, 0, 0.031, 0.037, 0.032);
      ball(limb, cream, 0, -0.037, 0.009, 0.032, 0.027, 0.041);
      p.legs.push([limb, fore * side]);
    }
  p.normal = p.anchor.position.clone().normalize();
  p.clock = 0;
  p.last = performance.now();
  p.step = 0;
  p.index = 0;
  p.pause = 0;
  p.act = "walk";
  p.speed = 0;
  p.follow = false;
  p.love = 0;
  p.hello = 0;
  p.indoor = new V(-0.42, 0, -0.045);
  p.blockers = houses.map((v) => [v, 0.325]);
  if (!p.theme)
    p.blockers.push(
      [surfacePoint(0.9, 0.32), 0.369],
      [surfacePoint(-0.23, -0.68), 0.37],
      [surfacePoint(-0.032, 0.5), 0.154],
    );
  p.way = null;
  p.homeIndex = 0;
  p.turn = 0;
  p.heart = document.createElement("span");
  p.heart.setAttribute("aria-hidden", "true");
  p.heart.className = "hearts";
  p.heart.textContent = "♥";
  p.pin.append(p.heart);
}
function rotatePet(p, yaw, dt) {
  p.turn +=
    Math.atan2(Math.sin(yaw - p.turn), Math.cos(yaw - p.turn)) *
    (1 - Math.exp(-dt * 7));
  p.g.rotation.y = p.turn;
}
function followSwitch() {
  if (!walking) return;
  const p = animals[0];
  p.follow = !p.follow;
  p.way = null;
  p.pause = 0;
  p.deadline = 0;
  p.hello = 0;
  p.love = 0;
  if (!p.follow) chooseNearby(p);
  updateActions(p);
  toast(
    p.follow ? "叫了声「" + p.name + "」，它听见啦" : p.name + " 自己去玩了",
  );
}
function updateActions(p) {
  $("call").classList.toggle("following", p.follow);
  $("callLabel").textContent = p.follow ? "自由玩耍" : "叫它过来";
  $("call").setAttribute("aria-pressed", String(p.follow));
}
function petting() {
  const p = animals[0];
  if (!walking || !p) return;
  if (!p.close) {
    if (!p.follow) followSwitch();
    return;
  }
  p.love = 2.4;
  p.pause = 0;
  p.heart.getAnimations().forEach((a) => a.cancel());
  p.heart.animate(
    [
      { opacity: 0, transform: "translate(0,0) scale(.45)" },
      {
        opacity: 1,
        transform: "translate(5px,-19px) scale(1.3)",
        offset: 0.27,
      },
      {
        opacity: 0.9,
        transform: "translate(-2px,-30px) scale(1)",
        offset: 0.64,
      },
      { opacity: 0, transform: "translate(3px,-50px) scale(.76)" },
    ],
    { duration: 1750 },
  );
}
$("call").onclick = followSwitch;
$("stroke").onclick = petting;
function chooseNearby(p) {
  const n = p.normal;
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * pi * 2,
      r = 0.23 + Math.random() * 0.33;
    const q = new T.Quaternion().setFromUnitVectors(up, n);
    const aim = new V(
      Math.sin(a) * Math.sin(r),
      Math.cos(r),
      Math.cos(a) * Math.sin(r),
    ).applyQuaternion(q);
    if (p.blockers.every(([c, d]) => aim.distanceTo(c) > d + 0.035)) {
      p.way = aim;
      return;
    }
  }
  p.way = null;
}
function closestTrail(p) {
  p.index = trail
    .map(([a, b], i) => [p.normal.distanceTo(surfacePoint(a, b)), i])
    .sort((a, b) => a[0] - b[0])[0][1];
  p.way = null;
  p.pause = 0;
}
function advance(p, aim, rate, dt) {
  const n = p.normal;
  const tangent = aim.clone().addScaledVector(n, -aim.dot(n));
  if (tangent.lengthSq() < 0.000001) tangent.set(1, 0, 0).cross(n);
  tangent.normalize();
  const next = n
    .clone()
    .addScaledVector(tangent, rate * dt)
    .normalize();
  for (const [center, r] of p.blockers) {
    const gap = next.distanceTo(center);
    if (gap >= r || gap >= n.distanceTo(center)) continue;
    const out = n.clone().sub(center).projectOnPlane(n).normalize();
    const side = new V().crossVectors(n, out);
    if (side.dot(tangent) < 0) side.negate();
    tangent.copy(side).addScaledVector(out, 0.13).normalize();
    next
      .copy(n)
      .addScaledVector(tangent, rate * dt)
      .normalize();
  }
  n.copy(next);
  return tangent;
}
const indoorPath = [
  [-0.18, 0.18],
  [0.36, 0.12],
  [0.5, -0.055],
  [0.03, -0.16],
  [-0.46, 0.08],
];
function tickPet(p, now) {
  const dt = Math.max(0, Math.min(0.18, (now - p.last) / 1000));
  p.last = now;
  p.clock += dt;
  p.love = Math.max(0, p.love - dt);
  p.pause = Math.max(0, p.pause - dt);
  const cat = p.type === "小猫",
    bun = p.type === "兔子",
    pace = cat ? 0.154 : bun ? 0.207 : 0.236;
  let moving = false,
    heading = 0,
    rate = pace,
    act = "walk";
  const gap = walking
    ? (inside ? p.indoor : p.normal).distanceTo(localPos)
    : 10;
  p.close = gap < 0.53;
  if (walking) {
    $("stroke").disabled = !p.close;
    $("stroke").title = p.close ? "摸摸" + p.name : "走近一点，或叫它过来";
    if (gap > 0.53) p.greeted = false;
    if (!p.greeted && gap < 0.35) {
      p.greeted = true;
      p.hello = 1.1;
    }
    p.hello = Math.max(0, p.hello - dt);
  }
  const freeze = !!selected || p.love > 0 || (p.hello > 0 && walking);
  if (inside) {
    const [x, z] = indoorPath[p.homeIndex % indoorPath.length];
    const aim = p.follow
      ? localPos.clone().add(new V(localPos.x > 0.2 ? -0.24 : 0.24, 0, -0.038))
      : new V(x, 0, z);
    aim.x = T.MathUtils.clamp(aim.x, -0.65, 0.65);
    aim.z = T.MathUtils.clamp(aim.z, -0.15, 0.43);
    const dir = aim.clone().sub(p.indoor);
    if (dir.length() < 0.034 && !p.follow && !p.pause) {
      p.homeIndex++;
      p.pause = 1.6;
    }
    moving = !freeze && !p.pause && dir.length() > 0.034;
    if (moving) {
      const step = Math.min(dir.length(), dt * (p.follow ? 0.62 : 0.265));
      p.indoor.addScaledVector(dir.normalize(), step);
    }
    p.anchor.position.copy(p.indoor);
    p.anchor.position.y = 0.032;
    p.anchor.quaternion.identity();
    heading = moving ? Math.atan2(dir.x, dir.z) : 0;
    act = moving ? "home" : p.follow ? "wait" : "rest";
  } else {
    let [a, b, idle] = trail[p.index];
    if (walking && !p.way && !p.follow) chooseNearby(p);
    let aim = walking && p.way ? p.way : surfacePoint(a, b);
    const inv = planet.quaternion.clone().invert();
    if (walking && p.follow) {
      const flank = new V(-0.268, 0.958, -0.088)
        .normalize()
        .applyQuaternion(inv);
      aim = flank;
      if (p.blockers.some(([c, d]) => c.distanceTo(aim) < d))
        aim = new V(0.27, 0.96, -0.08).normalize().applyQuaternion(inv);
      if (p.blockers.some(([c, d]) => c.distanceTo(aim) < d))
        aim = localPos.clone();
      rate = gap > 0.72 ? 1.23 : 0.72;
      act = gap > 0.49 ? "come" : "follow";
      if (p.stalled > 0.6 && gap > 0.46) {
        p.detour = 1.05;
        chooseNearby(p);
        p.stalled = 0;
      }
      if (p.detour > 0 && p.way) {
        aim = p.way;
        p.detour -= dt;
      }
    }
    const dist = p.normal.distanceTo(aim);
    if (!freeze && !p.follow && !p.pause && (dist < 0.035 || p.deadline > 6)) {
      p.pause = idle === "rest" ? 2.35 : 1.38;
      p.idle = idle;
      p.index = (p.index + 1) % trail.length;
      p.deadline = 0;
      if (walking) chooseNearby(p);
    }
    moving = !freeze && !p.pause && dist > (p.follow ? 0.063 : 0.034);
    let dir;
    if (moving) {
      p.deadline = (p.deadline || 0) + dt;
      dir = advance(
        p,
        aim,
        Math.min(rate, (dist / Math.max(0.001, dt)) * 0.85),
        dt,
      );
      p.stalled =
        p.normal.distanceTo(aim) >= dist - 0.001 ? (p.stalled || 0) + dt : 0;
    } else {
      act = p.follow ? "wait" : p.idle || "look";
      dir =
        walking && gap < 0.6
          ? localPos.clone().sub(p.normal)
          : new V(0, 0, 1).applyQuaternion(inv);
    }
    p.anchor.position.copy(p.normal).multiplyScalar(1.055);
    p.anchor.quaternion.setFromUnitVectors(up, p.normal);
    dir
      .projectOnPlane(p.normal)
      .applyQuaternion(p.anchor.quaternion.clone().invert());
    heading = Math.atan2(dir.x, dir.z);
  }
  if (selected) heading = 0;
  if (p.love > 0) act = "love";
  else if (walking && p.hello > 0) act = "greet";
  rotatePet(p, heading, dt);
  const t = p.clock,
    excited = ["greet", "love"].includes(act);
  p.speed += ((moving ? 1 : 0) - p.speed) * (1 - Math.exp(-dt * 13));
  p.step += dt * (cat ? 9 : bun ? 7 : 12) * (p.follow ? 1.4 : 1);
  const step = Math.sin(p.step) * p.speed;
  p.g.position.y =
    (bun ? 0.056 * Math.max(0, step) : 0.013 * Math.abs(step)) +
    0.003 * Math.sin(t * 3) +
    (excited ? 0.04 * Math.abs(Math.sin(t * 8)) : 0);
  for (const [limb, sign] of p.legs) {
    limb.rotation.x = (bun ? 1 : sign) * step * 0.7;
    limb.position.y = 0.064 + 0.012 * Math.max(0, (bun ? 1 : sign) * step);
  }
  p.tail.rotation.z =
    Math.sin(t * (excited ? 17 : cat ? 2.4 : 8)) * (excited ? 0.99 : 0.58);
  p.tail.rotation.y = 0.34 * Math.cos(t * 5);
  p.head.position.y =
    0.218 -
    (act === "sniff"
      ? 0.042 + 0.012 * Math.sin(t * 10)
      : act === "rest"
        ? 0.018
        : 0);
  const q = new T.Quaternion().setFromEuler(
    new T.Euler(
      act === "sniff" ? 0.52 : act === "rest" ? 0.17 : -0.1,
      0.19 * Math.sin(t * 2.4),
      excited ? 0.23 * Math.sin(t * 7) : 0.07 * Math.sin(t * 2),
    ),
  );
  if (!inside) {
    const face = p.g.getWorldQuaternion(new T.Quaternion()).invert();
    if (walking) face.multiply(walkingCamera.quaternion);
    q.slerp(
      face,
      selected
        ? 1
        : walking
          ? moving
            ? 0.16
            : act === "sniff"
              ? 0.26
              : 0.64
          : moving
            ? 0.72
            : 0.93,
    );
  }
  p.head.quaternion.slerp(q, 1 - Math.exp(-dt * 10));
  const close = act === "love" || (t % 3.7 < 0.125 && t > 0.4);
  p.eyes.forEach(([m, y]) => (m.scale.y = close ? 0.001 : y));
  const status =
    act === "walk"
      ? cat
        ? "慢慢散步"
        : bun
          ? "蹦蹦跳跳"
          : "小跑中"
      : petState[act];
  if (p.act !== act || !p.status) {
    p.status = status;
    p.act = act;
    $("activity").textContent = status;
    $("walkingStatus").textContent = p.name + " · " + status;
  }
}

const animals = [
  {
    name: "栗子",
    type: "小狗",
    color: "#db8c49",
    a: -0.47,
    b: 0.19,
    text: "每次出门，栗子都要叼着那颗旧球。今天它在花坡上跑了三圈，终于把球推到了新朋友脚边。",
  },
  {
    name: "布丁",
    type: "小猫",
    color: "#ffe8be",
    a: 0.33,
    b: 0.28,
    text: "布丁总能找到家里最暖和的地方。现在它有了一整座向阳的小山，睡醒时，花瓣落了一身。",
  },
  {
    name: "雪团",
    type: "兔子",
    color: "#fff9f1",
    a: 0.23,
    b: -0.38,
    text: "雪团喜欢把草叶衔回窝里。昨晚它在湖边发现了一条小路，一直通到邻居的花园。",
  },
  {
    name: "芝麻",
    type: "小猫",
    color: "#857991",
    a: 2.4,
    b: 0.13,
    text: "芝麻最喜欢在树下听风。今天小狗来找它，它挪了挪尾巴，给朋友留了一块地方。",
  },
];
const saved = JSON.parse(localStorage.getItem("pets") || "[]");
const starter = animals.slice();
const profiles = JSON.parse(
  localStorage.getItem("havenProfiles") || "null",
) || [
  { owner: "我", pets: [...starter.slice(0, 3), ...saved] },
  { owner: "小禾", pets: [{ ...starter[3], a: -0.25, b: 0.17 }] },
  {
    owner: "星野",
    pets: [{ ...starter[2], name: "云朵", a: 0.36, b: 0.26, color: "#ffbba1" }],
  },
];
let current = 0,
  walking = false,
  inside = false;
const keys = new Set();
animals.length = 0;
let selected = null,
  target = null,
  zoom = 1,
  goal = 1,
  ox,
  oy,
  scale,
  drag,
  toss = 0;
function makePet(p) {
  const anchor = at(planet, p.a, p.b, 1.045),
    g = group(anchor),
    c = p.color,
    cat = p.type === "小猫",
    dog = p.type === "小狗";
  p.anchor = anchor;
  p.g = g;
  ball(anchor, 0x8e82bd, 0, 0, 0, 0.135, 0.012, 0.106);
  ball(g, c, 0, 0.093, 0, 0.085, 0.096, 0.075);
  ball(g, cream, 0, 0.088, 0.042, 0.061, 0.072, 0.047);

  let head = group(g, 0, 0.218, 0.016);
  p.head = head;
  ball(head, c, 0, 0, 0, 0.129, 0.114, 0.111);
  for (let k of [-1, 1]) {
    if (p.upright ?? cat) {
      cone(head, c, 0.08 * k, 0.091, 0, 0.057, 0.109, 0.005, 4).rotation.z =
        -k * 0.32;
      cone(
        head,
        0xff989b,
        0.081 * k,
        0.1,
        0.023,
        0.034,
        0.066,
        0,
        4,
      ).rotation.z = -k * 0.32;
    } else if (dog)
      ball(
        head,
        p.ear || 0x88472f,
        0.12 * k,
        0.014,
        0.006,
        0.049,
        0.091,
        0.054,
      ).rotation.z = k * 0.21;
    else {
      ball(head, c, 0.053 * k, 0.125, 0, 0.036, 0.106, 0.04).rotation.z =
        -k * 0.22;
      ball(
        head,
        0xffb7b9,
        0.053 * k,
        0.135,
        0.021,
        0.021,
        0.078,
        0.024,
      ).rotation.z = -k * 0.22;
    }
    ball(head, p.eye || 0x382531, 0.05 * k, 0.005, 0.102, 0.014, 0.019, 0.009);
    ball(head, 0xffffff, 0.05 * k - 0.003, 0.012, 0.111, 0.004);
    ball(head, 0xff9e91, 0.077 * k, -0.019, 0.088, 0.021, 0.009, 0.007);
    ball(head, 0xfff0d9, 0.018 * k, -0.032, 0.105, 0.029, 0.024, 0.016);
  }
  ball(head, dog ? 0x382531 : 0xbe686a, 0, -0.021, 0.121, 0.014, 0.01, 0.008);
  cone(g, p.collar || rose, 0, 0.142, 0, 0.083, 0.036, 0.088);
  ball(g, gold, 0, 0.136, 0.087, 0.018);
  if (p.patch) ball(head, p.patch, -0.064, 0.054, 0.066, 0.052, 0.047, 0.032);
  if (p.stripes)
    for (let i = -1; i <= 1; i++)
      ball(head, 0x875547, i * 0.032, 0.076, 0.078, 0.009, 0.025, 0.012);
  const halo = ring(head, 0.093, 0.009, cat || dog ? 0.177 : 0.255, 0xffdd76);
  halo.rotation.x = 1.26;
  halo.material.emissive.set(0xffc345);
  p.halo = halo;
  glow(halo, 0, 0, 0, 0.335);
  p.toy = ball(anchor, 0xff7858, -0.142, 0.045, 0.058, 0.045);
  p.toy.visible = false;
  let pin = document.createElement("button");
  pin.innerHTML = paw;
  pin.append(p.name);
  pin.onclick = () => focusPet(p);
  $("pins").append(pin);
  p.pin = pin;
  initCompanion(p);
}

function resize() {
  const w = innerWidth,
    h = innerHeight,
    m = w <= 740;
  ox = w * (m ? 0.5 : 0.646);
  oy = h * (m ? 0.586 : 0.495);
  scale = Math.min(w * (m ? 0.299 : 0.226), h * (m ? 0.217 : 0.315));
  camera.left = -ox / scale;
  camera.right = (w - ox) / scale;
  camera.top = oy / scale;
  camera.bottom = (oy - h) / scale;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  let sky = $("sky");
  sky.width = w;
  sky.height = h;
  let ctx = sky.getContext("2d");
  seed = 501;
  for (let i = 0; i < 320; i++) {
    let x = rand() * w,
      y = rand() * h,
      s = rand();
    ctx.fillStyle = "rgba(255,239,211," + (0.16 + s * 0.65) + ")";
    if (i % 33) {
      ctx.beginPath();
      ctx.arc(x, y, s * 1.15, 0, 2 * pi);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2 + s * 6, 3 + s * 8);
      ctx.shadowColor = "#ffc485";
      ctx.shadowBlur = 10;
      ctx.fill(
        new Path2D(
          "M0 -1Q.08 -.07 .72 0Q.08 .07 0 1Q-.08 .07 -.72 0Q-.08 -.07 0 -1",
        ),
      );
      ctx.restore();
    }
  }
  $("hint").textContent = m
    ? "拖动旋转 · 双指缩放"
    : "拖动旋转　·　滚轮缩放　·　点击探访";
}
resize();
window.onresize = resize;
function overview() {
  stopWalking();
  selected = null;
  target = new T.Quaternion();
  goal = 1;
  $("intro").hidden = false;
  $("tools").hidden = false;
  $("story").hidden = true;
}
function focusPet(p) {
  stopWalking();
  $("panel").close();
  selected = p;
  p.turn = 0;
  p.g.rotation.y = 0;
  target = new T.Quaternion()
    .setFromEuler(new T.Euler(0.74, 0, 0))
    .multiply(p.anchor.quaternion.clone().invert());
  goal = innerWidth <= 740 ? 1.68 : 1.86;
  $("intro").hidden = true;
  $("tools").hidden = true;
  const story = $("story");
  story.hidden = false;
  story.innerHTML =
    '<button id="back">← 星球全景</button><h1></h1><p></p><button class="gold" id="gift">送个玩具</button><button id="next">下一颗星球 →</button>';
  story.querySelector("h1").textContent = p.name;
  story.querySelector("p").textContent = p.text;
  $("back").onclick = overview;
  $("next").onclick = nextStar;
  $("gift").onclick = () => {
    target = new T.Quaternion()
      .setFromEuler(new T.Euler(0.74, 0, 0))
      .multiply(p.anchor.quaternion.clone().invert());
    p.turn = 0;
    p.g.rotation.y = 0;
    toss = performance.now();
    p.toy.visible = true;
    toast(p.name + " 收到了你的玩具 ♡");
  };
}
let timer;
function toast(s) {
  $("toast").hidden = false;
  $("toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 2300);
}
const fingers = new Map();
function distance() {
  let [a, b] = [...fingers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}
canvas.onpointerdown = (e) => {
  if (inside) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
  drag = { x: e.x, y: e.y, dist: fingers.size === 2 ? distance() : 0 };
};
canvas.onpointermove = (e) => {
  if (!fingers.has(e.pointerId) || !drag) return;
  fingers.set(e.pointerId, e);
  if (fingers.size === 2) {
    let d = distance();
    change((d - drag.dist) / 200);
    drag.dist = d;
  } else {
    let dx = e.x - drag.x,
      dy = e.y - drag.y;
    target = null;
    if (walking) {
      surface.premultiply(
        new T.Quaternion().setFromAxisAngle(new V(0, 0, 1), dx * 0.006),
      );
    } else
      planet.quaternion.premultiply(
        new T.Quaternion().setFromEuler(
          new T.Euler(dy / scale / zoom, dx / scale / zoom, 0),
        ),
      );
    drag.x = e.x;
    drag.y = e.y;
  }
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  drag = null;
};
function change(delta) {
  goal = T.MathUtils.clamp(goal + delta, walking ? 1.02 : 0.58, 2.35);
}
canvas.onwheel = (e) => change(-e.deltaY * 0.001);
$("minus").onclick = () => change(-0.22);
$("plus").onclick = () => change(0.22);
$("home").onclick = overview;
const panel = $("panel"),
  article = panel.querySelector("article");
function show(title, html) {
  article.innerHTML = "<h2>" + title + "</h2>" + html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
$("close").onclick = () => panel.close();
$("visit").onclick = () => focusPet(animals[0]);
let audio, interval;
$("music").onclick = () => {
  if (interval) {
    clearInterval(interval);
    interval = null;
    audio.close();
    $("music").classList.remove("active");
    return;
  }
  audio = new AudioContext();
  $("music").classList.add("active");
  let step = 0;
  function chime() {
    let tone = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    tone.frequency.value = [
      293.66, 440, 554.37, 659.25, 493.88, 440, 329.63, 369.99,
    ][step++ % 8];
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(t + 4);
  }
  chime();
  interval = setInterval(chime, 1250);
};
function frame(now) {
  if (inMap) {
    requestAnimationFrame(frame);
    return;
  }
  animateWorld(activeSet, now);
  for (const [m, kind] of activeSet.motion) {
    if (kind === "orbit") m.visible = !walking;
    else if (kind === "whale" || kind === "bob") {
      const v = m.getWorldPosition(new V());
      m.visible = !walking || v.z < 0.09 || Math.abs(v.x) > 0.37;
    }
  }
  zoom += (goal - zoom) * 0.23;
  updateWalk(now);
  carousel.rotation.y = now * 0.00031;
  floats.forEach((obj, i) => {
    obj.position.y = Math.sin(now * 0.00083 + i) * 0.052;
    obj.rotation.set(
      i * 0.62 + 0.2 * Math.sin(now * 0.00056 + i),
      now * 0.00015 + i,
      0.35 * Math.sin(i + now * 0.0004),
    );
  });
  const onFoot = walking && !inside;
  const view = onFoot ? walkingCamera : camera;
  walkUniform.value = Number(onFoot);
  scene.fog = onFoot ? haze : null;
  if (onFoot) {
    walkingCamera.aspect = innerWidth / innerHeight;
    const distance = 2.14 / zoom;
    walkingCamera.position.set(0, 1.2 + 0.46 * distance, 1.03 * distance);
    walkingCamera.lookAt(skyFocus);
    walkingCamera.updateProjectionMatrix();
    walkingCamera.updateMatrixWorld();
  }

  pearls.forEach((p, i) => (p.position.y = 0.028 * Math.sin(now * 0.0013 + i)));
  dust.material.opacity = 0.56 + 0.19 * Math.sin(now * 0.002);
  dust.rotation.y = now * 0.000035;

  planet.scale.setScalar(onFoot ? 1 : zoom);
  if (!walking && target) planet.quaternion.slerp(target, 0.22);
  if (!walking)
    planet.position.y =
      0.021 * Math.sin(now * 0.0009) - (selected ? 1.51 : 0) * (zoom - 1);
  planet.updateMatrixWorld(true);
  if (walking || selected) {
    const v = new V();
    for (const prop of [...floats, ...pearls]) {
      prop.getWorldPosition(v);
      prop.visible = !onFoot || v.z < 0.12 || Math.abs(v.x) > 0.38;
    }
  } else {
    for (const prop of [...floats, ...pearls]) prop.visible = true;
  }
  animals.forEach((p, i) => {
    tickPet(p, now);
    let pos = p.anchor.getWorldPosition(new V());
    const front = onFoot && pos.z > 0.23;
    p.anchor.scale.setScalar(
      inside
        ? 0.86
        : onFoot
          ? 0.78 *
            (front ? 1 - T.MathUtils.smoothstep(pos.z, 0.23, 0.55) * 0.96 : 1)
          : 1,
    );
    p.anchor.visible = !onFoot || pos.z < 0.55;
    let phase = (now - toss) / 1000;
    if (p === selected && toss && phase < 2) {
      p.toy.position.y =
        0.045 + 0.17 * Math.abs(Math.sin(phase * 7)) * (1 - phase / 2);
      p.g.position.y = 0.07 * Math.abs(Math.sin(phase * 7));
    }
    const marker = p.halo.getWorldPosition(new V()).project(view);
    p.pin.hidden =
      !!selected ||
      marker.z > 1 ||
      marker.z < -1 ||
      Math.abs(marker.x) > 0.92 ||
      Math.abs(marker.y) > 0.84 ||
      (onFoot ? pos.y < 0.62 || pos.z > 0.35 : !inside && pos.z < 0.42 * zoom);
    if (!p.pin.hidden) {
      p.pin.style.left = ((marker.x + 1) * innerWidth) / 2 + "px";
      p.pin.style.top = ((1 - marker.y) * innerHeight) / 2 - 12 + "px";
    }
  });
  renderer.render(scene, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A traveller with a berry beret, cape and winged satchel.
const traveller = group(scene),
  doll = group(traveller),
  limbs = [];
const peach = 0xffdbc1,
  hair = 0xfaa444,
  hat = 0xe14365;
ball(traveller, 0x8168aa, 0, 0, 0, 0.101, 0.009, 0.073);
for (let side of [-1, 1]) {
  let leg = group(doll, 0.033 * side, 0.088, 0);
  limbs.push(leg);
  ball(leg, peach, 0, -0.038, 0, 0.023, 0.05, 0.023);
  ball(leg, hat, 0, -0.067, 0.01, 0.028, 0.023, 0.037);
  ball(doll, peach, side * 0.075, 0.124, 0, 0.02, 0.05, 0.022).rotation.z =
    0.42 * side;
}
cone(doll, 0x8dbaff, 0, 0.125, 0, 0.089, 0.119, 0.047, 32);
ball(doll, cream, 0, 0.173, 0, 0.082, 0.024, 0.07);
ball(doll, 0xc65967, 0, 0.131, -0.065, 0.053, 0.048, 0.022);
ball(doll, gold, 0, 0.14, -0.089, 0.01);
ball(doll, hair, 0, 0.265, -0.024, 0.13, 0.125, 0.116);
ball(doll, peach, 0, 0.256, 0.031, 0.11, 0.096, 0.093);
for (let side of [-1, 1]) {
  ball(doll, hair, 0.11 * side, 0.221, -0.019, 0.044, 0.071, 0.057);
  ball(doll, 0x372142, 0.044 * side, 0.251, 0.117, 0.014, 0.021, 0.008);
  ball(doll, cream, 0.044 * side, 0.259, 0.124, 0.004);
  ball(doll, 0xff918b, 0.067 * side, 0.233, 0.101, 0.017, 0.009, 0.007);
}
for (let i = -2; i <= 2; i++)
  ball(doll, hair, i * 0.043, 0.324, 0.092 - i * i * 0.012, 0.04, 0.041, 0.03);
ball(doll, hat, 0.025, 0.377, -0.008, 0.126, 0.047, 0.117).rotation.z = -0.26;
ball(doll, hat, 0.04, 0.422, 0, 0.014, 0.018, 0.013);
const room = group(scene);
room.rotation.x = 0.46;
cube(room, 0x97b9f3, 0, -0.04, 0, 1.76, 0.08, 1.39);
cube(room, 0xfebdd9, 0, 0.37, -0.69, 1.76, 0.75, 0.04);
for (let side of [-1, 1]) {
  cube(room, 0xcca5e7, side * 0.87, 0.37, 0, 0.04, 0.75, 1.4);
  cube(room, cream, side * 0.87, 0.76, 0, 0.06, 0.04, 1.42);
  ball(room, 0xaa76af, 0.55 * side, 0.09, -0.38, 0.242, 0.104, 0.201);
  ball(room, 0xffedde, 0.55 * side, 0.15, -0.36, 0.195, 0.07, 0.159);
  ball(room, 0xff96b8, 0.55 * side, 0.239, -0.46, 0.126, 0.089, 0.063);
}
cube(room, cream, 0, 0.74, -0.69, 1.8, 0.05, 0.07);
ball(room, 0xe687ac, 0, 0.005, 0.09, 0.57, 0.013, 0.374);
ball(room, 0xffd4dc, 0, 0.016, 0.09, 0.515, 0.012, 0.327);
ring(room, 0.216, 0.025, 0.435, cream).position.z = -0.65;
const paneMap = new T.TextureLoader().load("./dusk.png");
paneMap.colorSpace = T.SRGBColorSpace;
paneMap.repeat.set(0.6, 0.75);
paneMap.offset.set(0.4, 0.05);
const pane = new T.Mesh(
  new T.CircleGeometry(0.216, 64),
  new T.MeshBasicMaterial({ map: paneMap }),
);
pane.position.set(0, 0.435, -0.655);
room.add(pane);
for (let i = -8; i <= 8; i++) {
  cube(room, 0xc6c2f8, i * 0.1, 0, 0, 0.002, 0.003, 1.39);
  if (Math.abs(i) < 7) cube(room, 0xc6c2f8, 0, 0, i * 0.1, 1.76, 0.003, 0.002);
}
for (let i = 0; i < 7; i++) {
  const bubble = ball(
    room,
    cream,
    0.71 * Math.cos(i * 2.55),
    0.65 + 0.12 * Math.sin(i * 2.55),
    -0.35 + 0.35 * Math.sin(i),
    0.022 + 0.012 * (i % 3),
  );
  bubble.material = chrome;
}
cube(room, cream, 0, 0.435, -0.635, 0.014, 0.403, 0.016);
cube(room, cream, 0, 0.435, -0.635, 0.405, 0.014, 0.016);
for (let i = -8; i <= 8; i++)
  ball(
    room,
    0xffec91,
    i * 0.098,
    0.67 - 0.15 * Math.cos(i * 0.23),
    -0.613,
    0.022,
  );
for (let i = 0; i < 4; i++)
  ball(
    room,
    [rose, teal, cream, gold][i],
    -0.66 + i * 0.062,
    0.046,
    0.33 + 0.06 * Math.sin(i * 2),
    0.048,
  );
room.visible = traveller.visible = false;
const plane = new T.Quaternion().setFromEuler(new T.Euler(-pi / 2, 0, 0));
const surface = new T.Quaternion(),
  localPos = new V();
let last = 0,
  steps = 0,
  near = -1;
function stopWalking() {
  document.body.classList.remove("exploring", "indoors");
  const p = animals[0];
  if (p && walking) {
    planet.add(p.anchor);
    p.anchor.position.copy(p.normal).multiplyScalar(1.055);
    p.anchor.quaternion.setFromUnitVectors(up, p.normal);
    p.follow = false;
    p.love = 0;
    p.hello = 0;
    closestTrail(p);
  }

  walking = inside = false;
  keys.clear();
  planet.visible = true;
  planet.position.x = 0;
  room.visible = traveller.visible = false;
  $("neighbors").hidden = true;
  $("hud").hidden = $("pad").hidden = true;
  resize();
}
function begin() {
  panel.close();
  overview();
  walking = true;
  document.body.classList.add("exploring");
  const p = animals[0];
  p.follow = false;
  p.greeted = true;
  p.hello = 1.55;
  p.way = null;
  p.pause = 0;
  p.deadline = 0;
  updateActions(p);
  target = null;
  goal = zoom = T.MathUtils.clamp((2.44 * innerWidth) / innerHeight, 1.07, 1.9);
  const offset = new V(-0.256, 0.243, 0.936).normalize();
  const landing = new T.Quaternion().setFromUnitVectors(p.normal, offset);
  for (let i = 0; i < 12; i++) {
    const pos = new V(0, 0, 1).applyQuaternion(landing.clone().invert());
    if (!p.blockers.some(([c, r]) => c.distanceTo(pos) < r - 0.045)) break;
    landing.premultiply(new T.Quaternion().setFromAxisAngle(offset, pi / 6));
  }
  surface.copy(landing);
  $("intro").hidden = true;
  $("tools").hidden = true;
  traveller.visible = true;
  $("hud").hidden = $("pad").hidden = false;
  doll.rotation.y = 0;
  updateWalk(performance.now());
}
const companions = group(room);
function interact() {
  if (!walking) return;
  if (!inside && near < 0) {
    const closest = houses
      .slice()
      .sort((a, b) => a.distanceTo(localPos) - b.distanceTo(localPos))[0];
    surface.setFromUnitVectors(closest, new V(0, 0, 1));
    surface.premultiply(
      new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -0.31),
    );
    updateWalk(performance.now());
    return;
  }
  inside = !inside;
  room.visible = inside;
  planet.visible = !inside;
  const p = animals[0];
  p.pause = 0;
  p.greeted = false;
  p.way = null;
  document.body.classList.toggle("indoors", inside);
  if (inside) {
    companions.add(p.anchor);
    p.indoor.set(-0.39, 0, -0.05);
  } else {
    planet.add(p.anchor);
    if (p.follow)
      p.normal.copy(
        new V(-0.25, 0.96, -0.12)
          .normalize()
          .applyQuaternion(planet.quaternion.clone().invert()),
      );
  }
  localPos.set(0, 0, 0.37);
}
$("act").onclick = interact;
$("exit").onclick = overview;
$("walk").onclick = begin;
const directions = {
  arrowup: "w",
  arrowdown: "s",
  arrowleft: "a",
  arrowright: "d",
};
window.addEventListener("keydown", (e) => {
  if (panel.open) return;
  if (inMap) {
    if (e.key === "ArrowLeft") $("prev").click();
    if (e.key === "ArrowRight") $("more").click();
    if (e.key.toLowerCase() === "w") {
      const item = atlas()[mapPage];
      if (item) {
        travel(item.i, item.j);
        begin();
      }
    }
    return;
  }
  const k = e.key.toLowerCase();
  if (k === "e" && !e.repeat) interact();
  if (k === "f" && !e.repeat) followSwitch();
  if (k === "r" && !e.repeat) petting();
  if (k === "escape") overview();
  if (["w", "a", "s", "d"].includes(directions[k] || k)) {
    if (!walking) begin();
    keys.add(directions[k] || k);
    e.preventDefault();
  }
});
window.onkeyup = (e) => {
  let k = e.key.toLowerCase();
  keys.delete(directions[k] || k);
};
window.onblur = () => keys.clear();
document.querySelectorAll("[data-key]").forEach((btn) => {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    keys.add(btn.dataset.key);
  };
  btn.onlostpointercapture = () => keys.delete(btn.dataset.key);
});
function updateWalk(now) {
  let dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (!walking) return;
  const x = Number(keys.has("d")) - Number(keys.has("a")),
    z = Number(keys.has("s")) - Number(keys.has("w"));
  const speed = panel.open ? 0 : (dt * 0.54) / (Math.hypot(x, z) || 1);
  if ((x || z) && speed) {
    doll.rotation.y = Math.atan2(x, z);
    steps += dt * 13;
  } else steps = 0;
  limbs[0].rotation.x = Math.sin(steps) * 0.62;
  limbs[1].rotation.x = -limbs[0].rotation.x;
  doll.position.y = 0.012 * Math.abs(Math.sin(steps));
  const center = (innerWidth * 0.5 - ox) / scale;
  if (inside) {
    localPos.x = T.MathUtils.clamp(localPos.x + x * speed, -0.73, 0.73);
    localPos.z = T.MathUtils.clamp(localPos.z + z * speed, -0.24, 0.58);
    room.scale.setScalar(
      Math.min(innerWidth * 0.43, innerHeight * 0.385) / scale,
    );
    room.position.set(center, -0.16 * room.scale.x, 0);
    room.updateMatrixWorld(true);
    traveller.position.copy(room.localToWorld(localPos.clone()));
    traveller.scale.copy(room.scale);
    traveller.quaternion.copy(room.quaternion);
  } else {
    const delta = new T.Quaternion().setFromEuler(
      new T.Euler(-z * speed, -x * speed, 0),
    );
    const next = surface.clone().premultiply(delta).normalize();
    const normal = new V(0, 0, 1).applyQuaternion(next.clone().invert());
    if (!houses.some((h) => h.distanceTo(normal) < 0.214)) surface.copy(next);
    localPos.set(0, 0, 1).applyQuaternion(surface.clone().invert());
    near = houses.findIndex((h) => h.distanceTo(localPos) < 0.49);
    planet.quaternion.copy(plane).multiply(surface);
    planet.position.set(0, 0, 0);
    traveller.position
      .set(0, 0, 1.067)
      .applyQuaternion(plane)
      .add(planet.position);
    traveller.quaternion.identity();
    traveller.scale.setScalar(0.73);
  }
  $("neighbors").hidden = inside;
  $("where").textContent = titleOf(animals[0]) + (inside ? " · 温暖小屋" : "");
  const action = inside ? "出门" : near >= 0 ? "进入小屋" : "去小屋";
  if ($("action").textContent !== action) $("action").textContent = action;
  $("hint").textContent =
    innerWidth <= 740
      ? inside
        ? "方向键移动"
        : "拖动转向"
      : inside
        ? "WASD 移动"
        : "WASD 移动　·　拖动转向";
}
function persist() {
  localStorage.setItem("havenProfiles", JSON.stringify(profiles));
}
const roomWalls = [],
  orbitWindow = new T.TextureLoader().load("./orbit.png");
orbitWindow.colorSpace = T.SRGBColorSpace;
orbitWindow.repeat.set(0.46, 0.81);
orbitWindow.offset.set(0.5, 0);
let swipeX = null;
$("galaxy").addEventListener(
  "touchstart",
  (e) => {
    swipeX = e.touches[0].clientX;
  },
  { passive: true },
);
$("galaxy").addEventListener(
  "touchend",
  (e) => {
    if (swipeX !== null && Math.abs(e.changedTouches[0].clientX - swipeX) > 68)
      (e.changedTouches[0].clientX > swipeX ? $("prev") : $("more")).click();
    swipeX = null;
  },
  { passive: true },
);
let currentPet = 0,
  mapPage = 0,
  activeSet = sets[0],
  inMap = false;
const localOwner = () =>
  Math.max(
    0,
    profiles.findIndex(
      (p) => !p.guest && p.owner === localStorage.getItem("activeOwner"),
    ),
  );
const namedTheme = { 栗子: 0, 布丁: 1, 雪团: 2, 芝麻: 3, 云朵: 4 };
const safeTheme = (t) => Number.isInteger(t) && t >= 0 && t < worlds.length;
function normalizeWorlds() {
  let count = 0;
  for (const pr of profiles)
    for (const p of pr.pets) {
      if (!safeTheme(p.theme))
        p.theme = Object.hasOwn(namedTheme, p.name)
          ? namedTheme[p.name]
          : count % worlds.length;
      if (typeof p.title !== "string") p.title = "";
      count++;
    }
}
const titleOf = (p) => p.title || worlds[p.theme].name;
const atlas = () =>
  profiles.flatMap((pr, i) => pr.pets.map((p, j) => ({ p, i, j, pr })));
function mapMode(value) {
  inMap = value;
  document.body.classList.toggle("universe", value);
  $("galaxy").hidden = !value;
  $("travel").innerHTML =
    (value ? glyph("book") : glyph("planet")) +
    (value ? "星球名册" : "星球地图");
  $("add").hidden = false;
}
function openMap(page) {
  panel.close();
  overview();
  $("toast").hidden = true;
  mapMode(true);
  const list = atlas(),
    count = list.length;
  if (page === undefined)
    page = list.findIndex((e) => e.i === current && e.j === currentPet);
  mapPage = Math.max(0, Math.min(count - 1, page));
  $("nodes").replaceChildren();
  const entries = [...list.slice(mapPage), ...list.slice(0, mapPage)].slice(
    0,
    5,
  );
  for (const [idx, { p, i, j, pr }] of entries.entries()) {
    const node = document.createElement("button");
    node.className = "world";
    node.style.setProperty("--tone", worlds[p.theme].color);
    node.innerHTML =
      '<img alt="" draggable="false"><span class="label"><i></i><strong><b></b><span></span></strong></span>';
    node.querySelector("img").src = "star" + p.theme + ".webp";
    node.querySelector("i").innerHTML = face(p);
    node.querySelector("b").textContent = titleOf(p);
    node.querySelector(".label span").textContent =
      p.name + "  ·  " + (pr.guest ? "访客 " : "") + pr.owner + "的伙伴";
    node.onclick = () => travel(i, j);
    node.onmouseenter = () => {
      if (innerWidth > 740) $("subtitle").textContent = worlds[p.theme].tag;
    };
    node.onmouseleave = () => ($("subtitle").textContent = mapText);
    $("nodes").append(node);
  }
  $("subtitle").textContent = mapText;
  $("counter").textContent =
    String(mapPage + 1).padStart(2, "0") +
    "  /  " +
    String(count).padStart(2, "0");
  $("pages").hidden = count <= 1;
  $("go").textContent = list.length
    ? "回到 " + profiles[current].pets[currentPet].name + " 的星球"
    : "创建第一颗星球";
  $("go").insertAdjacentHTML("afterbegin", glyph("house"));
  $("go").onclick = () =>
    list.length ? travel(current, currentPet) : createPlanet();
  $("prev").onclick = () => openMap((mapPage + count - 1) % count);
  $("more").onclick = () => openMap((mapPage + 1) % count);
  $("constellation").textContent =
    "共 " + list.length + " 颗星球　·　点击星球探访";
}
const mapText = "每一颗星球，都住着一位想念的伙伴。";
function travel(index, j = 0) {
  panel.close();
  mapMode(false);
  overview();
  $("activity").textContent = "";
  $("walkingStatus").textContent = "";
  const profile = profiles[index],
    record = profile.pets[j];
  current = index;
  currentPet = j;
  if (!profile.guest) {
    localStorage.setItem("activeOwner", profile.owner);
    localStorage.setItem("activePetIndex", String(j));
  }
  for (const p of animals) {
    planet.remove(p.anchor);
    p.pin.remove();
    p.anchor.traverse((obj) => {
      if (obj.geometry && ![rock, box, sphere].includes(obj.geometry))
        obj.geometry.dispose();
    });
  }
  animals.length = 0;
  activeSet.root.removeFromParent();
  activeSet = getWorld(record.theme);
  houses.splice(0, houses.length, ...activeSet.houses);
  planet.add(activeSet.root);
  const pet = { ...record, a: 0.27, b: 0.225 };
  animals.push(pet);
  makePet(pet);
  const style = worlds[record.theme];
  document.body.dataset.theme = record.theme;
  haze.color.set(style.fog);
  dust.material.color.set(style.color).lerp(new T.Color(0xffffff), 0.52);
  dust.material.size = record.theme === 2 ? 13 : 9;
  $("introName").textContent = titleOf(pet);
  $("introName").classList.toggle("long", titleOf(pet).length > 5);
  $("identity").textContent =
    (profile.guest ? "探访 · " : "") + profile.owner + "的伙伴  /  " + pet.name;
  $("introText").textContent = style.tag;
  $("visit").textContent = "找" + pet.name;
  $("avatar").innerHTML = face(pet);
  $("petname").textContent = pet.name;
  $("identity").textContent = profile.owner + "的伙伴";
  $("edit").hidden = profile.guest;
  $("where").textContent = titleOf(pet);
  const stars = atlas(),
    slot = stars.findIndex((entry) => entry.i === index && entry.j === j);
  $("neighbors").replaceChildren();
  for (let step = 1; step <= Math.min(2, stars.length - 1); step++) {
    const friend = stars[(slot + step) % stars.length];
    const node = document.createElement("button");
    node.title = "前往" + friend.p.name + "的" + titleOf(friend.p);
    node.setAttribute("aria-label", node.title);
    node.innerHTML =
      '<img alt="" src="star' + friend.p.theme + '.webp"><span></span>';
    node.querySelector("span").textContent = friend.p.name;
    node.onclick = () => {
      travel(friend.i, friend.j);
      begin();
    };
    $("neighbors").append(node);
  }
  const shade = [0xfebdd9, 0x89c4a2, 0x8db4f2, 0x78d9ea, 0xffc588][
    record.theme
  ];
  room.children[1].material = roomWalls[record.theme] ??=
    new T.MeshStandardMaterial({ color: shade });
  pane.material.map = record.theme === 0 ? paneMap : orbitWindow;

  $("tools").hidden = false;
  $("nextStar").innerHTML = "下一颗星球" + glyph("right");
  planet.quaternion.identity();
  zoom = 0.71;
  goal = 1;
  toss = 0;
  canvas.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 550 });
}
function nextStar() {
  const list = atlas();
  const { i, j } =
    list[
      (list.findIndex((e) => e.i === current && e.j === currentPet) + 1) %
        list.length
    ];
  travel(i, j);
}
$("nextStar").onclick = nextStar;
$("share").onclick = share;
$("travel").onclick = () => (inMap ? directory() : openMap());
$("logo").onclick = () => openMap();
function button(label, fn) {
  const b = document.createElement("button");
  b.className = "row";
  b.textContent = label;
  b.onclick = fn;
  article.append(b);
  return b;
}
function directory() {
  show("星球名册", "<p>按主人寻找伙伴，或导入朋友的星球。</p>");
  button("＋ 为新主人创建星球", () => createPlanet(true));
  button("用探访码串门", importWorld);
  profiles.forEach((pr, i) => {
    const head = document.createElement("h3");
    head.textContent =
      pr.owner +
      (pr.guest ? " · 探访快照" : "") +
      "　/　" +
      pr.pets.length +
      " 颗星球";
    article.append(head);
    pr.pets.forEach((p, j) => {
      const b = button(p.name + "　·　" + titleOf(p) + "　→", () =>
        travel(i, j),
      );
      const img = document.createElement("img");
      img.width = 47;
      img.src = "star" + p.theme + ".webp";
      img.alt = "";
      b.prepend(img);
    });
    if (!pr.guest)
      button("＋ 给" + pr.owner + "的伙伴建星球", () => createPlanet(false, i));
  });
}
function share() {
  const pr = profiles[current];
  show(
    "星球探访码",
    '<p>仅包含这颗星球的风格、主人昵称和这位伙伴的资料。拥有网站访问权限的人可以导入这份快照。</p><textarea readonly></textarea><button id="copy">复制探访码</button>',
  );
  const field = article.querySelector("textarea");
  field.value = btoa(
    encodeURIComponent(
      JSON.stringify({ owner: pr.owner, pets: [pr.pets[currentPet]] }),
    ),
  );
  $("copy").onclick = async () => {
    field.select();
    try {
      await navigator.clipboard.writeText(field.value);
      $("copy").textContent = "已复制";
    } catch {
      $("copy").textContent = "已选中，请手动复制";
    }
  };
}
function importWorld() {
  show(
    "导入星球",
    '<textarea placeholder="粘贴探访码"></textarea><button id="import">前往探访</button>',
  );
  $("import").onclick = () => {
    try {
      const data = JSON.parse(
        decodeURIComponent(
          atob(article.querySelector("textarea").value.trim()),
        ),
      );
      if (
        typeof data.owner !== "string" ||
        !data.owner.trim() ||
        !Array.isArray(data.pets) ||
        !data.pets.length ||
        data.pets.length > 60
      )
        throw Error();
      const pets = data.pets.map((p) => {
        if (
          typeof p.text !== "string" ||
          typeof p.name !== "string" ||
          !p.name.trim() ||
          !["小猫", "小狗", "兔子"].includes(p.type)
        )
          throw Error();
        const pet = {
          name: p.name.slice(0, 8),
          type: p.type,
          text: p.text.slice(0, 160),
          a: 0.27,
          b: 0.225,
          upright: p.upright,
          stripes: !!p.stripes,
          theme: p.theme,
          title: typeof p.title === "string" ? p.title.slice(0, 8) : "",
          color: "#ffdfb1",
        };
        for (const key of ["eye", "color", "collar", "ear", "patch"])
          if (/^#[a-f0-9]{6}$/i.test(p[key])) pet[key] = p[key];
        return pet;
      });
      const owner = data.owner.slice(0, 8);
      profiles.push({ owner, pets, guest: true });
      normalizeWorlds();
      const match = profiles.findIndex(
        (q) =>
          q.guest &&
          q.owner === owner &&
          JSON.stringify(q.pets) === JSON.stringify(pets),
      );
      if (match !== profiles.length - 1) profiles.pop();
      persist();
      travel(match);
    } catch {
      $("import").textContent = "探访码无效，请重新粘贴";
    }
  };
}
$("info").onclick = () =>
  show(
    "星屿来信",
    "<p>一位主人可以拥有多颗星球，每颗星球住着一只伙伴。用星图下方的箭头切换中心星球。点击星球进入，拖动旋转，点名字看故事或送玩具。</p><p>选择「开始漫步」，用 WASD 或方向键移动，拖动转向。按 F 呼唤伙伴一起走，再按一次让它自由玩耍。走近按 R 摸摸。按 E 靠近小屋，再按 E 进门。点击天空中的小星球，可以直接去邻居家。</p><p>「创建星球」可以选择主人、描述伙伴并挑选风格。外形按关键词搭配。资料保存在当前浏览器，探访码分享的是单颗星球的快照。</p>",
  );
function describe(text, kind) {
  const type = /兔/.test(text)
    ? "兔子"
    : /猫|英短|美短|布偶|暹罗|狸花/.test(text)
      ? "小猫"
      : /犬|狗|柴犬|金毛|泰迪|柯基|萨摩耶|边牧|比熊/.test(text)
        ? "小狗"
        : kind;
  const fur = text.replace(
    /(蓝|绿|金|棕|黑)色?(的)?(眼睛|眼|瞳|项圈|围巾|蝴蝶结)/g,
    "",
  );
  const color = /奶牛|黑白|白底|三花/.test(fur)
    ? "#ffefd9"
    : /黑/.test(fur)
      ? "#403546"
      : /灰|银|蓝猫/.test(fur)
        ? "#8b91ac"
        : /橘|橙|金毛|黄|姜/.test(fur)
          ? "#f3a146"
          : /白|比熊|萨摩/.test(fur)
            ? "#fff8ed"
            : /棕|咖啡|巧克力|泰迪/.test(fur)
              ? "#995c42"
              : "#dfaf7c";
  const patch = /奶牛|黑白|黑斑|黑耳/.test(text)
    ? "#403340"
    : /三花|橘斑|花猫/.test(text)
      ? "#df873c"
      : undefined;
  return {
    type,
    color,
    patch,
    ear: patch || color,
    eye: /蓝眼|蓝色的?眼|蓝瞳/.test(text)
      ? "#306cb1"
      : /绿眼|绿瞳/.test(text)
        ? "#167765"
        : "#312638",
    upright:
      type !== "兔子" &&
      !/垂耳|折耳/.test(text) &&
      (type === "小猫" || /立耳|尖耳|柴犬|柯基/.test(text)),
    stripes: /虎斑|条纹|狸花|橘猫/.test(text),
    collar: /蓝色?的?(项圈|围巾)/.test(text) ? "#5099ee" : "#de6679",
  };
}
function stylePicker(theme) {
  return (
    "<fieldset><legend>星球风格</legend>" +
    worlds
      .map(
        (w, i) =>
          '<label><input type="radio" name="styleKey" value="' +
          i +
          '" ' +
          (i === theme ? "checked" : "") +
          '><img alt="" src="star' +
          i +
          '.webp">' +
          w.name +
          "</label>",
      )
      .join("") +
    '</fieldset><label>星球名字（选填）<input maxlength="8" name="worldName" placeholder="' +
    worlds[theme].name +
    '"></label>'
  );
}
function setStyle(form) {
  form.addEventListener(
    "change",
    () => (form.worldName.placeholder = worlds[form.styleKey.value].name),
  );
}
$("edit").onclick = () => {
  const pr = profiles[current],
    p = pr.pets[currentPet];
  if (pr.guest) return;
  show(
    "装扮星球",
    "<form>" +
      stylePicker(p.theme) +
      '<button class="gold">保存风格</button></form>',
  );
  const form = article.querySelector("form");
  form.worldName.value = p.title;
  setStyle(form);
  form.onsubmit = (e) => {
    e.preventDefault();
    p.theme = +form.styleKey.value;
    p.title = form.worldName.value.trim();
    persist();
    travel(current, currentPet);
  };
};
$("add").onclick = () => createPlanet();
function createPlanet(newOwner = false, index = localOwner()) {
  const theme = atlas().length % worlds.length;
  show(
    "创建星球",
    '<form><label>主人<select name="who"></select></label><input name="owner" placeholder="新主人的昵称" maxlength="8"><div class="pair"><label>伙伴名字<input name="pet" maxlength="8" required></label><label>种类<select name="kind"><option>小狗</option><option>小猫</option><option>兔子</option></select></label></div><label>描述它的模样和习惯<textarea name="memory" required maxlength="150" placeholder="一只蓝眼睛、戴蓝项圈的橘猫，喜欢在窗台晒太阳"></textarea></label><div id="traits"></div>' +
      stylePicker(theme) +
      '<button class="gold">生成并入住</button></form>',
  );
  const form = article.querySelector("form");
  setStyle(form);
  profiles.forEach((pr, i) => {
    if (!pr.guest) form.who.add(new Option(pr.owner, i));
  });
  form.who.add(new Option("＋ 新主人", "new"));
  form.who.value = newOwner ? "new" : String(index);
  form.who.onchange = () => {
    form.owner.required = form.who.value === "new";
    form.owner.hidden = form.owner.disabled = !form.owner.required;
    form.owner.setCustomValidity("");
  };
  form.who.onchange();
  form.oninput = () => {
    [form.pet, form.memory, form.owner].forEach((e) => e.setCustomValidity(""));
    const p = describe(form.memory.value, form.kind.value);
    $("traits").innerHTML =
      '<i style="background:' +
      p.color +
      '"></i> ' +
      p.type +
      (p.stripes ? " · 条纹" : "") +
      (p.patch ? " · 花斑" : "") +
      " · 天使光圈";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.pet.value.trim(),
      text = form.memory.value.trim(),
      owner = form.owner.value.trim();
    function invalid(el, msg) {
      el.setCustomValidity(msg);
      el.reportValidity();
    }
    if (!name) return invalid(form.pet, "请输入伙伴名字");
    if (!text) return invalid(form.memory, "请写下它的样子或习惯");
    let id = Number(form.who.value);
    if (form.who.value === "new") {
      if (!owner || profiles.some((pr) => !pr.guest && pr.owner === owner))
        return invalid(form.owner, "请填写新的昵称，已有主人可在上方选择");
      id = profiles.length;
      profiles.push({ owner, pets: [] });
    }
    const p = {
      name,
      text,
      a: 0.27,
      b: 0.225,
      ...describe(text, form.kind.value),
      theme: +form.styleKey.value,
      title: form.worldName.value.trim(),
    };
    profiles[id].pets.push(p);
    persist();
    travel(id, profiles[id].pets.length - 1);
    toast(name + " 已入住" + titleOf(p));
  };
}
normalizeWorlds();
persist();
const startOwner = localOwner(),
  startPet = Number(localStorage.getItem("activePetIndex"));
const first = atlas()[0];
if (first) {
  current = profiles[startOwner].pets.length ? startOwner : first.i;
  currentPet = profiles[current].pets[startPet] ? startPet : 0;
}
openMap();
// Fine static film grain sits behind the legible HUD.
const grain = document.createElement("canvas");
grain.width = grain.height = 160;
const grainCtx = grain.getContext("2d");
const pixels = grainCtx.createImageData(160, 160);
for (let i = 0; i < pixels.data.length; i += 4) {
  const tone = Math.random() > 0.5 ? 255 : 0;
  pixels.data.set([tone, tone, tone, Math.random() * 20], i);
}
grainCtx.putImageData(pixels, 0, 0);
$("film").style.backgroundImage = "url(" + grain.toDataURL() + ")";

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { specs } from "./specs.js";

const PX = 900;

// the Tron look: near-black bodies, yellow lines
let tron = false;
const GOLD = "#f6b500";

function skin(s, r) {
  if (tron) return tronSkin(s, r);
  const w = 2 * Math.PI * r;
  const k = Math.min(110, 3600 / Math.max(w, s.h));
  const c = document.createElement("canvas");
  c.width = Math.max(8, Math.round(w * k));
  c.height = Math.max(8, Math.round(s.h * k));
  const g = c.getContext("2d");
  const up = (m) => c.height - m * k; // meters from the bottom of the stage
  g.fillStyle = s.c;
  g.fillRect(0, 0, c.width, c.height);
  // faint panel seams
  g.fillStyle = "rgb(0 0 0 / 0.1)";
  for (let y = 0; y < s.h; y += Math.max(3, r * 2.4)) g.fillRect(0, up(y) - 1, c.width, Math.max(1, 0.03 * k));
  for (const [at, h, color] of s.bands ?? []) {
    g.fillStyle = color;
    g.fillRect(0, up(at + h), c.width, h * k);
  }
  if (s.checks) {
    const [at, color] = s.checks;
    const q = (w / 16) * k;
    g.fillStyle = color;
    for (let row = 0; row < 3; row++)
      for (let i = row % 2; i < 16; i += 2) g.fillRect(i * q, c.height * (1 - at) + row * q, q, q);
  }
  const mid = c.width / 2;
  if (s.swoosh) {
    g.fillStyle = s.swoosh;
    g.beginPath();
    g.moveTo(mid - w * 0.24 * k, up(0));
    g.bezierCurveTo(mid + w * 0.26 * k, up(s.h * 0.3), mid - w * 0.3 * k, up(s.h * 0.55), mid + w * 0.05 * k, up(s.h * 0.86));
    g.bezierCurveTo(mid - w * 0.06 * k, up(s.h * 0.6), mid + w * 0.42 * k, up(s.h * 0.4), mid + w * 0.2 * k, up(0));
    g.fill();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (s.text) {
    const size = 2 * r * (s.size ?? 0.6) * k;
    g.fillStyle = s.color;
    g.font = `700 ${size}px "Helvetica Neue", "PingFang SC", sans-serif`;
    // letters stacked one under the other, as on the real vehicles
    const step = size * 1.12;
    const top = c.height * (1 - s.at) - (step * (s.text.length - 1)) / 2;
    [...s.text].forEach((ch, i) => g.fillText(ch, mid, top + i * step));
  }
  if (s.label) {
    g.fillStyle = s.color;
    g.font = `700 ${(2 * r * 1.05 * k) / Math.max(2.6, s.label.length * 0.62)}px "Helvetica Neue", sans-serif`;
    g.fillText(s.label, mid, c.height * 0.36);
  }
  if (s.flag) {
    const fw = r * 0.95 * k;
    const fh = fw * 0.66;
    const x = mid - fw / 2;
    const y = c.height * 0.4;
    if (s.flag === "cn") {
      g.fillStyle = "#d2232a";
      g.fillRect(x, y, fw, fh);
      g.fillStyle = "#ffde00";
      g.font = `${fh * 0.5}px sans-serif`;
      g.fillText("★", x + fw * 0.2, y + fh * 0.32);
    } else if (s.flag === "in") {
      ["#ff9933", "#ffffff", "#138808"].forEach((col, i) => {
        g.fillStyle = col;
        g.fillRect(x, y + (i * fh) / 3, fw, fh / 3);
      });
      g.strokeStyle = "#000080";
      g.lineWidth = fh * 0.03;
      g.beginPath();
      g.arc(mid, y + fh / 2, fh * 0.13, 0, 7);
      g.stroke();
    } else {
      g.fillStyle = "#fff";
      g.fillRect(x, y, fw, fh);
      g.fillStyle = "#bc002d";
      g.beginPath();
      g.arc(mid, y + fh / 2, fh * 0.3, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

function tronSkin(s, r) {
  const w = 2 * Math.PI * r;
  const k = Math.min(110, 3600 / Math.max(w, s.h));
  const c = document.createElement("canvas");
  c.width = Math.max(8, Math.round(w * k));
  c.height = Math.max(8, Math.round(s.h * k));
  const g = c.getContext("2d");
  const line = Math.max(1.5, 0.007 * tall * k);
  g.fillStyle = "#101010";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "rgb(246 181 0 / 0.3)";
  for (let i = 0; i < 12; i++) g.fillRect(((i + 0.5) / 12) * c.width - line / 4, 0, line / 2, c.height);
  const step = r * 2;
  for (let y = step; y < s.h - step / 2; y += step) g.fillRect(0, c.height - y * k, c.width, line / 2);
  g.fillStyle = GOLD;
  g.fillRect(0, 0, c.width, line);
  g.fillRect(0, c.height - line, c.width, line);
  if (s.text) {
    const size = 2 * r * (s.size ?? 0.6) * k;
    const each = size * 1.12;
    const top = c.height * (1 - s.at) - (each * (s.text.length - 1)) / 2;
    g.fillStyle = "#101010";
    g.fillRect(c.width / 2 - size * 0.6, top - size * 0.7, size * 1.2, each * s.text.length + size * 0.3);
    g.fillStyle = GOLD;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 ${size}px "Helvetica Neue", "PingFang SC", sans-serif`;
    [...s.text].forEach((ch, i) => g.fillText(ch, c.width / 2, top + i * each));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
let tall = 50;

/** unlit, with a bright edge where the surface turns away */
function tronPaint(map, fill = "vec3(0.005)") {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { map: { value: map ?? null }, has: { value: map ? 1 : 0 } },
    vertexShader: "varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float has; varying vec2 vUv; varying vec3 vN;
      void main(){ vec3 c = has > 0.5 ? texture2D(map, vUv).rgb : ${fill};
      float e = pow(1.0 - abs(normalize(vN).z), 3.5);
      gl_FragColor = vec4(mix(c, vec3(0.92, 0.46, 0.0), clamp(e * 1.25, 0.0, 1.0)), 1.0);
      #include <colorspace_fragment>
      }`,
  });
}

const dark = (c) => new THREE.Color(c).getHSL({}).l < 0.15;
const paint = (o) => tron ? tronPaint(o.map) : new THREE.MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.35, ...o });

function tube(s) {
  const top = s.t ?? s.r;
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(top, s.r, s.h, 128, 1, false, Math.PI),
    paint({ map: skin(s, Math.max(top, s.r)), roughness: dark(s.c) ? 0.32 : 0.42 }),
  );
  m.position.y = s.h / 2;
  return m;
}
function nose({ h, r, c, cone }) {
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    pts.push(new THREE.Vector2(i === 48 ? 0.0001 : r * (cone ? 1 - 0.86 * t ** 1.15 : (1 - t ** 1.9) ** 0.72), h * t));
  }
  if (cone) pts.push(new THREE.Vector2(0.0001, h * 1.015));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 128), paint({ color: c, roughness: dark(c) ? 0.32 : 0.42 }));
}
function bell(r) {
  const pts = [];
  for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector2(r * (1 - 0.62 * (i / 16) ** 1.7), (i / 16) * r * 1.7));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), tron ? tronPaint() : new THREE.MeshStandardMaterial({ color: "#4a4744", metalness: 0.85, roughness: 0.4, side: THREE.DoubleSide }));
  m.position.y = -r * 1.5;
  return m;
}
const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [Math.cos(turn + (i / n) * 2 * Math.PI) * r, Math.sin(turn + (i / n) * 2 * Math.PI) * r]);

function build(spec) {
  const g = new THREE.Group();
  let y = 0;
  for (const s of spec.stages) {
    const m = tube(s);
    m.position.y += y;
    y += s.h;
    g.add(m);
  }
  if (spec.nose) {
    const m = nose(spec.nose);
    m.position.y = y;
    g.add(m);
  }
  const R = spec.stages[0].r;
  const n = spec.engines;
  const er = n === 1 ? R * 0.55 : n <= 3 ? R * 0.4 : n === 4 ? R * 0.38 : R * 0.26;
  for (const [x, z] of n === 1 ? [[0, 0]] : ring(n > 4 ? n - 1 : n, R * (n > 4 ? 0.68 : 0.52), n === 2 ? 0 : Math.PI / 6)) {
    const b = bell(er);
    b.position.x = x;
    b.position.z = z;
    g.add(b);
  }
  if (spec.boost) {
    const b = spec.boost;
    const turn = b.n === 2 ? 0 : b.n === 4 ? Math.PI / 4 : Math.PI / 6;
    for (const [x, z] of ring(b.n, R + b.r * 1.04, turn)) {
      const s = new THREE.Group();
      const cap = b.r * 2.4;
      s.add(tube({ ...b, h: b.h - cap }));
      const top = nose({ h: cap, r: b.r, c: b.c });
      top.position.y = b.h - cap;
      s.add(top, bell(b.r * 0.6));
      s.position.set(x, 0, z);
      g.add(s);
    }
  }
  if (spec.cones) {
    const b = spec.cones;
    for (const [x, z] of ring(b.n, 1, 0.42)) {
      const s = new THREE.Group();
      const low = tube({ h: b.h * 0.34, r: b.r, t: b.r * 0.86, c: b.c2 });
      const high = tube({ h: b.h * 0.66, r: b.r * 0.86, t: 0.12, c: b.c });
      high.position.y += b.h * 0.34;
      s.add(low, high, bell(b.r * 0.5));
      s.position.set(x * (R + b.r), 0, z * (R + b.r));
      // each one leans in against the core
      s.rotation.set(-z * 0.066, 0, x * 0.066);
      g.add(s);
    }
  }
  if (spec.fins) {
    const f = spec.fins;
    const shape = new THREE.Shape([[0, 0], [f.w, 0], [f.w, f.h * 0.3], [0, f.h]].map(([a, b]) => new THREE.Vector2(a, b)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
    const out = spec.boost ? R + spec.boost.r * 2 : R;
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, tron ? tronPaint(null, "vec3(0.42, 0.21, 0.0)") : paint({ color: f.c }));
      const a = (i / 4) * 2 * Math.PI + (f.at ? 0 : spec.boost ? Math.PI / 4 : 0.35);
      m.position.set(Math.cos(a) * out * 0.98, f.at ?? 0, Math.sin(a) * out * 0.98);
      m.rotation.y = -a;
      g.add(m);
    }
  }
  return g;
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const pm = new THREE.PMREMGenerator(renderer);
const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;

function shoot(spec) {
  tall = spec.stages.reduce((sum, s) => sum + s.h, 0);
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.32;
  const key = new THREE.DirectionalLight("#fff6ea", 2.6);
  key.position.set(-5, 3, 6);
  const rim = new THREE.DirectionalLight("#bfe0ff", 1.6);
  rim.position.set(8, 2, -2);
  scene.add(key, rim);
  const model = build(spec);
  scene.add(model);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const h = size.y * 1.01;
  const w = Math.max(size.x * 1.03, h * 0.05);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 500);
  cam.position.set(mid.x, mid.y, 200);
  cam.lookAt(mid);
  // drawn at double size and scaled down, for clean edges
  renderer.setSize(Math.round(((PX * 2) * w) / h), PX * 2, false);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL("image/png");
}

window.shots = (look) => {
  tron = look === "tron";
  renderer.toneMapping = tron ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  return Object.fromEntries(Object.entries(specs).map(([name, s]) => [name, shoot(s)]));
};
document.title = "ready";

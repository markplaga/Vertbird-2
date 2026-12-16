import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  clearSightline,
  buildWorld,
  mat,
  orange,
  black,
  rubber,
  white,
  metal,
  glass,
  yellow,
  red,
  add,
  group,
  mesh,
  box,
  ball,
  cyl,
  rod,
} from "./scenery.mjs";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { makeBoom } from "./boom.js";
import { makeRooms } from "./rooms.js";
import { set, display } from "./controls.js";
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(33, 1, 0.05, 100),
  renderer = new T.WebGLRenderer({ antialias: true }),
  V = T.Vector3,
  pi = Math.PI;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
document.body.append(renderer.domElement);
scene.environment = new T.PMREMGenerator(renderer).fromScene(
  new RoomEnvironment(),
  0.04,
).texture;
scene.environmentIntensity = 0.65;
const sun = new T.DirectionalLight(0xfff5df, 2.3);
sun.position.set(-4, 8, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -18,
  right: 18,
  top: 18,
  bottom: -18,
});
sun.shadow.normalBias = 0.008;
sun.shadow.radius = 3;
scene.add(sun);
function texture(size, paint) {
  let c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function decal(g, x, y, z, w, h, t, floor = false) {
  let o = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  o.castShadow = false;
  if (floor) o.rotation.x = -pi / 2;
  return o;
}
const floorMat = mat(0xd1cbc0, 0, 0.86);
floorMat.map = texture(512, (c, n) => {
  c.fillStyle = "white";
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 120000; i++) {
    c.fillStyle = "rgba(60,40,20,.045)";
    c.fillRect(Math.random() * n, Math.random() * n, 1, 1);
  }
});
floorMat.map.wrapS = floorMat.map.wrapT = T.RepeatWrapping;
floorMat.map.repeat.set(25, 25);
const ground = mesh(scene, new T.PlaneGeometry(120, 120), floorMat, 0, 0, 0);
ground.rotation.x = -pi / 2;
ground.castShadow = false;
scene.fog = new T.FogExp2(0xeeeae3, 0.022);
scene.background = new T.Color(0xeeeae3);
import {
  cm,
  radius as R,
  home as start,
  tipFrame,
  initial,
  step,
  hinge,
  axle,
} from "./dynamics.mjs";
decal(
  scene,
  0,
  0.004,
  0,
  21,
  21,
  texture(2048, (c) => {
    c.translate(1024, 1024);
    c.strokeStyle = "#897e6d80";
    c.lineWidth = 5;
    c.setLineDash([32, 24]);
    c.beginPath();
    c.arc(0, 0, (R * 2048) / 21, 0, 2 * pi);
    c.stroke();
  }),
  true,
);
const pad = group(scene, R * Math.sin(start), 0, R * Math.cos(start));
pad.rotation.y = start;
cyl(pad, rubber, 0, 0.03, 0, 0.97, 0.06);
cyl(pad, orange, 0, 0.066, 0, 0.96, 0.03);
cyl(pad, black, 0, 0.09, 0, 0.95, 0.03);
decal(
  pad,
  0,
  0.107,
  0,
  1.88,
  1.88,
  texture(1024, (c) => {
    c.translate(512, 512);
    c.strokeStyle = "white";
    c.lineWidth = 18;
    c.beginPath();
    c.arc(0, 0, 372, 0, pi * 2);
    c.stroke();
    c.fillStyle = "white";
    c.font = "bold 570px Arial";
    c.textAlign = "center";
    c.fillText("H", 0, 200);
    for (let i = 0; i < 32; i++) {
      c.rotate(pi / 16);
      c.fillStyle = "#ff731a";
      c.fillRect(-19, 421, 38, 50);
    }
  }),
  true,
);
function shadow(g, r) {
  decal(
    g,
    0,
    0.012,
    0,
    r,
    r,
    texture(128, (c) => {
      let a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      a.addColorStop(0, "#261700aa");
      a.addColorStop(1, "#26170000");
      c.fillStyle = a;
      c.fillRect(0, 0, 128, 128);
    }),
    true,
  );
}
shadow(pad, 2.8);
shadow(scene, 2.9);
const ivory = mat(0xfff2d8, 0.04, 0.34);
function housing(parent, w, d, h) {
  const geo = new RoundedBoxGeometry(w, h, d, 4, 0.06);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let scale = 1 - 0.14 * (pos.getY(i) / h + 0.5);
    pos.setX(i, pos.getX(i) * scale);
    pos.setZ(i, pos.getZ(i) * scale);
  }
  geo.computeVertexNormals();
  mesh(parent, geo, ivory, 0, h / 2, 0);
  box(parent, orange, 0, 0.044, 0, w + 0.012, 0.065, d + 0.012, 0.025);
}
housing(scene, 2.14, 2.36, 0.52);
cyl(scene, rubber, 0, 0.53, 0, 0.616, 0.044);
ball(scene, orange, 0, 0.553, 0, 0.57, 0.47, 0.57);
box(scene, black, 0, 0.245, 1.14, 1.64, 0.26, 0.03).rotation.x = -0.35;
decal(
  scene,
  0,
  0.245,
  1.165,
  1.48,
  0.2,
  texture(512, (c) => {
    c.fillStyle = "#ffca2d";
    c.font = "italic 900 82px Arial";
    c.textAlign = "center";
    c.scale(1, 4);
    c.fillText("VERTIBIRD", 256, 92);
  }),
).rotation.x = -0.35;
const panel = group(scene, R * 0.62 + 0.93, 0, R * 0.99 + 0.65);
panel.rotation.y = 0.13;
panel.scale.z = 0.78;
housing(panel, 1.38, 2.12, 0.43);
shadow(panel, 2.7);
box(scene, rubber, 0, 0.079, 1.219, 0.18, 0.113, 0.205, 0.025);
const lead = new T.CatmullRomCurve3([
  new V(0, 0.08, 0),
  new V(0, 0.08, 1.18),
  new V(0, 0.055, 1.75),
  new V(0.28, 0.05, 2.55),
  new V(R * 0.47, 0.05, R * 0.63),
  new V(panel.position.x - 0.21, 0.057, panel.position.z - 1.42),
  new V(panel.position.x - 0.1, 0.11, panel.position.z - 0.77),
]);
const flatLead = new T.TubeGeometry(lead, 60, 0.066, 12, false);
const leadPos = flatLead.attributes.position;
for (let j = 0; j <= 60; j++) {
  const y = lead.getPointAt(j / 60).y;
  for (let k = 0; k <= 12; k++) {
    const i = j * 13 + k;
    leadPos.setY(i, y + (leadPos.getY(i) - y) * 0.37 - 0.02);
  }
}
flatLead.computeVertexNormals();
mesh(scene, flatLead, rubber);
const sticks = [];
box(panel, black, 0, 0.435, 0, 1.12, 0.022, 1.73, 0.01);
decal(
  panel,
  0,
  0.45,
  0,
  1.1,
  1.7,
  texture(512, (c) => {
    c.fillStyle = "#db4717";
    c.fillRect(0, 370, 512, 142);
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "900 italic 62px Arial";
    c.fillText("VERTIBIRD", 256, 460);
    for (const x of [126, 386]) {
      c.font = "bold 30px Arial";
      c.fillText(x === 126 ? "POWER" : "PITCH", x, 44);
      for (let i = 0; i < 11; i++)
        c.fillRect(x - 92, 87 + 24 * i, i % 5 ? 23 : 42, 4);
    }
  }),
  true,
);
for (let side of [-1, 1]) {
  const x = side * 0.28;
  box(panel, rubber, x, 0.46, -0.17, 0.19, 0.03, 0.92);
  const lever = group(panel, x, 0.49, -0.17);
  sticks.push(lever);
  rod(lever, metal, [0, 0, 0], [0, 0.48, 0], 0.044);
  box(lever, orange, 0, 0.48, 0, 0.45, 0.16, 0.19, 0.045);
  for (let i = -3; i <= 3; i++)
    box(lever, orange, i * 0.051, 0.56, 0, 0.024, 0.018, 0.142);
  rod(lever, black, [-0.104, 0, 0], [0.104, 0, 0], 0.1);
}
const pivot = group(scene, 0, hinge, 0),
  attachment = group(pivot),
  heli = group(attachment, 0, -axle, 0),
  arm = group(pivot);
box(pivot, orange, 0, 0.08, 0, 0.36, 0.34, 0.5, 0.05);
rod(pivot, metal, [-0.2, 0, 0], [0.2, 0, 0], 0.067);
const flex = makeBoom(arm, metal, black);
const rotor = group(heli, 0, 0.98, 0),
  tail = group(heli, -1.72, 0.66, 0.09);
ball(heli, orange, 0, 0.465, 0, 0.66, 0.39, 0.375);
ball(heli, glass, 0.205, 0.536, 0, 0.493, 0.332, 0.361);
ball(heli, orange, -0.17, 0.705, 0, 0.456, 0.194, 0.304);
ball(heli, white, 0.05, 0.32, 0, 0.636, 0.174, 0.37);
ball(heli, orange, 0.03, 0.25, 0, 0.55, 0.135, 0.323);
rod(heli, orange, [-0.38, 0.48, 0], [-1.8, 0.64, 0], 0.16, 0.044);
for (let i = 0; i < 3; i++)
  rod(
    heli,
    white,
    [-1.23 - i * 0.11, 0.576 + i * 0.012, 0],
    [-1.29 - i * 0.11, 0.583 + i * 0.012, 0],
    0.094 - i * 0.009,
    0.089 - i * 0.009,
  );
box(heli, orange, -1.69, 0.756, 0, 0.179, 0.56, 0.055, 0.025).rotation.z = 0.33;
box(heli, orange, -1.48, 0.61, 0, 0.16, 0.04, 0.65);
for (let s of [-1, 1]) {
  box(heli, white, -1.48, 0.615, s * 0.31, 0.16, 0.055, 0.06);
  rod(heli, orange, [0.18, 0.79, s * 0.196], [0.22, 0.385, s * 0.325], 0.022);
  rod(heli, black, [0.18, 0.755, s * 0.252], [0.22, 0.41, s * 0.344], 0.012);
  for (let i = 0; i < 6; i++)
    box(
      heli,
      black,
      -0.49 + 0.036 * i,
      0.716,
      s * (0.226 + i * 0.011),
      0.019,
      0.11,
      0.016,
    ).rotation.z = -0.26;
  for (let x of [-0.285, 0.305])
    rod(heli, black, [x, 0.226, s * 0.18], [x - 0.04, 0.037, s * 0.301], 0.023);
  rod(
    heli,
    rubber,
    [-0.551, 0.038, s * 0.301],
    [0.48, 0.038, s * 0.301],
    0.031,
  );
  rod(heli, rubber, [0.48, 0.038, s * 0.301], [0.59, 0.109, s * 0.301], 0.031);
  ball(heli, metal, 0.59, 0.109, s * 0.301, 0.031, 0.031, 0.031);
  rod(heli, metal, [-0.48, 0.795, s * 0.14], [-0.68, 0.86, s * 0.14], 0.065);
  rod(heli, rubber, [-0.68, 0.86, s * 0.14], [-0.687, 0.863, s * 0.14], 0.05);
  for (let [x, w, m] of [
    [0.72, 1.28, black],
    [1.31, 0.11, yellow],
    [1.39, 0.05, rubber],
  ])
    box(rotor, m, x * s, 0, 0, w, 0.022, 0.118);
  box(tail, black, 0, s * 0.122, 0, 0.039, 0.245, 0.021);
  box(tail, yellow, 0, s * 0.232, 0.002, 0.042, 0.045, 0.024);
}
ball(tail, metal, 0, 0, 0, 0.05, 0.05, 0.05);
cyl(heli, metal, 0, 0.912, 0, 0.048, 0.178);
cyl(heli, black, 0, 0.9, 0, 0.128, 0.054);
cyl(rotor, metal, 0, 0.02, 0, 0.083, 0.06);
ball(heli, red, -0.36, 0.89, 0, 0.045, 0.042, 0.045);
decal(
  heli,
  -0.168,
  0.47,
  0.38,
  0.228,
  0.114,
  texture(256, (c) => {
    c.fillStyle = "white";
    c.font = "italic 900 169px Arial";
    c.fillText("01", 24, 190);
  }),
);
const $ = (id) => document.getElementById(id),
  orbit = new OrbitControls(cam, renderer.domElement);
orbit.minDistance = 3;
orbit.maxDistance = 40;
orbit.maxPolarAngle = 1.48;
orbit.enablePan = false;
// Project the grips into screen space for touch and mouse operation.
// A finger can hold each lever independently.
const hands = new Map();
const surface = renderer.domElement;
function gripAt(e) {
  const points = sticks.map((o) =>
    o.localToWorld(new V(0, 0.48, 0)).project(cam),
  );
  const distances = points.map((p) =>
    p.z > 1
      ? Infinity
      : Math.hypot(
          ((p.x + 1) * innerWidth) / 2 - e.clientX,
          ((1 - p.y) * innerHeight) / 2 - e.clientY,
        ),
  );
  const d = Math.min(...distances);
  return d <= 25 ? distances.indexOf(d) : -1;
}
surface.addEventListener(
  "pointerdown",
  (e) => {
    const side = gripAt(e);
    if (side < 0) return;
    e.stopImmediatePropagation();
    surface.setPointerCapture(e.pointerId);
    hands.set(e.pointerId, {
      side,
      y: e.clientY,
      from: +$(side ? "pt" : "th").value,
    });
  },
  true,
);
surface.addEventListener(
  "pointermove",
  (e) => {
    const grip = hands.get(e.pointerId);
    if (!grip) {
      surface.style.cursor = gripAt(e) < 0 ? "grab" : "ns-resize";
      return;
    }
    e.stopImmediatePropagation();
    const delta = (grip.y - e.clientY) * (e.shiftKey ? 0.08 : 0.5);
    if (grip.side) set($("th").value, grip.from + 2 * delta);
    else set(grip.from + delta, $("pt").value);
  },
  true,
);
function release(e) {
  const grip = hands.get(e.pointerId);
  if (!grip) return;
  e.stopImmediatePropagation();
  hands.delete(e.pointerId);
  if (grip.side) set($("th").value, 0);
}
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  surface.addEventListener(type, release, true);

let state,
  mission,
  phase,
  time,
  target,
  camera = 0;
// Each course has its own paint, terrain, recovery item, approach and drift rate.
const sets = [
  ["Free flight", "", 0xf54b10, 0xd1cbc0, 0, 0],
  ["Capsule recovery", "capsule", 0xf34c16, 0x739da5, 1.65, 0],
  ["Rescue ship", "life ring", 0xf7f3e9, 0x3888a4, 2.12, 0.12],
  ["Okanagan logging", "logs", 0xe6b61c, 0x81975f, 2.75, 0],
  ["Night patrol", "beacon", 0xb8ff49, 0x354964, 4.4, 0.09],
  ["Air police", "patrol car", 0x1257b8, 0x9b9993, 2.9, 0.25],
  ["Polar adventure", "sled", 0x146ac9, 0xbcdde4, 3.6, -0.08],
  ["Paramedic rescue", "medical kit", 0xf5f3ec, 0xa6b696, 1.9, 0],
  ["Airborne rescue", "stretcher", 0xffba18, 0x999574, 3.2, 0],
  ["Urban patrol", "radio", 0x363d45, 0x889498, 4.1, -0.16],
  ["Lunar expedition", "sample", 0xdddfe7, 0x95929d, 2.54, 0],
  ["Orbital salvage", "satellite", 0xff7f24, 0x222640, 3.4, -0.21],
  ["Desert rally", "fuel drum", 0x879558, 0xd9ac74, 4.65, 0.15],
];
const mode = $("mode");
mode.replaceChildren(...sets.map(([label]) => new Option(label)));
const boom = $("boom");
boom.title =
  "Changing boom length restarts the simulator. Pair again after resizing.";
for (const length of [50, 53.34, 55, 60, 65, 70])
  boom.add(
    new Option(
      "Boom · " + length + " cm",
      length,
      false,
      Math.abs(R * cm - length) < 0.01,
    ),
  );
boom.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set("boom", boom.value);
  url.searchParams.set("set", mode.selectedIndex);
  location.replace(url);
};
mode.selectedIndex =
  Number(new URLSearchParams(location.search).get("set")) || 0;
if (mode.selectedIndex < 0) mode.selectedIndex = 0;
const focus = new V();
const worlds = sets.map(() => group(scene));
const paint = orange.clone();
heli.traverse((o) => {
  if (o.material === orange) o.material = paint;
});
const stripe = white.clone();
heli.traverse((o) => {
  if (o.material === white) o.material = stripe;
});
const addons = sets.map(() => group(heli));
const cargo = sets.map((_, i) => (i ? group(scene) : null));
cyl(cargo[1], white, 0, 0.16, 0, 0.105, 0.29, 0.24);
cyl(cargo[1], orange, 0, 0.33, 0, 0.11, 0.07);
cyl(cargo[1], black, 0, 0.055, 0, 0.25, 0.08);
for (let i = 0; i < 12; i++) {
  let g = group(cargo[2]);
  g.rotation.y = (i * pi) / 6;
  mesh(
    g,
    new T.TorusGeometry(0.23, 0.078, 16, 10, pi / 6),
    i % 3 ? orange : white,
    0,
    0.08,
    0,
  ).rotation.x = pi / 2;
}
for (let z of [-0.12, 0.12, 0])
  rod(
    cargo[3],
    mat(0x965124),
    [-0.4, z ? 0.12 : 0.31, z],
    [0.4, z ? 0.12 : 0.31, z],
    0.115,
  );
box(cargo[4], yellow, 0, 0.14, 0, 0.42, 0.28, 0.36);
box(cargo[4], black, 0, 0.14, 0, 0.078, 0.29, 0.37);
const ring = mesh(
  scene,
  new T.TorusGeometry(0.53, 0.045, 12, 64),
  new T.MeshBasicMaterial({ color: 0xff6500 }),
);
ring.rotation.x = pi / 2;
const sling = group(heli, 0, 0.2, 0);
const cable = rod(sling, metal, [0, 0, 0], [0, -0.67, 0], 0.012);
const hook = mesh(
  sling,
  new T.TorusGeometry(0.063, 0.014, 12, 32, pi * 1.55),
  black,
  0,
  -0.68,
  0,
);
const applyRoom = makeRooms(scene, ground, sun, $("room"), R);
$("room").onchange = () => {
  applyRoom(mission);
  const url = new URL(location.href);
  url.searchParams.set("room", $("room").value);
  history.replaceState(null, "", url);
};
const lamp = add(heli, new T.PointLight(0xffdfad, 0, 5), 0.38, 0.08, 0);
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = Math.min(90, Math.max(36, 53 / cam.aspect));
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (innerHeight < 660 && cam.aspect > 1) {
    cam.fov += 4;
    cam.updateProjectionMatrix();
  }
  orbit.target.set(-0.32, 0.25, R * (mission ? 0.38 : 0.67));
  cam.position.set(
    -0.32,
    R * (mission ? 0.69 : 0.87),
    R * (mission ? 2.91 : 2.69),
  );
  orbit.update();
}
onresize = resize;
resize();
let deliveries, required, clearance, cleared;
function reset() {
  mission = $("mode").selectedIndex;
  phase = time = deliveries = 0;
  required = mission === 3 ? 3 : [4, 7, 9].includes(mission) ? 2 : 1;
  clearance =
    mission === 8 ? 22 : mission === 10 ? 28 : mission === 11 ? 18 : 0;
  cleared = !clearance;
  state = initial();
  set(50, 0);
  target = start + sets[mission][4];
  buildWorld(
    mission,
    R,
    worlds[mission],
    addons[mission],
    cargo[mission],
    paint,
  );
  worlds.forEach((g, i) => {
    g.visible = addons[i].visible = i === mission;
  });
  paint.color.set(sets[mission][2]);
  stripe.color.set([2, 7].includes(mission) ? 0xe0250e : 0xf8f5ef);
  cargo.forEach((o, i) => {
    if (o) {
      o.visible = i === mission;
      scene.add(o);
      o.position.set(R * Math.sin(target), 0.03, R * Math.cos(target));
    }
  });
  ring.visible = cable.visible = hook.visible = !!mission;
  const night = mission === 4 || mission === 11;
  document.body.classList.toggle("night", night);
  scene.fog.color.set(night ? 0x172334 : 0xeeeae3);

  scene.environmentIntensity = night ? 0.42 : 0.65;
  sun.intensity = night ? 0.68 : 2.3;
  lamp.intensity = night ? 3 : 0;
  floorMat.color.set(sets[mission][3]);
  applyRoom(mission);
  camera = 0;
  resize();
}
$("reset").onclick = $("mode").onchange = reset;
$("view").innerHTML =
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg>';
$("view").onclick = () => {
  camera = (camera + 1) % 3;
  resize();
};
let audio, gain, motor;
$("sound").onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    motor = audio.createOscillator();
    motor.type = "triangle";
    gain = audio.createGain();
    motor.connect(gain).connect(audio.destination);
    motor.start();
  } else if (audio.state === "running") {
    audio.suspend();
    $("sound").setAttribute("aria-pressed", "false");
    return;
  }
  audio.resume();
  $("sound").setAttribute("aria-pressed", "true");
};
reset();
let prev = performance.now(),
  last = 0;
const near = (a) =>
  Math.abs(Math.atan2(Math.sin(state.angle - a), Math.cos(state.angle - a)));
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - prev) / 1000));
  prev = now;
  const groundHeight = near(start) < 0.12 ? 0.11 : 0;
  const min = groundHeight + (mission ? (phase === 1 ? 0.85 : 0.545) : 0);
  step(state, dt, +$("th").value / 100, +$("pt").value / 100, phase === 1, min);
  const { angle, h, power, speed } = state;
  pivot.rotation.y = angle;
  flex(state.bend);
  const { rise, r, elevation, bank, tilt } = tipFrame(state);
  arm.rotation.x = -elevation;
  attachment.position.set(0, rise, r);
  // The local Z axis runs along the end of the boom. Pitch around it
  // first, then bank the entire mount, including the rotor and skids.
  attachment.rotation.set(-bank, 0, -tilt, "XYZ");
  sling.quaternion.copy(attachment.quaternion).invert();
  sticks[0].rotation.x = (0.5 - $("th").value / 100) * 1.62;
  sticks[1].rotation.x = -$("pt").value * 0.0081;
  rotor.rotation.y += dt * power * 60 * pi;
  tail.rotation.z += dt * power * 127;
  if (audio) {
    motor.frequency.value = 36 + power * 97;
    gain.gain.value =
      0.08 * power * (1 + 0.25 * Math.sin(rotor.rotation.y * 2));
  }
  if (mission) {
    if (phase < 2) time += dt;
    if (phase === 1 && (h - 0.11) * cm >= clearance) cleared = true;
    let item = cargo[mission];
    if (!phase) {
      target += sets[mission][5] * dt;
      item.position.set(R * Math.sin(target), 0.035, R * Math.cos(target));
      item.rotation.y = target;
    }
    if (
      !phase &&
      near(start) > 0.24 &&
      near(target) < 0.079 &&
      h < 1.02 &&
      Math.abs(speed) < 0.65
    ) {
      phase = 1;
      sling.add(item);
      item.position.set(0, -1.05, 0);
      item.rotation.y = 0;
    }
    if (
      phase === 1 &&
      cleared &&
      near(start) < 0.112 &&
      h < 1.16 &&
      Math.abs(speed) < 0.65
    ) {
      phase = 2;
      scene.add(item);
      item.position.copy(pad.position);
      item.position.y = 0.11;
      deliveries++;
      if (deliveries < required) {
        phase = 0;
        target = start + (deliveries === 1 ? -1.85 : 1.55);
      }
    }
    let a = phase ? start : target;
    ring.position.set(R * Math.sin(a), phase ? 0.136 : 0.04, R * Math.cos(a));
    ring.visible = phase < 2 && !(phase === 1 && !cleared);
    $("goal").textContent = [
      (required > 1 ? deliveries + 1 + "/" + required + " · " : "") +
        "Collect " +
        sets[mission][1] +
        " · Slow below 7 cm",
      cleared
        ? "Return to H below 8 cm"
        : "Lift cargo above " + clearance + " cm",
      "Delivered in " + time.toFixed(1) + " s · Reset to retry",
    ][phase];
  } else $("goal").textContent = "";
  if (camera === 1) {
    orbit.target.set(0, 0, R * 0.42);
    cam.position.set(0, R * 3.9, R * 1.98);
    orbit.update();
  } else if (camera === 2) {
    let p = heli.getWorldPosition(new V());
    cam.position
      .copy(p)
      .add(new V(-2, 1.65, 4).applyAxisAngle(new V(0, 1, 0), angle));
    cam.lookAt(p);
  } else if (near(start) > 0.29 || h > 2.25) {
    const climb = T.MathUtils.smoothstep(h, 2.25, 5.1);
    orbit.target.lerp(
      new V(0, R * 0.235 * climb, R * 0.41),
      1 - Math.exp(-6 * dt),
    );
    cam.position.lerp(
      new V(0, R * (1.23 - 0.22 * climb), R * (3.13 + 0.37 * climb)),
      1 - Math.exp(-6 * dt),
    );
    orbit.update();
  }
  if (now - last > 100) {
    last = now;
    display(
      Math.round(Math.max(0, h - 0.11) * cm),
      Math.round(power * 1800),
      angle,
    );
  }
  clearSightline(
    worlds[mission],
    cam.position,
    attachment.getWorldPosition(focus),
  );
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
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
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
sun.shadow.normalBias = 0.008;
sun.shadow.radius = 3;
scene.add(sun);
const mat = (color, metalness = 0.05, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const orange = mat(0xff4506, 0.15, 0.22),
  black = mat(0x22272b, 0.32),
  rubber = mat(0x121417),
  white = mat(0xf8f5ef),
  metal = mat(0xbec2c5, 0.88, 0.23),
  glass = mat(0x10212d, 0.56, 0.085),
  yellow = mat(0xffb400),
  red = mat(0xff1b00);
function add(g, o, x = 0, y = 0, z = 0) {
  g.add(o);
  o.position.set(x, y, z);
  return o;
}
const group = (...args) => add(args[0], new T.Group(), ...args.slice(1));
function mesh(g, geo, m, ...args) {
  let o = add(g, new T.Mesh(geo, m), ...args);
  o.castShadow = o.receiveShadow = true;
  return o;
}
const box = (g, m, x, y, z, w, h, d, r = 0.01) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
function ball(g, m, x, y, z, a, b, c) {
  let o = mesh(g, new T.SphereGeometry(1, 48, 28), m, x, y, z);
  o.scale.set(a, b, c);
  return o;
}
const cyl = (g, m, x, y, z, r, h, b = r) =>
  mesh(g, new T.CylinderGeometry(r, b, h, 64), m, x, y, z);
function rod(g, m, a, b, r, end = r) {
  let v = new V(...a),
    w = new V(...b),
    o = cyl(g, m, ...v.clone().lerp(w, 0.5).toArray(), end, v.distanceTo(w), r);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), w.sub(v).normalize());
  return o;
}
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
const R = 3.2,
  start = -0.56;
decal(
  scene,
  0,
  0.004,
  0,
  7,
  7,
  texture(2048, (c) => {
    c.translate(1024, 1024);
    c.strokeStyle = "#897e6d80";
    c.lineWidth = 5;
    c.setLineDash([32, 24]);
    c.beginPath();
    c.arc(0, 0, (R * 2048) / 7, 0, 2 * pi);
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
for (let [m, y, r, h, b] of [
  [rubber, 0.05, 0.92, 0.1],
  [black, 0.18, 0.86, 0.2, 0.94],
  [orange, 0.305, 0.86, 0.055],
  [black, 0.37, 0.8, 0.09, 0.86],
  [metal, 0.43, 0.61, 0.04],
  [black, 0.53, 0.54, 0.17, 0.6],
  [orange, 0.635, 0.49, 0.06],
  [black, 0.7, 0.43, 0.08],
  [metal, 0.78, 0.22, 0.1],
])
  cyl(scene, m, 0, y, 0, r, h, b);
for (let i = 0; i < 64; i++) {
  let g = group(scene);
  g.rotation.y = (i * pi) / 32;
  box(g, rubber, 0, 0.18, 0.901, 0.044, 0.135, 0.026).rotation.x = -0.34;
  if (i % 8 === 0) cyl(g, metal, 0, 0.417, 0.71, 0.032, 0.015);
}
const pivot = group(scene, 0, 0.87, 0),
  heli = group(pivot),
  arm = group(pivot);
cyl(pivot, black, 0, 0, 0, 0.23, 0.15);
cyl(pivot, orange, 0, 0.09, 0, 0.19, 0.04);
for (let s of [-1, 1]) {
  rod(arm, metal, [s * 0.044, 0, 0], [s * 0.044, 0, R], 0.027);
  rod(arm, black, [s * 0.044, 0, 0.16], [s * 0.044, 0, 0.68], 0.044);
}
for (let z of [0.2, 0.68, 2.62, 2.8])
  box(arm, orange, 0, 0, z, 0.17, 0.1, 0.065);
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
orbit.maxDistance = 18;
orbit.maxPolarAngle = 1.48;
orbit.enablePan = false;
let angle,
  h,
  speed,
  lift,
  pitch,
  power,
  mission,
  phase,
  time,
  target,
  camera = 0;
const cargo = [null, group(scene), group(scene), group(scene), group(scene)];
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
  new T.TorusGeometry(0.53, 0.023, 12, 64),
  new T.MeshBasicMaterial({ color: 0xff6500 }),
);
ring.rotation.x = pi / 2;
const cable = rod(heli, metal, [0, 0.2, 0], [0, -0.47, 0], 0.012);
const hook = mesh(
  heli,
  new T.TorusGeometry(0.063, 0.014, 12, 32, pi * 1.55),
  black,
  0,
  -0.48,
  0,
);
const lamp = add(heli, new T.PointLight(0xffdfad, 0, 5), 0.38, 0.08, 0);
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = Math.min(90, Math.max(32, 49 / cam.aspect));
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  orbit.target.set(-0.87, 0.43, 1.45);
  cam.position.set(-0.87, 4.05, 9.85);
  orbit.update();
}
onresize = resize;
resize();
function reset() {
  mission = $("mode").selectedIndex;
  phase = time = speed = lift = pitch = 0;
  h = 1.02;
  power = 0.5;
  angle = start;
  set(50, 0);
  target = start + [0, 1.35, 2.1, 2.75, 4.4][mission];
  cargo.forEach((o, i) => {
    if (o) {
      o.visible = i === mission;
      scene.add(o);
      o.position.set(R * Math.sin(target), 0.03, R * Math.cos(target));
    }
  });
  ring.visible = cable.visible = hook.visible = !!mission;
  const night = mission === 4;
  document.body.classList.toggle("night", night);
  scene.fog.color.set(night ? 0x172334 : 0xeeeae3);
  scene.background.copy(scene.fog.color);
  scene.environmentIntensity = night ? 0.16 : 0.65;
  sun.intensity = night ? 0.32 : 2.3;
  lamp.intensity = night ? 3 : 0;
  floorMat.color.set(night ? 0x425477 : 0xd1cbc0);
  camera = mission ? 1 : 0;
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
    $("sound").style.color = "";
    return;
  }
  audio.resume();
  $("sound").style.color = "#ff5200";
};
reset();
let prev = performance.now(),
  last = 0;
const near = (a) =>
  Math.abs(Math.atan2(Math.sin(angle - a), Math.cos(angle - a)));
function frame(now) {
  const dt = Math.min(0.08, (now - prev) / 1000);
  prev = now;
  power += (+$("th").value / 100 - power) * (1 - Math.exp(-4 * dt));
  pitch += (+$("pt").value / 100 - pitch) * (1 - Math.exp(-7 * dt));
  lift += ((power - 0.5) * 4 - lift) * Math.min(1, dt * 3);
  const min = mission ? 0.52 : 0.11;
  h = T.MathUtils.clamp(h + dt * lift, min, 2.36);
  speed +=
    ((h > min + 0.02 ? pitch * power * 2.4 : 0) - speed) * Math.min(1, dt * 3);
  angle += speed * dt;
  pivot.rotation.y = angle;
  arm.rotation.x = -Math.asin((h + 0.43 - 0.87) / R);
  heli.position.set(0, h - 0.87, R * Math.cos(arm.rotation.x));
  heli.rotation.z = -pitch * 0.38;
  rotor.rotation.y += dt * power * 45;
  tail.rotation.z += dt * power * 57;
  if (audio) {
    motor.frequency.value = 36 + power * 97;
    gain.gain.value =
      0.08 * power * (1 + 0.25 * Math.sin(rotor.rotation.y * 2));
  }
  if (mission) {
    if (phase < 2) time += dt;
    let item = cargo[mission];
    if (!phase && near(target) < 0.19 && h < 1.02 && Math.abs(speed) < 0.65) {
      phase = 1;
      heli.add(item);
      item.position.set(0, -0.85, 0);
    }
    if (
      phase === 1 &&
      near(start) < 0.23 &&
      h < 1.16 &&
      Math.abs(speed) < 0.65
    ) {
      phase = 2;
      scene.add(item);
      item.position.copy(pad.position);
      item.position.y = 0.11;
    }
    let a = phase ? start : target;
    ring.position.set(R * Math.sin(a), phase ? 0.136 : 0.04, R * Math.cos(a));
    ring.visible = phase < 2;
    $("goal").textContent = [
      "Slow down below 9 cm over the orange ring",
      "Return to H below 11 cm",
      "Delivered in " + time.toFixed(1) + " s · Reset to retry",
    ][phase];
  } else $("goal").textContent = "";
  if (camera === 1) {
    orbit.target.set(0, 0.35, 0);
    cam.position.set(0, 9, 7.5);
    orbit.update();
  } else if (camera === 2) {
    let p = heli.getWorldPosition(new V());
    cam.position
      .copy(p)
      .add(new V(-2, 1.65, 4).applyAxisAngle(new V(0, 1, 0), angle));
    cam.lookAt(p);
  } else if (near(start) > 0.53 || h > 1.79) {
    orbit.target.lerp(new V(0, 0.55, 0), dt * 3);
    cam.position.lerp(new V(0, 6.6, 10.5), dt * 3);
    orbit.update();
  }
  if (now - last > 100) {
    last = now;
    display(Math.round((h - 0.11) * 10), Math.round(power * 1800));
  }
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const V = T.Vector3,
  pi = Math.PI;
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
const steel = mat(0x76828b),
  ice = mat(0xb6ecff),
  green = mat(0x235e41),
  wood = mat(0x77472a),
  navy = mat(0x19314c);
const glow = new T.MeshBasicMaterial({ color: 0xffde83 });
function car(g, x, z, m) {
  box(g, m, x, 0.13, z, 0.68, 0.19, 0.32, 0.05);
  box(g, glass, x, 0.26, z, 0.37, 0.14, 0.3, 0.04);
  box(g, red, x, 0.35, z, 0.12, 0.055, 0.18);
  for (const d of [-1, 1])
    rod(
      g,
      black,
      [x + d * 0.21, 0.083, z - 0.18],
      [x + d * 0.21, 0.083, z + 0.18],
      0.08,
    );
}
function tower(g, x, z, h, m) {
  box(g, m, x, h / 2, z, 1.15, h, 1.02);
  box(g, steel, x, h + 0.08, z, 0.53, 0.16, 0.56);
  for (let i = 0.32; i < h; i += 0.41)
    box(g, glow, x, i, z + 0.515, 0.91, 0.12, 0.02);
}
function hill(g, x, z, r, h, m) {
  const o = mesh(g, new T.ConeGeometry(r, h, 7), m, x, h / 2, z);
  o.rotation.y = x;
}
export function buildWorld(i, R, g, air, item, paint) {
  // Local +Z faces the hub. Set the innermost face of every upright prop
  // outside the full unflexed arm plus the aircraft's maximum reach.
  function rim(angle, depth) {
    const distance = R + 2.25 + depth;
    const o = group(
      g,
      distance * Math.sin(angle),
      0,
      -distance * Math.cos(angle),
    );
    o.rotation.y = -angle;
    return o;
  }
  if (!i || g.userData.ready) return;
  g.userData.ready = true;
  const stone = mat(0x746e69);
  const halo = (radius, width, y, color) => {
    const o = mesh(
      g,
      new T.RingGeometry(radius - width, radius + width, 128),
      mat(color),
      0,
      y,
      0,
    );
    o.rotation.x = -pi / 2;
    o.castShadow = false;
  };
  // Surrounding scenery stays clear of the rotor's swept path.
  if (i === 1 || i === 2) {
    for (let k = 0; k < 65; k++) {
      let x = Math.sin(k * 13) * 10,
        z = Math.cos(k * 17) * 9;
      box(g, ice, x, 0.008, z, 0.22 + (k % 4) * 0.13, 0.01, 0.029);
    }
    const ship = rim(0.74, 0.7);
    box(ship, navy, 0, 0.29, 0, 4, 0.58, 1.3, 0.24);
    box(ship, red, 0, 0.18, 0, 4.02, 0.12, 1.32, 0.05);
    box(ship, white, 0, 0.6, 0, 3.85, 0.13, 1.26);
    box(ship, white, -0.75, 0.96, 0, 1, 0.7, 1);
    box(ship, glass, -0.75, 1.18, 0, 1.03, 0.17, 1.04);
    rod(ship, steel, [-0.8, 1.2, 0], [-0.8, 2.3, 0], 0.04);
    box(ship, orange, -0.8, 2.06, 0, 0.72, 0.08, 0.12);
    if (i === 1) {
      const rocket = rim(-0.89, 0.4);
      cyl(rocket, white, 0, 1.33, 0, 0.36, 2.66);
      for (let y of [0.44, 2.2]) cyl(rocket, black, 0, y, 0, 0.375, 0.26);
      cyl(rocket, orange, 0, 3, 0, 0.015, 0.72, 0.36);
      for (let d of [-1, 1])
        cyl(rocket, metal, d * 0.45, 0.7, 0, 0.12, 1.4, 0.23);
    } else {
      const beacon = rim(-0.89, 0.64);
      cyl(beacon, white, 0, 1.25, 0, 0.32, 2.5, 0.62);
      for (let y of [0.6, 1.6])
        cyl(beacon, red, 0, y, 0, 0.56 - y * 0.1, 0.37, 0.63 - y * 0.12);
      cyl(beacon, glow, 0, 2.72, 0, 0.31, 0.44);
      cyl(beacon, red, 0, 3.1, 0, 0.01, 0.39, 0.57);
    }
  }
  if ([3, 6, 8, 12].includes(i)) {
    for (let k = 0; k < 7; k++) {
      const mountain = rim((k - 3) * 0.245, 1.16);
      hill(
        mountain,
        0,
        0,
        1.15,
        1.3 + k * 0.24,
        i === 6 ? white : i === 12 ? wood : stone,
      );
    }
    if (i === 3 || i === 8)
      for (let k = 0; k < 10; k++) {
        const tree = rim(
          (k % 2 ? 1 : -1) * (0.92 + Math.floor(k / 2) * 0.13),
          0.55 + (k % 3) * 0.19,
        );
        cyl(tree, wood, 0, 0.28, 0, 0.085, 0.56);
        hill(tree, 0, 0, 0.53, 1.3 + (k % 3) * 0.26, green);
      }
    if (i === 6) {
      const shelter = rim(1.12, 1.3);
      ball(shelter, white, 0, 0, 0, 1.1, 1, 1.1);
      box(shelter, navy, 0, 0.35, 1, 0.55, 0.7, 0.3, 0.12);
      for (let d of [-1, 1]) box(item, red, 0, 0.06, d * 0.14, 0.8, 0.09, 0.05);
      box(item, wood, 0, 0.18, 0, 0.59, 0.16, 0.37);
    }
    if (i === 8) {
      for (let d of [-1, 1])
        rod(
          item,
          metal,
          [-0.46, 0.16, d * 0.17],
          [0.46, 0.16, d * 0.17],
          0.035,
        );
      box(item, orange, 0, 0.16, 0, 0.77, 0.07, 0.32);
      ball(item, white, -0.24, 0.26, 0, 0.11, 0.1, 0.1);
    }
    if (i === 12) {
      for (let a of [-1.2, 1, 1.31]) {
        const cactus = rim(a, 0.15),
          x = 0;
        cyl(cactus, green, x, 0.7, 0, 0.12, 1.4);
        box(cactus, green, x + 0.22, 0.65, 0, 0.5, 0.15, 0.17);
        cyl(cactus, green, x + 0.43, 0.83, 0, 0.085, 0.46);
      }
      cyl(item, red, 0, 0.22, 0, 0.21, 0.44);
      for (let y of [0.09, 0.34]) cyl(item, metal, 0, y, 0, 0.22, 0.045);
    }
  }
  if ([4, 5, 7, 9].includes(i)) {
    if (i === 7) {
      // Harbor channel between the hospital and the rescue boats.
      for (let k = 0; k < 55; k++) {
        const a = k * 2.4,
          r = R * (0.38 + (0.59 * ((k * 37) % 55)) / 55);
        box(
          g,
          ice,
          r * Math.sin(a),
          0.012,
          r * Math.cos(a),
          0.14 + (k % 5) * 0.08,
          0.01,
          0.026,
        );
      }
    } else {
      halo(R, 0.6, 0.009, 0x43484c);
      for (let k = 0; k < 48; k++) {
        const a = (k * pi) / 24;
        box(
          g,
          yellow,
          Math.sin(a) * R,
          0.021,
          Math.cos(a) * R,
          0.39,
          0.01,
          0.036,
        ).rotation.y = a;
      }
    }
    for (let j = 0; j < 6; j++)
      tower(
        rim([-1.02, -0.81, -0.6, 0.23, 0.45, 0.67][j], 0.55),
        0,
        0,
        0.9 + ((j * i + j) % 5) * 0.47,
        j % 2 ? steel : navy,
      );
    if (i === 5) car(item, 0, 0, white);
    if (i === 9) {
      box(item, black, 0, 0.23, 0, 0.3, 0.46, 0.22);
      cyl(item, metal, 0.09, 0.55, 0, 0.02, 0.24);
      box(item, glow, 0, 0.29, 0.12, 0.2, 0.1, 0.02);
    }
    if (i === 7) {
      const hospital = rim(1.06, 1.01);
      box(hospital, white, 0, 1, 0, 2.3, 2, 1.8);
      box(hospital, navy, 0, 1.96, 0, 2.41, 0.11, 1.9);
      box(hospital, glass, 0, 0.29, 0.91, 0.52, 0.58, 0.04);
      for (const side of [-1, 1])
        for (const y of [0.4, 0.98, 1.56])
          box(hospital, ice, 0.84 * side, y, 0.91, 0.38, 0.28, 0.04);

      box(item, white, 0, 0.21, 0, 0.56, 0.42, 0.28);
      for (let [p, x, y, z, r] of [
        [hospital, 0, 1.22, 0.944, 0.62],
        [item, 0, 0.21, 0.16, 0.16],
        [air, 0, 0.48, 0.39, 0.14],
      ]) {
        box(p, red, x, y, z, r * 1.6, r * 0.48, 0.026);
        box(p, red, x, y, z, r * 0.48, r * 1.6, 0.028);
      }
    } else car(rim(1.05, 0.24), 0, 0, navy);
    if (i === 4 || i === 5 || i === 9)
      box(air, red, -0.4, 0.883, 0, 0.16, 0.085, 0.43);
  }
  if (i === 10 || i === 11) {
    for (let k = 0; k < 36; k++) {
      const x = Math.sin(k * 16) * 10,
        z = Math.cos(k * 7) * 10;
      if (i === 10)
        ball(
          rim((k - 18) * 0.046, 0.25 + (k % 4) * 0.22),
          stone,
          0,
          0,
          0,
          0.22,
          0.12,
          0.23,
        );
      else ball(g, glow, x, 0.01, z, 0.038, 0.038, 0.038);
    }
    ball(rim(-1.1, 1.45), ice, 0, 0, 0, 1.44, 1.38, 1.44);
    const station = rim(1.13, 0.7);
    for (let d of [-1, 1]) {
      box(station, navy, d * 0.83, 0.92, 0, 1.43, 0.09, 1.35);
      box(air, paint, -0.4, 0.49, d * 0.46, 0.73, 0.067, 0.73);
      cyl(air, steel, -0.43, 0.49, d * 0.72, 0.105, 0.2);
    }
    cyl(station, metal, 0, 0.62, 0, 0.33, 1.24);
    if (i === 10)
      mesh(item, new T.DodecahedronGeometry(0.26), steel, 0, 0.24, 0);
    else {
      ball(item, yellow, 0, 0.23, 0, 0.21, 0.21, 0.21);
      box(item, navy, 0, 0.23, 0, 1, 0.05, 0.32);
    }
  }
}

export {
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
};

// The chase camera travels beyond the rotor. Hide a whole prop rather
// than letting the camera pass through its walls. Bounds are static.
const sight = new T.Ray(),
  hit = new T.Vector3();
export function clearSightline(world, eye, focus) {
  sight.origin.copy(eye);
  sight.lookAt(focus);
  const lengthSquared = eye.distanceToSquared(focus);
  for (const prop of world.children) {
    if (!prop.isGroup) continue;
    const bounds = (prop.userData.viewBounds ??= new T.Box3()
      .setFromObject(prop)
      .expandByScalar(0.28));
    prop.visible = !(
      bounds.containsPoint(eye) ||
      (sight.intersectBox(bounds, hit) &&
        hit.distanceToSquared(eye) < lengthSquared)
    );
  }
}

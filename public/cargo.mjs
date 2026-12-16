import * as T from "three";
import {
  group,
  rod,
  box,
  ball,
  cyl,
  mesh,
  mat,
  orange,
  white,
  black,
  yellow,
  glass,
  red,
} from "./scenery.mjs";
const pi = Math.PI;
export function cargoModels(sets) {
  const cargo = sets.map((_, i) => (i ? new T.Group() : null));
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
  return cargo;
}
const wire = mat(0xc6ccd1, 0.53, 0.28),
  suit = mat(0xdddeda, 0.3),
  strap = mat(0x253443);
function survivor(g, y, astronaut) {
  // Seated figure facing forward with a hand at either end of the wire bail.
  const clothing = astronaut ? suit : mat(0x295683);
  ball(g, astronaut ? suit : orange, -0.04, y + 0.22, 0, 0.105, 0.15, 0.125);
  if (astronaut) {
    ball(g, white, -0.035, y + 0.435, 0, 0.116, 0.125, 0.112);
    ball(g, glass, 0.024, y + 0.443, 0, 0.085, 0.077, 0.102);
    cyl(g, orange, -0.035, y + 0.342, 0, 0.118, 0.044);
  } else {
    const skin = mat(0xb9724b);
    ball(g, skin, -0.01, y + 0.424, 0, 0.085, 0.108, 0.087);
    ball(g, yellow, -0.023, y + 0.496, 0, 0.109, 0.075, 0.103);
    cyl(g, yellow, -0.01, y + 0.478, 0, 0.121, 0.019);
    for (const side of [-1, 1]) {
      ball(g, black, 0.066, y + 0.437, 0.032 * side, 0.011, 0.012, 0.009);
      rod(
        g,
        yellow,
        [0.043, y + 0.192, 0.047 * side],
        [0.031, y + 0.322, 0.06 * side],
        0.014,
      );
    }
  }
  for (const d of [-1, 1]) {
    const z = 0.071 * d;
    rod(g, clothing, [-0.065, y + 0.12, z], [0.15, y + 0.13, z], 0.056);
    rod(g, black, [0.15, y + 0.14, z], [0.17, y + 0.03, z], 0.044);
    box(g, black, 0.198, y + 0.025, z, 0.126, 0.05, 0.082, 0.02);
    rod(
      g,
      clothing,
      [-0.052, y + 0.292, z],
      [0.008, y + 0.23, d * 0.183],
      0.042,
    );
    rod(
      g,
      clothing,
      [0.008, y + 0.23, d * 0.183],
      [0, y + 0.344, d * 0.2],
      0.038,
    );
    ball(g, white, 0, y + 0.35, d * 0.2, 0.048, 0.046, 0.046);
  }
}
function patient(g) {
  ball(g, white, -0.258, 0.296, 0, 0.098, 0.101, 0.095);
  ball(g, glass, -0.274, 0.351, 0, 0.074, 0.062, 0.08);
  box(g, white, 0.065, 0.26, 0, 0.456, 0.13, 0.205, 0.055);
  for (const x of [-0.098, 0.19])
    box(g, strap, x, 0.27, 0, 0.049, 0.142, 0.21, 0.012);
  for (const d of [-1, 1])
    box(g, black, 0.321, 0.248, d * 0.058, 0.087, 0.097, 0.078, 0.022);
}
// Attachment height, half width, crossbar height and material for each mold.
const fittings = [
  null,
  [0.307, 0.108, 0.69, wire],
  [0.092, 0.236, 0.51, white],
  [0.12, 0.223, 0.724, strap],
  [0.177, 0.178, 0.57, wire],
  [0.16, 0.157, 0.56, orange],
  [0.153, 0.18, 0.558, red],
  [0.344, 0.139, 0.709, orange],
  [0.156, 0.173, 0.635, wire],
  [0.35, 0.11, 0.782, yellow],
  [0.206, 0.224, 0.772, orange],
  [0.23, 0.192, 0.727, wire],
  [0.33, 0.205, 0.732, white],
];
export function rigCargo(mode, k, model, label) {
  const item = model.clone();
  let [base, width, top, material] = fittings[mode];
  let x = 0;
  if (k === 1 && (mode === 1 || mode === 2)) {
    if (mode === 1) item.clear();
    const y = mode === 1 ? 0 : 0.088;
    survivor(item, y, mode === 1);
    label = mode === 1 ? "astronaut" : "survivor";
    base = y + 0.35;
    width = 0.2;
    top = y + 0.808;
    material = wire;
  } else if (mode === 8) patient(item);
  else if (mode === 5) x = -0.222;
  if (mode === 3 || mode === 10) {
    // Wrap the loose logs or moon rock underneath, joining the handle legs.
    rod(item, strap, [0, base, -width], [0, 0.026, -0.11], 0.024);
    rod(item, strap, [0, base, width], [0, 0.026, 0.11], 0.024);
    rod(item, strap, [0, 0.026, -0.11], [0, 0.026, 0.11], 0.024);
  }
  const points = [];
  for (const side of [-1, 1]) {
    const half = [
      [base, width],
      [top - 0.105, width],
      [top - 0.031, width * 0.84],
      [top, width * 0.49],
      [top, 0],
    ];
    const path = half.map(([y, z]) => new T.Vector3(x, y, side * z));
    if (side === 1) path.reverse().shift();
    points.push(...path);
    ball(item, material, x, base, side * width, 0.032, 0.032, 0.032);
  }
  const path = new T.CatmullRomCurve3(points);
  const handle = mesh(
    item,
    new T.TubeGeometry(path, 40, 0.018, 10, false),
    material,
  );
  handle.name = "Lifting handle";
  return { item, anchor: new T.Vector3(x, top, 0), label, handle };
}

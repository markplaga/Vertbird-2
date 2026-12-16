import * as T from "three";
import {
  group,
  mesh,
  box,
  cyl,
  white,
  black,
  red,
  metal,
  orange,
  glass,
  yellow,
  mat,
} from "./scenery.mjs";
import { rigCargo } from "./cargo.mjs";
import { mountHeight, hookSeat } from "./hook.mjs";
import { cm, home } from "./dynamics.mjs";

// Angles are absolute so the landing sites line up with the scenery on the rim.
// Each row specifies the destination, its angle, deck height and pickup angles.
export const routes = [
  null,
  ["recovery ship", 2.4, 0.48, [-1.66, -2.85, 0.15]],
  ["rescue ship", 2.4, 0.48, [-1.9, 0.03, 1.34]],
  ["sawmill", -2.47, 0.24, [0.08, 1.72, 3.05]],
  ["light station", 1.63, 0.32, [-1.9, -3, 0.04]],
  ["police garage", -1.94, 0.38, [0.03, 1.7, 3.03]],
  ["polar camp", 2.02, 0.26, [-2.78, -1.52, 0.06]],
  ["hospital roof", Math.PI - 1.06, 1.12, [-1.64, -2.86, 0.05]],
  ["field clinic", -2.82, 0.68, [-1.68, 0.08, 1.96], 22],
  ["radio station", 2.5, 0.42, [-2.62, -1.51, 1.28]],
  ["lunar lab", 2.01, 0.39, [-2.93, -1.65, 0.06], 28],
  ["space dock", 2.01, 0.28, [-2.86, -1.72, 1.18], 18],
  ["pit lane", -1.74, 0.22, [0.1, 1.85, -2.95]],
];
const green = new T.MeshBasicMaterial({ color: 0x24ffab }),
  amber = new T.MeshBasicMaterial({ color: 0xff7800 });
const deck = mat(0x153c42),
  wood = mat(0x9f6135);
function marker(g, m, y, r) {
  const o = mesh(g, new T.TorusGeometry(r, 0.047, 10, 56), m, 0, y, 0);
  o.rotation.x = Math.PI / 2;
  o.castShadow = false;
  return o;
}
function ship(g, w, h, d) {
  box(g, black, 0, h * 0.45, 0, w, h * 0.84, d, 0.15);
  box(g, red, 0, h * 0.35, 0, w + 0.02, 0.085, d + 0.02, 0.04);
  box(g, white, 0, h - 0.045, 0, w, 0.09, d, 0.04);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      cyl(
        g,
        black,
        x * (w / 2 - 0.14),
        h - 0.012,
        z * (d / 2 - 0.13),
        0.07,
        0.04,
      );
}
function destination(g, i, h) {
  if (i <= 2) ship(g, 4.1, h, 1.72);
  else if (i === 7 || i === 8) {
    box(g, white, 0, h / 2, 0, 3.88, h, 1.86, 0.07);
    for (const side of [-1, 1]) {
      for (const x of [-1.5, -0.95, 0.95, 1.5])
        box(g, glass, x, h * 0.52, side * 0.932, 0.38, h * 0.43, 0.025);
      for (const a of [0, 1])
        box(
          g,
          red,
          0,
          h * 0.5,
          side * 0.935,
          a ? 0.15 : 0.55,
          a ? 0.55 : 0.15,
          0.026,
        );
    }
  } else {
    const color = {
      3: wood,
      4: yellow,
      5: black,
      6: white,
      9: metal,
      10: white,
      11: metal,
      12: red,
    }[i];
    box(g, color, 0, h / 2, 0, 3.78, h, 1.57, 0.05);
    for (const x of [-1.65, -0.62, 0.62, 1.65])
      box(g, black, x, h / 2, 0, 0.12, h, 1.59);
    if (i === 3)
      for (const x of [-1.5, -0.85, 0.85, 1.5])
        box(g, wood, x, h - 0.01, 0, 0.56, 0.09, 1.63);
    if (i === 11 || i === 10)
      for (const z of [-0.8, 0.8])
        box(g, metal, 0, h - 0.06, z, 3.9, 0.1, 0.13);
  }
  box(g, deck, 0, h - 0.015, 0, 3.68, 0.07, 1.42);
  for (const z of [-0.66, 0.66])
    box(g, green, 0, h + 0.028, z, 3.55, 0.015, 0.034);
  for (const x of [-1.18, 1.18])
    box(g, white, x, h + 0.028, 0, 0.98, 0.01, 0.045);
  return marker(g, green, h + 0.06, 0.57);
}
function place(g, a, r, y = 0) {
  g.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
  g.rotation.y = a;
}
export function createRoute(i, R, model, sling, drift, label) {
  const [name, angle, height, positions, clearance = 0] = routes[i];
  const root = new T.Group(),
    site = group(root);
  place(site, angle, R);
  const beacon = destination(site, i, height);
  const slots = [-1.18, 1.18, 0];
  const loads = positions.map((a, k) => {
    const source = group(root),
      load = rigCargo(i, k, model, label),
      item = load.item,
      y = i === 7 ? 0.35 : i === 8 ? 0.23 : 0.04;
    source.add(item);
    if (i === 7) {
      ship(source, 2.25, y, 1.16);
      box(source, orange, -0.82, 0.44, 0, 0.36, 0.19, 0.81);
      box(source, glass, -0.82, 0.52, 0, 0.38, 0.08, 0.83);
    } else if (i === 8) cyl(source, mat(0x8b7058), 0, y / 2, 0, 0.66, y, 0.82);
    const ring = marker(source, amber, y + 0.038, 0.54);
    return {
      ...load,
      a,
      source,
      loose: group(root),
      y,
      ring,
      k,
      depth: load.anchor.y - hookSeat.y - mountHeight,
    };
  });
  let held, count, time, cleared, contactAngle, lastDrop, side;
  const axis = new T.Vector3(0, 0, 1);
  const seat = new T.Vector3();

  function move() {
    for (const l of loads)
      if (l.item.parent === l.source) {
        // Confine moving loads to their own sectors, away from home and the receiver.
        l.angle = l.a + 0.25 * Math.sin(time * 4 * drift + l.k * Math.PI);
        place(l.source, l.angle, R);
      }
  }
  function reset() {
    count = time = 0;
    held = lastDrop = null;
    contactAngle = 0;
    side = -1;
    beacon.visible = true;
    beacon.position.x = slots[0];
    for (const l of loads) {
      const { source, item, y, ring } = l;
      l.slide = null;
      source.add(item, ring);
      ring.position.set(0, y + 0.038, 0);
      item.position.set(0, y, 0);
      item.rotation.set(0, 0, 0);
      ring.visible = true;
    }
    move();
  }
  reset();
  const distance = (a, b) =>
    R * Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  function floor(a) {
    let level = distance(a, angle) < 2.26 ? height + 0.02 : 0;
    for (const l of loads)
      if (distance(a, l.angle) < (i === 7 ? 1.34 : 0.8))
        level = Math.max(level, l.y);
    return level;
  }
  // A loose load stays on the flight circle so it can be recovered even
  // after a spill. Keep its marker independent of its original boat or pad.
  function surface(a) {
    return distance(a, home) < R * 0.12 ? 0.11 : floor(a);
  }
  function spill(s, hard) {
    const l = held;
    const world = l.item.getWorldPosition(new T.Vector3());
    const start = Math.atan2(world.x, world.z);
    const impact = Math.min(
      1,
      Math.abs(s.speed) + Math.max(0, -(s.lift || 0)) * 0.08,
    );
    // A sliding helicopter leaves the load behind. A near-vertical impact
    // pushes it clear in the direction the hook was already folding.
    // The simulated angle can exceed one turn. Keep the slide on the short arc.
    const delta = s.angle - start;
    let end =
      start +
      Math.atan2(Math.sin(delta), Math.cos(delta)) +
      (side * (1.28 + impact * 0.5)) / R;
    const occupied = (a) =>
      loads.some(
        (other) =>
          other !== l &&
          distance(
            a,
            other.item.parent === site
              ? angle + Math.atan2(other.item.position.x, R)
              : (other.slide?.end ?? other.angle),
          ) < 1.1,
      );
    for (
      let j = 0;
      j < 5 && (occupied(end) || surface(end) > surface(start) + 0.06);
      j++
    )
      end += (side * 0.48) / R;
    l.loose.add(l.item, l.ring);
    l.item.position.set(0, 0, 0);
    l.ring.position.set(0, 0.038, 0);
    l.slide = {
      start,
      end,
      elapsed: 0,
      duration: hard ? 0.36 : 0.26,
      hop: hard ? 0.085 + impact * 0.12 : 0,
      y: Math.max(surface(start), world.y),
    };
    lastDrop = l;
    held = null;
    contactAngle = 0;
    settle(l, 0);
  }
  function settle(l, dt) {
    const motion = l.slide;
    motion.elapsed += dt;
    const t = Math.min(1, motion.elapsed / motion.duration);
    const a = motion.start + (motion.end - motion.start) * (1 - (1 - t) ** 2);
    const y =
      Math.max(
        surface(a),
        T.MathUtils.lerp(motion.y, surface(motion.end), t * t),
      ) +
      motion.hop * 4 * t * (1 - t);
    place(l.loose, a, R, y);
    l.ring.visible = !held && t === 1;
  }
  const local = new T.Vector3();
  function aligned(l) {
    if (!l.ring.visible) return false;
    // Compare the center of the actual handle to the inside of the hook.
    // Both are transformed through the arm, so pitch and boom flex count.
    local.copy(l.anchor);
    l.item.localToWorld(local);
    sling.worldToLocal(local).sub(hookSeat);
    return (
      Math.abs(local.x) < 0.235 &&
      Math.abs(local.z) < 0.25 &&
      Math.abs(local.y) < 0.18
    );
  }
  function update(s, dt, fold = 0, previousLift = s.lift ?? 0) {
    if (count === loads.length) return;
    time += dt;
    move();
    for (const l of loads) if (l.slide) settle(l, dt);
    const slow = Math.abs(s.speed) < 0.65;
    if (!held) {
      if (!slow || Math.abs(fold) > 0.12) return;
      const l = loads.find(aligned);
      if (!l) return;
      held = l;
      side = s.speed < -0.005 ? 1 : -1;
      l.slide = null;
      lastDrop = null;
      cleared = !clearance;
      sling.add(l.item);
      l.item.position.copy(hookSeat).sub(l.anchor);
    } else {
      if ((s.h - 0.11) * cm >= clearance) cleared = true;
      if (!contactAngle && Math.abs(s.speed) > 0.005)
        side = -Math.sign(s.speed);
      const hard = !slow || Math.min(previousLift, s.lift ?? 0) < -3.2;
      const destination = angle + Math.atan2(slots[count], R);
      if (
        cleared &&
        !hard &&
        distance(s.angle, destination) <= 0.56 &&
        s.h <= height + held.depth + 0.25
      ) {
        site.add(held.item);
        held.item.position.set(slots[count], height + 0.025, 0);
        held = null;
        contactAngle = 0;
        count++;
        beacon.visible = count < loads.length;
        beacon.position.x = slots[count] ?? 0;
      } else {
        // Measure compression at the handle, including aircraft pitch.
        // The deck supports the load, never the aircraft.
        seat.copy(hookSeat);
        sling.localToWorld(seat);
        const bottom = seat.y - held.anchor.y;
        const deck = surface(Math.atan2(seat.x, seat.z));
        const compression = deck - bottom;
        if (compression > 0 && (hard || compression > 0.22)) {
          spill(s, hard);
        } else {
          const radius = hookSeat.length();
          contactAngle =
            compression > 0
              ? side * Math.acos((-hookSeat.y - compression) / radius) -
                Math.atan2(hookSeat.x, -hookSeat.y)
              : 0;
          held.item.position
            .copy(hookSeat)
            .applyAxisAngle(axis, contactAngle)
            .sub(held.anchor);
        }
      }
    }
    for (const l of loads)
      l.ring.visible =
        !held &&
        (l.item.parent === l.source ||
          (l.slide && l.slide.elapsed >= l.slide.duration));
  }
  function goal() {
    if (count === loads.length)
      return (
        count +
        "/" +
        loads.length +
        " delivered in " +
        time.toFixed(1) +
        " s · Reset to retry"
      );
    if (lastDrop)
      return (
        count +
        "/" +
        loads.length +
        " · Recover " +
        lastDrop.label +
        " at orange ring"
      );
    const targets = [
      ...new Set(loads.filter((l) => l.ring.visible).map((l) => l.label)),
    ];
    const action = !held
      ? "Orange · Hook " + targets.join(" or ")
      : !cleared
        ? "Lift above " + clearance + " cm"
        : "Green · Lower onto " + name;
    return count + "/" + loads.length + " · " + action;
  }
  return {
    root,
    site,
    loads,
    reset,
    update,
    goal,
    floor,
    get contactAngle() {
      return contactAngle;
    },
    get suspended() {
      return !!held && !contactAngle;
    },
    get depth() {
      return held?.depth ?? 0;
    },
    get loaded() {
      return !!held;
    },
    get delivered() {
      return count;
    },
  };
}

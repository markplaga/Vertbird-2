import assert from "node:assert/strict";
import {
  initial,
  step,
  radius,
  cm,
  sectionAt,
  span,
  tipFrame,
} from "./public/dynamics.mjs";
assert.equal(radius * cm, 60);
function run(t, p = 0, loaded = false, fps = 60) {
  const s = initial();
  for (let i = 0; i < fps; i++) step(s, 1 / fps, t, p, loaded, 0.11);
  return s;
}
assert.equal(run(0.5).h, initial().h);
assert.ok(run(0.51).h > initial().h + 0.3);
assert.ok(run(0.49).h < initial().h - 0.3);
assert.ok(run(0.5, 0, true).h < initial().h);
assert.ok(run(0.5, 1).speed > 0);
assert.ok(run(0.5, -1).speed < 0);
assert.ok(
  Math.abs(run(0.54, 0, false, 30).h - run(0.54, 0, false, 120).h) < 0.001,
);
const s = run(0.54);
const h = s.h;
step(s, 0.1, 0.5, 0, false, 0.11);
assert.ok(s.h > h);
console.log(
  "Hover, sensitivity, payload, reversing, inertia and frame-rate checks passed",
);

const loadedBoom = run(1);
assert.ok(loadedBoom.bend > run(0.7).bend);
assert.equal(run(0.5).bend, 0);
assert.ok(span(loadedBoom.bend) < radius);
for (const { bend } of [run(0), run(0.5), run(0.7), loadedBoom]) {
  let sum = 0;
  let prev = sectionAt(0, bend);
  for (let i = 1; i <= 128; i++) {
    const point = sectionAt(i / 128, bend);
    sum += Math.hypot(point[0] - prev[0], point[1] - prev[1]);
    prev = point;
  }
  assert.ok(Math.abs(sum - radius) < 0.0001);
  assert.ok(Math.abs(prev[0]) < 1e-7 && Math.abs(prev[1] - span(bend)) < 1e-7);
}
for (let i = 0; i < 120; i++) step(loadedBoom, 1 / 60, 0.5, 0, false, 0.11);
assert.ok(Math.abs(loadedBoom.bend) < 0.001);
console.log(
  "Boom length, attachment, excess lift and relaxation checks passed",
);

// Recover the tangent independently from two adjacent points on the arc.
for (const power of [0, 0.5, 0.7, 1]) {
  for (const pitch of [-1, 0, 1]) {
    const s = run(power, pitch);
    const { elevation, bank, forward, inward, up } = tipFrame(s);
    const [y, z] = sectionAt(1 - 1e-6, s.bend);
    const tangent = elevation + Math.atan2(-y, span(s.bend) - z);
    assert.ok(Math.abs(bank - tangent) < 1e-6);
    assert.ok(
      Math.abs(up * Math.sin(tangent) - inward * Math.cos(tangent)) < 1e-6,
    );
    assert.ok(Math.abs(Math.hypot(forward, up, inward) - 1) < 1e-10);
    assert.equal(Math.sign(forward), pitch);
  }
}
const full = tipFrame(run(1));
assert.ok(full.inward > full.up && full.bank > full.elevation);
console.log("Rotor perpendicularity, inward bank and pitch checks passed");

import { resonance, vibratingPose } from "./public/dynamics.mjs";
const startup = { ...initial(), power: 0, h: 0.11 };
assert.equal(resonance(0), 0);
assert.equal(resonance(0.5), 0);
assert.equal(resonance(1), 0);
let minRoll = 0,
  maxRoll = 0;
for (let i = 0; i < 240; i++) {
  step(startup, 1 / 120, 0.5, 0, false, 0.11);
  const pose = vibratingPose(startup);
  const deviation = pose.bend - startup.bend;
  minRoll = Math.min(deviation, minRoll);
  maxRoll = Math.max(deviation, maxRoll);
  assert.ok(pose.h >= 0.11);
}
assert.ok(minRoll < -0.04 && maxRoll > 0.04);
assert.equal(vibratingPose(startup), startup);
console.log("Startup rocking and stabilization passed");

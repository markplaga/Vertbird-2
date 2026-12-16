import assert from "node:assert/strict";
import { initial, step, radius, cm } from "./public/dynamics.mjs";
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

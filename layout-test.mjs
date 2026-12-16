import assert from "node:assert/strict";
import * as T from "three";
import { buildWorld, clearSightline, orange } from "./public/scenery.mjs";

// The farthest moving part (tail) is under 2.1 scene units from the
// attachment. A radial half-space check covers all boom angles and bends,
// including points in the interior of every rendered triangle.
const vertex = new T.Vector3();
let minimum = Infinity;
for (const cm of [50, 53.34, 55, 60, 65, 70]) {
  const R = cm / 7.5;
  for (let mode = 0; mode <= 12; mode++) {
    const world = new T.Group();
    buildWorld(mode, R, world, new T.Group(), new T.Group(), orange);
    world.updateMatrixWorld(true);
    const name = mode + " at " + cm + "cm";
    for (const prop of world.children) {
      const outward = prop.position.clone().setY(0).normalize();
      prop.traverse((o) => {
        if (!o.isMesh) return;
        const pos = o.geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          vertex.fromBufferAttribute(pos, j).applyMatrix4(o.matrixWorld);
          assert.ok(
            Math.abs(vertex.x) < 14.5 && vertex.z >= -15.3 && vertex.z < 11.3,
            name + " exceeds tabletop",
          );
          if (vertex.y <= 0.05) continue;
          const clearance = outward.dot(vertex) - R;
          minimum = Math.min(minimum, clearance);
          assert.ok(clearance >= 2.1, name + " intersects flight envelope");
        }
      });
    }
  }
}
console.log(
  "78 layouts passed, minimum tall scenery clearance beyond attachment radius:",
  minimum.toFixed(2),
);

const city = new T.Group();
buildWorld(7, 8, city, new T.Group(), new T.Group(), orange);
const hospital = city.children.filter((o) => o.isGroup).at(-1);
const direction = hospital.position.clone().normalize();
const focus = direction.clone().multiplyScalar(8).setY(1);
clearSightline(city, direction.clone().multiplyScalar(13).setY(2), focus);
assert.equal(hospital.visible, false);
clearSightline(city, new T.Vector3(0, 15, 0), focus);
assert.equal(hospital.visible, true);

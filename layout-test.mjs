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

import { createRoute, routes } from "./public/deliveries.mjs";
import { home } from "./public/dynamics.mjs";
for (const length of [50, 53.34, 55, 60, 65, 70]) {
  const R = length / 7.5;
  for (let mode = 1; mode < routes.length; mode++) {
    const sling = new T.Group();
    const route = createRoute(mode, R, new T.Group(), sling, 0.12, "cargo");
    const [, angle, height, , clearance] = routes[mode];
    const fly = (angle, h, speed = 0) => route.update({ angle, h, speed }, 0);
    const homeBase = route.floor(home);
    assert.equal(homeBase, 0);
    for (const index of [2, 0, 1]) {
      route.update({ angle: home, h: 2, speed: 0 }, 1);
      const load = route.loads[index];
      assert.ok(load.ring.visible);
      assert.equal(route.floor(load.angle), load.y);
      fly(load.angle, load.y + 1.4);
      fly(load.angle, load.y + 0.74, 1);
      assert.equal(route.loaded, false);
      fly(load.angle, load.y + 0.74);
      assert.equal(sling.children[0], load.item);
      const n = route.delivered;
      fly(home, 0.96);
      assert.equal(route.delivered, n);
      const dest = angle + Math.atan2([-1.18, 1.18, 0][n], R);
      assert.equal(route.floor(dest), height + 0.02);
      if (clearance) {
        fly(dest, height + 1);
        assert.equal(route.delivered, n);
      }
      fly(dest, 4.2);
      fly(dest, height + 1, 1);
      assert.equal(route.delivered, n);
      fly(dest, height + 1);
      assert.equal(route.delivered, n + 1);
      assert.equal(load.item.parent, route.site);
      assert.equal(load.item.position.y, height + 0.025);
    }
    assert.equal(new Set(route.loads.map((l) => l.item.position.x)).size, 3);
    assert.match(route.goal(), /3\/3 delivered/);
    route.reset();
    fly(route.loads[1].angle, route.loads[1].y + 0.72);
    assert.ok(route.loaded);
    route.reset();
    assert.equal(sling.children.length, 0);
    assert.equal(route.delivered, 0);
    assert.ok(
      route.loads.every((l) => l.item.parent === l.source && l.ring.visible),
    );
  }
}
console.log(
  "72 routes passed, including 216 deliveries, height requirements and resets",
);

import {
  settings,
  buildTable,
  floorY,
  roomGeometry,
} from "./public/room-geometry.mjs";
const roomScene = new T.Scene();
const { table, legs } = buildTable(roomScene);
roomScene.updateMatrixWorld(true);
const camera = new T.PerspectiveCamera(40, 1.6, 0.05, 150);
const ray = new T.Raycaster();
assert.equal(legs.length, 4);
for (const [name, photo, , yaw, , , , focus] of settings) {
  const geometry = photo
    ? roomGeometry(focus, yaw)
    : new T.PlaneGeometry(160, 160)
        .rotateX(-Math.PI / 2)
        .translate(0, floorY, 0);
  const shell = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  for (const leg of legs) {
    const bounds = new T.Box3().setFromObject(leg);
    assert.ok(Math.abs(bounds.max.y - (table.position.y - 0.27)) < 1e-5, name);
    for (const x of [bounds.min.x, bounds.max.x])
      for (const z of [bounds.min.z, bounds.max.z]) {
        ray.set(new T.Vector3(x, 1, z), new T.Vector3(0, -1, 0));
        assert.ok(
          Math.abs(ray.intersectObject(shell)[0].point.y - bounds.min.y) < 1e-5,
          name,
        );
      }
  }
  if (!photo) continue;
  // Sweep the chase camera around the hub. The azimuth must advance once
  // around a stationary room without reversing or jumping at the UV seam.
  let lastU,
    total = 0;
  for (let i = 0; i <= 72; i++) {
    const angle = (i * Math.PI) / 36;
    const turn = (v) => v.applyAxisAngle(new T.Vector3(0, 1, 0), angle);
    camera.position.copy(turn(new T.Vector3(-2, 3.15, 12)));
    camera.lookAt(turn(new T.Vector3(0, 1.5, 8)));
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(0, 0), camera);
    ray.ray.direction.setY(0).normalize();
    const hit = ray.intersectObject(shell)[0];
    assert.ok(hit && hit.distance < camera.far, name);
    if (i) {
      const delta = (lastU - hit.uv.x + 1) % 1;
      assert.ok(delta > 0 && delta < 0.05, name);
      total += delta;
    }
    lastU = hit.uv.x;
  }
  assert.ok(Math.abs(total - 1) < 1e-5, name);
}
console.log(
  "All four feet grounded in eight settings and full chase rotation verified in seven panoramas",
);

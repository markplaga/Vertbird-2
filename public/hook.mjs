import * as T from "three";
import { group, mesh, rod, metal, black, mat } from "./scenery.mjs";

// The rear hinge rotates around the cross pin between the two skids.
// Local +X points toward the nose, in the direction of increasing orbit angle.
export const mountHeight = 0.12,
  mountX = -0.245;
// Center of a wire resting inside the curved tip, in hinge coordinates.
export const hookSeat = new T.Vector3(-0.017, -0.636, 0);
export function landingHeight(surface, depth = 0) {
  return surface + depth;
}
export function buildHook(heli) {
  const sling = group(heli, mountX, mountHeight, 0);
  const hook = group(sling);
  rod(heli, black, [mountX, 0.23, 0], [mountX, mountHeight, 0], 0.04);
  rod(
    heli,
    metal,
    [mountX, mountHeight, -0.066],
    [mountX, mountHeight, 0.066],
    0.026,
  );
  const outline = new T.Shape();
  outline.moveTo(-0.033, 0.012);
  outline.bezierCurveTo(-0.025, -0.34, -0.106, -0.47, -0.113, -0.61);
  outline.bezierCurveTo(-0.124, -0.775, 0.012, -0.723, 0.044, -0.634);
  outline.quadraticCurveTo(0.022, -0.656, -0.018, -0.656);
  outline.quadraticCurveTo(-0.062, -0.656, -0.055, -0.595);
  outline.bezierCurveTo(-0.043, -0.46, 0.033, -0.28, 0.033, 0.012);
  outline.closePath();
  const profile = new T.ExtrudeGeometry(outline, {
    depth: 0.03,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  profile.translate(0, 0, -0.015);
  mesh(hook, profile, mat(0x17191d, 0.08, 0.29));
  // Compute the minimum hinge angle from the actual beveled outline for
  // both directions. A curved hook contacts the deck at different points.
  const points = profile.attributes.position;
  const samples = [];
  const seen = new Set();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      down = -points.getY(i);
    const key = x + "," + down;
    if (seen.has(key)) continue;
    seen.add(key);
    const radius = Math.hypot(x, down);
    if (radius > 0.1) samples.push({ radius, offset: Math.atan2(x, down) });
  }
  let side, angle, rate, touching;
  function reset() {
    side = -1;
    angle = rate = 0;
    touching = false;
    hook.rotation.z = 0;
  }
  reset();
  function update(clearance, speed, dt, loaded) {
    if (!touching && Math.abs(speed) > 0.005) side = -Math.sign(speed);
    if (loaded) {
      angle = rate = 0;
      touching = false;
    } else {
      // Keep the approach direction through the last few millimeters, even
      // after skid friction has brought the helicopter to a complete stop.
      let required = 0;
      for (const { radius, offset } of samples) {
        if (radius > clearance)
          required = Math.max(
            required,
            Math.acos(Math.max(0, clearance) / radius) - side * offset,
          );
      }
      touching = required > 0;
      // Gravity swings the hook down as the skids lift away. Integrate in
      // small steps so release is stable even at low display frame rates.
      const n = Math.ceil(dt * 120);
      for (let i = 0; i < n; i++) {
        const t = dt / n;
        rate -= t * (270 * Math.sin(angle) + 26 * rate);
        angle += rate * t;
      }
      if (side * angle < required) {
        angle = side * required;
        rate = 0;
      }
    }
    hook.rotation.z = angle;
  }
  return { sling, hook, reset, update };
}

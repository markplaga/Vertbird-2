import * as T from "three";
import { sectionAt, radius } from "./dynamics.mjs";

// Sweep the carrier, drive shaft and end ferrules along the same neutral axis.
// Keep buffers allocated between frames, including for shadow passes.
export function makeBoom(parent, metal, dark) {
  const pieces = [];
  function sweep(material, x, width, height, sides, start = 0, end = 1) {
    const count = Math.ceil(64 * (end - start));
    const geo = new T.BufferGeometry(),
      indices = [];
    const pos = new T.BufferAttribute(
      new Float32Array(3 * (count + 1) * sides),
      3,
    );
    geo.setAttribute("position", pos.setUsage(T.DynamicDrawUsage));
    for (let j = 0; j < count; j++)
      for (let k = 0; k < sides; k++) {
        const a = j * sides + k,
          b = j * sides + ((k + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    geo.setIndex(indices);
    const obj = new T.Mesh(geo, material);
    obj.castShadow = true;
    obj.frustumCulled = false;
    parent.add(obj);
    pieces.push((bend) => {
      for (let j = 0; j <= count; j++) {
        const u = start + ((end - start) * j) / count,
          [y, z] = sectionAt(u, bend);
        const tangent = (2 * u - 1) * bend;
        for (let k = 0; k < sides; k++) {
          const phi = (2 * Math.PI * (k + 0.5)) / sides;
          const offset = height * Math.sin(phi);
          pos.setXYZ(
            j * sides + k,
            x + width * Math.cos(phi),
            y + offset * Math.cos(tangent),
            z - offset * Math.sin(tangent),
          );
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    });
  }
  sweep(dark, 0, 0.094, 0.024, 4);
  sweep(metal, 0, 0.026, 0.031, 10);
  sweep(metal, 0, 0.083, 0.055, 10, 0.02, 0.084);
  sweep(metal, 0, 0.08, 0.052, 10, 1 - 0.45 / radius, 1 - 0.15 / radius);
  let last = Infinity;
  return (bend) => {
    if (Math.abs(bend - last) < 1e-5) return;
    last = bend;
    for (const update of pieces) update(bend);
  };
}

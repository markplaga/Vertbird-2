import * as T from "three";
export const settings = [
  [
    "Living room",
    "lythwood_lounge",
    "wood_table_001",
    -1.52,
    0xffedd7,
    1.65,
    1.35,
  ],
  [
    "Aircraft workshop",
    "aircraft_workshop_01",
    "metal_plate",
    1.05,
    0xe4f4ff,
    2.05,
    1.65,
  ],
  [
    "Back garden",
    "suburban_garden",
    "weathered_planks",
    -0.85,
    0xfff6d9,
    2.65,
    1.14,
  ],
  ["Studio"],
  [
    "Manhattan apartment",
    "loft",
    "wood_table_001",
    Math.PI / 2,
    0xffdbb1,
    1.52,
    1.3,
    [0.5, 0.65, 0.014, 2.0],
  ],
  [
    "Park spectators",
    "park",
    "weathered_planks",
    1.33,
    0xfff0d4,
    2.3,
    1.16,
    [0.465, 0.77, 0.014, 2.35, 0.31],
  ],
  [
    "Air Force base",
    "base",
    "metal_plate",
    1.29,
    0xe4efff,
    2.08,
    1.58,
    [0.46, 0.87, 0.017, 2.65, 0.175],
  ],
  [
    "Sunset boardwalk",
    "pier",
    "weathered_planks",
    1.68,
    0xffc280,
    1.79,
    1.32,
    [0.52, 0.66, 0.017, 2.35],
  ],
];
const topY = -0.02,
  thickness = 0.54,
  legHeight = 10;
export const floorY = topY - thickness - legHeight;

export function buildTable(scene) {
  const table = new T.Mesh(
    new T.BoxGeometry(29, thickness, 26.6),
    new T.MeshStandardMaterial({ roughness: 0.64 }),
  );
  table.position.set(0, topY - thickness / 2, -2);
  table.receiveShadow = true;
  scene.add(table);
  const support = new T.MeshStandardMaterial({
    color: 0x422d21,
    roughness: 0.55,
  });
  const legs = [];
  function beam(x, y, z, w, h, d) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), support);
    part.position.set(x, y, z);
    table.add(part);
    return part;
  }
  for (const x of [-1, 1]) {
    beam(0, -0.69, x * 12.25, 27.4, 0.84, 0.35);
    beam(x * 13.25, -0.69, 0, 0.35, 0.84, 24.42);
    for (const z of [-1, 1]) {
      legs.push(
        beam(
          x * 13.25,
          -(thickness + legHeight) / 2,
          z * 12.21,
          0.83,
          legHeight,
          0.83,
        ),
      );
    }
  }
  // Soft occlusion anchored to the footprint, even in unlit panorama photos.
  const shadow = new T.Mesh(
    new T.PlaneGeometry(40, 38),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 point;
 void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;
 void main(){
 vec2 p=abs(point);
 float feet=length(p-vec2(13.25,12.21));
 float shade=0.29*(1.-smoothstep(-4.,6.,max(p.x-14.5,p.y-13.3)));
 gl_FragColor=vec4(.028,.021,.017,shade+.57*(1.-smoothstep(.35,1.65,feet)));
 }`,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, floorY + 0.012, -2);
  scene.add(shadow);
  return { table, support, legs };
}

// A continuous floor, wall and ceiling in world coordinates. UVs are set
// once per room. Orbit, chase and overhead all use the camera projection.
export function roomGeometry(focus, yaw) {
  const radius = 49,
    segments = 192;
  const [center, foot, scale, spread, lowerBand = 0] = focus ?? [
    0.25 + yaw / (2 * Math.PI),
    0,
    0,
    1,
  ];
  const positions = [],
    uv = [],
    indices = [];
  function ring(r, y, v) {
    const first = positions.length / 3;
    for (let j = 0; j <= segments; j++) {
      const a = (j / segments - 0.5) * 2 * Math.PI;
      positions.push(r * Math.sin(a), y, -r * Math.cos(a));
      // Fit the group portraits on the front wall without changing the
      // camera's field of view or scrolling the image as the player turns.
      const zoom = 1 + (spread - 1) * T.MathUtils.smoothstep(r, 18, radius);
      const azimuth = 2 * Math.atan2(zoom * Math.sin(a / 2), Math.cos(a / 2));
      uv.push(center + azimuth / (2 * Math.PI), v);
      const k = first + j,
        before = k - segments - 1;
      if (first && j) indices.push(before - 1, before, k, k, k - 1, before - 1);
    }
  }
  const eye = 19;
  for (let j = 0; j <= 48; j++) {
    const r = (radius * j) / 48;
    ring(
      r,
      floorY,
      focus ? ((1 - foot) * j) / 48 : Math.atan(r / eye) / Math.PI,
    );
  }
  for (let j = 1; j <= 64; j++) {
    const h = j * 1.25;
    const v = focus
      ? 1 - foot + h * scale + Math.min(h / 8, 1) * lowerBand
      : 0.5 + Math.atan((h - eye) / radius) / Math.PI;
    ring(
      radius,
      floorY + h,
      v > 0.87 ? 1 - 0.13 * Math.exp((0.87 - v) / 0.13) : v,
    );
  }
  ring(0, floorY + 80, 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

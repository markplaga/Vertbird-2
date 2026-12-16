import * as T from "three";
const settings = [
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
];
export function makeRooms(scene, ground, sun, selector, R) {
  const original = scene.environment;
  const loader = new T.TextureLoader();
  const table = new T.Mesh(
    new T.BoxGeometry(29, 0.54, 26.6),
    new T.MeshStandardMaterial({ roughness: 0.64 }),
  );
  table.position.set(0, -0.29, -2);
  table.receiveShadow = true;
  scene.add(table);
  const support = new T.MeshStandardMaterial({
    color: 0x302720,
    roughness: 0.55,
  });
  for (const x of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(27.4, 0.84, 0.35), support);
    rail.position.set(0, -0.64, x * 12.25);
    table.add(rail);
    for (const z of [-1, 1]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.83, 10, 0.83), support);
      leg.position.set(x * 13.25, -5.18, z * 12.21);
      table.add(leg);
    }
  }
  const mat = new T.Mesh(new T.CircleGeometry(R + 0.78, 128), ground.material);
  mat.rotation.x = -Math.PI / 2;
  mat.receiveShadow = true;
  scene.add(mat);
  const cache = new Map();
  function load(name) {
    if (!cache.has(name))
      cache.set(
        name,
        loader.loadAsync("rooms/" + name + ".webp").then((t) => {
          t.colorSpace = T.SRGBColorSpace;
          return t;
        }),
      );
    return cache.get(name);
  }
  selector.replaceChildren(...settings.map(([name], i) => new Option(name, i)));
  const requested = Number(new URLSearchParams(location.search).get("room"));
  selector.selectedIndex = settings[requested] ? requested : 0;
  let version = 0;
  return async function apply(mission) {
    const current = ++version;
    const night = mission === 4 || mission === 11;
    const [label, photo, surface, yaw, tint, direct, ambient] =
      settings[selector.selectedIndex];
    function studio() {
      scene.environment = original;
      scene.background = scene.fog.color.clone();
      scene.fog.density = 0.022;
      scene.backgroundBlurriness = 0;
      scene.backgroundIntensity = 1;
      scene.environmentIntensity = night ? 0.42 : 0.65;
      sun.intensity = night ? 0.68 : 2.3;
      sun.color.set(0xfff5df);
      scene.backgroundRotation.y = scene.environmentRotation.y = 0;
      ground.visible = true;
      mat.visible = table.visible = false;
      document.body.classList.remove("photo");
    }
    if (!photo) {
      studio();
      return;
    }
    try {
      const [sky, top] = await Promise.all([load(photo), load(surface)]);
      if (current !== version) return;
      sky.mapping = T.EquirectangularReflectionMapping;
      top.wrapS = top.wrapT = T.RepeatWrapping;
      top.repeat.set(2, 2);
      top.anisotropy = 8;
      table.material.map = table.material.bumpMap = top;
      table.material.bumpScale = 0.025;
      table.material.roughness = surface === "metal_plate" ? 0.5 : 0.67;
      table.material.needsUpdate = true;
      scene.environment = scene.background = sky;
      scene.backgroundRotation.y = scene.environmentRotation.y = yaw;
      scene.fog.density = 0.006;
      scene.backgroundBlurriness = 0.04;
      support.color.set(surface === "metal_plate" ? 0x302f33 : 0x422d21);
      scene.backgroundIntensity = night ? 0.13 : 0.93;
      scene.environmentIntensity = night ? 0.43 : ambient;
      sun.color.set(tint);
      sun.intensity = night ? 0.68 : direct;
      ground.visible = false;
      mat.visible = !!mission;
      table.visible = true;
      document.body.classList.add("photo");
    } catch (e) {
      if (current !== version) return;
      console.warn(label, e);
      selector.selectedIndex = 3;
      studio();
    }
  };
}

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
  [
    "Manhattan apartment",
    "loft",
    "wood_table_001",
    Math.PI / 2,
    0xffdbb1,
    1.52,
    1.3,
    [0.5, 0.395],
  ],
  [
    "Park spectators",
    "park",
    "weathered_planks",
    1.33,
    0xfff0d4,
    2.3,
    1.16,
    [0.465, 0.292],
  ],
  [
    "Air Force base",
    "base",
    "metal_plate",
    1.29,
    0xe4efff,
    2.08,
    1.58,
    [0.46, 0.46, 0.72],
  ],
  [
    "Sunset boardwalk",
    "pier",
    "weathered_planks",
    1.68,
    0xffc280,
    1.79,
    1.32,
    [0.52, 0.38],
  ],
];
export function makeRooms(scene, ground, sun, selector, R) {
  const original = scene.environment;
  const backdrop = panorama(scene);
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
    const [label, photo, surface, yaw, tint, direct, ambient, focus] =
      settings[selector.selectedIndex];
    function studio() {
      backdrop();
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
      delete document.body.dataset.environment;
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
      scene.environment = sky;
      scene.background = focus ? null : sky;
      backdrop(sky, focus, night ? 0.25 : 1);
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
      document.body.dataset.environment = photo;
    } catch (e) {
      if (current !== version) return;
      console.warn(label, e);
      selector.selectedIndex = 3;
      studio();
    }
  };
}
// The new panoramas have different subject heights. Keep their focal band
// above the playing surface, and pan around the room with the orbit camera.
function panorama(scene) {
  const direction = new T.Vector3();
  const uniforms = {
    image: { value: null },
    focus: { value: new T.Vector3() },
    view: { value: new T.Vector3() },
    brightness: { value: 1 },
  };
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 coord;
 void main(){coord=uv; gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `uniform sampler2D image;
 uniform vec3 focus;
 uniform vec3 view;
 uniform float brightness;
 varying vec2 coord;
 void main(){
 float width=focus.z>0.?focus.z:clamp(.82*view.z,.92,1.7);
 float u=focus.x+view.x+(coord.x-.5)*min(.98,view.z/(2.*width));
 float v=1.-focus.y+(coord.y-.77)/width+view.y;
 if(v<.19)v=.19*exp((v-.19)/.19);
 if(v>.88)v=1.-.12*exp((.88-v)/.12);
 gl_FragColor=vec4(texture2D(image,vec2(u,v)).rgb*brightness,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  screen.renderOrder = -1000;
  screen.frustumCulled = false;
  screen.visible = false;
  screen.onBeforeRender = (_, __, camera) => {
    camera.getWorldDirection(direction);
    uniforms.view.value.set(
      Math.atan2(direction.x, -direction.z) / (2 * Math.PI),
      (0.23 + Math.asin(direction.y)) * 0.39,
      camera.aspect,
    );
  };
  scene.add(screen);
  return (sky, focus, brightness) => {
    screen.visible = !!focus;
    if (!focus) return;
    sky.wrapS = T.RepeatWrapping;
    uniforms.image.value = sky;
    uniforms.focus.value.set(focus[0], focus[1], focus[2] ?? 0);
    uniforms.brightness.value = brightness;
  };
}

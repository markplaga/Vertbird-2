import {
  settings,
  roomGeometry,
  buildTable,
  floorY,
} from "./room-geometry.mjs";
import * as T from "three";
export function makeRooms(scene, ground, sun, selector, R) {
  const original = scene.environment;
  const backdrop = panorama(scene);
  const loader = new T.TextureLoader();
  const { table, support } = buildTable(scene);
  const studioFloor = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    new T.MeshStandardMaterial({ color: 0xa39b90, roughness: 0.93 }),
  );
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = floorY;
  studioFloor.receiveShadow = true;
  scene.add(studioFloor);
  ground.visible = false;
  const mat = new T.Mesh(new T.CircleGeometry(R + 0.78, 128), ground.material);
  mat.rotation.x = -Math.PI / 2;
  mat.receiveShadow = true;
  scene.add(mat);
  const tabletop = table.material;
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
      studioFloor.visible = true;
      table.material = ground.material;
      support.color.set(0x423c36);
      mat.visible = false;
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
      table.material = tabletop;
      table.material.map = table.material.bumpMap = top;
      table.material.bumpScale = 0.025;
      table.material.roughness = surface === "metal_plate" ? 0.5 : 0.67;
      table.material.needsUpdate = true;
      scene.environment = sky;
      scene.background = null;
      backdrop(sky, focus, yaw, night ? 0.19 : 0.97);
      scene.backgroundRotation.y = scene.environmentRotation.y = yaw;
      scene.fog.density = 0.006;
      scene.backgroundBlurriness = 0.04;
      support.color.set(surface === "metal_plate" ? 0x302f33 : 0x422d21);
      scene.backgroundIntensity = night ? 0.13 : 0.93;
      scene.environmentIntensity = night ? 0.43 : ambient;
      sun.color.set(tint);
      sun.intensity = night ? 0.68 : direct;
      studioFloor.visible = false;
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

function panorama(scene) {
  // Blend a planar sample of the same floor over the panorama's lower
  // pole. Both texture coordinates are fixed to the room, including on zoom.
  const uniforms = {
    photo: { value: null },
    brightness: { value: 1 },
    floorSample: { value: new T.Vector2() },
  };
  const shell = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      varying vec2 pano;
      varying vec3 point;
      void main(){
        pano=uv;
        point=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform sampler2D photo;
      uniform float brightness;
      uniform vec2 floorSample;
      varying vec2 pano;
      varying vec3 point;
      void main(){
        vec3 color=texture2D(photo,pano).rgb;
        float weight=1.-smoothstep(10.,32.,length(point.xz));
        if(point.y<0. && weight>0.){
          vec2 planar=vec2(floorSample.x,floorSample.y*.5)+point.xz*vec2(.003,floorSample.y/70.);
          color=mix(color,texture2D(photo,planar).rgb,weight);
        }
        gl_FragColor=vec4(color*brightness,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  shell.visible = false;
  scene.add(shell);
  return (sky, focus, yaw, brightness) => {
    shell.visible = !!sky;
    if (!sky) return;
    if (uniforms.photo.value !== sky) {
      sky.wrapS = T.RepeatWrapping;
      shell.geometry.dispose();
      shell.geometry = roomGeometry(focus, yaw);
      uniforms.photo.value = sky;
      uniforms.floorSample.value.set(focus?.[0] ?? 0.3, focus ? 1 - focus[1] : 0.22);
    }
    uniforms.brightness.value = brightness;
  };
}

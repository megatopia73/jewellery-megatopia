import * as T from "three";
import { type Jewel } from "./jewels";
import { material } from "./materials";
import { poses } from "./pose";
import { products } from "../catalog";

// Only the hovered tile runs. Borrow a small square of the same drawing
// buffer underneath the opaque catalogue, then copy it to the active tile.
// The studio lighting is independent of any saved configuration.
export function catalogue(
  renderer: T.WebGLRenderer,
  get: (id: number) => Jewel,
  silk: T.Texture,
  signal: AbortSignal,
) {
  const screen = renderer.domElement;
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.1, 22);
  camera.position.z = 7.4;
  const room = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
    varying vec2 v;
    void main(){
      float r=length(v-vec2(.5,.38));
      float haze=.86*exp(-5.6*r*r);
      vec3 color=mix(vec3(.091,.077,.07),vec3(.259,.20,.179),haze);
      color+=.014*fract(sin(dot(v,vec2(21.23,643.27)))*19349.8);
      gl_FragColor=vec4(color,1.);
    }`,
    }),
  );
  room.frustumCulled = false;
  room.renderOrder = -1;
  stage.add(room);
  const view = new T.Group();
  stage.add(view);
  let tile: HTMLCanvasElement | null = null,
    focused = -1,
    x = 0,
    y = 0,
    entered = 0,
    last = 0;
  const aim = new T.Vector2();
  const stop = () => {
    tile?.classList.remove("live");
    tile = null;
  };
  document.addEventListener(
    "pointerover",
    (e) => {
      const next =
        e.pointerType === "mouse" && e.target instanceof Element
          ? e.target.closest(".card")?.querySelector("canvas")
          : null;
      if (tile === next) return;
      stop();
      if (!next) return;
      tile = next;
      entered = performance.now();
      last = entered;
      x = y = 0;
      aim.set(e.clientX, e.clientY);
    },
    { signal },
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (tile) aim.set(e.clientX, e.clientY);
    },
    { signal },
  );
  window.addEventListener("blur", stop, { signal });
  document.addEventListener("pointerleave", stop, { signal });
  let finishes: T.ShaderMaterial[] = [];
  const release = () => finishes.forEach((m) => m.dispose());
  signal.addEventListener("abort", () => {
    release();
    room.material.dispose();
    room.geometry.dispose();
  });
  function load(id: number) {
    if (focused === id) return;
    focused = id;
    view.clear();
    release();
    const p = products[id];
    const { group, mats } = get(id);
    finishes = [
      material("gold", p.m),
      material("diamond", p.g),
      material("pave"),
    ];
    finishes[1].defines.LITE = 1;
    finishes[0].uniforms.silk.value = silk;
    finishes[0].uniforms.contact.value = id === 0 ? 1 : 0;
    for (const item of group.children) {
      const mesh = item as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
      const copy = new T.Mesh(
        mesh.geometry,
        finishes[mats.indexOf(mesh.material)],
      );
      copy.position.copy(mesh.userData.home || mesh.position);
      copy.quaternion.copy(mesh.quaternion);
      copy.scale.copy(mesh.scale);
      view.add(copy);
    }
  }
  function paint(now: number) {
    if (!tile?.isConnected) {
      stop();
      return false;
    }
    if (now - last < 1000 / 45 || now - entered < 85) return false;
    const context = tile.getContext("2d", { alpha: false });
    const box = tile.getBoundingClientRect();
    if (!context || !box.width) return false;
    const size = Math.min(
      640,
      screen.width,
      screen.height,
      Math.ceil(box.width * Math.max(1, devicePixelRatio)),
    );
    if (tile.width !== size || tile.height !== size)
      tile.width = tile.height = size;
    const id = Number(tile.dataset.piece);
    const ease = 1 - Math.exp((last - now) * 0.008);
    last = now;
    load(id);
    const [pitch, yaw, roll] = poses[id];
    x +=
      ease *
      (T.MathUtils.clamp((aim.x - box.left) / box.width - 0.5, -0.5, 0.5) - x);
    y +=
      ease *
      (T.MathUtils.clamp((aim.y - box.top) / box.height - 0.5, -0.5, 0.5) - y);
    const time = (now - entered) * 0.001;
    const sweep = 1 - Math.exp(-time * 3);
    view.rotation.set(
      pitch + 0.78 * y * sweep,
      yaw +
        sweep *
          (x * ([2, 5, 6, 7].includes(id) ? 1.36 : 2.82) +
            0.21 * Math.sin(time * 1.4)),
      roll - 0.22 * x * sweep,
      "ZYX",
    );
    view.scale.setScalar(
      (0.91 + sweep * 0.12) * ([2, 5, 6, 7].includes(id) ? 0.88 : 1),
    );
    if (id === 3) view.scale.y *= 0.79;
    for (const m of finishes) {
      m.uniforms.clock.value = time;
      m.uniforms.pointer.value.set(x, y);
      m.uniforms.flash.value = 0.48 * Math.exp(-time * 2.4);
    }
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, size, size);
    renderer.setViewport(0, 0, size, size);
    renderer.render(stage, camera);
    context.drawImage(
      screen,
      0,
      screen.height - size,
      size,
      size,
      0,
      0,
      size,
      size,
    );
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, screen.width, screen.height);
    tile.classList.add("live");
    return true;
  }
  return paint;
}

import { catalogue } from "./catalogue";
import { makeLoupe, lettering } from "./loupe";
import { gestures } from "./gestures";
import { orbits } from "./orbits";
import * as T from "three";
import { jewel, type Jewel } from "./jewels";
import { poses } from "./pose";
import { effects, glints } from "./effects";
import { material } from "./materials";
import { gemColors, metalColors } from "../catalog";
import { sound } from "../audio";
import type { Actions, View } from "./state";
const { sin, cos, min, max, abs, exp, PI } = Math,
  V = T.Vector3;
const ease = (a: number, b: number, t: number) =>
  T.MathUtils.smoothstep(t, a, b);
const clamp = (v: number) => max(0, min(1, v));
const dispose = (root: T.Object3D) => {
  const assets = new Set<T.Material | T.BufferGeometry>();
  root.traverse((obj) => {
    if (
      obj instanceof T.Mesh ||
      obj instanceof T.Points ||
      obj instanceof T.Line
    ) {
      assets.add(obj.geometry);
      assets.add(obj.material);
    }
  });
  assets.forEach((a) => a.dispose());
};
const limits = [0, 1, 2, 3.42, 5, 6];
const axis = [
  [0.04, -0.85, 0],
  [-0.4, -0.83, 0],
  [0, 0.05, 0],
  [0, 0.58, 0],
  [0, 1.06, 0],
  [0.72, -0.14, 0],
  [-0.85, 0.34, 0],
];
export function run(canvas: HTMLCanvasElement, state: View, action: Actions) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) {
    action.fail();
    return () => {};
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: false,
  });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const soft = /swiftshader|llvmpipe/i.test(
    gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ??
        gl.RENDERER,
    ),
  );
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(24, 1, 0.01, 90);
  const distance = 7.65,
    span = distance * 2 * Math.tan(PI / 15);
  cam.position.z = distance;
  const { bg, ribbon, dust, uniforms: u } = effects();
  const glass = makeLoupe(renderer, cam, soft);
  const engraving = lettering();
  const stars = glints();
  const animateOrbits = orbits(scene, soft, span);
  scene.add(bg, ribbon, dust, stars);
  const cache = new Map<number, Jewel>();
  const liteGem =
    soft || gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) < 220;
  function get(i: number) {
    let a = cache.get(i);
    if (!a) {
      a = jewel(i);
      if (liteGem) a.mats[1].defines.LITE = 1;
      cache.set(i, a);
      scene.add(a.group);
    }
    return a;
  }
  const ball = new T.Mesh(new T.SphereGeometry(1, 48, 32), material("gold"));
  scene.add(ball);
  const drops = Array.from({ length: 10 }, () => {
    const m = new T.Mesh(new T.SphereGeometry(1, 12, 12), ball.material);
    scene.add(m);
    return m;
  });
  const chain = new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 8 }, () => new V()),
    ),
    new T.LineBasicMaterial({
      color: 0xbe8549,
      transparent: true,
      opacity: 0.68,
    }),
  );
  scene.add(chain);
  const clockStart = performance.now();
  let pending = true,
    opened = 0,
    killed = false,
    failed = false,
    last = clockStart,
    frame = 0,
    quality = 1,
    slow = 0;
  const loader = new T.TextureLoader();
  let visited = false;
  try {
    visited = !!sessionStorage.getItem("megatopia-entered");
  } catch {}
  const intro = !visited && !reduce && !location.hash && scrollY < 5;
  const silk = loader.load(
    "/silk.webp",
    () => {
      if (!killed) {
        pending = false;
        opened = performance.now();
      }
    },
    undefined,
    () => {
      failed = true;
      action.fail();
    },
  );
  u.silk.value = silk;
  let campaign: T.Texture | undefined, vault: T.Texture | undefined;
  const mouse = new T.Vector2(0.5, 0.5),
    aim = new T.Vector2(0.5, 0.5);
  const hit = new T.Raycaster();
  let scrollQuality = false,
    scrollEnd = 0;
  let width = 0,
    height = 0,
    portrait = false,
    aspect = 1,
    dpr = 1,
    section = 0,
    chapter = -1,
    time = 0;
  let pullX = 0,
    pullY = 0,
    released = -10,
    downX = 0,
    downY = 0,
    oldX = 0,
    oldY = 0,
    drag = "",
    motion = 0,
    spin = 0,
    tilt = 0,
    speed = 0;
  let galleryID = -1,
    slideOffset = 0,
    heroId = -1,
    change = -5,
    primary = -1,
    zoom = 1,
    lastReset = -1,
    focus = -1,
    autoAngle = 0,
    carousel = 0,
    labTime = 0;
  let labelNodes: HTMLElement[] = [],
    cursor: HTMLElement | null = null;
  const updateSize = () => {
    width = innerWidth;
    height = innerHeight;
    aspect = width / height;
    portrait = (width < 760 && aspect < 1.2) || aspect < 0.92;
    dpr =
      min(
        devicePixelRatio,
        portrait ? 2 : 1.65,
        soft ? min(1.3, Math.sqrt(985000 / (width * height))) : 2,
      ) * quality;
    if (scrollQuality) dpr *= 0.72;
    renderer.setSize(width * dpr, height * dpr, false);
    u.aspect.value = cam.aspect = aspect;
    cam.updateProjectionMatrix();
    dust.material.uniforms.density.value = dpr;
    ribbon.material.uniforms.width.value = max(1, 1 / dpr);
    labelNodes = Array.from(document.querySelectorAll<HTMLElement>(".marker"));
    cursor = document.getElementById("cursor");
  };
  updateSize();
  const lineY = (x: number) => {
    const shift = portrait ? 0.34 : 0.68;
    const y = portrait
      ? 0.325 + 0.038 * cos((x - 0.09) * 6) - 0.035 * x
      : 0.828 -
        0.309 * ease(0.338, 0.676, x) -
        0.119 * ease(0.75, 1.03, x) +
        0.026 * sin(11 * x + 1.3);
    return (
      y +
      (portrait ? 0.47 : 1) *
        (0.025 * sin(9 * x - time * 0.81) + 0.013 * sin(18 * x + time * 0.48)) +
      0.18 * (1 - shift) * section
    );
  };
  const distanceFromLine = (x: number) => abs(x - pullX);
  function strand(x: number) {
    const d = distanceFromLine(x),
      a = drag === "pull" ? 0 : time - released;
    const bend = pullY * exp(-d * 9 - a * 2.9) * cos(a * 14 - d * 9);
    return (
      lineY(x) +
      bend +
      0.18 *
        (aim.y - lineY(x)) *
        exp(-abs(aim.x - x) * 15 - abs(aim.y - lineY(x)) * 8)
    );
  }
  const pointers = new Map<number, T.Vector2>();
  let pinch = 1,
    startZoom = 1;
  const events = new AbortController(),
    options = { signal: events.signal };
  const ritual = gestures(events, reduce);
  const turntable =
    reduce || !matchMedia("(any-hover: hover)").matches
      ? null
      : catalogue(renderer, get, silk, events.signal);
  let restore = false;
  let rotation = 0,
    momentum = 0,
    heldFrame = 0,
    wakeTime = -5;
  function pick() {
    hit.setFromCamera(new T.Vector2(2 * aim.x - 1, 1 - aim.y * 2), cam);
    const meshes = Array.from(cache.values())
      .filter((a) => a.group.visible)
      .map((a) => a.group);
    return hit.intersectObjects(meshes, true)[0]?.object;
  }
  const canTouch = (event: PointerEvent) =>
    !state.blocked && event.target === canvas;
  function pointer(e: PointerEvent) {
    aim.set(e.clientX / width, e.clientY / height);
    if (cursor) {
      cursor.style.left = e.clientX + "px";
      cursor.style.top = e.clientY + "px";
    }
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!canTouch(e)) return;
      pointer(e);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
      if (pointers.size === 2 && state.lab) {
        drag = "pinch";
        const [a, b] = Array.from(pointers.values());
        pinch = max(a.distanceTo(b), 1);
        startZoom = state.zoom;
        return;
      }
      motion = 0;
      oldX = downX = e.clientX;
      oldY = downY = e.clientY;
      speed = 0;
      if (state.lab) drag = state.loupe ? "inspect" : "rotate";
      else if (section < 0.15 && abs(aim.y - strand(aim.x)) * height < 18) {
        pullX = aim.x;
        pullY = 0;
        drag = "pull";
      } else if (section < 0.25) {
        drag = "rotate";
        ritual.press("eclipse");
      } else if (section < 1.6) drag = "swipe";
      else if (section < 2.6) {
        drag = "slow";
        ritual.press("cut");
      } else if (section < 4.6) {
        drag = "part";
        ritual.press("join");
      } else if (section < 5.5) drag = "campaign";
      else if (section < 6.55) {
        drag = "orbit";
        momentum = 0;
      }
    },
    options,
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer(e);
      if (e.target instanceof Element && cursor) {
        const label = e.target.closest("[data-cue]")?.getAttribute("data-cue");
        let text = label || "";
        if (canTouch(e)) {
          if (state.lab) text = state.loupe ? "" : "ROTATE";
          else if (section < 0.2 && abs(aim.y - strand(aim.x)) * height < 14)
            text = "PULL";
          else if (
            section < 0.2 &&
            ((portrait && aim.y < 0.49) || (!portrait && aim.x > 0.46))
          )
            text = "DRAG";
          else if (section > 0.7 && section < 1.45) text = "VIEW";
          else if (section > 1.6 && section < 2.45) text = "CUT";
          else if (section > 5.65 && section < 6.27) text = "SPIN";
        }
        if (cursor.textContent !== text) cursor.textContent = text;
        cursor.classList.toggle("wide", !!text);
      }
      if (!pointers.has(e.pointerId)) return;
      pointers.get(e.pointerId)?.set(e.clientX, e.clientY);
      motion = max(motion, Math.hypot(downX - e.clientX, downY - e.clientY));
      if (drag === "pinch" && pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        action.magnify((startZoom * a.distanceTo(b)) / pinch);
      }
      if (drag === "pull") pullY = aim.y - lineY(pullX);
      if (drag === "orbit") {
        const angle = (qx: number, qy: number) =>
          Math.atan2(height / 2 - qy, qx - width / 2);
        const theta = angle(e.clientX, e.clientY) - angle(oldX, oldY);
        const delta = Math.atan2(sin(theta), cos(theta));
        momentum = max(-4, min(4, delta * 24));
        rotation += delta;
      }
      if (drag === "rotate") {
        speed = (e.clientX - oldX) * 0.009;
        spin += speed;
        tilt += 0.008 * (e.clientY - oldY);
      }
      if (drag === "swipe") carousel = (e.clientX - downX) / width;
      oldX = e.clientX;
      oldY = e.clientY;
    },
    options,
  );
  function end(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (drag === "rotate" || drag === "slow" || drag === "part")
      ritual.release();
    const wasHeld = ritual.consumeClick() || heldFrame > 0.25;
    if (drag === "pull") {
      released = time;
      wakeTime = time;
      sound("pull");
    }
    if (e.type === "pointerup") {
      if (motion > 26) {
        const delta = downX > e.clientX ? 1 : -1;
        if (drag === "swipe") action.select(delta);
        if (drag === "campaign") action.slide(delta);
      } else if (!state.lab && !wasHeld) {
        const obj = pick();
        if (obj && drag === "part") action.part(obj.userData.part);
        if (obj && (drag === "swipe" || drag === "rotate" || drag === "orbit"))
          action.inspect(obj.parent!.userData.id);
      }
    }
    drag = "";
  }
  window.addEventListener("pointerup", end, options);
  window.addEventListener("pointercancel", end, options);
  let lastScroll = 0;
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.blocked && state.lab) {
        e.preventDefault();
        action.magnify(state.zoom - e.deltaY * 0.001);
      }
      if (
        abs(section - 1) < 0.22 &&
        abs(e.deltaX) > abs(e.deltaY) &&
        performance.now() - lastScroll > 330
      ) {
        action.select(Math.sign(e.deltaX));
        lastScroll = performance.now();
      }
    },
    { ...options, passive: false },
  );
  window.addEventListener("resize", updateSize, options);
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      failed = true;
      action.fail();
    },
    options,
  );

  window.addEventListener(
    "scroll",
    () => {
      // Reduce fill only for sustained travel on low-throughput devices.
      // Restore full resolution immediately after the journey settles.
      if (reduce || state.lab || (!soft && quality > 0.84)) return;
      scrollEnd = performance.now() + 170;
      if (!scrollQuality) {
        scrollQuality = true;
        updateSize();
      }
    },
    options,
  );
  const tone = new T.Color(),
    pos = new V(),
    target = new V();
  function draw(now: number) {
    if (killed || failed) return;
    frame = requestAnimationFrame(draw);
    if (document.hidden) return;
    if (state.blocked && opened < 0) {
      if (state.catalogue) {
        if (turntable?.(now)) restore = true;
        return;
      }
      if (!restore) return;
    }
    restore = false;
    if (scrollQuality && now >= scrollEnd) {
      scrollQuality = false;
      updateSize();
    }
    const dt = min(0.17, (now - last) / 1000);
    if (soft && dt < 0.06 && !drag) return;
    last = now;
    if (dt > (soft ? 0.095 : 0.028)) slow++;
    else slow = max(0, slow - 2);
    if (slow > (soft ? 19 : 44) && quality > (soft ? 0.87 : 0.76)) {
      quality *= 0.865;
      slow = 0;
      updateSize();
    }
    const s = 1 - exp(-dt * 9);
    time += dt * (drag === "slow" ? 0.075 : 1);
    const t = reduce ? 0 : time;
    const lab = state.lab;
    const raw =
      scrollY / (document.getElementById("start")?.offsetHeight || height);
    section = lab ? 0 : raw;
    const p = section;
    ritual.step(dt, p, lab || state.blocked, motion > 10 && drag !== "slow");
    const { eclipse, cut, join, lift } = ritual.weights;
    heldFrame = drag === "part" ? join : 0;
    if (drag !== "orbit") {
      rotation += momentum * dt;
      momentum *= exp(-dt * 2.9);
    }
    u.eclipse.value = eclipse;
    u.cut.value = cut;
    u.lift.value = lift;
    u.drop.value = ease(6.26, 6.79, p);
    u.crystalTone.value.lerp(
      tone.set(gemColors[state.crystal]).convertLinearToSRGB(),
      s,
    );

    const ch = limits.reduce(
      (best, n, i) => (abs(n - p) < abs(limits[best] - p) ? i : best),
      0,
    );
    if (ch !== chapter && !lab) {
      if (chapter >= 0) sound("move");
      chapter = ch;
      action.chapter(ch);
    }
    const birth =
      !intro || state.skip || lab || p > 0.01 || opened < 0
        ? 1
        : pending
          ? 0
          : clamp((now - opened) / 1470);
    if (opened >= 0 && !pending && birth === 1) {
      try {
        sessionStorage.setItem("megatopia-entered", "1");
      } catch {}
      action.ready();
      opened = -1;
    }
    mouse.lerp(aim, s * 0.62);
    const dx = reduce ? 0 : mouse.x - 0.5,
      dy = reduce ? 0 : mouse.y - 0.5;
    const mobile = portrait;
    const q = mobile ? min(0.565, aspect * 1.09) : min(1.12, aspect * 0.65);
    if (!vault && (!pending || p > 0.03)) {
      vault = loader.load("/vault.webp");
      u.vault.value = vault;
    }
    if (p > 1 && !campaign) {
      campaign = loader.load("/editorial.webp");
      u.photo.value = campaign;
    }
    u.t.value = t;
    u.p.value = p;
    u.cursor.value.set(mouse.x, 1 - mouse.y);
    u.birth.value = ease(0.32, 0.91, birth);
    u.studio.value = lab
      ? max(0, u.studio.value) + (state.studio - max(0, u.studio.value)) * s
      : -1;
    u.brightness.value = state.brightness;
    u.slide.value += (state.slide - u.slide.value) * s;
    u.zoom.value += ((state.expand ? 1 : 0) - u.zoom.value) * s;
    if (lab && (state.reset !== lastReset || focus !== state.config.id)) {
      spin = tilt = speed = autoAngle = 0;
      focus = state.config.id;
      lastReset = state.reset;
      labTime = time;
    }
    if (!lab && focus !== -1) {
      focus = -1;
      spin = tilt = speed = 0;
    }
    if (drag !== "rotate") {
      spin += speed * dt * 24;
      speed *= exp(-8 * dt);
      if (!lab) {
        spin = (spin - 2 * PI * Math.round(spin / (2 * PI))) * exp(-dt * 3.2);
        tilt *= exp(-dt * 3.2);
      }
    }
    if (!reduce && galleryID !== state.selected) {
      const prev = state.items.indexOf(galleryID),
        next = state.items.indexOf(state.selected);
      if (prev >= 0)
        slideOffset =
          ((next - prev + state.items.length) % state.items.length === 1
            ? 1
            : -1) *
            0.334 +
          carousel;
      galleryID = state.selected;
      carousel = 0;
    }
    if (drag !== "swipe") carousel *= exp(-dt * 6);
    slideOffset *= exp(-dt * 6);
    zoom += (state.zoom - zoom) * s;
    if (lab && state.spin && drag !== "rotate") autoAngle += dt * 0.48;
    cache.forEach((a) => (a.group.visible = false));
    primary = lab ? state.config.id : state.hero;
    if (primary !== heroId) {
      heroId = primary;
      change = time;
    }
    function show(
      i: number,
      x: number,
      y: number,
      size: number,
      rot: number[],
      light = 1,
      z = 0,
      explode = 0,
    ) {
      if (size < 0.004) return;
      const { group, mats } = get(i);
      group.visible = true;
      group.userData.id = i;
      group.position.set(x, y, z);
      group.scale.setScalar(size);
      group.rotation.set(rot[0], rot[1], rot[2], "ZYX");
      mats.forEach((mat, k) => {
        const un = mat.uniforms;
        const index = lab ? (k ? state.config.g : state.config.m) : -1;
        const hex = k ? gemColors[index] : metalColors[index];
        const col = hex || mat.userData.base;
        if (!mat.userData.base) mat.userData.base = un.tint.value.clone();
        if (k < 2 && mat.userData.old !== index) {
          un.last.value.copy(un.tint.value);
          if (hex) un.tint.value.set(hex).convertLinearToSRGB();
          else un.tint.value.copy(col || mat.userData.base);
          un.reveal.value = reduce ? 1 : 0;
          mat.userData.old = index;
        }
        un.reveal.value = min(1, un.reveal.value + dt * 1.36);
        un.power.value = light * (lab ? state.brightness : 1);
        un.clock.value = t + dx * 1.4;
        un.eclipse.value = eclipse;
        un.silk.value = silk;
        un.pointer.value.set(dx, dy);
        un.backstage.value = lab
          ? u.studio.value
          : 2 - ease(0.52, 0.92, p) * 1.81;
        un.engraved.value =
          (i === 0 || i === 4) &&
          k === 0 &&
          (!lab || state.config.engraving.length > 0 || i === 0)
            ? 1
            : 0;
        if (un.engraved.value)
          un.inscription.value = engraving.set(
            lab ? state.config.engraving : "",
          );
        un.flash.value = max(0, 1 - (time - wakeTime) * 1.4);
        un.contact.value = i === 0 && k === 0 ? 1 : 0;
        un.lab.value = lab ? u.studio.value / 3 : explode;
        un.ambient.value.set(0.67, 0.04, 0.036);
        if (lab)
          un.ambient.value.set(
            0.24 + 0.66 * sin(u.studio.value * 1.5) ** 2,
            0.06 + 0.12 * u.studio.value,
            0.038 + 0.11 * u.studio.value,
          );
      });
      group.children.forEach((obj) => {
        const mesh = obj as T.Mesh;
        const k = obj.userData.part;
        if (!mesh.userData.home) mesh.userData.home = mesh.position.clone();
        mesh.position.copy(mesh.userData.home);
        if (i === 0) {
          mesh.position.y +=
            explode * [0, -0.29, 0.22, 0.52, 0.83, -0.05, 0.06][k];
          mesh.position.x += explode * [0, -0.28, 0, 0, 0, 0.37, -0.42][k];
          if (k === 4 && birth < 1)
            mesh.position.y += (1 - ease(0.54, 0.837, birth)) * 3;
          if (explode) {
            mesh.visible =
              state.part < 0 ||
              join > 0.05 ||
              k === state.part ||
              (state.part === 4 && k === 3);
          } else mesh.visible = true;
        }
      });
      return group;
    }
    chain.visible = false;
    const a = poses[primary];
    const base = mobile ? 0.5 : 0.686;
    const entry = ease(0.31, 0.82, birth);
    ball.visible = birth < 0.67 || p > 6.38;
    const endScene = ease(6.37, 6.77, p);
    if (ball.visible) {
      const f = birth < 0.67 ? 1 - ease(0.35, 0.67, birth) : endScene;
      ball.position.set(0, p > 6 ? 0.52 + 0.37 * endScene : 0, 0);
      ball.scale.set(
        0.147 * f * (1 + 0.06 * sin(t * 5)),
        0.175 * f * (1 + 0.15 * cos(5 * t)),
        0.15 * f,
      );
      ball.rotation.y = t;
      ball.material.uniforms.clock.value = t;
    }
    drops.forEach((d, i) => {
      d.visible = birth < 0.52 || (birth > 0.82 && birth < 1);
      if (!d.visible) return;
      const burst = birth > 0.8,
        k = burst ? (birth - 0.82) * 5 : 1 - ease(0, 0.51, birth);
      d.position.set(
        k * cos(i * 2.4 + t) * 0.57 +
          (burst ? (base - 0.5) * span * aspect : 0),
        k * sin(i * 2.4 + t) * 0.57,
        0,
      );
      d.scale.setScalar((burst ? 0.012 : 0.044) * (burst ? 1 - k : k));
    });
    if (lab) {
      const scale =
        (mobile
          ? min(aspect * 0.99, 0.427)
          : min(0.912, aspect * (width < 1101 ? 0.59 : 0.66))) *
        (0.84 + 0.16 * ease(0, 0.5, time - labTime)) *
        zoom *
        ([2, 5, 6, 7].includes(primary) ? 0.84 : 1);
      show(
        primary,
        mobile ? 0 : -span * (width < 1101 ? 0.215 : 0.183) * aspect,
        mobile ? span * 0.226 : 0.018,
        scale,
        [
          a[0] + tilt + (state.loupe ? 0 : dy * 0.14) + state.gyroX,
          a[1] + spin + autoAngle + (state.loupe ? 0 : dx * 0.18) + state.gyroY,
          a[2] + 0.027 * sin(t),
        ],
      );
    } else if (p < 0.66) {
      const travel = reduce ? 0 : ease(0, 0.61, p);
      const dive = ease(0.08, 0.64, p);
      const x = (base - 0.5) * span * aspect;
      const y = (mobile ? 0.65 : -0.161) + (primary === 0 ? 0 : 0.106 * q);
      const shake = sin(birth * 120) * 0.03 * exp(-abs(birth - 0.84) * 38);
      show(
        primary,
        x * entry * (1 - dive),
        y * entry * (1 - dive) + 0.036 * sin(t * 0.73) + shake + 0.16 * eclipse,
        q *
          entry *
          ([2, 5, 6, 7].includes(primary) ? 0.85 : 1) *
          (1.018 + 0.7 * dive) *
          (0.82 + 0.18 * ease(0, 0.52, time - change)),
        [
          (a[0] + tilt + dy * 0.14 + 0.032 * sin(t * 0.51)) * (1 - travel),
          (a[1] + spin + dx * 0.29 + sin(t * 0.42) * 0.053) * (1 - travel),
          a[2] +
            0.04 * cos(t * 0.49) +
            0.26 * eclipse +
            0.9 * travel +
            (1 - entry) * 2.1,
        ],
        1 - ease(0.38, 0.62, p),
        travel * 7.97,
      );
    } else if (p < 2.53) {
      const i = state.selected,
        idx = state.items.indexOf(i),
        shift = carousel + slideOffset;
      const d = ease(1.09, 1.62, p);
      const b = poses[i],
        dist = ease(0.56, 1, p);
      const k = ease(2.32, 2.7, p);
      if (p < 1.62) {
        for (const j of [-1, 1]) {
          if (state.items.length < (j > 0 ? 2 : 3)) continue;
          const l =
            state.items[(idx + j + state.items.length) % state.items.length];
          const r = poses[l];
          show(
            l,
            (j * (mobile ? 0.382 : 0.334) + shift) * span * aspect,
            -0.123 + (mobile ? 0.052 : 0.09) * cos(t + j),
            q *
              (mobile ? 0.18 : 0.42) *
              dist *
              (1 - d) *
              (1 - 0.5 * j * slideOffset),
            [r[0], r[1] + j * 0.41 + 0.19 * sin(t), r[2] + j * 0.33],
            0.64,
            -0.28,
          );
        }
        show(
          i,
          span * aspect * shift,
          -0.17 + 0.024 * sin(t),
          min(0.568, q * (mobile ? 0.632 : 0.627)) *
            dist *
            (1 - abs(slideOffset) * 0.8) *
            (1 + d),
          [
            b[0] + dy * 0.46,
            b[1] + dx * 0.68 + 0.22 * sin(t * 0.54),
            b[2] + 0.06 * sin(t * 0.78),
          ],
          1 - d,
          d * 7.44,
        );
      }
      if (p > 2.32)
        show(0, 0, -0.72 * q, 1.25 * q * k, [0.8, 0.1, 0], 1, (1 - k) * 7.2);
    } else if (p < 4.52) {
      const spread =
        ease(2.66, 3.38, p) * (1 - ease(3.77, 4.46, p)) * (1 - join);
      const z = ease(2.48, 2.98, p) * (1 - ease(4.06, 4.56, p));
      const group = show(
        0,
        (mobile ? 0 : 0.158 * aspect * span) * z,
        mobile ? -0.28 : -0.13,
        (mobile ? q * 0.69 : 0.763) * (0.96 - 0.19 * spread) * z,
        [
          0.64 - 0.24 * spread,
          0.12 + dx * 0.48 + 0.08 * sin(t),
          -0.28 + 0.24 * spread,
        ],
        0.88,
        0,
        spread,
      );
      if (group) {
        group.updateMatrixWorld();
        labelNodes.forEach((node, i) => {
          const mesh = group.children.find((c) => c.userData.part === i)!;
          target.fromArray(axis[i]);
          if (i === 4) target.set(0, 0, 0);
          mesh.localToWorld(target).project(cam);
          const tx = (target.x + 1) * 50;
          const side = [1, 6, 3].includes(i) ? -1 : 1;
          // Keep the longest annotation inside the safe margin on 320px screens.
          const reach = i === 4 ? 109 : side < 0 ? 89 : 82;
          const end = mobile
            ? 50 + side * min(26, 50 - (reach * 100) / width)
            : 65 + side * 18;
          node.style.setProperty("--length", max(1, (end - tx) * side) + "vw");
          node.style.left = tx + "%";
          node.style.top = (1 - target.y) * 50 + "%";
        });
      }
    } else if (p > 4.51 && p < 5.51 && lift > 0.006) {
      const dx = ritual.point.x - ritual.from.x,
        dy = ritual.point.y - ritual.from.y;
      const x =
        (ritual.from.x - 0.5) * (1 - lift) +
        (ritual.point.x - 0.5) * lift * 0.73;
      const y = (0.5 - ritual.point.y) * 0.58;
      const model = state.slide ? 0 : 2;
      const angle = poses[model];
      show(
        model,
        x * span * aspect,
        y * span,
        q * 0.69 * lift,
        [
          angle[0] + dy * 2.4,
          angle[1] + dx * 3 + cos(t) * 0.23,
          angle[2] + dx * 0.65,
        ],
        1,
        0.8,
      );
    } else if (p > 5.5) {
      chain.visible = p < 6.74;
      const ar = ease(5.5, 5.98, p) * (1 - endScene);
      const coords = chain.geometry.attributes.position;
      const sig = [
        [-1.274, -0.867],
        [-0.716, 0.926],
        [-0.358, 0.224],
        [0, -0.478],
        [0.358, 0.224],
        [0.716, 0.926],
        [1.274, -0.867],
        [0, -0.952],
      ];
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + t * 0.19 + rotation,
          build = ease(6.02, 6.3, p);
        pos
          .set(
            (mobile ? 1.27 : 1.77) * cos(a),
            (mobile ? 1.94 : 1.23) * sin(a),
            0.42 * sin(a * 3),
          )
          .lerp(target.set(sig[i][0], sig[i][1], 0), build);

        pos.multiplyScalar(q * ar);
        const proximity =
          (1 - build) *
          exp(
            (-2.44 *
              Math.hypot(pos.x - dx * aspect * span, pos.y + dy * span)) /
              q,
          );
        pos.x += (dx * aspect * span - pos.x) * proximity * 0.72;
        pos.y += (-dy * span - pos.y) * proximity * 0.72;
        pos.z += 0.68 * proximity;
        if (i === 7) {
          // The last earring becomes the detached lozenge in the seal.
          const loose = ease(6.04, 6.245, p);
          target.fromBufferAttribute(coords, 6).lerp(pos, 1 - loose);
          coords.setXYZ(i, target.x, target.y, target.z);
        } else coords.setXYZ(i, pos.x, pos.y, pos.z);
        show(
          i,
          pos.x,
          pos.y,
          q * 0.178 * ar * (1 + 0.69 * proximity),
          [0.64, t * 0.25 + i, i],
          1,
          pos.z,
        );
      }
      coords.needsUpdate = true;
    }
    ribbon.visible = !lab && (p < 1.52 || p > 5.52) && birth > 0.12;
    if (ribbon.visible) {
      const coords = ribbon.geometry.attributes.position;
      const gallery = ease(0.2, 0.95, p),
        final = p > 5.52;
      ribbon.material.uniforms.fade.value = final
        ? ease(5.53, 6, p) * (1 - endScene)
        : ease(0.12, 0.48, birth) *
          (1 - ease(1.12, 1.51, p)) *
          (1 - 0.82 * sin(gallery * PI));
      for (let i = 0; i <= 256; i++) {
        const x = i / 256;
        let y =
          strand(x) * (1 - gallery) +
          gallery * (0.51 + 0.13 * sin(8 * x + t * 0.55));
        if (final) {
          const seal = ease(6.16, 6.35, p);
          y =
            0.5 +
            0.24 * sin(7 * x + t) * (1 - seal) +
            (0.345 + 0.022 * sin(x * 19 + t)) * seal;
        }
        const z =
          0.99756 +
          0.00061 *
            cos(
              (x - (mobile ? 0.16 : 0.51)) * (mobile ? 5.1 : 9.8) +
                gallery * 1.7,
            );
        for (let j = 0; j < 2; j++)
          coords.setXYZ(
            i + 257 * j,
            x * 2 - 1,
            1 - 2 * y + (j ? 1 : -1) * max(0.032, 26 / height),
            z,
          );
      }
      coords.needsUpdate = true;
    }
    if (cursor && cursor.textContent === "VIEW" && state.lab) {
      cursor.textContent = "";
      cursor.classList.remove("wide");
    }
    const current = cache.get(primary);
    stars.visible =
      !!current?.group.visible && (lab || p < 0.28) && birth > 0.8;
    if (stars.visible) {
      const stone = current!.group.children.find(
        (obj) => obj.userData.part === 4,
      )!;
      const coords = stars.geometry.attributes.position;
      for (let j = 0; j < 3; j++) {
        const angle = [2.35, -0.28, 4.47][j];
        target.set(cos(angle), 0.024, sin(angle));
        stone.localToWorld(target);
        coords.setXYZ(j, target.x, target.y, target.z);
      }
      coords.needsUpdate = true;
      const un = stars.material.uniforms;
      un.scale.value = min(152, height * 0.154) * dpr * q;
      un.clock.value = t + dx * 2;
      un.impact.value = exp(-abs(birth - 0.846) * 37);
    }
    dust.visible = !lab && (p < 2.54 || p > 5.5);
    dust.material.uniforms.fade.value = p > 1.5 ? 0.76 : 0.56;
    animateOrbits(
      p,
      t,
      dt,
      lab,
      mobile,
      aspect,
      dx,
      dy,
      eclipse,
      cut,
      state.crystal,
      entry,
      join,
      chain,
      rotation,
      sin(10 * (time - wakeTime)) * exp(-2.3 * (time - wakeTime)),
    );
    renderer.render(scene, cam);
    if (lab && state.loupe)
      glass.view(
        scene,
        bg,
        stars,
        mouse,
        width,
        height,
        mobile,
        dpr,
        dt,
        drag === "inspect",
      );
  }
  draw(performance.now());
  return () => {
    killed = true;
    cancelAnimationFrame(frame);
    events.abort();
    dispose(scene);
    silk.dispose();
    campaign?.dispose();
    vault?.dispose();
    glass.dispose();
    engraving.dispose();
    renderer.dispose();
  };
}

import { sound } from "../audio";
import { Vector2 } from "three";

// A single hold controller is shared by touch, mouse, pen and keyboard. Hold
// times are independent of the clock used for the slow-motion optical scene.
export function gestures(events: AbortController, reduce: boolean) {
  const opts = { signal: events.signal };
  const root = document.documentElement;
  const controls = Array.from(
    document.querySelectorAll<HTMLElement>("[data-ritual]"),
  );
  const point = new Vector2(0.5, 0.5),
    from = new Vector2(0.5, 0.5);
  let holding = "",
    elapsed = 0,
    acquired = false,
    pendingClick = false,
    active: HTMLElement | null = null;
  const weights = { eclipse: 0, cut: 0, join: 0, lift: 0 };
  type Mode = keyof typeof weights;
  function press(key: Mode, el?: HTMLElement) {
    if (holding) return;
    active = el || null;
    elapsed = 0;
    holding = key;
    acquired = false;
    pendingClick = false;
    root.dataset.holding = key;
    sound("move");
  }
  function release() {
    pendingClick = acquired && holding === "eclipse";
    active = null;
    holding = "";
    delete root.dataset.holding;
  }
  for (const el of controls) {
    const key = el.dataset.ritual as Mode;
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        point.set(e.clientX / innerWidth, e.clientY / innerHeight);
        from.copy(point);
        el.setPointerCapture(e.pointerId);
        press(key, el);
      },
      opts,
    );
    el.addEventListener(
      "pointermove",
      (e) => {
        if (active === el && key === "lift")
          point.set(e.clientX / innerWidth, e.clientY / innerHeight);
      },
      opts,
    );
    for (const type of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
      "blur",
    ])
      el.addEventListener(
        type,
        () => {
          if (active === el) release();
        },
        opts,
      );
    if (key !== "lift") {
      el.addEventListener(
        "keydown",
        (e) => {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            if (!e.repeat) press(key, el);
          }
        },
        opts,
      );
      el.addEventListener(
        "keyup",
        (e) => {
          if (active === el && (e.code === "Space" || e.code === "Enter"))
            release();
        },
        opts,
      );
    }
  }
  window.addEventListener("blur", release, opts);
  events.signal.addEventListener("abort", release);
  function step(dt: number, p: number, lab: boolean, cancel: boolean) {
    if (holding) {
      elapsed += dt;
      if (
        (!active && cancel) ||
        lab ||
        Math.abs(
          p - { eclipse: 0, cut: 2, join: 3.5, lift: 5 }[holding as Mode],
        ) > (holding === "join" ? 1 : 0.44)
      )
        release();
      if (!acquired && elapsed > 0.37) {
        acquired = true;
        sound(holding === "join" ? "click" : "glass");
      }
    }
    for (const mode of Object.keys(weights) as Mode[]) {
      const down = holding === mode && (active !== null || elapsed > 0.24);
      const next = down ? 1 : 0;
      if (weights[mode] === next) continue;
      const rate = down ? 5.3 : 4.3;
      weights[mode] +=
        (next - weights[mode]) * (reduce ? 1 : 1 - Math.exp(-dt * rate));
      if (Math.abs(next - weights[mode]) < 0.004) weights[mode] = next;
      root.style.setProperty("--" + mode, String(weights[mode]));
    }
  }
  return {
    weights,
    press,
    release,
    step,
    point,
    from,
    consumeClick() {
      const skip = pendingClick;
      pendingClick = false;
      return skip;
    },
    get held() {
      return holding;
    },
  };
}

"use client";
import React, { useState, useEffect, useRef } from "react";
import Lenis from "lenis";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  ChevronDown,
  ShoppingBag,
  Menu,
  Heart,
  X,
  Search,
  Grid2X2,
  Plus,
  Minus,
  Check,
  Rotate3D,
  RotateCcw,
  SlidersHorizontal,
  MoveHorizontal,
  Maximize,
  Minimize,
  Smartphone,
} from "lucide-react";
import {
  defaults,
  metals,
  gems,
  metalColors,
  gemColors,
  products,
  price,
  money,
  choices,
  studios,
  num,
  type Config,
} from "./catalog";
import { initial, type View } from "./world/state";
import { info } from "./catalog";
import { sound, setAudio } from "./audio";

const sections = [0, 1, 2, 3.49, 5, 6];
const chapterNames = [
  "Impossible gravity",
  "The gravity room",
  "Diamond universe",
  "The atelier",
  "Living sculptures",
  "Constellation",
];
const cats = ["All pieces", "Rings", "Necklaces", "Earrings", "Bracelets"];
const ids = products.map((p, i) => i);
const matches = (cat: string) =>
  ids.filter((i) => cat === cats[0] || products[i].kind === cat);
const slug = (id: number) =>
  "#piece/" +
  products[id].name.toLowerCase().replaceAll(" ", "-").replace(".", "");
const same = (a: Config, b: Config) =>
  a.id === b.id &&
  a.size === b.size &&
  a.m === b.m &&
  a.g === b.g &&
  a.engraving === b.engraving;
type Line = Config & { qty: number };
type Panel =
  | ""
  | "menu"
  | "grid"
  | "saved"
  | "bag"
  | "shipping"
  | "story"
  | "size"
  | "checkout"
  | "complete"
  | "contact"
  | "chapters";
const cycle = (n: number, l = 8) => ((n % l) + l) % l;
const title: Record<Panel, string> = {
  "": "",
  menu: "Menu",
  grid: "All jewellery",
  saved: "Saved pieces",
  bag: "Shopping bag",
  shipping: "Shipping & returns",
  story: "Our story",
  size: "Size guide",
  checkout: "Demo checkout",
  complete: "Order preview",
  contact: "Contact",
  chapters: "Chapters",
};
const Circle = ({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) => (
  <button className="circle" aria-label={label} title={label} onClick={onClick}>
    {children}
  </button>
);
function Arrows({ go }: { go: (d: number) => void }) {
  return (
    <div className="arrows">
      <Circle label="Previous piece" onClick={() => go(-1)}>
        <ArrowLeft />
      </Circle>
      <Circle label="Next piece" onClick={() => go(1)}>
        <ArrowRight />
      </Circle>
    </div>
  );
}
function Types({ cat, set }: { cat: string; set: (s: string) => void }) {
  return (
    <div className="types micro">
      {cats.map((c) => (
        <button key={c} aria-pressed={cat === c} onClick={() => set(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}
function Wordmark({ home }: { home: () => void }) {
  return (
    <button onClick={home} className="logo" aria-label="Megatopia home">
      <svg className="seal" aria-hidden viewBox="0 0 48 44" fill="none">
        <path
          d="M2 37 12 5 24 29 36 5 46 37M10 37 18.3 10 24 21 29.7 10 38 37"
          stroke="currentColor"
          strokeWidth="1.65"
        />
        <path d="M24 31 26.6 36 24 41 21.4 36Z" fill="currentColor" />
      </svg>
      <span>MEGATOPIA</span>
      <sup>®</sup>
    </button>
  );
}
function ModelImage({ id }: { id: number }) {
  return (
    <img
      className="modelImg"
      alt={products[id].name}
      loading="lazy"
      src={"/" + id + ".webp"}
    />
  );
}
function LineItem({
  c,
  edit,
  remove,
  children,
}: {
  c: Config;
  edit: () => void;
  remove: () => void;
  children?: React.ReactNode;
}) {
  return (
    <article className="lineItem">
      <button onClick={edit}>
        <ModelImage id={c.id} />
      </button>
      <div>
        <button onClick={edit} className="serif">
          {products[c.id].name}
        </button>
        <p>
          {metals[c.m]} · {gems[c.g]}
          <br />
          {choices(c.id).length > 1 ? "Size " + c.size : c.size}
          {c.engraving ? " · “" + c.engraving + "”" : ""}
        </p>
        <div className="row">
          {children}
          <span>{money(price(c))}</span>
        </div>
      </div>
      <button aria-label="Remove piece" onClick={remove}>
        <X />
      </button>
    </article>
  );
}
const Loader = ({ skip }: { skip: () => void }) => (
  <div className="loader micro">
    <span>MEGATOPIA®</span>
    <button onClick={skip}>
      Skip intro <ArrowRight />
    </button>
  </div>
);
export default function Page() {
  const [crystal, setCrystal] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null),
    world = useRef<View>(initial()),
    lenis = useRef<Lenis | null>(null);
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [chapter, setChapter] = useState(0);
  const [hero, setHero] = useState(0),
    [cat, setCat] = useState(cats[0]),
    [selected, setSelected] = useState(0),
    [on, setOn] = useState(false);
  const [panel, setPanel] = useState<Panel>(""),
    [config, setConfig] = useState<Config | null>(null),
    [part, setPart] = useState(-1);
  const [bag, setBag] = useState<Line[]>([]),
    [saved, setSaved] = useState<Config[]>([]),
    [hydrated, setHydrated] = useState(false);
  const [sort, setSort] = useState("Featured"),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [gridCat, setGridCat] = useState(cats[0]);
  const [slide, setSlide] = useState(0),
    [expand, setExpand] = useState(false),
    [joined, setJoined] = useState(false);
  const [studio, setStudio] = useState(0),
    [power, setPower] = useState(1),
    [zoom, setZoom] = useState(1),
    [spin, setSpin] = useState(false),
    [loupe, setLoupe] = useState(false);
  const [adding, setAdding] = useState(false),
    [gyro, setGyro] = useState(false),
    [notice, setNotice] = useState("");
  const drawer = useRef<HTMLElement>(null),
    lab = useRef<HTMLDivElement>(null);
  const returnTo = useRef<Panel>(""),
    backPanel = useRef<Panel>(""),
    timer = useRef(0);
  const c = config || defaults(hero),
    i = c.id,
    item = products[i],
    isSaved = (a: Config) => saved.some((b) => same(a, b));
  const count = bag.reduce((sum, a) => sum + a.qty, 0),
    total = bag.reduce((sum, a) => sum + price(a) * a.qty, 0);
  const list = matches(gridCat).filter(
    (n) =>
      (filter === "" || products[n].m === Number(filter)) &&
      [
        products[n].name,
        products[n].kind,
        metals[products[n].m],
        gems[products[n].g],
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort !== "Featured")
    list.sort(
      (a, b) =>
        (sort === "Lowest price" ? 1 : -1) *
        (products[a].price - products[b].price),
    );
  const toggle = (a: Config) =>
    setSaved((old) =>
      old.some((b) => same(a, b))
        ? old.filter((b) => !same(a, b))
        : [...old, a],
    );
  function notify(msg: string) {
    setNotice(msg);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 2500);
  }
  function open(p: Panel) {
    backPanel.current = "";
    if (p === "grid") {
      setGridCat(cats[0]);
      setQuery("");
      setFilter("");
    }
    setPanel(p);
  }
  function close() {
    if (panel) {
      setPanel(backPanel.current);
      backPanel.current = "";
      return;
    }
    if (config) {
      history.replaceState(null, "", location.pathname + location.search);
      setConfig(null);
      setPanel(returnTo.current);
      returnTo.current = "";
      setGyro(false);
    } else if (expand) setExpand(false);
  }
  function go(ch: number) {
    if (config)
      history.replaceState(null, "", location.pathname + location.search);
    setPanel("");
    setConfig(null);
    setGyro(false);
    setExpand(false);
    setPart(-1);
    world.current.skip = true;
    setReady(true);
    const pos = document.getElementById("start")!.offsetHeight * sections[ch];
    const motion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis.current) {
      lenis.current.start();
      lenis.current.scrollTo(pos, {
        immediate: motion,
        duration: ch === 0 ? 1.65 : 1.22,
        force: true,
      });
    } else window.scrollTo(0, pos);
  }
  function inspect(a: Config) {
    if (!config)
      returnTo.current =
        panel === "bag" || panel === "saved" || panel === "grid" ? panel : "";
    setPanel("");
    backPanel.current = "";
    setConfig(a);
    setSpin(false);
    setLoupe(false);
    setZoom(1);
    setPower(1);
    setStudio(0);
    world.current.reset++;
    world.current.skip = true;
    if (location.hash !== slug(a.id))
      history[config ? "replaceState" : "pushState"](null, "", slug(a.id));
    if (lab.current) lab.current.scrollTop = 0;
  }
  function pick(d: number) {
    setSelected((old) => {
      const arr = world.current.items;
      return arr[cycle(arr.indexOf(old) + d, arr.length)];
    });
  }
  function setMagnify(k: number) {
    setZoom(Math.max(0.65, Math.min(2.5, k)));
  }
  function add(a: Config) {
    if (adding) return;
    setBag((old) =>
      old.some((b) => same(a, b))
        ? old.map((b) => (same(a, b) ? { ...b, qty: b.qty + 1 } : b))
        : [...old, { ...a, qty: 1 }],
    );
    setAdding(true);
    sound("glass");
    setTimeout(() => {
      setAdding(false);
      open("bag");
    }, 490);
  }
  function update(n: number, d: number) {
    setBag((old) =>
      old
        .map((a, k) => (k === n ? { ...a, qty: a.qty + d } : a))
        .filter((a) => a.qty > 0),
    );
  }
  const input = useRef({ close, inspect, go, pick, chapter, config, panel });
  useEffect(() => {
    input.current = { close, inspect, go, pick, chapter, config, panel };
    Object.assign(world.current, {
      crystal,
      hero,
      selected,
      items: matches(cat),
      config: c,
      lab: !!config,
      blocked: !!panel,
      catalogue: panel === "grid",
      part,
      slide,
      expand,
      studio,
      brightness: power,
      spin,
      loupe,
      zoom,
    });
  });
  useEffect(() => {
    const queryPiece = () => {
      const id = ids.find((j) => slug(j) === location.hash);
      if (id !== undefined) input.current.inspect(defaults(id));
      else {
        setConfig(null);
        setPanel("");
      }
    };
    queryPiece();
    window.addEventListener("popstate", queryPiece);
    try {
      const data = JSON.parse(
        localStorage.getItem("megatopia-store-v1") ||
          localStorage.getItem("tension-store-v1") ||
          "{}",
      );
      setBag(data.bag || []);
      setSaved(data.saved || []);
      setJoined(!!data.joined);
    } catch {}
    setHydrated(true);
    const motion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = new Lenis({
      lerp: 0.099,
      smoothWheel: !motion,
      autoRaf: true,
      anchors: false,
    });
    lenis.current = smooth;
    const hero = document.querySelector<HTMLElement>(".hero")!;
    const gallery = document.querySelector<HTMLElement>(".gallery")!;
    const markers = document.querySelector<HTMLElement>(".markers")!;
    const finale = document.querySelector<HTMLElement>(".finale")!;
    const view = world.current;
    let disposed = false,
      clear = () => {};
    const fallback = () => {
      setFailed(true);
      setReady(true);
    };
    import("./world/scene")
      .then((m) => {
        if (disposed) return;
        clear = m.run(canvas.current!, view, {
          ready: () => setReady(true),
          select: (d) => input.current.pick(d),
          inspect: (id) => input.current.inspect(defaults(id)),
          magnify: setMagnify,
          chapter: setChapter,
          part: setPart,
          slide: () => setSlide((x) => 1 - x),
          fail: fallback,
        });
      })
      .catch((err) => {
        console.error(err);
        fallback();
      });
    const scroll = () => {
      const p = window.scrollY / hero.offsetHeight;
      gallery.style.opacity = String(
        Math.min(1, Math.max(0, (p - 0.52) * 3.6)),
      );
      markers.style.opacity = String(
        Math.min(1, Math.max(0, (p - 2.86) * 4), Math.max(0, (4.22 - p) * 4)),
      );
      const dissolve = Math.max(0, Math.min(1, (p - 6.065) * 5.5));
      finale.style.opacity = String(1 - dissolve);
      finale.style.visibility = dissolve === 1 ? "hidden" : "visible";
      hero.style.setProperty("--travel", String(Math.min(1, p * 2.6)));
      if (document.documentElement.classList.contains("fallback"))
        setChapter(
          sections.reduce(
            (m, v, j) => (Math.abs(p - v) < Math.abs(p - sections[m]) ? j : m),
            0,
          ),
        );
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    const keyboard = (e: KeyboardEvent) => {
      const { close, chapter, config, panel, pick } = input.current;
      if (e.key === "Escape") {
        close();
        return;
      }
      if (panel || config) return;
      const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (!d) return;
      if (chapter === 0) setHero((k) => cycle(k + d));
      if (chapter === 1) pick(d);
      if (chapter === 4) setSlide((s) => 1 - s);
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest("button")) sound("click");
    };
    window.addEventListener("keydown", keyboard);
    window.addEventListener("click", click);
    return () => {
      disposed = true;
      clear();
      smooth.destroy();
      window.removeEventListener("popstate", queryPiece);
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("click", click);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    if (hydrated)
      try {
        localStorage.setItem(
          "megatopia-store-v1",
          JSON.stringify({ bag, saved, joined }),
        );
      } catch {}
  }, [bag, saved, hydrated, joined]);
  useEffect(() => {
    document.documentElement.classList.toggle("fallback", failed);
  }, [failed]);
  useEffect(() => {
    if (panel || config) lenis.current?.stop();
    else lenis.current?.start();
  }, [panel, !!config]);
  useEffect(() => {
    if (!panel && !config) return;
    const el = panel ? drawer.current : lab.current?.parentElement;
    if (!el) return;
    const old = document.activeElement as HTMLElement;
    const focusable = () =>
      Array.from(
        el.querySelectorAll<HTMLElement>(
          "button:not(:disabled),summary,input,select,a[href]",
        ),
      ).filter((n) => n.offsetWidth);
    focusable()[0]?.focus({ preventScroll: true });
    const handle = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const nodes = focusable(),
        first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el.addEventListener("keydown", handle);
    return () => {
      el.removeEventListener("keydown", handle);
      old?.focus({ preventScroll: true });
    };
  }, [panel, !!config]);
  useEffect(() => {
    const move = (e: DeviceOrientationEvent) => {
      world.current.gyroX = ((e.beta || 0) - 45) * 0.003;
      world.current.gyroY = (e.gamma || 0) * 0.008;
    };
    if (gyro) window.addEventListener("deviceorientation", move);
    return () => {
      window.removeEventListener("deviceorientation", move);
      world.current.gyroX = world.current.gyroY = 0;
    };
  }, [gyro]);
  async function orient() {
    const device =
      window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>;
      };
    try {
      if (
        !device ||
        (!gyro &&
          device.requestPermission &&
          (await device.requestPermission()) !== "granted")
      )
        throw Error();
      setGyro(!gyro);
    } catch {
      notify("Motion access is unavailable. Drag to rotate.");
    }
  }
  const bagButton = (
    <button className="bagLink" onClick={() => open("bag")}>
      <ShoppingBag />
      Bag ({count})
    </button>
  );
  const change = (n: number) =>
    setConfig({ ...c, ...(n >= 0 ? { m: n } : { g: -1 - n }) });
  const next = (d: number) => setHero((h) => cycle(h + d));
  const goGrid = () => {
    open("grid");
    setGridCat(cat);
  };
  const spot = slide ? 0 : 2;
  return (
    <>
      <canvas
        ref={canvas}
        id="world"
        className={config ? "isLab" : ""}
        aria-hidden="true"
      />
      {failed && (
        <div
          className={"still ch" + chapter + (config ? " stillLab" : "")}
          style={
            chapter === 4 && !config
              ? {
                  backgroundSize: "200% auto",
                  backgroundPosition: slide ? "right center" : "left center",
                }
              : undefined
          }
        >
          {chapter === 0 && !config && (
            <svg viewBox="0 0 1000 600" preserveAspectRatio="none">
              <path d="M-20 485C300 535 407 533 640 355 S910 318 1030 178" />
            </svg>
          )}
          <ModelImage
            id={
              config ? i : chapter === 1 ? selected : chapter === 3 ? 0 : hero
            }
          />
        </div>
      )}
      <div id="cursor" aria-hidden />
      {!ready && !config && (
        <Loader
          skip={() => {
            world.current.skip = true;
            setReady(true);
          }}
        />
      )}
      <div
        className={
          (ready ? "ready " : "") + "site" + (chapter === 3 ? " paper" : "")
        }
        inert={!!panel || !!config}
        style={{ visibility: config ? "hidden" : "visible" }}
      >
        <header>
          <Wordmark home={() => go(0)} />
          <nav className="micro">
            <button onClick={() => open("grid")}>
              Collections <ChevronDown />
            </button>
            <button onClick={() => go(3)}>The Atelier</button>
            <button onClick={() => open("story")}>Our Story</button>
          </nav>
          <div className="tools micro">
            <button
              className={"sound " + (on ? "playing" : "")}
              aria-pressed={on}
              aria-label="Toggle sound"
              onClick={() => {
                setAudio(!on);
                setOn(!on);
              }}
            >
              <span className="waves">
                {[5, 11, 17, 9, 14, 6].map((v, n) => (
                  <i
                    key={n}
                    style={{ height: v, animationDelay: -0.18 * n + "s" }}
                  />
                ))}
              </span>
              <span>Sound {on ? "on" : "off"}</span>
            </button>
            <i />
            {bagButton}
            <button
              aria-label="Menu"
              className="menu"
              onClick={() => open("menu")}
            >
              <Menu />
            </button>
          </div>
        </header>
        <main>
          <section id="start" className="hero">
            <div className="lead">
              <h1 aria-label="Held by nothing.">
                {["HELD", "by", "NOTHING"].map((w, j) => (
                  <span key={w} aria-hidden>
                    {[...w].map((a, k) => (
                      <b
                        key={k}
                        style={
                          {
                            "--i": (k - w.length / 2) * 0.42,
                            "--j": Math.cos(k * 3 + j).toFixed(4),
                          } as React.CSSProperties
                        }
                      >
                        {a}
                      </b>
                    ))}
                    {j === 2 && <b className="period">.</b>}
                  </span>
                ))}
              </h1>
              <p>
                Fine jewellery.
                <br />
                Impossible equilibrium.
              </p>
              <div className="actions micro">
                <button className="primary" onClick={() => go(1)}>
                  Explore the collection <ArrowUpRight />
                </button>
                <button
                  className="inspect"
                  onClick={() => inspect(c)}
                  data-cue="VIEW"
                >
                  <Box />
                  Inspect the piece
                </button>
              </div>
            </div>
            {!failed && (
              <button
                className="eclipseCue micro"
                data-ritual="eclipse"
                aria-label="Hold for eclipse"
              >
                <svg viewBox="0 0 32 32" fill="none">
                  <circle
                    cx="16"
                    cy="16"
                    r="14"
                    stroke="currentColor"
                    strokeWidth=".8"
                  />
                  <circle cx="16" cy="16" r="10" fill="currentColor" />
                  <circle cx="19" cy="13.5" r="9.1" fill="#161116" />
                </svg>
                <span>Hold for eclipse</span>
              </button>
            )}
            <div className="heroFoot">
              <button
                className="chapter"
                aria-label="View chapters"
                onClick={() => open("chapters")}
              >
                01 <i /> <span>06</span>
              </button>
              <button className="scroll micro" onClick={() => go(1)}>
                <ArrowDown />
                Scroll to explore
              </button>
              <div className="piece">
                <button
                  className="caption"
                  key={hero}
                  onClick={() => inspect(c)}
                >
                  <span className="serif">{item.name}</span>
                  <span className="micro">
                    {metals[c.m]} · {gems[c.g]}
                  </span>
                </button>
                <Arrows go={next} />
              </div>
            </div>
          </section>
          <section className="gallery center">
            <div className="galleryTitle">
              <div className="micro eyebrow">
                02 &nbsp; / &nbsp; The collection
              </div>
              <h2>
                Gravity <em>Room</em>
              </h2>
              <Types
                cat={cat}
                set={(s) => {
                  setCat(s);
                  setSelected(matches(s)[0]);
                }}
              />
            </div>
            <button className="gridLink micro" onClick={goGrid}>
              <Grid2X2 /> Grid view
            </button>
            <div className="selection">
              <span className="micro">
                {num(selected)} / 08 &nbsp; · &nbsp;{" "}
                {metals[products[selected].m]} &nbsp; · &nbsp;{" "}
                {gems[products[selected].g]}
              </span>
              <button
                className="serif"
                onClick={() => inspect(defaults(selected))}
              >
                {products[selected].name}
              </button>
              <button
                className="micro under"
                onClick={() => inspect(defaults(selected))}
              >
                {money(products[selected].price)} &nbsp; / &nbsp; Inspect piece{" "}
                <ArrowUpRight />
              </button>
            </div>
            {matches(cat).length > 1 && <Arrows go={pick} />}
          </section>
          <section className="prism center">
            <div className="cutText">
              <div className="micro eyebrow">
                03 &nbsp; / &nbsp; Inside the stone
              </div>
              <h2>
                Light
                <br />
                <em>has a</em>
                <br />
                memory.
              </h2>
              {!failed && (
                <button className="micro fuse" data-ritual="cut">
                  <span className="cutIcon">
                    <svg viewBox="0 0 44 44">
                      <path
                        d="M22 4 37 13 37 31 22 40 7 31 7 13Z M7 13 37 31 M7 31 37 13 M22 4V40"
                        stroke="currentColor"
                        fill="none"
                      />
                    </svg>
                  </span>
                  Hold to cut the stone
                </button>
              )}
              <button
                className="micro under"
                onClick={() => inspect({ ...defaults(0), g: crystal })}
              >
                Enter the material lab <ArrowUpRight />
              </button>
            </div>
            {!failed && (
              <div className="cutPalette">
                <div className="micro">{gems[crystal]}</div>
                <div className="swatches">
                  {gems.map((name, n) => (
                    <button
                      key={name}
                      title={name}
                      aria-label={"View " + name}
                      aria-pressed={n === crystal}
                      onClick={() => {
                        setCrystal(n);
                        sound("glass");
                      }}
                    >
                      <span
                        className="gem"
                        style={{ backgroundColor: gemColors[n] }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
          <section className="atelier">
            <div className="blueprint">
              <div className="atelierCopy">
                <span className="micro eyebrow">04 / The atelier</span>
                <h2>
                  Precision
                  <br />
                  <em>is a form</em>
                  <br />
                  of obsession.
                </h2>
                <p>
                  {part < 0
                    ? "Select a detail to study its construction."
                    : info[part][2]}
                </p>
                <button
                  className="micro under"
                  onClick={() =>
                    part < 0 ? inspect(defaults(0)) : setPart(-1)
                  }
                >
                  {part < 0 ? "Inspect the piece" : "Show all parts"}{" "}
                  <ArrowUpRight />
                </button>
              </div>
              {!failed && (
                <button className="rejoin micro" data-ritual="join">
                  <Box /> Hold to assemble
                </button>
              )}
              <div className="markers">
                {info.map(([name, desc], n) => (
                  <button
                    className={"marker micro part" + n}
                    key={name}
                    aria-pressed={part === n}
                    onClick={() => setPart(part === n ? -1 : n)}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setPart(n);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === "mouse") setPart(-1);
                    }}
                  >
                    <span>
                      {num(n)} / {name}
                      <small>{desc}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section className={"campaign " + (expand ? "expanded" : "")}>
            <button
              className="hot"
              data-ritual="lift"
              style={{ left: slide ? "49%" : "77%" }}
              onClick={() => inspect(defaults(spot))}
              aria-label="Shop this look"
            >
              <Plus />
              {!failed && <span className="micro">Drag to lift</span>}
            </button>
            <div>
              <div className="micro eyebrow">
                05 / Campaign &nbsp;—&nbsp; {num(slide)}
              </div>
              <h2>
                Living
                <br />
                <em>sculptures.</em>
              </h2>
              <button
                className="micro under"
                onClick={() => inspect(defaults(spot))}
              >
                Shop {products[spot].name}
                <ArrowUpRight />
              </button>
            </div>
            <div className="campaignNav">
              <Circle
                label="Expand photograph"
                onClick={() => setExpand(!expand)}
              >
                {expand ? <Minimize /> : <Maximize />}
              </Circle>
              <Arrows go={() => setSlide(1 - slide)} />
            </div>
          </section>
          <section className="finale center">
            <div className="micro eyebrow">
              06 &nbsp; / &nbsp; The constellation
            </div>
            <h2>
              Some things
              <br />
              <em>are meant</em>
              <br />
              to last.
            </h2>
            <button className="micro under" onClick={() => open("grid")}>
              View all jewellery <ArrowUpRight />
            </button>
          </section>
        </main>
        <footer>
          <div>
            <Wordmark home={() => go(0)} />
            <p>Private viewings & collection releases</p>
            {joined ? (
              <p>Interest saved on this device. Demo only.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setJoined(true);
                }}
              >
                <input
                  aria-label="Newsletter email"
                  placeholder="Email address"
                  type="email"
                  required
                />
                <button aria-label="Subscribe">
                  <ArrowRight />
                </button>
              </form>
            )}
          </div>
          <div>
            {(["grid", "saved", "story", "contact", "shipping"] as Panel[]).map(
              (a) => (
                <button key={a} onClick={() => open(a)}>
                  {title[a]}
                </button>
              ),
            )}
          </div>
          <div>
            <button onClick={() => go(0)}>
              Return to the beginning <ArrowUp />
            </button>
            <button onClick={() => open("chapters")}>All chapters</button>
            <a
              href={
                "https://www.pinterest.com/pin/create/button/?url=" +
                (hydrated ? encodeURIComponent(location.origin) : "") +
                "&description=MEGATOPIA"
              }
              target="_blank"
              rel="noreferrer"
            >
              Share on Pinterest <ArrowUpRight />
            </a>
          </div>
          <button
            className="colophon"
            onClick={() => go(0)}
            aria-label="Megatopia, return to the beginning"
          >
            <span>MEGATOPIA</span>
          </button>
        </footer>
      </div>
      {config && (
        <div
          className={"lab " + (studio === 3 ? "light" : "")}
          role="dialog"
          aria-modal="true"
          aria-label="Material lab"
          inert={!!panel}
        >
          <div className="labTop micro">
            <button onClick={close}>
              <ArrowLeft />
              Back
            </button>
            <span>Material lab &nbsp; / &nbsp; {num(i)}</span>
            {bagButton}
          </div>
          <div className="viewer">
            {!failed && (
              <>
                <span className="micro">
                  <MoveHorizontal />{" "}
                  {loupe ? "Move over the piece" : "Drag to rotate"}
                </span>
                <div className="arrows">
                  <button
                    className="circle"
                    aria-label="Loupe"
                    aria-pressed={loupe}
                    title="2.6× inspection loupe"
                    onClick={() => {
                      setLoupe(!loupe);
                      setSpin(false);
                    }}
                  >
                    <Search />
                  </button>
                  <Circle
                    label="Zoom out"
                    onClick={() => setMagnify(zoom - 0.2)}
                  >
                    <Minus />
                  </Circle>
                  <Circle
                    label="Zoom in"
                    onClick={() => setMagnify(zoom + 0.2)}
                  >
                    <Plus />
                  </Circle>
                  <Circle
                    label={spin ? "Stop rotation" : "Auto rotate"}
                    onClick={() => setSpin(!spin)}
                  >
                    <Rotate3D fill={spin ? "#ba1426" : "none"} />
                  </Circle>
                  <Circle
                    label="Reset camera"
                    onClick={() => {
                      world.current.reset++;
                      setZoom(1);
                      setSpin(false);
                      setLoupe(false);
                    }}
                  >
                    <RotateCcw />
                  </Circle>
                  <button
                    className="circle gyro"
                    aria-pressed={gyro}
                    onClick={orient}
                    aria-label="Motion control"
                  >
                    <Smartphone />
                  </button>
                </div>
                <div className="studio">
                  <select
                    aria-label="Environment"
                    value={studio}
                    onChange={(e) => setStudio(+e.target.value)}
                  >
                    {studios.map((s, k) => (
                      <option value={k} key={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="Light intensity"
                    type="range"
                    min=".6"
                    max="1.45"
                    step=".01"
                    value={power}
                    onChange={(e) => setPower(+e.target.value)}
                  />
                </div>
              </>
            )}
            {failed && (
              <p>
                Studio still · original finish
                <br />
                Enable WebGL 2 for live previews.
              </p>
            )}
          </div>
          <div data-lenis-prevent className="spec" key={i} ref={lab}>
            <div className="row">
              <span className="micro eyebrow">
                {item.kind} / {num(i)}
              </span>
              <Circle
                label={isSaved(c) ? "Unsave piece" : "Save piece"}
                onClick={() => {
                  toggle(c);
                  notify(
                    isSaved(c)
                      ? "Piece removed from saved"
                      : "Configuration saved",
                  );
                }}
              >
                <Heart fill={isSaved(c) ? "currentColor" : "none"} />
              </Circle>
            </div>
            <h2>{item.name}</h2>
            <p>{item.copy}</p>
            {[metals, gems].map((group, k) => (
              <div className="finish" key={k}>
                <div className="micro">
                  {k ? "Stone" : "Metal"} &nbsp; / &nbsp; {group[k ? c.g : c.m]}
                </div>
                <div className="swatches">
                  {group.map((name, n) => (
                    <button
                      key={name}
                      title={name}
                      aria-label={name}
                      aria-pressed={(k ? c.g : c.m) === n}
                      onClick={() => change(k ? -n - 1 : n)}
                    >
                      <span
                        className={k ? "gem" : ""}
                        style={{
                          backgroundColor: (k ? gemColors : metalColors)[n],
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {choices(i).length > 1 && (
              <div className="row size">
                <label className="micro">
                  {item.kind === "Rings" ? "US size" : "Length"}{" "}
                  <select
                    aria-label="Size"
                    value={c.size}
                    onChange={(e) => setConfig({ ...c, size: e.target.value })}
                  >
                    {choices(i).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <button className="under" onClick={() => open("size")}>
                  Size guide
                </button>
              </div>
            )}
            <details>
              <summary>
                Personal engraving {c.engraving ? "· " + c.engraving : ""}
              </summary>
              <input
                value={c.engraving}
                maxLength={16}
                onChange={(e) => setConfig({ ...c, engraving: e.target.value })}
                placeholder="Up to 16 characters (+$60)"
                aria-label="Engraving"
              />
              {c.engraving && <div className="engraved">{c.engraving}</div>}
            </details>
            <div className="buy">
              <button className="primary" onClick={() => add(c)} data-cue="ADD">
                {adding ? "Added" : "Add to bag"} <span>{money(price(c))}</span>
              </button>
            </div>
            <details>
              <summary>Details & care</summary>
              <p>
                {item.dim}
                <br />
                {metals[c.m]} · {gems[c.g]}
                <br />
                Store separately in a soft pouch. Clean gently with a damp,
                lint-free cloth. Avoid chemicals and abrasive cleaners.
              </p>
            </details>
            <button className="textLink" onClick={() => open("shipping")}>
              Shipping & returns <ArrowUpRight />
            </button>
            <button className="textLink" onClick={() => open("saved")}>
              Saved pieces ({saved.length}) <Heart />
            </button>
            <div className="related">
              <span className="micro">You may also like</span>
              <div>
                {[1, 2].map((d) => (
                  <button
                    key={d}
                    onClick={() => inspect(defaults(cycle(i + d)))}
                  >
                    <ModelImage id={cycle(i + d)} />
                    {products[cycle(i + d)].name}
                  </button>
                ))}
              </div>
            </div>
            {[0, 2].includes(i) && (
              <div
                className="campaignStill"
                style={{
                  backgroundPosition: i === 0 ? "right center" : "left center",
                }}
              />
            )}
          </div>
          {adding && (
            <div className="flight">
              <ModelImage id={i} />
            </div>
          )}
        </div>
      )}
      {panel && (
        <div className="shade" onClick={close}>
          <aside
            ref={drawer}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={title[panel]}
            onClick={(e) => e.stopPropagation()}
            className={panel}
          >
            <div className="row drawerTop">
              {panel === "grid" ? (
                <button className="micro" onClick={() => go(1)}>
                  <Box /> Spatial view
                </button>
              ) : (
                <span className="micro">MEGATOPIA®</span>
              )}
              <div className="arrows">
                {panel === "grid" && (
                  <>
                    <button
                      className="micro"
                      onClick={() => {
                        setPanel("saved");
                        backPanel.current = "grid";
                      }}
                    >
                      <Heart /> Saved ({saved.length})
                    </button>
                    {bagButton}
                  </>
                )}
                <Circle label="Close" onClick={close}>
                  <X />
                </Circle>
              </div>
            </div>
            <h2>{title[panel]}</h2>
            {panel === "menu" && (
              <div className="linkList">
                {(
                  ["grid", "saved", "story", "shipping", "contact"] as Panel[]
                ).map((k) => (
                  <button key={k} onClick={() => open(k)}>
                    {title[k]} <ArrowUpRight />
                  </button>
                ))}
                <button onClick={() => go(3)}>
                  The Atelier <ArrowUpRight />
                </button>
                <button onClick={() => open("chapters")}>
                  Chapters <ArrowRight />
                </button>
              </div>
            )}
            {panel === "chapters" && (
              <div className="linkList">
                {chapterNames.map((n, j) => (
                  <button key={n} onClick={() => go(j)}>
                    <small>{num(j)}</small>
                    {n}
                    <ArrowRight />
                  </button>
                ))}
              </div>
            )}
            {panel === "grid" && (
              <>
                <div className="filters">
                  <Types cat={gridCat} set={setGridCat} />
                  <label>
                    <Search />
                    <input
                      type="search"
                      aria-label="Search jewellery"
                      placeholder="Search pieces"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <label>
                    <SlidersHorizontal />
                    <select
                      aria-label="Filter by metal"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option value="">All metals</option>
                      {metals.map((v, n) => (
                        <option key={v} value={n}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <select
                    aria-label="Sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    {["Featured", "Lowest price", "Highest price"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                {list.length === 0 && (
                  <p>
                    No matching pieces.{" "}
                    <button className="under" onClick={() => open("grid")}>
                      Clear filters
                    </button>
                  </p>
                )}
                <div className="gridItems">
                  {list.map((n) => (
                    <article key={n}>
                      <button
                        className="card"
                        onClick={() => inspect(defaults(n))}
                      >
                        <span className="micro">{num(n)}</span>
                        <ModelImage id={n} />
                        {!failed && (
                          <canvas data-piece={n} aria-hidden="true" />
                        )}
                        <span className="serif">{products[n].name}</span>
                        <span>
                          {metals[products[n].m]} · {gems[products[n].g]}
                        </span>
                        <span>{money(products[n].price)}</span>
                      </button>
                      <button
                        className="saveIcon"
                        onClick={() => toggle(defaults(n))}
                        aria-label={"Save " + products[n].name}
                        aria-pressed={isSaved(defaults(n))}
                      >
                        <Heart
                          fill={isSaved(defaults(n)) ? "currentColor" : "none"}
                        />
                      </button>
                    </article>
                  ))}
                </div>
              </>
            )}
            {panel === "saved" && (
              <>
                {saved.map((a, n) => (
                  <LineItem
                    key={n}
                    c={a}
                    edit={() => inspect(a)}
                    remove={() => toggle(a)}
                  >
                    <button onClick={() => add(a)} className="under">
                      Add to bag
                    </button>
                  </LineItem>
                ))}
                {!saved.length && (
                  <p>Save a piece or a custom finish with the heart icon.</p>
                )}
                <button className="primary" onClick={() => open("grid")}>
                  Browse jewellery <ArrowRight />
                </button>
              </>
            )}
            {panel === "bag" && (
              <>
                {bag.map((a, n) => (
                  <LineItem
                    key={n}
                    c={a}
                    edit={() => inspect(a)}
                    remove={() => update(n, -a.qty)}
                  >
                    <div className="qty">
                      <button
                        aria-label="Decrease quantity"
                        onClick={() => update(n, -1)}
                      >
                        <Minus />
                      </button>
                      {a.qty}
                      <button
                        aria-label="Increase quantity"
                        onClick={() => update(n, 1)}
                      >
                        <Plus />
                      </button>
                    </div>
                  </LineItem>
                ))}
                {bag.length ? (
                  <>
                    <p className="row">
                      Subtotal · USD <strong>{money(total)}</strong>
                    </p>
                    <button
                      className="primary"
                      onClick={() => {
                        setPanel("checkout");
                        backPanel.current = "bag";
                      }}
                    >
                      Demo checkout <ArrowRight />
                    </button>
                  </>
                ) : (
                  <p>Your bag is empty.</p>
                )}
                <button className="textLink" onClick={() => open("grid")}>
                  Continue exploring <ArrowRight />
                </button>
                <button
                  className="textLink"
                  onClick={() => {
                    setPanel("saved");
                    backPanel.current = "bag";
                  }}
                >
                  Saved pieces ({saved.length}) <Heart />
                </button>
              </>
            )}
            {panel === "checkout" && (
              <>
                <p>
                  Preview only. No payment or order will be processed. Use
                  sample details.
                </p>
                {bag.map((b, n) => (
                  <p className="row" key={n}>
                    {b.qty} × {products[b.id].name}
                    <span>{money(price(b) * b.qty)}</span>
                  </p>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setBag([]);
                    open("complete");
                  }}
                >
                  <input
                    placeholder="Full name"
                    aria-label="Full name"
                    required
                  />
                  <input
                    type="email"
                    aria-label="Email"
                    placeholder="Email"
                    required
                  />
                  <input
                    placeholder="Street address"
                    aria-label="Street address"
                    required
                  />
                  <input placeholder="City" aria-label="City" required />
                  <input
                    placeholder="Postal code"
                    aria-label="Postal code"
                    required
                  />
                  <input placeholder="Country" aria-label="Country" required />
                  <p className="row">
                    Insured delivery <span>Included</span>
                  </p>
                  <button className="primary">
                    Place demo order · {money(total)}
                    <ArrowRight />
                  </button>
                </form>
              </>
            )}
            {panel === "complete" && (
              <>
                <Check />
                <p>
                  Your demo checkout is complete. No order was placed and no
                  payment was taken.
                </p>
                <button className="primary" onClick={() => go(0)}>
                  Return home <ArrowUpRight />
                </button>
              </>
            )}
            {panel === "story" && (
              <>
                <div className="storyImage" />
                <h3>Held by nothing.</h3>
                <p>
                  Megatopia began with a question. How little metal could hold a
                  stone in place?
                </p>
                <p>
                  Our first design left the underside of a brilliant completely
                  open. Two arcs of gold held it in balance. We called it the
                  Fracture Ring.
                </p>
                <p>
                  The red thread follows that hidden force through eight pieces,
                  from a pair of open hoops to a pendant pulled low by its own
                  weight.
                </p>
                <button className="primary" onClick={() => go(3)}>
                  Visit the atelier <ArrowRight />
                </button>
                <button className="textLink" onClick={() => open("contact")}>
                  Contact <ArrowUpRight />
                </button>
              </>
            )}
            {panel === "size" && (
              <>
                <p>
                  Use a ruler to measure the inside diameter of a comfortable
                  ring in millimetres. Choose the larger size if you are between
                  sizes.
                </p>
                {choices(0).map((v, n) => (
                  <div className="row textLink" key={v}>
                    US {v}
                    <span>
                      {[14.9, 15.7, 16.5, 17.3, 18.1, 18.9, 19.8, 20.6][n]} mm
                    </span>
                  </div>
                ))}
                <p>
                  For a bracelet, add 1–2 cm to your wrist circumference. For a
                  necklace, drape a string to your preferred length and measure
                  it from end to end.
                </p>
              </>
            )}
            {panel === "shipping" && (
              <>
                <h3>Insured delivery</h3>
                <p>
                  Allow 7–10 working days for finishing and a further 3–5 days
                  for delivery. A signature is required.
                </p>
                <h3>Returns</h3>
                <p>
                  Unworn pieces in their original packaging can be returned
                  within 14 days of delivery. Engraved pieces are made to order
                  and excluded except where faulty.
                </p>
                <p>These are illustrative terms for the demo store.</p>
                <button className="under" onClick={() => open("contact")}>
                  Contact the atelier
                </button>
              </>
            )}
            {panel === "contact" && (
              <>
                <h3>Private appointments</h3>
                <p>
                  For bespoke commissions, sizing and care, prepare a note for
                  the atelier. This is a demo address.
                </p>
                <a className="under" href="mailto:atelier@megatopia.example">
                  atelier@megatopia.example <ArrowUpRight />
                </a>
                <button className="textLink" onClick={() => open("size")}>
                  Size guide <ArrowRight />
                </button>
              </>
            )}
          </aside>
        </div>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}

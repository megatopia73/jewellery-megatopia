import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { material, shape } from "./materials";
import { products } from "../catalog";
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  Vec = T.Vector3;
type Profile = (a: number, b: number) => T.Vector3;
const signed = (x: number, p: number) =>
  Math.sign(x) * Math.pow(Math.abs(x), p);
// Periodic, closed cross sections swept along a sculpted centreline.
function sweep(fn: Profile, rows = 184, cols = 52) {
  const points = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < cols; i++) {
      points.push(...fn(j / rows, (2 * pi * i) / cols).toArray());
      if (j < rows) {
        let a = j * cols + i,
          b = j * cols + ((i + 1) % cols);
        indices.push(a, b, a + cols, b, b + cols, a + cols);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
function rail(open: number, id: number, wire = 0) {
  return (t: number, b: number) => {
    const a = open + t * (pi * 2 - 2 * open);
    const distance = Math.min(t, 1 - t),
      shoulder = Math.exp(-distance * distance * 28);
    const tip = Math.pow(Math.max(0, 1 - distance * 56), 2);
    const profile = Math.sqrt(1 - tip * tip);
    const rHeight =
      id === 3
        ? 0.081
        : id === 1
          ? 0.075
          : id === 7
            ? 0.121
            : 0.126 + 0.062 * shoulder;
    const width =
      id === 3
        ? 0.108
        : id === 1
          ? 0.082
          : id === 7
            ? 0.118
            : 0.17 + 0.103 * shoulder;
    const y = signed(cos(b), wire ? 1 : 0.67),
      z = signed(sin(b), wire ? 1 : 0.69);
    const wave =
      id === 0 || id === 4
        ? 0.135 * sin(a * 1.65 - 0.85) * shoulder + 0.075 * sin(a * 2)
        : id === 1
          ? 0.202 * sin(a * 2)
          : 0;
    const s = id === 0 || id === 4 ? 0.125 * shoulder : 0;
    const bend = sin(a) * (id === 0 ? 0.42 : 0.1);
    const h = (wire ? 0.031 : rHeight) * profile * y,
      w = (wire ? 0.028 : width) * profile * z;
    const r = 1 + s + h * cos(bend) - w * sin(bend) + (wire ? 0.158 : 0);
    return new Vec(
      sin(a) * r,
      cos(a) * r,
      w * cos(bend) + h * sin(bend) + wave + (wire ? 0.17 : 0),
    );
  };
}
function loop(
  x: number,
  y: number,
  z: number,
  r: number,
  rx: number,
  ry: number,
  twist = 0,
) {
  return sweep(
    (t, b) => {
      let a = t * pi * 2;
      return new Vec(
        (rx + r * cos(b)) * sin(a),
        (ry + r * cos(b)) * cos(a),
        r * sin(b) + twist * sin(a * 2),
      ).add(new Vec(x, y, z));
    },
    64,
    12,
  );
}
function merge(arr: T.BufferGeometry[]) {
  return mergeGeometries(
    arr.map((g) => {
      const geo = g.index ? g.toNonIndexed() : g;
      geo.deleteAttribute("uv");
      return geo;
    }),
  );
}
function bead(p: T.Vector3, size: number) {
  return new T.SphereGeometry(size, 8, 6).translate(p.x, p.y, p.z);
}
export function jewel(id: number) {
  const p = products[id],
    gold = material("gold", p.m),
    diamond = material("diamond", p.g),
    pave = material("pave");
  const group = new T.Group();
  function add(g: T.BufferGeometry, mat: T.ShaderMaterial = gold, part = 0) {
    const mesh = new T.Mesh(g, mat);
    mesh.userData.part = part;
    group.add(mesh);
    return mesh;
  }
  function gem(
    x: number,
    y: number,
    z: number,
    r: number,
    angle = 0,
    sx = 1,
    sz = 1,
  ) {
    const m = add(shape, diamond, 4);
    m.position.set(x, y, z);
    m.scale.set(r * sx, r, r * sz);
    m.rotation.x = angle;
    return m;
  }
  if ([0, 1, 3, 4].includes(id)) {
    const edge = id === 3 ? 0.12 : id === 1 ? 0.26 : 0.32;
    const band = rail(edge, id);
    add(sweep(band));
    if (id === 1) add(sweep(band).rotateY(pi));
    if (id === 3) group.scale.y = 0.79;
    const r = id === 3 ? 0.158 : id === 1 ? 0.327 : 0.412;
    const ht = id === 1 ? 1.04 : id === 3 ? 1.025 : 1.166;
    const crown = gem(0, ht, 0, r, 0.23, 1, id === 4 ? 1.34 : 1);
    if (id === 0) {
      const inner = sweep(
        (t, b) => {
          const a = t * 5.26 + 0.51;
          return new Vec(
            sin(a) * (0.89 + 0.02 * cos(b)),
            cos(a) * (0.89 + 0.02 * cos(b)),
            0.075 * sin(a * 2) - 0.078 + 0.058 * sin(b),
          );
        },
        120,
        18,
      );
      add(inner, gold, 1);
      add(
        loop(0, 0, 0, 0.034, 0.273, 0.273)
          .rotateX(pi / 2 + 0.23)
          .translate(0, ht - 0.125, -0.03),
        gold,
        2,
      );
      const claws = [];
      for (let i = 0; i < 4; i++) {
        const a = pi * 0.235 + (i * pi) / 2;
        const pos = new Vec(cos(a) * 0.389, 0.057, sin(a) * 0.389);
        claws.push(
          new T.CapsuleGeometry(0.032, 0.18, 5, 10)
            .rotateZ(-cos(a) * 0.48)
            .rotateX(sin(a) * 0.48)
            .translate(pos.x * 0.905, -0.04, pos.z * 0.905)
            .rotateX(0.23)
            .translate(0, ht, 0),
        );
      }
      add(merge(claws), gold, 3);
      const stones = [],
        beads = [];
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 18; i++) {
          let t = 0.024 + i * 0.016;
          if (k) t = 1 - t;
          const angle = k ? 1.46 : 0.6;
          const pt = band(t, angle),
            a = edge + t * (2 * pi - 2 * edge);
          const norm = band(t, angle + 0.01)
            .sub(pt)
            .cross(band(t + 0.001, angle).sub(pt))
            .normalize();
          const radius = 0.046 - i * 0.00055;
          const q = new T.Quaternion().setFromUnitVectors(
            new Vec(0, 1, 0),
            norm,
          );
          const loc = pt.clone().addScaledVector(norm, 0.005);
          stones.push(
            shape
              .clone()
              .scale(radius, radius, radius)
              .applyQuaternion(q)
              .translate(...loc.toArray()),
          );
          for (const d of [-1, 1]) {
            const beadPos = pt
              .clone()
              .addScaledVector(new Vec(cos(a), -sin(a), 0), radius * 0.95)
              .addScaledVector(
                band(t, angle + 0.1)
                  .sub(pt)
                  .normalize(),
                radius * 0.79 * d,
              );
            beads.push(bead(beadPos, 0.013));
          }
        }
      }
      add(merge(stones), pave, 5);
      add(merge(beads), gold, 6);
    }
    if (id === 4) crown.position.y += 0.04;
  } else if (id === 2 || id === 7) {
    const hoops = [];
    for (const side of [-1, 1]) {
      const x = (id === 2 ? 0.58 : 0.603) * side;
      if (id === 2) {
        hoops.push(
          loop(0, 0, 0, 0.088, 0.364, 0.52, 0.06)
            .rotateY(side * 0.7)
            .translate(x, 0.57, 0),
          loop(x, -0.025, 0, 0.033, 0.07, 0.098),
        );
        gem(x, -0.533, 0.032, 0.38, pi / 2, 0.83, 1.22);
        hoops.push(loop(x, -0.533, 0, 0.032, 0.312, 0.469));
      } else {
        const g = sweep(rail(0.43, 7), 90, 28)
          .scale(0.45, 0.75, 0.67)
          .rotateZ(0.44 * side)
          .translate(x, 0, 0);
        hoops.push(g);
        gem(x - side * 0.12, 0.695, 0, 0.164, 1.12);
      }
    }
    add(merge(hoops));
  } else {
    const links = [];
    for (const side of [-1, 1]) {
      for (let j = 0; j < 29; j++) {
        const t = j / 28,
          ang = side * (0.87 - 0.6 * t);
        const link = new T.TorusGeometry(0.039, 0.011, 6, 14)
          .scale(0.81, 1.38, 1)
          .rotateY(j % 2 ? 0.94 : -0.25)
          .rotateZ(-ang);
        links.push(
          link.translate(
            side * (1.26 * t - 0.54 * t * t),
            -0.322 + 1.52 * t,
            0.058 * sin(4 * t),
          ),
        );
      }
    }
    links.push(loop(0, -0.37, 0, 0.035, 0.073, 0.095));
    if (id === 5) {
      for (let j = 0; j < 2; j++)
        links.push(
          loop(0, 0, 0, 0.052, 0.253, 0.39, 0.08)
            .rotateZ(j ? 0.85 : -0.85)
            .translate(j ? 0.16 : -0.16, -0.78, 0),
        );
      gem(0, -0.764, 0.114, 0.181, pi / 2);
    } else {
      links.push(loop(0, -0.841, 0.02, 0.037, 0.305, 0.416));
      gem(0, -0.84, 0.036, 0.39, pi / 2, 0.76, 1.06);
    }
    add(merge(links));
  }
  return { group, mats: [gold, diamond, pave] };
}
export type Jewel = ReturnType<typeof jewel>;

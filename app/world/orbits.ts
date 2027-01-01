import * as T from "three";
import { material, shape } from "./materials";
import { gemColors } from "../catalog";

const { cos, sin, PI, exp, min, max } = Math;
const tau = PI * 2;
const ease = T.MathUtils.smoothstep;
const rand = (i: number) => T.MathUtils.seededRandom(71 + i * 637);
// Shared instanced jewellery scatter. The same cloud becomes the thread tunnel,
// the suspended shards in the optical chapter and the constellations at the end.
const dustVertex = `
uniform float clock;
varying vec3 V,N;
void main(){
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
  V=mv.xyz;
  N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*mv;
}
`;
const dustFragment = `
varying vec3 V,N;
uniform float clock, metal, fade, eclipse;
uniform vec3 color;
void main(){
 vec3 n=normalize(N);
 vec3 I=normalize(V);
 vec3 r=reflect(I,n);
 float f=pow(clamp(1.+dot(I,n),0.,1.),3.);
 float v=dot(r,vec3(.21,.95,.15));
 float bands=sin(4.*v+clock*.21)+.43*r.x-.18*r.z;
 float key=pow(max(0.,dot(r,normalize(vec3(.31,.5,.8)))),20.);
 float light=.18+.74*smoothstep(-.55,.98,bands)+.8*exp(-abs(v+.61)*12.);
 light+=.89*exp(-abs(v-.48)*18.)+.58*exp(-abs(r.x-.42)*28.);
 light*=1.-.85*(1.-smoothstep(.055,.28,abs(v-.16)));
 vec3 rim=mix(vec3(.4,.043,.012),vec3(.05,.11,.27),eclipse);
 vec3 gold=mix(vec3(.89,.61,.28),vec3(.81,.89,.98),eclipse);
 vec3 col=gold*(.065+light*.91+f)+rim*max(0.,-r.y)*.75;
 if(metal<.5){
   light=.146+1.04*smoothstep(.1,.96,abs(sin(18.*n.y+12.*n.x+4.*r.z+clock*.4)));
   col=(light+.37*f)*mix(vec3(.84,.91,1.),vec3(1.,.92,.81),r.x*.5+.5)*color+.14*rim;
 }
 gl_FragColor=vec4((col+key*1.34)*fade,1.);
}
`;
function instances(g: T.BufferGeometry, n: number, gold = false) {
  const mesh = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        clock: { value: 0 },
        metal: { value: +gold },
        eclipse: { value: 0 },
        fade: { value: 1 },
        color: { value: new T.Color("white") },
      },
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
    }),
    n,
  );
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}
function brokenDiamond(lite: boolean) {
  const facets = shape.clone();
  const count = facets.attributes.position.count;
  const loc = new T.Vector3(),
    center = new T.Vector3(),
    key = [];
  for (let i = 0; i < count; i += 3) {
    center.set(0, 0, 0);
    for (let j = i; j < i + 3; j++)
      center.add(loc.fromBufferAttribute(facets.attributes.position, j));
    center.divideScalar(3);
    for (let j = 0; j < 3; j++) key.push(...center.toArray(), rand(i));
  }
  facets.setAttribute("facet", new T.Float32BufferAttribute(key, 4));
  const shader = material("diamond");
  shader.uniforms.split = { value: 1 };
  if (lite) shader.defines.LITE = 1;
  // Transform each triangular facet as a rigid piece about its own centre.
  shader.vertexShader =
    "attribute vec4 facet;uniform float split;uniform float clock;\n" +
    shader.vertexShader.replace(
      "P=position;N=normal;V=(modelViewMatrix*vec4(P,1.)).xyz;",
      `
    float k=split*(.12+facet.w*facet.w*.84);
    float a=k*(2.9+sin(clock*.55+facet.w*12.));
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec3 world=(position-facet.xyz);
    world.xy=turn*world.xy;
    world+=facet.xyz+normalize(facet.xyz)*k;
    world.y+=sin(facet.w*32.+clock)*.09*k;
    P=position;N=normal;
    V=(modelViewMatrix*vec4(world,1.)).xyz;
 `,
    );
  shader.side = T.DoubleSide;
  return new T.Mesh(facets, shader);
}

const anchors = [
  [0.455, 0.29, 0.036],
  [0.562, 0.137, 0.012],
  [0.906, 0.194, 0.019],
  [0.936, 0.713, 0.029],
  [0.557, 0.802, 0.017],
  [0.454, 0.494, 0.006],
  [0.58, 0.294, 0.009],
  [0.96, 0.407, 0.01],
  [0.716, 0.171, 0.007],
  [0.374, 0.212, 0.007],
  [0.808, 0.79, 0.01],
  [0.43, 0.197, 0.011],
  [0.496, 0.372, 0.008],
  [0.516, 0.805, 0.008],
  [0.868, 0.107, 0.006],
  [0.643, 0.223, 0.008],
  [0.508, 0.825, 0.006],
  [0.842, 0.816, 0.018],
  [0.93, 0.612, 0.008],
  [0.474, 0.423, 0.005],
];
const mobileAnchors = [
  [0.115, 0.184, 0.018],
  [0.694, 0.125, 0.01],
  [0.916, 0.174, 0.01],
  [0.896, 0.4, 0.017],
  [0.165, 0.414, 0.012],
  [0.074, 0.355, 0.006],
  [0.304, 0.134, 0.006],
  [0.95, 0.29, 0.007],
  [0.22, 0.135, 0.004],
  [0.06, 0.23, 0.009],
  [0.79, 0.429, 0.004],
  [0.108, 0.424, 0.005],
];
export function orbits(scene: T.Scene, lite: boolean, span: number) {
  const count = lite ? 112 : 240;
  const cut = brokenDiamond(lite);
  const gold = instances(new T.SphereGeometry(1, 14, 10), count, true);
  const stones = instances(shape, count);
  const links = instances(
    new T.TorusGeometry(1, 0.17, 5, 12),
    lite ? 430 : 740,
    true,
  );
  const path = new T.Object3D();
  const map = Array.from({ length: count }, (_, i) => ({
    seed: rand(i),
    phase: rand(i + 96) * tau,
    rate: 0.34 + rand(i + 244),
  }));
  scene.add(cut, gold, stones, links);
  const geometry = new T.BufferGeometry();
  const ticks = [];
  for (let i = 0; i < 144; i++) {
    const a = (tau * i) / 144;
    for (const r of [1.89, i % 12 === 0 ? 1.72 : i % 3 === 0 ? 1.79 : 1.84])
      ticks.push(cos(a) * r, sin(a) * r, 0);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(ticks, 3));
  const guides = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color: 0x704c29,
      transparent: true,
      opacity: 0.47,
      depthWrite: false,
    }),
  );
  scene.add(guides);
  const tint = new T.Color();
  const linkA = new T.Vector3(),
    linkB = new T.Vector3(),
    linkAxis = new T.Vector3(1, 0, 0),
    segment = new T.Vector3();
  const linkRotation = new T.Quaternion();
  const inner = [
    [-0.754, -0.86],
    [-0.309, 0.64],
    [0, 0.055],
    [0.309, 0.64],
    [0.754, -0.86],
  ];
  let lastStone = -1;
  function update(
    p: number,
    t: number,
    dt: number,
    lab: boolean,
    mobile: boolean,
    aspect: number,
    x: number,
    y: number,
    eclipse: number,
    assembly: number,
    gem: number,
    entry: number,
    join: number,
    chain: T.Line,
    flight: number,
    ripple: number,
  ) {
    const hero = p < 0.86,
      prism = p >= 1.14 && p < 2.63,
      final = p > 5.44 && p < 6.8,
      studio = p > 2.58 && p < 4.43;
    stones.visible = gold.visible =
      !lab && (hero || prism || final) && entry > 0.01;
    cut.visible = !lab && prism;
    guides.visible = !lab && studio;
    links.visible = chain.visible && p < 6.75;
    if (guides.visible) {
      const amt = ease(p, 2.6, 3.22) * (1 - ease(p, 3.77, 4.42));
      guides.position.set(
        mobile ? 0 : 0.158 * span * aspect,
        mobile ? -0.23 : 0,
        -1.28,
      );
      guides.scale.setScalar(
        (mobile ? min(0.42, aspect * 0.85) : min(0.85, 0.52 * aspect)) * amt,
      );
      guides.rotation.set(-0.25 + join * 0.33, x * 0.43, amt * 1.9 + t * 0.038);
      guides.material.opacity = (1 - join * 0.77) * 0.48 * amt;
    }
    if (!stones.visible) return;
    const scale = mobile ? min(0.66, aspect * 1.28) : min(1, aspect * 0.71);
    const crystalX = mobile ? 0 : 0.181 * span * aspect,
      crystalY = mobile ? -0.064 : 0.023;
    if (cut.visible) {
      const factor = ease(p, 1.34, 1.88) * (1 - ease(p, 2.19, 2.61));
      const un = cut.material.uniforms;
      if (lastStone !== gem) {
        lastStone = gem;
        un.last.value.copy(un.tint.value);
        un.reveal.value = 0;
        un.tint.value.set(gemColors[gem]).convertLinearToSRGB();
      }
      un.reveal.value = min(1, un.reveal.value + dt * 1.1);
      un.split.value = (0.69 + 0.095 * sin(t * 0.74)) * (1 - assembly) * factor;
      un.clock.value = t;
      un.power.value = 0.98;
      cut.position.set(
        crystalX * factor,
        crystalY + 0.05 * cos(t) - 0.38 * (1 - factor),
        0,
      );
      cut.rotation.set(
        0.39 + 0.22 * sin(t * 0.37) + y * 0.64,
        t * 0.136 + x * 0.74 + p * 3.12,
        -0.36 + 0.24 * x + 0.4 * assembly,
        "ZXY",
      );
      cut.scale.setScalar(
        (mobile ? min(0.403, aspect * 0.7) : min(0.849, aspect * 0.51)) *
          factor *
          (1 + 0.21 * assembly),
      );
    }
    if (links.visible) {
      const geo = chain.geometry.attributes.position;
      let j = 0;
      const appear = ease(p, 6.15, 6.34);
      const unit = geo.getX(6) / 1.274;
      const size = 0.025 * scale * (1 - ease(p, 6.37, 6.77));
      const last = geo.count + (appear > 0 ? 4 : 0);
      for (let k = 1; k < last; k++) {
        const inset = k >= geo.count;
        if (inset) {
          const from = inner[k - geo.count],
            to = inner[k - geo.count + 1];
          linkA.set(from[0], from[1], -0.32).multiplyScalar(unit);
          linkB.set(to[0], to[1], -0.32).multiplyScalar(unit);
          linkB.lerp(linkA, 1 - appear);
        } else {
          linkA.fromBufferAttribute(geo, k - 1);
          linkB.fromBufferAttribute(geo, k);
        }
        const radius = inset ? size * 0.71 : size;
        const n = min(
          lite ? 39 : 67,
          Math.ceil(linkA.distanceTo(linkB) / max(0.01, 1.57 * radius)),
        );
        linkRotation.setFromUnitVectors(
          linkAxis,
          segment.subVectors(linkB, linkA).normalize(),
        );
        for (let l = 0; l < n; l++) {
          path.position.lerpVectors(linkA, linkB, l / n);
          path.quaternion.copy(linkRotation);
          path.rotateX((l % 2) * 1.28 + t * 0.44);
          path.scale.set(radius, radius * 0.71, radius);
          path.updateMatrix();
          links.setMatrixAt(j++, path.matrix);
        }
      }
      links.count = j;
      links.instanceMatrix.needsUpdate = true;
    }
    const tunnel = ease(p, 0.073, 0.447);
    const targets = mobile ? mobileAnchors : anchors;
    const fade = hero
      ? (1 - ease(p, 0.63, 0.86)) * entry
      : prism
        ? ease(p, 1.23, 1.87) * (1 - ease(p, 2.24, 2.61))
        : ease(p, 5.45, 5.91) * (1 - ease(p, 6.26, 6.78));
    const length = hero
      ? Math.round(
          targets.length + (count - targets.length) * max(tunnel, eclipse),
        )
      : count;
    const focusX = x * span * aspect,
      focusY = -y * span;
    let gi = 0,
      si = 0;
    for (let i = 0; i < length; i++) {
      const { seed, phase, rate } = map[i];
      const a = phase + t * rate * 0.17;
      let px = 0,
        py = 0,
        z = 0,
        r = 0;
      if (hero) {
        const [sx, sy, sr] = targets[i % targets.length];
        const depth = (seed - 0.41) * 4;
        const k = 1 - depth / 7.65;
        px =
          ((sx - 0.5) * span * aspect +
            0.059 * cos(a * 3) +
            x * depth * 0.098) *
          k;
        py = ((0.5 - sy) * span + 0.039 * sin(a * 3) - y * depth * 0.12) * k;
        z = depth;
        r = sr * span * k * (i >= targets.length ? 0 : 1);
        const dx = focusX * k - px,
          dy = focusY * k - py;
        const attract = 0.63 * exp(-3 * Math.hypot(dx, dy));
        px += dx * attract;
        py += dy * attract;
        const wake = ripple * exp(-0.6 * seed);
        py += wake * 0.19 * cos(a * 8);
        px += wake * 0.14 * sin(a * 8);
        if (eclipse > 0.001) {
          const angle = phase + t * rate * 1.8,
            rad = (0.73 + 0.8 * seed) * scale;
          const turn = max(0, min(1, eclipse * 1.35 - 0.35 * seed));
          const centreX = mobile ? 0 : 0.186 * aspect * span;
          const centreY = mobile ? 0.68 : 0.09;
          px +=
            (centreX +
              (focusX - centreX) * 0.18 +
              rad * 0.94 * cos(angle) -
              px) *
            turn;
          py +=
            (centreY +
              (focusY - centreY) * 0.18 +
              rad * 0.69 * sin(angle) -
              py) *
            turn;
          z += (1.88 + rad * sin(angle + 0.82) - z) * turn;
          r += ((0.008 + 0.049 * seed * seed) * scale - r) * turn;
        }
        if (tunnel > 0) {
          const flight = (seed + 4.7 * p) % 1;
          const a = phase + p * 5 + flight * 1.5;
          const R = 0.63 + 0.69 * rate;
          px += (cos(a) * R - px) * tunnel;
          py += (sin(a) * R - py) * tunnel;
          z += (-8 + flight * 15 - z) * tunnel;
          r += ((0.015 + 0.076 * seed) * sin(PI * flight) - r) * tunnel;
        }
      } else if (prism) {
        const R = (1.25 + seed * 2.5) * (1 - assembly * 0.64) * scale;
        px = crystalX + cos(a) * R;
        py = crystalY + sin(a) * R;
        z = sin(phase * 2.81 + t * 0.26) * 2.2;
        r = scale * (0.008 + 0.053 * seed ** 6) * (1 - assembly);
      } else {
        const angle = a + flight;
        const rad = scale * (1.73 + seed * 0.87);
        px = cos(angle) * rad;
        py = sin(angle) * rad * (mobile ? 1.51 : 0.67);
        z = cos(angle + t * 0.34) * 0.63;
        const dx = focusX - px,
          dy = focusY - py,
          mag = exp(-2.9 * Math.hypot(dx, dy));
        px += dx * mag;
        py += dy * mag;
        r = scale * (0.007 + 0.037 * seed ** 6);
      }
      path.position.set(px, py, z);
      path.rotation.set(
        a * 1.5 + x + phase,
        a * 0.7 + t * 0.42,
        a * 3 + p * 3.2,
      );
      const radius = max(0.00001, r * fade);
      const isMetal = i % 3 === 1 || i === 11;
      path.scale.set(radius, radius * (isMetal ? 1.18 : 1), radius);
      path.updateMatrix();
      if (isMetal) gold.setMatrixAt(gi++, path.matrix);
      else stones.setMatrixAt(si++, path.matrix);
    }
    gold.count = gi;
    stones.count = si;
    tint.set(prism ? gemColors[gem] : "#ffffff").convertLinearToSRGB();
    for (const mesh of [gold, stones, links]) {
      const u = mesh.material.uniforms;
      u.clock.value = t;
      u.fade.value = mesh === links ? 0.95 : (hero ? 0.94 : 0.88) * fade;
      u.eclipse.value = eclipse;
      u.color.value.copy(tint);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return update;
}

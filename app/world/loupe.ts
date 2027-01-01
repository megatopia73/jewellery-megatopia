import * as T from "three";

// A second, off-axis camera samples only the portion inside the loupe. No
// resampling of the main frame, so extra geometry and subpixel facets resolve.
export function makeLoupe(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  lite: boolean,
) {
  const glass = new T.Scene(),
    front = camera.clone();
  const lens = new T.WebGLRenderTarget(2, 2, { samples: lite ? 0 : 4 });
  const uniforms = {
    detail: { value: lens.texture },
    center: { value: new T.Vector2() },
    extent: { value: new T.Vector2() },
  };
  const optic = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `
   varying vec2 v;uniform vec2 center,extent;
   void main(){v=uv;gl_Position=vec4(center+extent*position.xy,0.,1.);}`,
      fragmentShader: `
   varying vec2 v;
   uniform sampler2D detail;
   void main(){
    vec2 p=2.*v-1.;
    float r=length(p);
    if(r>1.)discard;
    vec2 uv=.5+.5*p*(.96+.04*r*r);
    vec4 data=texture2D(detail,uv);
    vec3 col=mix(vec3(.11,.098,.09),data.rgb,data.a);
    float t=atan(p.y,p.x);
    float etch=smoothstep(.86,.99,cos(80.*t));
    float lines=smoothstep(.908,.923,r)*etch;
    col+=.09*pow(r,5.)+lines*.59;
    col+=.11*pow(max(0.,1.-abs(p.x-p.y+.78)),14.);
    if(r>.962)col=r>.976?vec3(.99,.928,.79):vec3(.22,.17,.11);
    gl_FragColor=vec4(col,1.-smoothstep(.988,1.,r));
   }`,
    }),
  );
  optic.frustumCulled = false;
  glass.add(optic);
  let side = -1,
    offset = 0;
  let cx = 0.4,
    cy = 0.45;
  function view(
    scene: T.Scene,
    bg: T.Mesh,
    stars: T.Points,
    screen: T.Vector2,
    width: number,
    height: number,
    mobile: boolean,
    dpr: number,
    dt: number,
    pressing: boolean,
  ) {
    const size = Math.min(
      width * (mobile ? 0.4 : 0.216),
      height * (mobile ? 0.21 : 0.38),
    );
    const res = Math.min(860, Math.ceil(size * Math.max(dpr, lite ? 1 : 1.5)));
    if (res !== lens.width) lens.setSize(res, res);
    const boundary = width > 1100 ? 0.634 : 0.57;
    const tracked = mobile
      ? screen.y < 0.414
      : screen.x < boundary && screen.y < 0.79;
    const x = tracked ? screen.x : mobile ? 0.66 : boundary * 0.62;
    const y = tracked ? screen.y : mobile ? 0.2 : 0.37;
    const follow = 1 - Math.exp(-dt * 17);
    cx += (x - cx) * follow;
    cy += (y - cy) * follow;
    const source = size / 2.6;
    const px = Math.max(
      0,
      Math.min(cx * width, (mobile ? 1 : boundary) * width),
    );
    const py = Math.max(0, Math.min(cy * height, height * (mobile ? 0.49 : 1)));
    front.setViewOffset(
      width,
      height,
      px - source * 0.5,
      py - source * 0.5,
      source,
      source,
    );
    const starsOn = stars.visible;
    bg.visible = stars.visible = false;
    renderer.setRenderTarget(lens);
    renderer.setClearAlpha(0);
    renderer.render(scene, front);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(1);
    bg.visible = true;
    stars.visible = starsOn;
    // On phones, sample directly under the finger but draw the lens beside it.
    // The gap between thresholds avoids flicker near the centre of the screen.
    if (px < width * 0.42) side = 1;
    if (px > width * 0.58) side = -1;
    offset += ((mobile && pressing ? side : 0) - offset) * follow;
    const radius = size * 0.5 + 6;
    const centerX = T.MathUtils.clamp(
      px + offset * size * 0.84,
      radius,
      width * (mobile ? 1 : boundary) - radius,
    );
    const centerY = T.MathUtils.clamp(
      py - Math.abs(offset) * size * 0.16,
      radius,
      height * (mobile ? 0.434 : 0.866) - radius,
    );
    uniforms.center.value.set(
      (2 * centerX) / width - 1,
      1 - (2 * centerY) / height,
    );
    uniforms.extent.value.set(size / width, size / height);
    renderer.autoClear = false;
    renderer.render(glass, camera);
    renderer.autoClear = true;
  }
  function dispose() {
    optic.geometry.dispose();
    optic.material.dispose();
    lens.dispose();
  }
  return { view, dispose };
}

// A small cylindrical height map keeps the engraving attached as the band turns.
export function lettering() {
  const surface = document.createElement("canvas");
  surface.width = 1024;
  surface.height = 128;
  const texture = new T.CanvasTexture(surface);
  const context = surface.getContext("2d")!;
  let previous = "";
  function set(text: string) {
    const copy = text.trim() || "M E G A T O P I A     ·     750";
    if (copy === previous) return texture;
    previous = copy;
    context.clearRect(0, 0, 1024, 128);
    context.font = (text ? "italic 94px" : "56px") + " Georgia,serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#fff";
    context.fillText(copy, 512, 68, 982);
    texture.needsUpdate = true;
    return texture;
  }
  return { set, dispose: () => texture.dispose() };
}

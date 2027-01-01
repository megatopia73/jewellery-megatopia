import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { metalColors, gemColors } from "../catalog";

const common = `
uniform float clock, power, reveal, lab, eclipse, backstage, flash, contact;
uniform vec2 pointer;
uniform sampler2D silk,inscription; uniform float engraved;

uniform vec3 tint, last, ambient;
varying vec3 P,N,V;
float sat(float a){return clamp(a,0.,1.);}
float card(float v,float w,float blur){return 1.-smoothstep(w,w+blur,abs(v));}
vec3 coating(){
 float f=smoothstep(-.1,.1,reveal*2.-.47-V.x*.42-V.y*.13-.045*sin(V.y*16.+clock*2.));
 return mix(last,tint,f);
}
`;
const goldVert = `
varying vec3 P,N,V;
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 V=mv.xyz;P=position;N=normalMatrix*normal;
 gl_Position=projectionMatrix*mv;
}`;
// An analytic studio with soft boxes, black flags and a strip reflected from the silk.
const goldFrag =
  common +
  `
void main(){
 vec3 n=normalize(N), eye=normalize(-V);
 // Fine directional polish, banded around the jeweller's turning axis.
 float polish=sin(1380.*P.z+15.*sin(P.x*34.)+3.*sin(P.y*11.));
 float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
 n=normalize(n+vec3(.0011*polish,.0014*dust,.00084*polish));

 vec3 r=reflect(-eye,n);
 float h=sin(clock*.66)*.095+pointer.x*.15;
 float pan=backstage*.43-eclipse*.52;
 r.xz=mat2(cos(pan),sin(pan),-sin(pan),cos(pan))*r.xz;
 r.y+=pointer.y*.14;

 r=normalize(r+vec3(.09*V.x+h,.14*V.y,.03));
 float u=dot(r,vec3(.32,.91,.245)),v=r.x-.34*r.y;
 float z=r.z+.2*r.x;
 float br=.082+.28*pow(sat(1.-abs(u)),2.)+.47*max(0.,u);
 br+=card(u-.68,.11,.16)*(.72+.42*v);
 br+=card(u-.49,.012,.024)*1.65;
 br+=card(u+.38,.26,.12)*(.64-.37*v);
 br+=card(u+.125,.014,.04)*1.3;
 br+=card(u+.82,.09,.22)*.47;
 br=mix(br,.038+.16*abs(v),card(z+.32,.19,.12));
 br=mix(br,.04+.22*abs(v),card(u-.25,.115,.15));
 br=mix(br,.12+.23*abs(v),card(v-.3,.16,.05)*sat(2.*z));
 br+=card(v+.66,.092,.1)*sat(z*5.)*(1.8+u);
 br+=card(v-.79,.018,.04)*1.84;
 br+=card(z+.6,.02,.07)*1.25;
 br+=card(u+.68,.012,.04)*.66;
 float fr=pow(1.-max(0.,dot(n,eye)),3.);
 vec3 base=mix(coating(),vec3(.83,.88,.99),eclipse);
 // Sample the actual silk backdrop on the reflected ray, below the key light.
 vec3 textile=texture2D(silk,vec2(.64,.42)+vec2(r.x*.294,r.y*.41)+V.xy*.065).rgb;
 float fabric=smoothstep(-.55,.5,-r.z-r.y*.5)*(1.-.78*lab)*mix(.12,1.,1.-smoothstep(.0,.9,abs(backstage-2.)));
 float line=card(u-.41-.38*v+.015*sin(V.x*11.),.009,.026);
 br+=line*(.68+.42*z);
 br+=.44*card(u+.53+.21*v,.024,.082);
 br+=.72*card(r.z+.31+.3*r.x,.01,.034);
 float edgeLight=pow(max(0.,1.-abs(r.y+.28)),12.)*smoothstep(-.5,.42,r.x);
 br+=.24*edgeLight;
 br+=.84*flash*card(V.x-flash*2.+1.,.01,.18);

 vec3 metal=pow(base,vec3(1.35-.47*sat(br-.34)));
 vec3 col=metal*(br+fr*.57);
 col+=vec3(.15,.12,.08)*pow(max(0.,br-.72),2.);
 col+=ambient*card(r.y+.18,.25,.25)*sat(-r.z*2.)*(.17+.25*br);
 col=mix(col,col*vec3(.56,.38,.28)+textile*vec3(.92,.35,.24),fabric*.62);
 col+=pow(max(0.,dot(n,normalize(vec3(-.6,.5,.8)))),6.)*.097*base;
 // The seat and the inner rail occlude the studio cards at grazing angles.
 float gap=length(P-vec3(0.,1.155,0.));
 float occlusion=1.-contact*(.59*(1.-smoothstep(.32,.5,gap))+.18*card(length(P.xy)-.85,.008,.035));
 col*=occlusion;
 col=mix(col,vec3(dot(col,vec3(.299,.587,.114)))*vec3(.85,.93,1.08),eclipse);

 col=mix(col,col*vec3(.92,.95,1.)+.18,lab*.35);
 col*=power;col=col/(1.+.72*max(col-.635,0.));col*=.905;
 col+=.013*dust+.006*polish;
 float spark=pow(sat(dot(r,normalize(vec3(-.41+h,.53,.75)))),350.);
 col+=spark*1.6;
 if(engraved>0.&&P.y<-.42&&length(P.xy)<.95){
   float angle=atan(P.x,-P.y);
   vec2 coord=vec2(.5+.81*angle,.5-(P.z+.075*sin(2.*angle)-.022)/.159);
   float ink=texture2D(inscription,coord).a;
   float edge=texture2D(inscription,coord+vec2(.0016,.016)).a;
   col*=1.-.67*ink;
   col+=.43*(edge-ink);
 }

 gl_FragColor=vec4(col,1.);
}`;
const gemVert = `
varying vec3 P,N,V;
varying vec3 I;
varying mat3 rot;
void main(){
 P=position;N=normal;V=(modelViewMatrix*vec4(P,1.)).xyz;
 rot=mat3(modelViewMatrix);
 I=V*rot;
 gl_Position=projectionMatrix*vec4(V,1.);
}`;
// Brilliant cut. One plane for each distinct face of the convex hull.
function cut() {
  const pts: T.Vector3[] = [];
  function level(rad: number, y: number, count: number, off = 0) {
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * (i + off)) / count;
      pts.push(new T.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
  }
  level(0.55, 0.33, 8);
  level(0.79, 0.205, 8, 0.5);
  level(1, 0.022, 32);
  level(0.998, -0.022, 32);
  level(0.78, -0.254, 8, 0.5);
  level(0.001, -0.87, 1);
  const shape = new ConvexGeometry(pts),
    attr = shape.attributes,
    planes: T.Vector4[] = [];
  for (let i = 0; i < attr.position.count; i += 3) {
    const n = new T.Vector3().fromBufferAttribute(attr.normal, i);
    const d = n.dot(new T.Vector3().fromBufferAttribute(attr.position, i));
    if (!planes.some((p) => p.x * n.x + p.y * n.y + p.z * n.z > 0.99999))
      planes.push(new T.Vector4(n.x, n.y, n.z, d));
  }
  return { shape, planes };
}
export const { shape, planes } = cut();
const gemFrag =
  common +
  `
varying vec3 I;
varying mat3 rot;
uniform vec4 faces[${planes.length}];
vec3 studio(vec3 r){
 float t=clock*.29;
 float x=sin(10.*r.x+3.*r.z+sin(t))+.67*sin(14.*r.y-.5*cos(t))+.44*sin(r.z*23.+r.x*7.);
 float b=.048+1.14*smoothstep(-.94,.94,x);
 b+=.68*card(r.x+.31*r.y-.4,.032,.035);
 b+=.37*card(r.y+.36*r.z+.2,.016,.037);
 b*=1.-.64*card(r.x-.25*r.y,.068,.066);

 b+=.7*card(r.y+.43,.03,.11);
 vec3 color=vec3(b)*mix(vec3(.88,.95,1.08),vec3(1.06,.99,.91),smoothstep(-.4,.5,r.x));
 color+=ambient*.72*sat(-r.y-.55);
 return color;
}
void main(){
 vec3 norm=normalize(N), incoming=normalize(I);
 vec3 dir=refract(incoming,norm,1./2.417);
 vec3 origin=P;
 float travel=0.;
 vec3 light=vec3(0.);
 for(int bounce=0;bounce<5;bounce++){
 float d=99.; vec3 wall=norm;
 #ifdef LITE
 // Lower-cost octagonal proxy for internal rays on software adapters.
 for(int i=0;i<17;i++){
 float a=float(i)*.78539816+(i<8?0.:.39269908);
 vec3 n=normalize(vec3(cos(a),i<8?-1.066:1.38,sin(a)));
 if(i==16)n=vec3(0.,1.,0.);
 float k=i==16?.33:(i<8?.64:.57);
 float dp=dot(n,dir);
 float dist=(k-dot(origin,n))/max(.00001,dp);
 if(dp>.0001&&dist<d){wall=n;d=dist;}
 }
 #else
 for(int i=0;i<${planes.length};i++){
 vec4 f=faces[i];float dp=dot(f.xyz,dir);
 float dist=(f.w-dot(origin,f.xyz))/max(.00001,dp);
 if(dp>.0001&&dist<d){wall=f.xyz;d=dist;}
 }
 #endif
 origin+=dir*d;
 travel+=d;
 vec3 outRay=refract(dir,-wall,2.417);
 if(dot(outRay,outRay)>.01){
 vec3 r=normalize(rot*outRay);
 light=studio(r);
 light.r=mix(light.r,studio(r+wall*.042).r,.23);
 light.b=mix(light.b,studio(r-wall*.038).b,.5);
 break;
 }
 dir=reflect(dir,wall);
 }
 vec3 spec=studio(normalize(rot*reflect(incoming,norm)));
 float fres=.15+.85*pow(sat(1.+dot(incoming,norm)),4.);
 vec3 c=mix(coating(),vec3(.205,.234,.32),eclipse);
 light=light/(1.+.76*max(light-.84,0.));
 vec3 fire=.5+.5*cos(vec3(.3,2.5,4.26)+dir.x*36.+dir.z*43.+clock*.28);
 light+=.26*fire*pow(max(0.,1.-abs(.22-dot(dir,norm))),8.);

 vec3 col=mix((light+.054)*pow(c,vec3(.72+travel*.125)),spec,fres);
col+=.064*vec3(.68,.81,1.);
 col+=.19*pow(1.-sat(abs(dot(incoming,norm))),3.)*spec;
 col+=.33*flash*spec;
 gl_FragColor=vec4(power*col,1.);
}`;
const paveFrag =
  common +
  `
void main(){
 vec3 ray=reflect(normalize(V),normalize(N));
 float lit=.58+.53*sin(ray.x*17.+ray.y*4.+clock*.46)+.26*cos(ray.z*21.);
 gl_FragColor=vec4(power*(vec3(.96,.98,1.06)*lit+.1),1.);
}`;
export function material(type: "gold" | "diamond" | "pave", index = 0) {
  const tint = new T.Color(
    (type === "gold" ? metalColors : gemColors)[index],
  ).convertLinearToSRGB();
  return new T.ShaderMaterial({
    uniforms: {
      faces: { value: planes },
      silk: { value: null },
      inscription: { value: null },
      engraved: { value: 0 },
      contact: { value: 0 },
      backstage: { value: 0 },
      pointer: { value: new T.Vector2() },
      flash: { value: 0 },
      eclipse: { value: 0 },
      clock: { value: 0 },
      power: { value: 1 },
      ambient: { value: new T.Vector3(0.66, 0.055, 0.045) },
      lab: { value: 0 },
      reveal: { value: 1 },
      tint: { value: tint },
      last: { value: tint.clone() },
    },
    vertexShader: type === "diamond" ? gemVert : goldVert,
    fragmentShader:
      type === "diamond" ? gemFrag : type === "pave" ? paveFrag : goldFrag,
  });
}

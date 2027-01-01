import * as T from "three";
const screenVertex = `
varying vec2 q;
void main(){ q=uv;gl_Position=vec4(position.xy,.9999,1.); }
`;
const atmosphere = `
varying vec2 q;
uniform vec2 cursor;
uniform float t,p,aspect,birth,studio,brightness,zoom,slide;
uniform sampler2D silk,photo,vault;
uniform float eclipse,cut,lift,drop;
uniform vec3 crystalTone;
float ramp(float a,float b,float x){return smoothstep(a,b,x);}
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
vec3 fabric(vec2 uv){
 vec2 d=uv-cursor;
 float dist=length(d);
 float bend=sin(uv.x*6.-uv.y*4.+t*.66)*.031+cos(uv.y*9.+uv.x*5.+t*.52)*.01;
 float pull=.052*sin(16.*dist-t*2.)*exp(-5.*dist);
 vec2 warp=.94*uv+.03+vec2(bend*.52,bend)+d*pull+.018*(cursor-.5);
 warp+=p*.2*vec2(sin(8.*uv.y),cos(uv.x*10.+t))*(1.-uv.y);
 vec2 vortex=uv-vec2(.66,.52);
 float wave=.16*eclipse*exp(-3.1*dot(vortex,vortex));
 warp+=wave*vec2(sin(vortex.y*7.+t),cos(vortex.x*6.-t*.73));
 vec3 c=texture2D(silk,warp).rgb;
 float edge=smoothstep(0.,.7,uv.x);
 c+=.083*vec3(.89,.09,.11)*edge*exp(-dist*3.);
 c=mix(c,vec3(.72,.82,1.05)*pow(c.rrr,vec3(1.25)),eclipse);

 float shade=ramp(.0,.37,uv.y)*.6+.4;
 return c*shade*(.64+.36*ramp(.28,.7,uv.x))*(1.+bend*5.)+vec3(.022,.018,.02);
}
vec3 crystal(vec2 uv){
 vec3 d=normalize(vec3(uv+(cursor-.5)*.21,1.02)), v=vec3(0.,0.,t*.14+p*1.45);
 vec3 glow=vec3(.04,.025,.054);
 float a=t*.11+p*.88;
 mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
 d.xy=turn*d.xy;
 for(int i=0;i<8;i++){
 float u=float(i);
 vec3 n=normalize(vec3(.84,.53,.46));
 v=abs(v+d*(.78+.27*sin(u*.41+a)));
 v-=2.*min(0.,dot(v,n)-1.14)*n;
 v.yz=turn*v.yz;
 d=reflect(d,normalize(floor(v*2.8)+.5));
 vec3 rays=.55+.45*cos(vec3(2.,3.6,5.6)+v.x*2.6+a);
 float b=abs(v.x+.31*v.y-.73);
 glow+=rays*(.003/(.006+b)+.124*ramp(.84,.97,abs(d.x)));
 glow+=vec3(.8,.92,1.)*(.092*ramp(.85,.98,d.y)+.007/(.011+abs(v.y-.51)));
 }
 float spokes=atan(uv.y,uv.x)*8.+t*.08;
 float f=length(uv);
 float fan=pow(abs(sin(spokes)),148.)*.7+pow(abs(cos(3.*spokes)),61.)*.17;
 vec3 rays=(.6+.4*cos(vec3(2.,4.,6.)+f*11.+spokes*.11))*fan;
 return glow*vec3(.72,.8,1.02)*(.37+min(.7,f*1.84))*(.48+crystalTone*.52)+
 rays*(.09+cut*.48)*exp(-f*1.01)+crystalTone*exp(-f*4.)*(.23+.29*cut);

}
void main(){
 vec2 uv=q, xy=(q-.5)*vec2(aspect,1.);
 float rad=length(xy);
 vec3 c=vec3(.02);
 if(studio>=0.){
 vec2 pos=aspect<.9?vec2(.5,.73):vec2(.31,.52);
 float f=length((q-pos)*vec2(aspect,1.));
 c=mix(vec3(.014),vec3(.157,.141,.145),exp(-f*2.6));
 c=mix(c,vec3(.36,.226,.124)*exp(-f*1.6),ramp(0.,1.,studio));
 c=mix(c,fabric(uv)*.85+vec3(.15,.005,.015),ramp(1.,2.,studio));
 c=mix(c,vec3(.92,.9,.87)-f*.22,ramp(2.,3.,studio));
 c*=.74+.26*brightness;
 }else{
 vec2 focus=vec2(aspect<.92?.5:.68,aspect<.92?.53:.5);
 float iris=length((uv-focus)*vec2(aspect,1.));
 float off=sin(atan(uv.y-.5,uv.x-.5)*4.+t*.23);
 float seam=p-.102*iris-.026*off;
 // These broad, feathered apertures overlap. No full black frames between sets.
 if(p<.83)c=fabric(uv);
 if(p>.38&&p<1.91){
   vec2 st=(uv-.5)*vec2(min(1.,aspect*.56),1.);
   st*=.96-.097*cos((p-1.)*3.6);
   st+=.5+.035*(cursor-.5);
   st.x+=.005*sin(st.y*281.+t)*max(0.,1.-st.y*4.);
   vec3 room=texture2D(vault,st).rgb;
   room+=vec3(.092,.017,.011)*exp(-2.7*rad);
   room+=vec3(.045,.036,.028)*exp(-abs(st.y-.21)*14.);
   c=mix(c,room,ramp(.38,.71,p));
 }
 if(p>1.23&&p<2.99){
   vec2 at=(uv-focus)*vec2(aspect,1.);
   vec3 inner=crystal(at);
   inner*=1.-.48*(1.-ramp(.1,.69,uv.x))*step(.92,aspect);
   c=mix(c,inner,ramp(1.28,1.72,seam));
 }
 if(p>2.32&&p<4.96){
   float shine=.041*sin(uv.x*13.-uv.y*5.+.7*cos(t*.32));
   vec3 paper=mix(vec3(1.,.99,.97),vec3(.707,.68,.66),min(1.,length(xy*.82+vec2(.37,-.39))*.72+shine));
   vec2 ink=(uv-focus)*vec2(aspect,1.);
   float shadow=length(vec2(ink.x,5.*(ink.y+.32)));
   paper*=1.-.18*exp(-12.*shadow*shadow);
   c=mix(c,paper,ramp(2.32,2.76,seam));
 }
 if(p>4.04&&p<5.97){
   float yScale=min(1.,.75/aspect);
   vec2 st=vec2((uv.x-.5)*min(.5,aspect*.667)*yScale,(uv.y-.5)*yScale);
   if(aspect>1.)st=vec2((uv.x-.5)*.5,(uv.y-.5)*.75/aspect);
   st*=.96-zoom*.25-lift*.065;
   st+=vec2(.25+slide*.5+(1.-slide)*max(0.,.5-aspect*.667)*.31,.48+(p-5.)*.15);
   float a=length(q-cursor);
   st+=.009*(q-cursor)*sin(a*19.-t*1.5);
   vec3 shot=texture2D(photo,st).rgb;
   shot*=.41+.59*ramp(0.,.35,q.y);
   shot*=1.-.76*lift;
   shot+=.061*vec3(.96,.65,.41)*exp(-19.*a);
   c=mix(c,shot,ramp(4.11,4.74,p-.14*uv.x));
 }
 if(p>5.22){
   vec3 night=vec3(.015,.01,.018)+vec3(.19,.005,.015)*exp(-rad*5.);
   vec3 folds=texture2D(silk,.95*vec2(1.-q.x,1.-q.y)+.02*sin(t*.34)).rgb;
   night+=folds*vec3(.36,.22,.23)*(.3+.7*drop);
   c=mix(c,night,ramp(5.23,5.74,p-.08*off));
 }
 }
 if(studio<0.&&p>.18&&p<.88){
 vec2 tube=xy-vec2(.08*(1.-p),0.);
 float r=length(tube),a=atan(tube.y,tube.x)+r*.75;
 float k=ramp(.18,.5,p)*(1.-ramp(.55,.87,p));
 float lines=pow(abs(cos(a*84.+sin(12.*a)*4.+t*.8+sin(r*4.+p*10.))),27.);
 float wave=fract(1.5/(r+.25)+p*7.+t*.36+sin(12.*a));
 vec3 color=mix(vec3(.91,.008,.04),vec3(1.,.76,.38),ramp(.4,.7,p));
 c=mix(c,color*(.032+.66*lines+.7*lines*ramp(.6,.98,wave))*ramp(.0,.55,r),k);
 }
 if(studio<0.){
 c*=birth;
 }
 c+=.021*(noise(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}
`;

export function effects() {
  const uniforms = {
    cursor: { value: new T.Vector2(0.5, 0.5) },
    t: { value: 0 },
    p: { value: 0 },
    aspect: { value: 1 },
    birth: { value: 1 },
    silk: { value: new T.Texture() },
    photo: { value: new T.Texture() },
    vault: { value: new T.Texture() },
    eclipse: { value: 0 },
    cut: { value: 0 },
    lift: { value: 0 },
    drop: { value: 0 },
    crystalTone: { value: new T.Color("white") },
    studio: { value: -1 },
    brightness: { value: 1 },
    zoom: { value: 0 },
    slide: { value: 0 },
  };
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: screenVertex,
      fragmentShader: atmosphere,
    }),
  );
  bg.frustumCulled = false;
  bg.renderOrder = -100;
  // A two-sided screen ribbon with a varying depth so the strand actually passes through the ring.
  const line = new T.PlaneGeometry(1, 1, 256, 1);
  const ribbon = new T.Mesh(
    line,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      uniforms: { ...uniforms, fade: { value: 1 }, width: { value: 1 } },
      vertexShader: `
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position,1.);}
`,
      fragmentShader: `
uniform float fade,t,width,eclipse;
varying vec2 v;
void main(){
 float dist=abs(v.y-.5)*2.;
 float light=exp(-100.*pow(abs(v.x-.5-.5*sin(t*.62)),2.));
 float core=1.-smoothstep(.023*width,.074*width,dist);
 vec3 red=mix(vec3(1.,.004,.036),vec3(1.,.26+light*.6,.17+light*.4),core);
 float a=.56*exp(-dist*5.)+.85*core+.14*(1.-dist);
 gl_FragColor=vec4(mix(red,vec3(.68,.81,1.),eclipse),min(1.,a)*fade);
}`,
    }),
  );
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 2;
  const dustGeometry = new T.BufferGeometry();
  const dots = Array.from({ length: 580 * 3 }, () => Math.random() - 0.5);
  dustGeometry.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const dust = new T.Points(
    dustGeometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { ...uniforms, fade: { value: 1 }, density: { value: 1 } },
      vertexShader: `
uniform float t,p,density;
uniform vec2 cursor;
varying float br;
void main(){
 vec2 pos=position.xy+.5;
 pos.y=fract(pos.y+t*.008+position.z*.16);
 pos.x+=sin(t*.23+position.y*23.)*.019;
 vec2 dir=cursor-pos;
 pos+=dir*exp(-length(dir)*9.)*.44;
 float burst=sin(3.14159*clamp((p-.19)*1.56,0.,1.));
 pos+=burst*(pos-.5)*(position.z+.5)*4.;
 gl_Position=vec4(pos*2.-1.,.991,1.);
 br=.14+.43*abs(sin(t*.68+position.z*200.));
 gl_PointSize=density*(1.+pow(position.z+.5,9.)*5.+burst*1.2);
}`,
      fragmentShader: `
varying float br;
uniform float fade;
void main(){
 float radius=length(gl_PointCoord-.5);
 gl_FragColor=vec4(1.,.73,.49,br*fade*pow(1.-smoothstep(.0,.5,radius),1.7));
}`,
    }),
  );
  dust.frustumCulled = false;
  return { uniforms, bg, ribbon, dust };
}
// Additive diffraction spikes attached to actual points on the diamond's girdle.
export function glints() {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(9), 3),
  );
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        scale: { value: 1 },
        clock: { value: 0 },
        impact: { value: 0 },
      },
      vertexShader: `
 uniform float scale,clock,impact;
 varying float energy;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 v.z+=.055;
 float i=float(gl_VertexID);
 float flash=pow(max(0.,cos(clock*1.23+i*2.1)),18.);
 energy=.34+.78*flash+impact*.8;
 gl_Position=projectionMatrix*v;
 gl_PointSize=scale*(.22+.56*energy);
 }`,
      fragmentShader: `
 varying float energy;
 void main(){
 vec2 coord=mat2(.98,-.2,.2,.98)*(gl_PointCoord-.5)*2.;
 vec2 p=abs(coord);
 float r=length(p);
 float rays=exp(-min(p.x,p.y)*71.)*pow(1.-min(r,1.),2.);
 float glow=exp(-7.*r)*.74+exp(-29.*r);
 gl_FragColor=vec4(1.,.92,.83,(glow+rays)*energy);
 }`,
    }),
  );
  points.frustumCulled = false;
  return points;
}

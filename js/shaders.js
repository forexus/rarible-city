// Shaders for Rarible City. World space IS table space: x right, y up the table, z off the wood, in inches.
export const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp samplerCube;
#define NG 20
const float CP=0.99357, SP=0.11320;
uniform vec3 uG[NG]; uniform sampler2D uLamp; uniform sampler2D uGlow; uniform samplerCube uProbe; uniform vec3 uProbeP; uniform sampler2D uRoom; uniform float uRoomK;
uniform vec3 uCam; uniform float uTime; uniform float uMirror; uniform vec4 uBall[8]; uniform float uProbePass;
vec3 lampCol(float i){ return texelFetch(uLamp,ivec2(int(i+.5),0),0).rgb; }
float lum(vec3 c){ return dot(c,vec3(.25,.6,.15)); }
vec3 sq(vec3 c){ return c*c; }
vec3 toRoom(vec3 d){ return vec3(d.x,d.y*CP-d.z*SP,d.y*SP+d.z*CP); }
vec3 roomAt(vec3 d,float lod){ d=toRoom(normalize(d)); vec2 uv=vec2(atan(d.x,d.y)/6.2831853+.5,asin(clamp(d.z,-1.,1.))/3.14159265+.5); vec3 c=textureLod(uRoom,uv,lod).rgb; return c*(1.+2.2*smoothstep(.55,1.,max(c.r,max(c.g,c.b))))*uRoomK; }
bool isOut(vec3 p){ return p.x<-.13||p.x>20.38||p.y<-1.55||p.y>46.1||p.z<-.65||p.z>10.; }
// reflection probe inside the cabinet, corrected for the walls of the box
vec3 probeAt(vec3 P,vec3 R,float rough){
  vec3 mn=vec3(-.2,-1.6,-.1),mx=vec3(20.45,46.1,10.),t=(mix(mn,mx,step(0.,R))-P)/(R+sign(R)*1e-5+step(abs(R),vec3(1e-6))*1e-5); float k=min(min(t.x,t.y),t.z); vec3 d=P+R*max(k,.1)-uProbeP;
  if(R.z>0.&&t.z<=k+.001) d=mix(d,R*30.,.7);
  return textureLod(uProbe,d,rough*5.5+.3).rgb; }
vec3 envAt(vec3 P,vec3 R,float rough){ return isOut(P)?roomAt(R,rough*7.+.5)*.9:probeAt(P,R,rough); }
vec3 glowAt(vec2 xy,float lod){ return textureLod(uGlow,xy/vec2(20.25,46.),lod).rgb; }
`;
// ---------------------------------------------------------------- baked machine parts
export const MACHINE_VS = HEAD + /* glsl */`
in vec4 aCol; in vec4 aMat; in vec2 aUv; in vec4 aL0,aL1,aL2,aL3,aL4; in vec4 aNor;
uniform vec3 uLo,uEx; uniform float uHasL; uniform vec3 uTint;
out vec3 vP,vN,vCol,vIrr,vMat; out vec2 vUv; out float vAo,vLamp;
vec3 unoct(vec2 e){ vec3 v=vec3(e,1.-abs(e.x)-abs(e.y)); if(v.z<0.) v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.); return normalize(v); }
void main(){
  vec3 p=uLo+position.xyz*uEx; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*unoct(aNor.xy)); vCol=pow(aCol.rgb,vec3(2.2))*uTint; vMat=aMat.xyz; vUv=aUv; vLamp=aCol.w*255.;
  vec4 a=aL0*aL0,b=aL1*aL1,c=aL2*aL2,d=aL3*aL3,e=aL4*aL4; vAo=1.;
  vIrr=vec3(0.);
  if(uHasL>.5){ vIrr=uG[0]*a.x+uG[1]*a.y+uG[2]*a.z+uG[3]*a.w+uG[4]*b.x+uG[5]*b.y+uG[6]*b.z+uG[7]*b.w+uG[8]*c.x+uG[9]*c.y+uG[10]*c.z+uG[11]*c.w+uG[12]*d.x+uG[13]*d.y+uG[14]*d.z+uG[15]*d.w+uG[16]*e.x+uG[17]*e.y+uG[18]*e.z+uG[19]*e.w; vAo=clamp(a.x*1.25,0.,1.);
    if(!isOut(vP)&&vP.z<5.) vIrr+=glowAt(vP.xy,4.5)*1.5*exp(-vP.z*.75)*(.75-.45*vN.z); }
  vec3 q=vP; if(uMirror>.5) q.z=-q.z; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
const LIT = /* glsl */`
in vec3 vP,vN,vCol,vIrr,vMat; in vec2 vUv; in float vAo,vLamp; out vec4 o;
vec3 camP(){ return uMirror>.5?vec3(uCam.xy,-uCam.z):uCam; }
vec3 shade(vec3 alb,float rough,float metal,float coat,vec3 irr,float ao){
  vec3 V=normalize(camP()-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),f5=pow(1.-nv,5.); vec3 R=reflect(-V,N);
  vec3 F0=mix(vec3(.04),alb,metal), F=F0+(max(vec3(1.-rough),F0)-F0)*f5; float so=mix(.25,1.,ao);
  vec3 c=alb*(1.-metal)*irr;
  if(uProbePass>.5) return c+F0*irr*metal*.6;
  vec3 e=envAt(vP,R,rough); c+=(e*so+irr*.12*metal)*F;
  if(coat>.02) c+=envAt(vP,R,.04)*coat*(.04+.96*f5)*so;
  return c; }
`;
export const OPAQUE_FS = HEAD + LIT + /* glsl */`
void main(){ if(uMirror>.5&&vP.z<.0) discard; o=vec4(shade(vCol,max(vMat.x,.05),vMat.y,vMat.z,vIrr,vAo),1.); }`;
export const TEXTURED_FS = HEAD + LIT + /* glsl */`
uniform sampler2D uMap; uniform float uRough,uCoat,uKind,uEmit;
void main(){ if(uMirror>.5&&vP.z<.0) discard; vec3 t=texture(uMap,vUv).rgb; float a=1.; vec3 irr=vIrr;
  if(uKind>1.5&&uKind<2.5){ a=vP.z>4.&&vP.x<8.6?.86:1.; if(vP.z>2.4&&vP.z<2.8&&vP.x>13.&&vP.y>37.) a=.42; }            // printed plastics; the pool deck lets light through
  vec3 c=shade(t,uRough,0.,uCoat,irr,vAo)+t*uEmit; 
  o=vec4(c,a); }`;
export const NEON_FS = HEAD + LIT + /* glsl */`
void main(){ if(uMirror>.5&&vP.z<.0) discard; vec3 L=lampCol(vLamp); vec3 V=normalize(camP()-vP); float nv=abs(dot(normalize(vN),V)); float k=lum(L);
  vec3 tube=vCol*(L*1.9)+L*vCol*0.+mix(vec3(0.),vec3(1.),smoothstep(.55,1.,nv))*L*(.35+.4*vCol)*.55; 
  vec3 off=vCol*.05*(uG[0]*2.+.12)+vec3(.03)*pow(1.-nv,3.)*probeAt(vP,reflect(-V,normalize(vN)),.2);
  o=vec4(off+tube,1.); }`;
export const CLEAR_FS = HEAD + LIT + /* glsl */`
void main(){ if(uMirror>.5&&vP.z<.0) discard; vec3 V=normalize(camP()-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),f=.05+.95*pow(1.-nv,4.); vec3 R=reflect(-V,N);
  vec3 e=envAt(vP,R,.05);
  // coloured plastic glows with the light it catches; colourless parts stay see-through
  float sat=max(vCol.r,max(vCol.g,vCol.b))-min(vCol.r,min(vCol.g,vCol.b)); vec3 c=vCol*vCol*(vIrr*.34*sat+uG[0]*.10*sat)+vCol*vIrr*.12+e*f*1.15; float a=clamp(.10+.13*sat+.62*f+lum(vIrr)*.03,0.,.85); o=vec4(c,a); }`;
// ---------------------------------------------------------------- playfield
export const PF_VS = HEAD + /* glsl */`
uniform vec3 uLo,uEx; in vec2 aUv; out vec3 vP; out vec2 vUv;
void main(){ vec3 p=uLo+position.xyz*uEx; vP=p; vUv=aUv; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const PFLIGHT = /* glsl */`
uniform sampler2D uPF; uniform sampler2DArray uLM;
vec3 pfIrr(vec2 uv){ vec4 a=texture(uLM,vec3(uv,0.)),b=texture(uLM,vec3(uv,1.)),c=texture(uLM,vec3(uv,2.)),d=texture(uLM,vec3(uv,3.)),e=texture(uLM,vec3(uv,4.)); a*=a;b*=b;c*=c;d*=d;e*=e;
  return uG[0]*a.x+uG[1]*a.y+uG[2]*a.z+uG[3]*a.w+uG[4]*b.x+uG[5]*b.y+uG[6]*b.z+uG[7]*b.w+uG[8]*c.x+uG[9]*c.y+uG[10]*c.z+uG[11]*c.w+uG[12]*d.x+uG[13]*d.y+uG[14]*d.z+uG[15]*d.w+uG[16]*e.x+uG[17]*e.y+uG[18]*e.z+uG[19]*e.w; }
// soft contact shadow of the balls on a surface at height h
float ballAo(vec3 p){ float s=1.; for(int i=0;i<8;i++){ vec4 b=uBall[i]; if(b.w<.5) continue; vec3 d=b.xyz-p; float l2=dot(d,d); if(l2>9.) continue; float l=sqrt(l2); s*=1.-clamp(d.z/l,0.,1.)*.2822/max(l2,.2822)*1.0; vec2 q=p.xy-b.xy-vec2(0.,-.18*(b.z-p.z)); s*=1.-.35*smoothstep(1.05,.25,length(q)/(1.+.5*max(0.,b.z-.55)))*exp(-max(0.,b.z-p.z-.53)*.7);} return s; }
`;
export const PF_FS = HEAD + PFLIGHT + /* glsl */`
in vec3 vP; in vec2 vUv; out vec4 o; uniform sampler2D uRefl; uniform vec2 uRes; uniform float uReflOn; uniform sampler2D uWear;
void main(){ vec3 alb=texture(uPF,vUv).rgb; vec3 irr=pfIrr(vUv); float ao=ballAo(vP); vec3 g=glowAt(vP.xy,2.6)*.5+glowAt(vP.xy,4.6)*.8;
  vec3 c=alb*(irr*ao+g*mix(1.,ao,.6)+.035); vec3 V=normalize(uCam-vP); float f=.035+.965*pow(1.-clamp(V.z,0.,1.),5.);
  vec3 N=vec3(0.,0.,1.); vec3 r;
  if(uProbePass>.5){ o=vec4(c,1.); return; }
  if(uReflOn>.5){ vec2 s=gl_FragCoord.xy/uRes; vec2 px=1.6/uRes; vec4 a=texture(uRefl,s)*.36+texture(uRefl,s+vec2(px.x,px.y))*.16+texture(uRefl,s+vec2(-px.x,px.y))*.16+texture(uRefl,s+vec2(px.x,-px.y))*.16+texture(uRefl,s+vec2(-px.x,-px.y))*.16; r=a.rgb+(1.-a.a)*roomAt(reflect(-V,N),3.)*.35; }
  else r=probeAt(vP,reflect(-V,N),.12);
  o=vec4(c+r*f*2.1,1.); }`;
// ---------------------------------------------------------------- playfield lights
export const INSERT_VS = HEAD + /* glsl */`
in vec2 aLoc; in float aId; in vec2 aInf; uniform float uOrtho; out vec3 vP; out vec2 vL; flat out float vId; flat out vec2 vInf;
void main(){ vP=position; vL=aLoc; vId=aId; vInf=aInf; if(uOrtho>.5){ if(aInf.y>1.) { gl_Position=vec4(9.,9.,9.,1.); return; } vec2 c=vec2(position.x/20.25,position.y/46.)*2.-1.; gl_Position=vec4(c,0.,1.); } else gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const INSERT_FS = HEAD + PFLIGHT + /* glsl */`
in vec3 vP; in vec2 vL; flat in float vId; flat in vec2 vInf; out vec4 o; uniform float uOrtho; uniform sampler2D uPL;
void main(){ vec3 L=lampCol(vId); vec2 uv=vP.xy/vec2(20.25,46.); vec3 ink=(vInf.y>1.?texture(uPL,uv):texture(uPF,uv)).rgb; float r=length(vL);
  if(uOrtho>.5){ o=vec4(L*(1.15-.5*r)*(.35+ink),1.); return; }
  float a=atan(vL.y,vL.x); float lens=.62+.5*exp(-r*r*3.2)+.1*sin(a*26.)*smoothstep(.15,.5,r)*(1.-r*.6)+.07*sin(r*34.);
  vec3 irr=vInf.y>1.?uG[8]*.35+uG[0]*.4+.03:pfIrr(uv)*ballAo(vP); vec3 body=ink*(irr*.62+.02);
  vec3 lit=L*lens*(pow(ink,vec3(1.15))*1.7+lum(ink)*.12);
  vec3 V=normalize(uCam-vP); float f=.04+.96*pow(1.-clamp(V.z,0.,1.),5.); vec3 e=probeAt(vP,reflect(-V,normalize(vec3(vL*.05,1.))),.1)*f*1.4;
  o=vec4(body+lit+e,1.); }`;
// ---------------------------------------------------------------- the ball: polished steel that mirrors the lit playfield under it
export const BALL_VS = HEAD + /* glsl */`
out vec3 vP,vN,vO; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vO=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vec3 q=vP; if(uMirror>.5) q.z=-q.z; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
export const BALL_FS = HEAD + PFLIGHT + /* glsl */`
in vec3 vP,vN,vO; out vec4 o; uniform vec4 uMe;
vec3 pfSeen(vec3 P,vec3 R){ float k=-P.z/R.z; vec2 q=P.xy+R.xy*k; vec2 uv=q/vec2(20.25,46.); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return probeAt(P,R,.05); float lod=clamp(log2(1.+k*1.4),0.,6.);
  vec3 alb=textureLod(uPF,uv,lod+1.).rgb; float shade=1.-.8*exp(-dot(q-uMe.xy,q-uMe.xy)*1.6); vec3 c=alb*(pfIrr(uv)*shade+glowAt(q,2.5)*.7)+glowAt(q,1.+lod*.4)*1.25*(.4+alb); return mix(c,probeAt(P,R,.05),smoothstep(9.,26.,k)); }
float lampSpot(vec3 R,vec3 L,float w){ return smoothstep(w,w*.35,distance(R,L)); }
void main(){ vec3 cam=uMirror>.5?vec3(uCam.xy,-uCam.z):uCam; vec3 V=normalize(cam-vP),N=normalize(vN);
  // two engraved rings and a few hairline scratches show the spin; they fade out before they can sparkle
  float fw=fwidth(vO.x)+fwidth(vO.y)+fwidth(vO.z), near=smoothstep(.10,.02,fw); float ring=smoothstep(.02,.0,abs(abs(vO.z)-.82))*.5+smoothstep(.012,.0,abs(vO.x*.8+vO.y*.6-.25))*.35; N=normalize(N+ring*near*.06*vec3(vO.y,-vO.x,vO.z));
  vec3 R=reflect(-V,N); vec3 c=R.z<-.02?pfSeen(vP,R):probeAt(vP,R,.03); c=mix(probeAt(vP,normalize(vec3(R.xy,.02)),.1),c,smoothstep(0.,.12,abs(R.z)));
  for(int i=0;i<8;i++){ vec4 b=uBall[i]; if(b.w<.5||distance(b.xyz,uMe.xyz)<.2) continue; vec3 d=b.xyz-vP; float t=dot(d,R); if(t<0.) continue; float m=length(d-R*t); if(m<.53){ float z=sqrt(.2822-m*m); vec3 n=normalize(vP+R*(t-z)-b.xyz); c=probeAt(b.xyz,reflect(R,n),.1)*.75+.12; } }
  float nv=clamp(dot(N,V),0.,1.); float under=smoothstep(-1.,.1,N.z);
  // polished steel under the machine's lamps: a clean silver body with crisp highlights keeps the ball easy to follow
  float amb=dot(uG[0]+uG[14]*.35+uG[1]*.4+uG[2]*.4,vec3(.33)); vec3 body=vec3(.80,.84,.92)*(.10+.30*amb)*(.35+.65*smoothstep(-.6,.9,N.z)); float hi=lampSpot(R,normalize(vec3(-.32,.10,.94)),.34)*2.6+lampSpot(R,normalize(vec3(.42,-.22,.88)),.20)*1.5+lampSpot(R,normalize(vec3(.05,.72,.69)),.16)*1.1;
  vec3 col=c*vec3(1.02,1.03,1.08)*1.18+body+vec3(1.,.98,.95)*hi*(.35+.65*clamp(amb*1.4,0.,1.)); col+=vec3(.55,.75,1.)*pow(1.-nv,3.5)*.5*(.3+amb);
  o=vec4(col*mix(.45,1.,under)*(1.-ring*near*.35),1.); }`;
// ---------------------------------------------------------------- screens and backglass
export const SCREEN_FS = HEAD + /* glsl */`
in vec3 vP,vN,vCol,vIrr,vMat; in vec2 vUv; in float vAo,vLamp; out vec4 o; uniform sampler2D uA,uB,uC; uniform float uMixAB,uBright,uCanvas,uLines; uniform vec2 uPx; uniform vec4 uGrade;
vec3 vid(sampler2D t,vec2 uv){ return pow(max(texture(t,uv).rgb,0.),vec3(2.2)); }
void main(){ if(uMirror>.5&&vP.z<.0) discard; vec3 v=mix(vid(uA,vUv),vid(uB,vUv),uMixAB)*uGrade.rgb; if(uCanvas>.5){ vec4 c=texture(uC,vUv); v=mix(v*uGrade.a,pow(c.rgb/max(c.a,.001),vec3(2.2)),c.a); }
  vec3 V=normalize(uCam-vP); float px=fwidth(vUv.y*uPx.y); float sl=mix(1.,.86+.14*cos(vUv.y*uPx.y*6.2831853),clamp(1.-px*2.,0.,1.)*uLines);
  vec3 c=v*sl*uBright*(1.+1.1*smoothstep(.5,1.,max(v.r,max(v.g,v.b)))); float f=.04+.9*pow(1.-abs(dot(normalize(vN),V)),5.); if(uProbePass<.5&&uMirror<.5) c+=roomAt(reflect(-V,normalize(vN)),4.)*f*.35; o=vec4(c,1.); }`;
// ---------------------------------------------------------------- room
export const SKY_VS = HEAD + /* glsl */`
out vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz; vec3 q=w.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
export const SKY_FS = HEAD + /* glsl */`
in vec3 vD; out vec4 o; uniform vec3 uEye; uniform float uFloorZ,uSkyK; uniform vec4 uFire[6]; uniform vec3 uFireC[6];
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ vec3 d=normalize(vD-uCam); vec3 r=toRoom(d); vec3 cr=toRoom(uCam);
  // below the horizon the picture is projected on to the terrace floor, which gives true parallax, and the tiles mirror the skyline
  vec3 mir=vec3(0.); if(r.z<-.004){ float t=(uFloorZ-cr.z)/r.z; vec3 e=cr+r*t-uEye; float in1=smoothstep(462.,446.,abs(e.x))*smoothstep(302.,290.,e.y)*smoothstep(-402.,-390.,e.y);
    if(in1>0.){ vec3 q=vec3(r.xy,-r.z); vec2 mu=vec2(atan(q.x,q.y)/6.2831853+.5,asin(q.z)/3.14159265+.5); float f=.045+.955*pow(1.+r.z,5.); vec3 k=textureLod(uRoom,mu,2.6-1.6*smoothstep(-.35,-.05,r.z)).rgb; float jn=max(smoothstep(.985,1.,abs(fract(e.x/24.)*2.-1.)),smoothstep(.985,1.,abs(fract(e.y/24.)*2.-1.))); mir=k*(1.+1.6*smoothstep(.55,1.,max(k.r,max(k.g,k.b))))*f*in1*1.15*(1.-.7*jn); }
    float far=smoothstep(150.,330.,length(e.xy)); r=normalize(mix(normalize(e),r,far)); }
  vec2 uv=vec2(atan(r.x,r.y)/6.2831853+.5,asin(clamp(r.z,-1.,1.))/3.14159265+.5); vec3 c=textureLod(uRoom,uv,0.).rgb;
  float b=max(c.r,max(c.g,c.b)); float tw=.82+.18*sin(uTime*(1.+3.*h2(floor(uv*vec2(900.,450.))))+40.*h2(floor(uv*vec2(900.,450.)))); c*=mix(1.,tw,smoothstep(.45,.8,b)*step(.0,r.z));
  c*=1.+1.5*smoothstep(.6,1.,b); c+=mir;
  for(int i=0;i<6;i++){ vec4 f=uFire[i]; if(f.w<=0.||f.w>1.8) continue; vec2 p=vec2(atan(r.x,r.y),asin(clamp(r.z,-1.,1.)))-f.xy; float s=0.; for(int k=0;k<18;k++){ float a=float(k)*.349+f.z; float q=.16*(1.-exp(-f.w*2.6))*(.75+.25*h2(vec2(float(k),f.z))); vec2 s2=p-vec2(cos(a),sin(a))*q+vec2(0.,.035*f.w*f.w); s+=.000011/(dot(s2,s2)+.000004); } c+=uFireC[i]*s*exp(-f.w*1.9)*2.; }
  o=vec4(c*uSkyK,1.); }`;
// ---------------------------------------------------------------- post
export const FSQ_VS = /* glsl */`out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const DOWN_FS = /* glsl */`precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(vec2 d){ return min(texture(t,v+d*px).rgb,vec3(60.)); } float w(vec3 c){ return 1./(1.+dot(c,vec3(.3,.5,.2))); }
void main(){ vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1)); vec3 r;
  if(first>.5){ vec3 g0=(a+b+d+e)*.25,g1=(b+c+e+f)*.25,g2=(d+e+g+h)*.25,g3=(e+f+h+i)*.25,g4=(j+k+l+m)*.25; float w0=w(g0),w1=w(g1),w2=w(g2),w3=w(g3),w4=w(g4)*4.; r=(g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4); float br=max(r.r,max(r.g,r.b)); r*=smoothstep(.85,2.8,br); }
  else r=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125; o=vec4(max(r,0.),1.); }`;
export const UP_FS = /* glsl */`precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float k;
void main(){ vec3 c=texture(t,v).rgb*4.; c+=(texture(t,v+px*vec2(1,0)).rgb+texture(t,v-px*vec2(1,0)).rgb+texture(t,v+px*vec2(0,1)).rgb+texture(t,v-px*vec2(0,1)).rgb)*2.; c+=texture(t,v+px).rgb+texture(t,v-px).rgb+texture(t,v+px*vec2(1,-1)).rgb+texture(t,v+px*vec2(-1,1)).rgb; o=vec4(c/16.*k,1.); }`;
export const FINAL_FS = /* glsl */`precision highp float; in vec2 v; out vec4 o; uniform sampler2D t,bl,bl2; uniform float uExp,uBloom,uVig,uCa,uGrain,uTime,uFlash,uSat,uStreak,uRad; uniform vec3 uFlashC; uniform vec2 uRes;
// neutral tone curve: keeps neon hues saturated, rolls highlights off gently
vec3 tone(vec3 c){ const float S=.72,D=.13; float x=min(c.r,min(c.g,c.b)); float off=x<.08?x-6.25*x*x:.04; c-=off; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S; float n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(D*(p-n)+1.); return mix(c,vec3(n),g); }
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uTime*7.13)*43758.5453); }
vec3 get(vec2 u){ return texture(t,u).rgb; }
void main(){ vec2 c=v-.5; float r2=dot(c,c); vec3 a; 
  if(uRad>.001){ a=vec3(0.); for(int i=0;i<8;i++) a+=get(.5+c*(1.-uRad*float(i)/8.)); a/=8.; } else a=get(v);
  if(uCa>.0001){ a.r=get(v+c*uCa*(r2*4.+.15)).r; a.b=get(v-c*uCa*(r2*4.+.15)).b; }
  vec3 b=texture(bl,v).rgb; vec3 s=vec3(0.); if(uStreak>.001){ for(int i=-7;i<=7;i++){ float f=float(i); s+=texture(bl2,v+vec2(f*.022,0.)).rgb*exp(-abs(f)*.38); } s*=vec3(.55,.75,1.25)*.16; }
  a+=b*uBloom+s*uStreak; a*=uExp; a*=1.-uVig*smoothstep(.12,.72,r2*1.35); a+=uFlashC*uFlash;
  float l=dot(a,vec3(.25,.6,.15)); a=max(mix(vec3(l),a,uSat),0.); a=tone(a); a=mix(a*12.92,1.055*pow(max(a,1e-5),vec3(1./2.4))-.055,step(.0031308,a)); a+=(h(gl_FragCoord.xy)-.5)*uGrain; o=vec4(a,1.); }`;
// ---------------------------------------------------------------- particles and light beams
export const PART_VS = HEAD + /* glsl */`
in vec4 aA; in vec4 aB; in vec3 aC; out vec2 vQ; out vec3 vC; flat out float vK; void main(){ vec3 p=aA.xyz; float s=aA.w; vK=aB.x; vQ=position.xy; vC=aC; vec4 m=viewMatrix*vec4(p,1.); float ca=cos(aB.y),sa=sin(aB.y); vec2 q=position.xy*vec2(1.,aB.z); m.xy+=mat2(ca,sa,-sa,ca)*q*s; gl_Position=projectionMatrix*m; }`;
export const PART_FS = /* glsl */`precision highp float; in vec2 vQ; in vec3 vC; flat in float vK; out vec4 o; void main(){ float r=length(vQ),a; if(vK<.5) a=pow(max(0.,1.-r),2.2); else if(vK<1.5) a=smoothstep(1.,.9,max(abs(vQ.x),abs(vQ.y)))*.9; else if(vK<2.5) a=smoothstep(.12,.0,abs(r-.86))*.9; else a=max(0.,1.-abs(vQ.x)*7.)*max(0.,1.-abs(vQ.y))+max(0.,1.-abs(vQ.y)*7.)*max(0.,1.-abs(vQ.x)); if(a<.003) discard; o=vec4(vC*a,a); }`;
export const TRAIL_VS = HEAD + /* glsl */`in vec3 aC; in vec2 aE; out vec3 vC; out vec2 vE; void main(){ vC=aC; vE=aE; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const TRAIL_FS = /* glsl */`precision highp float; in vec3 vC; in vec2 vE; out vec4 o; void main(){ float e=1.-vE.x*vE.x; o=vec4(vC*vE.y*vE.y*e*sqrt(max(e,0.)),1.); }`;
export const BEAM_VS = HEAD + /* glsl */`in vec3 aC; in vec2 aF; out vec3 vC; out vec2 vF; void main(){ vC=aC; vF=aF; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const BEAM_FS = /* glsl */`precision highp float; in vec3 vC; in vec2 vF; out vec4 o; void main(){ float e=max(0.,1.-vF.y*vF.y); o=vec4(vC*vF.x*vF.x*e*e,1.); }`;

#version 300 es
// Path-traced printing press built from signed distance fields. Rendered offline by render.mjs.
precision highp float; precision highp int;
uniform vec2 uRes; uniform int uSeed; uniform vec3 uCam, uTgt; uniform float uFov, uFocus, uAper; uniform vec2 uShift; uniform float uYaw; uniform vec4 uStack; uniform vec2 uTime; // loop position 0..1 and shutter length
float gT=0.;
uniform sampler2D uPrev, uSheet, uFlyer;
out vec4 o;
const float PI = 3.14159265;
uint rs; float rnd(){ rs = rs*747796405u + 2891336453u; uint w = ((rs >> ((rs >> 28u) + 4u)) ^ rs)*277803737u; w = (w >> 22u) ^ w; return float(w)/4294967295.0; }
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }

float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float box2(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cylX(vec3 p, float r, float h, float e){ vec2 d=abs(vec2(length(p.yz),p.x))-vec2(r,h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }

// Printed sheet: leaves the nip level, drops in an S curve and lies on the table
const float SZ0=.25, SL=3.3, SY=2.08, SE=5.35, SW=1.72;
float sheetY(float z){ float t=clamp((z-SZ0)/SL,0.,1.); return mix(SY,.045,t*t*t*(t*(t*6.-15.)+10.)) + .05*smoothstep(4.5,5.4,z); }
float sheetS(float z){ float t=clamp((z-SZ0)/SL,0.,1.); return (SY-.045)*30.*t*t*(t-1.)*(t-1.)/SL; }

vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
vec3 toStack(vec3 p){ p-=vec3(uStack.x,.36,uStack.y); p.xz=rot(uStack.z)*p.xz; return p; }

vec2 map(vec3 p){
  vec2 r=vec2(p.y,6.);
  r=U(r,vec2(p.x*sin(uYaw)+p.z*cos(uYaw)+5.4,7.)); // wall square to the camera
  // sheet
  if(p.z>-2.6){ float sl=sheetS(p.z); float d=abs(p.y-sheetY(p.z))/sqrt(1.+sl*sl)-.007; vec2 q=vec2(abs(p.x)-SW, max(p.z-SE,-1.9-p.z)); d=max(d,max(q.x,q.y)); r=U(r,vec2(d*.8,5.)); }
  // flyer stack
  { vec3 q=toStack(p); float b=box(q,vec3(1.3,.42,1.),.0); if(b<.3){ float ly=floor((q.y+.4)*46.); q.x+=(h11(ly)-.5)*.03; q.z+=(h11(ly+91.)-.5)*.03; b=box(q,vec3(1.2,.355,.86),.004)*.8; } r=U(r,vec2(b,8.)); }
  float bb=box(p-vec3(.3,2.3,0),vec3(3.4,2.5,2.),.0);
  if(bb>.6) return U(r,vec2(bb,1.));
  float ax=abs(p.x);
  // rollers
  r=U(r,vec2(cylX(p-vec3(0,1.36,.12),.7,1.95,.03),11.));
  r=U(r,vec2(cylX(p-vec3(0,2.6,.12),.51,1.95,.03),3.));
  r=U(r,vec2(cylX(p-vec3(0,3.33,.52),.31,1.95,.02),3.));
  r=U(r,vec2(cylX(p-vec3(0,3.36,-.42),.34,1.95,.02),2.));
  r=U(r,vec2(cylX(p-vec3(0,3.92,.1),.29,1.95,.02),3.));
  r=U(r,vec2(cylX(p-vec3(0,4.36,-.36),.2,1.95,.02),2.));
  r=U(r,vec2(cylX(p-vec3(0,2.42,1.22),.06,2.1,.01),2.));
  r=U(r,vec2(cylX(p-vec3(0,.82,1.15),.085,2.1,.01),2.));
  // side frames
  vec2 q=p.zy; float f=box2(q-vec2(0,2.35),vec2(.98,2.2),.5);
  f=smin(f,box2(q-vec2(.1,.3),vec2(1.75,.3),.12),.7);
  f=smin(f,box2(q-vec2(1.05,2.42),vec2(.36,.2),.15),.35);
  f=max(f,-box2(q-vec2(0,.78),vec2(.55,.22),.18));
  float dx=abs(ax-2.12)-.15; vec2 e=vec2(f,dx)+.05; float fr=min(max(e.x,e.y),0.)+length(max(e,0.))-.05;
  r=U(r,vec2(fr*.9,1.));
  // bearing caps and bolts on the outer faces
  vec3 c=vec3(ax-2.27,p.y,p.z);
  r=U(r,vec2(cylX(c-vec3(0,1.36,.12),.34,.09,.03),2.));
  r=U(r,vec2(cylX(c-vec3(0,2.6,.12),.3,.1,.03),9.));
  r=U(r,vec2(cylX(c-vec3(0,3.33,.52),.17,.08,.02),2.));
  r=U(r,vec2(cylX(c-vec3(0,3.36,-.42),.17,.08,.02),2.));
  r=U(r,vec2(cylX(c-vec3(0,3.92,.1),.15,.08,.02),9.));
  { vec2 b=c.zy-vec2(.12,1.36); float a=atan(b.y,b.x); float s=PI/3.; a=mod(a+s*.5,s)-s*.5; b=length(b)*vec2(cos(a),sin(a)); r=U(r,vec2(cylX(vec3(c.x,b.y,b.x-.5),.05,.05,.015),9.)); }
  // gear train on the left face, hand wheel on the right
  if(p.x<-2.){ vec3 g=p-vec3(-2.52,1.98,-.55); float a=atan(g.y,g.z)-gT*2.*PI*1.5, l=length(g.yz); float gr=cylX(g,.56+.035*clamp(sin(a*30.)*2.,-1.,1.),.07,.01); gr=max(gr,-(abs(l-.33)-.09)); r=U(r,vec2(gr*.7,9.)); r=U(r,vec2(cylX(g,.12,.13,.02),2.)); }
  if(p.x>2.){ vec3 g=p-vec3(2.78,2.6,.12); float l=length(g.yz); float t=length(vec2(l-1.12,g.x))-.075; float a=atan(g.y,g.z)-gT*2.*PI*1.2; float s=2.*PI/5.; a=mod(a+s*.5,s)-s*.5; vec2 k=l*vec2(cos(a),sin(a)); t=smin(t,max(length(vec2(k.y,g.x))-.05,l-1.12),.08); t=smin(t,cylX(g,.2,.12,.03),.1); r=U(r,vec2(t*.9,10.)); }
  // top cross bar and yellow guard rail
  r=U(r,vec2(box(p-vec3(0,4.5,.42),vec3(2.0,.07,.12),.03),1.));
  return r;
}
vec3 nrm(vec3 p){ const vec2 e=vec2(1,-1)*.0007; return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x); }
bool march(vec3 ro, vec3 rd, float tm, out float t, out float m){ t=.004; for(int i=0;i<200;i++){ vec2 h=map(ro+rd*t); if(h.x<.0006+.00012*t){ m=h.y; return true; } t+=h.x; if(t>tm) break; } return false; }

// Rectangular soft boxes: centre, half edges u and v, emission
struct L{ vec3 c,u,v,e; };
const int NL=3;
L light(int i){
  if(i==0) return L(vec3(-5.5,9.5,6.5),vec3(2.4,0,1.6),vec3(.9,1.7,-1.2),vec3(1.,.95,.87)*24.);
  if(i==1) return L(vec3(7.5,6.5,1.),vec3(0,2.4,0),vec3(.4,0,1.),vec3(.75,.86,1.)*22.);
  return L(vec3(.4,9.2,.6),vec3(3.6,0,0),vec3(0,0,.5),vec3(1.,.97,.92)*20.);
}
float hitL(vec3 ro, vec3 rd, L l){ vec3 n=normalize(cross(l.u,l.v)); float d=dot(rd,n); if(abs(d)<1e-5) return -1.; float t=dot(l.c-ro,n)/d; if(t<0.) return -1.; vec3 q=ro+rd*t-l.c; return (abs(dot(q,l.u))<dot(l.u,l.u)&&abs(dot(q,l.v))<dot(l.v,l.v))?t:-1.; }
vec3 env(vec3 d){ return mix(vec3(.035,.05,.1),vec3(.20,.24,.34),smoothstep(-.2,.9,d.y)) + vec3(.35,.33,.3)*smoothstep(.55,.95,d.z)*smoothstep(-.1,.5,d.y); }

struct M{ vec3 a; float rough, metal, coat; };
vec3 ink(float x){ float b=(x+1.95)/3.9; b+=.006*sin(x*9.); if(b<.06||b>.94) return vec3(.55); b=(b-.06)/.88*4.; float k=floor(b); return k<1.?vec3(0.,.36,.76):k<2.?vec3(.74,.0,.22):k<3.?vec3(1.,.62,.0):vec3(.012); }
M mat(float m, vec3 p, inout vec3 n){
  if(m<1.5){ float g=fbm(p.zy*5.+p.x); return M(vec3(.016,.022,.05)*(.8+.4*g),.28+.12*g,0.,1.); }
  if(m<2.5){ float g=vn(vec2(p.x*3.,atan(p.y,p.z)*50.)); return M(vec3(.80,.81,.84),.10+.09*g,1.,0.); }
  if(m<3.5) return M(ink(p.x),.10,0.,1.);
  if(m<5.5){ if(n.y<0.) return M(vec3(.82),.6,0.,0.); float s=0., z=SZ0; const int K=14; float dz=(p.z-SZ0)/float(K); for(int i=0;i<K;i++){ float sl=sheetS(z+dz*.5); s+=dz*sqrt(1.+sl*sl); z+=dz; } vec2 uv=vec2((p.x+SW)/(2.*SW),fract((s-.35)/5.35-gT)); vec3 c=pow(textureLod(uSheet,uv,0.).rgb,vec3(2.2))*.9; return M(c,.35,0.,.45); }
  if(m<6.5){ vec2 q=rot(uYaw)*p.xz; float pl=floor(q.y/1.5); float x=q.x*.55+h11(pl)*20.; float w=fbm(vec2(x,q.y*5.+fbm(vec2(x*1.4,q.y*2.))*2.4)); float gr=fbm(vec2(x*5.,q.y*46.)); vec3 c=mix(vec3(.16,.075,.034),vec3(.42,.225,.105),w); c*=.72+.45*gr; c*=.85+.3*h11(pl+3.); float ed=abs(fract(q.y/1.5)-.5); c*=mix(1.,.25,smoothstep(.492,.499,ed)); return M(c,.36+.2*gr,0.,.55); }
  if(m<7.5){ float g=fbm(vec2(p.x-p.z,p.y)*1.3)*.5+fbm(vec2(p.x-p.z,p.y)*14.)*.18; return M(vec3(.012,.062,.50)*(.72+.5*g),.75,0.,.0); }
  if(m<8.5){ vec3 q=toStack(p); if(n.y>.7&&q.y>.34){ vec2 uv=vec2(q.x/2.4+.5,q.z/1.72+.5); return M(pow(texture(uFlyer,uv).rgb,vec3(2.2))*.9,.3,0.,.6); } float l=h11(floor((q.y+.4)*92.)); return M(vec3(.80,.79,.76)*(.62+.4*l),.7,0.,0.); }
  if(m<9.5) return M(vec3(.86,.60,.24),.2,1.,0.);
  if(m<10.5) return M(vec3(1.,.50,.015),.16,0.,1.);
  return M(vec3(.62,.64,.68),.3,1.,0.);
}
vec3 cosH(vec3 n){ float a=2.*PI*rnd(), z=2.*rnd()-1.; return normalize(n+vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*.999); }
vec3 ggx(vec3 n, float r){ float a=r*r, u=rnd(), ph=2.*PI*rnd(); float ct=sqrt((1.-u)/(1.+(a*a-1.)*u)), st=sqrt(1.-ct*ct); vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), b=cross(n,t); return normalize(t*cos(ph)*st+b*sin(ph)*st+n*ct); }

vec3 trace(vec3 ro, vec3 rd){
  vec3 T=vec3(1), R=vec3(0); bool spec=true;
  for(int b=0;b<6;b++){
    float t,m; bool h=march(ro,rd,40.,t,m); float tl=h?t:1e9; bool lit=false;
    for(int i=0;i<NL;i++){ L l=light(i); float k=hitL(ro,rd,l); if(k>0.&&k<tl){ if(b>0&&spec) R+=T*min(l.e,vec3(14.)); lit=b>0; if(b>0) return R; } }
    if(!h){ R+=T*env(rd); return R; }
    vec3 p=ro+rd*t, n=nrm(p); if(dot(n,rd)>0.) n=-n; M k=mat(m,p,n);
    float c=max(dot(n,-rd),0.), F=k.metal>.5?1.:k.coat*(.04+.96*pow(1.-c,5.)*(1.-k.rough*.8));
    vec3 q=p+n*.003;
    float ps=k.metal>.5?1.:clamp(F,.08*k.coat,.9);
    if(rnd()<ps){ vec3 hv=ggx(n,k.rough); rd=reflect(rd,hv); if(dot(rd,n)<=0.) return R; if(k.metal>.5) T*=k.a+(1.-k.a)*pow(1.-c,5.); else T*=F/ps; ro=q; spec=true; }
    else {
      T*=k.a*(1.-F)/(1.-ps);
      int i=int(rnd()*float(NL)); L l=light(min(i,NL-1)); vec3 s=l.c+l.u*(2.*rnd()-1.)+l.v*(2.*rnd()-1.); vec3 d=s-q; float d2=dot(d,d), dl=sqrt(d2); d/=dl; vec3 ln=cross(l.u,l.v); float A=4.*length(ln); float cl=abs(dot(normalize(ln),d)), cs=dot(n,d);
      if(cs>0.){ float a,z; if(!march(q,d,dl-.01,a,z)) R+=T*l.e*cs*cl*A/(d2*PI)*float(NL); }
      rd=cosH(n); ro=q; spec=false;
    }
    if(b>2){ float s=max(T.x,max(T.y,T.z)); if(rnd()>s) break; T/=s; }
  }
  return R;
}
void main(){
  rs=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uSeed)*26699u|1u; for(int i=0;i<3;i++) rnd(); gT=uTime.x+rnd()*uTime.y;
  vec2 uv=((gl_FragCoord.xy+vec2(rnd(),rnd()))*2.-uRes)/uRes.y+uShift;
  vec3 w=normalize(uTgt-uCam), u=normalize(cross(w,vec3(0,1,0))), v=cross(u,w);
  vec3 rd=normalize(u*uv.x*uFov+v*uv.y*uFov+w); vec3 f=uCam+rd*uFocus/dot(rd,w);
  float a=2.*PI*rnd(), r=sqrt(rnd())*uAper; vec3 ro=uCam+(u*cos(a)+v*sin(a))*r;
  vec3 c=trace(ro,normalize(f-ro)); if(any(isnan(c))||any(isinf(c))) c=vec3(0); c=min(c,vec3(12.));
  o=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0)+vec4(c,1.);
}

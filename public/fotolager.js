// Lägerkvällen med era egna bilder: levande vatten, löv som rör sig, hängmattor som gungar och en brasa.
import * as THREE from 'three';

// x,y i bildens andelar från övre vänstra hörnet. fire: brasans mitt vid marken och bredd (andel av bildbredden).
export const FOTON = [
  { id:2, namn:'Solnedgång från hängmattan', mood:'kväll', fire:[.515,.80,.085], sun:[.485,.43], hor:.49, pan:.5 },
  { id:4, namn:'Hängmattorna vid älven',    mood:'skymning', fire:[.36,.84,.085], sun:[.55,.40], hor:.50, pan:.45 },
  { id:5, namn:'Kvällsljus över vattnet',   mood:'skymning', fire:[.52,.80,.2], sun:null, hor:.44, pan:.5 },
  { id:3, namn:'Genom myggnätet',           mood:'kväll', fire:[.63,.79,.065], sun:[.58,.40], hor:.49, pan:.6 },
  { id:1, namn:'Tallskogen vid sjön',       mood:'dag', fire:[.47,.77,.065], sun:null, hor:.40, pan:.5 },
  { id:6, namn:'Regnig morgon på klippan',  mood:'regn', fire:[.45,.76,.07], sun:null, hor:.36, pan:.45 },
];

const VS=`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const FS=`
precision highp float;
varying vec2 vUv;
uniform sampler2D tPhoto, tMask, tPit;
uniform vec2 uView, uImg; uniform float uPan, uT, uEve, uRain, uHor, uWind;
uniform vec3 uFire; uniform float uToon; uniform vec2 uSun; uniform float uSunOn, uPitA;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
void main(){
  // bilden täcker skärmen, man kan panorera i sidled
  float va=uView.x/uView.y, ia=uImg.x/uImg.y; vec2 uv=vUv;
  if(va<ia){ float w=va/ia; uv.x=(1.-w)*uPan+uv.x*w; } else { float h=ia/va; uv.y=(1.-h)*.5+uv.y*h; }
  vec2 iy=vec2(uv.x,1.-uv.y);                       // bildkoordinater, y nedåt
  vec4 m=texture2D(tMask,uv);
  float t=uT;
  vec2 d=vec2(0);
  // vatten: små vågor som blir finare längre bort
  float far=clamp((iy.y-uHor)/.35,0.,1.); float wa=mix(.25,1.,far);
  vec2 wp=vec2(iy.x*mix(60.,18.,far)*ia, iy.y*mix(260.,70.,far));
  d+=m.r*vec2((n2(wp+vec2(t*.6,t*.9))-.5)*.0016, (n2(wp*1.3-vec2(t*.4,t*1.4))-.5)*.0038)*wa;
  // löv och toppar i vinden, mer högt upp
  float hi=clamp((uHor-iy.y)/max(uHor,.01),0.,1.);
  float gust=.55+.45*sin(t*.37+iy.x*2.)*sin(t*.23+1.7);
  d+=m.g*hi*uWind*gust*vec2(sin(t*1.7+iy.y*40.+n2(iy*9.)*6.)*.0014, cos(t*1.3+iy.x*30.)*.0007);
  // hängmattor, duk och kläder gungar sakta
  d+=m.b*uWind*vec2(sin(t*.9)*.0022+sin(t*2.3+iy.x*20.)*.0006, sin(t*.9+1.3)*.0009);
  vec3 c=texture2D(tPhoto,uv+d).rgb;
  // molnen driver sakta (bara där det är himmel både här och där vi hämtar)
  if(m.a>.5 && uToon>0.){ vec2 cu=uv+vec2(-t*.0016,0.); vec4 mc=texture2D(tMask,cu); if(mc.a>.5 && mc.b<.1){ c=mix(c,texture2D(tPhoto,cu).rgb,smoothstep(.5,.9,min(m.a,mc.a))); } }
  // glitter i solgatan
  if(uSunOn>0.){ float lum=dot(c,vec3(.3,.59,.11)); float sp=pow(n2(vec2(iy.x*900.,iy.y*2600.)+vec2(0.,t*4.)),14.);
    float lane=exp(-pow((iy.x-uSun.x)*9.,2.)); c+=m.r*sp*smoothstep(.55,.9,lum)*lane*vec3(2.,1.7,1.2)*(1.-uEve*.8); }
  if(uToon>0.){
    // ringar på vattnet när fisken vaker
    for(int i=0;i<4;i++){ float fi=float(i), per=7.+fi*2.3, ph=fract(t/per+h21(vec2(fi,9.)));
      float cyc=floor(t/per+h21(vec2(fi,9.)));
      vec2 rc=vec2(h21(vec2(fi,cyc))*.9+.05, uHor+.03+h21(vec2(cyc,fi))*.2);
      vec4 rm=texture2D(tMask,vec2(rc.x,1.-rc.y)); if(rm.r>.5){
        float persp=.25+(rc.y-uHor)*2.5; vec2 dd=(iy-rc)*vec2(ia,1.)/vec2(persp,persp*.22);
        float rr=length(dd)*40., R=ph*3.;
        c+=vec3(.9,.92,1.)*smoothstep(.25,0.,abs(rr-R))*(1.-ph)*.35*m.r; c-=vec3(.08)*smoothstep(.25,0.,abs(rr-R+.45))*(1.-ph)*m.r; } }
    // dimma som ligger över vattnet i skymningen
    float mist=smoothstep(.035,.0,abs(iy.y-uHor-.012))*fbm(vec2(iy.x*6.*ia-t*.03,t*.02))*smoothstep(.3,1.,uEve);
    c=mix(c,vec3(.8,.82,.88)*mix(1.,.5,uEve),mist*.35);
    // fåglar som flyger över himlen
    for(int i=0;i<3;i++){ float fi=float(i), per=26.+fi*9., ph=fract(t/per+fi*.37);
      vec2 bp=vec2(-.1+ph*1.2, uHor*(.25+.35*h21(vec2(fi,floor(t/per+fi*.37))))+sin(ph*12.+fi)*.01);
      vec2 b=(iy-bp)*vec2(ia,1.)*uView.y; float flap=sin(t*9.+fi*2.)*.6;
      float wing=abs(b.y+abs(b.x)*(.35+flap*.5)); float bird=smoothstep(1.4,.4,wing)*step(abs(b.x),7.);
      c=mix(c,vec3(.12,.12,.15),bird*(1.-m.b)*.9*(1.-uEve*.5)); }
    // eldflugor / myggor i skymningen nära marken
    for(int i=0;i<10;i++){ float fi=float(i);
      vec2 fp2=vec2(fract(h21(vec2(fi,5.))+sin(t*.13+fi)*.06), uHor+.05+h21(vec2(fi,7.))*.4+sin(t*.4+fi*2.)*.02);
      float dd=length((iy-fp2)*vec2(ia,1.))*uView.y; float bl=.5+.5*sin(t*2.+fi*3.);
      c+=vec3(1.,.9,.5)*smoothstep(2.5,0.,dd)*bl*smoothstep(.35,.8,uEve)*.8; }
  }
  // kvällen går: mörkare, blåare, mindre färg
  float L=dot(c,vec3(.3,.59,.11));
  c=mix(c,vec3(L),uEve*.35); c*=mix(1.,.34,uEve); c=mix(c,c*vec3(.75,.85,1.25),uEve);
  // himlen djupnar och några stjärnor
  float sky=m.a*(1.-m.b);
  c=mix(c, c*vec3(.55,.6,.95), sky*uEve*.5);
  float st=step(.9975,h21(floor(iy*vec2(700.*ia,700.))))*sky*smoothstep(.65,1.,uEve)*(.6+.4*sin(t*3.+h21(floor(iy*700.))*20.));
  c+=st*.8;
  // brasans sken på marken och omgivningen
  vec2 fp=vec2(uFire.x,uFire.y); float fw=uFire.z;
  vec2 q=(iy-fp)*vec2(ia,1.)/(fw*ia);
  float fl=.85+.1*sin(t*13.)+.08*sin(t*7.3+1.)+.06*n2(vec2(t*5.,0.));
  float lit=exp(-dot(q*vec2(.5,1.1),q*vec2(.5,1.1))*.5)*fl;
  float strength=mix(.1,1.2,uEve);
  c+=c*lit*strength*vec3(1.4,.7,.3) + lit*strength*.05*vec3(1.,.45,.12);
  { vec2 sh=(iy-fp)/vec2(fw*.62,fw*ia*.16); c*=1.-.45*exp(-dot(sh,sh)); }
  // själva brasan (renderad i Blender)
  vec2 pu=vec2((iy.x-fp.x)/fw+.5, (fp.y-iy.y)/(fw*uPitA*ia)+.12);
  if(pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.){ vec4 p=texture2D(tPit,vec2(pu.x,pu.y));
    vec3 pc=p.rgb*mix(1.,.55,uEve)*(1.+.25*(fl-1.)); pc+=p.rgb*vec3(.6,.25,.05)*fl*uEve; c=mix(c,pc,p.a); }
  // lågor: tungor med skarpa kanter, vit kärna, röd kant
  vec2 f=vec2((iy.x-fp.x)/fw*2.4, (fp.y-fw*uPitA*ia*.38-iy.y)/(fw*ia*1.05));
  if(f.y>-.12&&f.y<1.25&&abs(f.x)<1.2){
    float n=fbm(vec2(f.x*2.2, f.y*2.4-t*3.4)), n2_=fbm(vec2(f.x*4.5+7., f.y*4.-t*5.1));
    float sway=(n-.5)*.9*f.y + sin(t*2.1+f.y*4.)*.06*f.y;
    float v=(1.-f.y)*.5 - abs(f.x+sway)*.85 - (n2_-.4)*.8*f.y - max(0.,sin(f.x*9.+n*5.-t*1.3))*.12*f.y;
    float a=smoothstep(0.,.07,v)*smoothstep(-.12,.04,f.y);
    vec3 fc=mix(vec3(.95,.18,.02),vec3(1.,.55,.08),smoothstep(.03,.18,v)); fc=mix(fc,vec3(1.,.86,.45),smoothstep(.16,.33,v)); fc=mix(fc,vec3(1.,.98,.9),smoothstep(.32,.5,v));
    c=mix(c,c*.5+fc*1.25,a*smoothstep(.0,.2,v+.05)*.85); c+=fc*a*.35; c+=vec3(1.,.4,.08)*smoothstep(.0,-.12,v)*smoothstep(-.25,-.1,v)*.12*step(0.,f.y); }
  // gnistor
  for(int i=0;i<14;i++){ float fi=float(i), ph=fract(t*.32+h21(vec2(fi,3.)));
    vec2 sp=fp+vec2((h21(vec2(fi,1.))-.5)*fw*.5+sin(ph*6.+fi)*fw*.12, -fw*ia*(.25+ph*2.4));
    float dd=length((iy-sp)*vec2(ia,1.))*uView.y; c+=vec3(1.,.55,.15)*smoothstep(2.4,0.,dd)*(1.-ph)*(.4+uEve); }
  // rök som stiger
  vec2 sk=vec2((iy.x-fp.x)/fw, (fp.y-iy.y)/(fw*ia));
  float sm=smoothstep(.9,.0,abs(sk.x-sk.y*.35*sin(t*.2)-.0)/(.25+sk.y*.35))*smoothstep(.9,1.6,sk.y)*smoothstep(5.,2.5,sk.y)*fbm(vec2(sk.x*2.,sk.y*1.5-t*.5));
  c=mix(c,vec3(.75,.75,.78)*mix(1.,.4,uEve),sm*mix(.1,.22,uEve));
  // regn
  if(uRain>0.){ vec2 r=vec2(iy.x*ia*90.+iy.y*14., iy.y*9.+t*7.); float col=h21(vec2(floor(r.x),3.));
    float drop=smoothstep(.97,1.,fract(r.y+col*13.))*step(.55,col)*smoothstep(.0,.6,fract(r.x)-.2)*smoothstep(1.,.6,fract(r.x)+.2);
    c=mix(c,vec3(.85,.88,.92),drop*.35*uRain); c=mix(c,vec3(.7,.72,.75),.08*uRain); }
  // vinjett
  vec2 vv=vUv-.5; c*=1.-dot(vv,vv)*.55;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export function makeFotoLager(renderer){
  const TL=new THREE.TextureLoader(), scene=new THREE.Scene(), cam=new THREE.Camera();
  const U={ tPhoto:{value:null}, tMask:{value:null}, tPit:{value:null}, uView:{value:new THREE.Vector2(1,1)}, uImg:{value:new THREE.Vector2(16,9)},
    uPan:{value:.5}, uT:{value:0}, uEve:{value:0}, uRain:{value:0}, uHor:{value:.5}, uWind:{value:1}, uFire:{value:new THREE.Vector3(.5,.85,.12)},
    uSun:{value:new THREE.Vector2(.5,.4)}, uToon:{value:1}, uSunOn:{value:0}, uPitA:{value:395/611} };
  const mat=new THREE.ShaderMaterial({ vertexShader:VS, fragmentShader:FS, uniforms:U, depthTest:false, depthWrite:false });
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat); q.frustumCulled=false; scene.add(q);
  TL.load('foto/brasa_t.png',t=>{ t.colorSpace=THREE.SRGBColorSpace; U.tPit.value=t; });
  const cache={}; let cur=null, ready=false;
  function load(i){ const F=FOTON[i]; cur=F; ready=false;
    const go=(ph,mk)=>{ if(cur!==F) return; U.tPhoto.value=ph; U.tMask.value=mk; U.uImg.value.set(ph.image.width,ph.image.height);
      U.uFire.value.set(...F.fire); U.uHor.value=F.hor; U.uSunOn.value=F.sun?1:0; if(F.sun) U.uSun.value.set(...F.sun);
      U.uPan.value=F.pan; { const s=renderer.getSize(new THREE.Vector2()), va=s.x/s.y, ia=ph.image.width/ph.image.height; if(va<ia){ const w=va/ia; U.uPan.value=Math.min(1,Math.max(0,(F.fire[0]-.42*w)/(1-w))); } } ready=true; };
    if(cache[F.id]) return go(...cache[F.id]);
    let ph,mk,n=0; const done=()=>{ if(++n===2){ cache[F.id]=[ph,mk]; go(ph,mk); } };
    ph=TL.load(`foto/teckn${F.id}.jpg`,t=>{ t.colorSpace=THREE.SRGBColorSpace; t.minFilter=THREE.LinearFilter; t.generateMipmaps=false; done(); });
    mk=TL.load(`foto/mask${F.id}.png`,t=>{ t.colorSpace=THREE.NoColorSpace; done(); });
  }
  return {
    FOTON, load, get cur(){return cur;}, get ready(){return ready;}, U,
    render(dt,{eve=0,rain=0,wind=1}={}){ U.uT.value+=dt; U.uEve.value+=(eve-U.uEve.value)*Math.min(1,dt*3); U.uRain.value=rain; U.uWind.value=wind;
      const s=renderer.getSize(new THREE.Vector2()); U.uView.value.copy(s); renderer.render(scene,cam); },
    pan(dx){ U.uPan.value=Math.min(1,Math.max(0,U.uPan.value+dx)); }
  };
}

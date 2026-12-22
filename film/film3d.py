# Filmar appens riktiga 3D-läge bild för bild med egen klocka och kamera
from bav3d import *
import stad3d,base64,os
SRC=open('/home/claude/paddla/public/spel.html').read()
def R_(a,b):
    global SRC
    assert SRC.count(a)==1,(SRC.count(a),a); SRC=SRC.replace(a,b)
R_("let km=location.hash.includes('mock')?(window.__km0||0):0,","let km=window.__km0||0,")
R_("if(window.__cv){","if(window.__camF){ window.__camF(); scene.fog.density/=1+Math.max(0,window.__hojd-40)/60; cam.updateMatrixWorld(); } if(window.__cv){")
R_("rib.visible=mode==='boat'&&!overview&&dist<120; ribFar.visible=mode==='boat'&&!rib.visible; ribFar.material.depthTest=!overview;","{ const hh=window.__hojd||0; rib.visible=hh<900; rib.material.opacity=.35; ribFar.visible=hh>420; ribFar.scale.setScalar(1); ribFar.material.transparent=true; ribFar.material.opacity=.75*Math.max(0,Math.min(1,(hh-420)/1500)); ribFar.material.depthTest=false; rib.visible=hh<600; }")
R_("  const hinDone=new Set();\n","  const hinDone=new Set(); scene.children.filter(o=>o.isSprite).forEach(o=>o.visible=false); window.__X={toXZ,terrainY,get boat(){return boat},get buddy(){return buddy},THREE};\n")
R_("[...new Set(FIG),'sup'","[...new Set(FIG),'Kompis','Vannen_2','sup'")
R_("L.load(`models/${n}.glb?v=","L.load(`models/${n.replace('_2','')}.glb?v=")
R_("prep(g.scene); GL[n]=g; r(); }","prep(g.scene); GL[n]=g; if(n==='Vannen_2') g.scene.traverse(o=>{ if(o.isMesh&&/^tyg_topp/.test(o.material.name)) o.material.color.set('#e0a58a'); }); r(); }")
R_("  const hinDone=new Set();","  const XT=[['kajak','Kompis','#f2b51d'],['sup','Vannen_2','#2aa6a0']].map(([k,w,c],i)=>{ const o=glBoat(k,w,c), v=wakeMesh(k); scene.add(o); scene.add(v); if(k==='kajak') o.userData.person.mixer.update(.9); return {o,v,k,i}; });\n  const hinDone=new Set();")
R_("    if(MP&&!(LIV&&LIV.aktiv)){ MP.mixer.update(","    for(const e of XT){ const q=(window.__form||[[-7,2],[7,3]])[e.i], a=tt+1.3+e.i*2.1, sl=.25*Math.sin(a*.35), rx=.616, rz=-.788, x=B1.x+rx*(q[0]+sl)-(.788)*q[1], z=B1.z+rz*(q[0]+sl)-.616*q[1], y=terrainY(x,z), h=B1.hd+.03*Math.sin(a*.3); e.o.position.set(x,y-.012+Math.sin(a*1.6)*.012,z); e.o.rotation.set(Math.sin(a*1.3)*.02+Math.sin(a*4.2)*.015,h+Math.sin(a*4.2)*.025,Math.sin(a*2)*.006); e.v.position.set(x,y+.015,z); e.v.rotation.y=h; const u=e.v.userData.u; u.uT.value=a; u.uSpd.value+=(1-u.uSpd.value)*Math.min(1,dt*1.5); e.o.userData.person.mixer.update(dt*.82); }\n    if(MP&&!(LIV&&LIV.aktiv)){ MP.mixer.update(")
h0=stad3d.h2
def h4(r):
    if r.request.url.split('#')[0].endswith('/spel.html'): return r.fulfill(body=SRC,content_type='text/html')
    return h0(r)
stad3d.h2=h4
RT.update(pts=[[59.0509,16.90238],[59.04373,16.91905],[59.03863,16.93414],[59.03234,16.94061],[59.02938,16.94133],[59.02531,16.93989],[59.01718,16.94133]])
CLOCK="""(()=>{const pn=performance.now.bind(performance), ra=window.requestAnimationFrame.bind(window); const V=window.__V={on:false,t:0,q:[]}; performance.now=()=>V.on?V.t:pn(); window.requestAnimationFrame=f=>V.on?(V.q.push(f),1):ra(f); V.start=()=>{V.t=pn();V.on=true}; V.step=ms=>{V.t+=ms; const q=V.q; V.q=[]; q.forEach(f=>f(V.t));}; window.__km0=4.02;})();"""
CAM="""(L)=>{ const X=window.__X, T=X.THREE, cam=window.__cam, P=L.p, c=X.toXZ(P?59.02513:59.02383,P?16.94262:16.93242), vh=(P?600*16/9:650)*4.117, H0=vh/2/Math.tan(cam.fov*Math.PI/360); const sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*k*(k*(k*6-15)+10)}, D2=Math.PI/180; window.__T=0; window.__form=P?[[-1.7,-5.6],[1.6,8.5]]:[[-6.2,.6],[5.4,1.6]];
 window.__camF=()=>{ const t=window.__T, b=X.boat.position, e=sm((t-.35)/5.0), e2=sm((t-.2)/4.4), slut=Math.max(0,t-3.5); const d=Math.exp(Math.log(H0)*(1-e)+Math.log(P?23.5:13)*e)*(1-.012*slut), pit=(89.7*(1-e2)+(P?10:8.5)*e2)*D2, yaw=(0*(1-e)+(-52)*e+slut*2.2*e)*D2, m=sm((t-.2)/3.6);
  const tx=c[0]*(1-m)+b.x*m, tz=c[1]*(1-m)+b.z*m, ty=(b.y+.9)*m; const hx=-Math.sin(yaw), hz=Math.cos(yaw); let y=ty+Math.sin(pit)*d; const px=tx+hx*Math.cos(pit)*d*1, pz=tz+hz*Math.cos(pit)*d; y=Math.max(y,X.terrainY(px,pz)+1.4+18*(1-e)); cam.position.set(px,y,pz); cam.up.set(0,1,0); if(pit>89*D2) cam.up.set(0,0,-1); cam.lookAt(tx,ty,tz); if(L.dx){} window.__hojd=y; }; }"""
def rend(ut,w,h,fps,T,hour=20.1,tider=None):
    os.makedirs(ut,exist_ok=True)
    def f(g):
        g.wait_for_function("window.__X&&document.querySelector('#hDateT').textContent.includes('📅')",timeout=240000)
        g.evaluate(f"window.__wx={json.dumps({'t':18,'p':0,'w':1.6,'g':3,'dir':225,'c':.30,'rh':70})}"); g.evaluate(CAM,{'p':h>w}); g.wait_for_timeout(6000); print(g.evaluate("[window.__he,window.__pe]"))
        g.evaluate("window.__V.start()"); g.wait_for_timeout(300); t0=time.time(); n=0
        for i in (range(round(T*fps)) if tider is None else [round(x*fps) for x in tider]):
            d=g.evaluate("([t,ms])=>{window.__T=t; window.__V.step(ms); return document.getElementById('c').toDataURL('image/jpeg',.93)}",[i/fps,1000/fps]); open(f'{ut}/{i:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1])); n+=1
        print(ut,n,'bilder',round((time.time()-t0)/n,2),'s/bild')
    i0=stad3d.init; stad3d.init=lambda hh,craft='kanot':CLOCK+i0(hh,'kanot'); kor(f,hour,(w,h)); stad3d.init=i0
if __name__=='__main__':
    q=sys.argv[1]
    for n,w,h in ((('m',1080,1920),) if q=='grov' and 'm' in sys.argv else (('d',1920,1080),('m',1080,1920))):
        if q=='grov': rend('/tmp/iv/'+sys.argv[2]+n,w//3,h//3,15,8.2,tider=[0,3.2,4.2,5,6.4,8] if 'st' in sys.argv else None)
        elif q=='prov': rend(f'/tmp/iv/q3{n}',w,h,60,8.2,tider=[1.0,1.0167,1.4])
        elif q==n: rend(f'/tmp/iv/i3{n}',w,h,60,8.2)

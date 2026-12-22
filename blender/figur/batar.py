# Kajak, SUP och kanot. Fören mot -Y, vattenlinjen vid z=0. python3 batar.py [kajak|sup|kanot]
import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from mathutils import Vector
from lib import *; from sdf import *
UT=os.environ.get('UT','/tmp/fig'); DEL=[]
def normd(fn,e=.004):
    def g(P): f=fn(P); G=np.stack([fn(P+d)-fn(P-d) for d in np.eye(3,dtype=F)*e],-1)/(2*e); return f/np.maximum(np.linalg.norm(G,axis=-1),.25)
    return g
def lagg(namn,v,f,m,tri=None,slat=True,ton=None):
    me=bpy.data.meshes.new(namn); me.from_pydata(np.asarray(v,float).tolist(),[],[list(map(int,x)) for x in f]); o=bpy.data.objects.new(namn,me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if tri and len(f)>tri: add_mod(o,'DECIMATE',ratio=tri/len(f)); apply_all(o)
    me=o.data; me.polygons.foreach_set('use_smooth',[slat]*len(me.polygons)); n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); c=np.ones((n,4)); c[:,:3]=ton(co.reshape(-1,3)) if ton else 1; at=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); at.data.foreach_set('color',c.ravel()); DEL.append(o); return o
def normaler(o,fn,e,vand=1):                       # ytans riktning direkt ur formen: mjukt ljus även med få ytor
    me=o.data; n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); g=np.stack([fn((co+d*e).astype(F))-fn((co-d*e).astype(F)) for d in np.eye(3)],-1); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9); me.normals_split_custom_set_from_vertices((g*vand).tolist())
def form(namn,fn,lo,hi,h,m,tri,ton=None): v,f,_=nat(fn,lo,hi,h); o=lagg(namn,v,f,m,tri,ton=ton); normaler(o,fn,h*.55); return o
def ror(namn,P,r,m,n=7,stangd=False):
    P=np.asarray(P,float); T=np.gradient(P,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9); a=np.array([.03,.05,1.]) if abs(T[:,2]).mean()<.8 else np.array([1.,0,.1]); U=np.cross(T,a); U/=np.linalg.norm(U,axis=1,keepdims=True); W=np.cross(T,U); th=np.arange(n)/n*2*np.pi; R=np.broadcast_to(np.asarray(r,float),(len(P),)) if np.ndim(r)<2 else None
    v=(P[:,None]+R[:,None,None]*(np.cos(th)[None,:,None]*U[:,None]+np.sin(th)[None,:,None]*W[:,None])).reshape(-1,3); f=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(P)-1) for j in range(n)]+[list(range(n))[::-1],[(len(P)-1)*n+j for j in range(n)]]; return lagg(namn,v,f,m)
def logga(yta,cx,cy,bredd,vrid,m,upp=.0022):      # Flyt-loggan som dekal på en yta
    from PIL import Image; from skimage.measure import find_contours,approximate_polygon
    im=np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/logo.png')).convert('RGBA')); a=im[...,3].astype(float)/255; s=max(1,im.shape[1]//520); a=a[::s,::s]; H,Wd=a.shape; a=np.pad(a,1); cu=bpy.data.curves.new('l','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for c in find_contours(a,.5):
        if len(c)<14: continue
        c=approximate_polygon(c,.55)[:-1]
        if len(c)<3: continue
        sp=cu.splines.new('POLY'); sp.points.add(len(c)-1); sp.use_cyclic_u=True
        for i,(y,x) in enumerate(c): sp.points[i].co=((x-Wd/2)/Wd,(H/2-y)/Wd,0,1)
    o=bpy.data.objects.new('l',cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o); v=np.array([p.co[:] for p in me.vertices]); f=[p.vertices[:] for p in me.polygons]; bpy.data.objects.remove(o)
    c,s_=math.cos(vrid),math.sin(vrid); x=(v[:,0]*c-v[:,1]*s_)*bredd+cx; y=(v[:,0]*s_+v[:,1]*c)*bredd+cy; z=yta(x,y)+upp; lagg('logga',np.stack([x,y,z],1),f,m,None,False)
def pase(namn,c,vrid,r,L,farg,fro=0,lut=0):       # packpåse: veck mot ändarna, ihoprullad topp med spänne
    R=(rotz(vrid)@rotx(lut)).astype(F); c=np.array(c,F); rg=np.random.default_rng(fro); fa=rg.random(4)*6
    def f(P):
        q=(P-c)@R; x,y,z=q[...,0],q[...,1],q[...,2]; t=x/(L/2); v=np.arctan2(z,y); plat=np.clip((t-.55)/.45,0,1)**1.4; yy=y/(1+.55*plat); zz=z/(1-.86*plat+1e-3); rr=np.sqrt(yy*yy+zz*zz); mot=np.clip(np.abs(t)*1.5-.45,0,1)
        w=.055*mot*np.sin(9*v+fa[0]+3*t)+.035*mot*np.sin(17*v+fa[1])+.045*(brus(q/r,2.1,fro)-.5)+.02*np.sin(5*v+x*24+fa[2]); d=rr-r*(1+w); ang=np.abs(x)-L/2; d=np.maximum(d,0)**2; 
        return np.where((rr-r*(1+w)>-.03)|(ang>-.03),su(np.maximum(rr-r*(1+w),ang),-1e-9+np.maximum(rr-r*(1+w),ang),.001),np.maximum(rr-r*(1+w),ang))
    def g(P): q=(P-c)@R; return sx(f(P),ell(q,(0,0,0),(L*.62,r*1.75,r*1.42)),.05)
    e=L/2+r*1.2; m=mat('torrsäck'+farg,farg,.42); form(namn,g,c-e,c+e,.011,m,1900)
    def rulle(P): q=(P-c)@R; return np.minimum(sx(np.hypot(q[...,0]-(L/2+r*.02),q[...,2])-r*.155,np.abs(q[...,1])-r*1.38,.01),9)
    form(namn+'_rulle',rulle,c-e*1.25,c+e*1.25,.009,m,420)
    def spanne(P): q=(P-c)@R; b=box(q,(L/2+r*.02,0,r*.19),(.016,.026,.009),.004); k=f(P); rem=sx(np.abs(k-.003)-.0035,np.abs(q[...,1])-.012,.002); rem=np.maximum(rem,np.maximum(-q[...,0]+L*.05,-q[...,2])); return np.minimum(b,rem)
    form(namn+'_spänne',spanne,c-e*1.2,c+e*1.2,.0055,mat('band','#17191b',.7),520)
def klar(namn,prover=64):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in DEL]; bpy.context.view_layer.objects.active=DEL[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=namn; o.data.name=namn; sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=prover; w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.30
    me=o.data; n=len(me.vertices); a=me.color_attributes.new('AO','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; o.select_set(True); bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); x=np.empty(n*4); me.color_attributes['AO'].data.foreach_get('color',x); c=np.empty(n*4); me.color_attributes['Col'].data.foreach_get('color',c); x=x.reshape(-1,4)[:,:1]; c=c.reshape(-1,4); c[:,:3]*=.28+.72*np.clip(x*1.1,0,1); me.color_attributes['Col'].data.foreach_set('color',np.clip(c,0,1).ravel()); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Col']
    print(namn,len(me.polygons),'ytor',len(me.materials),'material',flush=True); bpy.ops.wm.save_as_mainfile(filepath=f'{UT}/{namn.lower()}.blend'); bpy.ops.export_scene.gltf(filepath=f'{UT}/{namn.lower()}.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_lights=False,export_vertex_color='ACTIVE')
SV=lambda:mat('svart','#16181b',.55)
def smut(co): return np.ones((len(co),3))
# ---------------- kajak
def kajak():
    HL=2.5; a=lambda y:np.minimum(np.abs(y)/HL,1.); w=lambda y:.288*np.maximum(1-a(y)**2.35,0)**.78+.007; s=lambda y:.060+np.where(y<0,.185,.120)*a(y)**3; t=lambda y:s(y)+np.where(y<0,.118,.092)*np.maximum(1-a(y)**1.9,0)+.022; b=lambda y:-.118*(1-a(y)**7)+(s(y)-.06)*a(y)**7
    def hu(P,o=0):
        x,y,z=np.abs(P[...,0]),P[...,1],P[...,2]; W=w(y); q=x/W; hi=z>s(y); u=np.where(hi,q**1.8+(np.maximum(z-s(y),0)/(t(y)-s(y)))**1.35,q**2.5+(np.maximum(s(y)-z,0)/(s(y)-b(y)))**2.1); return np.maximum((u-1)*.10,np.abs(y)-HL)
    H=normd(hu); dz=lambda x,y:s(y)+(t(y)-s(y))*np.maximum(1-(np.abs(x)/w(y))**1.8,0)**(1/1.35)
    YC=.30
    def bru(P): x,y=np.abs(P[...,0]),P[...,1]-YC; br=.202-.050*np.clip(-y/.42,0,1)**1.6; return (np.sqrt((x/br)**2+(y/.425)**2)-1)*.21     # sittbrunnens kant
    def skrov(P): h=H(P); hal=np.maximum(bru(P)+.004,-(P[...,2]-.02)); inn=np.maximum(h+.022,np.maximum(np.abs(P[...,1]-.22)-.72,-(P[...,2]-.045))); return np.maximum(np.maximum(h,-hal),-inn)
    inne=lambda co:np.where(H(co.astype(F))[:,None]<-.012,.05,1.)*np.ones((1,3))
    lo,hi=(-.31,-2.52,-.14),(.31,2.52,.33); md=mat('Kajak_däck','#e2552d',.22); mh=mat('Kajak_skrov','#f0ece2',.22)
    form('däck',lambda P:np.maximum(skrov(P),-(P[...,2]-s(P[...,1]))),lo,hi,.011,md,15000,inne); form('skrov',lambda P:np.maximum(skrov(P),P[...,2]-s(P[...,1])),lo,hi,.011,mh,6500,inne)
    Yk=np.sin(np.linspace(-np.pi/2,np.pi/2,90))*HL*.998; [ror('list',[(sg*(float(w(y))+.0005),y,float(s(y))) for y in Yk],.0065,SV(),6) for sg in(-1,1)]
    B=lambda y0,y1:((-.26,y0,.0),(.26,y1,.36)); gum=mat('lucka','#1b1d20',.62)
    form('sarg',lambda P:np.maximum(P[...,2]-dz(P[...,0],P[...,1])-.047,su(np.maximum(np.abs(bru(P))-.0065,np.abs(H(P)-.010)-.026),np.maximum(np.abs(bru(P)-.011)-.0165,np.abs(H(P)-.034)-.0055),.006)),*B(-.2,.82),.006,SV(),3600)
    form('sits',lambda P:su(np.maximum(np.abs(ell(P,(0,.42,.185),(.180,.225,.130)))-.009,P[...,2]-.135),box(P,(0,.655,.115),(.150,.013,.085),.012,rotx(-.18)),.02),*(((-.24,.1,-.12),(.24,.75,.26))),.0085,mat('sits','#24272b',.85),1800)
    for yy,rx,ry in((-1.42,.150,.235),(1.42,.168,.215),(.955,.098,.098)):
        e=lambda P:(np.sqrt((P[...,0]/rx)**2+((P[...,1]-yy)/ry)**2)-1)*min(rx,ry); form('lucka',lambda P:su(sx(np.abs(H(P)-.009)-.0085,e(P),.007),sx(np.abs(H(P)-.013)-.0105,np.abs(e(P)+.016)-.0085,.004),.004),*B(yy-ry-.05,yy+ry+.05),.0065,gum,1500)
    L=lambda pts,up=.006:np.array([(x,y,float(dz(x,y))+up) for x,y in pts]); lina=mat('lina','#22262b',.7); gu=mat('bungee','#c9cdd0',.6)
    for sg in(-1,1):
        for y0,y1 in((-2.25,-.42),(1.02,2.22)):
            Y=np.linspace(y0,y1,26); ror('lina',L([(sg*float(w(y))*.80,y) for y in Y],.009),.0032,lina,5)
            for y in np.linspace(y0+.02,y1-.02,4): p=L([(sg*float(w(y))*.80,y)])[0]; form('beslag',lambda P:sx(ell(P,p-[0,0,.004],(.013,.020,.013)),-(P[...,2]-p[2]+.008),.002),p-.026,p+.026,.0045,SV(),90)
    for y0,y1 in((-1.12,-.98),(-.98,-.84),(-.84,-.70)):
        for sg in(-1,1): X=np.linspace(-1,1,12); ror('gummi',L([(sg*x*.80*float(w(y0+(y1-y0)*(x+1)/2)),y0+(y1-y0)*(x+1)/2) for x in X],.008),.0036,gu,5)
    for ye,sg in((-2.43,-1),(2.43,1)):
        z=float(s(ye))+.03; ror('handtag',[(0,ye,z),(0,ye+sg*.03,z+.012),(0,ye+sg*.07,z-.005),(0,ye+sg*.085,z-.05)],.004,lina,5); form('knopp',lambda P:rc(P,(-.045,ye+sg*.085,z-.055),(.045,ye+sg*.085,z-.055),.011),(-.07,ye+sg*.085-.02,z-.08),(.07,ye+sg*.085+.02,z-.03),.005,SV(),160)
    vit=mat('logga','#fbfaf6',.3); [logga(dz,sg*.128,-1.88+.02,.34,sg*math.pi/2,vit) for sg in()]; logga(dz,.112,-.52,.20,math.pi/2,vit); logga(dz,-.112,-.52,.20,-math.pi/2,vit)
    pase('packbak',(0,1.83,float(dz(0,1.83))+.085),math.pi/2,.095,.40,'#2b6cb0',2); form('flaska',lambda P:su(sx(np.hypot(P[...,0]-.055,P[...,2]-float(dz(.055,-1.0))-.036)-.034,np.abs(P[...,1]+.93)-.095,.012),sx(np.hypot(P[...,0]-.055,P[...,2]-float(dz(.055,-1.0))-.036)-.021,np.abs(P[...,1]+.80)-.05,.004),.006),(-.01,-1.06,.1),(.12,-.72,.32),.005,mat('flaska','#aeb8be',.3,.7),900)
    klar('Kajak')
# ---------------- SUP
def sup():
    HL=1.74; T=.15; a=lambda y:np.clip((y+HL)/(2*HL),0,1)
    def w(y): u=a(y); return .392*np.minimum(np.maximum(1-np.maximum(0,(.46-u)/.46)**2.5,0)**.56,np.maximum(1-np.maximum(0,(u-.62)/.38)**3.6,0)**.62)*(1-.10*np.clip((u-.62)/.38,0,1))+.002
    lift=lambda y:.150*np.clip((.30-a(y))/.30,0,1)**2.1+.030*np.clip((a(y)-.92)/.08,0,1)**2
    def f0(P): x,y,z=np.abs(P[...,0]),P[...,1],P[...,2]-lift(P[...,1]); W=w(y); qx=x-W+.072; qz=np.abs(z-T/2)-T/2+.072; return np.maximum(np.hypot(np.maximum(qx,0),np.maximum(qz,0))+np.minimum(np.maximum(qx,qz),0)-.072,np.abs(y)-HL)
    f=normd(f0); zt=lambda x,y:T+lift(y); lo,hi=(-.42,-1.76,-.02),(.42,1.76,.34); lz=lambda P:P[...,2]-lift(P[...,1]); kant=lambda P:np.abs(P[...,0])-w(P[...,1])
    top=lambda P:np.maximum(-(lz(P)-T*.80),kant(P)+.030)
    form('top',lambda P:np.maximum(f(P),top(P)),lo,hi,.012,mat('SUP_top','#eef0ec',.42),5200); form('rail',lambda P:np.maximum(f(P),-top(P)),lo,hi,.011,mat('SUP_rail','#2aa6a0',.38),7500)
    Yk=-np.cos(np.linspace(0,np.pi,110))*HL*.9995; [ror('söm',[(sg*(float(w(y))+.001),y,float(lift(y))+T*.5) for y in Yk],.0085,mat('söm','#23292e',.6),6) for sg in(-1,1)]
    Yk=[y for y in np.linspace(-HL,HL,170) if float(w(y))>.034]; [ror('kantlist',[(sg*(float(w(y))-.030),y,float(lift(y))+.1375) for y in Yk],.0085,mat('kantlist','#1d5f66',.5),6) for sg in(-1,1)]
    def matta(P):
        x,y=P[...,0],P[...,1]; k=np.maximum(np.maximum(kant(P)+.075,np.abs(y-.32)-.72),-(np.abs(x)-.012)); u=np.minimum(np.abs(((x+y)/.052)%1-.5),np.abs(((x-y)/.052)%1-.5)); spar=.0026*(u<.10)*(k<-.03); return sx(sx(np.abs(lz(P)-T-.004)-.0055+spar,k,.004),k,.004)
    form('matta',matta,(-.40,-.46,.13),(.40,1.12,.19),.0065,mat('evapad','#3b4348',.92),9000)
    form('kick',lambda P:sx(sx(lz(P)-T-.030*np.clip((P[...,1]-.86)/.18,0,1),-(lz(P)-T+.004),.004),np.maximum(kant(P)+.08,np.abs(P[...,1]-.96)-.085),.008),(-.40,.84,.13),(.40,1.08,.21),.008,mat('evapad','#3b4348',.92),1200)
    sv=SV(); st=mat('stål','#b9bec3',.28,.9); rem=mat('band','#17191b',.7)
    for sg in(-1,1):
        for y in(-1.18,-.52,1.16,1.52):
            x=sg*(float(w(y))-.085); z=float(zt(x,y)); form('fäste',lambda P:sx(ell(P,(x,y,z),(.036,.036,.010)),-(P[...,2]-z+.006),.002),(x-.045,y-.045,z-.012),(x+.045,y+.045,z+.02),.006,sv,120); th=np.linspace(0,2*np.pi,14); ror('ring',[(x+.017*math.cos(q),y,z+.014+.017*math.sin(q)) for q in th],.0035,st,5)
    yb=-.84; z0=float(zt(0,yb)); pase('stor',(0,yb,z0+.165),0,.175,.60,'#d8762a',4); pase('liten',(.02,yb+.03,z0+.375),.06,.085,.46,'#4c6f4a',7); pase('bak',(0,1.35,float(zt(0,1.35))+.105),0,.115,.42,'#2f5f93',9)
    for x in(-.17,.17):
        th=np.linspace(-.10*np.pi,1.10*np.pi,22); ror('spännband',[(x,yb+(.205 if True else 0)*math.cos(q)*1.02,z0+.165+.190*math.sin(q)+(.0)) for q in th],.0055,rem,5)
    form('handtag',lambda P:np.minimum(sx(np.abs(ell(P,(0,.33,T-.01),(.10,.022,.045)))-.006,np.abs(P[...,1]-.33)-.018,.004),9),(-.12,.29,.13),(.12,.37,.20),.006,sv,500); form('ventil',lambda P:sx(np.hypot(P[...,0],P[...,1]-1.62)-.030,np.abs(P[...,2]-float(zt(0,1.62))-.004)-.008,.004),(-.04,1.58,.12),(.04,1.66,.22),.005,mat('ventil','#cfd4d7',.4),220)
    form('fena',lambda P:np.maximum(np.maximum(np.abs(P[...,0])-.007,-(P[...,2]+.21)),np.maximum(P[...,2]-.02,np.maximum(P[...,1]-1.42+.35*P[...,2]*-1*-.2,-(P[...,1]-1.17+ .55*P[...,2])))),(-.012,1.1,-.22),(.012,1.5,.03),.006,sv,300)
    logga(zt,0,-1.36,.30,0,mat('logga','#1d5f66',.4),.003); klar('SUP')
# ---------------- kanot
def kanot():
    HL=2.45; a=lambda y:np.minimum(np.abs(y)/HL,1.); w=lambda y:.45*np.maximum(1-a(y)**2.3,0)**.62+.006; s=lambda y:.215+.185*a(y)**3.4; b=lambda y:-.150*(1-a(y)**9)+(s(y)-.20)*a(y)**9
    def g0(P): x,y,z=np.abs(P[...,0]),P[...,1],P[...,2]; k=np.clip((s(y)-z)/(s(y)-b(y)),0,1.4); W=w(y)*(1-.04*(1-k)*(1-a(y))); u=(x/W)**3.0+k**3.4; return np.maximum((u-1)*.13,np.abs(y)-HL)
    g=normd(g0); lo,hi=(-.48,-2.47,-.17),(.48,2.47,.47); ut=mat('Kanot_däck','#a5342a',.28); inn=mat('Kanot_insida','#b9a47e',.6); tra=mat('trä','#8d5e36',.5); mork=mat('trä_mörk','#5f3d24',.5)
    for namn,off,m,vand in(('utsida',0,ut,False),('insida',.011,inn,True)):
        v,f,_=nat(lambda P:g(P)+off,lo,hi,.017); f=f[(v[f][:,:,2]-s(v[f][:,:,1])).mean(1)<.002]; normaler(lagg(namn,v,f[:,::-1] if vand else f,m,7000),lambda P:g(P),.008,-1 if vand else 1)
    Y=np.sin(np.linspace(-np.pi/2,np.pi/2,60))*HL*.997; Wg=lambda y:w(y)*(1-.0)
    for sg in(-1,1): ror('reling',[(sg*(float(w(y))-.004),y,float(s(y))+.004) for y in Y],.0165,tra,7)
    for sg in(-1,1):
        q=lambda P:P[...,1]*sg; form('stäv',lambda P:sx(sx(np.abs(P[...,2]-s(P[...,1])-.004-.25*(w(P[...,1])**2-P[...,0]**2))-.010,np.abs(P[...,0])-w(P[...,1])+.004,.006),-(q(P)-2.02-1.2*P[...,0]**2),.01),(-.3,min(sg*1.95,sg*2.46),.2),(.3,max(sg*1.95,sg*2.46),.47),.0085,mork,1200)
        ror('bärhandtag',[(-.10,sg*2.02,float(s(2.02))-.03),(0,sg*2.0,float(s(2.0))-.035),(.10,sg*2.02,float(s(2.02))-.03)],.012,tra,7)
    def toft(y,r1=.021,r2=.011,midja=0): W=float(w(y)); z=float(s(y))-.028; form('toft',lambda P:sx(box(P,(0,y,z),(W,r1*1.6,r2),.009)+(.0-midja*np.exp(-(P[...,0]/.10)**2)),np.abs(P[...,0])-W+.004,.004),(-W,y-.10,z-.04),(W,y+.10,z+.04),.0075,tra,700)
    toft(0,.030,.012); toft(.95); toft(-.88)
    for y,d in((1.75,.15),(-1.55,.15)):
        z=.118; W=float(w(y))-.03
        for q in(-1,1): Wq=float(w(y+q*d))-.008; form('sitsram',lambda P:box(P,(0,y+q*d,z),(Wq,.017,.012),.007),(-Wq-.01,y+q*d-.03,z-.03),(Wq+.01,y+q*d+.03,z+.03),.0075,tra,420)
        Wv=float(w(y))*.60; form('väv',lambda P:sx(box(P,(0,y,z+.006),(Wv,d+.004,.0055),.004)-.0022*np.sign(np.sin(P[...,0]*math.pi/.028)*np.sin(P[...,1]*math.pi/.028)),np.abs(P[...,0])-Wv,.003),(-Wv-.01,y-d-.02,z-.02),(Wv+.01,y+d+.02,z+.03),.0062,mat('väv','#c9b58c',.85),5200)
        for sg in(-1,1):
            for q in(-1,1): xx=sg*(float(w(y+q*d))-.022); ror('stag',[(xx,y+q*d,z),(xx,y+q*d,float(s(y+q*d))-.005)],.006,tra,6)
    bb=float(b(0)); form('tunna',lambda P:su(sx(np.hypot(P[...,0]-.02,P[...,1]-.45)-(.165+.006*np.sin(np.clip((P[...,2]-.02)/.045,-2,2)*math.pi*.5)),np.abs(P[...,2]-(bb+.245))-.225,.025),sx(np.hypot(P[...,0]-.02,P[...,1]-.45)-.172,np.abs(P[...,2]-(bb+.30))-.012,.006),.008),(-.18,.25,bb-.0),(.22,.65,bb+.50),.0095,mat('tunna','#2f66a8',.42),2200); form('lock',lambda P:su(sx(np.hypot(P[...,0]-.02,P[...,1]-.45)-.178,np.abs(P[...,2]-(bb+.492))-.024,.010),box(P,(.02,.45,bb+.528),(.075,.012,.010),.007),.008),(-.18,.25,bb+.44),(.22,.65,bb+.56),.008,SV(),900)
    pase('p1',(.15,-.40,bb+.135),1.45,.130,.56,'#4c6f4a',3); pase('p2',(-.17,-.34,bb+.125),1.70,.120,.50,'#d09a2c',5); pase('p3',(0,-.93,bb+.165),.05,.150,.52,'#7c4030',8)
    ror('reservpaddel',[(-.27,.05,bb+.10),(-.24,.75,bb+.10),(-.19,1.35,bb+.10)],.014,mork,7)
    sida=lambda sg:(lambda x,y:x)
    # loggan på bägge sidor, projicerad på skrovet
    n0=len(DEL); vit=mat('logga','#f3ead6',.35)
    for sg in(-1,1):
        logga(lambda x,y:np.zeros_like(x),0,0,.42,0,vit,0); o=DEL[-1]
        for p in o.data.vertices:
            yy=(p.co.x*(1 if sg>0 else -1))+(-.98); zz=p.co.y+.115; k=max(0,min(1,(float(s(yy))-zz)/(float(s(yy))-float(b(yy))))); x=float(w(yy))*max(1-k**3.4,0)**(1/3)*(1-.04*(1-k)*(1-float(a(yy)))); p.co=(sg*(x+.004),yy,zz)
    klar('Kanot')
VAL=sys.argv[1:] or ['kajak','sup','kanot']
if __name__=='__main__':
    for n in VAL: reset(); DEL.clear(); {'kajak':kajak,'sup':sup,'kanot':kanot}[n]()

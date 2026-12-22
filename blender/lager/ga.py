# Lägret i äkta 3D ("Gå runt"): python3 ga.py texturer | trad | prylar  → /tmp/lag/ga
#  texturer: markens barr och mossa, bark och kvistar · trad: träd på nära håll, samma frön som skogens bilder · prylar: brasa, stockar, packning, presenning
import sys,os,math,json; H_=os.path.dirname(os.path.abspath(__file__)); LAG=sys.argv[1]; UTG='/tmp/lag/ga'; os.makedirs(UTG,exist_ok=True)
S_=open(H_+'/scen.py').read(); sys.argv=['scen.py','fram_dag','ingen','64','1']; __file__=H_+'/scen.py'
def bit(a,b): i=S_.index(a) if a else 0; exec(compile(S_[i:S_.index(b)],'scen','exec'),globals())
bit('','# ---------- mark\n')
def emit(node,L,N,o): e=N.new('ShaderNodeEmission'); L.new(node,e.inputs[0]); L.new(e.outputs[0],o.inputs[0])
def rit(namn,x,z,bx,bz,lage,rakt=True,klar=False):   # rak bild uppifrån (rakt) eller framifrån
    cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=max(bx,bz); cam=bpy.data.objects.new('c',cd); COL.objects.link(cam); cam.location=(x,z,20) if rakt else (x,-20,z); cam.rotation_euler=(0,0,0) if rakt else (math.pi/2,0,0); cd.clip_end=60; sc.camera=cam; m=max(bx,bz); sc.render.resolution_x,sc.render.resolution_y=int(PX*bx/m),int(PX*bz/m)
    m=ny('_'+namn+lage); N,L=m.node_tree.nodes,m.node_tree.links; o=N['Material Output']
    if lage=='farg': a=N.new('ShaderNodeAttribute'); a.attribute_name='farg'; ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=AO; ao.samples=4; mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.30; mr.inputs['To Max'].default_value=1.1; L.new(ao.outputs['AO'],mr.inputs[0]); s=N.new('ShaderNodeVectorMath'); s.operation='SCALE'; L.new(a.outputs['Vector'],s.inputs[0]); L.new(mr.outputs[0],s.inputs['Scale']); emit(s.outputs['Vector'],L,N,o)
    if lage=='yta': g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeVectorMath'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=(.5,)*3; s.inputs[2].default_value=(.5,)*3; L.new(g.outputs['Normal'],s.inputs[0]); emit(s.outputs['Vector'],L,N,o)
    bpy.context.view_layer.material_override=None if lage=='eget' else m; sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.render.film_transparent=klar; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; p=f'{UTG}/{namn}_{lage}.exr'; sc.render.filepath=p; bpy.ops.render.render(write_still=True); bpy.context.view_layer.material_override=None; bpy.data.objects.remove(cam)
    im=bpy.data.images.load(p); a=np.array(im.pixels[:],'f').reshape(im.size[1],im.size[0],4)[::-1]; return a
SPP=10
def rensa(): [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
def spara(a,namn,srgb_=True,q=88):
    from PIL import Image; b=a.copy()
    if srgb_: b[...,:3]=np.where(b[...,:3]<=.0031308,b[...,:3]*12.92,1.055*np.maximum(b[...,:3],1e-6)**(1/2.4)-.055)
    b=(np.clip(b,0,1)*255+.5).astype('u1'); Image.fromarray(b if b.shape[2]==4 else b[...,:3]).save(f'{UTG}/{namn}.webp',quality=q,method=6,exact=True); Image.fromarray(b[...,:3]).save(f'{UTG}/{namn}.png')
def grund(TS,c0,c1,h=.02,n=220,fro=0):   # periodisk grund så att rutan går att upprepa
    r=np.random.default_rng(fro); u=np.linspace(0,1,n+1); X,Y=np.meshgrid(u,u); z=sum(r.normal()*np.sin(2*np.pi*(a*X+b*Y)+r.random()*6.3)/(1+math.hypot(a,b))**.8 for a in range(-7,8) for b in range(0,8)); z=(z-z.min())/(z.max()-z.min()); i=np.arange((n+1)**2).reshape(n+1,n+1); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); P=np.stack([X*TS-TS/2,Y*TS-TS/2,z*h],-1); r2=r.random((n+1,n+1,1)); r2[-1]=r2[0]; r2[:,-1]=r2[:,0]; c=(c0+(c1-c0)*(z[...,None]*.6+r2*.4)); ob('grund',namt('grund',P.reshape(-1,3),f,c.reshape(-1,3),[])); return lambda x,y:h*z[int((y/TS+.5)%1*n),int((x/TS+.5)%1*n)]
def runt(me,x,y,z,rot,s,TS,m=.45):
    for i in(-1,0,1):
        for j in(-1,0,1):
            a,b=x+i*TS,y+j*TS
            if abs(a)<TS/2+m and abs(b)<TS/2+m: ob('r',me,(a,b,z),rot,s)
def norm(h,st):                       # höjdbild → normalbild, periodisk
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*st; n=np.stack([-gx,gy,np.ones_like(h)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)*.5+.5
def som(a,k=.16):                     # tona ihop kanterna så att rutan går att upprepa
    for ax in(0,1):
        a=np.moveaxis(a,ax,0); n=len(a); q=int(n*k); w=np.linspace(0,1,q).reshape(-1,*[1]*(a.ndim-1)); w=w*w*(3-2*w); ut_=a[:n-q].copy(); ut_[:q]=a[:q]*w+a[n-q:]*(1-w); a=np.moveaxis(ut_,0,ax)
    return a
bit('def vaxt(','lm=lovmat(')
if LAG in('texturer','kvistar'):
    from PIL import Image
    dm_=ny('d'); TS=1.6; AO=.05; PX=1024
    # tallbarr med kottar och lite mossa
    if LAG=='texturer':
     hz_=grund(TS,lin('#2a1d12'),lin('#5c4129'),.03,fro=1); B=[vaxt(f'b{k}',barrmatta,80+k,dm_) for k in range(4)]; kt=vaxt('kt',kotte,9,dm_); R=np.random.default_rng(2)
     def mossa(q,n=900,L=.02,cs=('#5c7430','#74893a','#465c26','#8a9a4a')): p=np.stack([R.normal(size=n)*.09,R.normal(size=n)*.09,.0*R.random(n)],1); p[:,2]=.022*np.exp(-(p[:,0]**2+p[:,1]**2)/.012); q.blad(p,nrm(R.normal(size=(n,3))*[.8,.8,.3]+[0,0,.8]),L,.004,var(lin(cs[int(R.integers(4))]),n,.3),np.array([0,0,-1.]),.9)
     MO=[vaxt(f'm{k}',mossa,90+k,dm_) for k in range(5)]
     for _ in range(84): x,y=R.uniform(-TS/2,TS/2,2); runt(B[R.integers(4)],x,y,hz_(x,y),(0,0,R.random()*6.3),.8+.5*R.random(),TS)
     for _ in range(7): x,y=R.uniform(-TS/2,TS/2,2); runt(kt,x,y,hz_(x,y)+.018,(1.4,0,R.random()*6.3),.9+.4*R.random(),TS)
     for _ in range(6): x,y=R.uniform(-TS/2,TS/2,2); runt(MO[R.integers(5)],x,y,hz_(x,y),(0,0,R.random()*6.3),.6+.6*R.random(),TS)
     spara(rit('barr',0,0,TS,TS,'farg')[...,:3],'ga_barr',q=80); spara(rit('barr',0,0,TS,TS,'yta')[...,:3],'ga_barrn',False,q=80); rensa()
     hz_=grund(TS,lin('#2c3216'),lin('#566428'),.06,fro=3)
     for _ in range(330): x,y=R.uniform(-TS/2,TS/2,2); runt(MO[R.integers(5)],x,y,hz_(x,y),(0,0,R.random()*6.3),.6+.8*R.random(),TS)
     for _ in range(14): x,y=R.uniform(-TS/2,TS/2,2); runt(B[R.integers(4)],x,y,hz_(x,y)+.03,(0,0,R.random()*6.3),.7+.5*R.random(),TS)
     spara(rit('mossa',0,0,TS,TS,'farg')[...,:3],'ga_mossa',q=80); spara(rit('mossa',0,0,TS,TS,'yta')[...,:3],'ga_mossan',False,q=80); rensa()
     # bark: grå struktur som färgas av stammens egen färg
     for sort,w in(('tall',1.3),('gran',1.0),('bjork',1.0)):
         m=bark('bk'+sort,sort); N,L,b=nod(m); o=N['Material Output']; me=namt('pl',[(-1,0,-2),(1,0,-2),(1,0,2),(-1,0,2)],[(0,1,2,3)],np.ones((4,3)),[m]); ob('pl',me); bu=[n for n in N if n.type=='BUMP'][0]; hj=bu.inputs['Height'].links[0].from_socket
         PX=1200 if sort=='tall' else 1000; fs=[n for n in N if n.type=='MAP_RANGE'][-1].outputs[0] if sort!='bjork' else b.inputs['Base Color'].links[0].from_socket
         e=N.new('ShaderNodeEmission'); L.new(e.outputs[0],o.inputs[0]); L.new(fs,e.inputs[0]); a=rit('bark'+sort,0,0,w*1.19,w*2*1.19,'eget',False)[...,:3]; L.new(hj,e.inputs[0]); h=rit('barkh'+sort,0,0,w*1.19,w*2*1.19,'eget',False)[...,0]; a,h=som(a),som(h); 
         if sort!='bjork': a=a/1.25
         f=lambda im,s=(512,1024):np.stack([np.asarray(Image.fromarray(im[...,k].astype('f')).resize(s,Image.LANCZOS)) for k in range(im.shape[-1])],-1); h=f(h[...,None])[...,0]; spara(f(a),'ga_bark_'+sort,True,82); spara(norm(h,3.2 if sort!='bjork' else 1.2),'ga_bark_'+sort+'n',False,82); rensa()
    # kvistar: tall, gran, björk, al. Varje ruta: kvisten går från mitten av nederkanten och uppåt
    PX=512; AO=.12; SPP=24; rut=[]
    def tallkvist(q): m=q; b=lin('#b87245'); u=np.linspace(0,1,6)[:,None]; m.ror(np.array([0,0,0])+u*np.array([0,0,.62])+np.array([.03,0,0])*np.sin(u*3),np.linspace(.012,.005,6),b*.55,4); cs=np.array([lin('#3f5a30'),lin('#506b38'),lin('#5f7a40'),lin('#37502c')]); k=9; g=np.stack([rng.normal(size=k)*.10,rng.normal(size=k)*.10,.16+.50*np.linspace(0,1,k)],1); [m.ror(np.array([[0,0,max(0,p[2]-.12)],p*[.5,.5,1]-[0,0,.05],p]),[.006,.005,.004],b*.5,3) for p in g]; tofs(m,g,cs,np.array([0,0,-.2]),62,.17,.45,.011)
    def grankvist(q):                 # sedd uppifrån: huvudgren med sidokvistar
        g1,g2,g3=lin('#33502b'),lin('#4b6a35'),lin('#6d8744'); br=lin('#5d4a3c'); q.ror([[0,0,0],[.01,0,.5],[0,0,.98]],[.014,.010,.004],br*.7,5); P=[np.array([[0,0,0],[0,0,.98]])]
        for k in range(26): z=.05+.86*k/26; sg=1 if k%2 else -1; l=.40*math.sin(math.pi*min(1,z*.72+.22))*(.85+.3*rng.random()); e=np.array([sg*l*.86,rng.normal()*.05,z+l*.55]); P.append(np.array([[0,0,z],e])); q.ror(np.array([[0,0,z],(e+[0,0,z])/2,e]),[.005,.004,.002],br*.6,3); [P.append(np.array([[0,0,z]+(e-[0,0,z])*t,[0,0,z]+(e-[0,0,z])*t+np.array([s2*l*.22,0,l*.24])])) for t in(.35,.6,.8) for s2 in(-1,1)]
        for a,b in P: n=int(np.linalg.norm(b-a)*260)+6; w=rng.random(n); p=a+(b-a)*w[:,None]; ax=nrm((b-a)[None]); d=nrm(ax*.75+rng.normal(size=(n,3))*[.75,.55,.45]); t=np.clip(p[:,2],0,1); c=g1+(g2-g1)*t[:,None]; ny_=(w>.75)&(rng.random(n)<.4); c[ny_]=g3; q.blad(p,d,.042+.016*rng.random(n),.0065,np.clip(c*(1+.18*rng.normal(size=(n,1))),.002,1),np.array([0,1,.4]),.5)
    def lovkvist(q,cs,L,w,n,br='#4a3d36'):
        cs=np.array([lin(c) for c in cs]); q.ror([[0,0,0],[.02,0,.45],[-.01,0,.95]],[.009,.006,.002],lin(br),4)
        for k in range(12):
            z=.06+.80*k/12; sg=1 if k%2 else -1; l=(.34-.16*z)*(.8+.4*rng.random()); a=np.array([.0,0,z]); b=a+np.array([sg*l*.8,rng.normal()*.08,l*.62]); q.ror(np.array([a,(a+b)/2+[0,0,-.01],b]),[.004,.003,.0015],lin(br),3); m=n; t=.15+.85*rng.random(m); p=a+(b-a)*t[:,None]+rng.normal(size=(m,3))*.022; d=nrm(rng.normal(size=(m,3))*[.8,.4,.6]+[sg*.5,0,.45]); q.blad(p,d,L*(.7+.6*rng.random(m)),w,np.clip(cs[rng.integers(0,len(cs),m)]*(1+.2*rng.normal(size=(m,1))),.002,1),np.array([0,1,.4]),.5)
        m=n*2; p=np.stack([rng.normal(size=m)*.02,rng.normal(size=m)*.02,.25+.72*rng.random(m)],1); q.blad(p,nrm(rng.normal(size=(m,3))*[.9,.4,.6]+[0,0,.5]),L*(.7+.5*rng.random(m)),w,np.clip(cs[rng.integers(0,len(cs),m)]*(1+.2*rng.normal(size=(m,1))),.002,1),np.array([0,1,.4]),.5)
    for k,(fn,fr) in enumerate(((tallkvist,3),(grankvist,4),(lambda q:lovkvist(q,['#6f8f3c','#83a047','#5d7d35','#94ac55'],.046,.034,30),5),(lambda q:lovkvist(q,['#46652f','#54743a','#3a5728','#66823f'],.064,.054,20),6))):
        ob('kv',vaxt('kv',fn,fr,dm_)); hj=[.98,1.08,1.08,1.08][k]; a=rit(f'kvist{k}',0,hj/2-.03,hj,hj,'farg',False,True); al=a[...,3:]; rgb=a[...,:3]/np.maximum(al,.02)
        rgb=np.where(al>.05,rgb,rgb[al[...,0]>.5].mean(0)); rut.append(np.concatenate([rgb,al],-1)); rensa()
    spara(np.concatenate([np.concatenate(rut[:2],1),np.concatenate(rut[2:],1)],0),'ga_kvist',q=86); print('KLART texturer')

def glb(obs,namn,**k):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]
    bpy.ops.export_scene.gltf(filepath=f'{UTG}/{namn}.glb',use_selection=True,export_format='GLB',export_yup=True,export_animations=False,export_tangents=False,**k)
def natet(namn,P,F_,Nn,UV,Cc,mat):    # ett nät med ytriktning, bildplats och färg
    me=bpy.data.meshes.new(namn); F_=np.asarray(F_,'i'); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.asarray(P,'f').ravel()); me.loops.add(F_.size); me.loops.foreach_set('vertex_index',F_.ravel()); me.polygons.add(len(F_)); me.polygons.foreach_set('loop_start',np.arange(0,F_.size,F_.shape[1],dtype='i')); me.update(); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',np.asarray(UV,'f')[F_.ravel()].ravel()); a=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(Cc,0,1),np.ones((len(P),1))],1).astype('f').ravel()); me.color_attributes.active_color=a; me.materials.append(mat); me.normals_split_custom_set_from_vertices(np.asarray(Nn,'f')); me.update(); o=bpy.data.objects.new(namn,me); COL.objects.link(o); return o
if LAG=='trad':
    class Nara(M):                    # samma slumptal som trad.py, men sparar grenarnas läge i stället för varje barr
        def __init__(s): super().__init__(); s.st=[]; s.gr=[]; s.kv=[]; s.bl=[]
        def ror(s,pts,rad,col,sid=7,bark=.09):
            n0=len(s.v); super().ror(pts,rad,col,sid,bark); s.v=s.v[:n0]; s.f=s.f[:n0]; s.c=s.c[:n0]; s.n=s.n[:n0]; pts=np.asarray(pts,float); rad=np.asarray(rad,float); col=np.asarray(col,float); col=np.tile(col,(len(pts),1)) if col.ndim==1 else col
            (s.st if sid>=8 else s.gr if sid>3 else s.kv).append((pts,rad,col))
        def blad(s,p,d,L,w,C,center,mix=.6): super().blad(p,d,L,w,C,center,mix); s.v.pop(); s.f.pop(); s.c.pop(); s.n.pop(); s.bl.append((p,d,np.asarray(center,float)))
    m1=ny('stam'); m2=ny('kvist')
    TT=dict((a,(b,c,d)) for a,b,c,d in eval(_s[_s.index("T=[('gran1'")+2:_s.index('def scen()')],globals()))
    def ringar(pts,rad,col,sid,vlang,uvarv=1):
        T_=nrm(np.gradient(pts,axis=0)); U=nrm(np.cross(T_,np.array([.31,.95,.05]))); V=np.cross(T_,U); th=np.linspace(0,2*np.pi,sid+1); nn=np.cos(th)[None,:,None]*U[:,None]+np.sin(th)[None,:,None]*V[:,None]; P=pts[:,None]+rad[:,None,None]*nn; s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))])/vlang; UV=np.stack([np.broadcast_to(th/6.2832*uvarv,P.shape[:2]),np.broadcast_to(s[:,None],P.shape[:2])],-1); i=np.arange(P.shape[0]*P.shape[1]).reshape(P.shape[:2]); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); return P.reshape(-1,3),f,nn.reshape(-1,3),UV.reshape(-1,2),np.repeat(col,sid+1,0)
    ob_=[]
    for namn in('gran2','tall1','tall3','bjork1','al1'):
        fro,hojd,fn=TT[namn]; rng=np.random.default_rng(fro); q=Nara(); fn(q); art=namn[:-1]; A=[[],[],[],[],[]]; k0=0
        def lagg(P,f,N_,UV,C):
            global k0; A[0].append(P); A[1].append(f+k0); A[2].append(N_); A[3].append(UV); A[4].append(C); k0+=len(P)
        for pts,rad,col in q.st:       # stammen, tätare med ringar nertill
            n=26 if len(pts)>40 else len(pts); i=np.unique((np.linspace(0,1,n)**1.5*(len(pts)-1)).astype(int)); c=col[i]; c=np.ones_like(c)*np.array([.86,.84,.80]) if art=='bjork' else c/lin('#5e5148').max()*.42; P0=pts[i].copy(); r0=rad[i]*(.74 if art in("tall","gran") else .85)
            if P0[0,2]<0: P0[0,2]-=.6
            lagg(*ringar(P0,r0,np.clip(c,0,1),12 if len(q.st)==1 else 7,2.0*(1 if art!='al' else .5)))
        for pts,rad,col in (q.gr if art!='gran' else []): i=np.array([0,len(pts)//2,len(pts)-1]); lagg(*ringar(pts[i],rad[i]*[1.1,1,.6],np.clip(col[i]*1.1,0,1)*(.8 if art!='bjork' else 1),4 if art!='gran' else 3,1.2))
        so=natet(namn+'_stam',np.concatenate(A[0]),np.concatenate(A[1]),np.concatenate(A[2]),np.concatenate(A[3]),np.concatenate(A[4]),m1); A=[[],[],[],[],[]]; k0=0; r2=np.random.default_rng(1)
        ruta={'tall':(0,0),'gran':(1,0),'bjork':(0,1),'al':(1,1)}[art]; uvb=np.array([ruta[0]*.5,(1-ruta[1])*.5])   # v räknas nerifrån
        def kort(P,sida,b,C,mitt,vand):   # en remsa längs P (n,3) med bredden b
            n=len(P); t=np.linspace(0,1,n); L=P-sida*b/2; R_=P+sida*b/2; W_=np.stack([L,R_],1).reshape(-1,3); u=np.stack([np.zeros(n),np.ones(n)],1); u=1-u if vand else u; UV=np.stack([u,np.stack([t,t],1)],-1).reshape(-1,2)*.496+.002; UV=UV*[.5,.5]+uvb if False else (UV)*np.array([1,1])+uvb; i=np.arange(n)*2; f=np.stack([i[:-1],i[:-1]+1,i[1:]+1,i[1:]],-1); ut_=nrm((W_-mitt)*[1,1,.6]+[0,0,.35]); lagg(W_,f,ut_,UV,np.repeat(C[None],n*2,0))
        slump=lambda: np.clip(np.array([.5,.5,.5])*(1+.28*r2.normal())+r2.normal(size=3)*.03,.2,.95)
        if art=='tall':
            for pts,rad,col in q.kv:
                if len(pts)!=4 or rad[0]>.0125: continue
                a,b=pts[0],pts[-1]; d=b-a; l=np.linalg.norm(d); d/=l; mitt=np.array([0,0,a[2]-1.3]); s=nrm(np.cross(d,r2.normal(size=3))); s2=np.cross(d,s); h=l+.42; P=np.stack([a-d*.05,a-d*.05+d*h]); c=slump()
                kort(P,s,.86,c,mitt,r2.random()<.5); 
                if r2.random()<.55: kort(P,s2,.86,c,mitt,r2.random()<.5)
        elif art=='gran':
            for pts,rad,col in q.gr:
                L=np.linalg.norm(pts[-1]-pts[0]); an=nrm((pts[-1]-pts[0])*[1,1,0]); s=np.array([-an[1],an[0],0]); i=np.linspace(0,len(pts)-1,3).astype(int); P=pts[i].copy(); P[-1]+=(P[-1]-P[-2])*.12; mitt=np.array([0,0,pts[0,2]-1.2]); c=slump(); b=min(1.15,.45+.42*L)
                kort(P,nrm(s+np.array([0,0,.18*r2.normal()])),b,c,mitt,r2.random()<.5)
                P2=P-np.array([0,0,.10])*np.linspace(0,1,3)[:,None]; kort(P2,nrm(s*.25+np.array([0,0,1.])),b*.62,c*.85,mitt,r2.random()<.5)
                if L>1.1: P3=P-np.array([0,0,.13]); kort(P3[:2]*1.0,nrm(s-np.array([0,0,.5])),b*.9,c*.75,mitt,False)
        else:
            for p,d,cen in q.bl:
                kl={'bjork':17,'al':17}[art]*3; nt=len(p)//kl; p=p[:nt*kl].reshape(nt,kl,3); a=p[:,:9].mean(1); b=p[:,-9:].mean(1)
                for j in range(nt):
                    dd=b[j]-a[j]; l=np.linalg.norm(dd)+1e-6; dd/=l; s=nrm(np.cross(dd,r2.normal(size=3))); h=max(.42,l*1.35+.12); P=np.stack([a[j]-dd*.1,a[j]-dd*.1+dd*h]); kort(P,s,h*(.80 if art=='bjork' else .95),slump(),cen,r2.random()<.5)
        ko=natet(namn+'_kvist',np.concatenate(A[0]),np.concatenate(A[1]),np.concatenate(A[2]),np.concatenate(A[3]),np.concatenate(A[4]),m2); print(namn,'stam',len(so.data.polygons)*2,'kvist',len(ko.data.polygons)*2,'tri'); ob_+=[so,ko]
    glb(ob_,'nara',export_vertex_color='ACTIVE',export_all_vertex_colors=False); print('KLART trad')
if LAG=='prylar':
    S_=S_.replace("for _ in range(26000):","for _ in range(0):"); 
    exec(compile(S_[S_.index('# ---------- mark\n'):S_.index('def vaxt(')],'mark','exec'),globals()); exec(compile(S_[S_.index('from importlib'):S_.index('def ledig')],'st','exec'),globals()); TA=Vector((2.35,5.7,0)); TB=Vector((3.7,2.5,0))
    bit('# ---------- presenning','# ---------- kompisen\n'); exec(compile(S_[S_.index('# packning: s'):S_.index('# ---------- båten')],'pack','exec'),globals())
    print(sorted({o.name.split('.')[0] for o in bpy.data.objects}))
    G={'brasa':(('ring','ved','kol','panna'),(FIRE.x,FIRE.y)),'stock':(('stock',),(1.55,1.85)),'pack':(('sack','rulle','sp'),(2.6,4.1)),'tarp':(('tarp','lina','hangmatta','sovsack'),(3.0,4.1))}
    alla=[]; FA={}
    for o in list(bpy.data.objects):
        b=o.name.split('.')[0]
        if b=='mark' or o.type!='MESH': continue
        g=next((k for k,(n,_) in G.items() if any(b==x or (x=='sack' and b.startswith('säck')) or (x=='sp' and b.startswith('sp')) for x in n)),None)
        if b in('kasa',): g='stock'
        if g is None: print('okänd',o.name); g='pack'
        o['g']=g
        if g=='tarp': continue
        n=len(o.data.polygons); mal={'ring':700,'ved':420,'kol':800,'panna':2600,'stock':2400,'säck':2600,'sack':2600,'kasa':900,'rulle':300}.get(b,400)
        o.data=o.data.copy(); lk=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',lk); al_=o.data.attributes.new('lok','FLOAT_VECTOR','POINT'); al_.data.foreach_set('vector',lk); tri=sum(len(p.vertices)-2 for p in o.data.polygons)
        if tri>mal: d=o.modifiers.new('d','DECIMATE'); d.ratio=mal/tri; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
        a=o.data.attributes.new('grp','INT','FACE'); a.data.foreach_set('value',np.full(len(o.data.polygons),list(G).index(g)+ (10 if b=='stock' and o.location.x<0 else 0) + (10 if b=='kasa' else 0),'i')); alla.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in alla]; bpy.context.view_layer.objects.active=alla[0]; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.join(); H=bpy.context.object; H.name='hart'
    for u in list(H.data.uv_layers): H.data.uv_layers.remove(u)
    H.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0015); bpy.ops.object.mode_set(mode='OBJECT'); print('hart',len(H.data.polygons))
    for m in {s.material for s in H.material_slots}:
        N,L=m.node_tree.nodes,m.node_tree.links; at=N.new('ShaderNodeAttribute'); at.attribute_name='lok'
        for l in list(L):
            if l.from_node.type=='TEX_COORD' and l.from_socket.name=='Object': t=l.to_socket; L.new(at.outputs['Vector'],t)
    [o.hide_set(False) for o in bpy.data.objects]; STR=2048; B={}
    for m in {s.material for s in H.material_slots}: m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=0
    sc.render.engine='CYCLES'; sc.cycles.use_denoising=False; sc.render.bake.margin=6; w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.35
    for o in bpy.data.objects: o.hide_render=o.get('g')=='tarp'
    for typ,sp in(('DIFFUSE',2),('AO',20),('EMIT',2),('NORMAL',4)):
        im=bpy.data.images.new('b'+typ,STR,STR,float_buffer=True); im.colorspace_settings.name='Non-Color'
        for s in H.material_slots: N=s.material.node_tree.nodes; t=N.get('BAKA') or N.new('ShaderNodeTexImage'); t.name='BAKA'; t.image=im; N.active=t; t.select=True
        sc.cycles.samples=sp; bpy.ops.object.select_all(action='DESELECT'); H.select_set(True); bpy.context.view_layer.objects.active=H
        bpy.ops.object.bake(type=typ,**({'pass_filter':{'COLOR'}} if typ=='DIFFUSE' else {})); B[typ]=np.array(im.pixels[:],'f').reshape(STR,STR,4)[::-1,:,:3]; print('bakat',typ,B[typ].mean(),B[typ].max(),flush=True)
    spara(B['DIFFUSE']*(.25+.75*np.clip(B['AO'],0,1)),'ga_prylar',q=86); e=np.clip(B['EMIT']/6,0,1); spara(e[::2,::2],'ga_glod',q=80); spara(B['NORMAL'][::2,::2],'ga_prylarn',False,q=86)
    mh=ny('hart'); grp=np.zeros(len(H.data.polygons),'i'); H.data.attributes['grp'].data.foreach_get('value',grp); H.data.materials.clear(); H.data.materials.append(mh); H.data.polygons.foreach_set('material_index',np.zeros(len(grp),'i')); ut=[]
    import bmesh
    def dela(v,namn,ank):
        me=H.data.copy(); bm=bmesh.new(); bm.from_mesh(me); l=bm.faces.layers.int['grp']; bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[l]!=v],context='FACES'); bm.to_mesh(me); bm.free(); o=ob(namn,me); fast(o,ank)
    def fast(o,ank):                   # origo på marken under gruppen, sjön åt +Z i appen
        ax,ay=ank; o.data.transform(o.matrix_basis); o.matrix_basis=Matrix(); o.data.transform(Matrix.Translation((-ax,-ay,-z1(ax,ay)))); o.data.transform(Matrix.Rotation(math.pi,4,'Z')); o.location=(-(ax-FIRE.x),-((ay-FIRE.y)+1.4),0); ut.append(o)
    dela(0,'brasa',G['brasa'][1]); dela(1,'stock',G['stock'][1]); dela(11,'stock2',(-1.5,3.15)); dela(2,'pack',G['pack'][1])
    for namn in('tarp','lina','hangmatta','sovsack'):
        L_=[o for o in bpy.data.objects if o.get('g')=='tarp' and o.name.split('.')[0]==namn]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L_]; bpy.context.view_layer.objects.active=L_[0]
        if len(L_)>1: bpy.ops.object.join()
        o=bpy.context.object; o.data.materials.clear(); o.data.materials.append(ny('t_'+namn)); fast(o,G['tarp'][1])
        if namn!='lina': tri=len(o.data.polygons)*2; d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,3200/tri)
    glb(ut,'prylar',export_apply=True); tz=[z1(TA.x,TA.y),z1(TB.x,TB.y)]; json.dump({'VS':[-(-1.5-FIRE.x),3.15-FIRE.y+1.4],'TA':[-(TA.x-FIRE.x),TA.y-FIRE.y+1.4],'TB':[-(TB.x-FIRE.x),TB.y-FIRE.y+1.4],'KS':[-(1.55-FIRE.x),1.85-FIRE.y+1.4],'z':[z1(1.55,1.85),FIRE.z]},open(UTG+'/lage.json','w')); print(open(UTG+'/lage.json').read()); print('KLART prylar')

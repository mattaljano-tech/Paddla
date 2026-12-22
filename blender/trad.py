# Bygger gran, tall, björk och al av barr och löv och ritar av dem som bilder: färg (med skugga i kronan) + ytriktning.
import bpy, numpy as np, sys, os
UT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/trad'; SKALA=float(os.environ.get('SKALA','1')); BARA=os.environ.get('BARA')
rng=None
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class M:
    def __init__(s): s.v=[];s.f=[];s.c=[];s.n=[];s.k=0
    def quads(s,P,C,N):   # P (m,4,3) C (m,3) N (m,3)
        m=len(P); s.v.append(P.reshape(-1,3)); s.f.append(np.arange(m*4).reshape(m,4)+s.k); s.k+=m*4; s.c.append(np.repeat(C,4,0)); s.n.append(np.repeat(N,4,0))
    def blad(s,p,d,L,w,C,center,mix=.6):   # smala blad från p i riktning d
        m=len(p); r=nrm(rng.normal(size=(m,3))); side=nrm(np.cross(d,r)); L=np.broadcast_to(L,(m,))[:,None]; w=np.broadcast_to(w,(m,))[:,None]
        P=np.stack([p-side*w*.35,p+side*w*.35,p+d*L*.6+side*w*.5,p+d*L-side*w*.1],1)
        n=nrm(np.cross(side,d)); n*=np.sign(n[:,1:2]*-1+1e-6); out=nrm((p-center)*np.array([1,1,.55])+np.array([0,0,.25])); s.quads(P,C,nrm(n*(1-mix)+out*mix))
    def ror(s,pts,rad,col,sid=7,bark=.09):
        pts=np.asarray(pts,float); rad=np.asarray(rad,float); T=nrm(np.gradient(pts,axis=0)); a=np.array([.31,.95,.05]); U=nrm(np.cross(T,a)); V=np.cross(T,U); th=np.linspace(0,2*np.pi,sid+1)
        ring=pts[:,None]+rad[:,None,None]*(np.cos(th)[None,:,None]*U[:,None]+np.sin(th)[None,:,None]*V[:,None]); nn=nrm(ring-pts[:,None])
        P=np.stack([ring[:-1,:-1],ring[:-1,1:],ring[1:,1:],ring[1:,:-1]],2).reshape(-1,4,3); N=nrm((nn[:-1,:-1]+nn[1:,1:])).reshape(-1,3); col=np.asarray(col,float); c=np.repeat(col[:-1],sid,0) if col.ndim==2 else np.tile(col,(len(P),1)); c=c*(1+bark*rng.normal(size=(len(P),1))); bj=(c[:,2]>.4)&(rng.random(len(P))<.10+.45*(P[:,0,2]<1.6)); c[bj]=.03; s.quads(P,c,N)
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]); return c**2.2
def var(c,m,a=.2,hue=.08): return np.clip(c[None]*(1+a*rng.normal(size=(m,1)))*(1+hue*rng.normal(size=(m,3))),.001,1)
def stam(m,H,r0,cols,lut=.25,sid=14,n=60,z0=-.3):
    z=np.linspace(z0,H,n); b=rng.normal(size=4)*lut; x=b[0]*np.sin(z/H*2.2)+b[1]*np.sin(z/H*5)*.4; y=b[2]*np.sin(z/H*2.2+.7); r=r0*(1-np.clip(z,0,H)/H)**.8+.02; r[z<.6]*=1+.5*(1-z[z<.6].clip(0)/.6)**2
    P=np.stack([x,y,z],1); m.ror(P,r,cols(z/H),sid); return lambda h: np.array([np.interp(h,z,P[:,i]) for i in range(3)]).T
def gran(m,H=18,bredd=3.0,tathet=1):
    br=lin('#5d4a3c'); S=stam(m,H,.24,lambda t:np.repeat(br[None],len(t),0),.12); g1,g2,g3=lin('#33502b'),lin('#4b6a35'),lin('#6d8744')
    z=.7
    while z<H-.25:
        t=z/H; n=int(5+3*rng.random()+(2 if t<.8 else 0)); L0=bredd*(1-t)**.78*(.86+.14*np.sin(z*2.1))+.12; a0=rng.random()*6.28
        for i in range(n):
            a=a0+i*6.283/n+rng.normal()*.25; L=L0*(.72+.42*rng.random()); K=max(4,int(L*5)); u=np.linspace(0,1,K); fall=-.10-.34*(1-t)+rng.normal()*.06; r=u*L; dz=r*fall+.17*L*u**2.4*(1+.6*(1-t)); base=S(z+rng.normal()*.08)
            P=base+np.stack([np.cos(a)*r,np.sin(a)*r,dz],1); m.ror(P,.022*(1-u)*L**.5+.006,br*.7,4)
            # kvistar åt sidorna, längst in på mitten av grenen
            nt=int(L*15*tathet)+4; uu=rng.random(nt)**.8*.98+.02; pp=np.stack([np.interp(uu,u,P[:,k]) for k in range(3)],1); ax=nrm(np.gradient(P,axis=0)); axd=np.stack([np.interp(uu,u,ax[:,k]) for k in range(3)],1); sd=nrm(np.cross(axd,[0,0,1])); sg=np.where(rng.random(nt)<.5,-1,1)[:,None]
            tl=(.16+.42*L**.6*np.sin(np.pi*np.clip(uu*.82+.14,0,1)))*(.6+.6*rng.random(nt)); td=nrm(axd*.75+sd*sg*(.75+.3*rng.random((nt,1)))+np.array([0,0,-1])*(.12+.35*(1-t))*rng.random((nt,1)))
            q=9; w=np.tile(np.linspace(0,1,q),nt); pi=np.repeat(np.arange(nt),q); p=pp[pi]+td[pi]*(tl[pi]*w)[:,None]; p[:,2]-=.10*w**2*tl[pi]; e=np.repeat(np.arange(len(p)),3)
            dd=nrm(td[pi][e]*.8+rng.normal(size=(len(e),3))*.55+np.array([0,0,.12])); tip=(uu[pi][e]*.6+w[e]*.4); c=g1+(g2-g1)*np.clip(tip*1.2-.1,0,1)[:,None]; ny=(tip>.72)&(rng.random(len(e))<.35); c[ny]=g3; c=c*(1+.16*rng.normal(size=(len(e),1))); m.blad(p[e],dd,.085+.05*rng.random(len(e)),.022,np.clip(c,.002,1),np.array([0,0,z-.5]),.62)
        z+=(.24+.16*rng.random())*(1.15-.35*t)
    tp=S(np.linspace(H-.7,H,30)); e=np.repeat(np.arange(30),8); m.blad(tp[e],nrm(rng.normal(size=(240,3))*[.6,.6,.3]+[0,0,.7]),.12,.02,var(g2,240),np.array([0,0,H-1]))
def tofs(m,p,cs,center,n=46,L=.17,up=.35,w=.017):
    e=np.repeat(np.arange(len(p)),n); d=nrm(rng.normal(size=(len(e),3))+np.array([0,0,up])+nrm(p-center)[e]*.5); c=cs[rng.integers(0,len(cs),len(p))][e]*(1+.2*rng.normal(size=(len(e),1))); m.blad(p[e]+rng.normal(size=(len(e),3))*.045,d,L*(.7+.6*rng.random(len(e))),w,np.clip(c,.002,1),center,.68)
def tall(m,H=18,start=.5,vid=2.6,platt=.5,antal=30,lut=.35):
    a,b=lin('#5e5148'),lin('#b87245'); S=stam(m,H,.23,lambda t:a+(b-a)*np.clip((t-.32)/.18,0,1)[:,None]*(1+.0*t[:,None]),lut,16,90); cs=np.array([lin('#3f5a30'),lin('#506b38'),lin('#5f7a40'),lin('#37502c')])
    for i in range(antal):
        t=start+(1-start)*((i+.6*rng.random())/antal)**.85; z=t*H; s=(t-start)/(1-start); prof=np.sin(np.pi*np.clip(.16+.80*s,0,1))**.7; L=vid*prof*(.55+.6*rng.random())+.25; an=i*2.399+rng.normal()*.5; K=9; u=np.linspace(0,1,K); r=u*L; el=.12+.55*s+rng.normal()*.14; kn=np.cumsum(rng.normal(size=(K,3))*.045*L,0); P=S(z)+np.stack([np.cos(an)*r,np.sin(an)*r,r*el+.12*L*np.sin(u*3)],1)+kn; m.ror(P,(.05*(1-u)+.012)*(1.25-.5*s),b*.8,5)
        nt=int(9+L*11); uu=.30+.70*rng.random(nt)**.7; pp=np.stack([np.interp(uu,u,P[:,k]) for k in range(3)],1); d=nrm(np.stack([np.cos(an+rng.normal(size=nt)*1.0),np.sin(an+rng.normal(size=nt)*1.0),.25+.35*rng.random(nt)],1)); ll=(.25+.6*rng.random(nt))*(.55+.35*L**.5)
        for j in range(nt):
            q=np.linspace(0,1,4)[:,None]; Q=pp[j]+d[j]*ll[j]*q+np.array([0,0,.10])*q**2; m.ror(Q,[.012,.009,.007,.005],b*.55,3)
            k=int(5+5*ll[j]); g=pp[j]+d[j]*(ll[j]*(.35+.65*rng.random((k,1))))+rng.normal(size=(k,3))*np.array([.15,.15,.08])*(.6+ll[j]*.6); tofs(m,g,cs,np.array([0,0,z-.7*platt*2]))
    for z in np.linspace(start*.55,start*.98,6)*H:   # torra kvistar
        an=rng.random()*6.28; l=.3+.6*rng.random(); m.ror(S(z)+np.linspace(0,1,4)[:,None]*np.array([np.cos(an)*l,np.sin(an)*l,-.1*l]),[.018,.014,.01,.004],a*.8,3)
def lovtrad(m,H,vid,start,barkf,cs,blad=.075,bw=.055,n=60,hang=.5,lut=.35,r0=.15,stammar=1,klump=17):
    for st in range(stammar):
        off=np.array([rng.normal()*.35,rng.normal()*.35,0])*(stammar>1); h=H*(1 if st==0 else .7+.25*rng.random()); lean=(rng.normal(size=2)*.16*(stammar>1)); S0=stam(M() if False else m,h,r0*(1 if stammar==1 else .6),barkf,lut,14,190) if stammar==1 else None
        if S0 is None:
            z=np.linspace(-.2,h,40); P=np.stack([off[0]+lean[0]*z+.1*np.sin(z),off[1]+lean[1]*z,z],1); m.ror(P,r0*.55*(1-np.clip(z,0,h)/h)**.8+.012,barkf(z/h),8); S0=lambda q,P=P,z=z: np.array([np.interp(q,z,P[:,i]) for i in range(3)]).T
        for i in range(n//stammar):
            t=start+(1-start)*((i+rng.random())/(n//stammar)); z=t*h; s=(t-start)/(1-start); prof=np.sin(np.pi*np.clip(.20+.78*s,0,1))**.75; L=vid*prof*(.6+.5*rng.random())+.2; an=i*2.399+rng.normal()*.4; K=9; u=np.linspace(0,1,K); r=u*L; P=S0(z)+np.stack([np.cos(an)*r,np.sin(an)*r,r*(.95-.15*s)*(1-u*.55)],1)*[1,1,1]+np.cumsum(rng.normal(size=(K,3))*.03*L,0); m.ror(P,(.032*(1-u)+.006),lin('#4a3d36'),4)
            nt=int(7+L*9); uu=.22+.78*rng.random(nt)**.75; pp=np.stack([np.interp(uu,u,P[:,k]) for k in range(3)],1); an2=an+rng.normal(size=nt)*1.1; d=nrm(np.stack([np.cos(an2),np.sin(an2),.35-hang*rng.random(nt)],1)); ll=(.35+.75*rng.random(nt))*(.55+.4*L**.5)
            q=klump; w=np.tile(np.linspace(.1,1,q),nt); pi=np.repeat(np.arange(nt),q); p=pp[pi]+d[pi]*(ll[pi]*w)[:,None]; p[:,2]-=hang*.55*w**2*ll[pi]; p+=rng.normal(size=p.shape)*.06; e=np.repeat(np.arange(len(p)),3); dd=nrm(rng.normal(size=(len(e),3))+[0,0,-.55*hang]); c=cs[rng.integers(0,len(cs),len(p))][e]*(1+.2*rng.normal(size=(len(e),1))); m.blad(p[e]+rng.normal(size=(len(e),3))*.05,dd,blad*(.7+.6*rng.random(len(e))),bw,np.clip(c,.002,1),np.array([0,0,z-.8]),.6)
def bjork(m,H=16,vid=2.7):
    v,s=lin('#dcd8cf'),lin('#2e2a28')
    def bark(t): c=np.repeat(v[None],len(t),0); return c*(1-.35*np.clip((t-.6)/.4,0,1))[:,None]
    lovtrad(m,H,vid,.24,bark,np.array([lin('#6f8f3c'),lin('#83a047'),lin('#5d7d35'),lin('#94ac55')]),.075,.055,64,.95)
def al(m,H=8,vid=2.3): lovtrad(m,H,vid,.12,lambda t:np.repeat(lin('#4d443c')[None],len(t),0),np.array([lin('#46652f'),lin('#54743a'),lin('#3a5728'),lin('#66823f')]),.085,.072,66,.35,.2,.13,3)
T=[('gran1',11,18,lambda m:gran(m,17.5,3.2,1.35)),('gran2',12,18,lambda m:gran(m,17.3,2.5,1.5)),('tall1',21,18,lambda m:tall(m,16.3,.56,2.7)),('tall2',22,18,lambda m:tall(m,16.4,.45,2.5,.5,36)),
   ('tall3',25,18,lambda m:tall(m,15.8,.62,3.0,.3,26,.6)),('bjork1',31,16,lambda m:bjork(m,15.2,2.7)),('bjork2',33,16,lambda m:bjork(m,14.8,3.0)),('al1',41,9,lambda m:al(m,8.0,1.35))]
def scen():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(64*min(1,SKALA)); sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'; sc.cycles.max_bounces=1; sc.cycles.filter_width=1.2
    return sc
for namn,fro,hojd,fn in T:
    if BARA and namn not in BARA.split(','): continue
    rng=np.random.default_rng(fro); m=M(); fn(m); V=np.concatenate(m.v); F=np.concatenate(m.f); Cc=np.concatenate(m.c); N=np.concatenate(m.n); print(namn,len(F),'ytor','bredd',np.abs(V[:,0]).max().round(2),'höjd',V[:,2].max().round(2),flush=True)
    sc=scen(); me=bpy.data.meshes.new(namn); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype('f').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype='i')); me.update()
    for k,D in (('farg',Cc),('yta',N*.5+.5)): a=me.attributes.new(k,'FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',D.astype('f').ravel())
    ob=bpy.data.objects.new(namn,me); sc.collection.objects.link(ob); mt=bpy.data.materials.new('m'); mt.use_nodes=True; nt=mt.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission'); at=nt.nodes.new('ShaderNodeAttribute'); ao=nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=1.4; ao.samples=8; mx=nt.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.22; mr.inputs['To Max'].default_value=1.15
    nt.links.new(em.outputs[0],o.inputs[0]); me.materials.append(mt); cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; cam.location=(0,-60,hojd/2-.25); cam.rotation_euler=(np.pi/2,0,0); cd.ortho_scale=hojd; cd.clip_end=200; sc.render.resolution_x=int(512*SKALA); sc.render.resolution_y=int(1024*SKALA)
    at.attribute_name='farg'; nt.links.new(at.outputs['Vector'],mx.inputs[0]); nt.links.new(ao.outputs['AO'],mr.inputs[0]); nt.links.new(mr.outputs[0],mx.inputs['Scale']); nt.links.new(mx.outputs['Vector'],em.inputs[0]); sc.render.filepath=f'{UT}/{namn}_f.exr'; bpy.ops.render.render(write_still=True)
    at.attribute_name='yta'; nt.links.new(at.outputs['Vector'],em.inputs[0]); sc.cycles.samples=16; sc.render.filepath=f'{UT}/{namn}_n.exr'; bpy.ops.render.render(write_still=True)

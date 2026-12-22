# Lägret vid sjön, bilden bakom "Vid brasan". python3 scen.py <variant_tid> <båt> <bredd> <prover> [mask|stark]
#  variant: fram sida bakom regn (var solen går ner) · tid: morgon dag guld bla · båt: kajak sup kanot
import sys,os,math,json,time; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,H+'/../figur']
import bpy,numpy as np
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
from lib import *; from sdf import *
VAR,BAT,W,SAMP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); LAGE=sys.argv[5] if len(sys.argv)>5 else ''; MASK=LAGE=='mask'; vrt,tid=VAR.split('_'); UT='/tmp/lag'; T0=time.time()
reset(); sc=bpy.context.scene; COL=sc.collection; KAT={}
_s=open(H+'/../trad.py').read(); exec(_s[:_s.index("T=[('gran1'")].replace("UT=sys.argv","_UT=sys.argv").replace("import bpy, numpy as np, sys, os",""))
_m=open(H+'/../mark.py').read(); exec(_m[_m.index('def stra('):_m.index("T=[('vass'")])
class M2(M):                         # skiljer stam från barr
    def __init__(s): super().__init__(); s.t=[]; s.stam_=False
    def quads(s,P,C,N): super().quads(P,C,N); s.t.append(np.full(len(P),s.stam_))
    def ror(s,*a,**k): s.stam_=True; super().ror(*a,**k); s.stam_=False
def namt(n,V_,F_,Cc,mts,idx=None,smooth_=True,N_=None):
    me=bpy.data.meshes.new(n); F_=np.asarray(F_); me.vertices.add(len(V_)); me.vertices.foreach_set('co',np.asarray(V_,'f').ravel()); me.loops.add(F_.size); me.loops.foreach_set('vertex_index',F_.astype('i').ravel()); me.polygons.add(len(F_)); me.polygons.foreach_set('loop_start',np.arange(0,F_.size,F_.shape[1],dtype='i')); me.update()
    if Cc is not None: a=me.attributes.new('farg','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.asarray(Cc,'f').ravel())
    for m in mts: me.materials.append(m)
    if idx is not None: me.polygons.foreach_set('material_index',np.asarray(idx,'i'))
    me.polygons.foreach_set('use_smooth',np.full(len(F_),smooth_)); me.update(); return me
def ob(n,me,loc=(0,0,0),rot=(0,0,0),s=1): o=bpy.data.objects.new(n,me); COL.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(s,s,s) if np.isscalar(s) else s; return o
def nod(m): return m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']
def ny(n): m=bpy.data.materials.new(n); m.use_nodes=True; return m
# ---------- material
def lovmat(n,sken=.35,ruff=.6,kat='l'):
    m=ny(n); N,L,b=nod(m); a=N.new('ShaderNodeAttribute'); a.attribute_name='farg'; tr=N.new('ShaderNodeBsdfTranslucent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=sken; hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.80; hs.inputs['Value'].default_value=.92; L.new(a.outputs['Vector'],hs.inputs['Color']); L.new(hs.outputs[0],b.inputs['Base Color']); L.new(hs.outputs[0],tr.inputs[0]); b.inputs['Roughness'].default_value=ruff; o=N['Material Output']; L.new(b.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0]); KAT[n]=kat; return m
def bark(n,sort):                    # tallens plattor, granens fjäll, björkens näver
    m=ny(n); N,L,b=nod(m); a=N.new('ShaderNodeAttribute'); a.attribute_name='farg'; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'],mp.inputs[0]); b.inputs['Roughness'].default_value=.9
    if sort=='bjork':
        mp.inputs['Scale'].default_value=(2.2,2.2,13); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=5; L.new(mp.outputs[0],t.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[0].color=(.035,.03,.028,1); r.color_ramp.elements[1].position=.43; r.color_ramp.elements[1].color=(.62,.58,.52,1); L.new(t.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.4; bu.inputs['Distance'].default_value=.01; L.new(t.outputs['Fac'],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal']); return m
    mp.inputs['Scale'].default_value=(1,1,.30 if sort=='tall' else .7); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; nz.inputs['Detail'].default_value=7; L.new(mp.outputs[0],nz.inputs['Vector']); ad_=N.new('ShaderNodeVectorMath'); ad_.operation='ADD'; sk=N.new('ShaderNodeVectorMath'); sk.operation='SCALE'; sk.inputs['Scale'].default_value=.10; L.new(nz.outputs['Color'],sk.inputs[0]); L.new(mp.outputs[0],ad_.inputs[0]); L.new(sk.outputs[0],ad_.inputs[1])
    v=N.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=15 if sort=='tall' else 24; L.new(ad_.outputs[0],v.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs['From Max'].default_value=.16; L.new(v.outputs[0],r.inputs[0]); g=N.new('ShaderNodeMath'); g.operation='MULTIPLY_ADD'; L.new(r.outputs[0],g.inputs[0]); g.inputs[1].default_value=.75; L.new(nz.outputs['Fac'],g.inputs[2]); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=1; bu.inputs['Distance'].default_value=.035; L.new(g.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.35; mr.inputs['From Max'].default_value=1.45; mr.inputs['To Min'].default_value=.22; mr.inputs['To Max'].default_value=1.25; L.new(g.outputs[0],mr.inputs[0]); s=N.new('ShaderNodeVectorMath'); s.operation='SCALE'; L.new(a.outputs['Vector'],s.inputs[0]); L.new(mr.outputs[0],s.inputs['Scale']); L.new(s.outputs[0],b.inputs['Base Color']); return m
def sten_(n='granit',mossa=.5):
    m=ny(n); N,L,b=nod(m); tc=N.new('ShaderNodeNewGeometry'); P=tc.outputs['Position']; f=lambda s,d=6: (lambda t:(t.inputs['Scale'].__setattr__('default_value',s),t.inputs['Detail'].__setattr__('default_value',d),L.new(P,t.inputs['Vector']),t)[-1])(N.new('ShaderNodeTexNoise')); a,c,k=f(1.1),f(60,3),f(9)
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.36; e[0].color=(.075,.070,.066,1); e[1].position=.62; e[1].color=(.23,.205,.185,1); L.new(a.outputs['Fac'],r.inputs[0]); mk=N.new('ShaderNodeMixRGB'); mk.blend_type='OVERLAY'; mk.inputs[0].default_value=.75; L.new(r.outputs[0],mk.inputs[1]); L.new(c.outputs['Color'],mk.inputs[2]); bw=N.new('ShaderNodeHueSaturation'); bw.inputs['Saturation'].default_value=.35; L.new(mk.outputs[0],bw.inputs['Color'])
    lv=N.new('ShaderNodeMapRange'); lv.inputs['From Min'].default_value=.60; lv.inputs['From Max'].default_value=.66; L.new(k.outputs['Fac'],lv.inputs[0]); m1=N.new('ShaderNodeMixRGB'); m1.inputs[2].default_value=(.30,.31,.25,1); sv=N.new('ShaderNodeMath'); sv.operation='MULTIPLY'; sv.inputs[1].default_value=.55; L.new(lv.outputs[0],sv.inputs[0]); L.new(sv.outputs[0],m1.inputs[0]); L.new(bw.outputs[0],m1.inputs[1])
    sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Normal'],sp.inputs[0]); mo=N.new('ShaderNodeMapRange'); mo.inputs['From Min'].default_value=1.52-mossa*.55; mo.inputs['From Max'].default_value=1.66-mossa*.55; pl_=N.new('ShaderNodeMath'); pl_.operation='ADD'; L.new(sp.outputs[2],pl_.inputs[0]); L.new(a.outputs['Fac'],pl_.inputs[1]); L.new(pl_.outputs[0],mo.inputs[0]); m2=N.new('ShaderNodeMixRGB'); m2.inputs[2].default_value=(.045,.062,.016,1); L.new(mo.outputs[0],m2.inputs[0]); L.new(m1.outputs[0],m2.inputs[1]); L.new(m2.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.82
    # blött närmast vattnet
    z=N.new('ShaderNodeSeparateXYZ'); L.new(P,z.inputs[0]); wt=N.new('ShaderNodeMapRange'); wt.inputs['From Min'].default_value=-.30; wt.inputs['From Max'].default_value=-.14; wt.inputs['To Min'].default_value=.18; wt.inputs['To Max'].default_value=.82; L.new(z.outputs[2],wt.inputs[0]); L.new(wt.outputs[0],b.inputs['Roughness'])
    su_=N.new('ShaderNodeMath'); su_.operation='MULTIPLY_ADD'; L.new(k.outputs['Fac'],su_.inputs[0]); su_.inputs[1].default_value=1.; mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=.18; L.new(c.outputs['Fac'],mm.inputs[0]); L.new(mm.outputs[0],su_.inputs[2]); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=.05; L.new(su_.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal']); return m
def markmat():
    m=ny('mark'); N,L,b=nod(m); g=N.new('ShaderNodeNewGeometry'); P=g.outputs['Position']
    def f(s,d=7,t='ShaderNodeTexNoise'): t=N.new(t); t.inputs['Scale'].default_value=s; t.inputs['Detail'].default_value=d; L.new(P,t.inputs['Vector']); return t
    a,c,k=f(.55),f(26),f(150,3); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.30; e[0].color=(.030,.022,.014,1); e[1].position=.72; e[1].color=(.150,.098,.055,1); q=e.new(.52); q.color=(.080,.053,.030,1); L.new(c.outputs['Fac'],r.inputs[0]); mx=N.new('ShaderNodeMixRGB'); mx.blend_type='OVERLAY'; mx.inputs[0].default_value=.6; L.new(r.outputs[0],mx.inputs[1]); L.new(k.outputs['Fac'],mx.inputs[2])
    mo=N.new('ShaderNodeMapRange'); mo.inputs['From Min'].default_value=.50; mo.inputs['From Max'].default_value=.60; L.new(a.outputs['Fac'],mo.inputs[0]); mg=N.new('ShaderNodeMixRGB'); mg.inputs[1].default_value=(.030,.046,.012,1); mg.inputs[2].default_value=(.085,.105,.028,1); L.new(k.outputs['Fac'],mg.inputs[0]); at=N.new('ShaderNodeAttribute'); at.attribute_name='trampad'; iv=N.new('ShaderNodeMath'); iv.operation='MULTIPLY'; L.new(mo.outputs[0],iv.inputs[0]); L.new(at.outputs['Fac'],iv.inputs[1]); m2=N.new('ShaderNodeMixRGB'); L.new(iv.outputs[0],m2.inputs[0]); L.new(mx.outputs[0],m2.inputs[1]); L.new(mg.outputs[0],m2.inputs[2]); L.new(m2.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95
    s=N.new('ShaderNodeMath'); s.operation='MULTIPLY_ADD'; L.new(c.outputs['Fac'],s.inputs[0]); s.inputs[1].default_value=1.4; L.new(k.outputs['Fac'],s.inputs[2]); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.8; bu.inputs['Distance'].default_value=.03; L.new(s.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal']); return m
def tyg(n,farg,ruff=.8,kat='h',veck_=.3,sken=0):
    m=ny(n); N,L,b=nod(m); b.inputs['Base Color'].default_value=(*srgb(farg),1); b.inputs['Roughness'].default_value=ruff; t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=5; t.inputs['Detail'].default_value=3; bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=veck_; bu.inputs['Distance'].default_value=.04; L.new(t.outputs['Fac'],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    if sken: tr=N.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(*srgb(farg),1); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=sken; o=N['Material Output']; L.new(b.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
    if kat: KAT[n]=kat
    return m
# ---------- mark
rng=np.random.default_rng(12)
strand=lambda x:7.2+1.6*np.sin(x*.35+.6)+.8*np.sin(x*.9)
def nz2(x,y,f,s): return brus(np.stack([x,y,np.full_like(x,s)],-1).astype(F),f,s).astype(float)-.5
def hz(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float); b=.05+.02*y-np.maximum(0,y-strand(x)+2.2)*.32; b=b+nz2(x,y,.33,1.)*.55*np.clip((np.hypot(x+.2,y-2.2)-1.4)/2,.12,1)+nz2(x,y,1.1,4.)*.12*np.clip((np.hypot(x+.2,y-2.2)-1.2)/2,.2,1)+np.maximum(0,-y)*.05+(np.abs(x)>8)*(np.abs(x)-8)*.15; hall=np.clip((nz2(x,y,.42,9.)+np.clip((y-strand(x)+3.4)/3.,-.5,.5)*.55-.02)/.16,0,1); return b+hall*.10
def z1(x,y): return float(hz(np.array([x]),np.array([y]))[0])
nx,ny_=620,440; X=np.linspace(-13,17,nx); Y=np.linspace(-4.4,13.5,ny_); gx,gy=np.meshgrid(X,Y); gz=hz(gx.ravel(),gy.ravel()).reshape(gx.shape); hall=np.clip((nz2(gx.ravel(),gy.ravel(),.42,9.)+np.clip((gy.ravel()-strand(gx.ravel())+3.4)/3.,-.5,.5)*.55-.02)/.16,0,1).reshape(gx.shape)
Vv=np.stack([gx,gy,gz],-1).reshape(-1,3); i=np.arange(nx*ny_).reshape(ny_,nx); Ff=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); hf=hall.ravel()[Ff].mean(1)+.28*(rng.random(len(Ff))-.5); hf=np.where(gz.ravel()[Ff].mean(1)<-.02,1,hf)
me=namt('mark',Vv,Ff,None,[markmat(),sten_('hall',.42)],hf>.5); tr_=me.attributes.new('trampad','FLOAT','POINT'); tr_.data.foreach_set('value',np.clip((np.hypot(Vv[:,0]+.2,Vv[:,1]-2.0)-1.7)/1.6,0,1).astype('f')); ob('mark',me)
hall_at=lambda x,y: float(np.clip((nz2(np.array([x]),np.array([y]),.42,9.)[0]+np.clip((y-strand(x)+3.4)/3.,-.5,.5)*.55-.02)/.16,0,1))
# ---------- växter och småsaker på marken, riktig geometri
def vaxt(n,fn,fro,m):
    global rng; rng=np.random.default_rng(fro); q=M2(); fn(q); return namt(n,np.concatenate(q.v),np.concatenate(q.f),np.concatenate(q.c),[m])
def barrmatta(q):                     # nedfallna barr och kvistar
    n=420; p=np.stack([rng.normal(size=n)*.16,rng.normal(size=n)*.16,.004+.010*rng.random(n)],1); a=rng.random(n)*6.28; q.blad(p,nrm(np.stack([np.cos(a),np.sin(a),rng.normal(size=n)*.10],1)),.055,.0028,var(lin('#8a5a30'),n,.35),np.array([0,0,-1.]),.9)
    for _ in range(4): a=rng.random()*6.28; b=rng.normal(size=2)*.12; u=np.linspace(0,1,5)[:,None]; q.ror(np.concatenate([b+u*np.array([np.cos(a),np.sin(a)])*.16+rng.normal(size=(5,2))*.008,np.full((5,1),.010)],1),np.full(5,.0035),lin('#5a4636'),4)
def kotte(q):
    for k in range(70): z=k/70; a=k*2.4; r=.020*np.sin(np.pi*min(1,z*.8+.15)); d=nrm(np.array([[np.cos(a),np.sin(a),.35]])); q.blad(np.array([[r*np.cos(a)*.6,r*np.sin(a)*.6,z*.05]]),d,.016,.014,var(lin('#6d4f38'),1),np.zeros(3),.3)
lm=lovmat('ris',.35); vx={'ris':vaxt('ris',ris,5,lm),'ljung':vaxt('ljung',ljung,6,lm),'starr':vaxt('starr',lambda q:stra(q,150,.42,.16,np.array([lin('#6d7f3f'),lin('#8b9450'),lin('#a89c62')]),.0035,.8),4,lm),'barr':vaxt('barr',barrmatta,8,lovmat('barrmatta',.05,.8,None)),'kotte':vaxt('kotte',kotte,9,lovmat('kotte',.0,.8,None)),'vass':vaxt('vass',vass,3,lm)}
from importlib import import_module
sm=sten_('sten',.30); ss=[]
for k in range(5):
    fa=k*3.7+1
    def f(P,fa=fa):
        q=P*np.array([1,1.15,1.5],F); r=np.linalg.norm(q,axis=-1); d=q/np.maximum(r,1e-6)[...,None]; return (r-(.55+.42*brus(d*1.3+fa,1.,k)+.13*brus(d*3.1+fa,1.,k+3)+.04*brus(d*8+fa,1.,2)))*.6
    v,fc,_=nat(f,(-1.2,-1.1,-.9),(1.2,1.1,.9),.045); ss.append(namt(f'sten{k}',v,fc,None,[sm]))
rng=np.random.default_rng(21); FIRE=Vector((-.2,2.5,z1(-.2,2.5))); n_=0; SPARR=[(FIRE.x,FIRE.y,1.0),(1.55,1.75,.62),(-1.5,3.15,.75)]
def ledig(x,y,m=0): return all(math.hypot(x-a,y-b)>r+m for a,b,r in SPARR)
for _ in range(26000):
    x=rng.uniform(-7,12); y=rng.uniform(-3.2,9.5) if rng.random()<.6 else rng.uniform(-2.8,3.0); s0=strand(x)
    if y>s0-.75 or not ledig(x,y): continue
    h=hall_at(x,y); dc=math.hypot(x+.9,y+3.); 
    if dc<1.0: continue
    tq=np.clip(((x+.9)*.7+(y+3.)*5.3)/(.49+28.1),0,1); stig=math.hypot(x+.9-.7*tq,y+3.-5.3*tq)   # trampad stig fram till elden
    oppen=np.clip((stig-1.15)/1.3,0,1)*np.clip((math.hypot(x+.2,y-2.3)-1.9)/1.2,0,1)*(1 if math.hypot(x-1.2,y-2.0)>1.3 else 0)
    trampad=np.clip((math.hypot(x+.2,y-2.0)-1.5)/1.8,0,1); tt=brus(np.array([[x*.8,y*.8,3.]],F),1.,5)[0]; r=rng.random()
    if h>.35: 
        if r<.03: ob('s',ss[rng.integers(5)],(x,y,z1(x,y)),(0,0,rng.random()*6.3),.03+.06*rng.random()**2); n_+=1
        elif r<.10 and h<.7: ob('l',vx['ljung'],(x,y,z1(x,y)-.02),(0,0,rng.random()*6.3),.5+.4*rng.random())
        continue
    if r<.22*(.25+trampad): ob('b',vx['barr'],(x,y,z1(x,y)+.004),(0,0,rng.random()*6.3),.8+.6*rng.random())
    elif .22*1.25<r<.275+.42*oppen*np.clip((tt-.47)/.10,0,1): k='ris' if rng.random()<.62 else 'ljung' if rng.random()<.40 else 'starr'; ob('v',vx[k],(x,y,z1(x,y)-.015),(rng.normal()*.06,rng.normal()*.06,rng.random()*6.3),(.38+.42*rng.random()))
    elif r>.985: ob('k',vx['kotte'],(x,y,z1(x,y)+.018),(1.4,0,rng.random()*6.3),.9+.5*rng.random())
    elif r>.970: ob('s',ss[rng.integers(5)],(x,y,z1(x,y)),(0,0,rng.random()*6.3),.03+.07*rng.random()**2)
for x,y,s in((-3.7,6.3,.55),(-2.5,7.4,.42),(.35,8.0,.50),(3.9,7.6,.62),(5.6,6.8,.9),(-5.6,7.2,.8),(7.6,7.4,.7),(-.9,8.6,.30),(1.6,8.3,.26),(4.9,1.1,.40),(-3.6,.8,.34)): ob('S',ss[int(abs(x*7))%5],(x,y,z1(x,y)+s*.05),(0,0,x*3),s)
for k in range(46): x=rng.normal(7.6,1.4) if k%3 else rng.normal(-6.4,.9); ob('va',vx['vass'],(x,strand(x)+.4+rng.random()*1.6,-.42),(0,0,rng.random()*6.3),.62+.3*rng.random())
# ---------- vatten
bpy.ops.mesh.primitive_plane_add(size=9000,location=(0,0,-.32)); wat=bpy.context.object; wm=ny('vatten'); N,L,b=nod(wm); b.inputs['Base Color'].default_value=(.0035,.0085,.009,1); b.inputs['Roughness'].default_value=.035; b.inputs['IOR'].default_value=1.333; tc=N.new('ShaderNodeTexCoord'); hojd=None
for sx_,sy_,sc_,st in((1,2.6,.9,.55),(1,2.0,4.2,.18),(1,1.5,.16,1.3)):
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sx_,sy_,1); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc_; t.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],t.inputs['Vector']); q=N.new('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=st; L.new(t.outputs['Fac'],q.inputs[0]); 
    if hojd: L.new(hojd.outputs[0],q.inputs[2])
    else: q.inputs[2].default_value=0
    hojd=q
bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=1; bu.inputs['Distance'].default_value=.020; L.new(hojd.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal']); wat.data.materials.append(wm); KAT['vatten']='v'
# ---------- träd
bm_={'gran':bark('bark_gran','gran'),'tall':bark('bark_tall','tall'),'bjork':bark('bark_bjork','bjork'),'al':bark('bark_al','gran')}; barr=lovmat('barr',.40,.5); barr.node_tree.nodes['Hue/Saturation/Value'].inputs['Value'].default_value=1.7; lov=lovmat('lov',.45,.45)
def trad(n,fro,fn,bk,lv):
    global rng; rng=np.random.default_rng(fro); q=M2(); fn(q); return namt(n,np.concatenate(q.v),np.concatenate(q.f),np.concatenate(q.c),[lv,bk],np.concatenate(q.t))
snabb=LAGE=='stark'
T={'tallA':trad('tallA',21,lambda m:tall(m,17,.50,2.9),bm_['tall'],barr),'tallB':trad('tallB',25,lambda m:tall(m,10.5,.34,2.5,.4,30,.35),bm_['tall'],barr),'gran':trad('gran',11,lambda m:gran(m,13,2.5,1.2),bm_['gran'],barr),'bjork':trad('bjork',31,lambda m:bjork(m,9.5,2.1),bm_['bjork'],lov),'al':trad('al',41,lambda m:al(m,5.5,1.4),bm_['al'],lov)}
TA=Vector((2.35,5.7,0)); TB=Vector((3.7,2.5,0))
def stall(k,x,y,s=1,r=None,lut=(0,0)): return ob('trad_'+k,T[k],(x,y,z1(x,y)-.05),(lut[0],lut[1],r if r is not None else x*2.1+y),s)
for a in(('tallA',-3.05,2.9,.95),('tallA',TA.x,TA.y,.92),('tallA',TB.x,TB.y,1.0),('tallB',-1.75,7.15,.92),('tallB',.55,8.05,.74),('gran',-6.3,6.4,.95),('bjork',7.6,5.6,.95),('bjork',-4.4,5.7,.95),('bjork',5.0,7.0,.92),('al',3.4,8.2,.62),('al',-7.9,7.6,.9),('tallA',6.3,3.6,.9),('tallA',9.4,6.2,.95),('tallB',11.,4.2,1.),('gran',10.6,7.6,.8),('tallA',-6.6,2.6,.95),('gran',12.6,6.,1.),('bjork',7.,8.2,.8),('al',9.6,8.6,.8)): stall(*a)
# andra sidan sjön: riktiga träd på åsar
rf=np.random.default_rng(3); dm=ny('fjarrmark'); dm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.03,.012,1); KAT['fjarrmark']='f'
FJ={k:T[k].copy() for k in('tallA','gran','bjork')}; fb=lovmat('fjarrbarr',.22,.55); fl_=lov.copy(); fl_.name='fjarrlov'; KAT['fjarrbarr']=KAT['fjarrlov']='f'
for k,me in FJ.items(): me.materials[0]=fl_ if k=='bjork' else fb; me.materials[1]=bm_['gran']
def as_(y0,x0,x1,h,n,djup=130):
    X=np.linspace(x0,x1,140); hj=lambda x:h*(.30+.70*np.maximum(0,np.sin((x-x0)/(x1-x0)*np.pi))**.7*(.75+.5*(np.sin(x*.0061+y0)+np.sin(x*.017+2))*.5)); v=[];f=[]
    for a,x in enumerate(X): v+=[(x,y0,-.6),(x,y0+djup*.35,hj(x)*.6),(x,y0+djup,hj(x))]
    for a in range(len(X)-1):
        for q in(0,1): f.append((a*3+q,(a+1)*3+q,(a+1)*3+q+1,a*3+q+1))
    ob('as',namt('as',v,f,None,[dm]))
    for _ in range(n):
        x=rf.uniform(x0,x1); t=rf.random()**1.6; zz=(t/.35*.6 if t<.35 else .6+(t-.35)/.65*.4)*hj(x); r=rf.random(); k='gran' if r<.50 else 'tallA' if r<.86 or t>.12 else 'bjork'; ob('fj',FJ[k],(x,y0+4+t*djup,zz-.6),(0,0,rf.random()*6.3),rf.uniform(.85,1.45)*(1 if k!='tallA' else .85))
as_(330,-420,330,16,2300); as_(620,60,900,34,1500,200); as_(1250,-1500,700,58,1500,320); as_(260,330,620,9,500)
# ---------- presenning, hängmatta och linor
rep=tyg('rep','#c8642c',.7,'h',0); tarp=tyg('tarp','#5b6448',.62,'h',.25,.22); hm=tyg('hangmatta','#39474f',.78,'h',.4,.12)
def lina(P,r,m,n=6):
    q=M(); q.ror(np.asarray(P,float),np.full(len(P),r),lin('#ffffff'),n,0); o=ob('lina',namt('lina',np.concatenate(q.v),np.concatenate(q.f),None,[m])); return o
za,zb=z1(TA.x,TA.y),z1(TB.x,TB.y); u=(TB-TA).normalized(); L_=(TB-TA).length; sd=Vector((-u.y,u.x,0))
nas=lambda s:TA.lerp(TB,s/L_)
def duk(namn,m,NU,NV,fn):
    U,Vv=np.meshgrid(np.linspace(0,1,NU),np.linspace(-1,1,NV),indexing='ij'); P=fn(U.ravel(),Vv.ravel()); i=np.arange(NU*NV).reshape(NU,NV); f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); o=ob(namn,namt(namn,P,f,None,[m])); return o,P.reshape(NU,NV,3)
zr=max(za,zb)+2.55
def fd(U,V):                          # presenningen: spänd ås, sidorna hänger mellan fästena
    s=.18+U*(L_-.36); a=np.abs(V); br=1.75*(1-.05*np.sin(np.pi*U)); ut_=a*br*(1-.10*np.sin(np.pi*U)*a); ner=a*1.02+.10*np.sin(np.pi*np.clip(a,0,1))*(.6+.4*np.sin(np.pi*U))-.10*a*a*np.cos(2*np.pi*U)*.6; vk=.018*np.sin(U*31+V*4)*a**2+.012*np.sin(U*17-V*9)*a; P=np.array(TA[:])[None]+s[:,None]*np.array(u[:])+(np.sign(V)*ut_)[:,None]*np.array(sd[:]); P[:,2]=zr-.05*np.sin(np.pi*U)-ner+vk; return P
_,TP=duk('tarp',tarp,70,60,fd); lina([(TA.x,TA.y,zr+.02),tuple(TP[0,30]),tuple(TP[-1,30]),(TB.x,TB.y,zr+.02)],.004,rep)
for iu in(0,-1):
    for iv,sg in((0,-1),(-1,1)): p=Vector(TP[iu,iv]); q=p+sd*sg*1.05+u*(-.55 if iu==0 else .55); q.z=z1(q.x,q.y)+.05; lina([tuple(p),tuple(p.lerp(q,.5)-Vector((0,0,.015))),tuple(q)],.0028,rep); lina([tuple(q+Vector((0,0,-.12))),tuple(q+(q-p).normalized()*-.0+Vector((0,0,.10)))],.007,tyg('pinne2','#8d949a',.4,None,0))
def fh(U,V):                          # hängmattan: samlad i ändarna, djup bukt på mitten
    s=.46+U*(L_-.92); g=np.sin(np.pi*U)**.55; br=.60*g+.018; dj=1.02*(1-(2*U-1)**2)**.9; kant=.52*g; ve=(.035*np.sin(V*22+U*3)+.02*np.sin(V*37))*(1-g)**1.0+.010*np.sin(V*13+U*21)*g; P=np.array(TA[:])[None]+s[:,None]*np.array(u[:])+(np.sin(V*1.35)/np.sin(1.35)*br*.78)[:,None]*np.array(sd[:]); P[:,2]=max(za,zb)+1.68-dj+kant*np.abs(V)**2.1+ve; return P
_,HP=duk('hangmatta',hm,64,46,fh)
for tr,iu in((TA,0),(TB,-1)): p=HP[iu].mean(0); lina([(tr.x,tr.y,p[2]+.16),tuple(p)],.007,rep); 
# sovsäck i hängmattan
sov=tyg('sovsack','#a8552e',.6,'h',.6)
def fs(U,V): P=fh(.16+U*.62,V*.62); P[:,2]+=.055+.10*np.cos(V*1.5)*np.sin(np.pi*U)**.4+.016*np.sin(U*62)*np.cos(V*1.5); return P
duk('sovsack',sov,150,30,fs)
# ---------- brasa: stenring, ved, glöd, kaffepanna
rng=np.random.default_rng(4)
for k in range(12): a=k/12*6.283+rng.normal()*.05; s=rng.uniform(.17,.215); x,y=FIRE.x+math.cos(a)*.64,FIRE.y+math.sin(a)*.64; ob('ring',ss[k%5],(x,y,z1(x,y)+.035),(rng.normal()*.2,rng.normal()*.2,a),s)
ved=ny('ved'); N,L,b=nod(ved); tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sp.inputs[0]); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=14; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.18); L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],t.inputs['Vector']); t.inputs['Detail'].default_value=8; r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=(.05,.034,.022,1); r.color_ramp.elements[1].position=.7; r.color_ramp.elements[1].color=(.22,.15,.095,1); L.new(t.outputs['Fac'],r.inputs[0]); k_=N.new('ShaderNodeMapRange'); k_.inputs['From Min'].default_value=.16; k_.inputs['From Max'].default_value=.34; ad=N.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.12; L.new(t.outputs['Fac'],ad.inputs[0]); L.new(sp.outputs[2],ad.inputs[2]); L.new(ad.outputs[0],k_.inputs[0]); mx=N.new('ShaderNodeMixRGB'); mx.inputs[1].default_value=(.010,.009,.008,1); L.new(k_.outputs[0],mx.inputs[0]); L.new(r.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.88; bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.015; L.new(t.outputs['Fac'],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
gl=N.new('ShaderNodeMapRange'); gl.inputs['From Min'].default_value=.20; gl.inputs['From Max'].default_value=.05; gl.inputs['To Max'].default_value=5; L.new(ad.outputs[0],gl.inputs[0]); vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=38; L.new(tc.outputs['Object'],vo.inputs['Vector']); pw=N.new('ShaderNodeMath'); pw.operation='LESS_THAN'; pw.inputs[1].default_value=.34; L.new(vo.outputs['Distance'],pw.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(gl.outputs[0],mu.inputs[0]); L.new(pw.outputs[0],mu.inputs[1]); b.inputs['Emission Color'].default_value=(1,.20,.025,1); L.new(mu.outputs[0],b.inputs['Emission Strength'])
def vedtra(L_v,r,fro,m,klyvd=True):
    def f(P):
        d=np.hypot(P[...,0],P[...,1])-r*(1+.10*(brus(P*np.array([1,1,.25],F),26,fro)-.5)+.05*np.sin(3*np.arctan2(P[...,1],P[...,0])+fro)); 
        if klyvd: d=sx(d,P[...,1]*math.cos(fro)+P[...,0]*math.sin(fro)-r*.25,.006)
        return sx(d,np.abs(P[...,2]-L_v/2)-L_v/2,.008)
    v,fc,g_=nat(f,(-r*1.3,-r*1.3,-.02),(r*1.3,r*1.3,L_v+.02),r*.13); return namt('ved',v,fc,None,[m])
# veden står som en pyramid: foten ute i glöden, topparna lutade mot varandra
for k in range(9):
    a=k/9*6.283+rng.normal()*.10; d=Vector((math.cos(a),math.sin(a),0)); tv_=Vector((-d.y,d.x,0)); fot=FIRE+d*rng.uniform(.27,.33)+Vector((0,0,.035)); topp=FIRE+tv_*.040+d*.015+Vector((0,0,rng.uniform(.46,.54))); rk=(topp-fot).normalized(); ln=(topp-fot).length+rng.uniform(.03,.13); o=ob('ved',vedtra(ln,rng.uniform(.030,.044),k,ved)); o.location=fot; o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(rk)
kol=ny('kol'); N,L,b=nod(kol); g=N.new('ShaderNodeNewGeometry'); vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=30; L.new(g.outputs['Position'],vo.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.10; r.inputs['From Max'].default_value=.42; r.inputs['To Min'].default_value=0; r.inputs['To Max'].default_value=7; L.new(vo.outputs['Distance'],r.inputs[0]); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; L.new(g.outputs['Position'],t.inputs['Vector']); q=N.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value=.45; q.inputs['From Max'].default_value=.62; L.new(t.outputs['Fac'],q.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(r.outputs[0],mu.inputs[0]); L.new(q.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(1,.22,.03,1); b.inputs['Base Color'].default_value=(.05,.047,.044,1); bu=N.new('ShaderNodeBump'); bu.inputs['Distance'].default_value=.03; L.new(vo.outputs['Distance'],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
rr=np.linspace(0,.50,16); th=np.linspace(0,2*np.pi,49)[:-1]; v=[(FIRE.x+q*math.cos(a),FIRE.y+q*math.sin(a),FIRE.z+.012+.075*(1-(q/.50)**2)+.02*(rng.random()-.5)) for q in rr for a in th]; f=[(i*48+j,i*48+(j+1)%48,(i+1)*48+(j+1)%48,(i+1)*48+j) for i in range(15) for j in range(48)]; ob('kol',namt('kol',v,f,None,[kol]))
def form(namn,fn,lo,hi,h,m,loc=(0,0,0),rot=(0,0,0),s=1): v,fc,g_=nat(fn,lo,hi,h); return ob(namn,namt(namn,v,fc,None,[m]),loc,rot,s)
def met(n,c,r,me_=1): m=ny(n); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*srgb(c),1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=me_; return m
sot=met('sotig','#2a2623',.55,.6)
def panna(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; r=np.hypot(x,y); k=np.abs(sx(r-(.082-.022*np.clip(z/.17,0,1)),np.abs(z-.085)-.085,.012)); k=sx(r-(.084-.024*np.clip(z/.17,0,1)),np.abs(z-.085)-.085,.014); lock=ell(P,(0,0,.172),(.058,.058,.018)); kn=ell(P,(0,0,.196),(.012,.012,.012)); pip=rc(P,(.062,0,.075),(.125,0,.150),.017,.010); hd=np.hypot(np.abs(np.hypot(x,z-.150)-.105),y)-.0045; hd=np.maximum(hd,-(z-.165)); return su(su(su(su(k,lock,.006),kn,.004),pip,.010),hd,.003)
pa=FIRE.x+.52; pb=FIRE.y-.36; form('panna',panna,(-.13,-.10,-.02),(.15,.10,.28),.004,sot,(pa,pb,z1(pa,pb)+.115),(0,0,2.2),1.12)
# stockar att sitta på
brk=bark('stockbark','tall'); snitt=ny('snitt'); N,L,b=nod(snitt); tc=N.new('ShaderNodeTexCoord'); w_=N.new('ShaderNodeTexWave'); w_.wave_type='RINGS'; w_.rings_direction='Z'; w_.inputs['Scale'].default_value=14; w_.inputs['Distortion'].default_value=2.5; L.new(tc.outputs['Object'],w_.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.20,.125,.065,1); r.color_ramp.elements[1].color=(.42,.29,.165,1); L.new(w_.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.75
def stock(a,b_,r,fro):
    a,b_=Vector(a),Vector(b_); Ln=(b_-a).length
    def f(P): d=np.hypot(P[...,0],P[...,1])-r*(1+.10*(brus(P*np.array([1,1,.4],F),5,fro)-.5)); return sx(d,np.abs(P[...,2]-Ln/2)-Ln/2,.010)
    v,fc,g_=nat(f,(-r*1.2,-r*1.2,-.03),(r*1.2,r*1.2,Ln+.03),.02); nm=g_[fc].mean(1); me=namt('stock',v,fc,np.tile(np.array([[.115,.078,.052]]),(len(v),1)),[brk,snitt],np.abs(nm[:,2])>.8); o=ob('stock',me); o.location=a; o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference((b_-a).normalized()); return o
KS=Vector((1.55,1.85)); KR=math.atan2(FIRE.y-KS.y,FIRE.x-KS.x)   # kompisen, vänd mot elden
tv=Vector((-math.sin(KR),math.cos(KR))); 
for sg in(1,): p,q=KS-tv*.75*sg-Vector((.0,.0)),KS+tv*.85*sg; bak=Vector((math.cos(KR),math.sin(KR)))*-.03; stock((p.x+bak.x,p.y+bak.y,z1(p.x,p.y)+.15),(q.x+bak.x,q.y+bak.y,z1(q.x,q.y)+.15),.175,3)
VS=Vector((-1.50,3.15)); VR=math.atan2(FIRE.y-VS.y,FIRE.x-VS.x)   # hon sitter mittemot, vänd mot elden
VB=VS-Vector((math.cos(VR),math.sin(VR)))*.03; VT=Vector((-math.sin(VR),math.cos(VR))); p,q=VB-VT*.66,VB+VT*.74; stock((p.x,p.y,z1(p.x,p.y)+.15),(q.x,q.y,z1(q.x,q.y)+.15),.170,7)
# ---------- kompisen
def hamta(fil,till=None):
    with bpy.data.libraries.load(fil) as (a,b_): b_.objects=[n for n in a.objects if till is None or n in till]
    ut=[o for o in b_.objects if o]; [COL.objects.link(o) for o in ut if o.name not in COL.objects]
    for m in {s.material for o in ut for s in o.material_slots if s.material}:
        N,L=m.node_tree.nodes,m.node_tree.links; b=N.get('Principled BSDF')
        if not b or 'vc' in N: continue
        for o in ut:
            if o.type=='MESH' and 'Col' in o.data.color_attributes and m.name in[s.material.name for s in o.material_slots]:
                c=b.inputs['Base Color'].default_value[:]; a=N.new('ShaderNodeVertexColor'); a.name='vc'; a.layer_name='Col'; x=N.new('ShaderNodeVectorMath'); x.operation='MULTIPLY'; x.inputs[1].default_value=c[:3]; L.new(a.outputs[0],x.inputs[0]); mo=N.get('MONSTER'); mo and L.new(mo.outputs[0],x.inputs[1]); L.new(x.outputs[0],b.inputs['Base Color'])
                if m.name.startswith('hud'): b.inputs['Subsurface Weight'].default_value=.15; b.inputs['Subsurface Radius'].default_value=(.012,.005,.003)
                break
    return ut
TOMT=bool(os.environ.get('TOMT'))      # utan människor: de sitter där som levande figurer i appen
for fil,Pt,Rr in((('sitt_Mathias',KS,KR),('sitt_Vannen',VS,VR)) if not TOMT else ()):
    tom=bpy.data.objects.new(fil,None); COL.objects.link(tom)
    for o in hamta(f'{UT}/{fil}.blend'): o.parent=tom
    tom.location=(Pt.x,Pt.y,z1(Pt.x,Pt.y)+.012); tom.rotation_euler=(0,0,Rr+math.pi/2)
# packning: säckar, kåsa och yxa vid stocken
def pase(c,vrid,r,Lp,farg,fro=0,lut=0):
    R=(rotz(vrid)@rotx(lut)).astype(F); c0=np.array(c,F); fa=np.random.default_rng(fro).random(4)*6
    def f(P): q=(P-c0)@R; x,y,z=q[...,0],q[...,1],q[...,2]; t=x/(Lp/2); v=np.arctan2(z,y); pt=np.clip((t-.55)/.45,0,1)**1.4; rr=np.hypot(y/(1+.55*pt),z/(1-.86*pt+1e-3)); mot=np.clip(np.abs(t)*1.5-.45,0,1); w=.055*mot*np.sin(9*v+fa[0]+3*t)+.035*mot*np.sin(17*v+fa[1])+.07*(brus(q/r,2.1,fro)-.5)+.02*np.sin(5*v+x*24+fa[2]); return sx(sx(rr-r*(1+w),np.abs(x)-Lp/2,.01),ell(q,(0,0,0),(Lp*.62,r*1.75,r*1.42)),.05)
    e=Lp/2+r*1.2; m=met('sack'+farg,farg,.42,0); form('sack',f,c0-e,c0+e,.008,m); form('rulle',lambda P:(lambda q:sx(np.hypot(q[...,0]-(Lp/2+r*.02),q[...,2])-r*.155,np.abs(q[...,1])-r*1.38,.01))((P-c0)@R),c0-e*1.25,c0+e*1.25,.007,m); form('spänne',lambda P:(lambda q:box(q,(Lp/2+r*.02,0,r*.19),(.018,.028,.010),.004))((P-c0)@R),c0-e*1.2,c0+e*1.2,.004,met('spanne','#17191b',.6,0))
pase((2.55,3.75,z1(2.55,3.75)+.155),.7,.155,.52,'#d8762a',4); pase((2.95,4.25,z1(2.95,4.25)+.125),1.2,.125,.46,'#2f5f93',9); pase((2.35,4.45,z1(2.35,4.45)+.10),.2,.10,.42,'#4c6f4a',2)
# ---------- båten uppdragen på stranden
BP={'kajak':(.75,6.55,math.radians(-62),(.0,-.04)),'sup':(.75,6.55,math.radians(-62),(.0,-.02)),'kanot':(.65,6.35,math.radians(-62),(.02,-.05))}[BAT]
bt=bpy.data.objects.new('bat',None); COL.objects.link(bt)
if BAT!='ingen':
    for o in hamta(f'/tmp/fig/{BAT}.blend',[{'kajak':'Kajak','sup':'SUP','kanot':'Kanot'}[BAT]]): o.parent=bt
    d=Vector((math.sin(BP[2]),-math.cos(BP[2]))); a=[z1(BP[0]+d.x*q,BP[1]+d.y*q) for q in(-1.6,0,1.6)]; bt.location=(BP[0],BP[1],max(a[1],(a[0]+a[2])/2)+{'kajak':.075,'kanot':.10,'sup':.0}[BAT]); bt.rotation_euler=(math.atan2(a[0]-a[2],3.2)*1,BP[3][0],BP[2])
# ---------- himmel och ljus
SOL={'fram':10,'sida':-42,'sidah':58,'bakom':166,'regn':0}[vrt]+{'guld':0,'bla':0,'morgon':150,'dag':85}[tid]; HO={'guld':3.2,'bla':-3.2,'morgon':9.,'dag':38.}[tid]
w=bpy.data.worlds.new('himmel'); sc.world=w; w.use_nodes=True; nt=w.node_tree; N,L=nt.nodes,nt.links; bg=N['Background']; tc=N.new('ShaderNodeTexCoord')
def moln(skala,tr,f0,f1):              # molnslöjor på ett plan ovanför
    sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sp.inputs[0]); mx=N.new('ShaderNodeMath'); mx.operation='MAXIMUM'; mx.inputs[1].default_value=0; L.new(sp.outputs[2],mx.inputs[0]); ad=N.new('ShaderNodeMath'); ad.operation='ADD'; ad.inputs[1].default_value=.10; L.new(mx.outputs[0],ad.inputs[0]); cb=N.new('ShaderNodeCombineXYZ')
    for k in(0,1): d=N.new('ShaderNodeMath'); d.operation='DIVIDE'; L.new(sp.outputs[k],d.inputs[0]); L.new(ad.outputs[0],d.inputs[1]); L.new(d.outputs[0],cb.inputs[k])
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=tr; mp.inputs['Rotation'].default_value=(0,0,.5); L.new(cb.outputs[0],mp.inputs[0]); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=skala; t.inputs['Detail'].default_value=9; t.inputs['Roughness'].default_value=.62; t.inputs['Distortion'].default_value=.6; L.new(mp.outputs[0],t.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=f0; r.inputs['From Max'].default_value=f1; L.new(t.outputs['Fac'],r.inputs[0]); return r
if vrt=='regn':
    m=moln(.8,(1,1.6,1),.25,.80); r=N.new('ShaderNodeMixRGB'); r.inputs[1].default_value=(.20,.225,.255,1); r.inputs[2].default_value=(.50,.525,.55,1); L.new(m.outputs[0],r.inputs[0]); L.new(r.outputs[0],bg.inputs['Color']); bg.inputs['Strength'].default_value={'guld':.62,'bla':.10,'morgon':.9,'dag':1.25}[tid]
    if tid=='bla': r.inputs[1].default_value=(.16,.21,.32,1); r.inputs[2].default_value=(.36,.43,.56,1)
else:
    s=N.new('ShaderNodeTexSky'); s.sky_type='MULTIPLE_SCATTERING'; s.sun_elevation=math.radians(HO); s.sun_rotation=math.radians(SOL); s.air_density=1.15; s.aerosol_density=2.2; s.ozone_density=1.6; s.sun_size=math.radians(.9); s.sun_intensity={'guld':.55,'bla':.0,'morgon':.6,'dag':.75}[tid]; s.sun_disc=tid!='bla'
    m=moln(1.15,(1,2.6,1),.50,.80); fg={'guld':(1.0,.50,.30,1),'bla':(.62,.36,.42,1),'morgon':(1.,.86,.72,1),'dag':(1.,1.,1.,1)}[tid]; hs=N.new('ShaderNodeVectorMath'); hs.operation='LENGTH'; L.new(s.outputs['Color'],hs.inputs[0]); k=N.new('ShaderNodeVectorMath'); k.operation='SCALE'; k.inputs[0].default_value=fg[:3]; sk=N.new('ShaderNodeMath'); sk.operation='MULTIPLY'; sk.inputs[1].default_value={'guld':.75,'bla':.72,'morgon':.8,'dag':1.0}[tid]; L.new(hs.outputs['Value'],sk.inputs[0]); L.new(sk.outputs[0],k.inputs['Scale']); mi=N.new('ShaderNodeMixRGB'); fa=N.new('ShaderNodeMath'); fa.operation='MULTIPLY'; fa.inputs[1].default_value={'guld':.62,'bla':.55,'morgon':.45,'dag':.60}[tid]; L.new(m.outputs[0],fa.inputs[0]); L.new(fa.outputs[0],mi.inputs[0]); L.new(s.outputs['Color'],mi.inputs[1]); L.new(k.outputs[0],mi.inputs[2]); L.new(mi.outputs[0],bg.inputs['Color']); bg.inputs['Strength'].default_value={'guld':.20,'bla':1.15,'morgon':.125,'dag':.068}[tid]
# dis över sjön: fjärran bleknar mot himlens färg
dis={'guld':(.62,.40,.27),'bla':(.10,.13,.22),'morgon':(.62,.60,.56),'dag':(.42,.52,.62)}[tid] if vrt!='regn' else {'guld':(.20,.215,.23),'bla':(.028,.036,.052),'morgon':(.30,.32,.34),'dag':(.44,.47,.50)}[tid]
for mt_ in(fb,fl_,dm):
    N,L=mt_.node_tree.nodes,mt_.node_tree.links; o=N['Material Output']; fran=o.inputs[0].links[0].from_socket; cd=N.new('ShaderNodeCameraData'); mr=N.new('ShaderNodeMath'); mr.operation='MULTIPLY'; mr.inputs[1].default_value=-1/({'guld':1500,'bla':1700,'morgon':1100,'dag':1900}[tid] if vrt!='regn' else 620); L.new(cd.outputs['View Distance'],mr.inputs[0]); ex=N.new('ShaderNodeMath'); ex.operation='EXPONENT'; L.new(mr.outputs[0],ex.inputs[0]); em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*dis,1); em.inputs[1].default_value={'guld':.55,'bla':.42,'morgon':.8,'dag':.8}[tid]; mx=N.new('ShaderNodeMixShader'); L.new(ex.outputs[0],mx.inputs[0]); L.new(em.outputs[0],mx.inputs[1]); L.new(fran,mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
for h,e,rad in((.34,1.,.16),(.75,.35,.10)): bpy.ops.object.light_add(type='POINT',location=FIRE+Vector((0,0,h))); fl=bpy.context.object; fl.data.energy=e*({'guld':52,'bla':85,'morgon':16,'dag':12}[tid] if vrt!='regn' else {'guld':46,'bla':78,'morgon':22,'dag':16}[tid]); fl.data.color=(1,.46,.15); fl.data.shadow_soft_size=rad
# ---------- kamera: kvadratisk bild, mitten räcker till både stående och liggande skärm
bpy.ops.object.camera_add(location=(-.9,-3.0,z1(-.9,-3.0)+1.45)); cam=bpy.context.object; sc.camera=cam; cam.rotation_euler=(math.radians(84),0,math.radians(-14)); cam.data.lens=16; cam.data.sensor_width=24; cam.data.sensor_fit='HORIZONTAL'; cam.data.clip_end=9000; cam.data.clip_start=.05; sc.render.resolution_x=sc.render.resolution_y=W
sc.render.image_settings.file_format='PNG'; bpy.context.view_layer.update()
def p2(v): q=world_to_camera_view(sc,cam,v); return q
p,e,e2=p2(FIRE),p2(FIRE+Vector((.62,0,0))),p2(FIRE-Vector((.62,0,0))); info={'fire':[round(p.x,4),round(1-p.y,4),round(abs(e.x-e2.x),4)],'hor':round(1-p2(Vector((0,3000,-.3))).y,4)}; az=math.radians(SOL); q=p2(cam.location+Vector((-math.sin(az),math.cos(az),math.tan(math.radians(max(HO,.5)))))*1000); info['sun']=[round(q.x,4),round(1-q.y,4)] if q.z>0 and 0<q.x<1 else None; json.dump(info,open(f'{UT}/info_{VAR}.json','w'))
bb=[p2(bt.matrix_world@Vector(c)) for o in bt.children for c in o.bound_box]
if bb: json.dump([round(min(q.x for q in bb),4),round(max(q.x for q in bb),4),round(min(q.y for q in bb),4),round(max(q.y for q in bb),4)],open(f'{UT}/ruta_{BAT}.json','w'))
print('SCEN',round(time.time()-T0,1),'s',len(bpy.data.objects),'objekt',info,flush=True)
if MASK:
    col={'v':(1,0,0),'l':(0,1,0),'h':(0,0,1),'f':(.5,0,0)}
    for m in bpy.data.materials:
        if not m.node_tree: continue
        N,L=m.node_tree.nodes,m.node_tree.links; o=next((n for n in N if n.type=='OUTPUT_MATERIAL'),None)
        if o: e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col.get(KAT.get(m.name),(0,0,0)),1); L.new(e.outputs[0],o.inputs[0]); [L.remove(l) for l in list(o.inputs[2].links)]
    sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.max_bounces=0; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.view_settings.view_transform='Raw'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=f'{UT}/mask_{BAT}.png'
else:
    sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SAMP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.device='CPU'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=2; c.sample_clamp_indirect=4; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure={'guld':1.05,'bla':1.55,'morgon':.75,'dag':.75}[tid]+(.2 if vrt=='regn' else 0); sc.render.filepath=f'{UT}/{VAR}_{BAT}.png'
    if LAGE=='ruta': r=json.load(open(f'{UT}/ruta_{BAT}.json')); rk=json.load(open(f'{UT}/ruta_kajak.json')); r=[min(r[0],rk[0]),max(r[1],rk[1]),min(r[2],rk[2]),max(r[3],rk[3])]; r=[.11,.80,.29,.66] if TOMT and BAT=='kajak' else r; g=.03; sc.render.use_border=True; sc.render.use_crop_to_border=False; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=max(0,r[0]-g),min(1,r[1]+g),max(0,r[2]-g),min(1,r[3]+g)
if LAGE=='djup':
    for m in bpy.data.materials:
        if not m.node_tree: continue
        N,L=m.node_tree.nodes,m.node_tree.links; o=next((n for n in N if n.type=='OUTPUT_MATERIAL'),None)
        if o: cd_=N.new('ShaderNodeCameraData'); e=N.new('ShaderNodeEmission'); L.new(cd_.outputs['View Z Depth'],e.inputs[1]); L.new(e.outputs[0],o.inputs[0]); [L.remove(l) for l in list(o.inputs[2].links)]
    sc.cycles.samples=1; sc.cycles.use_adaptive_sampling=False; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01; sc.cycles.max_bounces=0; sc.cycles.sample_clamp_indirect=0; sc.cycles.use_denoising=False; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; bg.inputs['Strength'].default_value=0; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.filepath=f'{UT}/djup_{BAT}.exr'
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.hide_render=True
    json.dump({'cam':[list(r) for r in cam.matrix_world],'fire':list(FIRE),'KS':[KS.x,KS.y,z1(KS.x,KS.y),KR],'VS':[VS.x,VS.y,z1(VS.x,VS.y),VR],'mark':[[round(z1(x,y),3) for x in np.arange(-3,5.01,.25)] for y in np.arange(-1,8.01,.25)],'strand':[[round(float(x),2),round(float(strand(x)),2)] for x in np.arange(-3,5.01,.5)]},open(f'{UT}/lage.json','w'))
bpy.ops.render.render(write_still=True); print('KLAR',VAR,BAT,round(time.time()-T0,1),'s',flush=True)

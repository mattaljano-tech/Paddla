# Bygger en paddlare: skulpterad kropp, kläder, skelett, paddlar och rörelser. python3 figur.py -- NAMN [prov]
import sys,os,math,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from mathutils import Vector,Matrix
from lib import *; from props import sup_paddle,kayak_paddle,canoe_paddle; from rig import *; import kropp as K, klader as Q
a_=sys.argv[sys.argv.index('--')+1:]; NAMN=a_[0]; PROV='prov' in a_; UT=os.environ.get('UT','/tmp/fig'); os.makedirs(UT,exist_ok=True)
STIL={'Mathias':dict(hud='#d29a74',over='skjorta',troja='#ffffff',monster='rutig',vast='#d8492c',panel='#b83a22',shorts='bad',har='#7a5434',frisyr='kort',bage='#16181a',skor=False,skagg=0),
      'Kompis':dict(hud='#c98f6a',over='tshirt',troja='#8fa39a',vast='#e0a51e',panel='#c48d12',shorts='bad2',har='#33261d',frisyr='hatt',hatt='#c9b487',bage='#4a2c1a',skor=False,skagg=1),
      'Vannen':dict(hud='#d6a07e',over='topp',monster='rand',vast='#2f7f9c',panel='#22657e',shorts='jeans',har='#8d6540',frisyr='langt',bage='#1b1614',skor=False,skagg=0)}[NAMN]
if NAMN=='Vannen': K.kvinna()
reset(); sc=bpy.context.scene; sc.render.fps=24; J=K.J; q=lambda k,sg=1:(sg*J[k][0],J[k][1],J[k][2])
# ---- skelett med samma ben som förut
ad=bpy.data.armatures.new(NAMN+'_rig'); A=bpy.data.objects.new(NAMN+'_rig',ad); bpy.context.collection.objects.link(A); bpy.context.view_layer.objects.active=A; bpy.ops.object.mode_set(mode='EDIT')
def ben(n,h,t,par=None,con=True):
    b=ad.edit_bones.new(n); b.head=h; b.tail=t
    if par: b.parent=ad.edit_bones[par]; b.use_connect=con
ben('root',(0,1,.98),J['pel']); ben('spine',J['pel'],J['spi'],'root'); ben('chest',J['spi'],J['che'],'spine'); ben('neck',J['che'],J['nec'],'chest'); ben('head',J['nec'],J['hea'],'neck')
BEN={}
for sd,sg in(('L',1),('R',-1)):
    d,p,g=K.handram(sg); W=np.array(q('wr',sg)); BEN['ram'+sd]=(Vector(W),Vector(d.tolist()),Vector(p.tolist()),Vector(g.tolist()))
    ben('clav.'+sd,J['che'],q('sh',sg),'chest'); ben('upperarm.'+sd,q('sh',sg),q('el',sg),'clav.'+sd); ben('forearm.'+sd,q('el',sg),q('wr',sg),'upperarm.'+sd); ben('hand.'+sd,q('wr',sg),tuple(W+d*.09),'forearm.'+sd)
    ben('pelvis.'+sd,J['pel'],q('hip',sg),'root'); ben('thigh.'+sd,q('hip',sg),q('kn',sg),'pelvis.'+sd); ben('shin.'+sd,q('kn',sg),q('an',sg),'thigh.'+sd); ben('foot.'+sd,q('an',sg),q('to',sg),'shin.'+sd)
ben('paddle',(0,0,0),(0,0,1)); bpy.ops.object.mode_set(mode='OBJECT'); REST=ad.bones['paddle'].matrix_local.copy()
SEG={b.name:(np.array(b.head_local),np.array(b.tail_local)) for b in ad.bones}; SEG['root']=(np.array((0,0,.90)),np.array((0,0,1.0))); SEG['head']=(np.array(J['hea']),np.array(J['top']))
RAD=dict(root=.16,spine=.15,chest=.17,neck=.06,head=.09,clav=.075,upperarm=.055,forearm=.045,hand=.04,pelvis=.12,thigh=.09,shin=.055,foot=.05)
# ---- material
m_={}
def tygmat(n,monst):                  # tyg med mönster i bild, rutorna räknas i meter
    if n in m_: return m_[n]
    m=mat(n,'#ffffff',.86); p=Q.monster(monst); im=bpy.data.images.new(n,p.shape[1],p.shape[0]); im.pixels.foreach_set(np.concatenate([p[::-1],np.ones(p.shape[:2]+(1,))],2).astype('f').ravel()); im.pack(); N,L=m.node_tree.nodes,m.node_tree.links; t=N.new('ShaderNodeTexImage'); t.name='MONSTER'; t.image=im; L.new(t.outputs[0],N['Principled BSDF'].inputs['Base Color']); m_[n]=m; return m
def tygets_uv(o,ruta,arm=False,rad=.155):       # spegelvänt runt kroppen: inga hopp i mönstret
    me=o.data; uv=me.uv_layers['UVMap']; co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); S,E=np.array(J['sh']),np.array(J['el']); e=(E-S)/np.linalg.norm(E-S); ut=np.zeros((len(me.loops),2),'f')
    for p in me.polygons:
        v=co[list(p.vertices)]; c=v.mean(0); sg=1 if c[0]>=0 else -1; w=v*[sg,1,1]; cc=w.mean(0); t=(cc-S)@e
        if arm and t>(.05 if NAMN=='Vannen' else -.005) and np.linalg.norm(cc-S-t*e)<.115 and cc[0]>.155+.02: d=w-S; s=d@e; r=d-s[:,None]*e; U=np.array([0,-1,0.]); U-=e*(U@e); U/=np.linalg.norm(U); Vv=np.cross(e,U); a=np.stack([np.abs(np.arctan2(r@Vv,r@U))*.072,s],1)
        elif not arm and c[2]<.90: h=np.array(J['hip']); d=w-[h[0],h[1],0]; a=np.stack([np.abs(np.arctan2(d[:,0],-d[:,1]))*.095,w[:,2]],1)
        else: a=np.stack([np.abs(np.arctan2(w[:,0],-w[:,1]))*rad,w[:,2]],1)
        ut[list(p.loop_indices)]=a/ruta
    uv.data.foreach_set('uv',ut.ravel())
def mt(n,c,r): m_[n]=m_.get(n) or mat(n,c,r); return m_[n]
delar={'Kropp':[],'Ben':[],'Vast':[]}
def del_(grupp,namn,form,tri,mt_,ben_,p=7,ton=None):
    v,f,_,fn_,hh_=form; me=bpy.data.meshes.new(namn); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new(namn,me); bpy.context.collection.objects.link(o); o.data.materials.append(mt_)
    if len(f)>tri: add_mod(o,'DECIMATE',ratio=tri/len(f)); apply_all(o)
    me=o.data; n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); e_=hh_*.55; gr=np.stack([fn_((co+d*e_).astype('f'))-fn_((co-d*e_).astype('f')) for d in np.eye(3)],-1); gr/=np.maximum(np.linalg.norm(gr,axis=1,keepdims=True),1e-9); me.normals_split_custom_set_from_vertices(gr.tolist())
    if isinstance(ben_,str): w={ben_:np.ones(n)}
    else:
        D=[]
        for b in ben_: h,t=SEG[b]; e=t-h; s=np.clip((co-h)@e/(e@e),0,1); D.append(np.linalg.norm(co-h-s[:,None]*e,axis=1)/RAD[b.split('.')[0]])
        D=1/(np.array(D)+.06)**p
        if namn=='troja' or namn.startswith('arm'):      # ärmen följer överarmen helt en bit ut från axeln
            for sd_,sg_ in(('L',1),('R',-1)):
                if 'upperarm.'+sd_ not in ben_: continue
                S_=np.array(q('sh',sg_)); E_=np.array(q('el',sg_)); e=E_-S_; Lg=np.linalg.norm(e); t=(co-S_)@e/Lg; rad=np.linalg.norm(co-S_-np.clip(t,0,Lg)[:,None]*e/Lg,axis=1); k=np.clip((t+.035)/.11,0,1); k=k*k*(3-2*k)*np.clip((.105-rad)/.02,0,1)*(co[:,0]*sg_>.12); arm_=[i for i,b in enumerate(ben_) if b.split('.')[0] in('upperarm','forearm','hand') and b.endswith(sd_)]
                D/=D.sum(0); nara=np.clip(1-(t-Lg*.55)/(Lg*.3),0,1); bal=[i for i in range(len(ben_)) if i not in arm_]; flytt=D[bal].sum(0)*k; D[bal]*=(1-k); D[arm_]*=1+(flytt*(1-nara)/np.maximum(D[arm_].sum(0),1e-9)); D[arm_[0]]+=flytt*nara
        D=np.maximum(D,1e-12); D/=D.sum(0); D[D<.03]=0; D/=D.sum(0); w=dict(zip(ben_,D))
    for b,x in w.items():
        g=o.vertex_groups.new(name=b)
        for i in np.nonzero(x)[0]: g.add([int(i)],float(x[i]),'REPLACE')
    c=np.ones((n,4)); 
    if ton: c[:,:3]=ton(co)
    me.uv_layers.new(name='UVMap')
    at=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); at.data.foreach_set('color',c.ravel()); delar[grupp].append(o); return o
t0=time.time(); N=lambda fn,lo,hi,h:K.nat(fn,lo,hi,h)+(fn,h); h_=.0035 if PROV else .0022; hud=mt('hud',STIL['hud'],.55); X=lambda a,b:(a,b)
def huton(co):
    x,y,z=co.T; ax=np.abs(x); r=np.ones((len(co),3)); g=lambda cx,cy,cz,s:np.exp(-((ax-cx)**2+(y-cy)**2+(z-cz)**2)/s**2); ro=.55*g(.045,-.075,1.655,.022)+.6*g(0,-.118,1.655,.016)+.5*g(.082,.01,1.68,.03); lapp=np.exp(-(((ax)/.022)**2+((z-1.6235)/.0085)**2+((y+.099)/.012)**2)); r[:,1]-=.20*ro+.30*lapp; r[:,2]-=.22*ro+.26*lapp;  r[:,0]-=.06*lapp
    if NAMN=='Vannen': e=np.clip(1.25*np.exp(-((ax/.0190)**4+((z-1.6315-.10*np.clip(ax-.008,0,1))/.0098)**4))*(y<-.083),0,1); r[:,1]*=1-.27*e; r[:,2]*=1-.22*e; r[:,0]*=1-.08*e; l=np.exp(-((z-1.6314-.12*ax)/.0011)**2)*(ax<.0235)*(y<-.084); r*=(1-.45*l)[:,None]
    sk=(.12 if NAMN=='Vannen' else 1)*np.clip((1.640-z)/.02,0,1)*np.clip((-y-.0)/.05,0,1)*np.clip((z-1.575)/.02,0,1); r*=(1-.13*sk)[:,None]; bry=np.exp(-(((z-1.7085)/.0045)**2))*(ax>.012)*(ax<.052)*(y<-.06); r*=(1-.62*bry)[:,None]; return r
del_('Kropp','huvud',N(K.huvud,(-.11,-.15,1.47),(.11,.13,1.82),h_*.8),5200,hud,['head','neck','chest'],5,huton)
for sd,sg in(('L',1),('R',-1)):
    lo,hi=(.12,.46) if sg>0 else (-.46,-.12); S_=np.array(q('sh',sg)); E_=np.array(q('el',sg)); W_=np.array(q('wr',sg)); kap=(S_+K.n1(E_-S_)*{'tshirt':.085,'topp':.065}.get(STIL['over'],.02),E_-S_)   # huden under ärmen behövs inte
    def aton(co,sg=sg): W=np.array(q('wr',sg)); E=np.array(q('el',sg)); r=np.ones((len(co),3)); d=np.clip((np.linalg.norm(co-W,axis=1)-.05)/.05,0,1)*(co[:,2]<W[2]); e=np.exp(-(np.linalg.norm(co-E-[0,.035,0],axis=1)/.03)**2); r[:,1]-=.07*d+.08*e; r[:,2]-=.08*d+.09*e; return r
    del_('Kropp','arm'+sd,N(lambda P:K.sx(K.arm(P,sg),-K.pl(P,*kap),.004),(lo,-.17,.80),(hi,.12,1.54),h_*.72),5200,hud,['upperarm.'+sd,'forearm.'+sd,'hand.'+sd],7,aton)
    del_('Ben','ben'+sd,N(lambda P:K.ben(P,sg),(min(sg*.01,sg*.21),-.12,.05),(max(sg*.01,sg*.21),.12,1.02),h_*1.5),1500,hud,['thigh.'+sd,'shin.'+sd])
    B=((min(sg*.045,sg*.185),-.165,-.022),(max(sg*.045,sg*.185),.095,.155)); fb=['shin.'+sd,'foot.'+sd]
    del_('Ben','fot'+sd,N(lambda P:Q.fot(P,sg),*B,h_*.62),3400,hud,fb,9,Q.fot_ton(sg))
    if STIL['skor']:
        bd=[(lambda P,i=i:Q.toffel(P,sg)[i]) for i in range(4)]; del_('Ben','kork'+sd,N(bd[0],*B,h_*.8),1500,mt('kork','#a9815a',.9),'foot.'+sd); del_('Ben','sula'+sd,N(bd[1],*B,h_),400,mt('gummi','#2a2420',.8),'foot.'+sd); del_('Ben','rem'+sd,N(bd[2],*B,h_*.7),1500,mt('lader','#5a3c28',.6),'foot.'+sd); del_('Ben','spanne'+sd,N(bd[3],*B,h_*.5),260,mt('metall','#b9a06a',.35),'foot.'+sd)
tb=['root','spine','chest','neck','clav.L','clav.R','upperarm.L','upperarm.R']; BT=((-.46,-.24,.86),(.46,.24,1.60))
if STIL['over']=='skjorta':
    del_('Kropp','brost',N(Q.bal_hud,(-.26,-.2,.90),(.26,.2,1.57),h_*1.5),3600,hud,['root','spine','chest','neck','clav.L','clav.R'],6)
    BS=((-.37,-.20,.865),(.37,.20,1.55)); o=del_('Kropp','troja',N(Q.skjorta,*BS,h_*.86),17000,tygmat('tyg_skjorta',STIL['monster']),tb,6); tygets_uv(o,.052,True)
    o=del_('Kropp','krage',N(Q.krage,(-.12,-.13,1.44),(.12,.12,1.585),h_*.5),4200,tygmat('tyg_skjorta',STIL['monster']),['chest','neck','clav.L','clav.R'],5); tygets_uv(o,.052,rad=.082)
    del_('Kropp','knappar',N(Q.knappar,(-.10,-.18,.90),(0,-.04,1.48),h_*.45),900,mt('knapp','#8a7350',.4),['root','spine','chest'],6)
elif STIL['over']=='topp': del_('Kropp','brost',N(lambda P:np.maximum(Q.bal_hud(P)+.004,1.40-P[...,2]),(-.2,-.2,1.38),(.2,.2,1.57),h_*1.4),900,hud,['chest','neck','clav.L','clav.R'],6); o=del_('Kropp','troja',N(Q.topp,*BT,h_*1.1),9000,tygmat('tyg_topp','rand'),tb,6); tygets_uv(o,.030)
else: del_('Kropp','troja',N(lambda P:Q.tshirt(P,NAMN=='Vannen'),*BT,h_*1.15),8500,mt('tyg_troja',STIL['troja'],.88),tb,6)
B=((-.28,-.26,1.07),(.28,.26,1.58)); vb=['spine','chest','clav.L','clav.R']
del_('Vast','vast',N(lambda P:K.vast(P)[0],*B,h_*1.15),8200,mt('vast',STIL['vast'],.72),vb,5); del_('Vast','remmar',N(lambda P:K.vast(P)[1],*B,h_),1000,mt('band','#17191b',.7),vb,5)
del_('Vast','ficka',N(lambda P:K.vast(P)[2],*B,h_),700,mt('panel',STIL['panel'],.75),vb,5); del_('Vast','lapp',N(lambda P:K.vast(P)[3],*B,h_),260,mt('band','#17191b',.7),vb,5); del_('Vast','kedja',N(K.kedja,*B,h_*.8),300,mt('metall','#8d949a',.35),vb,5)
hem,vid,ruta=(.775,.012,.10) if STIL['shorts']=='jeans' else (.640,.020,.24)
fransar=(lambda co: 1+np.clip((hem+.014+.02*np.clip((np.abs(co[:,0:1])-.10)/.08,-1,1)-co[:,2:3])/.006,0,1)*.45+.10*np.exp(-((co[:,2:3]-.99)/.03)**2)) if STIL['shorts']=='jeans' else None
o=del_('Ben','shorts',N(lambda P:Q.byx(P,hem,vid),(-.28,-.19,.58),(.28,.2,1.06),h_*1.3),4200,tygmat('tyg_shorts',STIL['shorts']),['root','thigh.L','thigh.R','spine'],6,(lambda co:np.repeat(fransar(co),3,1)) if fransar else None); tygets_uv(o,ruta)
if STIL['shorts']!='jeans': del_('Ben','snore',N(Q.snore,(-.04,-.14,.90),(.04,-.10,1.03),.0014),260,mt('snore','#efe9dc',.8),'root')
B=((-.10,-.135,1.65),(.10,.06,1.72)); del_('Kropp','lins',N(lambda P:Q.glas(P)[0],*B,.0011),1000,mt('solglas','#12201a',.07),'head'); del_('Kropp','bage',N(lambda P:Q.glas(P)[1],*B,.0012),2200,mt('bage',STIL['bage'],.25),'head')
hm=mt('har',STIL['har'],.75); fr=STIL['frisyr']
if fr=='kort': del_('Kropp','har',N(Q.har_kort,(-.12,-.15,1.6),(.12,.15,1.85),h_*.8),4200,hm,'head')
elif fr=='langt': del_('Kropp','har',N(Q.har_langt,(-.15,-.13,1.24),(.15,.19,1.84),h_*.8),9000,hm,['head','chest'],4,Q.har_ton)
else: del_('Kropp','har',N(K.har,(-.11,-.12,1.6),(.11,.14,1.76),h_*.9),1300,hm,'head'); del_('Kropp','hatt',N(Q.hatt,(-.18,-.18,1.69),(.18,.20,1.84),h_*.7),3600,mt('hatt',STIL['hatt'],.9),'head')
if STIL['skagg']: del_('Kropp','skagg',N(K.skagg if STIL['skagg']==1 else Q.stubb,(-.10,-.14,1.54),(.10,.05,1.70),h_*.7),2200,mt('skagg',STIL['har'],.9),'head')
print('form',round(time.time()-t0,1),'s')
kr={}
for g,L in delar.items():
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=g; o.data.name=g; kr[g]=o
# skugga i veck och under kläder, bakad i färgen
sc.render.engine='CYCLES'; sc.cycles.samples=24 if PROV else 96; w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.22
for o in kr.values():
    me=o.data; n=len(me.vertices); col=np.empty(n*4); me.color_attributes['Col'].data.foreach_get('color',col); col=col.reshape(-1,4)
    kr['Vast'].hide_render=o.name!='Vast'; ao=me.color_attributes.new('AO','FLOAT_COLOR','POINT'); me.color_attributes.active_color=ao; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    a=np.empty(n*4); me.color_attributes['AO'].data.foreach_get('color',a); a=a.reshape(-1,4)[:,:1]; col[:,:3]*=.30+.70*np.clip(a*1.12,0,1)**.9; me.color_attributes['Col'].data.foreach_set('color',np.clip(col,0,1).ravel()); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Col']
    md=o.modifiers.new('arm','ARMATURE'); md.object=A; o.parent=A; print(o.name,len(me.polygons),'trianglar',len(me.materials),'material')
def rigid(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; vg=o.vertex_groups.new(name='paddle'); vg.add(list(range(len(o.data.vertices))),1,'REPLACE'); m=o.modifiers.new('arm','ARMATURE'); m.object=A; o.parent=A
PAD={'sup':sup_paddle('PaddelSUP'),'kajak':kayak_paddle('PaddelKajak'),'kanot':canoe_paddle('PaddelKanot')}; [rigid(o) for o in PAD.values()]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rorelser.py')).read())
kr['Vast'].hide_render=False
bpy.ops.wm.save_as_mainfile(filepath=f'{UT}/{NAMN}.blend')
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(o==A or o.parent==A) for o in sc.objects]; bpy.context.view_layer.objects.active=A
bpy.ops.export_scene.gltf(filepath=f'{UT}/{NAMN}.glb',export_format='GLB',use_selection=True,export_apply=False,export_animations=True,export_animation_mode='NLA_TRACKS',export_yup=True,export_extras=True,export_vertex_color='ACTIVE',export_all_influences=False)
print('KLAR',NAMN,round(time.time()-t0,1),'s',os.path.getsize(f'{UT}/{NAMN}.glb')//1024,'kB')

# Kompisen på stocken med en grillpinne över elden. Sparar en stilla figur till lägerscenen.
import sys,os,math,bpy; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../figur')
from mathutils import Vector,Matrix
import numpy as np
from rig import *; import kropp as K
N=sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'/tmp/fig/{N}.blend'); A=bpy.data.objects[N+'_rig']; ad=A.data; J=K.J; REST=ad.bones['paddle'].matrix_local.copy(); A.animation_data_clear()
BEN={}
for sd,sg in(('L',1),('R',-1)): d,p,g=K.handram(sg); BEN['ram'+sd]=(Vector((sg*J['wr'][0],J['wr'][1],J['wr'][2])),Vector(d.tolist()),Vector(p.tolist()),Vector(g.tolist()))
s=open(H+'/../figur/rorelser.py').read(); exec(s[:s.index('# --- SUP')])
rest(A); s2=s[s.index('def sit(p):'):s.index("clip('sup'")]; exec(s2); sit(0)
if N=='Vannen':                       # hon värmer sig med en kåsa kaffe
    sh=A.pose.bones['upperarm.R'].head.copy(); hand=sh+Vector((.07,-.33,-.17)); rikt=Vector((.05,-.06,1)).normalized(); grepp('R',hand,rikt,sh+Vector((-.5,.1,-.6)))
    kn=A.pose.bones['shin.L'].head.copy(); sl=A.pose.bones['upperarm.L'].head.copy(); ik2(A,'upperarm.L','forearm.L',kn+Vector((.01,.03,.085)),sl+Vector((.7,.1,-.4)))
    aim(A,'neck',A.pose.bones['neck'].head+Vector((0,-.045,.16))); aim(A,'head',A.pose.bones['head'].head+Vector((.012,-.012,.08)))
else:
    sh=A.pose.bones['upperarm.L'].head.copy(); hand=sh+Vector((-.02,-.36,-.30)); rikt=Vector((-.10,-1,.02)).normalized(); grepp('L',hand,rikt,sh+Vector((.6,.1,-.6)))
    aim(A,'neck',A.pose.bones['neck'].head+Vector((0,-.07,.16))); aim(A,'head',A.pose.bones['head'].head+Vector((0,-.030,.077)))
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ut=[]
for n in('Kropp','Ben'):
    o=bpy.data.objects[n]; me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); q=bpy.data.objects.new('kompis_'+n,me); bpy.context.scene.collection.objects.link(q); ut.append(q)
# pinnen med korv
def ror(a,b,r1,r2,m,seg=8):
    d=b-a; bpy.ops.mesh.primitive_cone_add(radius1=r1,radius2=r2,depth=d.length,location=(a+b)/2,vertices=seg); c=bpy.context.object; c.rotation_mode='QUATERNION'; c.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized()); bpy.ops.object.shade_smooth(); c.data.materials.append(m); ut.append(c); c.name='kompis_pinne'
from lib import mat
if N=='Vannen':
    from sdf import *; import numpy as np
    def kasa(P): r=np.hypot(P[...,0],P[...,1]); s=np.abs(ell(P,(0,0,.050),(.041,.041,.060)))-.0032; s=np.maximum(s,P[...,2]-.055); h=sx(np.abs(ell(P,(.062,0,.045),(.032,.018,.015)))-.004,-(P[...,0]-.036),.003); return su(s,h,.006)
    v,f,_=nat(kasa,(-.06,-.06,-.02),(.12,.06,.07),.0028); me=bpy.data.meshes.new('kasa'); me.from_pydata(v.tolist(),[],f.tolist()); c=bpy.data.objects.new('kasa',me); bpy.context.scene.collection.objects.link(c); c.data.materials.append(mat('trakasa','#8a5c34',.55)); c.location=hand-rikt*.03; c.rotation_euler=(0,0,2.6); [setattr(p,'use_smooth',True) for p in me.polygons]; ut.append(c)
else:
    sp=hand+rikt*1.02; ror(hand-rikt*.22,sp,.0085,.0045,mat('pinne','#6a4a30',.8)); km=mat('korv','#8a3f26',.38); k0=sp-rikt*.13; ror(k0,k0+rikt*.15,.0135,.0135,km,14)
    for e in(k0,k0+rikt*.15): bpy.ops.mesh.primitive_uv_sphere_add(radius=.0135,location=e,segments=14,ring_count=8); c=bpy.context.object; c.data.materials.append(km); bpy.ops.object.shade_smooth(); c.name='kompis_korv'; ut.append(c)
for o in list(bpy.data.objects):
    if o not in ut: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/lag/sitt_'+N+'.blend'); print('KOMPIS OK')

# Provbilder i Cycles. python3 prov.py NAMN klipp:bild:paddel:vinkel ...
import sys,os,math,bpy
from mathutils import Vector
UT=os.environ.get('UT','/tmp/fig'); N=sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'{UT}/{N}.blend'); sc=bpy.context.scene; A=bpy.data.objects[N+'_rig']
for m in bpy.data.materials:
    if m.node_tree and (m.name in('hud','neopren','gummi','band','vast','panel','metall','keps','solglas','bage','har','kork','lader','hatt','skagg','snore','knapp') or m.name.startswith('tyg_')):
        t=m.node_tree; b=t.nodes['Principled BSDF']; c=b.inputs['Base Color'].default_value[:]; a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; x=t.nodes.new('ShaderNodeVectorMath'); x.operation='MULTIPLY'; x.inputs[1].default_value=c[:3]; t.links.new(a.outputs[0],x.inputs[0]); mo=t.nodes.get('MONSTER'); mo and t.links.new(mo.outputs[0],x.inputs[1]); t.links.new(x.outputs[0],b.inputs['Base Color'])
        if m.name=='hud': b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(.01,.004,.002)
w=sc.world; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.55,.70,.85,1); bg.inputs[1].default_value=.75
l=bpy.data.lights.new('s','SUN'); l.energy=3.6; l.angle=.03; l.color=(1,.9,.76); lo=bpy.data.objects.new('s',l); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(48),math.radians(12),math.radians(-38))
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); sc.collection.objects.link(cam); sc.camera=cam; sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=False; sc.view_settings.view_transform='AgX'
A.animation_data.use_nla=False
for i,s in enumerate(sys.argv[2:]):
    k,f,p,v,mal,av,b,h=s.split(':'); act=bpy.data.actions.get(k)
    if act: 
        A.animation_data.action=act
        try: A.animation_data.action_slot=act.slots[0]
        except Exception: pass
    sc.frame_set(int(f))
    for o in bpy.data.objects:
        if o.name.startswith('Paddel'): o.hide_render=o.name!='Paddel'+p
        if o.name=='Ben': o.hide_render=p=='Kajak'
        if o.name=='Vast': o.hide_render='VAST' not in os.environ
    v=math.radians(float(v)); T=Vector((0,0,float(mal))); cam.location=T+Vector((math.sin(v)*float(av),-math.cos(v)*float(av),float(av)*.12)); cam.rotation_euler=(T-cam.location).to_track_quat('-Z','Y').to_euler(); cd.lens=60; sc.render.resolution_x=int(b); sc.render.resolution_y=int(h); sc.render.filepath=f'{UT}/p{i}.png'; bpy.ops.render.render(write_still=True)

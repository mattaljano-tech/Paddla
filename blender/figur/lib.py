import bpy, bmesh, math
from mathutils import Vector, Matrix

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, rough=.6, metal=0.0):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    return m

def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4 for x in c]

def obj_from_bm(name, bm):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o

def smooth(o, angle=40):
    for p in o.data.polygons: p.use_smooth=True
    try:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    except Exception: pass

def add_mod(o, kind, **kw):
    m=o.modifiers.new(kind.lower(), kind)
    for k,v in kw.items(): setattr(m,k,v)
    return m

def apply_all(o):
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type!='ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)

def assign(o, m):
    o.data.materials.clear(); o.data.materials.append(m)

def loft(name, sections):
    """sections: list of lists of (x,y,z) rings with equal count; returns closed mesh with caps collapsed"""
    bm=bmesh.new(); rings=[[bm.verts.new(p) for p in s] for s in sections]; n=len(sections[0])
    for a,b in zip(rings,rings[1:]):
        for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name,bm)

import bpy, math
from mathutils import Vector, Matrix, Quaternion
NAMES=['root','spine','chest','neck','head','clav.L','upperarm.L','forearm.L','hand.L','clav.R','upperarm.R','forearm.R','hand.R','pelvis.L','thigh.L','shin.L','foot.L','pelvis.R','thigh.R','shin.R','foot.R']
def rename(arm, body):
    order=['Bone']+[f'Bone.{i:02d}' for i in range(20)]
    m=dict(zip(order,NAMES))
    for b in arm.data.bones:
        if b.name in m: b.name=m[b.name]
def parent_to_bone(objs, arm, bone):
    for o in objs:
        mw=o.matrix_world.copy(); o.parent=arm; o.parent_type='BONE'; o.parent_bone=bone
        bpy.context.view_layer.update()
        o.matrix_world=mw
def aim(arm, bone, target, roll_up=None):
    """rotera bone (pose) så att dess svans pekar mot target (världskoord)"""
    bpy.context.view_layer.update()
    pb=arm.pose.bones[bone]; M=arm.matrix_world
    head=M @ pb.head; tail=M @ pb.tail
    cur=(tail-head).normalized(); want=(Vector(target)-head).normalized()
    q=cur.rotation_difference(want)
    wm=M @ pb.matrix
    loc=wm.to_translation()
    new=Matrix.Translation(loc) @ q.to_matrix().to_4x4() @ Matrix.Translation(-loc) @ wm
    pb.matrix=M.inverted() @ new
    bpy.context.view_layer.update()
def ik2(arm, up, lo, target, pole):
    bpy.context.view_layer.update()
    M=arm.matrix_world; a=arm.pose.bones[up]; b=arm.pose.bones[lo]
    S=M@a.head; l1=(a.tail-a.head).length; l2=(b.tail-b.head).length
    T=Vector(target); d=T-S; L=min(d.length, l1+l2-1e-4); dn=d.normalized()
    x=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-x*x))
    p=Vector(pole)-S; p=(p-dn*p.dot(dn)).normalized()
    E=S+dn*x+p*h
    aim(arm,up,E); aim(arm,lo,S+dn*L)
def rest(arm):
    for pb in arm.pose.bones: pb.matrix_basis=Matrix()
    bpy.context.view_layer.update()

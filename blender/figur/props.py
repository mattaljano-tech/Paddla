import bpy, bmesh, math
from mathutils import Vector
from lib import *

def sup_board(name='SUP', rail='#2aa6a0', top='#eef0ee'):
    """uppblåsbar SUP: 15 cm tjock, helt rundade kanter, söm, D-ringar, bungee fram och bak, stor packning fram och liten bak"""
    L=3.45; N=64; T=.15
    def w(y):
        t=(y+L/2)/L
        base=.40*math.sqrt(max(0,1-((t-.5)/.5)**2))**.5
        if t>.88: base=max(base,.33*math.sqrt(max(0,1-((t-.88)/.12)**3)))
        return max(base,.002)
    pts=[(w(-L/2+L*i/N),-L/2+L*i/N) for i in range(N+1)]
    outline=[(x,y) for x,y in pts]+[(-x,y) for x,y in reversed(pts[1:-1])]
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in outline])
    ex=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[v for v in ex['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,0,T))
    def lift(y): t=(y+L/2)/L; return ((.28-t)/.28)**2*.14 if t<.28 else (((t-.93)/.07)**2*.03 if t>.93 else 0)
    for v in bm.verts: v.co.z+=lift(v.co.y)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=obj_from_bm(name,bm)
    add_mod(o,'BEVEL',width=.068,segments=7,limit_method='ANGLE',profile=.5); add_mod(o,'SUBSURF',levels=1); apply_all(o)
    mt=mat(name+'_top',top,.55); mr=mat(name+'_rail',rail,.5); ms=mat('söm','#2b3035',.6)
    for m in (mt,mr,ms): o.data.materials.append(m)
    for p in o.data.polygons:
        z=p.center.z-lift(p.center.y)
        p.material_index=0 if (p.normal.z>.8 and z>T*.8) else (2 if abs(z-T*.5)<.006 else 1); p.use_smooth=True
    parts=[o]
    def zt(y): return T+lift(y)
    # däckspad med spår
    bm=bmesh.new(); ys=[-.38+1.3*i/24 for i in range(25)]
    f=bm.faces.new([bm.verts.new((w(y)-.08,y,0)) for y in ys]+[bm.verts.new((-(w(y)-.08),y,0)) for y in reversed(ys)])
    ex=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[v for v in ex['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,0,.01))
    pad=obj_from_bm(name+'_pad',bm); pad.location.z=T; add_mod(pad,'BEVEL',width=.005,segments=2); apply_all(pad); assign(pad,mat('evapad','#3a4045',.95)); parts.append(pad)
    for i in range(1,12):
        y=-.38+i*.108; bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y,T+.011)); g=bpy.context.object; g.scale=(2*(w(y)-.11),.007,.004); assign(g,mat('evaspår','#262a2e',.95)); parts.append(g)
    def cord(a,b,r=.006):
        a=Vector(a); b=Vector(b); d=b-a
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2,vertices=6)
        c=bpy.context.object; c.rotation_mode='QUATERNION'; c.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized()); assign(c,mat('bungee','#151515',.6)); parts.append(c)
    def dring(x,y):
        bpy.ops.mesh.primitive_cylinder_add(radius=.03,depth=.006,location=(x,y,zt(y)+.003)); b=bpy.context.object; assign(b,mat('patch','#2b3035',.7)); parts.append(b)
        bpy.ops.mesh.primitive_torus_add(major_radius=.018,minor_radius=.004,location=(x,y,zt(y)+.012),rotation=(math.pi/2,0,0)); r=bpy.context.object; assign(r,mat('stål','#b9bec3',.3,.9)); parts.append(r)
    def net(y0,y1):
        xs=lambda y: w(y)-.07
        cs=[(s*xs(y),y) for y in (y0,y1) for s in (-1,1)]
        for x,y in cs: dring(x,y)
        for a,b in [((-1,y0),(1,y1)),((1,y0),(-1,y1)),((-1,y0),(-1,y1)),((1,y0),(1,y1))]:
            cord((a[0]*xs(a[1]),a[1],zt(a[1])+.012),(b[0]*xs(b[1]),b[1],zt(b[1])+.012))
    net(-1.22,-.55); net(1.08,1.52)
    # stor packning fram: stor torrsäck på tvären + tältpåse ovanpå + rygga
    yb=-.86; parts+=drybag((0,yb,zt(yb)+.2),'#ef7d22',.2,.62,rot=(0,math.pi/2,0))
    parts+=drybag((0,yb+.05,zt(yb)+.47),'#3f7a4a',.085,.5,rot=(0,math.pi/2,0))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,yb-.3,zt(yb-.3)+.14)); bp=bpy.context.object; bp.scale=(.32,.2,.26); add_mod(bp,'BEVEL',width=.06,segments=4); add_mod(bp,'SUBSURF',levels=1); apply_all(bp); assign(bp,mat('ryggsäck','#2f4f6f',.8)); smooth(bp); parts.append(bp)
    # liten packning bak
    ya=1.3; parts+=drybag((0,ya,zt(ya)+.13),'#2b6cb0',.13,.42,rot=(0,math.pi/2,0))
    # ventil, fena, handtag
    bpy.ops.mesh.primitive_cylinder_add(radius=.035,depth=.02,location=(0,1.62,zt(1.62)+.008)); v=bpy.context.object; assign(v,mat('ventil','#dfe3e6',.4)); parts.append(v)
    bm=bmesh.new(); bm.faces.new([bm.verts.new(p) for p in [(0,1.18,0),(0,1.6,0),(0,1.55,-.2),(0,1.4,-.2)]])
    fn=obj_from_bm(name+'_fena',bm); add_mod(fn,'SOLIDIFY',thickness=.012); add_mod(fn,'BEVEL',width=.004,segments=2); apply_all(fn); assign(fn,mat('fena','#1d2226',.5)); parts.append(fn)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.27,T+.025)); hd=bpy.context.object; hd.scale=(.16,.05,.025); add_mod(hd,'BEVEL',width=.012,segments=3); apply_all(hd); assign(hd,mat('handtag','#1d2226',.5)); parts.append(hd)
    return join(parts,name)

def drybag(loc, col, r, length, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=length,location=loc,rotation=rot,vertices=20)
    b=bpy.context.object; add_mod(b,'BEVEL',width=r*.5,segments=4,limit_method='ANGLE'); add_mod(b,'SUBSURF',levels=1); apply_all(b); assign(b,mat('torrsäck'+col,col,.55)); smooth(b)
    # ihoprullad topp + spänne
    d=Vector((0,0,1)); 
    from mathutils import Euler
    ax=Euler(rot).to_matrix()@Vector((0,0,1))
    bpy.ops.mesh.primitive_cylinder_add(radius=r*.55,depth=r*.9,location=Vector(loc)+ax*(length/2+r*.25),rotation=rot,vertices=16)
    t=bpy.context.object; t.scale=(1.6,.45,1); assign(t,b.data.materials[0]); add_mod(t,'BEVEL',width=.02,segments=3); apply_all(t)
    bpy.ops.mesh.primitive_cube_add(size=1,location=Vector(loc)+ax*(length/2+r*.6)); k=bpy.context.object; k.scale=(.05,.02,.03); assign(k,mat('spänne','#111111',.5))
    return [b,t,k]

def kayak(name='Kajak', deck='#e2552d', hull='#f2efe8'):
    L=4.9; S=48; R=20; secs=[]
    for i in range(S+1):
        y=-L/2+L*i/S; u=abs(y)/(L/2); fw=y<0
        w=.30*max(0,1-u**(2.2 if fw else 2.6))**.6+.004
        dep=.20*max(0,1-u**3)**.5+.01; deck_h=.13*max(0,1-u*u)**.7+.04*u+ (.025 if fw else 0)*u
        lift=.10*u**3 if fw else .06*u**3
        ring=[]
        for j in range(R):
            a=j/R*2*math.pi; c=math.cos(a); s=math.sin(a)
            z= deck_h*s**.9 if s>0 else dep*s*(1-.25*c*c)
            ring.append((w*c,y,z+lift))
        secs.append(ring)
    o=loft(name,secs); add_mod(o,'SUBSURF',levels=1); apply_all(o)
    md=mat(name+'_däck',deck,.35); mh=mat(name+'_skrov',hull,.35)
    o.data.materials.append(md); o.data.materials.append(mh)
    for p in o.data.polygons: p.material_index=0 if p.center.z>0.0+ .1*abs(p.center.y/2.45)**3 else 1; p.use_smooth=True
    parts=[o]
    def deckz(y,x=0):
        u=abs(y)/(L/2); return .13*max(0,1-u*u)**.7+.04*u+(.025*u if y<0 else 0)+(.10*u**3 if y<0 else .06*u**3)
    # sittbrunn
    bpy.ops.mesh.primitive_torus_add(major_radius=.3,minor_radius=.025,location=(0,.25,deckz(.25)+.01)); ck=bpy.context.object; ck.scale=(.72,1.45,1); assign(ck,mat('svart','#16181b',.5)); parts.append(ck)
    bpy.ops.mesh.primitive_cylinder_add(radius=.29,depth=.02,location=(0,.25,deckz(.25)-.02)); hole=bpy.context.object; hole.scale=(.7,1.42,1); assign(hole,mat('sits','#0c0d0f',.9)); parts.append(hole)
    # luckor
    for y,sx,sy in [(-1.25,.17,.26),(1.35,.2,.2),(.95,.11,.11)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=1,depth=.03,location=(0,y,deckz(y)+.005),vertices=32); hh=bpy.context.object; hh.scale=(sx,sy,1); add_mod(hh,'BEVEL',width=.012,segments=3); apply_all(hh); assign(hh,mat('lucka','#1b1d20',.6)); parts.append(hh)
    # däckslinor och bungee
    def cord(a,b,r=.005):
        a=Vector(a); b=Vector(b); d=b-a
        bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2,vertices=6)
        c=bpy.context.object; c.rotation_mode='QUATERNION'; c.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized()); assign(c,mat('lina','#20242a',.6)); parts.append(c)
    def wx(y): u=abs(y)/(L/2); return .30*max(0,1-u**(2.2 if y<0 else 2.6))**.6
    for y0,y1 in [(-1.9,-.55),(.75,1.9)]:
        ys=[y0+(y1-y0)*k/6 for k in range(7)]
        for a,b in zip(ys,ys[1:]):
            for s in (-1,1): cord((s*wx(a)*.85,a,deckz(a)*.85),(s*wx(b)*.85,b,deckz(b)*.85))
    for y in [-.75,-.95,-1.55]:
        cord((-wx(y)*.85,y,deckz(y)*.85+.01),(wx(y)*.85,y,deckz(y)*.85+.01))
    # packning
    parts+=drybag((0,1.62,deckz(1.62)+.1),'#2b6cb0',.1,.42,rot=(math.pi/2,0,0))
    parts+=drybag((.0,-.9,deckz(-.9)+.08),'#3f8f4f',.08,.32,rot=(0,math.pi/2,0))
    bpy.ops.mesh.primitive_cylinder_add(radius=.035,depth=.24,location=(.12,-1.55,deckz(-1.55)+.04),rotation=(math.pi/2,0,0)); fl=bpy.context.object; assign(fl,mat('flaska','#c9d1d6',.25,.6)); add_mod(fl,'BEVEL',width=.012,segments=2); apply_all(fl); parts.append(fl)
    return join(parts,name)

def sup_paddle(name='SUPpaddel'):
    parts=[]
    bpy.ops.mesh.primitive_cylinder_add(radius=.016,depth=1.75,location=(0,0,.875+.45)); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,2.22)); g=bpy.context.object; g.scale=(.13,.035,.04); add_mod(g,'BEVEL',width=.015,segments=3); apply_all(g); parts.append(g)
    bm=bmesh.new(); outl=[(-.1,0),(.1,0),(.105,.32),(.07,.45),(0,.48),(-.07,.45),(-.105,.32)]
    vs=[bm.verts.new((x,0,.47-z)) for x,z in outl]; bm.faces.new(vs); bl=obj_from_bm('blad',bm); add_mod(bl,'SOLIDIFY',thickness=.012); add_mod(bl,'BEVEL',width=.004,segments=2); add_mod(bl,'SUBSURF',levels=1); apply_all(bl)
    for p in parts: assign(p,mat('paddelskaft','#1c1f22',.35))
    assign(bl,mat('paddelblad','#f6c232',.4)); parts.append(bl)
    return join(parts,name)  # origin vid bladets topp/skaftets bas, längd 2.25

def kayak_paddle(name='Kajakpaddel'):
    parts=[]
    bpy.ops.mesh.primitive_cylinder_add(radius=.016,depth=2.2,rotation=(0,math.pi/2,0)); s=bpy.context.object; assign(s,mat('paddelskaft','#1c1f22',.35)); parts.append(s)
    for sgn in (-1,1):
        bm=bmesh.new(); outl=[(0,-.07),(.44,-.085),(.47,0),(.44,.09),(0,.06)]
        vs=[bm.verts.new((sgn*(1.0+x),z*(1 if sgn>0 else -1),0)) for x,z in outl]; bm.faces.new(vs)
        bl=obj_from_bm('blad',bm); add_mod(bl,'SOLIDIFY',thickness=.012); add_mod(bl,'SUBSURF',levels=1); apply_all(bl); bl.rotation_euler=(sgn*math.radians(30) +math.pi/2,0,0); assign(bl,mat('paddelblad','#f6c232',.4)); parts.append(bl)
        bpy.ops.mesh.primitive_torus_add(major_radius=.04,minor_radius=.008,location=(sgn*.72,0,0),rotation=(0,math.pi/2,0)); dr=bpy.context.object; assign(dr,mat('droppring','#111111',.5)); parts.append(dr)
    return join(parts,name)

def join(parts,name):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    bpy.ops.object.join(); o=bpy.context.object; o.name=name
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o

def canoe(name='Kanot', hull='#c8432b', wood='#8a5a33'):
    """Öppen kanadensare, 4,9 m, fören mot -Y. Vattenlinje vid z=0."""
    L=4.9; S=56; R=18; bm=bmesh.new(); rows=[]
    def half(y):
        u=abs(y)/(L/2); w=.45*max(0,1-u**2.3)**.62+.006
        bot=-.17*max(0,1-u**5)**.35; sheer=.20+.20*u**4
        return u,w,bot,sheer
    for i in range(S+1):
        y=-L/2+L*i/S; u,w,bot,sheer=half(y); row=[]
        for j in range(R+1):
            a=math.pi*j/R; c=math.cos(a); s=math.sin(a)          # 0..pi: styrbord reling -> botten -> babord reling
            x=w*c*(1-.08*s); z= bot*s**.7 + (sheer)*(1-s**.7)*(1 if True else 0)
            if s<.0001: z=sheer
            row.append(bm.verts.new((x,y,z)))
        rows.append(row)
    for a,b in zip(rows,rows[1:]):
        for j in range(R): bm.faces.new((a[j],a[j+1],b[j+1],b[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=obj_from_bm(name,bm); add_mod(o,'SOLIDIFY',thickness=.012); add_mod(o,'SUBSURF',levels=1); apply_all(o); smooth(o)
    mh=mat(name+'_däck',hull,.4); mi=mat(name+'_insida','#d9cdb4',.7); o.data.materials.append(mh); o.data.materials.append(mi)
    # insidan ljusare: ytor vars normal pekar mot mittlinjen/upp
    for p in o.data.polygons:
        c=p.center; n=p.normal; inside= (n.z>0.35) or (abs(c.x)>.02 and n.x*c.x<0 and n.z>-.3)
        p.material_index=1 if inside else 0
    parts=[o]; wm=mat('trä',wood,.6)
    def rod(a,b,r,m,v=8):
        a=Vector(a); b=Vector(b); d=b-a; bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2,vertices=v)
        c=bpy.context.object; c.rotation_mode='QUATERNION'; c.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized()); assign(c,m); parts.append(c); return c
    # relingar i trä
    N=40
    for sg in (-1,1):
        pts=[]
        for i in range(N+1):
            y=-L/2*.985+L*.985*i/N; u,w,bot,sheer=half(y); pts.append((sg*w,y,sheer+.01))
        for a,b in zip(pts,pts[1:]): rod(a,b,.018,wm,6)
    # sittbrädor, ok och tofter
    def plank(y,z,dx,dy,dz=.03):
        u,w,bot,sheer=half(y); bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y,z)); p=bpy.context.object; p.scale=(2*w*dx,dy,dz); add_mod(p,'BEVEL',width=.008,segments=2); apply_all(p); assign(p,wm); parts.append(p); return p
    plank(1.75,.12,.86,.26)      # aktersits
    plank(-1.55,.12,.86,.24)     # fördersits
    plank(0,.20,.98,.07,.025)    # ok mitt på
    plank(.95,.2,.98,.05,.022); plank(-.85,.2,.98,.05,.022)
    for y in (1.75,-1.55):
        u,w,bot,sheer=half(y)
        for sg in (-1,1): rod((sg*w*.8,y,.12),(sg*w*.86,y,.19),.012,wm,6)
    # stävplattor
    for y in (-L/2+.04,L/2-.04): bpy.ops.mesh.primitive_uv_sphere_add(radius=.04,location=(0,y,.41)); s=bpy.context.object; s.scale=(1,1.2,.5); assign(s,wm); parts.append(s)
    # packning mitt i: tunna, två torrsäckar och en ryggsäck
    bpy.ops.mesh.primitive_cylinder_add(radius=.17,depth=.5,location=(.0,.45,-.03),vertices=24); t=bpy.context.object; add_mod(t,'BEVEL',width=.03,segments=3); apply_all(t); assign(t,mat('tunna','#2c74c9',.45)); smooth(t); parts.append(t)
    bpy.ops.mesh.primitive_cylinder_add(radius=.18,depth=.06,location=(.0,.45,.24),vertices=24); lc=bpy.context.object; assign(lc,mat('lock','#1c1f22',.5)); parts.append(lc)
    parts+=drybag((.12,-.35,-.02),'#3f8f4f',.12,.5,rot=(math.pi/2,0,0))
    parts+=drybag((-.16,-.3,-.03),'#e8a020',.11,.42,rot=(math.pi/2,0,.15))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-.85,.03)); rs=bpy.context.object; rs.scale=(.38,.3,.26); add_mod(rs,'BEVEL',width=.06,segments=4); apply_all(rs); assign(rs,mat('ryggsäck','#7a3d2a',.8)); parts.append(rs)
    return join(parts,name)

def canoe_paddle(name='Kanotpaddel'):
    parts=[]; sm=mat('paddelskaft_trä','#b98552',.55)
    bpy.ops.mesh.primitive_cylinder_add(radius=.016,depth=.95,location=(0,0,.5+.95/2)); parts.append(bpy.context.object); assign(parts[-1],sm)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,1.47)); g=bpy.context.object; g.scale=(.11,.035,.045); add_mod(g,'BEVEL',width=.015,segments=3); apply_all(g); assign(g,sm); parts.append(g)
    bm=bmesh.new(); outl=[(0,0),(.06,.02),(.085,.12),(.085,.40),(.03,.53),(-.03,.53),(-.085,.40),(-.085,.12),(-.06,.02)]
    vs=[bm.verts.new((x,0,z)) for x,z in outl]; bm.faces.new(vs); bl=obj_from_bm('blad',bm); add_mod(bl,'SOLIDIFY',thickness=.014); add_mod(bl,'SUBSURF',levels=1); apply_all(bl)
    assign(bl,mat('paddelblad','#f6c232',.4)); parts.append(bl)
    return join(parts,name)  # bladets spets vid origo, längd 1,5

# Paddeltag och gång. Händerna vrids så att de håller om skaftet.
FEL={}
def grepp(sd,punkt,g,pol):
    W0,d0,p0,g0=BEN['ram'+sd]; g=g.normalized(); mal=punkt; d=None; ch=1 if d0.cross(g0).dot(p0)>0 else -1
    for _ in range(14):
        ik2(A,'upperarm.'+sd,'forearm.'+sd,mal,pol); b=A.pose.bones['forearm.'+sd]; f=(b.tail-b.head).normalized(); e=f-g*f.dot(g)
        d=(e if d is None else d*.6*max(.05,e.length)+e*.4); d=(d-g*d.dot(g)).normalized(); p=d.cross(g)*ch; mal=punkt-d*K.KNUT[0]-p*K.KNUT[1]
    ik2(A,'upperarm.'+sd,'forearm.'+sd,mal,pol)
    FEL[sd]=max(FEL.get(sd,0),(A.pose.bones['forearm.'+sd].tail-mal).length)
    R1=Matrix((d,p,g)).transposed(); R0=Matrix((d0,p0,g0)).transposed(); W=A.pose.bones['forearm.'+sd].tail.copy()
    A.pose.bones['hand.'+sd].matrix=Matrix.Translation(W)@(R1@R0.transposed()).to_4x4()@Matrix.Translation(-W0)@ad.bones['hand.'+sd].matrix_local; bpy.context.view_layer.update()
def tvars(D,sd):                       # T-handtaget: tummen inåt
    x=(D.to_3x3()@Vector((1,0,0))).normalized(); return x if (x.x>0)==(sd=='R') else -x
def setpaddle(D): A.pose.bones['paddle'].matrix=D@REST; bpy.context.view_layer.update()
def legs_stand(bend=0.0):
    for s,x in (('L',.12),('R',-.12)):
        ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x,.02,.09)),Vector((x,-1,.5)))
def arms_down(sw=0.0):
    for s,x in (('L',1),('R',-1)):
        sh=A.matrix_world@A.pose.bones[f'upperarm.{s}'].head
        aim(A,f'upperarm.{s}',sh+Vector((x*.07,sw*x*-1*0+sw,-.3)))
        el=A.pose.bones[f'upperarm.{s}'].tail
        aim(A,f'forearm.{s}',el+Vector((x*.01,-.06+sw*.5,-.26)))
def key(f):
    for pb in A.pose.bones:
        pb.keyframe_insert('location',frame=f); pb.keyframe_insert('rotation_quaternion',frame=f)
def clip(name, frames, pose_fn, steg=1):
    FEL.clear(); act=bpy.data.actions.new(name); A.animation_data_create(); A.animation_data.action=act; forra={}
    for f in sorted({*range(0,frames+1,steg),frames}):
        rest(A); pose_fn(f/frames)
        for pb in A.pose.bones:                  # samma håll på vridningen hela vägen, annars snurrar leder mellan nycklarna
            q=pb.rotation_quaternion
            if pb.name in forra and q.dot(forra[pb.name])<0: pb.rotation_quaternion=-q
            forra[pb.name]=pb.rotation_quaternion.copy()
        key(f)
    tr=A.animation_data.nla_tracks.new(); tr.name=name; st=tr.strips.new(name,0,act); A.animation_data.action=None
    act.use_fake_user=True; print('grepp',name,{k:round(v,3) for k,v in FEL.items()})
def lerp(a,b,t): return a+(b-a)*t
def smooth(t): return t*t*(3-2*t)
# --- SUP: stående, paddel på höger sida
def sup(p):
    if p<.6: s=smooth(p/.6); blade=Vector((-.44,lerp(-.66,.20,s),-.40)); grip=Vector((lerp(-.10,-.16,s),lerp(-.50,-.30,s),lerp(1.34,1.36,s)))
    else:
        r=(p-.6)/.4; s=smooth(r); blade=Vector((-.44-.08*math.sin(math.pi*r),lerp(.20,-.66,s),-.40+.55*math.sin(math.pi*r))); grip=Vector((lerp(-.16,-.10,s),lerp(-.30,-.50,s),lerp(1.36,1.34,s)+.05*math.sin(math.pi*r)))
    lean=.03+.11*math.cos(2*math.pi*p)
    aim(A,'spine',A.matrix_world@A.pose.bones['spine'].head+Vector((0,-.05-lean*.6,.18)))
    aim(A,'chest',A.matrix_world@A.pose.bones['chest'].head+Vector((-.03,-.03-lean*.5,.2)))
    d=(grip-blade).normalized(); T=grip-d*2.23; D=Matrix.Translation(T)@Vector((0,0,1)).rotation_difference(d).to_matrix().to_4x4(); setpaddle(D)
    grepp('L',grip-d*.01,tvars(D,'L'),grip+Vector((.7,.05,-.45)))
    grepp('R',grip-d*.47,d,grip-d*.5+Vector((-.6,.25,-.1)))
    legs_stand()
# --- Kajak: sittande, tvåbladig paddel
def kajak(p):
    th=2*math.pi*p
    for s,x in (('L',.13),('R',-.13)):
        hip=A.matrix_world@A.pose.bones[f'thigh.{s}'].head
        ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x,-.82,.93)),hip+Vector((x*3,-.4,.25)))
    aim(A,'chest',A.matrix_world@A.pose.bones['chest'].head+Vector((0,-.02,.2)))
    C=Vector((0,-.40,1.49)); roll=math.radians(33)*math.sin(th); yaw=math.radians(22)*math.cos(th)
    R=(Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(roll,4,'Y'))
    setpaddle(Matrix.Translation(C)@R)
    ax=(R.to_3x3()@Vector((1,0,0))).normalized()
    grepp('L',C+ax*.36,-ax,C+ax*.7+Vector((0,.45,-.45)))
    grepp('R',C-ax*.36,ax,C-ax*.7+Vector((0,.45,-.45)))
# --- Kanot: sittande på sits, enbladig paddel. sg=-1 paddlar på höger sida, +1 vänster
def canoe_stroke(p,sg):
    th=2*math.pi*p
    for s,x in (('L',.13),('R',-.13)):
        hip=A.matrix_world@A.pose.bones[f'thigh.{s}'].head
        ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x*(1.3 if sg<0 else .62),-.60 if sg<0 else -.38,.735 if sg<0 else .76)),hip+Vector((x*.6,-.7,.7)))
    if p<.55:
        s=smooth(p/.55); tip=Vector((sg*.62,lerp(-.62,.30,s),.42)); grip=Vector((sg*lerp(.30,.36,s),lerp(-.48,.0,s),lerp(1.50,1.42,s)))
    else:
        r=(p-.55)/.45; s=smooth(r); tip=Vector((sg*(.62+.12*math.sin(math.pi*r)),lerp(.30,-.62,s),.42+.42*math.sin(math.pi*r))); grip=Vector((sg*lerp(.36,.30,s),lerp(.0,-.48,s),lerp(1.42,1.50,s)-.1*math.sin(math.pi*r)))
    lean=.08*math.cos(th)
    aim(A,'spine',A.matrix_world@A.pose.bones['spine'].head+Vector((sg*.02,-.05-lean,.18)))
    aim(A,'chest',A.matrix_world@A.pose.bones['chest'].head+Vector((sg*.04,-.03-lean*.6,.2)))
    d=(grip-tip).normalized(); D=Matrix.Translation(grip-d*1.48)@Vector((0,0,1)).rotation_difference(d).to_matrix().to_4x4(); setpaddle(D)
    top,low=('L','R') if sg<0 else ('R','L'); ts=1 if top=='L' else -1
    grepp(top,grip-d*.01,tvars(D,top),grip+Vector((ts*.5,.15,-.45)))
    grepp(low,grip-d*.56,d,grip-d*.6+Vector((sg*.6,.2,.1)))
def kanotH(p): canoe_stroke(p,-1)
def kanotV(p): canoe_stroke(p,1)
# --- Gå
def walk(p):
    th=2*math.pi*p
    for s,x,ph in (('L',.11,0),('R',-.11,math.pi)):
        a=th+ph; y=-.26*math.sin(a); z=.09+.13*max(0,math.cos(a))*(1 if math.sin(a)<.6 else .6)
        ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x,y,z)),Vector((x,-1,.5)))
    for s,x,ph in (('L',1,math.pi),('R',-1,0)):
        sw=.22*math.sin(th+ph); sh=A.matrix_world@A.pose.bones[f'upperarm.{s}'].head
        aim(A,f'upperarm.{s}',sh+Vector((x*.06,sw,-.3)))
        el=A.matrix_world@A.pose.bones[f'upperarm.{s}'].tail
        aim(A,f'forearm.{s}',el+Vector((x*.01,sw*.8-.08,-.24)))
    aim(A,'spine',A.matrix_world@A.pose.bones['spine'].head+Vector((.01*math.sin(th),-.02,.18)))
    setpaddle(Matrix.Translation((0,0,-50)))
# --- Stå
def idle(p):                          # avslappnat: tyngden på ena benet, armarna hänger löst
    s=math.sin(2*math.pi*p); rb=A.pose.bones['root']; rb.matrix=Matrix.Translation((.022,0,-.012))@Matrix.Rotation(math.radians(2.2),4,'Y')@A.data.bones['root'].matrix_local; bpy.context.view_layer.update()
    aim(A,'spine',A.pose.bones['spine'].head+Vector((-.006,-.004,.18))); aim(A,'chest',A.pose.bones['chest'].head+Vector((-.010,.006*s-.004,.2))); aim(A,'neck',A.pose.bones['neck'].head+Vector((.004,-.022,.16))); aim(A,'head',A.pose.bones['head'].head+Vector((.008+.004*s,-.012,.08)))
    ik2(A,'thigh.L','shin.L',Vector((.105,.03,.088)),Vector((.16,-1,.5))); ik2(A,'thigh.R','shin.R',Vector((-.165,-.085,.088)),Vector((-.30,-1,.5)))
    for sd,x,f in(('L',1,.030),('R',-1,-.012)):
        sh=A.pose.bones['upperarm.'+sd].head; aim(A,'upperarm.'+sd,sh+Vector((x*.075,f+.004*s,-.3))); el=A.pose.bones['upperarm.'+sd].tail; aim(A,'forearm.'+sd,el+Vector((-x*.012,-.075-f*.6,-.25)))
    setpaddle(Matrix.Translation((0,0,-50)))
# --- Sitta (på stock, sits ca 0,45 m)
def sit(p):
    rb=A.pose.bones['root']; rb.matrix=Matrix.Translation((0,0,-.50))@A.data.bones['root'].matrix_local; bpy.context.view_layer.update()
    for s,x in (('L',.13),('R',-.13)):
        hip=A.matrix_world@A.pose.bones[f'thigh.{s}'].head
        ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x*1.4,-.52,.09)),hip+Vector((x*.5,-.6,.8)))
    aim(A,'spine',A.matrix_world@A.pose.bones['spine'].head+Vector((0,-.07,.17)))
    for s,x in (('L',1),('R',-1)):
        sh=A.matrix_world@A.pose.bones[f'upperarm.{s}'].head
        ik2(A,f'upperarm.{s}',f'forearm.{s}',sh+Vector((x*.05,-.42,-.40)),sh+Vector((x*.6,0,-.2)))
    setpaddle(Matrix.Translation((0,0,-50)))
# --- Vid brasan. Allt börjar och slutar i samma läge så att det går att upprepa.
def vrid(ben,z,x=0,y=0):                # vrid ett ben runt sin led, i kroppens riktningar
    bpy.context.view_layer.update(); pb=A.pose.bones[ben]; l=pb.head.copy(); pb.matrix=Matrix.Translation(l)@Matrix.Rotation(z,4,'Z')@Matrix.Rotation(x,4,'X')@Matrix.Rotation(y,4,'Y')@Matrix.Translation(-l)@pb.matrix; bpy.context.view_layer.update()
def puls(p,a,b,m=.04):                  # 0 → 1 mellan a och b med mjuka kanter
    return smooth(min(1,max(0,(p-a)/m)))*(1-smooth(min(1,max(0,(p-b)/m))))
def sitt(p,lut=.07,sv=0):
    rb=A.pose.bones['root']; rb.matrix=Matrix.Translation((0,0,-.50))@A.data.bones['root'].matrix_local; bpy.context.view_layer.update()
    for s,x in (('L',.13),('R',-.13)):
        hip=A.pose.bones[f'thigh.{s}'].head.copy(); ik2(A,f'thigh.{s}',f'shin.{s}',Vector((x*1.4,-.52-(.05 if s=='R' else 0),.09)),hip+Vector((x*.5,-.6,.8)))
    an=math.sin(2*math.pi*p*3); aim(A,'spine',A.pose.bones['spine'].head+Vector((sv,-lut,.17))); aim(A,'chest',A.pose.bones['chest'].head+Vector((sv*.5,-.045-lut*.3+.004*an,.2))); setpaddle(Matrix.Translation((0,0,-50)))
def huvud_(yaw,ner=0,sida=0): vrid('neck',yaw*.4,ner*.4,sida*.4); vrid('head',yaw*.6,ner*.6,sida*.6)
def armvila(sd,dx=0,dz=0):              # handen vilar på knät
    x=1 if sd=='L' else -1; kn=A.pose.bones['shin.'+sd].head.copy(); sh=A.pose.bones['upperarm.'+sd].head.copy(); ik2(A,'upperarm.'+sd,'forearm.'+sd,kn+Vector((x*.01+dx,.035,.085+dz)),sh+Vector((x*.7,.1,-.4)))
def grill(p):                           # 12 s: pinnen över elden, tittar till, vänder, pratar med den andra
    t=2*math.pi*p; sitt(p,.075+.012*math.sin(t),.006*math.sin(t+1)); upp=.055*math.sin(t*2)+.03*math.sin(t*3+.7)+.16*puls(p,.62,.70,.05); sid=.05*math.sin(t+.4)
    sh=A.pose.bones['upperarm.L'].head.copy(); hand=sh+Vector((-.02+.012*math.sin(t*2),-.36-.02*math.sin(t),-.30+.10*upp)); rikt=Vector((-.10+sid,-1,.02+upp)).normalized(); grepp('L',hand,rikt,sh+Vector((.6,.1,-.6)))
    if p>.62: vrid('hand.L',0,0,0)
    armvila('R',.01*math.sin(t)); titt=puls(p,.14,.34,.05); sjo=puls(p,.80,.90,.04)
    huvud_(.55*titt-.42*sjo+.05*math.sin(t*2),.20*(1-titt)*(1-sjo)+.03*math.sin(t*4)*titt,.05*titt)
def kaffe(p):                           # 14 s: kåsan i handen, en klunk, ser ut över sjön
    t=2*math.pi*p; k=puls(p,.30,.40,.07); sitt(p,.06-.03*k+.010*math.sin(t),.010*math.sin(t)); sh=A.pose.bones['upperarm.R'].head.copy(); hu=A.pose.bones['head'].head.copy()
    vil=sh+Vector((.07,-.33+.01*math.sin(t*2),-.18+.008*math.sin(t*3))); mun=hu+Vector((-.055,-.165,-.012)); H=vil.lerp(mun,k); g=Vector((.05,-.06,1)).lerp(Vector((.10,.62,.80)),k*.9).normalized(); grepp('R',H,g,sh+Vector((-.55,.12,-.6)))
    armvila('L',.0,.004*math.sin(t*2)); sjo=puls(p,.52,.72,.06); prat=puls(p,.84,.95,.03)+puls(p,.02,.18,.04); huvud_(.62*sjo-.30*prat+.04*math.sin(t*2),-.16*k+.10*(1-sjo)*(1-k)+.03*math.sin(t*6)*prat,.06*prat)
FRAM=.50
def upp(p):                             # 1,5 s: från stocken till stående, en halv meter fram
    s=smooth(p); fram=smooth(min(1,p/.55)); h=smooth(max(0,(p-.25)/.75)); rb=A.pose.bones['root']; rb.matrix=Matrix.Translation((.022*s,-FRAM*(.30*fram+.70*h),-.50*(1-h)-.012*s))@A.data.bones['root'].matrix_local; bpy.context.view_layer.update()
    for sd,x0,y0,x1,y1 in(('L',.182,-.52,.105,.03),('R',-.182,-.57,-.165,-.085)):
        hip=A.pose.bones['thigh.'+sd].head.copy(); sg=1 if sd=='L' else -1; ik2(A,'thigh.'+sd,'shin.'+sd,Vector((lerp(x0,x1,s),lerp(y0,y1-FRAM,s),.089+.03*math.sin(math.pi*s))),hip+Vector((sg*.06,-.6-.4*s,.8*(1-s)-.4*s)))
    lut=.07+.30*math.sin(math.pi*min(1,p*1.15)); aim(A,'spine',A.pose.bones['spine'].head+Vector((0,-lut*(1-h*.99),.17))); aim(A,'chest',A.pose.bones['chest'].head+Vector((-.01*s,-.05*(1-s)-.004-.12*math.sin(math.pi*p),.2))); huvud_(0,.10*(1-s))
    for sd,x,f in(('L',1,.030),('R',-1,-.012)):
        sh=A.pose.bones['upperarm.'+sd].head.copy(); kn=sh+Vector((x*.05,-.42,-.40)); ner=sh+Vector((x*.075,f-.02,-.52)); ik2(A,'upperarm.'+sd,'forearm.'+sd,kn.lerp(ner,s),sh+Vector((x*.6,.25*s,-.2)))
    setpaddle(Matrix.Translation((0,0,-50)))
def packa(p):                           # 8 s: på knä, letar i packningen eller sköljer händerna
    t=2*math.pi*p; rb=A.pose.bones['root']; rb.matrix=Matrix.Translation((0,.02*math.sin(t),-.50))@Matrix.Rotation(math.radians(8),4,'X')@A.data.bones['root'].matrix_local; bpy.context.view_layer.update()
    hl=A.pose.bones['thigh.L'].head.copy(); hr=A.pose.bones['thigh.R'].head.copy(); ik2(A,'thigh.L','shin.L',Vector((.17,-.32,.09)),hl+Vector((.10,-1,.5))); ik2(A,'thigh.R','shin.R',Vector((-.13,.42,.11)),hr+Vector((-.1,-1,-.6)))
    aim(A,'spine',A.pose.bones['spine'].head+Vector((.01*math.sin(t),-.16,.14))); aim(A,'chest',A.pose.bones['chest'].head+Vector((.02*math.sin(t*2),-.13,.17)))
    for sd,x,ph in(('L',1,0),('R',-1,1.9)):
        sh=A.pose.bones['upperarm.'+sd].head.copy(); ik2(A,'upperarm.'+sd,'forearm.'+sd,Vector((x*(.12+.05*math.sin(t*3+ph)),-.60+.07*math.sin(t*2+ph),.30+.06*math.sin(t*4+ph*1.7))),sh+Vector((x*.6,.3,-.1)))
    huvud_(.16*math.sin(t*2),.22+.05*math.sin(t*3)); setpaddle(Matrix.Translation((0,0,-50)))
if len(BEN): A['grepp']=[c for sd in('L','R') for W,d,p,g in[BEN['ram'+sd]] for v in((W+d*K.KNUT[0]+p*K.KNUT[1]),g) for c in(v.x,v.z,-v.y)]
clip('sup',36,sup); clip('kanotH',36,kanotH); clip('kanotV',36,kanotV); clip('kajak',30,kajak); clip('walk',24,walk); clip('idle',48,idle); clip('sit',2,sit); clip('grill',288,grill,4); clip('kaffe',336,kaffe,4); clip('upp',36,upp,2); clip('packa',192,packa,4)

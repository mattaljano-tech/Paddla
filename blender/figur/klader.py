# Lediga kläder, hår och fötter till paddlarna. Samma mått som kropp.py: Z upp, ansiktet mot -Y.
import numpy as np
from sdf import *; import kropp as K
def ab_(P): return np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
def skal(d,t): return np.abs(d)-t
def arm_ax():
    S,E=[np.array(K.J[k],F) for k in('sh','el')]; return S,E,n1(E-S)
def bal_hud(P):                       # bar överkropp under skjortan
    ab=ab_(P); b=K.bal(P)+.006; b=b+.0035*np.exp(-(P[...,0]/.010)**2)*(P[...,1]<0)*np.clip((1.40-P[...,2])*6,0,1); b=sx(b,-ell(P,(0,-.108,1.075),(.006,.012,.008)),.006)
    b=su(b,ell(ab,(.072,-.074,1.352),(.070,.040,.046)),.035); return sx(sx(b,P[...,2]-1.545,.004),-(P[...,2]-.93),.004)
def skj_ytter(P):                     # skjortans utsida, som en hel form
    ab=ab_(P); S,E,ax=arm_ax(); z=P[...,2]; y=P[...,1]; x=ab[...,0]; b=K.bal(P)-.0135; ner=np.clip((1.34-z)/.42,0,1)
    hang=sx((np.sqrt((x/(.183+.010*ner))**2+((y-.006)/(.131+.010*ner))**2)-1)*.14,(z-1.38)*.6,.10); b=su(b,hang,.05)+.010*(brus(P*np.array([1.4,1.4,.30],F),9,4)-.5)*np.clip((1.42-z)*4,.05,1)
    a=su(rc(ab,S-ax*.03,E+ax*.05,.0565,.079),ell(ab,S+np.array([-.006,0,-.008],F),(.052,.060,.062)),.03)+.007*(brus(P*np.array([1,1,.5],F),13,6)-.5); return b,a
def oppning(z): return .020+.050*np.clip((1.50-z)/.60,0,1)**.8
def skjorta(P):                       # öppen kortärmad skjorta: rak framkant med slå, bröstficka, rundad nederkant
    ab=ab_(P); S,E,ax=arm_ax(); z=P[...,2]; y=P[...,1]; x=ab[...,0]; b,a=skj_ytter(P); h=su(b,a,.032); op=oppning(z); fram=y<.02
    sla=fram*np.clip((op+.027-x)/.0025,0,1); fx,fz=P[...,0]-.098,z-1.315; fick=fram*np.clip(-np.maximum(np.maximum(np.abs(fx)-.043,fz-.048),-fz-.048+.30*np.abs(fx))/.0025,0,1)*(a>b); fickk=fram*np.clip((.0075-np.abs(fz-.041))/.002,0,1)*fick
    arm=a<b+.012; sd=pl(ab,S+ax*.165,ax); hz=.878+.050*np.clip(x/.175,0,1)**3; fall=np.clip((hz+.013-z)/.002,0,1); upp=arm*np.clip((sd+.016)/.002,0,1)
    t=skal(h,.0026+.0010*sla+.0011*fick+.0009*fickk+.0008*fall+.0011*upp); t=np.maximum(t,np.where(arm,sd,-1.)); t=np.maximum(t,-(z-hz)); cy=.022-.12*(z-1.47); r=np.hypot(P[...,0],y-cy); t=np.maximum(t,-np.maximum(r-.0665,1.46-z)); t=np.maximum(t,z-1.535)
    return np.maximum(t,-np.maximum(x-op,y-.02))
def krage(P):                         # liten nedvikt krage med ståndare
    x=np.abs(P[...,0]); z=P[...,2]; cy=.022-.12*(z-1.47); r=np.hypot(P[...,0],P[...,1]-cy); v=np.arctan2(x,-(P[...,1]-cy)); fr=np.clip(1-v/1.9,0,1); zt=1.572-.030*fr**1.2; b,a=skj_ytter(P); yt=su(b,a,.032)-.0040
    kon=r-(.0670+.30*np.clip(zt-z,0,.08)); U=su(kon,yt+.0015,.008); zb=zt-.038-.020*np.clip(1-np.abs(v-.52)/.42,0,1)-.004*fr; v0=.34+.9*np.clip(zt-z-.0,0,.06)*.9
    blad=np.maximum(np.maximum(np.maximum(skal(U,.0021),z-zt),zb-z),(v0-v)*.075); vik=np.maximum(np.hypot(r-.0674,z-zt+.0005)-.0034,(v0-v)*.075); st=np.maximum(np.maximum(np.maximum(skal(r-.0655,.0019),z-zt),1.475-z),(.30-v)*.07); return su(np.minimum(blad,st),vik,.0025)
def knappar(P):
    d=None
    for z in(1.455,1.365,1.275,1.185,1.095,1.005,.925):
        x0=float(oppning(np.array(z)))+.0135; q=np.array([-x0,-.13,z],F); u=np.maximum(np.hypot(P[...,0]-q[0],P[...,2]-z)-.0056,P[...,1]); d=u if d is None else np.minimum(d,u)
    b,a=skj_ytter(P); return sx(d,np.abs(su(b,a,.032)-.0048)-.0016,.0012)
def tshirt(P,k=False):                # rymlig t-shirt
    ab=ab_(P); S,E,ax=arm_ax(); z=P[...,2]; x=ab[...,0]; y=P[...,1]; b=K.bal(P)-.017
    w=(.176,.128) if k else (.192,.138); hang=sx((np.sqrt((x/w[0])**2+((y-.004)/w[1])**2)-1)*.14,(z-1.36)*.6,.10); b=su(b,hang,.07)+K.veck(P,10,.022,2)*np.clip((1.45-z)*4,.12,1)
    a=su(rc(ab,S-ax*.02,E,.061 if k else .067,.082),ell(ab,S+np.array([-.004,0,-.010],F),(.057,.064,.068)),.03)+K.veck(P,15,.009,3); a=sx(a,pl(ab,S+ax*(.150 if k else .178),ax),.004); a=np.maximum(a,-sx(rc(ab,S+ax*.075,E,.054 if k else .060,.076),-pl(ab,S+ax*.09,ax),.002))
    t=su(b,a,.04); hn=.066 if not k else .076; t=sx(t,pl(P,(0,.012,1.524 if not k else 1.512),(0,-.34,1)),.006); t=np.maximum(t,-rc(P,(0,.018,1.42),(0,.004,1.64),hn,hn)); kr=np.maximum(np.abs(rc(P,(0,.018,1.42),(0,.004,1.64),hn+.003,hn+.003))-.0034,np.maximum(pl(P,(0,.012,1.531 if not k else 1.519),(0,-.34,1)),-pl(P,(0,.012,1.512 if not k else 1.500),(0,-.34,1)))); t=su(t,kr,.003)
    t=np.maximum(t,-(z-(.895+.004*np.sin(x*40)))); inn=np.maximum(np.maximum((np.sqrt((x/(w[0]-.016))**2+((y-.004)/(w[1]-.016))**2)-1)*.14,z-1.0),-(z-.6)); return np.maximum(t,-inn)
def topp(P):                          # skön t-shirt med vid ringning, instoppad i shortsen
    ab=ab_(P); S,E,ax=arm_ax(); z=P[...,2]; x=ab[...,0]; y=P[...,1]; b=K.bal(P)-.0115; pos=np.exp(-((z-1.085)/.055)**2); b=su(b,ell(P,(0,.002,1.17),(.106,.087,.105)),.06)-.002*pos+K.veck(P,12,.016,2)*np.clip((1.30-z)*5,.10,1)
    a=su(rc(ab,S-ax*.02,E,.048,.072),ell(ab,S+np.array([-.010,0,-.012],F),(.045,.051,.053)),.03)+K.veck(P,15,.008,3); a=sx(a,pl(ab,S+ax*.125,ax),.004); a=np.maximum(a,-sx(rc(ab,S+ax*.06,E,.0415,.065),-pl(ab,S+ax*.075,ax),.002)); t=su(b,a,.035)
    ring=ell(P,(0,-.045,1.545),(.088,.095,.072)); t=sx(t,-ring,.004); t=np.maximum(t,-rc(P,(0,.02,1.47),(0,.006,1.64),.074,.074)); kr=np.maximum(np.maximum(np.abs(ring)-.0045,np.abs(K.bal(P)-.0135)-.0032),y-.02); t=su(t,kr,.002); return np.maximum(t,-(z-1.038))
def balte(P): b=ell(P,(0,.004,1.0),(.151,.1165,.40)); return np.maximum(np.maximum(np.abs(b)-.0036,1.018-P[...,2]),P[...,2]-1.052)
def byx(P,hem,vid,fro=3):             # shorts: vid = hur löst benet hänger
    ab=ab_(P); H,Kn=[np.array(K.J[k],F) for k in('hip','kn')]; ax=n1(Kn-H); k=K.TJEJ
    b=ell(P,(0,.004,.985),(.166,.118,.115) if not k else (.174,.116,.125)); b=su(b,ell(ab,(.075,.045,.92),(.088,.085,.085)),.04); a=rc(ab,H,H+ax*.40,.093+vid*.4,.080+vid) if not k else rc(ab,H,H+ax*.30,.094,.092); b=su(b,ell(ab,(.066,.066,.945),(.082,.066,.080)),.04) if k else b; s=su(b,a,.03)+K.veck(P,13,.012 if not k else .006,fro)
    s=np.maximum(s,-(P[...,2]-hem-.02*np.clip((ab[...,0]-.10)/.08,-1,1)*(1 if k else .3))); s=np.maximum(s,-np.maximum(rc(ab,H+ax*.05,H+ax*.45,.070+vid*.3,.074+vid) if not k else rc(ab,H+ax*.05,H+ax*.30,.080,.086),P[...,2]-hem-.05)); s=su(s,ell(P,(0,.003,1.045),(.121,.100,.085)),.05) if k else s; s=su(s,np.maximum(K.bal(P)-.0190,1.030-P[...,2]),.008) if k else s; s=np.minimum(s,np.maximum(np.abs(P[...,2]-1.060)-.013,s-.0026)) if k else s
    return sx(s,P[...,2]-(1.035 if not k else 1.074),.006)
def snore(P):                         # dragsko i badshortsen
    ab=ab_(P); y=-.119; r=su(rc(ab,(.004,y,1.018),(.016,y-.007,.985),.0026,.0026),rc(ab,(.016,y-.007,.985),(.012,y-.010,.925),.0026,.0030),.002); return r
def fot(P,sg):                        # barfota
    A=K.s_('an',sg); c=lambda x,y,z:A+np.array([sg*x,y,z],F); h=ell(P,c(0,.016,-.052),(.030,.041,.037)); h=su(h,rc(P,c(0,.004,-.015),c(0,.002,.060),.0325,.0305),.03)
    for q in(-1,1): h=su(h,ell(P,c(q*.028,.002,.0),(.011,.013,.013)),.012)
    h=su(h,rc(P,c(-.002,-.008,-.030),c(-.004,-.088,-.062),.030,.0185),.04); h=su(h,rc(P,c(.010,-.02,-.055),c(.024,-.095,-.070),.024,.014),.03); h=su(h,ell(P,c(.002,-.102,-.069),(.042,.034,.0165)),.022); ta=None
    for x,yb,yt,r in((-.0265,-.112,-.150,.0122),(-.0045,-.118,-.154,.0090),(.0118,-.116,-.148,.0084),(.0262,-.110,-.139,.0079),(.0385,-.100,-.127,.0074)):
        t=su(rc(P,c(x*.92,yb,-.070+r*.4),c(x,(yb+yt)/2-.004,-.0725+r*.35),r*1.02,r*.92),ell(P,c(x,yt,-.0765+r*.2),(r*1.03,r*1.12,r*.92)),.005); ta=t if ta is None else su(ta,t,.0022)
    h=su(h,ta,.007); return sx(h,-(P[...,2]-.003),.005)
def fot_ton(sg):
    A=K.s_('an',sg)
    def f(co):
        r=np.ones((len(co),3)); d=co-A
        for x,yt,q in((-.0265,-.150,.0122),(-.0045,-.154,.0090),(.0118,-.148,.0084),(.0262,-.139,.0079),(.0385,-.127,.0074)): e=np.exp(-(((d[:,0]*sg-x)/(q*.62))**2+((d[:,1]-yt-.002)/(q*.62))**2)**2)*(d[:,2]>-.076+q*.5); r[:,1]+=.05*e; r[:,2]+=.07*e
        k=np.clip((.012-co[:,2])/.012,0,1); r[:,1]-=.07*k; r[:,2]-=.08*k; return r
    return f
def toffel(P,sg):                     # två remmar och korksula
    A=K.s_('an',sg); c=lambda x,y,z:A+np.array([sg*x,y,z],F); z=P[...,2]; f=fot(P,sg); Q=P.copy(); Q[...,2]=.012; om=su(rc(Q,c(0,.018,0)*[1,1,0]+[0,0,.012],c(.004,-.075,0)*[1,1,0]+[0,0,.012],.0365,.046),ell(Q,np.array([A[0]+sg*.003,A[1]-.110,.012]),(.049,.056,.06)),.04)
    bade=sx(sx(om,z-.007,.004),-(z+.010),.002); kant=np.maximum(np.maximum(np.abs(om+.002)-.0035,z-.0115),-(z+.004)); bade=su(bade,kant,.004); bade=np.maximum(bade,-(f-.0008)); under=sx(sx(om-.001,z+.009,.002),-(z+.018),.002); rem=None
    for yy,vr in((-.054,.16),(-.096,.04)): b=np.maximum(np.maximum(np.abs(f-.0045)-.0028,np.abs(P[...,1]-A[1]-yy-vr*sg*(P[...,0]-A[0]))-.0150),np.maximum(-(z-.002),z-(A[2]-.012))); rem=b if rem is None else np.minimum(rem,b)
    sp=None
    for yy in(-.054,-.096): b=np.maximum(np.maximum(np.abs(f-.0085)-.0022,box(P,c(.040,yy,-.046),(.030,.0115,.0085),.002)),-np.maximum(np.abs(P[...,1]-A[1]-yy)-.0075,np.abs(z-A[2]+.046)-.0048)); sp=b if sp is None else np.minimum(sp,b)
    return bade,under,rem,sp
def glas(P):                          # klassiska svarta 50-talsglasögon: rak överkant, avsmalnande nedåt, uppdragna hörn. Utan märke.
    ab=ab_(P); x=ab[...,0]; y=P[...,1]; u=x-.0338; w=P[...,2]-1.6845
    def form(yt,inn,upp,ner,r): return sx(sx(u-(.0222+.30*w+yt),-u-(.0212+.10*w+inn),.004),sx(w-(.0165+.07*u+upp),-w-(.0185+ner),.004),r)
    lins=form(0,0,0,0,.017); ram=form(.0050,.0040,.0064,.0036,.013); horn=rc(np.stack([u,0*u,w],-1),(.018,0,.0165),(.0318,0,.0195),.0048,.0030); ram=su(ram,horn,.006)
    bro=np.maximum(np.abs(P[...,2]-1.6968-.10*x*0)-.0046-.10*np.clip(x,0,.014),x-.015); ram=su(ram,bro,.004)
    yf=-.1040+3.4*x*x; pl_=np.abs(y-yf)-.0026; r=np.maximum(sx(pl_,ram,.0016),-(lins+.0002)); l=np.maximum(np.abs(y-yf-.0004)-.0012,lins-.0006)
    def skalm(a,b,ha,hb,t): a=np.array(a,F); b=np.array(b,F); e=b-a; s=np.clip(((ab-a)@e)/(e@e),0,1); q=ab-a-s[...,None]*e; hh=ha+(hb-ha)*s; return np.maximum(np.maximum(np.abs(q[...,2])-hh,np.abs(q[...,0])-t),np.abs(q[...,1])-.003)
    sk=np.minimum(skalm((.0712,-.084,1.7005),(.0868,.010,1.6965),.0058,.0034,.0020),rc(ab,(.0868,.010,1.6965),(.0850,.044,1.672),.0032,.0030)); return l,su(r,sk,.003)
def stra(P,f,a,fro): return a*((brus(P*np.array([1,1,.10],F),f,fro)-.5)+.5*(brus(P*np.array([1,1,.16],F),f*2.2,fro+3)-.5))
def oron(P): ab=ab_(P); return ell(ab,(.0830,.010,1.674),(.016,.026,.036))
def har_kort(P):                      # rufsigt, solblekt
    ab=ab_(P); h=ell(P,(0,.018,1.716),(.0845,.1035,.0945))+stra(P[...,[0,2,1]],70,.016,2)+.010*(brus(P,38,5)-.5); topp=ell(P,(.010,-.050,1.795),(.062,.056,.026))+.016*(brus(P*np.array([1,.35,1],F),60,9)-.5); h=su(h,topp,.02)
    panna=1.744-.34*(P[...,1]+.055)+.006*np.sin(P[...,0]*90); fram=np.maximum(P[...,2]-panna*1,-1); h=np.maximum(h,-np.maximum(P[...,2]-panna,P[...,1]-.0)*1. if False else np.maximum(-(P[...,2]-panna)*.9,P[...,1]+.012)*1. if False else np.maximum(h,np.minimum(-(P[...,2]-panna)*.9,-(P[...,1]-.012)))); h=np.maximum(h,-(P[...,2]-(1.622+.004*np.sin(P[...,0]*160)))); return np.maximum(h,-oron(P))
def har_langt(P):                     # långt och blankt med sidbena
    ab=ab_(P); x,y,z=P[...,0],P[...,1],P[...,2]; vg=np.clip((1.66-z)*4,0,1); Q=P.copy(); Q[...,0]=x+.0060*np.sin(z*27+.6)*vg*np.sign(x); Q[...,1]=y+.0050*np.sin(z*24+x*6)*vg; ab=ab_(Q); b0=.022
    h=ell(Q,(.0,.018,1.722),(.0855,.1050,.0945)); h=su(h,rc(ab,(.048,.052,1.735),(.060,.062,1.540),.050,.050),.04); h=su(h,rc(ab,(.050,.070,1.56),(.060,.106,1.330),.050,.024),.05); h=su(h,rc(ab,(.018,.088,1.60),(.022,.126,1.300),.048,.022),.05)
    h=su(h,rc(ab,(.050,-.054,1.768),(.076,-.022,1.690),.013,.017),.035); h=su(h,rc(ab,(.077,-.022,1.690),(.086,-.018,1.560),.017,.021),.02); h=su(h,rc(ab,(.086,-.018,1.565),(.086,-.066,1.350),.024,.012),.03)
    v=np.arctan2(Q[...,1]-.02,Q[...,0]); h=h+.0012*np.sin(v*46+2*np.sin(z*14))*np.clip((1.79-z)*12,.15,1)+stra(Q,70,.004,7)+.0034*np.exp(-((x-b0-.10*(y+.05))/.0035)**2)*(z>1.765)*(y<.05)
    hf=1.768-2.2*np.maximum(np.abs(x-b0)-.026,0)**1.22; an=np.maximum(np.maximum(z-hf,y+.030),ab[...,0]-(.066+.10*np.clip(1.69-z,0,.06))); an=np.maximum(an,-(z-1.40)); h=sx(h,-an,.006)
    return np.maximum(h,-(rc(P,(0,-.045,1.34),(0,-.050,1.60),.060,.056)))
def har_ton(co):                      # slingor, ljusare mot topparna
    v=np.arctan2(co[:,1]-.02,co[:,0]); g=np.random.default_rng(3); t=sum(g.normal()*np.sin(v*k+g.random()*6+co[:,2]*3) for k in(19,31,47,63))*.055; l=np.clip((1.62-co[:,2])/.32,0,1); r=1+t+.22*l; return np.stack([r*1.02,r*(1+.03*l),r*(1+.02*l)],1)
def hatt(P):                          # mjuk solhatt
    r=np.hypot(P[...,0]/.93,P[...,1]-.012); z=P[...,2]; k=ell(P,(0,.012,1.735),(.0885,.1075,.0870)); k=sx(k,z-1.806,.022); kul=np.maximum(np.maximum(k,-(k+.0042)),-(z-1.733)); zb=1.735-.40*np.maximum(r-.095,0)-.006*np.sin(np.arctan2(P[...,1],P[...,0])*2+.6)*np.clip((r-.09)*14,0,1)
    br=np.maximum(np.maximum(np.abs(z-zb)-.0030,r-.158),-(k+.004)); return su(kul,br,.006)
def stubb(P): return sx(K.skagg(P)+.0024,-(1.72-P[...,2]) if False else P[...,1]-.02,.004)
# ---- mönster som upprepas
def monster(namn,n=256):
    g=np.random.default_rng(4); u=(np.arange(n)+.5)/n; X,Y=np.meshgrid(u,u); h=lambda c:np.array([int(c[i:i+2],16)/255 for i in(1,3,5)])
    vav=1+.05*np.sin(X*np.pi*2*64)*np.sin(Y*np.pi*2*64)
    if namn=='rutig':                 # småruta i olivgrönt och benvitt med röd tråd
        bas,g_,r_,m_=h('#e9e3d4'),h('#4d5838'),h('#b4553f'),h('#8b8a6e'); f=lambda t,c,w:np.clip((w/2-np.abs((t*2-c+.5)%1-.5))/.03+.5,0,1); im=np.tile(bas,(n,n,1))
        for t in(X,Y):
            for c,w,k_,a in((.30,.44,g_,.60),(.80,.10,r_,.62),(.80,.24,m_,.30)): m=(f(t,c,w)*a)[...,None]; im=im*(1-m)+k_*m
    elif namn=='bad':                 # badshorts: palmblad i två toner
        im=np.tile(h('#1f6f78'),(n,n,1)); 
        for cx,cy,rot,fg in((.25,.28,.5,'#e8d9b0'),(.74,.70,2.4,'#e98a5b'),(.72,.18,4.0,'#58a59b'),(.22,.76,5.5,'#58a59b')):
            for k in range(9):
                a=rot+(k-4)*.33; L=.20*(1-.045*abs(k-4)); dx=(X-cx+.5)%1-.5; dy=(Y-cy+.5)%1-.5; s=dx*np.cos(a)+dy*np.sin(a); t=-dx*np.sin(a)+dy*np.cos(a); m=(s>0)&(s<L)&(np.abs(t)<.021*np.sin(np.pi*np.clip(s/L,0,1))**.7); im[m]=h(fg)
    elif namn=='bad2':                # ränder
        im=np.tile(h('#d8c9a6'),(n,n,1)); 
        for c,w,k in((.2,.22,'#c4573c'),(.5,.12,'#e2a64b'),(.76,.20,'#2f5a63')): im[np.abs(Y-c)<w/2]=h(k)
    elif namn=='rand': im=np.tile(h('#d8c8a6'),(n,n,1)); im[np.abs(Y-.5)<.17]=h('#66734a')
    elif namn=='jeans': im=np.tile(h('#5d7f9f'),(n,n,1))*(1+.10*(g.random((n,n,1))-.5))*(1+.10*np.sign(np.sin((X+Y)*np.pi*2*42)))[...,None]
    else: im=np.ones((n,n,3))
    return np.clip(im*vav[...,None],0,1)

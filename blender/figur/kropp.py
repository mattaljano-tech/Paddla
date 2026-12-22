# En vuxen paddlare, 1,80 m, i del för del. Z upp, ansiktet mot -Y.
import numpy as np
from sdf import *
J={'pel':(0,0,.98),'spi':(0,0,1.16),'che':(0,0,1.36),'nec':(0,.015,1.53),'hea':(0,.01,1.61),'top':(0,.0,1.80),
   'sh':(.185,.008,1.445),'el':(.318,.030,1.187),'wr':(.392,-.030,.962),'hip':(.098,0,.935),'kn':(.108,-.012,.51),'an':(.112,.026,.088),'to':(.122,-.13,.03)}
def s_(k,sg): x,y,z=J[k]; return np.array([sg*x,y,z],F)
def handram(sg):                    # d = handens riktning, p = handflatan, g = tumsidan
    d=n1(s_('wr',sg)-s_('el',sg)); p=np.array([-sg,0,0.]); p=n1(p-d*(p@d)); g=n1(np.cross(p,d)); 
    if g[1]>0: g=-g
    return d,p,g
KNUT=(.080,.028)                    # paddelskaftets mitt i handen, från handleden: längs d och p
def hand(P,sg):
    W=s_('wr',sg); d,p,g=handram(sg); at=lambda a,b,c:W+d*a+p*b+g*c
    R=np.stack([d,p,g]); h=box(P,at(.052,.002,-.001),(.038,.0145,.040),.0135,R); h=su(h,rc(P,at(-.01,0,0),at(.03,.001,0),.025,.022),.03); h=su(h,ell(P,at(.030,.012,.024),(.030,.016,.019),R),.016); h=su(h,ell(P,at(.036,.012,-.024),(.032,.013,.014),R),.014)
    fing=None
    for i,(c,L,r) in enumerate([(.031,.97,.0100),(.0105,1.03,.0103),(-.0105,1.0,.0099),(-.0305,.90,.0088)]):
        k=at(.088*(.97+.03*L),-.003,c); a=at(.088+.022*L,.018,c*1.0); b=at(.083+.020*L,.046,c*.98); e=at(.060,.053,c*.96); t=at(.052,.038,c*.95)
        f=su(rc(P,k,a,r*1.10,r*1.02),rc(P,a,b,r*1.02,r*.98),.004); f=su(f,rc(P,b,e,r*.98,r*.9),.004); f=su(f,rc(P,e,t,r*.9,r*.8),.004); fing=f if fing is None else su(fing,f,.0028)
    h=su(h,fing,.007)
    t=su(rc(P,at(.022,.010,.030),at(.050,.030,.050),.0145,.0118),rc(P,at(.050,.030,.050),at(.078,.056,.030),.0114,.0098),.006); t=su(t,rc(P,at(.078,.056,.030),at(.086,.064,.010),.0100,.0082),.004)
    return su(h,t,.006)
def arm(P,sg):
    S,E,W=s_('sh',sg),s_('el',sg),s_('wr',sg); ax=n1(E-S); fr=np.array([0,-1,0.]); fr=n1(fr-ax*(fr@ax)); fo=n1(W-E); ut=np.array([sg,0,0.])
    a=rc(P,S,E,.047,.036); a=su(a,ell(P,S+ut*.010-np.array([0,0,.02],F),(.052,.056,.070)),.04); a=su(a,rc(P,S+ax*.10+fr*.016,S+ax*.21+fr*.016,.033,.027),.03); a=su(a,rc(P,S+ax*.07-fr*.016,S+ax*.20-fr*.014,.034,.026),.03)
    b=rc(P,E,W,.035,.0235); b=su(b,rc(P,E+fo*.03+ut*.010,E+fo*.13+ut*.004,.0355,.027),.03); b=su(b,rc(P,E+fo*.03-ut*.010+fr*.006,E+fo*.12-ut*.004,.033,.025),.03)
    return su(su(a,b,.03),hand(P,sg),.016)
def huvud(P,skagg=0):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
    h=ell(P,(0,.014,1.712),(.076,.097,.089)); h=su(h,ell(P,(0,-.030,1.668),(.063,.066,.088)),.04); h=su(h,ell(P,(0,-.036,1.612),(.047,.053,.036)),.03)
    h=su(h,rc(ab,(.054,.004,1.640),(.024,-.074,1.597),.017,.013),.025); h=su(h,ell(P,(0,-.083,1.593),(.021,.014,.016)),.018)
    h=su(h,ell(ab,(.042,-.066,1.664),(.023,.022,.016)),.022); h=su(h,rc(ab,(.004,-.091,1.703),(.036,-.080,1.707),.0095,.0085),.016)
    h=sx(h,-ell(ab,(.031,-.103,1.683),(.017,.017,.0125)),.012); h=su(h,ell(ab,(.031,-.077,1.683),(.0150,.0150,.0115)),.004)
    h=su(h,rc(P,(0,-.091,1.697),(0,-.112,1.660),.0080,.0100),.010); h=su(h,ell(P,(0,-.1135,1.655),(.0115,.0115,.0095)),.007); h=su(h,ell(ab,(.0115,-.103,1.652),(.0080,.0110,.0078)),.005)
    h=sx(h,-ell(ab,(.0062,-.111,1.6455),(.0035,.0050,.0035)),.003)
    h=su(h,ell(P,(0,-.088,1.625),(.026,.014,.018)),.014); h=su(h,rc(ab,(.001,-.1015,1.6295),(.019,-.0925,1.6265),.0048,.0030),.005); h=su(h,rc(ab,(0,-.1005,1.6185),(.016,-.0930,1.6200),.0062,.0036),.005); h=sx(h,-rc(ab,(0,-.1065,1.6242),(.021,-.0960,1.6240),.0018,.0012),.003)
    o=ell(ab,(.0790,.014,1.676),(.0085,.0205,.0320),rotx(.18)); o=sx(o,-ell(ab,(.0885,.011,1.679),(.0070,.0125,.0205),rotx(.18)),.005); h=su(h,o,.008)
    ha=rc(P,(0,.022,1.47),(0,.010,1.62),.0585,.0555); ha=su(ha,rc(ab,(.018,-.030,1.50),(.050,.012,1.625),.011,.012),.02); ha=su(ha,ell(P,(0,-.045,1.565),(.013,.014,.018)),.02); return su(h,ha,.028)
def bal(P):                          # bålen utan kläder
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
    t=ell(P,(0,.0,1.02),(.158,.108,.125)); t=su(t,ell(P,(0,.0,1.15),(.142,.100,.15)),.08); t=su(t,ell(P,(0,.004,1.33),(.168,.118,.165)),.08); t=su(t,ell(ab,(.075,-.060,1.365),(.078,.050,.055)),.05); t=su(t,ell(ab,(.090,.055,1.36),(.080,.055,.10)),.05)
    t=su(t,rc(ab,(.03,.022,1.49),(.165,.010,1.452),.050,.052),.05); return su(t,rc(P,(0,.02,1.42),(0,.016,1.54),.07,.058),.04)
def veck(P,f,a,s): return a*((brus(P*np.array([1,1,.45],F),f,s)-.5)+.5*(brus(P,f*2.3,s+7)-.5))
def troja(P,lang=False):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); S,E,W=[np.array(J[k],F) for k in('sh','el','wr')]; ax=n1(E-S); slut=S+ax*(.165 if not lang else .285)
    b=bal(P)-.012; b=su(b,ell(P,(0,0,.965),(.186,.138,.12)),.06); a=rc(ab,S,E,.065,.059) if not lang else su(rc(ab,S,E,.060,.047),rc(ab,E,W,.047,.038),.03); a=su(a,ell(ab,S+np.array([.008,0,-.012],F),(.064,.066,.074)),.03)
    if not lang: a=sx(a,pl(ab,slut,ax),.004); a=np.maximum(a,-sx(rc(ab,S+ax*.10,E,.0515,.0450),-pl(ab,slut-ax*.030,ax),.002))
    else: w=n1(W-E); a=sx(a,pl(ab,W-w*.016,w),.004); a=np.maximum(a,-sx(rc(ab,E,W+w*.05,.031,.0285),-pl(ab,W-w*.035,w),.002))
    t=su(b,a,.045); t=t+veck(P,16,.012,1)*np.clip((1.62-P[...,2])*3,0,1)
    t=sx(t,pl(P,(0,.012,1.528),(0,-.28,1)),.006); t=np.maximum(t,-rc(P,(0,.018,1.45),(0,.004,1.62),.066,.066)); kr=np.maximum(np.abs(rc(P,(0,.018,1.44),(0,.004,1.62),.0690,.0675))-.0032,np.maximum(pl(P,(0,.012,1.534),(0,-.28,1)),-pl(P,(0,.012,1.517),(0,-.28,1)))); t=su(t,kr,.003)
    return sx(t,-(P[...,2]-.925),.006)
def vast(P):                         # flytväst: skumpaneler, dragkedja, axelband, sidoband
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); y=P[...,1]; z=P[...,2]; x=ab[...,0]; k=bal(P)-.012
    ut=k-.047; skal=sx(ut,-(k-.004),.006)
    arm=ell(ab,(.225,.0,1.375),(.082,.135,.145)); hals=ell(P,(0,-.10,1.545),(.082,.15,.125)); halsb=ell(P,(0,.10,1.56),(.078,.12,.075))
    v=sx(skal,-(z-1.105),.022); v=sx(v,z-1.505,.02); v=sx(v,-arm,.022); v=sx(v,-hals,.022); v=sx(v,-halsb,.02)
    # sidorna öppna med band, fram delad av dragkedjan
    sida=box(ab,(.165,.0,1.18),(.07,.030,.40),.01); v=sx(v,-sida,.014); v=sx(v,-np.maximum(np.abs(P[...,0])-.0045,y),.010)
    # stoppade paneler med sömmar
    for zz in (1.205,1.298): v=v+.0095*np.exp(-((z-zz)/.0085)**2)*(np.abs(y)>.05)*(x<.15)
    v=v+.0085*np.exp(-((x-.078)/.0075)**2)*(z<1.36)*(y<0)
    ax=sx(sx(rc(ab,(.112,-.105,1.40),(.112,-.02,1.523),.020),np.abs(x-.112)-.021,.004),-(k-.006),.004); ax=su(ax,sx(sx(rc(ab,(.112,-.03,1.522),(.110,.115,1.42),.020),np.abs(x-.112)-.021,.004),-(k-.006),.004),.01); v=su(v,ax,.012)
    band=None
    for zz in (1.150,1.245):
        b=np.maximum(np.abs(k-.0165)-.0022,np.maximum(np.abs(z-zz)-.0125,np.abs(y)-.075)); band=b if band is None else np.minimum(band,b)
    ficka=sx(sx(np.abs(k-.058)-.012,box(P,(-.080,-.15,1.160),(.045,.09,.036),.012),.008),y,.004); lapp=sx(sx(np.abs(k-.057)-.006,box(P,(.080,-.15,1.315),(.022,.09,.022),.006),.004),y,.004)
    return v,band,ficka,lapp
def kedja(P):
    k=bal(P)-.012; z=P[...,2]; return np.maximum(np.maximum(np.abs(k-.036)-.004,np.abs(P[...,0])-.007),np.maximum(P[...,1],np.maximum(1.112-z,z-1.385)))
def shorts(P):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); H,K=[np.array(J[k],F) for k in('hip','kn')]; ax=n1(K-H)
    b=ell(P,(0,.004,.985),(.166,.118,.115)); b=su(b,ell(ab,(.075,.045,.92),(.088,.085,.085)),.04); a=rc(ab,H,K,.098,.086); a=su(a,rc(ab,H+ax*.2,K,.088,.090),.03); s=su(b,a,.035)+veck(P,14,.014,3)
    s=sx(s,-(P[...,2]-.625),.004); s=np.maximum(s,-np.maximum(rc(ab,H+ax*.1,K,.076,.077),P[...,2]-.665)); return sx(s,P[...,2]-1.035,.006)
def ben(P,sg):
    H,K,A=s_('hip',sg),s_('kn',sg),s_('an',sg); b=rc(P,H,K,.078,.050); b=su(b,ell(P,K+np.array([0,-.018,.005],F),(.040,.036,.048)),.03); v=rc(P,K,A,.045,.031); v=su(v,ell(P,K+np.array([sg*.004,.030,-.125],F),(.046,.042,.105)),.04); v=su(v,rc(P,K+np.array([0,-.028,-.06],F),A+np.array([0,-.022,.05],F),.020,.018),.02); b=su(b,v,.03)
    for q in(-1,1): b=su(b,ell(P,A+np.array([q*.028,0,.004],F),(.012,.013,.014)),.012)
    return b
def sko(P,sg):
    A=s_('an',sg); c=lambda x,y,z:A+np.array([sg*x,y,z],F); ut=su(ell(P,c(0,.018,-.040),(.040,.052,.048)),ell(P,c(.008,-.120,-.058),(.050,.095,.036)),.07); ut=su(ut,rc(P,c(0,-.03,-.02),c(0,.0,.050),.046,.041),.05); fot=su(ut,ell(P,c(.004,-.05,-.035),(.044,.085,.045)),.03)
    ovan=sx(sx(fot,-(P[...,2]-.022),.004),pl(P,c(0,0,.052),(0,.15,1)),.005); ovan=np.maximum(ovan,-np.maximum(rc(P,A,c(0,0,.12),.0385,.040),-(P[...,2]-A[2]-.030))); sula=sx(sx(fot-.0045,P[...,2]-.024,.003),-(P[...,2]-.0),.004); band=np.maximum(np.maximum(np.abs(fot-.002)-.0035,np.abs(P[...,1]-(A[1]-.055)+ (P[...,2]-.06)*.5)-.013),-(P[...,2]-.03)); return ovan,sula,band
def keps(P):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); k=su(ell(P,(0,.014,1.716),(.0860,.1040,.0930)),ell(P,(0,-.022,1.731),(.0700,.0730,.0700)),.03); v=np.arctan2(P[...,1]-.01,P[...,0]); k=k+.0016*np.exp(-(np.abs(np.sin(3*v))/.05)**2)*(P[...,2]>1.73); k=su(k,ell(P,(0,.004,1.8085),(.009,.009,.0045)),.003)
    kant=pl(P,(0,.0,1.722),(0,.06,-1)); d=sx(k,kant,.003); d=np.maximum(d,-(k+.0045)); d=np.maximum(d,-ell(P,(0,.125,1.752),(.030,.05,.022)))
    q=P-np.array([0,-.075,1.7285],F); sk=np.sqrt((q[...,0]/.080)**2+((q[...,1])/.108)**2)-1; zz=q[...,2]+4.3*q[...,0]**2*np.clip(-q[...,1]*14+.25,0,1)+.13*np.clip(-q[...,1],0,1)-.004; sk=np.maximum(sk*.08,np.abs(zz)-.0024); sk=np.maximum(sk,-(k+.002)); sk=np.maximum(sk,q[...,1]-.02)
    return d,sk
def glas(P):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); y=P[...,1]; e=ell(P,(0,-.018,1.690),(.0800,.0880,.075)); l=sx(np.abs(e)-.0016,box(ab,(.034,-.09,1.6835),(.0295,.055,.0205),.014),.002); b=np.maximum(np.maximum(np.abs(e)-.0028,np.abs(P[...,2]-1.7025)-.0035),np.maximum(ab[...,0]-.062,y+.03)); sk=rc(ab,(.0665,-.068,1.6985),(.0870,.016,1.694),.0034,.0030); sk=su(sk,rc(ab,(.0870,.014,1.694),(.0850,.042,1.674),.0030,.0024),.002); return l,su(np.minimum(b,sk),l+.0012,.001)
def har(P,lang=0):
    h=ell(P,(0,.018,1.709),(.0800,.0985,.090)); a=np.maximum(h+.0+.004*(brus(P,95,2)-.5),pl(P,(0,.0,1.735),(0,0,1))); a=np.maximum(a,-pl(P,(0,.012,1.69),(0,1,.35))); a=np.maximum(a,-(P[...,2]-(1.628-lang))); ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); return np.maximum(a,-ell(ab,(.086,.012,1.676),(.016,.024,.036)))
def skagg(P):
    ab=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1); h=huvud(P)-.0042+.005*(brus(P,120,4)-.5); m=su(ell(P,(0,-.060,1.592),(.062,.062,.036)),rc(ab,(.066,-.010,1.665),(.052,-.030,1.61),.017,.022),.02); m=su(m,rc(ab,(.004,-.098,1.6395),(.030,-.085,1.628),.0065,.008),.01); m=sx(m,-ell(P,(0,-.10,1.6235),(.021,.02,.0085)),.006); return sx(h,m,.006)

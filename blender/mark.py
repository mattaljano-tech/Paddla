# Vass, starr, blåbärsris och ormbunke till strandkanten, samma metod som träden
import sys,os,re
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'trad.py')).read(); i=src.index("T=[('gran1'"); j=src.index("def scen()"); exec(src[:i])
def stra(m,n,H,rad,cols,w,boj=.5,seg=6,topp=None):
    a=rng.random(n)*6.28; r=rad*np.sqrt(rng.random(n)); b=np.stack([r*np.cos(a),r*np.sin(a),np.zeros(n)-.05],1); h=H*(.55+.45*rng.random(n)); d=rng.random(n)*6.28; k=boj*(.3+.9*rng.random(n)); u=np.linspace(0,1,seg+1)
    P=b[:,None]+np.stack([np.cos(d)[:,None]*k[:,None]*h[:,None]*u**2,np.sin(d)[:,None]*k[:,None]*h[:,None]*u**2,h[:,None]*(u-.18*k[:,None]*u**2)],2); vr=rng.random(n)*6.28; s=np.stack([np.cos(vr),np.sin(vr),0*vr],1)[:,None]*(w*(1-u**1.6)[None,:,None]+.0015)
    A,B=P-s,P+s; q=np.stack([A[:,:-1],B[:,:-1],B[:,1:],A[:,1:]],2).reshape(-1,4,3); c=cols[rng.integers(0,len(cols),n)]; c=np.repeat(c,seg,0)*(np.tile(.45+.75*u[1:],n)[:,None])*(1+.12*rng.normal(size=(n*seg,1))); N=np.tile(np.array([[0,-.55,.75]]),(n*seg,1))+rng.normal(size=(n*seg,3))*.35; m.quads(q,np.clip(c,.002,1),nrm(N)); return P[:,-1],d
def vass(m):
    c=np.array([lin('#7d8a4a'),lin('#8f9a55'),lin('#6b7d40'),lin('#a39a63')]); t,_=stra(m,95,2.35,.62,np.array([lin('#8d8a55'),lin('#79803f')]),.006,.10)
    n=len(t); e=np.repeat(np.arange(n),5); f=.25+.65*rng.random(len(e)); a=rng.random(len(e))*6.28; p=t[e]*[1,1,0]+np.stack([0*f,0*f,t[e][:,2]*f],1); 
    for k in range(6): u0,u1=k/6,(k+1)/6; L=.55; g=lambda u:p+np.stack([np.cos(a)*L*u,np.sin(a)*L*u,(.42*u-.55*u**2)+0*a],1); s=np.stack([-np.sin(a),np.cos(a),0*a],1)*.013; Q=np.stack([g(u0)-s*(1-u0),g(u0)+s*(1-u0),g(u1)+s*(1-u1),g(u1)-s*(1-u1)],1); m.quads(Q,c[rng.integers(0,4,len(e))]*(.8+.3*rng.random((len(e),1))),nrm(np.tile([[0,-.6,.7]],(len(e),1))+rng.normal(size=(len(e),3))*.3))
    v=np.repeat(np.arange(n)[::2],26); m.blad(t[v]+rng.normal(size=(len(v),3))*[.025,.025,.07],nrm(rng.normal(size=(len(v),3))*.6+[.5,0,-.3]),.075,.012,var(lin('#6d5240'),len(v)),np.array([0,0,0]))
def starr(m): stra(m,420,.80,.42,np.array([lin('#61783a'),lin('#758a45'),lin('#8b9450'),lin('#a89c62')]),.0065,.75)
def ris(m,cs=None,H=.36,L=.045,w=.026,k=26,p=(.36,.32,.26,.06),R=.30):
    cs=np.array([lin('#4c6a2e'),lin('#5d7d38'),lin('#3d5727'),lin('#6f5a34')]) if cs is None else cs
    n=300; a=rng.random(n)*6.28; r=R*np.sqrt(rng.random(n)); b=np.stack([r*np.cos(a),r*np.sin(a),0*r],1); d=nrm(np.stack([np.cos(a)*.5,np.sin(a)*.5,1+0*a],1)*np.stack([r/R,r/R,1+0*r],1)+rng.normal(size=(n,3))*.2); h=(H*(1-.55*(r/R)**2)+.05)*(.6+.5*rng.random(n))
    e=np.repeat(np.arange(n),k); f=rng.random(len(e))**.7; q=b[e]+d[e]*(h[e]*f)[:,None]+rng.normal(size=(len(e),3))*.02; c=cs[rng.choice(4,len(e),p=p)]; c=np.where((f[:,None]<.55),cs[2],c); m.blad(q,nrm(rng.normal(size=(len(e),3))+[0,0,.4]),L,w,c*(.5+.7*f[:,None]),np.array([0,0,-.3]),.6)
def ljung(m): ris(m,np.array([lin('#a5688f'),lin('#8c5a7c'),lin('#56603a'),lin('#6b7345')]),.42,.035,.012,60,(.30,.25,.25,.20),.27)
T=[('vass',3,2.6,vass),('starr',4,1.1,starr),('ris',5,.9,ris),('ljung',6,.9,ljung)]
exec(src[j:].replace("int(512*SKALA)","int(512*SKALA)").replace("int(1024*SKALA)","int(512*SKALA)").replace("hojd/2-.25","hojd/2-.02").replace("To Min'].default_value=.22","To Min'].default_value=.35").replace("default_value=1.4","default_value=.25"))

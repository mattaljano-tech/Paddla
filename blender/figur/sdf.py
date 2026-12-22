# Skulptering med avståndsfunktioner: mjuka former som smälter ihop, sedan ett nät av ytan
import numpy as np
from skimage.measure import marching_cubes
F=np.float32
def V(*a): return np.array(a,F)
def n1(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def rc(p,a,b,r1,r2=None):           # avsmalnande kapsel
    r2=r1 if r2 is None else r2; a=np.asarray(a,F); b=np.asarray(b,F); ba=b-a; pa=p-a; h=np.clip(pa@ba/(ba@ba),0,1); return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
def ell(p,c,r,R=None):              # ellipsoid
    q=p-np.asarray(c,F); q=q@np.asarray(R,F).T if R is not None else q; r=np.asarray(r,F); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def box(p,c,h,r=0,R=None):          # låda med runda kanter
    q=p-np.asarray(c,F); q=q@np.asarray(R,F).T if R is not None else q; q=np.abs(q)-np.asarray(h,F)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def pl(p,c,n): return (p-np.asarray(c,F))@np.asarray(n1(n),F)      # negativ sida behålls
def su(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def sx(a,b,k): return -su(-a,-b,k)
def rotz(v): c,s=np.cos(v),np.sin(v); return np.array([[c,-s,0],[s,c,0],[0,0,1]],F)
def rotx(v): c,s=np.cos(v),np.sin(v); return np.array([[1,0,0],[0,c,-s],[0,s,c]],F)
def roty(v): c,s=np.cos(v),np.sin(v); return np.array([[c,0,s],[0,1,0],[-s,0,c]],F)
_r=np.random.default_rng(5); _G=_r.random((32,32,32)).astype(F)
def brus(p,f,s=0):                  # mjukt brus 0..1
    q=p*f+s; i=np.floor(q).astype(int); t=q-i; t=t*t*(3-2*t); i&=31; j=(i+1)&31; g=_G
    a=g[i[...,0],i[...,1],i[...,2]]*(1-t[...,0])+g[j[...,0],i[...,1],i[...,2]]*t[...,0]; b=g[i[...,0],j[...,1],i[...,2]]*(1-t[...,0])+g[j[...,0],j[...,1],i[...,2]]*t[...,0]
    c=g[i[...,0],i[...,1],j[...,2]]*(1-t[...,0])+g[j[...,0],i[...,1],j[...,2]]*t[...,0]; d=g[i[...,0],j[...,1],j[...,2]]*(1-t[...,0])+g[j[...,0],j[...,1],j[...,2]]*t[...,0]
    e=a*(1-t[...,1])+b*t[...,1]; f_=c*(1-t[...,1])+d*t[...,1]; return e*(1-t[...,2])+f_*t[...,2]
def nat(fn,lo,hi,h):                # ytan där fn=0: punkter, trianglar, normaler
    lo=np.asarray(lo,float); hi=np.asarray(hi,float); n=np.ceil((hi-lo)/h).astype(int)+1; ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]; out=np.empty(n,F)
    X,Y=np.meshgrid(ax[0],ax[1],indexing='ij'); 
    for k in range(0,n[2],24):
        z=ax[2][k:k+24]; P=np.stack([np.repeat(X[...,None],len(z),2),np.repeat(Y[...,None],len(z),2),np.broadcast_to(z,X.shape+(len(z),))],-1).astype(F); out[:,:,k:k+24]=fn(P)
    if out.min()>=0: raise ValueError('tom form')
    v,f,_,_=marching_cubes(np.pad(out,1,constant_values=1),0,spacing=(h,)*3); v=v+lo-h; e=h*.6; g=np.stack([fn((v+d*e).astype(F))-fn((v-d*e).astype(F)) for d in np.eye(3)],-1); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    if np.einsum('ij,ij->i',np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),g[f[:,0]]).sum()<0: f=f[:,::-1]
    return v,f,g

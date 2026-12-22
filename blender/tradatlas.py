import os,cv2,sys,numpy as np,OpenEXR
def las(p):
    c=OpenEXR.File(p).channels(); a=[np.asarray(v.pixels) for v in c.values()]
    if a[0].ndim==3: r=a[0]; return np.dstack([r[...,2],r[...,1],r[...,0],r[...,3]]).astype('f')
    return np.dstack([c[k].pixels for k in 'BGRA']).astype('f')
D=sys.argv[1]; O=['gran1','gran2','tall1','tall2','tall3','bjork1','bjork2','al1']; F=[];Nn=[]
def fyll(rgb,a):   # låt färgen fortsätta utanför kanten så att den inte blir ljus eller mörk på håll
    w=(a>.25).astype('f'); acc=rgb*w[...,None]; 
    for s in (3,9,27,81):
        b=cv2.blur(acc,(s,s)); bw=cv2.blur(w,(s,s)); m=(w<.5)&(bw>1e-4); rgb[m]=b[m]/bw[m][...,None]; w=np.maximum(w,m); acc=rgb*w[...,None]
    return rgb
for n in O:
    f=las(f'{D}/{n}_f.exr'); k=las(f'{D}/{n}_n.exr'); a=np.clip(f[...,3],0,1); f=fyll(f[...,:3]/np.maximum(a,1e-3)[...,None],a); k=k[...,:3]/np.maximum(k[...,3],1e-3)[...,None]; k=fyll(k,a)
    l=f@np.array([.07,.72,.21]); gron=(f[...,1]>f[...,2]*1.02); f=np.where(gron[...,None],(f*.72+l[...,None]*.28)*np.array([.82,.98,1.16]),f)   # olivgrönt som i svensk skog
    F.append(np.dstack([np.clip(f,0,1)**(1/2.2),a])); Nn.append(np.clip(k,0,1))
g=lambda L:np.vstack([np.hstack(L[:4]),np.hstack(L[4:])]); A=(g(F)*255+.5).astype('u1'); B=(g(Nn)*255+.5).astype('u1')   # yta: B=z(upp) G=y(djup) R=x
cv2.imwrite(D+'/trad.webp',A,[cv2.IMWRITE_WEBP_QUALITY,88]); cv2.imwrite(D+'/tradn.webp',B,[cv2.IMWRITE_WEBP_QUALITY,80]); h=A[...,3:]/255.; cv2.imwrite(D+'/prov.jpg',(A[...,:3]*h+np.array([215,200,180])*(1-h)).astype('u1')); print(A.shape,os.path.getsize(D+'/trad.webp'),os.path.getsize(D+'/tradn.webp'))

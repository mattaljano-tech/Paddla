# Sätter ihop lägerbilderna: båtens ruta läggs in mjukt i kajakbilden, sparar jpg, mask och info. python3 packa.py
import cv2,json,glob,os,numpy as np
S='/tmp/lag/stor/'; UT=os.path.dirname(os.path.abspath(__file__))+'/../../public/foto/lager/'; os.makedirs(UT,exist_ok=True); INFO={}
for f in sorted(glob.glob(S+'*_kajak.png')):
    v=os.path.basename(f)[:-10]; k=cv2.imread(f)[...,:3]
    for b in('kajak','sup','kanot'):
        im=k
        if b!='kajak':
            p=S+f'{v}_{b}.png'
            if not os.path.exists(p): continue
            a=cv2.imread(p,-1)[...,:3]; r=json.load(open(f'/tmp/lag/ruta_{b}.json')); rk=json.load(open('/tmp/lag/ruta_kajak.json')); r=[min(r[0],rk[0]),max(r[1],rk[1]),min(r[2],rk[2]),max(r[3],rk[3])]; n=len(k); g=.03; x0,x1,y0,y1=[int(q*n) for q in(max(0,r[0]-g),min(1,r[1]+g),1-min(1,r[3]+g),1-max(0,r[2]-g))]; m=np.zeros((n,n),'f4'); e=16; m[y0+e:y1-e,x0+e:x1-e]=1; m=cv2.GaussianBlur(m,(0,0),6); m[:y0+2]=0; m[y1-2:]=0; m[:,:x0+2]=0; m[:,x1-2:]=0; m=m[...,None]; im=(k*(1-m)+a*m+.5).astype('u1')
        cv2.imwrite(UT+f'{v}_{b}.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,84,cv2.IMWRITE_JPEG_OPTIMIZE,1,cv2.IMWRITE_JPEG_PROGRESSIVE,1])
    i=json.load(open(S+f'info_{v}.json')); INFO.setdefault(v.split('_')[0],{}).update(fire=i['fire'],hor=i['hor']); 
    if v.endswith('_guld'): INFO[v.split('_')[0]]['sun']=i['sun']
for b in('kajak','sup','kanot'):
    p=f'/tmp/lag/mask_{b}.png'
    if os.path.exists(p): M=cv2.imread(p,-1).astype('f4'); al=M[...,3:]/255; M=np.concatenate([M[...,:3]*1.,255-al*127],2); cv2.imwrite(UT+f'mask_{b}.png',cv2.resize(M,(700,700),interpolation=cv2.INTER_AREA).round().astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,9])
json.dump(INFO,open(UT+'info.json','w')); print(INFO)

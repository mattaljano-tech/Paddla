import base64,subprocess,sys,time,os
from playwright.sync_api import sync_playwright
mode,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); port=8300+os.getpid()%500
s=subprocess.Popen(['python3','-m','http.server',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=b.new_page(); pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto(f'http://localhost:{port}/film.html'); pg.evaluate(f'init({W},{H})')
    g=lambda t:base64.b64decode(pg.evaluate(f'grab({t})').split(',')[1])
    if mode=='s':
      from PIL import Image; import io
      T=[float(x) for x in sys.argv[4].split(',')]; n=len(T); c=int(sys.argv[5]); t0=time.time(); L=[Image.open(io.BytesIO(g(t))) for t in T]; print('s/frame',(time.time()-t0)/n)
      o=Image.new('RGB',(W*c,H*((n+c-1)//c)));[o.paste(i,(k%c*W,k//c*H)) for k,i in enumerate(L)]; o.save('st.jpg',quality=88)
    else:
      a,z,out=float(sys.argv[4]),float(sys.argv[5]),sys.argv[6]
      f=subprocess.Popen(f'ffmpeg -v error -y -f image2pipe -framerate 60 -c:v mjpeg -i - -c:v libx264 -crf {sys.argv[7]} -preset medium -pix_fmt yuv420p -r 60 tmp_{out}'.split(),stdin=subprocess.PIPE)
      for i in range(round(a*60),round(z*60)): f.stdin.write(g(i/60))
      f.stdin.close(); assert f.wait()==0; os.rename('tmp_'+out,out)
    b.close()
finally: s.kill()

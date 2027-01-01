"""Grade original Blender renders, retain readable shadows and a transferred-film texture."""
from pathlib import Path
import sys,numpy as np
from PIL import Image
from scipy.ndimage import median_filter,gaussian_filter
out=Path(__file__).resolve().parents[2]/'public/art'
for arg in sys.argv[1:]:
 i,file=arg.split(':',1)
 image=Image.open(file).convert('RGB');ar=np.asarray(image,dtype=np.float32)/255
 # Median rejects sparse Monte-Carlo highlights; guided smoothing preserves mechanical edges.
 med=median_filter(ar,size=(3,3,1),mode='nearest');a=.2*ar+.8*med
 smooth=gaussian_filter(a,sigma=(1.4,1.4,0));d=np.mean(abs(a-smooth),axis=-1,keepdims=True)
 weight=np.clip(1-d/.09,0,1)*.83;a=a*(1-weight)+smooth*weight
 y=np.mean(a*np.array([.64,2.1,.26]),axis=-1)
 lo=np.quantile(y,.004);hi=np.quantile(y,.998)
 a=np.clip((a-lo*.88)/max(.22,hi-lo*.88),0,1)
 lum=a@np.array([.21,.71,.08]);s=lum[...,None]
 # Restrained photochemical print: navy toe, discrete warm/silver highlights.
 sat={'1':.91,'2':.83,'3':.90}[i];a=a*sat+s*(1-sat)
 a=np.clip(a*.92+.02,0,1);a=.74*a+.26*a*a*(3-2*a)
 a+=np.array([-.012,.003,.022])[None,None,:]*(1-s)**2
 yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]];r=((xx/a.shape[1]-.5)*1.7)**2+((yy/a.shape[0]-.5)*1.4)**2
 a*=1-.12*np.clip(r,0,1)[...,None]
 noise=np.random.default_rng(121+int(i)).normal(0,.0026,y.shape)
 a=np.clip(a+noise[...,None],0,1)
 final=Image.fromarray((a*255+.5).astype('uint8'));final.save(out/f'chapter{i}.webp','WEBP',quality=87,method=6)
 print(i,final.size,(out/f'chapter{i}.webp').stat().st_size)

"""Encode original scene as a compact WebP and retain cinematic color/film detail."""
from PIL import Image,ImageEnhance,ImageFilter,ImageChops
from pathlib import Path
import sys
src=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/izkeser-c02.png')
dst=Path('public/art/cinematic/c02-scene.webp')
im=Image.open(src).convert('RGB')
# A gentle denoise corrects the CPU build's unavailable OIDN without changing content.
im=Image.blend(im,im.filter(ImageFilter.MedianFilter(3)),.5)
im=ImageEnhance.Contrast(im).enhance(1.07)
im=ImageEnhance.Color(im).enhance(.93)
# Slight vignette, as on an editorial film still.
mask=Image.new('L',im.size)
pixels=mask.load();w,h=im.size
for y in range(h):
    for x in range(w):
        d=((x-w/2)/(w*.58))**2+((y-h/2)/(h*.70))**2
        pixels[x,y]=int(max(150,255-max(0,d-.22)*57))
im=ImageChops.multiply(im,Image.merge('RGB',(mask,mask,mask)))
dst.parent.mkdir(parents=True,exist_ok=True)
im.save(dst,'WEBP',quality=85,method=6)
print(dst,im.size,dst.stat().st_size)

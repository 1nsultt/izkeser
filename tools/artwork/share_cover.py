"""Build a spoiler-free group-chat preview. The source illustration ships with the project."""
from PIL import Image,ImageDraw,ImageFont,ImageOps
from pathlib import Path
import subprocess,tempfile,os
project=Path(__file__).resolve().parents[2];art=project/'public/art'
im=Image.new('RGB',(1200,630),'#17242c')
poster=ImageOps.fit(Image.open(art/'chapter1.webp').convert('RGB'),(730,550),Image.Resampling.LANCZOS,centering=(.70,.46))
im.paste(poster,(470,40));d=ImageDraw.Draw(im)
for x in range(470,590):
 alpha=(1-(x-470)/120)**2
 for y in range(40,590):
    old=im.getpixel((x,y));im.putpixel((x,y),tuple(round((1-alpha)*o+alpha*k) for o,k in zip(old,(23,36,44))))
def font(n,b=False,mono=False):
    base=Path('/usr/share/fonts/truetype/dejavu')
    file='DejaVuSansMono.ttf' if mono else 'DejaVuSansCondensed-Bold.ttf' if b else 'DejaVuSans.ttf'
    return ImageFont.truetype(str(base/file),n)
for y in (10,603):
 for x in range(21,1194,36):d.rounded_rectangle((x,y,x+19,y+12),3,fill='#35474c')
d.rectangle((54,81,374,111),fill='#c85242');d.text((65,86),'ДЕТЕКТИВНЫЙ СЕРИАЛ',font=font(17,mono=True),fill='#fff0db')
d.text((50,185),'ІЗКЕСЕР',font=font(78,True),fill='#efe7cd',stroke_width=0)
d.text((55,290),'КҮН САЙЫН ЖАҢА ЖҰМБАҚ',font=font(21,mono=True),fill='#c5a56d',stroke_width=0)
d.rectangle((58,397,130,404),fill='#c85242')
d.text((56,433),'Открой улики.',font=font(30),fill='#e6e0d3')
d.text((56,477),'Докажи свою версию.',font=font(30),fill='#e6e0d3')
d.text((56,554),'ВЫМЫШЛЕННЫЕ ИСТОРИИ  /  СЕЗОН 01',font=font(14,mono=True),fill='#adbbba')
im.save(art/'share-cover.jpg',quality=85,optimize=True,progressive=True)

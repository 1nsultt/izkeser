"""Check integrity and separate proof art from documentary case media. Run after all renders."""
from pathlib import Path
from hashlib import sha256
from xml.etree.ElementTree import parse
from PIL import Image
import json,re
project=Path(__file__).resolve().parents[2];art=project/'public/art'
files=[art/f'chapter{i}.webp' for i in range(1,4)]+[art/f'c{i:02}.svg' for i in range(1,25)]+[art/'favicon.svg',art/'icon-192.png',art/'icon-512.png',art/'share-cover.jpg']
seen=set();titles=set();result=[]
for p in files:
    data=p.read_bytes();h=sha256(data).hexdigest();assert h not in seen,f'duplicate asset: {p.name}';seen.add(h)
    rec={'name':p.name,'bytes':len(data),'sha256':h}
    if p.suffix=='.svg':
        root=parse(p).getroot();assert root.tag.endswith('}svg')
        assert not re.search(r'<script|<foreignObject|javascript:|onload=|(?:href|src)="(?:https?:|data:|//)',data.decode(),re.I)
        if re.match(r'c[0-9]{2}',p.name):
            t=root.find('{http://www.w3.org/2000/svg}title').text
            assert t not in titles;titles.add(t);assert root.attrib['viewBox']=='0 0 480 240';rec['title']=t.split(' — ')[0]
    else:
        with Image.open(p) as im:
            expected=(1440,810) if p.suffix=='.webp' else (1200,630) if p.suffix=='.jpg' else ((192,192) if '192' in p.name else (512,512))
            assert im.size==expected and len(im.convert('L').getcolors(256))>20
            rec['size']=list(im.size)
        with Image.open(p) as check:check.verify()
    result.append(rec)
assert len(result)==31 and len(titles)==24
print(json.dumps({'verified_assets':len(result),'all_distinct':True,'assets':result},ensure_ascii=False,indent=2))

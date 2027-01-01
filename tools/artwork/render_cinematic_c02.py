"""Fictional establishing shot, not an evidence reconstruction. Original Blender geometry."""
from pathlib import Path
from math import radians
src=Path(__file__).with_name('render_covers.py')
exec(compile(src.read_text().split('def cinema():')[0],str(src),'exec'))
scene.cycles.use_denoising=False
world('#a4b9c4',.65)
pave=mat('Warm grey square granite','#aab0aa',.87,0,.30,28)
seam=mat('Paving joint','#414950',.95); sand=mat('Reconstructed sandstone','#c1a589',.72,0,.26,34)
sand2=mat('Darker sandstone','#9c8170',.84,0,.23,50); stucco=mat('Warm stucco','#dfc3a6',.82,0,.18,45)
white=mat('Carved cream limestone','#d8d0ba',.65,0,.20,65); brick=mat('Oxide plaster','#9d6250',.78,0,.23,32)
window=mat('Reflective evening glazing','#3a6268',.24,.28,.09,75); windowdark=mat('Shadowed glazing','#243840',.17,.35)
iron=mat('Iron balcony rail','#303d40',.45,.55,.12,70); roof=mat('Slate tile','#546467',.7,.2,.24,40)
trunk=mat('Tree bark','#584337',.89,0,.27,32); grass=mat('Park planting','#55675a',.96,0,.25,11)
foliage=[mat('Foliage '+str(i),c,.83,0,.5,14) for i,c in enumerate(['#4f6550','#596a4e','#61734f','#728349','#7d8551'])]
lampglass=mat('Soft lantern glass','#f1d9ac',.3,.0,.01,30,1.8)
gold=mat('Patinated brass','#a28a52',.4,.6,.18,90)
box('Paved public square',(0,4,-.16),(45,54,.3),pave)
for y in range(-20,28):
    box('Stone course seam',(0,y,-.003),(45,.022,.014),seam)
for x in range(-22,23,2):
    box('Street paver running joint',(x,4,-.002),(.017,54,.014),seam)
for i in range(-8,9):
    box('Long pale architectural band',(i*1.4,-10,.002),(1.0,.42,.017),white)
def arch_window(x,y,z,w,h,glaze):
    # Repeated pilasters and tall recessed windows
    box('Lintel surround',(x,y,z),(w+.32,.17,h+.28),white,.04)
    box('Window recess',(x,y-.10,z),(w,.17,h),iron,.02)
    box('Window pane',(x,y-.205,z),(w-.14,.055,h-.15),glaze,.015)
    for a in (-1,1):
        box('Window vertical muntin',(x+a*w*.18,y-.245,z),(.038,.045,h-.1),white)
    box('Window crossbar',(x,y-.245,z+.20),(w-.08,.048,.05),white)
    box('Stone sill',(x,y-.19,z-h/2-.06),(w+.41,.38,.17),white,.036)
def facade(cx,y,w,h,m):
    box('Masonry street block',(cx,y+2,h/2),(w,4,h),m,.08)
    for z in (3.45,6.70,h-.17):
        box('Continuous cornice',(cx,y-.08,z),(w+.16,.46,.21),white,.034)
        box('Shadow cornice',(cx,y-.19,z+.18),(w+.20,.52,.14),sand2,.015)
    for k in range(round(w/2.25)):
        x=cx-w/2+1.1+k*2.25
        if x>cx+w/2-.65: continue
        arch_window(x,y,1.80,1.12,2.35,windowdark)
        for z in (4.9,8.1):
            arch_window(x,y,z,1.08,1.95,window)
            if (k+int(cx))%3==0 and z>6:
                box('Balcony slab',(x,y-.37,z-.99),(1.77,.88,.17),white,.035)
                for q in range(9):
                    xq=x-.78+q*.195
                    cyl('Cast iron baluster',(xq,y-.78,z-.92),(xq,y-.78,z-.24),.025,iron,N=8)
                box('Balcony rail',(x,y-.78,z-.23),(1.76,.075,.075),iron,.015)
    box('Slate eaves',(cx,y+1.8,h+.08),(w+.6,4.8,.45),roof,.045)
    for ix in (-1,1):
        box('End pilaster',(cx+ix*(w/2-.26),y-.14,h/2),(.33,.29,h),white,.025)
facade(-12.9,18,14.0,9.8,stucco)
facade(12.7,18,15.4,9.8,brick)
facade(-25,22,10,10.5,sand2)
facade(26,23,10,11,stucco)
# Characterful, fictional clock pavilion. Ornament face is abstract and detached from evidence.
box('Clock pavilion platform',(0,16,.18),(5.65,4.8,.38),white,.10)
for zz,ww in ((.48,4.7),(.74,4.15),(1,3.8)):
    box('Stepped plinth',(0,16,zz),(ww,ww*.83,.32),sand2,.06)
box('Square clock tower lower masonry',(0,16,4),(3.65,3.15,5.8),sand,.09)
for sx in (-1,1):
    box('Tower pilaster',(sx*1.58,14.34,3.9),(.27,.23,5.62),white,.035)
box('Tall narrow decorative recess',(0,14.35,3.52),(1.14,.15,3.7),white,.04)
box('Recess shadow',(0,14.247,3.55),(.83,.1,3.32),windowdark,.04)
for zz,ww in ((6.75,4.05),(7.0,4.23),(7.3,4.0),(9.9,4.24),(10.18,4.43)):
    box('Carved pavilion cornice',(0,16,zz),(ww,ww*.89,.21),white,.03)
box('Clock face pavilion',(0,16,8.52),(3.74,3.25,2.37),sand2,.05)
clockface=mat('Abstract glazed slate dial','#365853',.51,.25)
for y,s in [(14.35,-1),(17.65,1)]:
    cyl('Unmarked clock dial',(0,y,8.52),(0,y+s*.09,8.52),1.09,clockface,N=56)
    ring('Brass clock rim',(0,y+s*.10,8.52),1.17,1.06,.10,gold,'Y',60)
    # Stylised ticks, no hands, no meaningful text or angle (not evidence).
    for i in range(12):
        a=i*pi/6
        ca,sa=cos(a),sin(a)
        cyl('Decorative indexes',(ca*.79,y+s*.15,8.52+sa*.79),(ca*.91,y+s*.15,8.52+sa*.91),.018,gold,N=8)
mesh('Copper pyramid roof',[(-2.13,14.0,10.29),(2.13,14.0,10.29),(2.13,18.0,10.29),(-2.13,18.0,10.29),(0,16,12.12)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],roof)
cyl('Capped finial',(0,16,12.0),(0,16,12.65),.085,gold,r2=.025)
# Park plantings, lights, benches and tree geometry
rng=random.Random(860)
def lampstand(x,y):
    cyl('Cast base',(x,y,.02),(x,y,.38),.19,iron,r2=.14,N=18)
    cyl('Decorative pole',(x,y,.38),(x,y,3.2),.05,iron,r2=.035,N=12)
    cyl('Cap',(x,y,3.24),(x,y,3.36),.19,iron,r2=.11,N=18)
    cyl('Lantern globe',(x,y,3.36),(x,y,3.74),.15,lampglass,r2=.18,N=14)
    cyl('Lantern crown',(x,y,3.74),(x,y,3.94),.21,iron,r2=.025,N=14)
for x,y in [(-7,10),(7,10),(-13,1),(13,1),(-8,-8),(9,-9)]: lampstand(x,y)
for side in (-1,1):
    for y0 in (-1,9):
        x=side*10.3
        box('Limestone raised garden border',(x,y0,.24),(5.0,3.25,.48),white,.14)
        box('Garden soil',(x,y0,.49),(4.67,2.95,.08),grass,.05)
        for i in range(2):
            xx=x+(i-.5)*2.16; yy=y0+rng.uniform(-.42,.42)
            height=rng.uniform(3.75,4.5)
            cyl('Tree trunk',(xx,yy,.46),(xx+.13,yy,height),.12,trunk,r2=.055,N=14)
            for k in range(6):
                a=k*pi/3+rng.random()*.45
                r=rng.uniform(.40,1.15); z=height+rng.uniform(-.50,.52)
                cyl('Tree branch',(xx,yy,height-1),(xx+cos(a)*r,yy+sin(a)*r,z),.052,trunk,r2=.012,N=9)
            for k in range(24):
                a=rng.uniform(0,2*pi); r=rng.uniform(.1,1.45)
                z=height+rng.uniform(-.75,.95)
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=rng.uniform(.42,.73),location=(xx+cos(a)*r,yy+sin(a)*r,z))
                o=bpy.context.object; o.name='Sculptural leaf cluster'; o.scale=(1.2,1.0,.84);o.data.materials.append(rng.choice(foliage))
                for f in o.data.polygons:f.use_smooth=True
for x,y in [(-5,5),(5,5),(-15,11),(15,11)]:
    for xx in (x-.76,x+.76):
        for yy in (y-.22,y+.22):cyl('Bench leg',(xx,yy,.03),(xx,yy,.45),.044,iron,N=9)
    for k in range(5):
        box('Walnut seat plank',(x,y-.25+k*.12,.47),(2.05,.10,.085),wood,.025)
    for k in range(4):box('Walnut backrest',(x,y+.29,.64+k*.13),(2.05,.07,.10),wood,.022)
# Sky's low sun with long shadows
sun=lamp('Low warm evening sun',(-18,-16,11),(0,4,0),2.4,'#ffddbb',2,'SUN');sun.data.angle=.16
lamp('Soft cool ambient',(-5,-7,8),(0,11,4),950,'#bbd2e6',8)
camera((-7.6,-18.0,2.5),(1.5,16,5.5),32)
bpy.ops.render.render(write_still=True)

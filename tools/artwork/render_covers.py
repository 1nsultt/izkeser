"""Art direction for Дело дня: three entirely original procedural miniature sets.
Run: blender -b -P tools/artwork/render_covers.py -- 1 /tmp/case-cover-1.png 1440.
All sets, props, typography placement and materials are constructed here, no downloaded assets.
"""
import bpy, math, random, os, sys
from mathutils import Vector
from math import sin, cos, pi
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
chapter=int(argv[0]) if argv else 1
out=argv[1] if len(argv)>1 else '/tmp/case-cover.png'
res=int(argv[2]) if len(argv)>2 else 1440
samples=int(argv[3]) if len(argv)>3 else 18
rng=random.Random(670+chapter)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=samples;scene.cycles.use_denoising=False
scene.cycles.max_bounces=5;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=2;scene.cycles.volume_bounces=1
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=res;scene.render.resolution_y=round(res*9/16);scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.render.filepath=out
scene.view_settings.view_transform='AgX'
def rgb(h):
    if not isinstance(h,str):return (*h,1)
    v=[int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)]
    return (*[((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in v],1)
def mat(name,h,rough=.6,metal=0,bump=.0,scale=90,glow=0,wood=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links
    p=n.get('Principled BSDF');color=rgb(h);p.inputs['Base Color'].default_value=color;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if glow:p.inputs['Emission Color'].default_value=color;p.inputs['Emission Strength'].default_value=glow
    if bump:
        tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=3;tex.inputs['Roughness'].default_value=.75
        if wood:
            coord=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeVectorMath');mp.operation='MULTIPLY';mp.inputs[1].default_value=(.24,4.5,2.5);L.new(coord.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],tex.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=tuple((c*.59 if j<3 else 1) for j,c in enumerate(color))
        ramp.color_ramp.elements[1].position=.87;ramp.color_ramp.elements[1].color=tuple((min(1,c*1.35+.012) if j<3 else 1) for j,c in enumerate(color))
        L.new(tex.outputs['Fac'],ramp.inputs[0]);L.new(ramp.outputs['Color'],p.inputs['Base Color'])
        b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.03
        L.new(tex.outputs['Fac'],b.inputs['Height']);L.new(b.outputs['Normal'],p.inputs['Normal'])
    return m
def emission(name,h,power=1):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links;n.clear()
    o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission');e.inputs['Color'].default_value=rgb(h);e.inputs['Strength'].default_value=power;L.new(e.outputs[0],o.inputs['Surface']);return m
def mesh(name,verts,faces,m,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.materials.append(m);data.update()
    if smooth:
        for f in data.polygons:f.use_smooth=True
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);return obj
cache={}
def box(name,loc,size,m,bev=0,rot=None):
    key=('box',tuple(size),m.name,bev)
    if key not in cache:
        sx,sy,sz=[v*.5 for v in size]; pts=[(x*sx,y*sy,z*sz) for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
        o=mesh(name,pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
        if bev:
            b=o.modifiers.new('Machined rounded edge','BEVEL');b.width=bev;b.segments=3
            norm=o.modifiers.new('Planar normals','WEIGHTED_NORMAL');norm.keep_sharp=True
        cache[key]=o
    else:
        o=cache[key].copy();scene.collection.objects.link(o);o.name=name
    o.location=loc
    if rot:o.rotation_euler=rot
    else:o.rotation_euler=(0,0,0)
    return o
def cyl(name,a,b,r,m,r2=None,N=28):
    A=Vector(a);B=Vector(b);v=B-A;length=v.length
    if length<1e-5:return None
    r2=r if r2 is None else r2
    key=('cyl',round(length,5),r,r2,N,m.name)
    if key not in cache:
        pts=[(rr*cos(2*pi*i/N),rr*sin(2*pi*i/N),z) for rr,z in [(r,-length/2),(r2,length/2)] for i in range(N)]
        faces=[tuple(reversed(range(N))),tuple(range(N,N*2))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
        o=mesh(name,pts,faces,m)
        for p in list(o.data.polygons)[2:]:p.use_smooth=True
        cache[key]=o
    else:
        o=cache[key].copy();scene.collection.objects.link(o);o.name=name
    o.location=(A+B)*.5;o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def ring(name,center,ro,ri,thick,m,axis='X',N=60):
    pts=[];faces=[]
    for depth,rad in [(-thick*.5,ro),(.5*thick,ro),(.5*thick,ri),(-.5*thick,ri)]:
        for k in range(N):
            u=cos(2*pi*k/N)*rad;v=sin(2*pi*k/N)*rad
            local=(depth,u,v) if axis=='X' else (u,depth,v) if axis=='Y' else (u,v,depth)
            pts.append(tuple(center[i]+local[i] for i in range(3)))
    for j in range(4):
        for k in range(N):
            a=j*N+k;b=j*N+(k+1)%N;c=((j+1)%4)*N+(k+1)%N;d=((j+1)%4)*N+k;faces.append((a,b,c,d))
    return mesh(name,pts,faces,m)
def curve(name,pts,r,m,smooth=False):
    cr=bpy.data.curves.new(name,'CURVE');cr.dimensions='3D';cr.resolution_u=8;cr.bevel_depth=r;cr.bevel_resolution=2
    if smooth:
        s=cr.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
        for p,v in zip(s.bezier_points,pts):p.co=v;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    else:
        s=cr.splines.new('POLY');s.points.add(len(pts)-1)
        for p,v in zip(s.points,pts):p.co=(*v,1)
    obj=bpy.data.objects.new(name,cr);scene.collection.objects.link(obj);cr.materials.append(m);return obj
def lamp(name,loc,target,energy,color,size=2,kind='AREA',spot=.7):
    d=bpy.data.lights.new(name,kind);d.energy=energy;d.color=rgb(color)[:3]
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc
    if kind=='AREA':d.shape='DISK';d.size=size
    if kind=='SPOT':d.spot_size=spot;d.spot_blend=.65;d.shadow_soft_size=size
    if kind=='POINT':d.shadow_soft_size=size
    if target is not None:o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    return o
def camera(loc,target,lens):
    d=bpy.data.cameras.new('Director camera');o=bpy.data.objects.new('Director camera',d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;scene.camera=o;d.clip_end=170
def world(color,strength):
    w=bpy.data.worlds.new('Ambient');scene.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background');b.inputs['Color'].default_value=rgb(color);b.inputs['Strength'].default_value=strength
def volume(name,loc,size,density,h):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links;n.clear();o=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeVolumeScatter');p.inputs['Color'].default_value=rgb(h);p.inputs['Density'].default_value=density;p.inputs['Anisotropy'].default_value=.22;L.new(p.outputs[0],o.inputs['Volume']);return box(name,loc,size,m)
def flat(name,pts,m):
    return mesh(name,pts,[tuple(range(len(pts)))],m)
def text3(name,txt,loc,size,m,align='LEFT',rot=(pi/2,0,0)):
    c=bpy.data.curves.new(name,'FONT');c.body=txt;c.size=size;c.align_x=align;c.extrude=.0005;c.materials.append(m)
    ob=bpy.data.objects.new(name,c);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=rot;return ob
ink=mat('Oil black enamel','#202727',.28,.48,.12,32);brass=mat('Aged nickel brass','#a39061',.32,.74,.12,68)
steel=mat('Cold brushed steel','#9ca5a4',.29,.84,.12,125);darksteel=mat('Wrought iron','#393e40',.45,.65,.23,95)
wood=mat('Worn walnut','#48382e',.46,.0,.2,5,wood=True);paper=mat('Archive paper','#ddd3ad',.75,.0,.12,90)
glass=mat('Lens reflectance','#668683',.10,.65)
def cinema():
    world('#5b7484',.14)
    velvet=mat('Claret mohair','#652c32',.78,0,.15,140)
    velvet2=mat('Old gold piping','#b78556',.48,.2)
    wall=mat('Dark teal acoustic felt','#344147',.9,0,.36,22)
    screen=mat('Pearlescent projection screen','#efd69f',.8,0,.14,160,.34)
    drape=mat('Stage velvet','#783d39',.83,0,.26,64);light=emission('Incandescent','#ffbc65',5)
    box('Auditorium floor',(0,6,-.16),(17,25,.32),wood)
    box('Far wall',(0,17,4),(17,.4,8.5),wall);box('Left wall',(-8.,5,4),(.3,24,8.5),wall);box('Right wall',(8.,5,4),(.3,24,8.5),wall)
    box('Stage',(-1,15.2,.43),(14,3.3,.86),wood,.08)
    box('Gilt proscenium',(-1,16.1,4.0),(11.4,.24,5.63),brass,.12);box('Broad black frame',(-1,15.94,4),(11.13,.15,5.37),ink,.09);box('Silver screen',(-1,15.82,4),(10.78,.075,5.02),screen,.06)
    for side in [-1,1]:
        for k in range(16):
            x=-1+side*(5.73+k*.11);cyl('Curtain pleat',(x,15.5+.07*sin(k*.96),.74),(x,15.52,7.12),.135,drape,N=12)
        for y in [-1.,4.5,10.3]:
            x=side*7.82
            for j in range(4):box('Wall moulding',(x-side*j*.013,y+j*.07,3.5),(.07,.025,6.7),brass,.006)
            box('Sconce base',(x,y-.6,3.8),(.08,.3,.58),brass,.035);box('Sconce lens',(x-side*.085,y-.6,3.8),(.10,.16,.38),light,.03)
            lamp('Sconce glow',(x-side*.22,y-.65,3.8),None,55,'#ffbb70',.3,'POINT')
    for row in range(7):
        y=2.1+row*1.65
        for col in range(-5,6):
            if col==0:continue
            x=col*1.04;z=.12+(6-row)*.055
            box('Seat back',(x,y,z+.95),(.87,.24,1.04),velvet,.135,(-.095,0,0))
            box('Seat back trim',(x,y+.145,z+.95),(.88,.055,1.03),wood,.11,(-.095,0,0))
            box('Seat pan',(x,y+.43,z+.53),(.85,.76,.20),velvet,.095)
            for sign in [-1,1]:
                box('Bentwood arm',(x+sign*.46,y+.28,z+.76),(.085,.76,.085),wood,.036);cyl('Seat support',(x+sign*.34,y+.15,z),(x+sign*.34,y+.15,z+.52),.045,darksteel,N=8)
            box('Number plate',(x,y-.143,z+.94),(.135,.015,.055),brass,.01)
    # Projection bench and the projector rose toward the right foreground.
    box('Projection bench',(2.34,-2.05,.69),(3.4,2.82,.18),wood,.045)
    for x in [.9,3.7]:
        for y in [-3.20,-.9]:box('Bench leg',(x,y,.2),(.17,.17,.8),darksteel,.02)
    box('Projector sled',(2.30,-1.8,.84),(1.20,2.04,.19),ink,.075)
    box('Gearbox',(2.27,-1.66,1.44),(.8,1.46,1.01),ink,.125)
    box('Lamp housing',(2.22,-2.45,1.55),(.94,.85,.87),darksteel,.10)
    for k in range(13):box('Heat fins',(2.22,-2.79+k*.056,2.02),(.74,.022,.13),ink,.008)
    for k in range(9):box('Painted housing vent',(2.707,-2.73+k*.067,1.59),(.015,.034,.36),ink,.009)
    for xx in [1.925,2.625]:
        for yy in [-2.4,-1.14]:cyl('Gearcase screw',(xx,yy,1.951),(xx,yy,1.972),.034,brass,N=10)
    for j,(y0,y1,r,mt) in enumerate([(-.99,-.77,.27,brass),(-.77,-.56,.225,ink),(-.56,-.51,.245,brass),(-.51,-.29,.18,darksteel),(-.29,-.23,.20,brass),(-.231,-.219,.158,light)]):cyl('Lens barrel',(2.24,y0,1.65),(2.24,y1,1.65),r,mt)
    def reel(y,z,rad,full):
        cyl('Reel arm',(2.12,-1.77,1.90),(2.12,y,z),.115,ink,N=12)
        cyl('Spindle',(1.99,y,z),(2.46,y,z),.076,steel)
        cyl('Wound celluloid',(2.24,y,z),(2.40,y,z),rad*full,wood,N=64)
        for x in [2.20,2.43]:
            ring('Rolled reel rim',(x,y,z),rad,rad*.91,.032,brass)
            for k in range(7):
                a=k*2*pi/7+.17
                cyl('Reel rib',(x,y+rad*.15*cos(a),z+rad*.15*sin(a)),(x,y+rad*.94*cos(a+.13),z+rad*.94*sin(a+.13)),.038,brass,N=8)
            ring('Reel hub',(x,y,z),rad*.23,rad*.105,.04,darksteel,N=32)
    reel(-2.48,2.87,.73,.57);reel(-.98,2.89,.68,.31)
    curve('Threaded film path',[(2.4,-2.21,2.48),(2.4,-2.05,2.12),(2.4,-1.45,1.85),(2.4,-.99,2.2),(2.4,-.75,2.69)],.018,wood)
    box('Serial plate',(2.681,-1.57,1.47),(.013,.53,.21),brass,.012)
    for k in range(3):box('Plate engraving',(2.69,-1.57,1.53-k*.055),(.011,.35-k*.04,.012),ink)
    for yy in [-1.98,-1.40,-1.13]:
        cyl('Dial',(2.675,yy,1.11),(2.721,yy,1.11),.064,brass,N=20)
    # Practical beam uses volume scattering, not an opaque triangular graphic.
    # The lamp is elevated in the booth, so the projection clears the audience.
    for ob in list(scene.objects):
        if any(ob.name.startswith(k) for k in ('Projector sled','Gearbox','Lamp housing','Heat fins','Painted housing vent','Gearcase screw','Lens barrel','Reel arm','Spindle','Wound celluloid','Rolled reel rim','Reel rib','Reel hub','Threaded film path','Serial plate','Plate engraving','Dial')):
            ob.location.z+=.60
    box('Booth riser',(2.28,-1.88,1.075),(1.35,1.99,.60),wood,.038)
    textureink=mat('Silver leader ink','#a09882',.85,0,.04)
    ring('Film countdown ring',(-1,15.766,4.0),1.65,1.62,.012,textureink,'Y',96)
    ring('Film countdown second ring',(-1,15.76,4.0),1.54,1.52,.013,textureink,'Y',96)
    text3('Last frame numeral','3',(-1.,15.731,3.29),2.00,textureink,'CENTER')
    box('Printed crosshair',(-1,15.755,4),(10.73,.008,.012),textureink)
    box('Printed crosshair vertical',(-1,15.755,4),(.012,.01,4.98),textureink)
    for k in range(6):
        box('Deco screen cap',(-1,16.0,6.84+k*.077),(11.5-k*.27,.22,.045),brass,.015)
    for yy in (2.,5.2,8.5,11.8):
        box('Ceiling beam',(0,yy,7.35),(15.8,.18,.16),darksteel,.025)
    volume('Fine ambient haze',(-.2,7,3.7),(15.6,21.0,7.4),.002,'#b6bdc1')
    fog=bpy.data.materials.new('Conical beam path');fog.use_nodes=True;nn=fog.node_tree.nodes;ll=fog.node_tree.links;nn.clear()
    vv=nn.new('ShaderNodeVolumeScatter');vv.inputs['Density'].default_value=.040;vv.inputs['Anisotropy'].default_value=.16;vv.inputs['Color'].default_value=rgb('#f4e3bb')
    oo=nn.new('ShaderNodeOutputMaterial');ll.new(vv.outputs[0],oo.inputs['Volume'])
    cyl('Projector beam field',(2.24,-.17,2.25),(-1,15.75,4),.02,fog,2.45,80)
    lamp('35mm source',(2.24,-.18,2.25),(-1.,15.7,4.0),4900,'#ffcf82',.032,'SPOT',.63)
    lamp('Amber key',(4.35,-3.0,5.4),(2.3,-1.8,1.8),480,'#ffd797',2.7)
    lamp('Cold booth window',(-2.5,-2.8,5.4),(2.3,-1.8,1.9),650,'#97bace',3.2)
    lamp('Screen bounce',(-1.,13.5,4.1),(-1.,6,1),780,'#f5c584',5)
    lamp('Balcony fill',(-3.7,4.4,6.8),(0,7,0),650,'#83aab3',5)
    camera((-.95,-8.5,3.60),(-.07,5.3,3.05),30)
def quay():
    world('#8fadb9',.34)
    # Daybreak gradient: cool zenith, pale-gold horizon and blue reflections.
    wn=scene.world.node_tree.nodes;wl=scene.world.node_tree.links
    sky=wn.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=.105;sky.sun_rotation=3.8;sky.sun_disc=False
    wl.new(sky.outputs[0],wn.get('Background').inputs['Color']);wn.get('Background').inputs['Strength'].default_value=.33
    wet=mat('Wet pier wood','#554236',.32,.0,.33,3,wood=True);rust=mat('Crane orange oxide','#895847',.59,.42,.42,11)
    metal=mat('Dock slate blue enamel','#435a5d',.41,.31,.18,22);boatpaint=mat('Trawled hull paint','#343f40',.28,.48,.25,70)
    deckwhite=mat('Faded cabin panels','#c9c2a9',.50,.23,.20,55);rope=mat('Twisted hemp','#8a7656',.78,0,.2,160);rubber=mat('Dock fender','#22292a',.68,0,.34)
    cabinlight=emission('Cabin tungsten','#e9a856',2);nav=emission('Navigation red','#e75138',3)
    water=mat('River with fine long ripples','#395657',.16,.50)
    n=water.node_tree.nodes;L=water.node_tree.links;tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.75;tex.inputs['Detail'].default_value=5
    coord=n.new('ShaderNodeTexCoord');vm=n.new('ShaderNodeVectorMath');vm.operation='MULTIPLY';vm.inputs[1].default_value=(1.1,4.2,.7);L.new(coord.outputs['Object'],vm.inputs[0]);L.new(vm.outputs[0],tex.inputs[0])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.075;L.new(tex.outputs['Fac'],bump.inputs['Height']);L.new(bump.outputs['Normal'],n.get('Principled BSDF').inputs['Normal'])
    box('River',(-13,13,-.10),(150,142,.18),water)
    # distant riverbank silhouettes and layered low rises
    for i in range(80):
        x=-61+i*1.6;hh=1.3+rng.random()*1.7
        box('Distant low river workshops',(x,37+rng.uniform(0,9),hh/2),(rng.uniform(1.3,4),rng.uniform(2,5),hh),metal)
        if i%9==0:cyl('Distant silo',(x,38,0),(x,38,hh+2),.75,deckwhite,N=16)
    # long wharf to right, perspective boards
    for k in range(99):
        y=-12+k*.39; box('Weathered spruce plank',(7.6,y,.86+rng.uniform(-.015,.015)),(9.05,.372,.16),wet,.012)
    box('Wharf stringer',(3.12,7,.52),(.22,39,.48),wood,.03)
    for y in range(-11,28,3):
        cyl('Pile',(3.18,y,-1.15),(3.18,y,1.0),.23,wet,N=16)
        for z in (.22,.63):ring('Pile band',(3.18,y,z),.24,.20,.05,darksteel,'Z',18)
    # ferry: custom hull loft, gunwale, cabin and pane mullions. Bow points toward camera.
    cx,cy=.1,2.8
    sections=[(-4.8,.04),(-4.15,1.00),(-3.18,1.60),(-1.9,1.83),(.3,1.89),(2.8,1.71),(4.25,1.48),(4.66,1.2)]
    verts=[];faces=[]
    for y,w in sections:
        for sx,z,k in [(-1,.98,1),(-1,.25,.84),(-1,-.39,.46),(1,-.39,.46),(1,.25,.84),(1,.98,1)]:verts.append((cx+sx*w*k,cy+y,z))
    for j in range(len(sections)-1):
        for k in range(5):faces.append((j*6+k,j*6+k+1,(j+1)*6+k+1,(j+1)*6+k))
    faces.append((0,1,2,3,4,5));faces.append(tuple(range((len(sections)-1)*6,len(sections)*6)))
    mesh('Riveted ferry hull',verts,faces,boatpaint)
    edge=[(cx-w,cy+y,1) for y,w in sections]+[(cx+w,cy+y,1) for y,w in reversed(sections)]
    flat('Ferry deck',edge,wet);curve('Rail cap',edge+[edge[0]],.052,deckwhite)
    for sign in [-1,1]:
        points=[(cx+sign*w,cy+y,1.42) for y,w in sections]
        curve('Safety rail',points,.032,brass)
        for i in range(1,len(points)):
            x,y,z=points[i];cyl('Rail post',(x,y,.95),(x,y,1.44),.03,steel,N=9)
    box('Cabin main',(cx,cy+.6,1.81),(2.75,4.25,1.5),deckwhite,.18)
    box('Cap overhang',(cx,cy+.6,2.62),(3.04,4.56,.16),metal,.09)
    for i in range(4):
        for sign in [-1,1]:
            box('Cabin side window gasket',(cx+sign*1.37,cy-1.05+i*.95,2.04),(.035,.78,.62),ink,.06);box('Cabin side pane',(cx+sign*1.396,cy-1.05+i*.95,2.04),(.01,.69,.54),glass if i%2 else cabinlight,.034)
    for sx in [-.88,0,.88]:
        box('Windscreen gasket',(cx+sx,cy-1.54,2.06),(.75,.04,.66),ink,.05);box('Windscreen',(cx+sx,cy-1.57,2.06),(.66,.015,.55),glass,.03)
    cyl('Stack',(cx-.69,cy+1.67,2.64),(cx-.69,cy+1.67,3.27),.18,ink)
    cyl('Mast',(cx,cy+1.14,2.70),(cx,cy+1.14,4.5),.036,steel)
    cyl('Crossarm',(cx-.8,cy+1.14,3.82),(cx+.8,cy+1.14,3.82),.027,steel)
    for xx in [-1.22,1.22]:cyl('Rigging',(cx+xx,cy-1.3,2.61),(cx,cy+1.14,4.41),.011,rope,N=6)
    for yy in [cy-2.15,cy+2.7]:
        ring('Round ferry fender',(1.77,yy,.72),.36,.20,.15,rubber,'X',28)
        curve('Fender tie',[(1.69,yy,1.42),(1.82,yy+.06,.89)],.017,rope)
    # weathered crane: four trussed portal legs, moving carriage, arm lattice, freely hung pulley
    left,right=4.5,8.6;y0,y1=6.65,10.35;peak=7.8
    for xx in [left,right]:
        for yy in [y0,y1]:
            box('Crane pad',(xx,yy,1.08),(.68,.70,.29),darksteel,.035)
            cyl('Portal upright',(xx,yy,1.2),(xx+(6.55-xx)*.23,yy+(8.5-yy)*.26,peak),.16,rust,N=8)
    for xx in [left,right]:
        for z in [2.4,4.2,6.0]:
            xx0=xx+(6.55-xx)*((z-1.2)/(peak-1.2))*.23
            a=yy1=y0+(8.5-y0)*.17; b=y1+(8.5-y1)*.17
            cyl('Portal brace',(xx0,a,z),(xx0+(6.55-xx)*.05,b,z+1.7),.065,rust,N=8)
            cyl('Portal brace',(xx0,b,z),(xx0+(6.55-xx)*.05,a,z+1.7),.065,rust,N=8)
    box('Gantry crown',(6.5,8.48,peak),(4.12,3.67,.48),rust,.05)
    box('Operator booth',(6.1,8.4,8.72),(1.88,2.12,1.44),metal,.08)
    box('Booth window',(6.10,7.32,8.91),(1.48,.025,.68),glass,.026)
    arm0=Vector((6.54,8.44,9.01));arm1=Vector((-2.26,8.42,12.05))
    for side in [-.34,.34]:
        for h in [0,.66]:cyl('Boom chord',arm0+Vector((0,side,h)),arm1+Vector((0,side,h)),.055,rust,N=8)
        for i in range(12):
            a=arm0.lerp(arm1,i/12)+Vector((0,side,0));b=arm0.lerp(arm1,(i+1)/12)+Vector((0,side,.66))
            cyl('Boom lattice',a,b,.042,rust,N=6);cyl('Boom upright',a,a+Vector((0,0,.66)),.031,rust,N=6)
    for side in [-.18,.18]:cyl('Hoist cable',arm1+Vector((0,side,0)),(-2.26,8.42+side,5.18),.016,darksteel,N=8)
    ring('Pulley',(-2.26,8.42,5.29),.25,.10,.13,brass,'Y',20)
    curve('Open hook',[(-2.26,8.42,5.1),(-2.26,8.42,4.78),(-2.03,8.42,4.71),(-1.95,8.42,4.87)],.055,darksteel,True)
    for xx,yy in [(3.25,-1.5),(3.28,4.6),(3.3,16)]:
        cyl('Mooring base',(xx,yy,.9),(xx,yy,1.02),.31,darksteel);cyl('Mooring bollard',(xx,yy,1.02),(xx,yy,1.39),.18,ink);cyl('Bollard rim',(xx,yy,1.35),(xx,yy,1.43),.25,darksteel)
    curve('Mooring line',[(1.32,-.86,1.03),(2.19,-1.47,.62),(3.25,-1.5,1.24)],.044,rope,True)
    for y in [4.62,16.2]:
        cyl('Quay lamp post',(3.49,y,.95),(3.49,y,3.8),.065,metal,N=16)
        cyl('Lamp shade',(3.49,y,3.8),(3.49,y,3.91),.23,ink,.16);cyl('Quay lamp',(3.49,y,3.58),(3.49,y,3.8),.135,cabinlight)
        lamp('Quay light pool',(3.49,y,3.59),None,150,'#ffc279',.23,'POINT')
    # Blue-grey dawn gradients, warm reflected "sky" lights, atmospheric haze 
    volume('Low morning mist',(0,27,5),(100,48,12),.009,'#bac8cd')
    for x0 in [-18,-9,15,23]:
        xx=x0;yy=33.5;ww=5.8;dd=3.4;hh=1.9
        box('Far corrugated warehouse',(xx,yy,hh*.5),(ww,dd,hh),metal,.02)
        flat('Far sawtooth roof',[(xx-ww*.55,yy-dd*.55,hh),(xx+ww*.55,yy-dd*.55,hh),(xx+ww*.55,yy,hh+.85),(xx-ww*.55,yy,hh+.85)],darksteel)
        flat('Far sawtooth reverse',[(xx-ww*.55,yy,hh+.85),(xx+ww*.55,yy,hh+.85),(xx+ww*.55,yy+dd*.55,hh),(xx-ww*.55,yy+dd*.55,hh)],metal)
        for n in range(5):box('Industrial window',(xx-2+n*.93,yy-dd*.52,1.2),(.65,.035,.56),glass,.025)
    for yy in [-2.,1.,4.6]:
        for sign in [-1,1]:
            xx=cx+sign*1.82
            cyl('Belt rivet',(xx,cy+yy,.74),(xx+sign*.019,cy+yy,.74),.036,steel,N=10)
    lamp('Long dawn sky',(-22,-5,15),(0,3,1),6500,'#f5c29c',13)
    lamp('Blue overhead',(6,3,15),(0,4,0),3400,'#9dbec6',13)
    lamp('Boat highlight',(-3,-6,6),(0,2,1.2),430,'#ebd4b8',5)
    camera((-9.2,-12.8,3.33),(2.2,6.4,3.98),29)
def archive():
    world('#88a6b6',.19)
    wall=mat('Old lime plaster','#82918b',.85,0,.3,40);base=mat('Iron archive green','#35514c',.47,.41,.24,70)
    floor=mat('Patterned linoleum','#595953',.34,0,.22,17)
    hues=['#a09578','#8c7b60','#c0ac81','#8c8b76','#a99a77','#a79679','#717973','#998769','#847760']
    boxes=[mat('Board box '+str(i),h,.83,0,.25,78) for i,h in enumerate(hues)]
    lampshade=mat('Enamel desk light','#48685a',.27,.47,.1);gold=emission('Lamp bulb amber','#ffd78c',5)
    box('Archive floor',(0,4,-.10),(11,32,.2),floor)
    # Inlaid tile seams form vanishing lines
    for x in range(-7,8):box('Long floor seam',(x*.75,4,.008),(.012,31,.008),darksteel)
    for y in range(-13,21):box('Cross seam',(0,y*.92,.009),(11,.012,.008),darksteel)
    box('Left wall',(-5.25,4,2.7),(.3,30,5.5),wall);box('Right wall',(5.25,4,2.7),(.3,30,5.5),wall)
    box('Far wall',(0,14.5,2.7),(11,.24,5.5),wall);box('Concrete ceiling',(0,4,5.48),(11,31,.18),wall)
    # Good contrast between long cold window at end and warm task light up front.
    box('Glass at corridor end',(-.2,14.33,2.87),(3.45,.08,3.68),emission('Window light','#c3d9d4',2.65))
    for xx in [-1.92,-.8,.37,1.52]:box('Window mullion',(xx,14.20,2.87),(.065,.15,3.76),darksteel)
    for zz in [1.05,2.7,4.68]:box('Window rail',(-.2,14.20,zz),(3.50,.15,.065),darksteel)
    for i in range(8):box('Window blind',(-.2,14.0,1.40+i*.39),(3.45,.13,.042),wood,.01,(.30,0,0))
    # Individual archive bays: genuine boxes with folded lids, label slot and brass finger hole
    for side in [-1,1]:
        for j in range(7):
            y=-4.6+j*2.53
            # leave foreground right bay for an archivist's desk
            if side==1 and j<3:continue
            x=side*3.23;inside=side*2.35
            for sy in [-1,1]:
                for xx in [side*4.11,inside]:box('Rack angle upright',(xx,y+sy*1.20,2.48),(.09,.07,4.83),base,.012)
            for iz in range(6):
                z=.23+iz*.84;box('Steel shelf',(x,y,z),(1.89,2.49,.075),base,.018)
                box('Shelf front lip',(inside-side*.03,y,z-.055),(.055,2.49,.14),base,.012)
                if iz==5:continue
                for k in range(3):
                    yy=y-.78+k*.77+rng.uniform(-.05,.05);xx=side*(2.64+rng.uniform(-.05,.13));h=rng.uniform(.46,.68);w=rng.uniform(.64,.74);depth=rng.uniform(.54,.72);zz=z+.055+h*.5
                    mt=boxes[rng.randrange(len(boxes))]
                    box('Cloth archive carton',(xx,yy,zz),(depth,w,h),mt,.023);box('Overlapping lid',(xx,yy,zz+h*.44),(depth+.041,w+.027,.105),mt,.01)
                    fx=xx-side*(depth*.5+.009)
                    box('Ticket holder',(fx,yy,zz+.085),(.019,.296,.136),brass,.014)
                    box('Typewritten accession slip',(fx-side*.011,yy,zz+.085),(.011,.252,.097),paper,.006)
                    for k2 in range(2):box('Ink on accession slip',(fx-side*.018,yy+.015,zz+.102-k2*.033),(.008,.14-.02*k2,.009),ink)
                    if rng.uniform(0,1)>.3:cyl('Pull hole',(fx,yy,zz-.076),(fx-side*.014,yy,zz-.076),.046,darksteel,N=16)
            plateX=inside-side*.055
            box('Number tag',(plateX,y-.85,4.56),(.04,.43,.28),paper,.022)
            if side==-1:text3('Row number',str(j+1).zfill(2),(plateX+.025,y-.91,4.52),.12,ink,'LEFT',(pi/2,0,pi/2))
    # Librarian's desk occupies foreground right with physical open ledger, string-bound folds, archival rubber stamp.
    box('Task table',(2.15,-4.12,1.19),(3.05,1.85,.15),wood,.055)
    for x in [.79,3.50]:
        for y in [-4.88,-3.35]:box('Table leg',(x,y,.59),(.13,.13,1.17),darksteel,.017)
    for x,y,ang in [(1.65,-4.40,.1),(2.72,-3.68,-.12)]:
        for n in range(8):box('Folio leaf',(x+.004*n,y,1.28+n*.016),(.83,1.03,.014),paper,.004,(0,0,ang))
        box('String wrapper',(x,y,1.415),(.88,1.08,.035),boxes[2],.015,(0,0,ang))
        box('Red inventory strip',(x-.2,y,1.437),(.045,.99,.008),mat('Cloth band '+str(x),'#a44f3e',.85),.004,(0,0,ang))
        box('Typing label',(x+.12,y-.18,1.437),(.33,.22,.008),paper,.006,(0,0,ang))
    basePt=(2.96,-4.50,1.27)
    cyl('Green lamp weighted foot',basePt,(2.96,-4.50,1.37),.32,lampshade,r2=.29)
    for a,b,r in [((2.96,-4.50,1.32),(3.04,-4.50,2.30),.04),((3.04,-4.50,2.30),(2.49,-4.28,2.70),.039)]:cyl('Balanced desk arm',a,b,r,brass)
    for pos in [(3.04,-4.50,2.30),(2.49,-4.28,2.70)]:
        x,y,z=pos;cyl('Articulated hinge',(x,y-.065,z),(x,y+.065,z),.085,darksteel)
    # Open hollow spun shade, bright visibly inset bulb
    top=Vector((2.49,-4.28,2.69));bottom=Vector((2.34,-4.34,2.38));axis=(top-bottom).normalized()
    ref=axis.cross(Vector((0,1,0))).normalized();ort=axis.cross(ref).normalized();pts=[];faces=[]
    for center,r in [(bottom,.37),(bottom+axis*.05,.36),(top-axis*.09,.20),(top,.068)]:
        for i in range(40):pts.append(tuple(center+(ref*cos(i*2*pi/40)+ort*sin(i*2*pi/40))*r))
    for j in range(3):
        for i in range(40):faces.append((j*40+i,j*40+(i+1)%40,(j+1)*40+(i+1)%40,(j+1)*40+i))
    mesh('Spun desk lamp shade',pts,faces,lampshade,True)
    cyl('Light inside shade',bottom+axis*.04,bottom+axis*.06,.28,gold,N=36)
    lamp('Practical desk lamp',bottom-axis*.05,(1.56,-4.45,1.24),140,'#ffbb64',.28,'AREA')
    # Woven bookmark, folder tag and turned wood stamp
    box('Rubber stamp foot',(1.04,-4.85,1.31),(.36,.14,.09),ink,.02,(0,0,.18));cyl('Turned rubber stamp handle',(1.04,-4.85,1.345),(1.04,-4.85,1.52),.045,wood,.087)
    for y in [-1,6,11]:
        cyl('Hanging cable',(-1.08,y,5.44),(-1.08,y,4.87),.015,darksteel,N=6)
        cyl('Shade',(-1.08,y,4.76),(-1.08,y,4.93),.27,base,.08)
        cyl('Pool of tungsten',(-1.08,y,4.745),(-1.08,y,4.765),.18,gold)
        lamp('Amber aisle pool',(-1.08,y,4.67),(0,y,.8),95,'#ffcc8b',.9)
    volume('Fine dust in window light',(0,4,2.8),(10,28,5.45),.014,'#b3ab99')
    lamp('Back window',(-.25,13.58,3.2),(0,-4,1.8),1400,'#afcfdf',3.7)
    lamp('Side clerestory',(-2,-4,4.7),(2,-2,1.4),470,'#8fbbcb',3.2)
    lamp('Desk key fill',(2,-7,3.4),(2,-3.8,1.4),225,'#eabd8c',2.7)
    camera((-.9,-9.10,2.11),(.6,2.2,2.06),31)
if __name__=='__main__':
    (cinema,quay,archive)[chapter-1]()
    bpy.ops.render.render(write_still=True)

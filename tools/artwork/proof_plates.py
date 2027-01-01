"""Original two-ink evidence vignettes. No third-party images; every plate composed here."""
from math import sin,cos,pi
from pathlib import Path
import random,html
out=Path(__file__).resolve().parents[2]/'public/art';out.mkdir(exist_ok=True)
def line(x,y,u,v,w=2,c='#293c43',**kw):return f'<path d="M{x:.2f} {y:.2f}L{u:.2f} {v:.2f}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
def path(d,fill='none',stroke='#293c43',w=2):return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def rule(d,w=2,c='#293c43'):return path(d,'none',c,w)
def rect(x,y,w,h,f='none',s='#293c43',sw=2,rx=0):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{f}" stroke="{s}" stroke-width="{sw}"/>'
def ell(x,y,rx,ry,f='none',s='#293c43',sw=2):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f}" stroke="{s}" stroke-width="{sw}"/>'
def txt(x,y,t,size=12,c='#293c43',anchor='start',weight='normal'):return f'<text x="{x}" y="{y}" font-family="monospace" font-size="{size}" font-weight="{weight}" fill="{c}" text-anchor="{anchor}">{html.escape(t)}</text>'
def group(s,tf):return '<g transform="'+tf+'">'+s+'</g>'
D='#293c43';paper='#ddd8c1';fill='#c2bd9f';hilite='#ebe5cf';acc='#a34f39';mud='#7e8a80';dark='#283d43'
def paper_sheet(x=115,y=42,w=234,h=167,tag=''):
    s=rect(x+3,y+4,w,h,'#857e66','none')+rect(x,y,w,h,hilite,D,1.4)
    if tag:s+=txt(x+12,y+20,tag,11)
    return s
def ringwheel(x,y,rx,ry):
    s=ell(x,y,rx,ry,fill,D,3)+ell(x,y,rx-5,ry-4,paper,D,1.25)+ell(x,y,rx*.62,ry*.62,mud,D,1.5)
    for i in range(7):
        a=i*pi*2/7+.12; px=x+rx*.65*cos(a);py=y+ry*.65*sin(a)
        s+=ell(px,py,rx*.145,ry*.15,hilite,D,1.3)
    return s+ell(x,y,rx*.18,ry*.18,hilite,D,2)+ell(x,y,rx*.065,ry*.065,D,'none')
def dial(x,y,r,hr=2,mn=39):
    s=ell(x+2,y+3,r,r,fill,D,2)+ell(x,y,r,r,paper,D,2.5)+ell(x,y,r-5,r-5,hilite,D,1.2)
    for k in range(60):
        l=9 if k%5==0 else 3;a=2*pi*k/60
        s+=line(x+sin(a)*(r-8),y-cos(a)*(r-8),x+sin(a)*(r-8-l),y-cos(a)*(r-8-l),1.9 if k%5==0 else .65)
    for a,l,w in [((hr+mn/60)*pi/6,r*.49,4.8),(mn*pi/30,r*.70,2.5)]:s+=line(x,y,x+sin(a)*l,y-cos(a)*l,w)
    return s+ell(x,y,3,3,acc,D,1.2)
def reelstrip(x,y,w,h,angle=0):
    s=rect(x,y,w,h,D,D,2)
    for i in range(max(1,int(w/21))):s+=rect(x+4+i*21,y+3,8,4,paper,'none',0,1)+rect(x+4+i*21,y+h-7,8,4,paper,'none',0,1)
    for i in range(max(1,int(w/45))):s+=rect(x+7+i*45,y+11,39,h-22,fill,paper,.9)
    return group(s,f'rotate({angle},{x+w/2},{y+h/2})')
def hlines(x,y,w,h,num=6):
    return ''.join(line(x,y+i*h/max(num-1,1),x+w*(.76+.24*((i*3+1)%7)/6),y+i*h/max(num-1,1),1.2,mud) for i in range(num))
def mark(x,y,t='III',r=22):
    return group(ell(x,y,r,r,'none',acc,2)+ell(x,y,r-4,r-4,'none',acc,1)+txt(x,y+4,t,12,acc,'middle','bold'),f'rotate(-9 {x} {y})')
def plank(x,y,w,h):
    s=rect(x,y,w,h,fill,D,2)
    for i in range(7):s+=rule(f'M{x+5} {y+6+i*(h-10)/7:.1f}q{w*.31} 4 {w*.52} 0t{w*.42} 1',.7,mud)
    return s
def boat(x,y,sz=1):
    return group(path('M-61 5L-28 7 0 -15 24 5 61 -5 36 19 -36 23Z',hilite)+rule('M-61 5L0 14 61 -5M-28 7L0 14 -1 -15M0 14L24 5')+line(-36,23,0,14,1),f'translate({x},{y}) scale({sz})')
def plate(i):
    s=''
    if i==1:
        s=ell(252,177,118,29,fill,D,2)+path('M134 155v19c4 36 230 36 236 0v-18',fill)+ell(252,155,118,29,hilite,D,2)+ell(252,155,107,24,'none',mud,1.2)
        s+=group(ringwheel(224,111,80,59),'rotate(-12 224 111)')+reelstrip(276,126,81,30,-25)
    elif i==2:
        s=plank(117,43,18,142)+path('M132 50h139q21 0 23 22h-18q0-8-12-9H132Z',D)
        for x in [173,247]:s+=line(x,65,x,86,2.6)
        s+=rect(147,85,131,58,fill,D,3,4)+rect(153,91,119,46,hilite,D,1)+txt(212,122,'ЧАСЫ',22,D,'middle','bold')
        for x in range(122,363,26):s+=line(x,160,x-9,204,3.7)+ell(x,165,6,5,fill,D,1.6)
        s+=path('M111 154h265v8H111Z',hilite)+rule('M108 207h258',4)
    elif i==3:
        s=rect(110,103,196,93,fill,D,2.8,7)+rect(122,157,171,24,paper,D,1.4)+ringwheel(164,127,35,25)+ringwheel(246,127,35,25)+rule('M161 150h86')+dial(308,84,49,6,14)
    elif i==4:
        s=path('M139 51l147-6 44 122-149 24-45-73Z','#344f60',D,3)
        for k in range(15):
            s+=rule(f'M{145+k*9} {55-k*.3}l39 124',1,'#8a9b99')
        for k in range(12):s+=rule(f'M{140+k*3.5} {64+k*10}l143 -9',.7,'#8d9490')
        s+=path('M173 174l153-25 6 20-150 28Z','#c5ad77')
        for j in range(27):s+=rule(f'M{181+j*5.5} {195-j*.91}q-1 8 3 16',1.8,'#6d6357')
        s+=group(txt(173,103,'ОБРАЗЕЦ',11,hilite), 'rotate(-5 173 103)')
    elif i==5:
        s=group(paper_sheet(131,44,176,151,'ВЕЧЕРНИЙ ВЫПУСК')+line(143,69,296,69,2)+txt(143,93,'ГАЗЕТА',23,D)+hlines(144,108,70,64,10)+hlines(223,102,66,70,11)+rect(145,102,68,24,fill,D,1), 'rotate(-9 218 120)')
        s+=rule('M288 69q37-5 34 13t-27 16m29-24 11-12m-10 33-33 33',3,acc)+rule('M152 138q33 2 56-4m-52 13 38-13',2,acc)
    elif i==6:
        s=path('M105 36h269v131H105Z',mud,D,2)+rect(115,45,248,112,fill,D,2,13)+rule('M116 126q37-11 65-10t69-9 58 8 53-9',2,mud)+rule('M235 45v108',4)
        s+=path('M148 146l156-4 52 38-246 5Z',hilite)+line(195,184,190,201,6)+line(293,183,302,202,6)
        s+=path('M222 163l11-29 48 2 8 24Z',paper)+rule('M233 135l-1 25')+line(244,148,269,149,.8)
    elif i==7:
        s=path('M109 171V92l55-44h124l56 45v78Z',fill,D,3)+path('M111 92h232v78H111Z',hilite)
        for x in range(111,345,29):s+=line(x,93,x,170,2.2)
        for k in range(4):s+=line(110+k*30,92,165+k*30,48,2,mud)+line(235+k*29,92,203+k*28,49,1.2,mud)
        s+=line(110,130,343,130,2)+path('M251 82q-22 35-22 46a22 22 0 0 0 44 0q0-13-22-46Z','#749a9c',D,3)+rule('M239 122q-4 10 2 14',3,hilite)
        s+=group(paper_sheet(246,153,92,45)+rule('M252 183l8-8 7 4 7-15 9 8 8-7 8 8 8-13 8 3 12-7',1.4,acc),'rotate(-9 285 174)')
    elif i==8 or i==14:
        s=group(path('M121 77h228v110H121Z',fill,D,2.8)+path('M121 77l114 74 114-74',paper)+rule('M121 187l81-56m147 56-78-55'),'rotate(-7 235 131)')
        if i==8:
            s+=group(path('M157 46h106l-6 9 11 8-12 6 6 6-11 6 8 9-9 6 8 11H157Z',hilite)+hlines(169,61,70,26,4),'rotate(9 205 75)')
        else:s+=mark(270,139,'ВОДА',26)+group(txt(147,98,'ПОЧТА',14), 'rotate(-7 200 110)')+path('M257 163l-8 24 14-6 9 7 4-27',acc,D,1)
    elif i==9:
        s=path('M205 110l80-32 78 30-82 37Z',hilite)+path('M205 110v62l76 28v-55Z',paper)+path('M281 145l82-37v59l-82 33Z',fill)+txt(240,163,'18',24,D,'middle','bold')+dial(180,103,52,8,5)
    elif i==10:
        s=group(paper_sheet(122,40,230,146)+rect(131,49,212,118,'#6c8d8f',D,1.5)+path('M133 126l20-6 31 1 12-31 28 1 0 22 40-16 29 16 50 2v24H133Z','#435854','none')+line(134,133,341,133,2,hilite)+rule('M155 90l70-30 8 5-62 29m1-3v35m8-39v38m37-53v22',2,hilite)+rule('M140 144l38-2 36 3 41-3 56 2 23-2',1.4,paper),'rotate(7 235 110)')
        s+=mark(299,171,'II',20)+rule('M137 189l44-8m-3-6 8 4-7 8',2.1,acc)
    elif i==11:
        s=paper_sheet(115,58,239,117,'ФОНОГРАММА / 09 С')+line(124,126,345,126,.9,mud)
        for n in range(101):
            import math
            h=(1.3+15*math.exp(-((n-22)/4)**2)+21*math.exp(-((n-42)/4.5)**2)+16*math.exp(-((n-75)/2.1)**2)+14*math.exp(-((n-82)/1.7)**2))*(.5+.5*abs(sin(n*1.74)))
            s+=line(126+n*2.13,126-h,126+n*2.13,126+h,1.6)
        s+=rule('M283 90v63m-5-58 5-6 5 6',1.4,acc)+reelstrip(148,166,139,30,-9)
    elif i==12:
        s=path('M95 174l86-116 180 12-13 119Z','#a6b6a4',D,2)
        for j in range(6):s+=line(183+j*33,64+j*1.8,105+j*46,173+j*2.5,1.6,hilite)
        s+=group(paper_sheet(222,104,112,76)+txt(234,126,'ФИНИШ',11)+hlines(234,133,83,24,4)+txt(242,164,'16 : 14',14,acc),'rotate(7 278 146)')
        s+=boat(176,116,.49)
    elif i==13:
        s=group(plank(114,152,245,36)+rect(137,145,200,10,paper,D,2)+rule('M145 144v-54l46 54 46-71 46 71 44-54v54',4)+rule('M145 90l46 14 46-31 46 31 44-14',2.5)+line(191,105,191,143,2.4)+line(237,75,237,143,2.4)+line(283,105,283,143,2.4),'rotate(-4 236 132)')
        s+=txt(181,178,'МАКЕТ  1:200',11)
    elif i==15:
        s=rule('M228 35v29m-79 24 149-39',3)+rule('M151 88v31m147-69v61',1.8)
        s+=rule('M113 132l80-25m-78 25v24m77-48v27m76-14 76-23m-74 24v25m74-50v31',2)
        s+=path('M94 161q12-22 33-4l-14 23Z',acc)+ell(190,147,16,16,fill,D,2)+path('M251 153q20-23 37-9l8 24-30 10Z',mud)+path('M343 130l19 27-31 8Z',paper)
    elif i==16:
        s=boat(230,125,2)+mark(238,131,'РЕЙС',15)+rule('M100 177q34-9 75-1t85-2 82 3m-218 9q33-5 61 0t65-2 59-2',1.5,mud)
    elif i==17:
        s=group(rect(137,39,186,155,'#415860',D,3)+rect(149,51,162,131,'#78908c',paper,1)+rect(160,56,120,108,'#536c72',paper,1.3)+rule('M220 56v106m-60-51h120',3,paper)+ell(296,146,12,12,'none',hilite,2.6)+ell(288,153,12,12,'none',hilite,2.6)+rule('M156 166l134 6m-130-7 6-8',1,paper),'rotate(-7 230 120)')
    elif i==18:
        s=dial(205,111,67,11,2)+reelstrip(221,155,117,35,-13)
        for j,(x,y,r) in enumerate([(294,92,24),(316,112,15)]):
            s+=ell(x,y,r,r,fill,D,2.1)+ell(x,y,r*.35,r*.35,hilite,D,1.6)
            for k in range(12):s+=line(x+cos(k*pi/6)*(r-2),y+sin(k*pi/6)*(r-2),x+cos(k*pi/6)*(r+3),y+sin(k*pi/6)*(r+3),3)
    elif i==19:
        s=path('M128 67l168-17 27 109-169 21Z','#385661',D,3)
        for k in range(28):s+=rule(f'M{153+k*6} {177-k*.76}l2 15',1.6,'#9ea581')
        s+=path('M159 122q36 3 62-19-9-9-17-31 27 9 44 22 23-11 49-12-18 13-35 27l7 13-17-7q-35 21-68 21 14-10 19-17-24 11-44 3Z',hilite,D,1.5)+ell(295,161,9,9,'#c69a54',D,2)+ell(295,161,2.3,2.3,D,'none')
    elif i==20:
        s=paper_sheet(122,48,225,129)+rect(131,57,207,102,'#b7b9a0',D,1)
        for x,y,k in [(166,102,1),(189,96,.8),(220,114,1.13)]:
            s+=group(rule('M0 0l0 23h19v-4H2m0 3-3 18m16-18 4 16',3,D),f'translate({x} {y}) scale({k})')
        s+=path('M276 84l21-11 5 12-20 15Z',D)+rule('M292 90l22 30-5 23m5-23 13 21',3)+path('M276 87l-91 11 16 39 80-41Z','#d9cf9e','none',0)
    elif i==21:
        s=rule('M230 56v119m-68-82 137-11',4)+path('M204 181l26-13 29 13v7h-55Z',fill,D,2)
        for x,y in [(162,94),(299,82)]:s+=rule(f'M{x} {y}l-28 56h56Z',1.5)+path(f'M{x-30} {y+56}q7 23 30 22t30-22Z',paper,D,1.8)
        s+=group(rect(136,128,38,17,hilite,D,1)+rule('M136 128l19 12 19-12',.9),'rotate(-5 155 137)')+group(rect(286,117,30,13,hilite,D,1)+rule('M286 117l15 9 15-9',.9),'rotate(7 300 125)')
    elif i==22:
        s=path('M112 78l72-26 73 23 84-25v112l-85 28-75-24-69 24Z',hilite,D,2.5)
        for k in range(7):s+=rule(f'M119 {86+k*13}q38-29 70-21t60 17 85-23',1.2,mud)
        s+=rule('M127 156q49-39 61-20t44-19 61-17 32-21',3,'#799999')+rule('M184 56l-3 108m76-88-1 111',3,'#fff4dc')+rule('M137 137l28-12m92 4 29-12',1.8,acc)
    elif i==23:
        s=path('M153 117l64-35 42 42-62 35Z',D)+path('M212 79l14-12 51 45-16 17Z',fill,D,2)+ell(198,147,26,18,fill,D,3)+ell(198,147,18,12,'#b7b79e',D,1)
        s+=rule('M233 99l39 3 19 46m-3-6-19 44m20-38 36 36',4)+group(rect(125,75,49,43,'#a74d43',D,3)+rect(130,80,39,33,'#c27766',hilite,1),'rotate(-11 150 96)')+group(rect(156,56,49,43,'#708c87',D,3)+rect(161,61,39,33,'#a3ae97',hilite,1),'rotate(5 181 77)')
    elif i==24:
        s=group(plank(139,59,177,119)+rect(144,55,169,117,paper,D,2)+rect(136,51,175,116,'#687b71',D,2)+rect(138,52,18,114,'#ae8067',D,1.4)+rect(178,80,109,44,hilite,D,1.5)+txt(231,107,'АРХИВ',16,D,'middle'),'rotate(-7 231 112)')
        s+=group(path('M203 137h126v52H203Z',hilite)+rule('M203 137l63 35 63-35')+mark(272,167,'24',13),'rotate(6 275 160)')
    return s
titles=['Последний сеанс','Балкон напротив','Полминуты до эфира','Кромка синего ковра','Газета из завтра','Место у окна','Дождь под куполом','Две стороны конверта','Пять минут до берега','Набережная в зеркале','Девятая секунда','Лишняя дистанция','Мост в спичечном коробке','Письмо без берега','Вес тишины','Флотилия для одного','Окно наизнанку','Одиннадцатый удар','Бахрома за рамой','Две очереди на рассвет','Невесомая посылка','Белая линия','Цвет без имени','Нить в архиве']
for i in range(1,25):
    bg=['#d7d0b8','#c8d2c5','#d1c6b9'][(i-1)//8];rg=random.Random(i)
    drawing=plate(i)
    outstr=f'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240" role="img"><title>{html.escape(titles[i-1])} — иллюстрация выпуска</title><defs><pattern id="grain" width="12" height="11" patternUnits="userSpaceOnUse"><path d="M1 2h.5m6 6h.6m2-5h.3" stroke="#3e4340" opacity=".17" stroke-width=".85"/></pattern></defs>'
    outstr+=rect(0,0,480,240,bg,'none')+rect(0,0,480,240,'url(#grain)','none')
    # Print alignment and archival catalog marks; not evidence accessible during the puzzle.
    for x,y,sx,sy in [(15,15,1,1),(465,15,-1,1),(15,225,1,-1),(465,225,-1,-1)]:
        outstr+=rule(f'M{x} {y+8*sy}v{-8*sy}h{8*sx}',1.1,mud)
    outstr+=txt(28,31,f'КАДР / {i:02}',9,mud)+txt(452,219,'КОНТАКТНЫЙ ЛИСТ',8,mud,'end')
    outstr+=drawing
    outstr+='</svg>'
    (out/f'c{i:02}.svg').write_text(outstr,encoding='utf-8')
(out/'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="17" fill="#1e323b"/><path d="M14 23h18l6 6h28v33H14z" fill="#dcd3b9"/><path d="M17 34h46v25H17z" fill="#eae3cd"/><path d="M24 47l7 8 23-22" fill="none" stroke="#bc4838" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',encoding='utf-8')

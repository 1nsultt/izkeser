from pathlib import Path
from math import sin,cos,pi
from xml.etree.ElementTree import fromstring
import random
dst=Path(__file__).resolve().parents[2] / 'public' / 'art'
def p(d,fill='none',stroke='currentColor',sw=2,extra=''):return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def line(x,y,X,Y,**opts):return p(f'M{x} {y}L{X} {Y}',**opts)
def rect(x,y,w,h,r=0,fill='none',stroke='currentColor',sw=2):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def circ(x,y,r,fill='none',stroke='currentColor',sw=2):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def ell(x,y,rx,ry,fill='none',stroke='currentColor',sw=2):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def txt(x,y,v,size=10,anchor='start',col='currentColor'):return f'<text x="{x}" y="{y}" fill="{col}" font-family="monospace" font-size="{size}" text-anchor="{anchor}">{v}</text>'
def gr(e,trans='',opacity=1):return f'<g transform="{trans}" opacity="{opacity}">{e}</g>'
def save(name,content,proof=False,bg='#d2c7af',ink='#2e3837',accent='#986142'):
 random.seed(name); W,H=(960,450) if name=='chapter5' else (480,240)
 specks=''.join(f'M{random.randint(3,W-4)} {random.randint(3,H-4)}h.7' for j in range(W//2))
 top=txt(30,29,'QZ  /  05   •   '+(name.split('-')[0][1:] if name.startswith('c') and name!='chapter5' else 'HORIZONS'),9)+txt(W-30,H-19,'+',14,'end')
 if proof:top=txt(28,27,'[ '+name.split('-')[0][1:]+' : 01 ]',10)
 out=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img"><defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M0 0v5" stroke="{ink}" stroke-width=".65" opacity=".65"/></pattern><linearGradient id="paper" x2=".85" y2="1"><stop stop-color="{bg}"/><stop offset="1" stop-color="{bg}"/><stop offset="1" stop-color="#a79781"/></linearGradient></defs><g color="{ink}">'+rect(0,0,W,H,0,bg,'none')+p(specks,stroke=ink,sw=.7,extra='opacity=".38"')+rect(11,11,W-22,H-22,1,'none',ink,.65)+top+content+'</g></svg>'
 fromstring(out);(dst/(name+'.svg')).write_text(out)
# Numbered original editorial objects: field camera
camera=gr(rect(92,76,187,102,7,'#a5a595')+rect(99,96,173,64,2,'url(#h)')+p('M135 77l11 -18h62l11 18z','#b4b3a2')+rect(103,64,22,12,2)+rect(237,80,24,12,1,'#525c57')+''.join(circ(181,128,r,fill=('#879388' if r==46 else '#c7c7ac' if r==32 else 'none')) for r in (46,40,32,26,21))+p('M165 126q12-18 28-9',stroke='#eff0d0',sw=4)+''.join(line(105+i*8,99,105+i*8,157,sw=.7) for i in range(3)),'translate(18 0)')
shore=''.join(p(f'M300 {y}q28 -4 42 0t70 -2',sw=1) for y in [114,128,144,164,189])+p('M297 182h20v-11h25v-12h30v-11h50',sw=3)
save('c33',shore+camera,bg='#c5d3c8')
# Reed-bank with an original heron silhouette.
reed=''.join(p(f'M{x} {y}q{dx} -48 {2*dx} -83 m{-dx} 47q-13 -7 -16 -16 m18 5q20 -11 22 -22',sw=w) for x,y,dx,w in [(82,195,6,2),(93,205,-5,2),(104,193,11,1.4),(344,186,-9,2),(357,198,8,2),(380,193,-2,1.3),(393,201,8,2)])
heron=p('M167 148q30 -15 54 -40q10 -7 23 -4q7 1 11 -7q5 -11 -6 -25q-7 -12 -2 -20q7 -11 22 -6l28 7l-28 2q-5 -3 -11 -1q-5 6 1 13q20 22 10 40q-6 9 -18 11q-10 25 -35 30q-27 6 -49 0z','#4b5c55')+p('M224 143l-3 36l13 11m-27 -42l-7 31l-18 10m5 -56q21 5 43 -11',sw=2.2)+circ(263,49,1.4,'#e4d3af','none')
save('c34',reed+heron+''.join(p(f'M109 {y}q35 -3 72 0t113 -2',sw=1) for y in (197,202,211)),bg='#d5cbb0')
# Model tram in shallow perspective
tram=p('M94 93l49 -28h163l51 22v70l-47 20H135l-41 -15z','#b2aa91')+p('M94 93l46 14h171l46 -20M140 107v70m170 -70v70M103 146l35 10h171l39-14')+''.join(rect(x,115,19,30,2,'#59635b') for x in (152,179,206,233,260,286))+p('M102 102l29 9v29l-29 -9zM318 111l29 -12v30l-29 11z','#69726c')+p('M164 65l35 -27l41 27m-43 -28l21 -9m-117 136l-33 23m88 -18l-34 24m226 -40l40 -12',sw=2)+''.join(circ(x,178,10,'#3d4843')+circ(x,178,3,'#c5b899') for x in (158,281))
save('c35',tram+''.join(p(f'M{62+i*8} {205+i*3}l320 -42',sw=1) for i in [0,1,2]),bg='#d0bca4')
# Bura bay letterbox among pines
def pine(x,y,scale):
 return gr(p('M0 0v-80m0 3l-13 27l12-4l-22 27l17-5l-26 24l31-11l25 10l-18-20l14 5l-17-29l10 7z','url(#h)'),f'translate({x} {y}) scale({scale})')
box=p('M169 100l72 -30l70 27v56l-72 28l-70 -26z','#baac91')+p('M169 100l71 22l71 -25m-71 25v59m-3 -72l49 -18m-14 76v35m-13 -30v34')+p('M176 100l64 -25l61 23l-36 12l-29 -19l-26 22z','url(#h)')+p('M190 121l32 9v16l-32 -10zm0 0l16 13l16 -4',fill='#dfcba2')
save('c36',pine(96,186,.95)+pine(121,182,.69)+pine(358,169,.73)+box+''.join(p(f'M68 {y}q54 -9 88 0t76 -3t164 -4',sw=.7) for y in [190,197,205]),bg='#d5c8a5')
# Prints: riverboat crossing printed diagonal rain
printscene=p('M140 64l182 -12l7 126l-180 13z','#afb2a3')+p('M127 77l179 -13l7 124l-182 14z','#e1d3b4')+p('M150 88l139 -9l6 89l-140 13z','#bac5b7')+''.join(line(x,95+(252-x)*.06,x-13,141+(252-x)*.06,stroke='#5a7778',sw=2.5) for x in range(175,279,12))+p('M166 148l109 -10l-12 17l-74 8z','#a36f43',stroke='#764e31')+p('M202 141l6 -19l27 -3l10 18',sw=3)+p('M155 167q22 -8 34 0t47 -3t46 -4',sw=.8)+p('M330 91l16 -6l5 13l-16 6z M333 106l12-3l14 43l-11 4z',fill='url(#h)')
save('c37',printscene,bg='#cac6b6')
# Studio ceramic bird and paper wrap
wrap=p('M272 130l53 -32l56 18l-29 11l-11 36l-45 15z','url(#h)')+p('M272 130l41 9l28 24m-28 -24l39-12m-39 12l-17 39')
bird=p('M115 151q25 0 43-20q14 -14 37 -19q12 -4 12 -21q1 -16 18 -19q16 -2 23 10l22 5l-18 8q-2 39 -24 57q-26 24 -73 16l-29 -9z','#a27c59')+p('M159 148q28 -25 59 -27q-12 26 -42 32zm-23 10q27 10 49 7',fill='url(#h)')+circ(235,83,2.1,'#28372e')+ell(195,178,65,6,'none','#7c735a',1)
save('c38',wrap+bird,bg='#d6c4a4')
# Two station clock dials with rail switches
clocks=''
for cx,cy,r,hx,hy in [(154,113,47,146,86),(272,113,35,291,107)]:
 clocks+=circ(cx,cy,r+5,'#949a88')+circ(cx,cy,r,'#dacaab')
 for i in range(12):
  a=pi*i/6;clocks+=line(cx+(r-6)*sin(a),cy-(r-6)*cos(a),cx+(r-2)*sin(a),cy-(r-2)*cos(a),sw=1.4)
 clocks+=p(f'M{cx-19} {cy+2}L{cx} {cy}L{hx} {hy}',sw=3)+circ(cx,cy,3,'currentColor')
rails=p('M68 179q73 -13 137 7t199 -13 M68 186q73 -13 137 7t199 -13 M208 188q49 2 97 -21l69 -31',sw=1.8)
save('c39',rails+clocks,bg='#c4ccba')
# Folio / old microphone and seeds in a shallow cup
mic=gr(rect(165,59,43,79,20,'#89978c')+''.join(line(171,y,203,y,sw=2) for y in range(75,123,7))+p('M153 105v13q0 32 33 32t34 -32v-14m-34 46v33m-24 7q25-14 51 0z',sw=3),'rotate(-8 185 145)')
cup=p('M265 149q33-18 70 -5q-7 32 -30 36q-28 1-40-31z','#baa07b')+ell(299,145,35,9,'#c4ae8d')+''.join(ell(x,y,4.1,1.8,'#9b805c',sw=.7) for x,y in ((281,145),(295,143),(312,144),(303,148),(268,176),(278,181),(335,171)))
save('c40',mic+cup+p('M74 142q10 -17 21 -1t21 -4t15 0m211 -34q19 -16 32 -6t24 -3',sw=1.3),bg='#d5c8b4')
# Panoramic travel field plate: winding Irtysh, hills, rail viaduct and field recorder's map.
ridges=''.join(p(d,fill,stroke='none') for d,fill in [('M12 228l82 -29l97 12l113 -65l63 7l57 -43l109 50l94 -16l91 24l93 -21l130 29v110H12z','#aab0a2'),('M12 261l113 -32l108 7l119 -29l97 -48l119 62l121 -36l80 13l64 -24l114 36v85H12z','#8d9a8d'),('M12 270q169 -40 337 -12t239 -20t361 -23v223H12z','#b1b09a')])
river=p('M511 237q-52 25 15 42q71 22 13 41q-34 12 -108 18q-118 8 -195 75l-30 23h225q6 -46 101 -62q78 -13 105 -33q39 -28 -33 -52t-51 -35q15 -9 34 -14z','#869fa1',stroke='#566f71',sw=1)
bridge=p('M323 288l342 -15m-344 9l342 -15m-313 14v34m73 -38v30m72 -34v27m71 -30v33m71 -36v33',sw=3)+p('M354 284l31 -20l38 16l39-24l32 20l38-25l34 21l39-22l32 18',sw=2)
sky=gr(''.join(p(f'M{52+i*58} {111+(i%4)*6}q36 -4 67 0',sw=.7) for i in range(14)),opacity=.45)+circ(737,112,38,'#ddd0a5','none')
mapmarks=''.join(p(f'M{36+i*9} 395q38 -52 77 -63t93 -50',sw=.7,extra='opacity=".45"') for i in range(9))
save('chapter5',sky+ridges+river+mapmarks+bridge+pine(145,303,.86)+pine(172,297,.61)+pine(810,240,.43)+pine(802,241,.29),bg='#d5ccb3')
# Facsimiles. Symbols/numbers are intentionally language-neutral. In both
# languages the complete observation is also transcribed in the evidence text.
paper='#e0d6bd'; cols='#637c73'
def frame():return rect(52,43,376,155,0,'none','#9c9884',.7)
def rule(cx,cy):return line(cx,cy,cx+100,cy,sw=1.3)+''.join(line(cx+q*10,cy-3,cx+q*10,cy+(8 if q%5==0 else 3),sw=.9) for q in range(11))
save('c33-proof',frame()+p('M54 81h373m-373 37q33 -4 63 0t76 0t82 -3t90 0t60 -2',sw=1.3)+p('M68 190h62v-14h60v-15h60v-16h60v-14h63v-15h53',sw=2)+p('M54 108l64 33l-5 5l-60 -27m33 7l-6 -17l7 1l8 24z','#53675e',stroke='none')+ell(286,116,19,6,'#f3eed6')+ell(286,116,10,3,'#a4b4a4'),True,bg=paper)
save('c34-proof',gr(rect(73,80,334,64,0,'#cec5a9')+''.join(circ(x,85,1,'#716c5d') for x in range(81,403,9))+txt(98,123,'7',32)+p('M142 119q27 -8 45 -1t32 0m12 0h45m10 3l16 -4m8 4h41',sw=1)+p('M78 148l3 18m317 -18l-2 12',sw=.7),'rotate(-4 240 115)'),True,bg=paper)
seq=rect(67,67,345,112,0,'#cec6ae')+p('M108 102h285m-285 29h285m-285 29h285',sw=.7)+txt(78,105,'I')+txt(77,134,'II')+txt(73,163,'III')+p('M123 69v14m8-14v14',sw=3)+''.join(circ(x,y,3,'#43463c') for x,y in [(257,102),(228,131),(311,160)])+p('M114 184h268l-6 -3m6 3l-6 3',sw=1.1)
save('c35-proof',seq,True,bg=paper)
post=rect(107,65,261,115,1,'#eae2cc')+rect(113,71,249,103,1,'none','#af8951',4)+rect(330,81,17,9,1,'#686559','none')+p('M129 111q35 -6 63 0t52 2m-116 10q37 -5 57 0t64 1m-120 12q23 -5 46 0t35 0m55 -35v53m12 -17h52m-52 10h43',sw=.8)
save('c36-proof',gr(post,'rotate(-6 238 120)'),True,bg=paper)
paint=rect(71,60,192,129,0,'#d1c5a5')+''.join(p(f'M{x} 65l-26 119',stroke='#52758a',sw=6) for x in [103,134,165,197,227,255])+p('M76 141q93 -26 182 -20',stroke='#a16a3c',sw=12)+p('M296 132q16 -20 32 -2t36 -2',sw=2)+circ(330,127,48,'none','#9c9680',1)+p('M295 171l-18 18',sw=5)
save('c37-proof',paint,True,bg=paper)
pkg=p('M72 140l10 -42l37 -7l29 48q-38 10 -76 1z M82 96l4 -13h27l6 9z','url(#h)')+p('M208 142l14 -27l43 -5l14 21l-13 17z','url(#h)')+p('M321 139l7 -43l21 -7l12 18l23 11l8 28z','url(#h)')+txt(110,171,'31 g',17,'middle')+txt(243,171,'23 g',17,'middle')+txt(360,171,'154 g',17,'middle')
save('c38-proof',frame()+pkg,True,bg=paper)
routes=circ(103,88,6,'#726d56')+circ(105,153,6,'#726d56')+circ(356,120,7,'#726d56')+p('M110 88h65l46 33h127m-238 32h87l40 -33',sw=2)+txt(140,77,'11 min',14)+txt(146,174,'7 min',14)+p('M372 108v22m6-22v22',sw=2)
save('c39-proof',frame()+routes,True,bg=paper)
wave=p('M54 131h18m3 -1l3 -5l2 12l2 -18l3 19l2 -27l3 33l2 -29l3 20l2 -19l2 26l3 -30l3 29l2 -21l3 14l2 -17l4 19l3 -27l3 22l2 -14l3 17l3 -15l3 11l3 -16l4 12l2 -13l3 15l3 -20l3 22l3 -20l3 13l4 -18l2 21l3 -20l3 18l3 -14l3 13l3 -12l4 11l2 -17l3 18l3 -12l4 7h27l2 -9l3 15l2 -6h14l2 -7l3 12l2 -5h15l2 -6l3 10l2 -4h10l4 -34l4 41l3 -12l3 5h59',sw=1.4)
save('c40-proof',frame()+wave+rule(64,166),True,bg=paper)

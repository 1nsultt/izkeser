"""Original graphic-novel cast illustrations. No photographs or real persons."""
from pathlib import Path
from PIL import Image, ImageFilter
import subprocess, random, math
OUT=Path('public/art/cinematic');OUT.mkdir(parents=True,exist_ok=True)
ROOT=Path('/tmp/izkeser-portraits');ROOT.mkdir(exist_ok=True)
W=520;H=520

# Each portrait is drawn independently; the shared visual palette is a series identity,
# while eyes, eyebrows, nose, mouth, facial contours and clothes differ by character.
items=[
 dict(id='c02-p1',bg='#557167',bg2='#1b2b2c',skin='#d9ae86',shadow='#9c6653',light='#efd1a1',hair='#30251f',hairhi='#5f4b3c',coat='#687f6d',coatshadow='#3d514a',neck='M200 305 L197 371 Q262 423 325 365 L315 294 Z',
 hairback='M140 245 Q98 115 181 66 Q263 26 333 70 Q407 97 405 206 L392 394 Q352 432 323 391 L203 393 Q130 405 127 330 Z',
 face='M177 134 Q213 91 272 98 Q325 100 354 148 L359 228 Q354 289 326 321 Q293 355 257 352 Q217 346 189 308 Q165 274 162 223 Z',
 hairfront='M136 220 Q127 132 178 83 Q222 43 270 75 Q313 51 352 95 Q392 135 390 232 Q370 204 360 171 Q347 141 332 126 Q293 151 250 155 Q201 161 162 215 Q171 157 185 126 Q153 161 136 220Z',
 hairlines='M154 181 Q166 98 246 85 M169 151 Q204 89 266 86 M205 133 Q263 83 333 100 M275 133 Q319 112 351 149 M342 117 Q376 166 375 224 M140 242 Q145 331 168 367 M375 245 Q363 340 355 381',
 features='M190 213 Q218 194 241 211 M281 209 Q303 193 330 207 M260 213 Q248 250 251 259 Q260 267 272 261 M235 285 Q258 276 284 283 Q259 294 237 287',
 eyes=[(212,220,11),(306,217,11)], brows='M188 200 Q212 190 239 199 M283 197 Q304 189 332 197',
 extra='<path d="M165 242 Q146 247 157 271 Q162 280 174 272 M358 239 Q380 242 371 265 Q365 278 355 274" fill="none" stroke="#c89473" stroke-width="5"/><circle cx="172" cy="280" r="6" fill="#d6b379"/><circle cx="356" cy="279" r="6" fill="#d6b379"/>',
 garment='M0 520 L0 452 Q39 394 201 363 L258 412 L321 362 Q442 386 520 459 L520 520 Z',
 garmentdetails='<path d="M201 363 L163 407 214 447 252 412 M321 362 L360 410 308 447 258 414" fill="#93a08a" stroke="#34453e" stroke-width="3"/><path d="M258 412 L258 520 M67 458 L156 453 L156 495 65 489 Z M373 451 L449 455 L447 493 368 493 Z" fill="none" stroke="#34453e" stroke-width="3"/>'),
 dict(id='c02-p2',bg='#687b88',bg2='#202830',skin='#d2aa90',shadow='#94685c',light='#eed1ad',hair='#574537',hairhi='#92775f',coat='#354654',coatshadow='#263338',
 neck='M214 307 L204 367 Q257 399 311 364 L309 303Z',hairback='M157 224 Q130 122 182 74 Q231 43 302 60 Q380 82 387 171 L365 255 Z',
 face='M173 127 Q216 85 276 91 Q337 98 356 130 L365 229 Q361 286 321 326 Q290 356 260 353 Q222 352 190 324 Q159 288 156 227 Z',
 hairfront='M151 213 Q142 153 169 109 Q193 71 233 67 Q272 51 323 79 Q359 94 379 131 L377 208 Q364 186 353 155 L336 134 Q301 143 277 120 Q241 101 208 117 Q176 141 163 207Z',
 hairlines='M164 145 Q189 91 234 86 M187 118 Q231 77 274 81 M232 104 Q282 85 328 108 M290 95 Q329 104 350 130 M347 125 Q365 152 366 183',
 features='M181 209 Q205 196 235 210 M282 210 Q310 197 338 211 M259 210 Q264 239 253 254 Q263 265 277 256 M227 288 Q261 281 293 288 M238 300 Q261 305 282 299 M184 240 Q194 247 204 245 M319 245 L339 240',
 eyes=[(210,220,9),(312,220,9)],brows='M185 196 Q208 185 236 198 M287 196 Q313 187 337 197',
 extra='<g fill="none" stroke="#273137" stroke-width="5"><rect x="179" y="204" width="67" height="35" rx="10"/><rect x="276" y="204" width="70" height="35" rx="10"/><path d="M246 217 Q260 208 276 217 M179 214 L156 209 M346 214 L367 207"/></g><path d="M188 208 L221 208 M282 208 L316 208" fill="none" stroke="#ddd7bb" stroke-width="2" opacity=".8"/>',
 garment='M0 520 L0 453 Q50 395 205 361 L262 396 L311 361 Q470 390 520 457 L520 520 Z',
 garmentdetails='<path d="M205 361 L260 396 310 361 316 422 263 493 204 425 Z" fill="#c9c2aa"/><path d="M258 400 L282 433 261 487 240 433 Z" fill="#625042"/><path d="M190 365 L145 420 195 433 182 485 260 520 260 493 204 425 Z M324 364 L374 420 323 434 337 483 264 520 264 493 315 425 Z" fill="#465967" stroke="#222f36" stroke-width="3"/><path d="M358 462 L446 462" stroke="#1d292e" stroke-width="5"/>'),
 dict(id='c02-p3',bg='#8a6d78',bg2='#262631',skin='#c99a73',shadow='#8b594a',light='#e9bc91',hair='#262829',hairhi='#4b4c48',coat='#745b6b',coatshadow='#4e3f53',
 neck='M213 307 L202 366 Q265 400 318 360 L314 300Z',hairback='M157 209 Q136 118 183 75 Q225 38 274 53 Q338 50 370 94 Q390 142 373 220 Z',
 face='M174 129 Q206 88 270 89 Q330 92 355 132 L361 229 Q354 273 333 309 L276 350 235 347 188 311 Q163 278 158 230 Z',
 hairfront='M152 217 Q140 187 154 132 L172 95 195 68 220 77 237 54 258 66 282 49 305 64 322 57 342 81 360 82 Q389 120 377 212 Q361 195 350 161 L332 132 308 148 286 121 262 140 240 119 218 145 194 130 166 184Z',
 hairlines='M161 150 Q183 107 200 101 M190 99 L220 84 237 92 260 75 M237 114 L267 87 291 99 317 84 M289 117 L320 113 345 129 M340 100 Q366 139 367 177',
 features='M183 214 Q205 198 234 212 M282 212 Q309 199 336 213 M259 211 Q250 245 249 259 Q262 268 275 258 M228 286 Q258 277 291 285 M239 300 Q264 303 281 298',
 eyes=[(210,223,10),(311,221,10)],brows='M181 200 Q205 185 236 201 M282 201 Q309 187 338 198',
 extra='<path d="M171 266 Q184 315 224 333 Q260 349 292 335 Q332 318 345 272 Q324 316 287 324 Q250 336 220 319 Q188 300 171 266Z" fill="#423630" opacity=".22"/><path d="M234 275 Q262 269 282 275" stroke="#5c463b" stroke-width="3" opacity=".5" fill="none"/>',
 garment='M0 520 L0 449 Q48 383 203 360 L257 403 L317 358 Q462 391 520 453 L520 520 Z',
 garmentdetails='<path d="M204 361 L258 404 316 359 326 414 295 446 294 520 228 520 226 446 192 414 Z" fill="#a8a39b"/><path d="M199 362 L160 408 209 442 258 405 M319 359 L366 410 306 444 258 405" fill="#856d7e" stroke="#4c3b4c" stroke-width="3"/><path d="M258 405 L258 520 M72 454 L153 454 154 499 72 499 Z M365 454 L444 454 444 499 365 499 Z" fill="none" stroke="#4e3f4b" stroke-width="3"/>')
]
for d in items:
    r=random.Random(d['id']); xs=[]
    # Sparse hatch lines on clothing, edges and vignette, geometric film grain.
    for _ in range(130):
        x=r.randrange(520);y=r.randrange(385,520);ln=r.randrange(4,23)
        xs.append(f'<path d="M{x} {y} l{ln} {-ln/4}" stroke="{d["coatshadow"]}" stroke-width=".8" opacity=".16"/>')
    eyes=''
    for x,y,w in d['eyes']:
        eyes+=f'<path d="M{x-18} {y} Q{x} {y-11} {x+19} {y} Q{x} {y+10} {x-18} {y}Z" fill="#e8d4b8" stroke="#573e35" stroke-width="1.8"/><ellipse cx="{x+2}" cy="{y}" rx="{w/2+2}" ry="{w/2+3}" fill="#51483b"/><circle cx="{x+2}" cy="{y}" r="3.8" fill="#272c2b"/><circle cx="{x+4}" cy="{y-2}" r="1.5" fill="#eddbac"/>'
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520" viewBox="0 0 520 520">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{d['bg']}"/><stop offset="1" stop-color="{d['bg2']}"/></linearGradient>
    <linearGradient id="skin" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="{d['light']}"/><stop offset=".48" stop-color="{d['skin']}"/><stop offset="1" stop-color="{d['shadow']}"/></linearGradient>
    <radialGradient id="shadow"><stop stop-color="#865747" stop-opacity=".85"/><stop offset="1" stop-color="#8d5948" stop-opacity="0"/></radialGradient>
    <linearGradient id="coat"><stop stop-color="{d['coat']}"/><stop offset="1" stop-color="{d['coatshadow']}"/></linearGradient>
    <radialGradient id="vignette"><stop offset=".52" stop-color="#14191c" stop-opacity="0"/><stop offset="1" stop-color="#0d1418" stop-opacity=".43"/></radialGradient></defs>
    <rect width="520" height="520" fill="url(#bg)"/>
    <g opacity=".16" fill="#e9d4ae"><rect x="24" y="44" width="8" height="390" rx="3"/><rect x="76" y="0" width="62" height="380" rx="15"/><rect x="401" y="32" width="73" height="360" rx="8"/><rect x="489" y="0" width="8" height="500"/></g>
    <path d="M0 300 Q70 230 145 292 M380 302 Q457 217 520 270" stroke="#d8bb89" stroke-width="2" opacity=".25" fill="none"/>
    <path d="{d['hairback']}" fill="{d['hair']}"/>
    <path d="{d['neck']}" fill="url(#skin)" stroke="{d['shadow']}" stroke-width="2"/>
    <path d="M200 313 Q265 342 319 313 L318 354 Q268 387 203 352Z" fill="{d['shadow']}" opacity=".48"/>
    <path d="{d['garment']}" fill="url(#coat)" stroke="{d['coatshadow']}" stroke-width="4"/>
    {d['garmentdetails']}
    {''.join(xs)}
    <path d="M167 212 Q147 205 148 231 Q148 252 169 265 M354 210 Q376 204 376 230 Q375 249 357 265" fill="{d['skin']}" stroke="{d['shadow']}" stroke-width="4"/>
    <path d="{d['face']}" fill="url(#skin)" stroke="{d['shadow']}" stroke-width="1.7"/>
    <ellipse cx="185" cy="255" rx="30" ry="57" fill="url(#shadow)" opacity=".50"/><ellipse cx="328" cy="265" rx="31" ry="58" fill="url(#shadow)" opacity=".42"/>
    <ellipse cx="241" cy="181" rx="50" ry="25" fill="{d['light']}" opacity=".20"/>
    <path d="M257 220 L250 252 M253 266 Q265 269 275 263" stroke="{d['light']}" stroke-width="2.0" opacity=".65" fill="none" stroke-linecap="round"/>
    <path d="{d['brows']}" stroke="{d['hair']}" fill="none" stroke-width="6" stroke-linecap="round"/>
    <path d="{d['features']}" stroke="#765045" fill="none" stroke-width="2.6" stroke-linecap="round"/>
    {eyes}
    <path d="M235 286 Q260 282 284 285 Q260 291 235 286Z" fill="#995b53" opacity=".67"/>
    <path d="{d['hairfront']}" fill="{d['hair']}" stroke="{d['hair']}" stroke-width="1"/>
    <path d="{d['hairlines']}" stroke="{d['hairhi']}" stroke-width="3.0" stroke-linecap="round" opacity=".85" fill="none"/>
    <path d="{d['hairlines']}" stroke="#d4b58b" stroke-width=".65" stroke-linecap="round" opacity=".22" fill="none" transform="translate(3 1)"/>
    {d['extra']}
    <rect width="520" height="520" fill="url(#vignette)"/></svg>'''
    sp=ROOT/(d['id']+'.svg');sp.write_text(svg)
    pp=ROOT/(d['id']+'.png')
    subprocess.run(['inkscape',str(sp),'--export-type=png','--export-filename='+str(pp)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    img=Image.open(pp).convert('RGB')
    # Add fine paper grain to the original artwork without adding any content.
    grain=Image.effect_noise(img.size,8).convert('RGB')
    img=Image.blend(img,grain,.07)
    img.save(OUT/(d['id']+'.webp'),format='WEBP',quality=86,method=6)

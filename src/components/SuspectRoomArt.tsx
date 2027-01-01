import {useId,type KeyboardEvent,type MouseEvent} from 'react';
import type {Point,RoomStation} from '../suspect-room';
import {ROOM_POINTS} from '../suspect-room';
import {stations} from '../data/suspect-room-data';
export const STATION_CENTERS:Record<RoomStation,Point>={locker:{x:124,y:150},ledger:{x:360,y:142},scanner:{x:617,y:148},badges:{x:124,y:427},handover:{x:623,y:425},board:{x:374,y:486}};
const bounds:Record<RoomStation,[number,number,number,number]>={locker:[48,82,152,138],ledger:[267,82,190,122],scanner:[526,82,185,136],badges:[48,351,156,153],handover:[535,345,176,164],board:[296,438,156,100]};
type Props={lang:'ru'|'kk';position:Point;pacing:boolean;route:Point[];active:RoomStation|null;inspected:RoomStation[];onStation:(v:RoomStation)=>void;onFloor:(v:Point)=>void;};
export default function SuspectRoomArt({lang,position,pacing,route,active,inspected,onStation,onFloor}:Props){
 const id=useId().replace(/:/g,'');
 const ids={wood:id+'wood',floor:id+'floor',rug:id+'rug',shadow:id+'shadow',wall:id+'wall',lamp:id+'lamp',metal:id+'metal'};
 const short:Record<RoomStation,string>=lang==='kk'?{locker:'Шкаф',ledger:'Журнал',scanner:'Сканер',badges:'Досье',handover:'Айдана',board:'Үстел'}:{locker:'Шкаф',ledger:'Журнал',scanner:'Сканер',badges:'Досье',handover:'Айдана',board:'Доска'};
 const tag=(key:RoomStation)=>{
  const [x,y,w,h]=bounds[key],name=stations[key].name[lang],used=inspected.includes(key);
  return <g key={key} role="button" tabIndex={0} aria-label={name} data-testid={'room-station-'+key} className={'room-hotspot'+(active===key?' active':'')} onClick={e=>{e.stopPropagation();onStation(key)}} onKeyDown={(e:KeyboardEvent<SVGGElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onStation(key)}}}>
    <rect x={x-5} y={y-5} width={w+10} height={h+10} fill="transparent" stroke="transparent" rx="8" className="room-hit"/>
    <rect x={x+w/2-53} y={y+h-16} width="106" height="30" rx="5" fill={active===key?'#e1c283':'#263c2c'} stroke={used?'#9cc28e':'#d9c392'} strokeWidth="1.5"/>
    <text x={x+w/2} y={y+h+5} textAnchor="middle" fontSize="17" fontWeight="800" fill={active===key?'#253b2d':'#f1e5c6'}>{short[key]}</text>
    <circle cx={x+w-6} cy={y+5} r="14" fill={used?'#476f4a':'#dfb975'} stroke="#f2dfac" strokeWidth="1.5"/>{used?<path d={'M'+(x+w-11)+' '+(y+5)+'l4 4 7-9'} stroke="#edf2d4" width="2" fill="none" strokeWidth="2"/>:<text x={x+w-6} y={y+9} textAnchor="middle" fontSize="14" fontWeight="900" fill="#33463a">+</text>}
  </g>
 };
 function floorClick(e:MouseEvent<SVGSVGElement>){const svg=e.currentTarget,pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const inverse=svg.getScreenCTM()?.inverse();if(inverse){const p=pt.matrixTransform(inverse);onFloor({x:p.x,y:p.y})}}
 return <svg className="room-map" viewBox="0 0 760 600" role="group" aria-label={lang==='kk'?'Мұрағат бөлмесі. Заттарды немесе еденді таңда.':'Архивная комната. Выбирай предметы или свободное место.'} onClick={floorClick} data-testid="room-map">
 <defs>
 <pattern id={ids.floor} width="78" height="23" patternUnits="userSpaceOnUse"><rect width="78" height="23" fill="#a58a61"/><path d="M0 0H78M0 23H78M36 0v23" stroke="#614f3a" strokeOpacity=".32"/><path d="M3 7h28m10 9h33" stroke="#e4c28b" strokeOpacity=".27"/></pattern>
 <pattern id={ids.wood} width="62" height="17" patternUnits="userSpaceOnUse"><rect width="62" height="17" fill="#866244"/><path d="M0 3q17-2 29 0t33 0M0 11q14 4 29 0t33 0" fill="none" stroke="#c89b64" strokeOpacity=".25"/></pattern>
 <pattern id={ids.rug} width="31" height="31" patternUnits="userSpaceOnUse"><rect width="31" height="31" fill="#49604c"/><path d="M15 2l13 13-13 13L2 15zM15 8l7 7-7 7-7-7z" fill="none" stroke="#b9b48b" strokeOpacity=".33"/></pattern>
 <linearGradient id={ids.wall} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d0bea0"/><stop offset="1" stopColor="#7c715c"/></linearGradient>
 <linearGradient id={ids.metal} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d0d4c6"/><stop offset=".45" stopColor="#7d9083"/><stop offset="1" stopColor="#4c5c54"/></linearGradient>
 <radialGradient id={ids.lamp}><stop stopColor="#fae4a0" stopOpacity=".48"/><stop offset="1" stopColor="#fce09d" stopOpacity="0"/></radialGradient>
 <filter id={ids.shadow} x="-20%" y="-20%" width="145%" height="150%"><feDropShadow dx="3" dy="5" stdDeviation="3" floodColor="#302d23" floodOpacity=".35"/></filter>
 </defs>
 <rect width="760" height="600" rx="11" fill="#2b342d"/>
 <rect x="17" y="38" width="726" height="545" fill={'url(#'+ids.floor+')'} stroke="#544c3c" strokeWidth="5"/>
 <rect x="17" y="19" width="726" height="40" fill={'url(#'+ids.wall+')'} stroke="#544c3c" strokeWidth="4"/>
 <path d="M18 37h724M18 51h724" stroke="#695f4f" strokeWidth="1.5" opacity=".7"/>
 <path d="M17 59v522M743 59v522" stroke="#d2bc96" strokeWidth="10"/>
 <path d="M28 563h703" stroke="#66563f" strokeWidth="4"/>
 <rect x="220" y="264" width="320" height="130" rx="4" fill={'url(#'+ids.rug+')'} stroke="#d2be8c" strokeWidth="6"/>
 <rect x="227" y="271" width="306" height="116" rx="2" fill="none" stroke="#263f32" strokeWidth="2"/>
 <path d="M233 263v-8m298 8v-8M233 394v7m298-7v7" stroke="#b8ab8a" strokeWidth="5"/>
 <rect x="282" y="26" width="202" height="25" fill="#779995" stroke="#4f625c" strokeWidth="3"/><path d="M349 28v21m66-21v21M284 38h198" stroke="#d2d9c8" strokeWidth="3"/><path d="M299 52l-67 180h302L466 52" fill="#f2dbab" opacity=".095"/>
 <g filter={'url(#'+ids.shadow+')'}>
 <rect x="48" y="82" width="152" height="138" rx="4" fill="#5e654f" stroke="#374734" strokeWidth="3"/>
 <rect x="58" y="91" width="132" height="44" fill="#7c8971" stroke="#afb496" strokeWidth="2"/>
 <rect x="60" y="143" width="128" height="67" fill="#62765c" stroke="#384a38" strokeWidth="3"/><path d="M124 145v65" stroke="#344b35" strokeWidth="2"/>
 <rect x="107" y="169" width="8" height="23" rx="3" fill="#d4c49b"/><rect x="133" y="169" width="8" height="23" rx="3" fill="#d4c49b"/><path d="M74 98h53v28H74z" fill="#cfbd92" transform="rotate(-6 100 113)"/><path d="M81 104h36m-36 5h30m-30 5h36" stroke="#7e6d50" strokeWidth="2"/><rect x="155" y="103" width="24" height="18" rx="3" fill="#384f40"/><path d="M159 108h16m-16 5h12" stroke="#c9bc95" strokeWidth="1.5"/>
 </g>
 <g filter={'url(#'+ids.shadow+')'}>
 <rect x="267" y="82" width="190" height="122" rx="3" fill={'url(#'+ids.wood+')'} stroke="#5a422d" strokeWidth="4"/>
 <rect x="275" y="92" width="174" height="38" fill="#493e32" stroke="#ab8258" strokeWidth="3"/>
 <rect x="275" y="140" width="174" height="54" fill="#58483a" stroke="#b38c5c" strokeWidth="3"/>
 {[0,1,2,3,4,5,6,7,8].map((n)=><g key={n}><rect x={283+n*18} y="96" width={11+n%3} height="30" fill={['#987052','#526652','#a28451','#6f4b3b'][n%4]} stroke="#332f26" strokeWidth="1"/><path d={'M'+(285+n*18)+' 102h6m-6 17h5'} stroke="#e0c6a0" strokeWidth="1"/></g>)}
 <g transform="translate(287 147) rotate(-8)"><rect width="66" height="39" rx="3" fill="#b8a478" stroke="#665538"/><path d="M6 4h60M7 11h49M7 18h40M7 24h49" stroke="#6a6046" strokeWidth="1.5"/></g>
 <g transform="translate(374 147) rotate(7)"><rect width="53" height="35" rx="2" fill="#86574b"/><rect x="9" y="6" width="35" height="13" fill="#ded1a8"/><path d="M13 10h26m-26 5h23" stroke="#71624c" strokeWidth="2"/></g>
 </g>
 <g filter={'url(#'+ids.shadow+')'}><rect x="526" y="82" width="185" height="136" rx="4" fill={'url(#'+ids.wood+')'} stroke="#634b33" strokeWidth="4"/>
 <rect x="536" y="91" width="94" height="115" rx="4" fill={'url(#'+ids.metal+')'} stroke="#425b52" strokeWidth="3"/>
 <rect x="544" y="102" width="77" height="63" rx="3" fill="#344d44" stroke="#e0ddc1" strokeWidth="3"/>
 <rect x="548" y="106" width="69" height="55" fill="#9aaea4" opacity=".65"/><path d="M556 111l38 47m-16-50l36 43" stroke="#f2f2dd" strokeWidth="3" opacity=".42"/>
 <rect x="545" y="175" width="53" height="13" fill="#263c34" rx="2"/><circle cx="611" cy="181" r="4" fill="#91c98a"/><path d="M551 199h69" stroke="#253b35" strokeWidth="2"/>
 {[0,1,2].map(n=><g key={n} transform={'translate(646 '+(103+n*28)+') rotate('+(-3+n*3)+')'}><rect width="52" height="33" rx="2" fill="#965345" stroke="#633f33" strokeWidth="2"/><rect x="9" y="6" width="31" height="11" fill="#dcc79b"/><path d="M12 10h23m-23 4h17" stroke="#756343" strokeWidth="1"/></g>)}
 </g>
 <g filter={'url(#'+ids.shadow+')'}><rect x="48" y="351" width="156" height="153" rx="4" fill="#705c3c" stroke="#443b2a" strokeWidth="3"/>
 <rect x="59" y="360" width="134" height="129" fill="#d0bd8a" stroke="#9f8859" strokeWidth="2"/>
 {[0,1,2].map(n=><g key={n} transform={'translate(67 '+(367+n*38)+')'}><rect width="57" height="31" fill="#eee1ba" stroke="#927b50"/><circle cx="14" cy="13" r="7" fill={['#677f6d','#8c7557','#6e8591'][n]}/><path d="M5 26q9-15 18 0" fill="#7b8c72"/><path d="M27 8h23m-23 6h21m-21 6h16" stroke="#7a7058" strokeWidth="1.5"/><rect x="66" y="3" width="49" height="23" fill="#a9c1ae" transform="rotate(3 90 15)" stroke="#5a7b69"/><path d="M73 10h32m-32 5h23" stroke="#476655" strokeWidth="1.5"/></g>)}
 </g>
 <g filter={'url(#'+ids.shadow+')'}>
 <rect x="535" y="345" width="176" height="164" rx="5" fill={'url(#'+ids.wood+')'} stroke="#63472d" strokeWidth="4"/>
 <rect x="547" y="354" width="152" height="95" rx="4" fill="#b58e60" stroke="#765a39" strokeWidth="2"/>
 <g transform="translate(552 368) rotate(-7 28 25)"><rect width="59" height="48" fill="#e7d4a8" stroke="#8a7047"/><path d="M7 10h43M7 17h37M7 24h45M7 31h30" stroke="#846d4e" strokeWidth="1.5"/><circle cx="47" cy="37" r="7" fill="none" stroke="#a55945" strokeWidth="2"/></g>
 <rect x="633" y="369" width="52" height="49" rx="4" fill="#43584b" stroke="#c4b78e" strokeWidth="2"/><rect x="641" y="376" width="36" height="26" fill="#809a83"/><path d="M646 382h26m-26 6h22" stroke="#d2d3aa" strokeWidth="1.5"/>
 <ellipse cx="635" cy="460" rx="34" ry="24" fill="#514b38" stroke="#2d3d31" strokeWidth="3"/>
 <g transform="translate(635 447)"><ellipse cy="14" rx="17" ry="13" fill="#6c745a"/><circle cy="-1" r="12" fill="#cfa77e"/><path d="M-11-2q-4-14 10-15 14 2 13 13L6-7-5-6z" fill="#3d352b"/><path d="M-10 13q10 7 20 0" stroke="#b9ac79" strokeWidth="2" fill="none"/></g>
 <rect x="557" y="458" width="48" height="40" rx="4" fill="#a89768" stroke="#685c3d" strokeWidth="2"/><path d="M563 463h35v26h-35z" fill="#d6c39a"/><path d="M568 469h25m-25 5h23m-23 5h17" stroke="#8b7958" strokeWidth="1.5"/>
 </g>
 <g filter={'url(#'+ids.shadow+')'}>
 <rect x="296" y="438" width="156" height="100" rx="4" fill="#6a563c" stroke="#473d2b" strokeWidth="4"/>
 <rect x="303" y="445" width="142" height="83" rx="1" fill="#cbbd93" stroke="#e0d4aa" strokeWidth="2"/>
 {[0,1,2,3].map(n=><g key={n} transform={'translate('+(310+n*33)+' 457) rotate('+(-3+n*2)+')'}><rect width="27" height="43" fill="#f0e4bf" stroke="#a49973"/><path d="M4 10h19m-19 7h15m-15 7h20m-20 7h16" stroke="#8e8569" strokeWidth="1.1"/><circle cx="13" cy="1" r="2.5" fill="#99594b"/></g>)}
 <path d="M324 497l31-31 30 25 32-28" stroke="#a05240" strokeWidth="1.5" fill="none"/>
 </g>
 <g transform="translate(42 282)"><ellipse cx="0" cy="0" rx="13" ry="12" fill="#766044"/><path d="M-2-6q-17-15-21 1q17 2 21-1M0 0q17-19 22-5Q9 5 0 0M0-5q-4-20 7-22q5 15-7 22" fill="#526d4e" stroke="#3d553e" strokeWidth="1.5"/><path d="M0-5V8" stroke="#425b42"/></g>
 <g transform="translate(717 290)"><ellipse rx="13" ry="12" fill="#8f6e48"/><path d="M0-2q-23-12-24-1q10 13 24 1M0-4q12-24 22-10Q23-4 0-4M0-6q-14-25-5-27q9 6 5 27" fill="#607d57" stroke="#43634b" strokeWidth="1.5"/></g>
 <ellipse cx="371" cy="130" rx="75" ry="51" fill={'url(#'+ids.lamp+')'}/>
 <rect x="315" y="567" width="118" height="15" fill="#524b3d"/><path d="M322 568v-18h90" stroke="#ebdab1" strokeWidth="2" fill="none" opacity=".6"/>
 {route.length>1&&<polyline points={route.map(p=>p.x+','+p.y).join(' ')} stroke="#f1e0aa" strokeOpacity=".7" strokeWidth="2.5" strokeDasharray="5 6" fill="none" pointerEvents="none"/>}
 {Object.keys(bounds).map(k=>tag(k as RoomStation))}
 <g transform={'translate('+position.x+' '+position.y+')'} className="room-player" pointerEvents="none">
 <ellipse cy="9" rx="13" ry="8" fill="#2a3429" opacity=".35"/>
 <ellipse rx="10" ry="13" cy="5" fill="#274d4c" stroke="#e0d7b0" strokeWidth="1.7"/>
 <path d="M-5 12l-3 10M5 12l4 10" stroke="#2f3a30" strokeWidth="4.8" strokeLinecap="round" className={pacing?'room-legs walking':'room-legs'}/>
 <path d="M-9 1l-5 7M9 1l5 7" stroke="#d0a881" strokeWidth="4" strokeLinecap="round"/>
 <circle cy="-7" r="9" fill="#cfab83" stroke="#e5cfac" strokeWidth="1.3"/>
 <path d="M-9-9q0-12 11-12q10 4 7 13L5-14l-12 2z" fill="#3b3328"/>
 <rect x="-5" y="1" width="10" height="7" rx="1" fill="#e0ce95"/><path d="M-3 3h6" stroke="#6b654c" strokeWidth="1"/>
 <path d="M0-25l-6-9h12z" fill="#e7c986" stroke="#243f33" strokeWidth="1"/>
 </g>
 </svg>
}

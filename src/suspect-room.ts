export type RoomItem='receipt-k34'|'note-34'|'transfer-o43'|'alarm-1814'|'folder-o43'|'folder-k34'|'folder-o12'|'badge-s17'|'badge-v08'|'intake-o43'|'intake-k34'|'intake-o12'|'verified-intake'|'mismatch-intake'|'return-o43'|'return-invalid';
export type RoomStation='locker'|'ledger'|'scanner'|'badges'|'handover'|'board';
export type Point={x:number;y:number};
export type RoomSave={version:1;items:RoomItem[];scan:RoomItem|null;badge:RoomItem|null;returned:RoomItem|null;slots:(RoomItem|null)[];finished:boolean;won:boolean;attempts:number;wins:number;inspected:RoomStation[]};
const ALL:RoomItem[]=['receipt-k34','note-34','transfer-o43','alarm-1814','folder-o43','folder-k34','folder-o12','badge-s17','badge-v08','intake-o43','intake-k34','intake-o12','verified-intake','mismatch-intake','return-o43','return-invalid'];
const STATIONS:RoomStation[]=['locker','ledger','scanner','badges','handover','board'];
export const STATION_ITEMS:Partial<Record<RoomStation,RoomItem[]>>={locker:['receipt-k34','note-34'],ledger:['transfer-o43','alarm-1814'],scanner:['folder-o43','folder-k34','folder-o12'],badges:['badge-v08','badge-s17']};
export const FOLDERS:RoomItem[]=['folder-o43','folder-k34','folder-o12'];
export const BADGES:RoomItem[]=['badge-s17','badge-v08'];
export const CORRECT_EVIDENCE:RoomItem[]=['receipt-k34','transfer-o43','verified-intake','return-o43'];
export const INTAKES:Record<string,RoomItem>={'folder-o43':'intake-o43','folder-k34':'intake-k34','folder-o12':'intake-o12'};
export const isRoomItem=(x:unknown):x is RoomItem=>typeof x==='string'&&(ALL as string[]).includes(x);
const isStation=(x:unknown):x is RoomStation=>typeof x==='string'&&(STATIONS as string[]).includes(x);
const num=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0?Math.min(9999,n):0;
const add=(a:RoomItem[],b:RoomItem)=>a.includes(b)?a:[...a,b];
export const emptyRoom=():RoomSave=>({version:1,items:[],scan:null,badge:null,returned:null,slots:[null,null,null,null],finished:false,won:false,attempts:0,wins:0,inspected:[]});
export function roomOutcome(s:Pick<RoomSave,'slots'|'items'>){
 const errors=CORRECT_EVIDENCE.flatMap((id,i)=>s.slots[i]===id&&s.items.includes(id)?[]:[i]);
 return {won:errors.length===0,errors};
}
export function sanitizeRoom(raw:unknown):RoomSave{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw as {version?:unknown}).version!==1)return emptyRoom();
 const o=raw as Record<string,unknown>,items=Array.isArray(o.items)?[...new Set(o.items.filter(isRoomItem))]:[],inspected=Array.isArray(o.inspected)?[...new Set(o.inspected.filter(isStation))]:[];
 let scan=isRoomItem(o.scan)&&FOLDERS.includes(o.scan)&&items.includes(o.scan)?o.scan:null;
 let badge=isRoomItem(o.badge)&&BADGES.includes(o.badge)&&items.includes(o.badge)?o.badge:null;
 let returned=isRoomItem(o.returned)&&FOLDERS.includes(o.returned)&&items.includes(o.returned)?o.returned:null;
 // Generated items only exist with their supporting physical items and verification records.
 const folders=FOLDERS.filter(id=>items.includes(id));
 const next=items.filter(id=>!id.startsWith('intake-')||folders.some(f=>INTAKES[f]===id));
 const verified=next.includes('verified-intake')&&next.includes('intake-o43')&&next.includes('badge-s17');
 const returnOk=next.includes('return-o43')&&verified&&next.includes('folder-o43');
 const valid=next.filter(id=>id!=='verified-intake'||verified).filter(id=>id!=='return-o43'||returnOk);
 const used=new Set<RoomItem>();const slots=Array.from({length:4},(_,i)=>{const v=Array.isArray(o.slots)?o.slots[i]:null;if(isRoomItem(v)&&valid.includes(v)&&!used.has(v)){used.add(v);return v}return null});
 const finished=o.finished===true,won=finished&&roomOutcome({items:valid,slots}).won,attempts=num(o.attempts),wins=Math.min(num(o.wins),attempts);
 return {version:1,items:valid,scan,badge,returned,slots,finished,won,attempts,wins,inspected};
}
export function inspectStation(s:RoomSave,station:RoomStation){return s.finished||s.inspected.includes(station)?s:{...s,inspected:[...s.inspected,station]}}
export function collectItem(s:RoomSave,station:RoomStation,item:RoomItem):RoomSave{
 if(s.finished||!s.inspected.includes(station)||!STATION_ITEMS[station]?.includes(item))return s;
 return {...s,items:add(s.items,item)};
}
export function scanFolder(s:RoomSave,item:RoomItem):RoomSave{
 if(s.finished||!s.inspected.includes('scanner')||!FOLDERS.includes(item)||!s.items.includes(item))return s;
 return {...s,scan:item,items:add(s.items,INTAKES[item])};
}
export function verifyBadge(s:RoomSave,item:RoomItem):RoomSave{
 if(s.finished||!s.inspected.includes('badges')||!BADGES.includes(item)||!s.items.includes(item)||!s.scan||!s.items.includes(INTAKES[s.scan]))return s;
 const verified=s.scan==='folder-o43'&&item==='badge-s17';
 return {...s,badge:item,items:add(s.items,verified?'verified-intake':'mismatch-intake')};
}
export function returnFolder(s:RoomSave,item:RoomItem):RoomSave{
 if(s.finished||!s.inspected.includes('handover')||!FOLDERS.includes(item)||!s.items.includes(item))return s;
 const verified=item==='folder-o43'&&s.items.includes('verified-intake');
 return {...s,returned:item,items:add(s.items,verified?'return-o43':'return-invalid')};
}
export function placeEvidence(s:RoomSave,slot:number,item:RoomItem|null):RoomSave{
 if(s.finished||!s.inspected.includes('board')||!Number.isInteger(slot)||slot<0||slot>3||item&&!s.items.includes(item))return s;
 const slots=s.slots.map((v,i)=>i===slot?item:item&&v===item?null:v);
 return {...s,slots};
}
export function finishRoom(s:RoomSave):RoomSave{
 if(s.finished||!s.inspected.includes('board'))return s;
 const won=roomOutcome(s).won;
 return {...s,finished:true,won,attempts:Math.min(9999,s.attempts+1),wins:Math.min(9999,s.wins+Number(won))};
}
export const restartRoom=(s:RoomSave):RoomSave=>({...emptyRoom(),attempts:s.attempts,wins:s.wins});
// Spatial navigation. Furniture rectangles are inflated by the avatar's footprint.
export const ROOM_BOUNDS={left:34,right:726,top:65,bottom:566};
export const ROOM_OBSTACLES=[
 {x:48,y:82,w:152,h:138},{x:267,y:82,w:190,h:122},{x:526,y:82,w:185,h:136},
 {x:48,y:351,w:156,h:153},{x:535,y:345,w:176,h:164},{x:296,y:438,w:156,h:100}
] as const;
export const ROOM_POINTS:Record<RoomStation,Point>={locker:{x:124,y:255},ledger:{x:360,y:240},scanner:{x:620,y:252},badges:{x:235,y:410},handover:{x:500,y:427},board:{x:374,y:399}};
export const START_POINT={x:374,y:315};
export function walkable(p:Point){return p.x>=ROOM_BOUNDS.left&&p.x<=ROOM_BOUNDS.right&&p.y>=ROOM_BOUNDS.top&&p.y<=ROOM_BOUNDS.bottom&&!ROOM_OBSTACLES.some(r=>p.x>=r.x-11&&p.x<=r.x+r.w+11&&p.y>=r.y-11&&p.y<=r.y+r.h+11)}
const GRID=16,columns=46,rows=33;
const gridPoint=(x:number,y:number):Point=>({x:36+x*GRID,y:66+y*GRID});
const key=(x:number,y:number)=>y*columns+x;
function nearestGrid(p:Point):[number,number]{
 let bx=0,by=0,best=Infinity;
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){const q=gridPoint(x,y);if(!walkable(q))continue;const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<best){best=d;bx=x;by=y}}
 return [bx,by];
}
export function findWalkPath(from:Point,to:Point):Point[]{
 const [sx,sy]=nearestGrid(from),[tx,ty]=nearestGrid(to),start=key(sx,sy),end=key(tx,ty),parent=new Map<number,number>([[start,-1]]),q=[start];
 for(let cursor=0;cursor<q.length;cursor++){const current=q[cursor];if(current===end)break;const x=current%columns,y=Math.floor(current/columns);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a<0||b<0||a>=columns||b>=rows)continue;const next=key(a,b);if(parent.has(next)||!walkable(gridPoint(a,b)))continue;parent.set(next,current);q.push(next)}
 }
 if(!parent.has(end))return [];
 const route:Point[]=[];for(let n=end;n!==-1;n=parent.get(n)??-1)route.push(gridPoint(n%columns,Math.floor(n/columns)));
 return route.reverse();
}

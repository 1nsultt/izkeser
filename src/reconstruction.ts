import type {Case,Progress,ReconstructionProgress} from './types';
/** Three positions established by the author's c02 sight-line survey. */
export const balconyViews=[
 {id:'west',person:1,shift:-124,permit:'K-39'},
 {id:'south',person:2,shift:120,permit:'T-52'},
 {id:'east',person:0,shift:0,permit:'R-71'},
] as const;
export const permits=['R-71','K-39','T-52'] as const;
export const initialReconstruction=():ReconstructionProgress=>({phase:0,marks:[],view:1,zoom:0,dossiers:[],lead:'',proof:[],mistakes:0});
const ints=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter(x=>Number.isInteger(x)&&x>=0&&x<=2))].slice(0,3) as number[]:[];
const number=(v:unknown,def:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&Number.isInteger(v)&&v>=0&&v<=max?v:def;
export function sanitizeReconstruction(v:unknown):ReconstructionProgress{
 if(!v||typeof v!=='object'||Array.isArray(v))return initialReconstruction();
 const a=v as Record<string,unknown>,marks=ints(a.marks),dossiers=ints(a.dossiers);
 let phase=number(a.phase,0,4) as ReconstructionProgress['phase'];
 if(marks.length!==3)phase=0;
 if(phase===4&&dossiers.length!==3)phase=3;
 const proof=Array.isArray(a.proof)?[...new Set(a.proof.filter(x=>typeof x==='string'&&/^c02-e[1-6]$/.test(x)))].slice(0,3) as string[]:[];
 return {phase,marks,dossiers,view:number(a.view,1,2),zoom:number(a.zoom,0,2),lead:typeof a.lead==='string'&&/^c02-p[1-3]$/.test(a.lead)?a.lead:'',proof,mistakes:number(a.mistakes,0,9999)};
}
export const matchPhoto=(view:number,zoom:number)=>view===2&&zoom===1;
export const photoDecisive=(n:number)=>n===2;
export const matchTimeWindow=(n:number)=>n===5;
export function findBadgeHolder(c:Case,code:string){
 return c.id==='c02'?c.suspects[permits.findIndex(p=>p===code)]?.id:undefined;
}
export function openedForPhase(c:Case,p:Progress,next:ReconstructionProgress['phase']){
 const indices=next===1?[0]:next===2?[3,4,5]:next===3?[1]:next===4?[2]:[];
 return [...new Set([...p.opened,...indices.flatMap(i=>c.evidence[i]?[c.evidence[i].id]:[])])];
}
export function balconyAttempt(c:Case,p:Progress,index:number){
 if(c.id!=='c02'||!Number.isInteger(index)||index<0||index>2)throw Error('Unknown reconstruction');
 const view=balconyViews[index],suspectId=c.suspects[view.person]?.id;
 const proof=[0,1,2].map(i=>c.evidence[i]?.id);
 if(!suspectId||proof.some(id=>!id))throw Error('Incomplete reconstruction data');
 return {suspectId,proof,progress:{...p,startedAt:p.startedAt||new Date().toISOString(),opened:[...new Set([...p.opened,...proof])]}};
}

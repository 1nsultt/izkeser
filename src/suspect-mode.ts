export const SUSPECT_LENGTH=7;
export const SUSPECT_PATH=[1,2,0,1,2,0,2] as const;
export type SuspectSave={version:1;path:number[];finished:number;won:number};
export const emptySuspect=():SuspectSave=>({version:1,path:[],finished:0,won:0});
const count=(v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0?Math.min(v,9999):0;
export function sanitizeSuspect(raw:unknown):SuspectSave{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw as {version?:unknown}).version!==1)return emptySuspect();
 const o=raw as Record<string,unknown>,path:number[]=[];
 if(Array.isArray(o.path))for(const v of o.path.slice(0,SUSPECT_LENGTH)){if(typeof v!=='number'||!Number.isInteger(v)||v<0||v>2)break;path.push(v)}
 const finished=count(o.finished),won=Math.min(count(o.won),finished);
 return {version:1,path,finished,won};
}
export function suspectOutcome(path:readonly number[]){
 const completed=path.length===SUSPECT_LENGTH&&path.every(x=>Number.isInteger(x)&&x>=0&&x<=2);
 const mistakes=path.flatMap((choice,index)=>choice===SUSPECT_PATH[index]?[]:[index]);
 return {completed,won:completed&&mistakes.length===0,mistakes};
}
export function chooseSuspect(raw:SuspectSave,choice:number):SuspectSave{
 const state=sanitizeSuspect(raw);
 if(state.path.length>=SUSPECT_LENGTH||!Number.isInteger(choice)||choice<0||choice>2)return state;
 const path=[...state.path,choice],result=suspectOutcome(path);
 return {...state,path,finished:Math.min(9999,state.finished+Number(result.completed)),won:Math.min(9999,state.won+Number(result.won))};
}
export const restartSuspect=(raw:SuspectSave):SuspectSave=>({...sanitizeSuspect(raw),path:[]});

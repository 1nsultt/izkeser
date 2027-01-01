import {useState,useEffect,useCallback,useRef,type SetStateAction} from 'react';
import {loadPlayer,savePlayer,sanitizePlayer} from './engine';
import {normalizeForCases} from './persistence';
import type {Case,Player} from './types';
const guest='guest';
const key=(id:string)=>'izkeser.player.'+id;
export function readScopedPlayer(id:string,cases:Case[]):Player{
 if(id===guest)return normalizeForCases(loadPlayer(),cases);
 try{const raw=localStorage.getItem(key(id));return normalizeForCases(raw&&raw.length<2_000_000?JSON.parse(raw):null,cases)}catch{return normalizeForCases(null,cases)}
}
export function writeScopedPlayer(id:string,p:Player):boolean{
 if(id===guest)return savePlayer(p);
 try{localStorage.setItem(key(id),JSON.stringify(sanitizePlayer(p)));return true}catch{return false}
}
export function useScopedPlayer(scope:string,cases:Case[]){
 const [values,setValues]=useState<Record<string,Player>>(()=>({[scope]:readScopedPlayer(scope,cases)}));
 const [ok,setOk]=useState(true);const written=useRef(new Map<string,{player:Player;ok:boolean}>());const player=values[scope]??readScopedPlayer(scope,cases);
 useEffect(()=>{setValues(old=>old[scope]?old:{...old,[scope]:readScopedPlayer(scope,cases)})},[scope]);
 // Persist all changed scopes, even if a request finishes immediately after account switching.
 useEffect(()=>{for(const [id,p] of Object.entries(values)){const prior=written.current.get(id);if(prior?.player!==p)written.current.set(id,{player:p,ok:writeScopedPlayer(id,p)})}if(values[scope])setOk(written.current.get(scope)?.ok??false)},[scope,values]);
 const setPlayer=useCallback((next:SetStateAction<Player>)=>setValues(old=>{const current=old[scope]??readScopedPlayer(scope,cases);return {...old,[scope]:typeof next==='function'?next(current):next}}),[scope]);
 return {player,setPlayer,ok}
}

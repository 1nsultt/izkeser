export type AuthChallenge = { raw:string; hashed:string; expiresAt:number; consumed:boolean };
const encodeHex = (a:Uint8Array) => Array.from(a, x=>x.toString(16).padStart(2,'0')).join('');
export async function createAuthChallenge():Promise<AuthChallenge>{
 const raw=encodeHex(crypto.getRandomValues(new Uint8Array(32)));
 const hashed=encodeHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))));
 return {raw,hashed,expiresAt:Date.now()+5*60*1000,consumed:false};
}
export function takeAuthToken(challenge:AuthChallenge, value:unknown):{token:string;nonce:string}|null{
 if(challenge.consumed||challenge.expiresAt<=Date.now()||typeof value!=='string'||value.length>16384||value.length<40||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(value))return null;
 challenge.consumed=true; return {token:value,nonce:challenge.raw};
}
export function useBrandedAuth(href:string,enabled:boolean):boolean{
 try{const url=new URL(href);return url.origin==='https://izkeser.vercel.app'&&(enabled||url.searchParams.get('auth')==='brand-preview')}catch{return false}
}
export type GoogleSDK={accounts:{id:{initialize:(options:{client_id:string;nonce:string;callback:(response:{credential?:unknown})=>void;auto_select:boolean;ux_mode:'popup';context:'signin';itp_support:boolean;locale?:string})=>void;renderButton:(host:HTMLElement,options:{theme:'outline';size:'large';text:'signin_with';shape:'rectangular';width:number;locale:string})=>void;cancel?:()=>void}}};
export type TelegramSDK={Login:{auth:(opts:{client_id:number;scope:['profile'];nonce:string;lang:string}, cb:(response:{id_token?:unknown;error?:unknown}|false)=>void)=>void}};
declare global {interface Window { google?:GoogleSDK; Telegram?:TelegramSDK }}
const scripts=new Map<string,Promise<void>>();
export function loadProvider(kind:'google'|'telegram'):Promise<void>{
 const src=kind==='google'?'https://accounts.google.com/gsi/client':'https://oauth.telegram.org/js/telegram-login.js?6';
 if(kind==='google'?window.google?.accounts.id:window.Telegram?.Login)return Promise.resolve();
 const prior=scripts.get(src);if(prior)return prior;
 const job=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.src=src;script.async=true;
  let settled=false;const done=(ok:boolean)=>{if(settled)return;settled=true;clearTimeout(timer);script.onload=null;script.onerror=null;
   if(ok)resolve();else{script.remove();reject(new Error('provider-unavailable'))}};
  const timer=window.setTimeout(()=>done(false),12000);
  script.onload=()=>done(Boolean(kind==='google'?window.google?.accounts.id:window.Telegram?.Login));script.onerror=()=>done(false);document.head.append(script);
 });
 scripts.set(src,job);void job.catch(()=>{scripts.delete(src)});return job;
}

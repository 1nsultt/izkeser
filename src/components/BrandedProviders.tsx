import { useEffect, useRef, useState } from 'react';
import { Send, ChevronRight } from 'lucide-react';
import { createAuthChallenge, loadProvider, takeAuthToken, type AuthChallenge } from '../branded-auth';
import type { useAccount } from '../cloud';
const googleClient=(import.meta.env.VITE_GOOGLE_CLIENT_ID??'').trim();
const telegramClient=Number(import.meta.env.VITE_TELEGRAM_CLIENT_ID??'0');
export const brandedConfigured=Boolean(googleClient)&&Number.isSafeInteger(telegramClient)&&telegramClient>0;
const labels={
 ru:{google:'Войти через Google',telegram:'Войти через Telegram',loading:'Загрузка входа…',retry:'Попробовать ещё раз',failed:'Не удалось открыть вход. Проверьте интернет и попробуйте снова.',cancelled:'Вход отменён.',fallback:'Резервный вход через перенаправление',privacy:'Вход на сайте Ізкесер · только профиль и email',tgHint:'Только общедоступный профиль'},
 kk:{google:'Google арқылы кіру',telegram:'Telegram арқылы кіру',loading:'Кіру жүктелуде…',retry:'Қайта көріңіз',failed:'Кіру ашылмады. Байланысты тексеріп, қайта көріңіз.',cancelled:'Кіру тоқтатылды.',fallback:'Қайта бағыттау арқылы қосалқы кіру',privacy:'Ізкесер сайтында кіру · тек профиль мен email',tgHint:'Тек ашық профиль'},
} as const;
type Props={lang:'ru'|'kk';account:ReturnType<typeof useAccount>};
export function BrandedProviders({lang,account}:Props){
 const t=labels[lang], googleHost=useRef<HTMLDivElement>(null), tgChallenge=useRef<AuthChallenge|null>(null), active=useRef(true);
 const [round,setRound]=useState(0),[google,setGoogle]=useState<'wait'|'ready'|'error'>('wait'),[telegram,setTelegram]=useState<'wait'|'ready'|'error'>('wait');
 const [notice,setNotice]=useState(''),[popup,setPopup]=useState(false);
 const submit=account.signInWithToken; const lock=useRef(false);
 useEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
 useEffect(()=>{
  let valid=true;const host=googleHost.current;if(!host||!account.googleEnabled)return;
  setGoogle('wait');host.replaceChildren();
  void Promise.all([loadProvider('google'),createAuthChallenge()]).then(([,challenge])=>{
    if(!valid||!window.google)return;
    window.google.accounts.id.initialize({client_id:googleClient,nonce:challenge.hashed,callback:async data=>{
      if(!valid||lock.current)return;
      const auth=takeAuthToken(challenge,data?.credential);
      if(!auth){setNotice(t.failed);setRound(v=>v+1);return}
      lock.current=true;setNotice('');const ok=await submit('google',auth);lock.current=false;
      if(valid&&!ok)setRound(v=>v+1);
    },auto_select:false,ux_mode:'popup',context:'signin',itp_support:true,locale:lang});
    window.google.accounts.id.renderButton(host,{theme:'outline',size:'large',text:'signin_with',shape:'rectangular',width:Math.min(360,Math.max(200,Math.floor(host.clientWidth))),locale:lang});
    setGoogle('ready');
  }).catch(()=>{if(valid)setGoogle('error')});
  return()=>{valid=false;host.replaceChildren()};
 },[round,lang,account.googleEnabled,submit,t.failed]);
 useEffect(()=>{
  let valid=true;if(!account.telegramEnabled)return;
  setTelegram('wait');tgChallenge.current=null;
  void Promise.all([loadProvider('telegram'),createAuthChallenge()]).then(([,challenge])=>{if(valid){tgChallenge.current=challenge;setTelegram('ready')}}).catch(()=>{if(valid)setTelegram('error')});
  return()=>{valid=false;tgChallenge.current=null};
 },[round,account.telegramEnabled]);
 useEffect(()=>{
  if(!popup)return;const id=window.setTimeout(()=>{if(active.current&&lock.current){lock.current=false;setPopup(false);setNotice(t.cancelled);setRound(v=>v+1)}},1000*60*5);
  return()=>clearTimeout(id);
 },[popup,t.cancelled]);
 function openTelegram(){
  if(lock.current||account.loading)return;
  const challenge=tgChallenge.current;
  if(!challenge||challenge.consumed||challenge.expiresAt<=Date.now()||!window.Telegram){setNotice(t.failed);setRound(v=>v+1);return}
  lock.current=true;setPopup(true);setNotice('');
  try{window.Telegram.Login.auth({client_id:telegramClient,scope:['profile'],nonce:challenge.hashed,lang},async response=>{
   if(!active.current||!lock.current||tgChallenge.current!==challenge)return;
   setPopup(false);
   if(!response||response.error){lock.current=false;setNotice(t.cancelled);setRound(v=>v+1);return}
   const auth=takeAuthToken(challenge,response.id_token);
   if(!auth){lock.current=false;setNotice(t.failed);setRound(v=>v+1);return}
   const ok=await submit('telegram',auth);lock.current=false;if(active.current&&!ok)setRound(v=>v+1);
  })}catch{lock.current=false;setPopup(false);setNotice(t.failed);setRound(v=>v+1)}
 }
 return <div className="iz-account__providers iz-auth-branded" data-testid="branded-providers">
   <div className="iz-auth-google" ref={googleHost} aria-label={t.google} data-state={google}/>
   {google==='wait'&&account.googleEnabled&&<small role="status">{t.loading}</small>}
   {google==='error'&&<button type="button" onClick={()=>setRound(v=>v+1)}>{t.google} · {t.retry}</button>}
   <button type="button" onClick={openTelegram} disabled={telegram!=='ready'||popup||account.loading} data-testid="branded-telegram"><Send size={21} aria-hidden="true"/><span>{t.telegram}<small>{telegram==='wait'?t.loading:t.tgHint}</small></span><ChevronRight size={17} aria-hidden="true"/></button>
   {telegram==='error'&&<button type="button" onClick={()=>setRound(v=>v+1)}>{t.telegram} · {t.retry}</button>}
   {notice&&<p className="iz-account__error" role="alert">{notice}</p>}
   <small className="iz-auth-caption">{t.privacy}</small>
   <details className="iz-auth-fallback"><summary>{t.fallback}</summary><button type="button" disabled={account.loading||!account.googleEnabled} onClick={()=>void account.signIn('google')}>{t.google}</button><button type="button" disabled={account.loading||!account.telegramEnabled} onClick={()=>void account.signIn('telegram')}>{t.telegram}</button></details>
 </div>
}

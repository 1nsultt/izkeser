import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArrowRight, ChevronDown, Compass, Feather, Fingerprint, FolderOpen, KeyRound, LockKeyhole, PencilLine, RotateCw, Stamp, X } from 'lucide-react';
import { cloud } from '../cloud';
import { localizedBonus, localizedCases, type Lang } from '../data';
import { badgeKinds, profileIdentity, ProfileError, readDossier, saveDossier, summarizeDossier, type BadgeKind, type ProfileErrorKind, type ProfileTransport } from '../profile';
import type { CloudProgress } from '../globalStats';
import './detective-profile.css';

export type DetectiveProfileProps = {lang:Lang; user:User; onOpenAccount:()=>void; onOpenCase:(caseId:string)=>void};
const symbols = {fingerprint:Fingerprint,compass:Compass,feather:Feather};
const copy = {
 ru:{
  brow:'БЮРО ІЗКЕСЕР / ЛИЧНОЕ ДЕЛО',title:'Моё досье',private:'Только для вас',unnamed:'Сыщик',account:'Управление аккаунтом',
  joined:'В бюро с',method:'Способ входа',edit:'Изменить удостоверение',name:'Позывной',help:'От 2 до 32 символов: буквы, цифры, пробелы, дефис, точка или апостроф. Настоящее имя не нужно.',
  suggest:'Например, Ақсұңқар',badge:'Личная печать',fingerprint:'Отпечаток',compass:'Компас',feather:'Перо',save:'Сохранить',cancel:'Отмена',saving:'Сохраняем…',saved:'Удостоверение обновлено.',
  summarize:'Сводка расследований',started:'Начато',solved:'Раскрыто',unfinished:'В работе',attempts:'Всего версий',ledger:'Реестр дел',all:'Все дела',open:'В работе',closed:'Раскрыты',oneOpen:'В работе',oneClosed:'Раскрыто',caseWord:'Дело',caseDetails:'Открыть дело',more:'Показать ещё',retry:'Обновить',empty:'Пока ни одного дела. Откройте дело дня, и здесь появится первая запись.',emptyFilter:'Дел с таким статусом пока нет.',
  loading:'Запрашиваем ваше досье…',source:'Здесь только результаты, которые бюро получило после входа. Гостевые расследования, заметки и местные баллы сюда не переносятся.',rowAttempts:'Версий',signed:'Учётная запись бюро',noDate:'Не указана',
  errors:{offline:'Нет интернета. Подключитесь и повторите попытку.',auth:'Сеанс изменился. Проверьте аккаунт и войдите снова.',request:'Нет ответа от бюро. Попробуйте ещё раз.',invalid:'Бюро вернуло неполные данные. Обновите досье.',name:'Проверьте позывной: от 2 до 32 символов, без спецсимволов в начале или конце.'}
 },
 kk:{
  brow:'ІЗКЕСЕР БЮРОСЫ / ЖЕКЕ ІС',title:'Менің жеке ісім',private:'Тек өзіңізге көрінеді',unnamed:'Ізкесер',account:'Аккаунтты басқару',
  joined:'Бюроға қосылған күн',method:'Кіру тәсілі',edit:'Куәлікті өзгерту',name:'Бүркеншік ат',help:'2–32 таңба: әріп, сан, бос орын, дефис, нүкте немесе апостроф. Шын атыңызды жазудың қажеті жоқ.',
  suggest:'Мысалы, Ақсұңқар',badge:'Жеке мөр',fingerprint:'Саусақ ізі',compass:'Тұсбағар',feather:'Қауырсын',save:'Сақтау',cancel:'Болдырмау',saving:'Сақталуда…',saved:'Куәлік жаңартылды.',
  summarize:'Тергеу қорытындысы',started:'Басталған іс',solved:'Ашылған іс',unfinished:'Жүріп жатқан іс',attempts:'Барлық болжам',ledger:'Істер тізілімі',all:'Барлық іс',open:'Тергелуде',closed:'Ашылған',oneOpen:'Тергелуде',oneClosed:'Іс ашылды',caseWord:'Іс',caseDetails:'Іске өту',more:'Тағы көрсету',retry:'Жаңарту',empty:'Әзірге іс жоқ. Күннің ісін ашсаңыз, алғашқы жазба осында шығады.',emptyFilter:'Бұл санатта әзірге іс жоқ.',
  loading:'Жеке ісіңіз жүктелуде…',source:'Мұнда аккаунтқа кіргеннен кейін бюроға жеткен нәтижелер ғана көрсетіледі. Қонақ ретінде жүргізілген тергеулер, жазбалар мен осы құрылғыдағы ұпайлар мұнда көшірілмейді.',rowAttempts:'Болжам саны',signed:'Бюро аккаунты',noDate:'Көрсетілмеген',
  errors:{offline:'Интернет жоқ. Желіге қосылып, қайталап көріңіз.',auth:'Сеанс өзгерді. Аккаунтыңызды тексеріп, қайта кіріңіз.',request:'Бюродан жауап келмеді. Қайталап көріңіз.',invalid:'Бюродан толық дерек келмеді. Жеке істі жаңартыңыз.',name:'Бүркеншік ат 2–32 таңбадан тұрып, әріп не санмен басталып, аяқталуы керек.'}
 },
} as const;
function formatDay(raw:string,lang:Lang) {
 const n=Date.parse(raw); return Number.isFinite(n)?new Intl.DateTimeFormat(lang==='ru'?'ru-KZ':'kk-KZ',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Almaty'}).format(n):copy[lang].noDate;
}
function transport(signal?:AbortSignal):ProfileTransport {
 const client=cloud;
 if(!client) throw new ProfileError('request');
 if(navigator.onLine===false) throw new ProfileError('offline');
 return {
  currentUserId:async()=>{const {data,error}=await client.auth.getSession();if(error)throw new ProfileError('auth');return data.session?.user.id??null;},
  readMine:async()=>{const query=client.rpc('my_case_progress');return await (signal?query.abortSignal(signal):query);},
  save:async data=>{const r=await client.auth.updateUser({data});return {userId:r.data.user?.id??null,error:r.error};}
 };
}
function errorOf(e:unknown):ProfileErrorKind {return navigator.onLine===false?'offline':e instanceof ProfileError?e.kind:'request';}
type Load = {state:'loading'}|{state:'error';error:ProfileErrorKind}|{state:'ok';rows:CloudProgress[]};
export function DetectiveProfile(props:DetectiveProfileProps) {
 // Key resets *all* editor and request state synchronously on account switch.
 return <PrivateDossier key={props.user.id} {...props}/>;
}
export default DetectiveProfile;

function PrivateDossier({lang,user,onOpenAccount,onOpenCase}:DetectiveProfileProps) {
 const t=copy[lang], profile=profileIdentity(user), uid=useId();
 const [identity,setIdentity]=useState({name:profile.name,badge:profile.badge});
 const [editor,setEditor]=useState(false),[draft,setDraft]=useState(identity),[saving,setSaving]=useState(false);
 const [saveError,setSaveError]=useState<ProfileErrorKind|null>(null),[saved,setSaved]=useState(false);
 const [load,setLoad]=useState<Load>({state:'loading'}),[revision,refresh]=useState(0);
 const [filter,setFilter]=useState<'all'|'open'|'closed'>('all'),[limit,setLimit]=useState(6);
 const alive=useRef(false),editToggle=useRef<HTMLButtonElement>(null);
 const catalog=useMemo(()=>new Map([...localizedCases(lang),localizedBonus(lang)].map(c=>[c.id,c])),[lang]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{setIdentity({name:profile.name,badge:profile.badge});},[profile.name,profile.badge]);
 useEffect(()=>{
  let active=true; const controller=new AbortController();
  const timer=window.setTimeout(()=>{if(active){active=false;controller.abort();setLoad({state:'error',error:navigator.onLine===false?'offline':'request'});}},15000);
  async function update(){
   setLoad({state:'loading'});
   try{const rows=await readDossier(transport(controller.signal),user.id);if(active)setLoad({state:'ok',rows});}
   catch(e){if(active)setLoad({state:'error',error:errorOf(e)});}
   finally{window.clearTimeout(timer);}
  }
  void update();
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[user.id,revision]);
 useEffect(()=>{const refreshOnline=()=>refresh(n=>n+1);window.addEventListener('online',refreshOnline);window.addEventListener('offline',refreshOnline);return()=>{window.removeEventListener('online',refreshOnline);window.removeEventListener('offline',refreshOnline);};},[]);
 const closeEditor=()=>{setEditor(false);setSaveError(null);requestAnimationFrame(()=>editToggle.current?.focus());};
 const submit=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault(); if(saving)return; setSaving(true);setSaveError(null);setSaved(false);
  try{const next=await saveDossier(transport(),user.id,draft.name,draft.badge);if(alive.current){setIdentity(next);closeEditor();setSaved(true);}}
  catch(ex){if(alive.current)setSaveError(errorOf(ex));}
  finally {if(alive.current)setSaving(false);}
 };
 const counts=load.state==='ok'?summarizeDossier(load.rows):null;
 const rows=load.state==='ok'?load.rows.filter(r=>filter==='all'||(filter==='closed')===!!r.solved_at):[];
 const Symbol=symbols[identity.badge];
 return <section className="iz-dossier" data-testid="detective-profile" aria-labelledby={uid+'-title'}>
  <header className="iz-dossier__head">
   <div className="iz-dossier__overline"><span>{t.brow}</span><span><LockKeyhole size={13} aria-hidden="true"/>{t.private}</span></div>
   <h1 id={uid+'-title'}>{t.title}</h1>
   <div className="iz-dossier__credential">
    <div className="iz-dossier__seal" aria-hidden="true"><Symbol size={38} strokeWidth={1.3}/></div>
    <div className="iz-dossier__identity"><small>{t.name}</small><h2>{identity.name||t.unnamed}</h2>
     <div className="iz-dossier__metadata"><span>{t.joined}: <time dateTime={user.created_at}>{formatDay(user.created_at,lang)}</time></span><span>{t.method}: {profile.providers.join(' · ')||t.signed}</span></div>
    </div>
   </div>
   <div className="iz-dossier__actions">
    <button ref={editToggle} data-testid="dossier-edit" type="button" aria-expanded={editor} aria-controls={uid+'-edit'} disabled={saving} onClick={()=>{if(editor){closeEditor();return;}setDraft(identity);setSaved(false);setSaveError(null);setEditor(true);}}><PencilLine size={15}/>{t.edit}</button>
    <button type="button" className="iz-dossier__secondary" onClick={onOpenAccount}><KeyRound size={15}/>{t.account}</button>
   </div>
   {editor&&<form className="iz-dossier__editor" id={uid+'-edit'} onSubmit={submit}>
    <label htmlFor={uid+'-name'}>{t.name}</label><input id={uid+'-name'} data-testid="dossier-name" autoComplete="nickname" maxLength={64} aria-describedby={uid+'-help'} aria-invalid={saveError==='name'} autoFocus value={draft.name} onChange={e=>{setDraft({...draft,name:e.target.value});setSaveError(null);}} placeholder={t.suggest} disabled={saving}/>
    <small id={uid+'-help'}>{t.help}</small>
    <fieldset disabled={saving}><legend>{t.badge}</legend><div className="iz-dossier__badges">{badgeKinds.map(b=>{const Icon=symbols[b];return <label key={b}><input type="radio" name={uid+'-badge'} value={b} checked={draft.badge===b} onChange={()=>setDraft({...draft,badge:b})}/><span><Icon size={16}/>{t[b]}</span></label>;})}</div></fieldset>
    {saveError&&<p className="iz-dossier__notice" role="alert">{t.errors[saveError]}</p>}
    <div className="iz-dossier__actions"><button type="submit" disabled={saving}><Stamp size={16}/>{saving?t.saving:t.save}</button><button type="button" disabled={saving} className="iz-dossier__secondary" onClick={closeEditor}><X size={16}/>{t.cancel}</button></div>
   </form>}
   {saved&&<p className="iz-dossier__saved" role="status">{t.saved}</p>}
  </header>
  <section className="iz-dossier__records" aria-busy={load.state==='loading'} aria-labelledby={uid+'-summary'}>
   <div className="iz-dossier__subhead"><h2 id={uid+'-summary'}>{t.summarize}</h2><button type="button" className="iz-dossier__refresh" aria-label={t.retry} title={t.retry} disabled={load.state==='loading'} onClick={()=>refresh(n=>n+1)}><RotateCw size={17}/></button></div>
   <p className="iz-dossier__caption">{t.source}</p>
   {load.state==='loading'&&<p role="status" className="iz-dossier__notice">{t.loading}</p>}
   {load.state==='error'&&<div className="iz-dossier__notice" role="alert"><p>{t.errors[load.error]}</p><div className="iz-dossier__actions"><button type="button" onClick={()=>refresh(n=>n+1)}><RotateCw size={15}/>{t.retry}</button>{load.error==='auth'&&<button type="button" onClick={onOpenAccount}>{t.account}</button>}</div></div>}
   {counts&&<><dl className="iz-dossier__kpis" data-testid="dossier-counts">{(['started','solved','unfinished','attempts'] as const).map(k=><div key={k}><dt>{t[k]}</dt><dd>{counts[k].toLocaleString(lang==='ru'?'ru-KZ':'kk-KZ')}</dd></div>)}</dl>
    <div className="iz-dossier__ledger"><h3><FolderOpen size={19}/>{t.ledger}</h3>{counts.started>0&&<div className="iz-dossier__tabs" aria-label={t.ledger} role="group">{(['all','open','closed'] as const).map(f=><button type="button" aria-pressed={f===filter} key={f} onClick={()=>{setFilter(f);setLimit(6);}}>{t[f]}</button>)}</div>}</div>
    {!rows.length?<p className="iz-dossier__empty">{counts.started===0?t.empty:t.emptyFilter}</p>:<ol className="iz-dossier__entries">{rows.slice(0,limit).map(r=>{
     const c=catalog.get(r.case_id);const date=r.solved_at??r.started_at;
     return <li key={r.case_id}><div><span className={'iz-dossier__state'+(r.solved_at?' is-closed':'')}>{r.solved_at?t.oneClosed:t.oneOpen}</span><h4>{c?.title??(t.caseWord+' '+r.case_id)}</h4><small><time dateTime={date}>{formatDay(date,lang)}</time> · {t.rowAttempts}: {r.attempts}</small></div>{c&&<button type="button" aria-label={t.caseDetails+': '+c.title} title={t.caseDetails} onClick={()=>onOpenCase(c.id)}><ArrowRight size={18}/></button>}</li>;
    })}</ol>}
    {rows.length>limit&&<button type="button" className="iz-dossier__more" onClick={()=>setLimit(n=>n+6)}><ChevronDown size={16}/>{t.more}</button>}
   </>}
  </section>
 </section>;
}

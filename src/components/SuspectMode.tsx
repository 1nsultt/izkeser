import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Check,ChevronRight,Clock3,Fingerprint,IdCard,RotateCcw,ShieldCheck,AlertTriangle,ScrollText,UserRound,FileText} from 'lucide-react';
import {suspectStory,type SuspectPerson,type SuspectLang} from '../data/suspect-story';
import {chooseSuspect,emptySuspect,restartSuspect,sanitizeSuspect,suspectOutcome,SUSPECT_LENGTH,type SuspectSave} from '../suspect-mode';
import './suspect-mode.css';
const asset=import.meta.env.BASE_URL+'art/suspect-cover.svg';
const T=(lang:SuspectLang)=>(ru:string,kk:string)=>lang==='kk'?kk:ru;
export function SuspectEntry({lang,save,onClick}:{lang:SuspectLang;save?:SuspectSave;onClick:()=>void}){
 const t=T(lang),s=sanitizeSuspect(save??emptySuspect()),ongoing=s.path.length>0&&s.path.length<SUSPECT_LENGTH;
 return <button className="sp-entry" data-testid="start-suspect" onClick={onClick}>
   <div className="sp-entry-art"><img src={asset} alt=""/><span><Fingerprint size={18}/>{t('РЕЖИМ 02','2-РЕЖИМ')}</span></div>
   <div className="sp-entry-copy"><span>{t('СМЕНИ РОЛЬ','РӨЛІҢДІ АУЫСТЫР')}</span><strong>{t('Подозреваемый','Күдікті')}</strong><p>{t('Ты внутри истории. Семь решений. Только одна верная цепочка.','Сен оқиғаның ішіндесің. Жеті шешім. Бір ғана дұрыс тізбек.')}</p><small>{ongoing?t('Продолжить историю · ','Оқиғаны жалғастыру · ')+s.path.length+'/7':s.won?t('Ты уже нашёл верный путь','Дұрыс жолды таптың'):t('Интерактивная история · 3–5 мин','Интерактивті оқиға · 3–5 мин')}</small></div><span className="sp-entry-arrow"><ArrowRight size={25}/></span>
 </button>
}
function PersonCard({person,lang}:{person:SuspectPerson;lang:SuspectLang}){
 const t=T(lang);
 return <div className="sp-person"><div className="sp-person-id"><div className="sp-stamp"><UserRound size={17}/><b>{person.initials}</b></div><div><strong>{person.name}</strong><small>{person.role}</small></div>{person.badge&&<span className="sp-badge">{person.badge}</span>}</div><p>«{person.quote}»</p>{person.badge&&<span className="sp-id-label"><IdCard size={12}/>{t('Личный служебный код','Жеке қызметтік код')}</span>}</div>
}
type Props={lang:SuspectLang;save?:SuspectSave;onChange:(p:SuspectSave)=>void;onBack:()=>void};
export default function SuspectMode({lang,save,onChange,onBack}:Props){
 const t=T(lang),story=suspectStory[lang],state=sanitizeSuspect(save??emptySuspect()),step=state.path.length;
 const [begun,setBegun]=useState(step>0),[resetConfirm,setResetConfirm]=useState(false);
 const focus=useRef<HTMLHeadingElement>(null),top=useRef<HTMLElement>(null),prev=useRef(step),lock=useRef(false);
 const result=suspectOutcome(state.path),scene=story.scenes[step],prior=step>0?story.scenes[step-1].choices[state.path[step-1]]:null;
 const choices=state.path.map((choice,i)=>({scene:story.scenes[i],choice:story.scenes[i].choices[choice],number:i+1}));
 useEffect(()=>{lock.current=false;if(prev.current!==step){prev.current=step;window.scrollTo({top:0,left:0,behavior:'instant'});focus.current?.focus({preventScroll:true})}},[step]);
 function choose(n:number){if(lock.current||result.completed||!scene)return;lock.current=true;onChange(chooseSuspect(state,n))}
 function restart(){setResetConfirm(false);onChange(restartSuspect(state));setBegun(true);lock.current=false;window.scrollTo({top:0,left:0,behavior:'instant'})}
 const primary=(label:string,fn:()=>void,id:string)=><button type="button" data-testid={id} className="sp-primary" onClick={fn}>{label}<ArrowRight size={20}/></button>;
 return <section ref={top} className="sp-mode" data-testid="suspect-mode">
  <header className="sp-top"><button onClick={onBack} className="sp-back"><ArrowLeft size={18}/><span>{t('На главную','Басты бетке')}</span></button><span className="sp-mode-label"><Fingerprint size={18}/>{t('ПОДОЗРЕВАЕМЫЙ','КҮДІКТІ')}</span><span className="sp-episode">02 / 01</span></header>
  {!begun&&step===0?<div className="sp-intro" data-testid="suspect-intro">
   <div className="sp-intro-visual"><img src={asset} alt={t('Иллюстрация архивной папки и квитанции','Мұрағат папкасы мен түбіртек суреті')}/><div className="sp-visual-note"><span>{t('ВЫМЫШЛЕННОЕ ДЕЛО','ОЙДАН ШЫҒАРЫЛҒАН ІС')}</span><b>{t('Кызылорда · 18:16','Қызылорда · 18:16')}</b></div><span className="sp-intro-mark"><ScrollText size={24}/></span></div>
   <div className="sp-intro-story"><span className="sp-kicker">{t('ИСТОРИЯ 01 · ОТ ПЕРВОГО ЛИЦА','1-ОҚИҒА · БІРІНШІ ЖАҚТАН')}</span><h1 ref={focus} tabIndex={-1}>{story.title}</h1><h2>{story.subtitle}</h2><p>{story.intro}</p><div className="sp-meta"><span><Clock3 size={15}/>3–5 {t('мин','мин')}</span><span><Fingerprint size={16}/>7 {t('решений','шешім')}</span><span><ShieldCheck size={16}/>1 {t('верный путь','дұрыс жол')}</span></div>{primary(t('Войти в историю','Оқиғаға кіру'),()=>{setBegun(true);requestAnimationFrame(()=>focus.current?.focus({preventScroll:true}))},'suspect-begin')}<small>{t('Выборы нельзя менять по ходу истории. Ты узнаешь последствия в финале.','Оқиға барысында таңдауды өзгерте алмайсың. Салдарын соңында білесің.')}</small></div>
  </div>:result.completed?<div className={'sp-ending '+(result.won?'win':'lose')} data-testid="suspect-ending">
   <div className="sp-outcome-mark">{result.won?<ShieldCheck size={32}/>:<AlertTriangle size={32}/>}</div><span className="sp-kicker">{t('ФИНАЛ ИСТОРИИ','ОҚИҒА СОҢЫ')} · 07 / 07</span><h1 ref={focus} tabIndex={-1} data-testid="suspect-outcome">{result.won?t('Подозрение снято','Күдік сейілді'):t('Версия не доказана','Болжам дәлелденбеді')}</h1><div className="sp-result-meter"><b>{SUSPECT_LENGTH-result.mistakes.length}/7</b><span>{t('согласованных решений','сәйкес шешім')}</span><i>{result.won?t('Единственный верный путь найден','Жалғыз дұрыс жол табылды'):t('Проверка продолжается','Тексеру жалғасуда')}</i></div>
   <article className="sp-ending-story"><span className="sp-kicker">{t('ЧТО ПРОИЗОШЛО ПОТОМ','ОДАН КЕЙІН НЕ БОЛДЫ')}</span><p>{result.won?story.success:story.failure}</p><div className="sp-narrative">{[0,1,2].map(group=><p key={group}>{choices.slice(group*3,group===2?7:(group+1)*3).map(x=>x.choice.ending).join(' ')}</p>)}</div></article>
   {!result.won&&<div className="sp-exposure"><header><Fingerprint size={22}/><div><span className="sp-kicker">{t('РАЗБОР РЕШЕНИЙ','ШЕШІМДЕРДІ ТАЛДАУ')}</span><h2>{t('Что тебя выдало?','Сені не әшкереледі?')}</h2></div></header>{choices.filter(x=>x.choice.exposure).map(x=><article key={x.number} data-testid={'suspect-mistake-'+x.number}><span>{String(x.number).padStart(2,'0')} · {x.scene.time} · {x.scene.title}</span><p>{x.choice.exposure}</p></article>)}</div>}
   <div className="sp-ending-actions"><button className="sp-secondary" onClick={onBack}>{t('Вернуться на главную','Басты бетке оралу')}</button><button className="sp-primary" onClick={restart} data-testid="suspect-restart"><RotateCcw size={18}/>{t('Попробовать другой путь','Басқа жолды байқап көру')}</button></div><small className="sp-local">{t('На этом устройстве завершено историй: ','Осы құрылғыда аяқталған оқиға: ')}{state.finished} · {t('верных финалов: ','дұрыс финал: ')}{state.won}</small>
  </div>:scene?<div className="sp-game">
   <div className="sp-game-meta"><div><span>{t('ТЫ ИГРАЕШЬ ЗА','СЕНІҢ РӨЛІҢ')}</span><strong>{story.hero}</strong></div><div className="sp-progress"><span>{String(step+1).padStart(2,'0')} / 07</span><div>{story.scenes.map((_,i)=><i key={i} className={i<step?'complete':i===step?'active':''}/>)}</div></div></div>
   <div className="sp-scene-header"><div><span className="sp-kicker">{scene.place} · {scene.time}</span><h1 tabIndex={-1} ref={focus} data-testid="suspect-scene-title">{scene.title}</h1></div><span className="sp-chapter"><BookOpen size={22}/><b>{String(step+1).padStart(2,'0')}</b></span></div>
   {prior&&<div className="sp-consequence" data-testid="suspect-consequence" role="status"><ChevronRight size={18}/><div><span>{t('ПОСЛЕДСТВИЕ ПРЕДЫДУЩЕГО РЕШЕНИЯ','АЛДЫҢҒЫ ШЕШІМНІҢ САЛДАРЫ')}</span><p>{prior.consequence}</p></div></div>}
   <div className="sp-scene-grid"><article className="sp-scene-text"><span className="sp-kicker">{t('ЧТО ПРОИСХОДИТ','НЕ БОЛЫП ЖАТЫР')}</span><p>{scene.story}</p>{scene.actor&&<PersonCard person={scene.actor} lang={lang}/>}</article>
     <aside className="sp-artifact" data-testid="suspect-artifact"><div className="sp-artifact-top"><span><FileText size={17}/>{t('МАТЕРИАЛ ДЕЛА','ІС МАТЕРИАЛЫ')}</span><span>№0{step+1}</span></div><h2>{scene.artifact.title}</h2><dl>{scene.artifact.rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><div className="sp-artifact-stamp">{scene.artifact.stamp}</div></aside>
     {scene.people&&<div className="sp-individual-dossiers" data-testid="suspect-individual-dossiers"><span className="sp-kicker">{t('ЛИЧНЫЕ КАРТОЧКИ','ЖЕКЕ КАРТОЧКАЛАР')}</span>{scene.people.map(person=><PersonCard key={person.name} person={person} lang={lang}/>)}</div>}
   </div>
   <div className="sp-options"><div className="sp-options-title"><span>{t('ТВОЙ ВЫБОР','СЕНІҢ ТАҢДАУЫҢ')}</span><h2>{t('Что ты сделаешь?','Не істейсің?')}</h2></div>{scene.choices.map((choice,i)=><button key={i} type="button" data-testid={'suspect-choice-'+i} onClick={()=>choose(i)}><b>{['A','B','C'][i]}</b><span>{choice.action}</span><ChevronRight size={18}/></button>)}<small>{t('Последствия зависят от твоих решений. Правильность узнаешь в конце.','Салдар шешімдеріңе байланысты. Дұрыстығын соңында білесің.')}</small></div>
   <footer className="sp-footer"><span>{t('Прогресс сохраняется на устройстве','Прогресс құрылғыда сақталады')}</span>{resetConfirm?<span className="sp-reset-confirm"><span>{t('Сбросить текущий путь?','Қазіргі жолды өшіру?')}</span><button onClick={restart}>{t('Да','Иә')}</button><button onClick={()=>setResetConfirm(false)}>{t('Нет','Жоқ')}</button></span>:<button type="button" onClick={()=>setResetConfirm(true)}><RotateCcw size={14}/>{t('Начать заново','Қайта бастау')}</button>}</footer>
  </div>:null}
 <small className="sp-fiction">{t('Оригинальная вымышленная история. Решения относятся только к персонажам и материалам игры.','Бірегей ойдан шығарылған оқиға. Шешімдер тек ойын кейіпкерлері мен материалдарына қатысты.')}</small>
 </section>
}

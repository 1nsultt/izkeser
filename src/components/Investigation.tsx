import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck, FileText, Fingerprint, Images, ListOrdered, Map, MapPin, MessageSquareText, NotebookPen, PanelTopOpen, Radio, Share2, Users, X } from 'lucide-react';
import type { Case, Evidence, EvidenceKind, Progress, Verdict } from '../types';
import { evaluateVerdict } from '../engine';
import './investigation.css';

type Lang = 'ru'|'kk';
const words = (lang:Lang) => (ru:string,kk:string) => lang==='kk' ? kk : ru;
type Props = { lang?:Lang; c:Case; progress:Progress; onChange:(p:Progress)=>void; onBack:()=>void; onShare:(v:Verdict)=>void; onSubmit?:(c:Case,p:Progress,suspectId:string,proof:string[])=>Promise<Verdict> };
type Section = 'evidence'|'suspects'|'notebook'|'verdict';
const fmt=(n:number)=>String(n).padStart(2,'0');
const kindName: Record<EvidenceKind,string>={photo:'Фотоматериал',chat:'Переписка',document:'Документ',map:'Схема',timeline:'Хронология',recording:'Расшифровка'};
const kindIcon={photo:Images,chat:MessageSquareText,document:FileText,map:Map,timeline:ListOrdered,recording:Radio};
const tabs=[{id:'evidence',name:'Улики',icon:Fingerprint},{id:'suspects',name:'Показания',icon:Users},{id:'notebook',name:'Блокнот',icon:NotebookPen},{id:'verdict',name:'Версия',icon:ClipboardCheck}] as const;
// Short, editor-written case questions for the small-screen desk; the full brief remains one tap away.
const question:Record<string,string>={
 training:'Кто переместил закладку из синей книги?',
 c01:'Кому у окна выдачи передали банку с последним роликом?',
 c02:'Кто снял площадь с балкона в первый день после ремонта?',
 c03:'Чья личная минута звучит в конце архивной записи?',
 c04:'Кто изготовил фрагмент ковра из музейной витрины?',
 c05:'Кто составил макет, который попал в печать?',
 c06:'Кто нарисовал станцию на обороте карточки места?',
 c07:'Чей опыт зарегистрировал прибор под куполом?',
 c08:'Чью открытку можно собрать из разрозненных частей?',
 c09:'Кто из дежурных принял нужную коробку?',
 c10:'Кто снял набережную на неподписанном отпечатке?',
 c11:'Чья полевая запись утреннего звонка прозвучала в эфире?',
 c12:'Чей черновик случайно вывели на табло?',
 c13:'Кто построил макет моста из выставочной коробки?',
 c14:'У кого остался конверт после остановки передачи?',
 c15:'Кто автор уравновешенной подвесной скульптуры?',
 c16:'Кто сложил лодку с надписью «Тому, кто сохранил берег»?',
 c17:'Кто сделал кадр с детьми и обручем?',
 c18:'Кто держал микрофон во время сохранившейся записи?',
 c19:'Кто создал узор, скрытый под рамкой?',
 c20:'Чей профиль первым появился на стене во время нужного показа?',
 c21:'Чья подборка фотографий поступила в архив?',
 c22:'В чьём блокноте лежала копия карты?',
 c23:'Чей прибор осветил белую занавеску в финале?',
 c24:'Кто собрал читательский экземпляр?'
};

const questionsKK:Record<string,string>={
 training:'Көк кітаптағы бетбелгіні кім басқа жерге қойды?',
 c01:'Соңғы кинотаспаның қорабын тарату терезесінен кім алды?',
 c02:'Жөндеуден кейінгі алғашқы күні алаңды балконнан кім суретке түсірді?',
 c03:'Мұрағаттағы жазбаның соңғы минуты кімдікі?',
 c04:'Музей сөресіндегі кілемнің бөлігін кім тоқыды?',
 c05:'Баспадан шыққан макетті кім әзірледі?',
 c06:'Орын карточкасының сыртына стансаның суретін кім салды?',
 c07:'Күмбез астындағы аспап кімнің тәжірибесін тіркеді?',
 c08:'Шашылған бөліктерден кімнің ашықхатын құрастыруға болады?',
 c09:'Іздеп отырған қорапты қай кезекші қабылдады?',
 c10:'Қолтаңбасыз фотосуреттегі жағалауды кім түсірді?',
 c11:'Эфирде таңғы қоңыраудың үні естілді. Оны сол жерде кім жазып алған?',
 c12:'Таблоға байқамай кімнің нобайын шығарды?',
 c13:'Көрме қорабындағы көпірдің макетін кім жасады?',
 c14:'Қолдан-қолға беру тоқтағанда конверт кімде қалды?',
 c15:'Тепе-теңдігін сақтап ілініп тұрған мүсінді кім жасады?',
 c16:'«Жағаны сақтап қалған жанға» деген жазуы бар қайықты кім бүктеді?',
 c17:'Балалар мен шеңбер бейнеленген кадрды кім түсірді?',
 c18:'Бізге жеткен жазба жасалғанда микрофон кімнің қолында болды?',
 c19:'Жақтаудың астында қалған өрнекті кім жасады?',
 c20:'Іздеп отырған көрсетілімде қабырғаға алдымен кімнің қыры көрінді?',
 c21:'Мұрағатқа түскен фотосуреттерді кім іріктеген?',
 c22:'Картаның көшірмесі кімнің қойындәптерінде жатты?',
 c23:'Соңында ақ пердеге кімнің аспабынан жарық түсті?',
 c24:'Оқырмандарға арналған дананы кім құрастырды?'
};
const kkKinds:Record<EvidenceKind,string>={photo:'Фотосурет',chat:'Хат алмасу',document:'Құжат',map:'Сызба',timeline:'Оқиғалар реті',recording:'Жазбаның мәтіні'};
const kkPaper:Record<EvidenceKind,string>={photo:'Суреттің сипаттамасы',map:'Сызбаға түсініктеме',chat:'Хаттардың көшірмесі',timeline:'Оқиғалар тізімі',document:'Куәландырылған көшірме',recording:'Жазбаның мәтіні'};
const kkTabs:Record<Section,string>={evidence:'Айғақтар',suspects:'Жауаптар',notebook:'Дәптер',verdict:'Болжам'};
const coverPath=(id:string,lang:Lang)=>id==='training'?'chapter1.webp':id+(lang==='kk'&&/^c(?:0[1-9]|1[0-9]|2[0-4])$/.test(id)?'.kk':'')+'.svg';
function safeVisual(value?:string) { return value && /^\/?(?:art|assets)\/[\w./-]+\.(?:avif|webp|png|jpe?g|svg)$/i.test(value)&&!value.includes('..') ? import.meta.env.BASE_URL+value.replace(/^\//,'') : undefined }
function timeKey(v:string) {
 const t=v.match(/(?:^|\D)([01]?\d|2[0-3])[:.]([0-5]\d)(?:\D|$)/);
 return t ? Number(t[1])*60+Number(t[2]) : Infinity;
}
const evidenceId=(idx:number,lang:Lang)=>words(lang)('Улика ','Айғақ ')+fmt(idx+1);
const paperForm:Record<EvidenceKind,string>={photo:'Опись изображения',map:'Чтение схемы',chat:'Копия переписки',timeline:'Выписка событий',document:'Заверенная копия',recording:'Текст записи'};

function EvidenceReader({lang,c,index,progress,onClose,onOpen,onPin}:{lang:Lang;c:Case;index:number;progress:Progress;onClose:()=>void;onOpen:(i:number)=>void;onPin:(id:string)=>void}){
 const t=words(lang),label=lang==='kk'?kkKinds:kindName,form=lang==='kk'?kkPaper:paperForm;
 const ref=useRef<HTMLDialogElement>(null),title=useId(),reader=useRef<HTMLElement>(null);
 const ev=c.evidence[index],Icon=kindIcon[ev.kind],pinned=progress.pinned.includes(ev.id),img=safeVisual(ev.visual);
 useEffect(()=>{const d=ref.current;if(!d)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';if(!d.open)d.showModal();return()=>{d.close();document.body.style.overflow=old}},[]);
 useEffect(()=>{reader.current?.scrollTo(0,0)},[ev.id]);
 return <dialog ref={ref} className="inv-dialog" aria-labelledby={title} data-testid="evidence-dialog" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const box=e.currentTarget.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)onClose()}}}>
   <div className="inv-reader-top"><span><Icon size={18}/> {t('Материалы дела','Іс материалдары')} / {fmt(index+1)}</span><button type="button" data-testid="reader-close" aria-label={t('Закрыть улику','Айғақты жабу')} onClick={onClose} autoFocus><X size={21}/></button></div>
   <article ref={reader} className={'inv-reader inv-reader--'+ev.kind}>
    <div className="inv-reader-kicker"><span>{form[ev.kind]}</span><span>{t('Лист','Парақ')} {fmt(index+1)} / {fmt(c.evidence.length)}</span></div>
    <h2 id={title}>{ev.title}</h2>
    <dl className="inv-meta"><div><dt>{t('Источник','Дереккөз')}</dt><dd>{ev.source}</dd></div><div><dt>{t('Время на материале','Материалда көрсетілген уақыт')}</dt><dd>{ev.time}</dd></div></dl>
    {img&&<figure className="inv-figure"><img src={img} alt={t('Иллюстрация к улике «'+ev.title+'»','«'+ev.title+'» айғағының суреті')} loading="lazy"/><figcaption>{t('Иллюстрация к материалу','Материалға қосымша сурет')}</figcaption></figure>}
    <div className="inv-transcript"><span>{label[ev.kind]}</span><p>{ev.body}</p></div>
    <div className="inv-margin"><strong>{t('При осмотре','Байқалған жайт')}</strong><p>{ev.detail}</p></div>
    <button type="button" className={'inv-paper-btn'+(pinned?' is-pinned':'')} data-testid="reader-pin" aria-pressed={pinned} onClick={()=>onPin(ev.id)}><Bookmark size={16} fill={pinned?'currentColor':'none'}/>{pinned?t('Убрать из блокнота','Дәптерден алып тастау'):t('Закрепить в блокноте','Дәптерге белгіле')}</button>
   </article>
   <div className="inv-reader-foot"><button type="button" disabled={index===0} aria-label={t('Предыдущая улика','Алдыңғы айғақ')} onClick={()=>onOpen(index-1)}><ChevronLeft size={18}/><span>{t('Назад','Артқа')}</span></button><span>{lang==='kk'?fmt(index+1)+' / '+fmt(c.evidence.length):index+1+' из '+c.evidence.length}</span>{index+1<c.evidence.length?<button type="button" data-testid="reader-next" onClick={()=>onOpen(index+1)}>{t('Следующая','Келесі')} <ChevronRight size={18}/></button>:<button type="button" onClick={onClose}>{t('К делу','Іске оралу')} <Check size={18}/></button>}</div>
 </dialog>
}
function EvidenceCard({lang,ev,num,opened,pinned,onClick}:{lang:Lang;ev:Evidence;num:number;opened:boolean;pinned:boolean;onClick:()=>void}){
 const t=words(lang),label=lang==='kk'?kkKinds:kindName;
 const Icon=kindIcon[ev.kind],img=safeVisual(ev.visual);
 return <button className={'inv-file inv-file--'+ev.kind} data-testid={'evidence-'+ev.id} onClick={onClick} aria-label={evidenceId(num,lang)+': '+ev.title+(opened?t(', осмотрена',', қаралды'):'')}>
  <span aria-hidden="true" className="inv-file-mark">{img?<img src={img} alt="" loading="lazy"/>:<Icon strokeWidth={1.4}/>}<small>{fmt(num+1)}</small></span>
  <span className="inv-file-label"><small>{label[ev.kind]} <i>·</i> {ev.time}</small><strong>{ev.title}</strong><span>{ev.source}</span></span>
  <span className="inv-file-status" aria-label={pinned?t('Закреплена','Белгіленді'):opened?t('Осмотрена','Қаралды'):t('Открыть','Ашу')}>{pinned?<Bookmark size={17} fill="currentColor"/>:opened?<Check size={17}/>:<ChevronRight size={17}/>}</span>
 </button>
}
function Desk({lang='ru',c,progress:p,onChange,onBack,onShare,onSubmit}:Props) {
 const t=words(lang),label=lang==='kk'?kkKinds:kindName;
 const [section,selectSection]=useState<Section>(p.verdict?.correct?'verdict':'evidence'),[view,setView]=useState<'files'|'time'>('files'),[active,setActive]=useState<number|null>(null),[lead,setLead]=useState(''),[proof,setProof]=useState<string[]>([]),[feedback,setFeedback]=useState(''),[showIntro,setShowIntro]=useState(()=>p.opened.length===0&&!p.verdict&&!(typeof window!=='undefined'&&window.matchMedia('(max-width:760px)').matches)),[showHint,setShowHint]=useState(false);
 const [submitting,setSubmitting]=useState(false);const submitLock=useRef(false);
 const nav=useRef<HTMLElement>(null),firstRender=useRef(true),hdr=useId(),feedbackId=useId();const need=c.solution.requiredEvidenceIds.length;
 const solved=p.verdict?.correct===true;const seen=c.evidence.filter(e=>p.opened.includes(e.id));const timeRows=c.evidence.map((e,i)=>({e,i})).filter(({e})=>p.opened.includes(e.id)).sort((a,b)=>timeKey(a.e.time)-timeKey(b.e.time)||a.i-b.i);
 useEffect(()=>{if(firstRender.current){firstRender.current=false;return}if(nav.current&&nav.current.getBoundingClientRect().top<0)nav.current.scrollIntoView({block:'start'})},[section]);
 const notices:Record<string,string>={
  full:t('Уже выбрано улик: '+need+'. Сними отметку с одной, чтобы выбрать другую.',need+' айғақ таңдалды. Басқасын таңдау үшін біреуінен белгіні алып таста.'),
  person:t('Сначала выбери участника, на которого указывают материалы.','Алдымен айғақтар қай адамға нұсқайтынын белгіле.'),
  count:t('Для проверки выбери улики: '+proof.length+' из '+need+'.','Тексеру үшін '+need+' айғақ керек. Таңдалғаны: '+proof.length+'.'),
  network:t('Не удалось записать версию в общую статистику. Проверьте интернет и попробуйте ещё раз.','Болжам жалпы статистикаға жазылмады. Интернетті тексеріп, қайта байқап көріңіз.'),
  incorrect:t('Версия не подтверждена. Пересмотри показания и проверь, доказывают ли выбранные улики именно твою версию. Можно попробовать ещё раз.','Болжам расталмады. Куәлардың сөзін айғақтармен тағы бір салыстыр. Қайта байқап көруге болады.')
 };
 function patch(d:Partial<Progress>){onChange({...p,startedAt:p.startedAt||new Date().toISOString(),...d})}
 function open(i:number){const e=c.evidence[i];if(!e)return;if(!p.opened.includes(e.id))patch({opened:[...p.opened,e.id]});setActive(i)}
 function pin(id:string){patch({pinned:p.pinned.includes(id)?p.pinned.filter(k=>k!==id):[...p.pinned,id]})}
 function go(s:Section){selectSection(s);setFeedback('')}
 function flip(id:string){if(proof.includes(id)){setProof(proof.filter(x=>x!==id));setFeedback('')}else if(proof.length>=need){setFeedback('full')}else{setProof([...proof,id]);setFeedback('')}}
 async function submit(){if(submitLock.current)return;if(!lead){setFeedback('person');return}if(proof.length!==need){setFeedback('count');return}
  submitLock.current=true;setSubmitting(true);try{const v=onSubmit?await onSubmit(c,p,lead,proof):evaluateVerdict(c,p,lead,proof);if(v.correct){patch({attempts:v.attempts,verdict:v});setFeedback('');nav.current?.scrollIntoView({block:'start'})}else{patch({attempts:v.attempts});setFeedback('incorrect')}}catch{setFeedback('network')}finally{submitLock.current=false;setSubmitting(false)}
 }
 function giveHint(){if(p.hints<3&&!solved){patch({hints:p.hints+1});setShowHint(true)}}
 return <div lang={lang} className="inv" data-testid="investigation">
  <header className="inv-head">
   <div className="inv-breadcrumb"><button onClick={onBack}><ArrowLeft size={17}/> {t('На главную','Басты бетке')}</button><span>{t('Следственная редакция','Тергеу редакциясы')} / {c.id==='training'?t('Практикум','Жаттығу'):t('Досье','Іс қағаздары')}</span></div>
   <div className="inv-headline"><div><p className="inv-kicker"><span className="inv-live" data-solved={solved} />{solved?t('Дело закрыто','Іс жабылды'):t('Идёт расследование','Тергеу жүріп жатыр')} <i>/</i> {c.chapter}</p><h1>{c.title}</h1><p className="inv-head-meta"><span><MapPin size={14}/>{c.location}</span><span>{c.incidentTime}</span></p></div>
   <div className="inv-head-tools"><span className="inv-negative" aria-hidden="true"><img key={coverPath(c.id,lang)} src={import.meta.env.BASE_URL+'art/'+coverPath(c.id,lang)} alt="" onError={e=>{e.currentTarget.style.visibility='hidden'}}/><i>{c.id==='training'?'00':c.id==='bonus'?'★':c.id.slice(1)} / {t('ДД','КІ')}</i></span><button className="inv-brief-trigger" aria-expanded={showIntro} onClick={()=>setShowIntro(!showIntro)}><BookOpen size={17}/> {t('Вводная','Іс туралы')} <ChevronDown size={15}/></button></div></div>
   {showIntro?<div className="inv-brief"><strong>{c.subtitle}</strong><p>{c.intro}</p></div>:<div className="inv-mission"><small>{t('Твоя задача','Міндетің')}</small><p>{(lang==='kk'?questionsKK:question)[c.id]??(c.subtitle||c.intro)}</p></div>}
  </header>
  <nav ref={nav} className="inv-tabs" aria-label={t('Разделы расследования','Тергеу бөлімдері')}>{tabs.map(t=><button key={t.id} data-testid={'tab-'+t.id} aria-current={section===t.id?'page':undefined} onClick={()=>go(t.id)}><t.icon size={18}/><span>{lang==='kk'?kkTabs[t.id]:t.name}</span>{t.id==='evidence'&&<small>{seen.length}/{c.evidence.length}</small>}</button>)}</nav>
  <section className="inv-work" aria-labelledby={hdr}>
   {section==='evidence'&&<>
    <div className="inv-section-heading"><div><p className="inv-eyebrow">01 / {t('Материалы дела','Іс материалдары')}</p><h2 id={hdr}>{t('Стол улик','Айғақтар үстелі')}</h2><p>{t('Открой материалы и проверь, что связывает участника с событием. Важное можно закрепить в блокноте.','Материалдарды қарап шық. Оқиғаға кімнің қатысы барын көрсететін айғақтарды дәптерге белгіле.')}</p></div>
    <div className="inv-view-toggle" aria-label={t('Вид материалов','Материалдардың көрсетілуі')}><button aria-pressed={view==='files'} onClick={()=>setView('files')}><PanelTopOpen size={16}/>{t('Опись','Тізім')}</button><button aria-pressed={view==='time'} onClick={()=>setView('time')}><ListOrdered size={16}/>{t('По времени','Уақытымен')}</button></div></div>
    {view==='files'?<div className="inv-files">{c.evidence.map((e,i)=><EvidenceCard lang={lang} key={e.id} ev={e} num={i} opened={p.opened.includes(e.id)} pinned={p.pinned.includes(e.id)} onClick={()=>open(i)}/>)}</div>:
    <div className="inv-timeline"><p className="inv-guide">{t('Время, указанное на осмотренных материалах. Дату и контекст сверяй с источником.','Мұнда ашылған материалдардағы уақыт көрсетіледі. Күні мен мән-жайын дереккөзден тексер.')}</p>{timeRows.length?timeRows.map(({e,i})=><button key={e.id} onClick={()=>open(i)}><time>{e.time}</time><span><small>{label[e.kind]} / {fmt(i+1)}</small><strong>{e.title}</strong></span><ChevronRight size={16}/></button>):<p>{t('Пока нет отметок: открой первую улику в описи.','Әзірше белгі жоқ. Тізімге оралып, алғашқы айғақты аш.')}</p>}</div>}
    <div className="inv-next"><span>{seen.length===c.evidence.length?t('Все материалы осмотрены.','Барлық материал қаралды.'):t('Осмотрено: '+seen.length+' из '+c.evidence.length+'.','Қаралғаны: '+seen.length+' / '+c.evidence.length+'.')}</span><button onClick={()=>go('suspects')}>{t('Читать показания','Куәлардың жауабын оқу')} <ArrowRight size={17}/></button></div>
   </>}
   {section==='suspects'&&<><div className="inv-section-heading"><div><p className="inv-eyebrow">02 / {t('Свидетельства','Куә сөздері')}</p><h2 id={hdr}>{t('Участники дела','Іске қатысы бар адамдар')}</h2><p>{t('Перед тобой их слова, а не установленные факты. Сопоставь показания с уликами.','Бұл сөздердің растығы әлі анықталған жоқ. Әр жауапты айғақтармен салыстыр.')}</p></div></div>
    <div className="inv-witnesses">{c.suspects.map((s,i)=><article className="inv-witness" key={s.id}><header><div className="inv-initial" aria-hidden="true">{s.initials}</div><div><small>{t('Протокол','Хаттама')} {fmt(i+1)}</small><h3>{s.name}</h3><span>{s.role}</span></div></header><blockquote>{s.statement}</blockquote></article>)}</div><div className="inv-next"><span>{t('Сравни показания с материалами.','Жауаптарды іс материалдарымен салыстыр.')}</span><button onClick={()=>go('verdict')}>{t('Собрать версию','Болжам ұсыну')} <ArrowRight size={17}/></button></div>
   </>}
   {section==='notebook'&&<><div className="inv-section-heading"><div><p className="inv-eyebrow">03 / {t('Личные записи','Жеке жазбалар')}</p><h2 id={hdr}>{t('Блокнот','Қойындәптер')}</h2><p>{t('Закреплённые улики и твои мысли сохраняются на этом устройстве.','Белгіленген айғақтар мен өз жазбаларың осы құрылғыда сақталады.')}</p></div></div>
    <div className="inv-notebook"><div><h3><Bookmark size={18}/> {t('Закладки','Бетбелгілер')} <small>{p.pinned.length}</small></h3>{c.evidence.filter(e=>p.pinned.includes(e.id)).map(e=><div key={e.id} className="inv-bookmark"><button onClick={()=>open(c.evidence.indexOf(e))}>{e.title}<ChevronRight size={15}/></button><button aria-label={t('Убрать закладку: ','Бетбелгіні өшіру: ')+e.title} onClick={()=>pin(e.id)}><X size={15}/></button></div>)}{!p.pinned.length&&<p>{t('Открой улику и нажми «Закрепить в блокноте».','Айғақты ашып, «Дәптерге белгіле» түймесін бас.')}</p>}</div>
    <label className="inv-note-label"><span>{t('Рабочая версия','Алдын ала болжам')}</span><textarea data-testid="notes" maxLength={3000} value={p.notes} onChange={e=>patch({notes:e.target.value})} placeholder={t('Что не совпадает? Какой документ это подтверждает?','Қай тұсы сәйкес емес? Оны қай құжат растайды?')}/><small>{p.notes.length}/3000</small></label></div>
   </>}
   {section==='verdict'&&(!solved?<><div className="inv-section-heading"><div><p className="inv-eyebrow">04 / {t('Заключение','Қорытынды')}</p><h2 id={hdr}>{t('Проверка версии','Болжамды тексеру')}</h2><p>{t('Ответь на вопрос дела: выбери участника и приложи решающие материалы. Неверная версия стоит 10 баллов, но не закрывает дело.','Сұраққа жауап бер: бір адамды таңдап, шешуші айғақтарды белгіле. Болжамың қате болса, 10 ұпай шегеріледі, бірақ істі жалғастыра аласың.')}</p></div></div>
    <div className="inv-verdict-form"><div><fieldset><legend><span>1</span> {t('На кого указывают улики?','Айғақтар кімді көрсетеді?')}</legend>{c.suspects.map(s=><label className="inv-choice" key={s.id}><input type="radio" name={hdr+'lead'} value={s.id} data-testid={'lead-'+s.id} checked={lead===s.id} onChange={()=>{setLead(s.id);setFeedback('')}}/><span><strong>{s.name}</strong><small>{s.role}</small></span></label>)}</fieldset>
    <div className="inv-hints"><button aria-expanded={showHint} onClick={()=>setShowHint(!showHint)}><CircleHelp size={17}/> {t('Подсказки:','Кеңестер:')} {p.hints}/3 <ChevronDown size={16}/></button>{showHint&&<div><p>{t('Каждая подсказка уменьшает счёт на 12 баллов.','Әр кеңес үшін 12 ұпай шегеріледі.')}</p>{c.hints.slice(0,p.hints).map((h,i)=><p key={i}><b>{i+1}.</b> {h}</p>)}{p.hints<3&&<button data-testid="hint-next" onClick={giveHint}>{t('Открыть подсказку','Кеңесті ашу:')} {p.hints+1}</button>}</div>}</div></div>
    <fieldset><legend><span>2</span> {t('Какие улики это доказывают?','Мұны қандай айғақтар дәлелдейді?')}</legend><p className="inv-field-help">{t('Нужно выбрать:','Таңдау керек:')} {need}. {t('Отмечено:','Белгіленгені:')} {proof.length}. {t('Доступны только осмотренные материалы.','Тек өзің ашқан материалдарды таңдай аласың.')}</p>{seen.length?seen.map(e=><label className="inv-choice" key={e.id}><input data-testid={'proof-'+e.id} type="checkbox" checked={proof.includes(e.id)} onChange={()=>flip(e.id)}/><span><strong>{e.title}</strong><small>{label[e.kind]} · {e.time}</small></span></label>):<button className="inv-text-action" onClick={()=>go('evidence')}>{t('Перейти к уликам','Айғақтарға өту')} <ArrowRight size={16}/></button>}</fieldset></div>
    <div className="inv-submit"><div><small>{t('Отправлено версий:','Ұсынылған болжамдар:')} {p.attempts}</small><p id={feedbackId} data-testid="verdict-feedback" role="status">{notices[feedback]}</p></div><button className="inv-main-btn" data-testid="submit-verdict" disabled={submitting} aria-busy={submitting} aria-describedby={feedbackId} onClick={submit}><ClipboardCheck size={18}/> {t('Проверить версию','Болжамды тексеру')}</button></div>
   </>:<><div className="inv-result" data-testid="verdict-success"><div className="inv-result-top"><span className="inv-stamp">{t('Дело закрыто','Іс жабылды')}</span><span className="inv-result-score">{p.verdict!.score} <small>{t('баллов','ұпай')}</small></span></div>
    <p className="inv-eyebrow">{t('Итог расследования','Тергеу нәтижесі')}</p><h2 id={hdr}>{c.suspects.find(s=>s.id===c.solution.suspectId)?.name}</h2><h3>{t('Что произошло','Не болды?')}</h3><p>{c.solution.explanation}</p>
    <h3>{t('Решающие улики','Шешуші айғақтар')}</h3><div className="inv-result-proofs">{c.solution.requiredEvidenceIds.map(id=>{const i=c.evidence.findIndex(e=>e.id===id);return i>=0&&<button key={id} onClick={()=>open(i)}>{fmt(i+1)} / {c.evidence[i].title} <ArrowRight size={14}/></button>})}</div>
    <h3>{t('Почему не остальные?','Неге басқа қатысушылар емес?')}</h3><p>{c.solution.whyOthers}</p><aside><strong>{t('Послесловие','Соңғы сөз')}</strong><p>{c.solution.reveal}</p></aside><div className="inv-result-foot"><button className="inv-main-btn" data-testid="share-result" onClick={()=>onShare(p.verdict!)}><Share2 size={17}/> {t('Поделиться без спойлеров','Шешімін ашпай бөлісу')}</button><button className="inv-paper-btn" onClick={onBack}>{t('На главную','Басты бетке')} <ArrowRight size={16}/></button></div>
    <small className="inv-release-note">{t('Дело дня меняется в 00:00 по времени Казахстана (UTC+5).','Келесі іс Қазақстан уақытымен түнгі 00:00-де ашылады (UTC+5).')}</small>
   </div></>)}
  </section>
  {active!==null&&<EvidenceReader lang={lang} c={c} index={active} progress={p} onOpen={open} onClose={()=>setActive(null)} onPin={pin}/>}
 </div>
}
export default function Investigation(props:Props){return <Desk key={props.c.id} {...props}/>}

import {useEffect,useId,useState} from 'react';
import {ChevronDown, RefreshCw, WifiOff} from 'lucide-react';
import {CaseStatsError,readCaseStats,type CaseStats} from '../globalStats';
import './global-stats.css';

const copy = {
  ru: {
    title:'Сводка расследования', kicker:'Общая статистика', refresh:'Обновить статистику',
    loading:'Загружаем сводку…', offline:'Вы не в сети. Сводка обновится, когда появится интернет.',
    unavailable:'Сводка сейчас недоступна. Игру можно продолжить.', unconfigured:'В этом издании общая статистика не подключена.',
    started:'Начали', solved:'Раскрыли', unfinished:'Пока не раскрыли', failed:'Пока с ошибкой',
    failInfo:'Ещё не раскрыли дело и отправили хотя бы одну неверную версию. Это часть игроков, которые пока не раскрыли дело.',
    rate:'раскрыли дело', noRate:'Пока никто не начал дело.', about:'Как считаем', scope:'Каждый вошедший игрок учитывается один раз на дело. Гости и тренировка не входят в сводку.',
    rateInfo:'Доля раскрытых дел рассчитана среди тех, кто начал это дело.', attempts:'Всего отправлено версий', training:'Учебное дело не входит в общую статистику.',
  },
  kk: {
    title:'Тергеу нәтижесі', kicker:'Жалпы статистика', refresh:'Статистиканы жаңарту',
    loading:'Деректер жүктелуде…', offline:'Интернет байланысы жоқ. Байланыс орнағанда деректер жаңарады.',
    unavailable:'Қазір статистиканы көру мүмкін емес. Ойынды жалғастыра аласыз.', unconfigured:'Бұл нұсқада жалпы статистика қосылмаған.',
    started:'Істі бастады', solved:'Істі ашты', unfinished:'Әлі ашпады', failed:'Әзірге қателесті',
    failInfo:'Кемінде бір қате болжам ұсынған, бірақ істі әлі ашпаған ойыншылар. Олар істі әлі ашпаған ойыншылардың қатарына кіреді.',
    rate:'істі ашты', noRate:'Бұл істі әзірге ешкім бастаған жоқ.', about:'Қалай есептеледі?', scope:'Аккаунтына кірген әр ойыншы бір істе бір рет қана есептеледі. Қонақтар мен жаттығу нәтижелері есепке алынбайды.',
    rateInfo:'Пайыз осы істі бастаған барлық ойыншыға қатысты есептелген.', attempts:'Ұсынылған болжамдар саны', training:'Жаттығу тапсырмасы жалпы статистикаға кірмейді.',
  },
} as const;
const isOffline = () => navigator.onLine === false;
type Stage = {caseId:string;mode:'loading'|'offline'|'request'|'unconfigured'} | {caseId:string;mode:'ready';data:CaseStats};
export default function GlobalStats({caseId,lang,revision=0}:{caseId:string;lang:'ru'|'kk';revision?:number}) {
  const t = copy[lang], uid=useId();
  const [nonce,setNonce] = useState(0), [stage,setStage] = useState<Stage>({caseId,mode:'loading'});
  useEffect(()=>{
    if (caseId==='training') return;
    let active=true, generation=0;
    const load = async () => {
      const thisRequest = ++generation;
      if (isOffline()) {setStage({caseId,mode:'offline'});return;}
      setStage({caseId,mode:'loading'});
      try {
        const data=await readCaseStats(caseId);
        if (active && generation===thisRequest) setStage({caseId,mode:'ready',data});
      } catch(err) {
        if (active && generation===thisRequest) setStage({caseId,mode:
          isOffline() || (err instanceof CaseStatsError && err.kind==='offline') ? 'offline'
          : err instanceof CaseStatsError && err.kind==='unconfigured' ? 'unconfigured' : 'request'});
      }
    };
    void load(); window.addEventListener('online',load); window.addEventListener('offline',load);
    return ()=>{active=false; ++generation;window.removeEventListener('online',load);window.removeEventListener('offline',load);};
  },[caseId,revision,nonce]);
  const data=stage.caseId===caseId && stage.mode==='ready' ? stage.data : null;
  const mode=stage.caseId===caseId ? stage.mode : 'loading';
  const format=new Intl.NumberFormat(lang==='kk'?'kk-KZ':'ru-KZ');
  const pct=new Intl.NumberFormat(lang==='kk'?'kk-KZ':'ru-KZ',{style:'percent',maximumFractionDigits:1});
  const counts=['started','solved','unfinished','failed'] as const;
  return <section className="iz-stat" aria-labelledby={uid}>
    <div className="iz-stat-head"><div><p className="iz-stat-kicker">{t.kicker}</p><h2 id={uid}>{t.title}</h2></div>
    {caseId!=='training' && <button type="button" className="iz-stat-refresh" aria-label={t.refresh} title={t.refresh} onClick={()=>setNonce(n=>n+1)} disabled={mode==='loading'}><RefreshCw size={17} aria-hidden="true"/></button>}</div>
    {caseId==='training'?<p className="iz-stat-status">{t.training}</p>:
    <div aria-busy={mode==='loading'} aria-live="polite" aria-atomic="true">
      {data?<><dl className="iz-stat-counts">{counts.map(k=><div key={k}><dt>{t[k]}</dt><dd>{format.format(data[k])}</dd></div>)}</dl>
      <div className="iz-stat-rate"><span>{data.solveRate===null?t.noRate:<><b>{pct.format(data.solveRate/100)}</b> {t.rate}</>}</span>
      {data.solveRate!==null&&<span className="iz-stat-track" aria-hidden="true"><i style={{width:data.solveRate+'%'}}/></span>}</div>
      <details className="iz-stat-help"><summary>{t.about}<ChevronDown size={14} aria-hidden="true"/></summary><div><p>{t.scope} {t.rateInfo}</p>
      <p><strong>{t.failed}:</strong> {t.failInfo}</p><p>{t.attempts}: <b>{format.format(data.attempts)}</b>.</p></div></details></>:
      mode==='loading'?<div className="iz-stat-loading"><span>{t.loading}</span><div aria-hidden="true">{counts.map(k=><i key={k}/>)}</div></div>:
      <p className="iz-stat-status">{mode==='offline'&&<WifiOff size={16} aria-hidden="true"/>}{mode==='offline'?t.offline:mode==='unconfigured'?t.unconfigured:t.unavailable}</p>}
    </div>}</section>;
}

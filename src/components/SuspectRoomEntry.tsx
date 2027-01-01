import {ArrowRight,Fingerprint} from 'lucide-react';
import {emptyRoom,sanitizeRoom,type RoomSave} from '../suspect-room';
import './suspect-mode.css';
type Lang='ru'|'kk';
const T=(language:Lang)=>(ru:string,kk:string)=>language==='kk'?kk:ru;
const art=import.meta.env.BASE_URL+'art/suspect-cover.svg';
export function RoomEntry({lang,save,onClick}:{lang:Lang;save?:RoomSave;onClick:()=>void}){
 const t=T(lang),s=sanitizeRoom(save??emptyRoom());
 return <button className="sp-entry room-entry" data-testid="start-suspect" onClick={onClick}>
 <div className="sp-entry-art"><img src={art} alt=""/><span><Fingerprint size={17}/>{t('РЕЖИМ 02','2-РЕЖИМ')}</span></div>
 <div className="sp-entry-copy"><span>{t('СМЕНИ РОЛЬ · ИНТЕРАКТИВНАЯ 2D-ИГРА','РӨЛІҢДІ АУЫСТЫР · 2D ОЙЫН')}</span><strong>{t('Подозреваемый: место события','Күдікті: оқиға орны')}</strong><p>{t('Ходи по архиву, осматривай предметы и собери доказательства руками.','Мұрағатта жүр, заттарды қара және дәлелдерді жина.')}</p><small>{s.finished?t('Доступно повторное прохождение','Қайталап ойнауға болады'):s.inspected.length?t('Продолжить игру','Ойынды жалғастыру'):t('Новая игровая история · 3–5 мин','Жаңа ойын оқиғасы · 3–5 мин')}</small></div><span className="sp-entry-arrow"><ArrowRight size={25}/></span>
 </button>
}

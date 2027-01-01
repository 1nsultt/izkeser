import { useEffect, useId, useRef } from 'react';
import { BadgeCheck, ChevronRight, Fingerprint, LogOut, Send, X } from 'lucide-react';
import { type useAccount } from '../cloud';
import './account.css';
import { BrandedProviders, brandedConfigured } from './BrandedProviders';
import { useBrandedAuth } from '../branded-auth';

const copy = {
  ru: {
    eyebrow: 'БЮРО ІЗКЕСЕР · УЧЁТНАЯ КАРТОЧКА', title: 'Удостоверение сыщика', guest: 'Играете как гость',
    hint: 'Можно расследовать без регистрации. Войдите, чтобы ваши новые результаты учитывались в общей статистике.',
    signed: 'Вы вошли в аккаунт', name: 'Сыщик', google: 'Войти через Google', telegram: 'Войти через Telegram',
    unavailable: 'Пока не подключён', available: 'Перейти ко входу', continue: 'Продолжить без входа',
    close: 'Закрыть', dossier: 'Открыть личное досье', leave: 'Выйти на этом устройстве', pending: 'Проверяем аккаунт…',
    progress: 'Записи расследований остаются в этом браузере. Смена аккаунта не переносит и не удаляет их.',
    errors: { offline: 'Нет интернета. Проверьте соединение или продолжайте как гость.', cancelled: 'Вход отменён. Можно попробовать ещё раз.', unavailable: 'Этот способ входа пока недоступен.', callback: 'Не удалось завершить вход. Начните вход ещё раз в этом же браузере.', signin: 'Не удалось открыть страницу входа. Попробуйте ещё раз.', signout: 'Не удалось выйти. Проверьте соединение и попробуйте ещё раз.', session: 'Не удалось проверить аккаунт. Обновите страницу при стабильном соединении.' },
  },
  kk: {
    eyebrow: 'ІЗКЕСЕР БЮРОСЫ · ЕСЕП КАРТОЧКАСЫ', title: 'Ізкесер куәлігі', guest: 'Қонақ ретінде ойнап отырсыз',
    hint: 'Тіркелмей-ақ іс тергеуге болады. Жаңа нәтижелеріңіз жалпы статистикаға қосылсын десеңіз, аккаунтыңызға кіріңіз.',
    signed: 'Аккаунтыңызға кірдіңіз', name: 'Ізкесер', google: 'Google арқылы кіру', telegram: 'Telegram арқылы кіру',
    unavailable: 'Әзірге қосылмаған', available: 'Кіру бетіне өту', continue: 'Қонақ ретінде жалғастыру',
    close: 'Жабу', dossier: 'Жеке іс қағазын ашу', leave: 'Осы құрылғыда аккаунттан шығу', pending: 'Аккаунт тексеріліп жатыр…',
    progress: 'Тергеу жазбалары осы браузерде сақталады. Аккаунтты ауыстырғанда олар көшірілмейді және жойылмайды.',
    errors: { offline: 'Интернет жоқ. Байланысты тексеріңіз немесе қонақ ретінде жалғастырыңыз.', cancelled: 'Кіру тоқтатылды. Қайталап көруге болады.', unavailable: 'Бұл кіру тәсілі әзірге қолжетімсіз.', callback: 'Кіру аяқталмады. Осы браузерде қайта кіріп көріңіз.', signin: 'Кіру беті ашылмады. Қайталап көріңіз.', signout: 'Шығу мүмкін болмады. Байланысты тексеріп, қайталап көріңіз.', session: 'Аккаунт тексерілмеді. Интернет қосылғанда бетті жаңартыңыз.' },
  },
} as const;

function GoogleGlyph({size=21}:{size?:number}) { return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false"><path fill="#4285F4" d="M43.61 24.46c0-1.39-.12-2.72-.35-4H24v7.58h10.96c-.47 2.55-1.91 4.71-4.07 6.15v5h6.59c3.85-3.54 6.13-8.75 6.13-14.73z"/><path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.51-4.96l-6.59-5A12.3 12.3 0 0 1 24 36.23c-5.32 0-9.83-3.59-11.44-8.42H5.77v5.15A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.56 27.81a12.02 12.02 0 0 1 0-7.62v-5.15H5.77a20 20 0 0 0 0 17.92z"/><path fill="#EA4335" d="M24 11.77c3 0 5.69 1.03 7.8 3.05l5.86-5.86A19.23 19.23 0 0 0 24 4 20 20 0 0 0 5.77 15.04l6.79 5.15A12.02 12.02 0 0 1 24 11.77z"/></svg>}

type Props = { lang: 'ru' | 'kk'; account: ReturnType<typeof useAccount>; onClose: () => void; onProfile?: () => void };
export default function Account({ lang, account, onClose, onProfile }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const title = useId();
  const t = copy[lang];
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const opener = document.activeElement;
    if (!node.open) node.showModal();
    close.current?.focus({ preventScroll: true });
    return () => {
      node.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const displayName = [account.user?.user_metadata?.detective_name, account.user?.user_metadata?.full_name, account.user?.user_metadata?.name, account.user?.user_metadata?.preferred_username]
    .find((s): s is string => typeof s === 'string' && !!s.trim())?.trim().slice(0, 90) ?? t.name;

  return <dialog className="iz-account" aria-labelledby={title} lang={lang} ref={dialog}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <div className="iz-account__inner">
      <div className="iz-account__heading"><div className="iz-account__imprint"><Fingerprint size={24} aria-hidden="true"/><span>{t.eyebrow}</span></div>
        <button type="button" className="iz-account__close" ref={close} onClick={onClose} aria-label={t.close}><X size={21} aria-hidden="true"/></button>
      </div>
      <h2 id={title}>{t.title}</h2>
      <div className="iz-account__body" aria-busy={account.loading}>
        {account.user
          ? <><div className="iz-account__identity"><BadgeCheck size={30} aria-hidden="true"/><div><small>{t.signed}</small><strong>{displayName}</strong></div></div>
            {onProfile&&<button type="button" className="outline-action" onClick={()=>{onClose();onProfile()}}><Fingerprint size={17}/>{t.dossier}<ChevronRight size={16}/></button>}<button type="button" className="iz-account__signout" disabled={account.loading} onClick={() => void account.signOut()}><LogOut size={17} aria-hidden="true"/>{t.leave}</button></>
          : <><strong className="iz-account__guest">{t.guest}</strong><p>{t.hint}</p>
            {brandedConfigured && useBrandedAuth(location.href,import.meta.env.VITE_BRANDED_AUTH === 'true') ? <BrandedProviders lang={lang} account={account}/> : <div className="iz-account__providers">
              {(['google', 'telegram'] as const).map(provider => {
                const enabled = provider === 'google' ? account.googleEnabled : account.telegramEnabled;
                const Icon = provider === 'telegram' ? Send : GoogleGlyph;
                return <button type="button" key={provider} disabled={!enabled || account.loading} onClick={() => void account.signIn(provider)}>
                  <Icon size={21} aria-hidden="true"/><span>{t[provider]}<small>{enabled ? t.available : t.unavailable}</small></span>{enabled && <ChevronRight size={17} aria-hidden="true"/>}
                </button>;
              })}
            </div>}</>}
      </div>
      {account.loading && <p role="status" className="iz-account__status">{t.pending}</p>}
      {account.error && <p role="alert" className="iz-account__error">{t.errors[account.error] ?? t.errors.session}</p>}
      <footer><p>{t.progress}</p><button type="button" className="iz-account__continue" onClick={onClose}>{account.user ? t.close : t.continue}</button></footer>
    </div>
  </dialog>;
}

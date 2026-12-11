import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { APPS } from '../os/apps.js';
import { WALLPAPERS } from '../os/wallpapers.js';
import { AppIcon } from './AppIcon.jsx';
import './NotificationCenter.css';

const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
function ago(t, now) {
  const s = Math.round((t - now) / 1000);
  if (s > -45) return 'agora';
  const m = Math.round(s / 60);
  if (m > -60) return rtf.format(m, 'minute');
  return rtf.format(Math.round(m / 60), 'hour');
}

/* ---------- widget: data + mini calendário ---------- */
function CalendarWidget({ now }) {
  const y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
  const firstDow = new Date(y, m, 1).getDay(); // 0 = domingo
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const weekday = now.toLocaleDateString('pt-BR', { weekday: 'long' });
  const month = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return (
    <div className="nc-widget nc-cal">
      <div className="nc-cal-left">
        <span className="nc-cal-weekday">{weekday}</span>
        <span className="nc-cal-day">{today}</span>
        <span className="nc-cal-month">{month}</span>
      </div>
      <div className="nc-cal-grid" aria-label={`Calendário de ${month}`}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
        {cells.map((d, i) => (
          <span key={i} className={d === today ? 'is-today' : ''}>{d ?? ''}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- widget: status ---------- */
function StatusWidget({ now }) {
  const os = useOS();
  const open = os.windows.length;
  return (
    <div className="nc-widget nc-status">
      <div>
        <span className="nc-k">Janelas abertas</span>
        <strong>{open}</strong>
      </div>
      <div>
        <span className="nc-k">Papel de parede</span>
        <strong>{WALLPAPERS[os.settings.wallpaper]?.name ?? '—'}</strong>
      </div>
      <div>
        <span className="nc-k">Horário</span>
        <strong>{now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</strong>
      </div>
    </div>
  );
}

/* ---------- atalhos rápidos ---------- */
function Toggle({ on, label, sub, icon, onClick }) {
  return (
    <button className={`nc-toggle ${on ? 'is-on' : ''}`} onClick={onClick} aria-pressed={on}>
      <span className="nc-toggle-ic">{icon}</span>
      <span className="nc-toggle-txt">
        <strong>{label}</strong>
        <small>{sub}</small>
      </span>
    </button>
  );
}

const MoonIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
);
const SunIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" /></svg>
);
const BellOffIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 9.3-5M18 8c0 7 3 9 3 9H9M3 3l18 18M13.7 21a2 2 0 0 1-3.4 0M6 8c0 7-3 9-3 9h3" /></svg>
);

export default function NotificationCenter({ open, onClose }) {
  const os = useOS();
  const [now, setNow] = useState(() => new Date());
  const panelRef = useRef(null);

  // relógio interno (atualiza os "há X min")
  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, [open]);

  // ao abrir, marca tudo como lido
  useEffect(() => {
    if (open) os.markHistoryRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, os.history.length]);

  // fecha com Esc ou clique fora (o botão do relógio cuida do próprio clique)
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target) || e.target.closest?.('[data-nc-toggle]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open, onClose]);

  const dark = os.settings.theme === 'dark';
  const dnd = !!os.settings.dnd;

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          ref={panelRef}
          className="nc"
          role="dialog"
          aria-label="Central de notificações"
          initial={{ x: 380, opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        >
          <motion.div
            className="nc-scroll"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.06 } } }}
          >
            <motion.div variants={item}><CalendarWidget now={now} /></motion.div>

            <motion.div variants={item} className="nc-toggles">
              <Toggle
                on={dnd}
                label="Não perturbe"
                sub={dnd ? 'Ativado' : 'Desativado'}
                icon={dnd ? MoonIcon : BellOffIcon}
                onClick={() => os.setSettings({ dnd: !dnd })}
              />
              <Toggle
                on={dark}
                label={dark ? 'Modo escuro' : 'Modo claro'}
                sub="Toque para trocar"
                icon={dark ? MoonIcon : SunIcon}
                onClick={() => os.setSettings({ theme: dark ? 'light' : 'dark' })}
              />
            </motion.div>

            <motion.div variants={item}><StatusWidget now={now} /></motion.div>

            <motion.div variants={item} className="nc-head">
              <h2>Notificações</h2>
              {os.history.length > 0 && (
                <button className="nc-clear" onClick={os.clearHistory}>Limpar tudo</button>
              )}
            </motion.div>

            <motion.ul variants={item} className="nc-list">
              <AnimatePresence initial={false}>
                {os.history.length === 0 && (
                  <motion.li key="empty" className="nc-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" /></svg>
                    Nenhuma notificação
                  </motion.li>
                )}
                {os.history.map((n) => (
                  <motion.li
                    key={n.id}
                    layout
                    className="nc-card"
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 80, height: 0, marginBottom: 0, transition: { duration: 0.22 } }}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  >
                    <button
                      className="nc-card-main"
                      onClick={() => {
                        if (n.onClick) { n.onClick(); onClose(); }
                      }}
                    >
                      <AppIcon id={n.icon || 'about'} size={30} />
                      <span className="nc-card-txt">
                        <span className="nc-card-top">
                          <strong>{n.title}</strong>
                          <time>{ago(n.at, now.getTime())}</time>
                        </span>
                        {n.body && <span className="nc-card-body">{n.body}</span>}
                        <span className="nc-card-app">{APPS[n.icon]?.title ?? 'LucasOS'}</span>
                      </span>
                    </button>
                    <button className="nc-x" aria-label="Remover notificação" onClick={() => os.removeHistory(n.id)}>
                      <svg viewBox="0 0 10 10" width="9" height="9"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

const item = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 420, damping: 34 } },
};

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { APPS } from '../os/apps.js';
import { useOS } from '../os/store.jsx';
import { profile } from '../data/profile.js';
import { Logo } from './AppIcon.jsx';
import './MenuBar.css';

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000 * 15);
    return () => clearInterval(t);
  }, []);
  return now;
}

function formatClock(d) {
  const day = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '');
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}  ${time}`;
}

export default function MenuBar({ onSpotlight, onNotifCenter, ncOpen }) {
  const os = useOS();
  const now = useClock();
  const [open, setOpen] = useState(null); // nome do menu aberto
  const barRef = useRef(null);

  // fecha ao clicar fora
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !barRef.current?.contains(e.target) && setOpen(null);
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const activeWin = os.windows.find((w) => w.id === os.activeId);
  const appName = activeWin ? APPS[activeWin.appId].title : 'Finder';

  const MENUS = {
    logo: [
      { label: 'Sobre o LucasOS', action: () => os.openApp('settings', { tab: 'about' }) },
      { sep: true },
      { label: 'Ajustes do Sistema…', action: () => os.openApp('settings') },
      { label: 'Monitor do Sistema', action: () => os.openApp('monitor') },
      { sep: true },
      { label: 'Bloquear Tela', action: () => os.setPhase('lock') },
      { label: 'Reiniciar…', action: () => { sessionStorage.removeItem('lucasos:booted'); os.setPhase('boot', { reset: true }); } },
    ],
    Arquivo: [
      { label: 'Nova Janela do Terminal', action: () => os.openApp('terminal') },
      { label: 'Abrir Currículo.pdf', action: () => os.openApp('resume') },
      { sep: true },
      { label: 'Fechar Janela', disabled: !activeWin, action: () => activeWin && os.closeWindow(activeWin.id) },
    ],
    Janela: [
      { label: 'Minimizar', disabled: !activeWin, action: () => activeWin && os.minimize(activeWin.id) },
      { label: 'Zoom', disabled: !activeWin || APPS[activeWin?.appId]?.fixed, action: () => activeWin && os.toggleMax(activeWin.id) },
      { sep: true },
      ...os.windows.map((w) => ({ label: APPS[w.appId].title, check: w.id === os.activeId, action: () => os.focus(w.id) })),
    ],
    Ajuda: [
      { label: 'Buscar apps…', hint: '⌃K', action: onSpotlight },
      { label: 'Falar com o Lucas', action: () => os.openApp('mail') },
      { label: 'Ver no GitHub', action: () => window.open(profile.links.github, '_blank', 'noopener') },
    ],
  };

  function pick(item) {
    setOpen(null);
    if (!item.disabled) item.action?.();
  }

  const menuButton = (name, label) => (
    <div className="mb-menu" key={name}>
      <button
        className={`mb-item ${open === name ? 'is-open' : ''}`}
        onPointerDown={(e) => { e.preventDefault(); setOpen(open === name ? null : name); }}
        onPointerEnter={() => open && setOpen(name)}
      >
        {label}
      </button>
      <AnimatePresence>
        {open === name && (
          <motion.ul
            className="mb-dropdown"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.12 }}
          >
            {MENUS[name].map((item, i) =>
              item.sep ? (
                <li key={i} className="mb-sep" />
              ) : (
                <li key={i}>
                  <button className="mb-option" disabled={item.disabled} onClick={() => pick(item)}>
                    <span className="mb-check">{item.check ? '✓' : ''}</span>
                    <span>{item.label}</span>
                    {item.hint && <kbd>{item.hint}</kbd>}
                  </button>
                </li>
              )
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <motion.header
      ref={barRef}
      className="menubar"
      initial={{ y: -30 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.1 }}
    >
      <div className="mb-left">
        {menuButton('logo', <Logo size={16} />)}
        <span className="mb-app">{appName}</span>
        {menuButton('Arquivo', 'Arquivo')}
        {menuButton('Janela', 'Janela')}
        {menuButton('Ajuda', 'Ajuda')}
      </div>
      <div className="mb-right">
        <button className="mb-item" onClick={onSpotlight} aria-label="Buscar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8" /></svg>
        </button>
        <span className="mb-item mb-static" title="Wi-Fi conectado">
          <svg width="16" height="14" viewBox="0 0 24 20" fill="currentColor"><path d="M12 17.5a2 2 0 1 0 .001 0zM12 11c2.3 0 4.3.9 5.8 2.3l-1.7 1.7A5.8 5.8 0 0 0 12 13.4 5.8 5.8 0 0 0 7.9 15l-1.7-1.7A8.2 8.2 0 0 1 12 11zm0-5c3.7 0 7 1.4 9.5 3.8l-1.7 1.7A11 11 0 0 0 12 8.4a11 11 0 0 0-7.8 3.1L2.5 9.8A13.4 13.4 0 0 1 12 6z" /></svg>
        </span>
        <span className="mb-item mb-static" title="Bateria 100%">
          <svg width="24" height="12" viewBox="0 0 26 13" fill="none"><rect x="0.75" y="0.75" width="21.5" height="11.5" rx="3" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5" /><rect x="2.5" y="2.5" width="18" height="8" rx="1.6" fill="currentColor" /><path d="M24 4.5v4" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </span>
        {os.settings.dnd && (
          <span className="mb-item mb-static" title="Não perturbe ativado">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
          </span>
        )}
        <button
          className={`mb-item mb-clock mb-clock-btn ${ncOpen ? 'is-open' : ''}`}
          data-nc-toggle
          onClick={onNotifCenter}
          aria-label={`Central de notificações${os.unread ? ` (${os.unread} nova${os.unread > 1 ? 's' : ''})` : ''}`}
          aria-expanded={!!ncOpen}
        >
          {os.unread > 0 && !ncOpen && <span className="mb-unread" />}
          {formatClock(now)}
        </button>
      </div>
    </motion.header>
  );
}

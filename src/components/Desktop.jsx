import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DESKTOP_ICONS } from '../os/apps.js';
import { useOS } from '../os/store.jsx';
import { FileIcon } from './AppIcon.jsx';
import MenuBar from './MenuBar.jsx';
import Dock from './Dock.jsx';
import Window from './Window.jsx';
import Spotlight from './Spotlight.jsx';
import Notifications from './Notifications.jsx';
import NotificationCenter from './NotificationCenter.jsx';
import './System.css';

function DesktopIcon({ item, selected, onSelect, index }) {
  const os = useOS();
  return (
    <motion.button
      className={`dicon ${selected ? 'is-sel' : ''}`}
      drag
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4 + index * 0.07, type: 'spring', stiffness: 400, damping: 24 }}
      onPointerDown={(e) => { e.stopPropagation(); onSelect(item.label); }}
      onDoubleClick={() => os.openApp(item.app, item.params)}
      onKeyDown={(e) => e.key === 'Enter' && os.openApp(item.app, item.params)}
    >
      <FileIcon kind={item.icon} size={54} />
      <span>{item.label}</span>
    </motion.button>
  );
}

export default function Desktop() {
  const os = useOS();
  const [selected, setSelected] = useState(null);
  const [spot, setSpot] = useState(false);
  const [nc, setNc] = useState(false);
  const [menu, setMenu] = useState(null); // {x,y}
  const [lasso, setLasso] = useState(null); // {x0,y0,x1,y1}

  // gancho para testes automatizados (só em desenvolvimento)
  useEffect(() => {
    if (import.meta.env.DEV) window.__lucasos = os;
  }, [os]);

  // boas-vindas: abre "Sobre mim" e mostra uma notificação
  useEffect(() => {
    // (sem flag em ref: no StrictMode o efeito roda 2x e o cleanup cancela os timers da 1ª vez)
    if (os.windows.length) return; // voltando da tela de bloqueio
    const t1 = setTimeout(() => os.openApp('about'), 700);
    const t2 = setTimeout(
      () =>
        os.notify({
          title: 'Bem-vindo ao LucasOS 👋',
          body: 'Clique duas vezes nos ícones ou use o dock. Ctrl+K abre a busca.',
          icon: 'about',
          timeout: 7000,
        }),
      1600
    );
    // convite para conversar com o assistente
    const t3 = setTimeout(
      () =>
        os.notify({
          title: 'Assistente do Lucas',
          body: 'Ficou com alguma dúvida? Pergunte sobre experiência, formação ou habilidades. 💬',
          icon: 'messages',
          timeout: 9000,
          onClick: () => os.openApp('messages'),
        }),
      12000
    );
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // atalhos de teclado
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'Space')) {
        e.preventDefault();
        setSpot((s) => !s);
      }
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // seleção em laço na área de trabalho
  function onDesktopPointerDown(e) {
    if (e.button !== 0 || e.target !== e.currentTarget) return;
    setSelected(null);
    setMenu(null);
    const x0 = e.clientX, y0 = e.clientY;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev) => setLasso({ x0, y0, x1: ev.clientX, y1: ev.clientY });
    const up = () => {
      setLasso(null);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  }

  function onContextMenu(e) {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    setMenu({ x: Math.min(e.clientX, window.innerWidth - 240), y: Math.min(e.clientY, window.innerHeight - 200) });
  }

  const ctxItems = [
    { label: 'Mudar Papel de Parede…', run: () => os.openApp('settings', { tab: 'wallpaper' }) },
    { label: os.settings.theme === 'dark' ? 'Usar Modo Claro' : 'Usar Modo Escuro', run: () => os.setSettings({ theme: os.settings.theme === 'dark' ? 'light' : 'dark' }) },
    { sep: true },
    { label: 'Abrir Terminal', run: () => os.openApp('terminal') },
    { label: 'Buscar…', run: () => setSpot(true) },
    { sep: true },
    { label: 'Sobre o LucasOS', run: () => os.openApp('settings', { tab: 'about' }) },
  ];

  return (
    <div className="desktop">
      <div className="desktop-surface" onPointerDown={onDesktopPointerDown} onContextMenu={onContextMenu}>
        <div className="dicons">
          {DESKTOP_ICONS.map((item, i) => (
            <DesktopIcon key={item.label} item={item} index={i} selected={selected === item.label} onSelect={setSelected} />
          ))}
        </div>
        {lasso && (
          <div
            className="lasso"
            style={{
              left: Math.min(lasso.x0, lasso.x1),
              top: Math.min(lasso.y0, lasso.y1),
              width: Math.abs(lasso.x1 - lasso.x0),
              height: Math.abs(lasso.y1 - lasso.y0),
            }}
          />
        )}
      </div>

      <AnimatePresence>
        {os.windows.map((w) => <Window key={w.id} win={w} />)}
      </AnimatePresence>

      <MenuBar onSpotlight={() => setSpot(true)} onNotifCenter={() => setNc((v) => !v)} ncOpen={nc} />
      <Dock />
      <Notifications />
      <NotificationCenter open={nc} onClose={() => setNc(false)} />

      <AnimatePresence>{spot && <Spotlight key="spot" onClose={() => setSpot(false)} />}</AnimatePresence>

      <AnimatePresence>
        {menu && (
          <motion.ul
            className="ctx"
            style={{ left: menu.x, top: menu.y }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.12 }}
          >
            {ctxItems.map((it, i) =>
              it.sep ? (
                <li key={i} className="mb-sep" />
              ) : (
                <li key={i}>
                  <button className="mb-option" onClick={() => { setMenu(null); it.run(); }}>
                    <span className="mb-check" />
                    <span>{it.label}</span>
                  </button>
                </li>
              )
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

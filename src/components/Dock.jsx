import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useAnimate, AnimatePresence } from 'motion/react';
import { APPS, DOCK } from '../os/apps.js';
import { useOS } from '../os/store.jsx';
import { AppIcon } from './AppIcon.jsx';
import './Dock.css';

const BASE = 50;  // tamanho do ícone em repouso
const MAX = 84;   // tamanho máximo sob o cursor
const RANGE = 150; // alcance da "lupa" em px

function DockItem({ appId, mouseX }) {
  const os = useOS();
  const ref = useRef(null);
  const [scope, animateBounce] = useAnimate();
  const [hover, setHover] = useState(false);
  const [menu, setMenu] = useState(false);

  // fecha o menu ao clicar fora
  useEffect(() => {
    if (!menu) return;
    const close = (e) => !ref.current?.contains(e.target) && setMenu(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);

  const distance = useTransform(mouseX, (mx) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || mx === Infinity) return RANGE + 1;
    return mx - (r.left + r.width / 2);
  });
  const sizeRaw = useTransform(distance, [-RANGE, 0, RANGE], [BASE, MAX, BASE], { clamp: true });
  const size = useSpring(sizeRaw, { stiffness: 400, damping: 28, mass: 0.2 });

  const wins = os.windows.filter((w) => w.appId === appId);
  const running = wins.length > 0;

  const menuItems = [
    running && APPS[appId].multi && { label: 'Nova Janela', run: () => os.openApp(appId) },
    !running && { label: 'Abrir', run: () => launch() },
    running && { label: 'Mostrar', run: () => launch() },
    running && { sep: true },
    running && { label: wins.length > 1 ? `Fechar ${wins.length} Janelas` : 'Fechar', run: () => wins.forEach((w) => os.closeWindow(w.id)) },
  ].filter(Boolean);

  function launch() {
    if (!running) {
      // pulinho de "abrindo"
      animateBounce(scope.current, { y: [0, -22, 0, -10, 0] }, { duration: 0.9, ease: 'easeOut' });
      setTimeout(() => os.openApp(appId), 120);
      return;
    }
    const minimized = wins.filter((w) => w.minimized);
    const visible = wins.filter((w) => !w.minimized);
    if (visible.length) {
      const top = visible.reduce((a, b) => (a.z > b.z ? a : b));
      os.focus(top.id);
    } else if (minimized.length) {
      os.restore(minimized[minimized.length - 1].id);
    }
  }

  return (
    <motion.div
      ref={(el) => {
        ref.current = el;
        os.dockRefs.current[appId] = el;
      }}
      className="dock-item"
      style={{ width: size, height: size }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onContextMenu={(e) => { e.preventDefault(); setHover(false); setMenu(true); }}
    >
      <motion.button
        ref={scope}
        className="dock-btn"
        onClick={launch}
        aria-label={APPS[appId].title}
        whileTap={{ scale: 0.92 }}
      >
        <motion.div style={{ width: size, height: size }}>
          <AppIconFill id={appId} />
        </motion.div>
      </motion.button>
      {hover && !menu && <span className="dock-tip">{APPS[appId].title}</span>}
      <AnimatePresence>
        {menu && (
          <motion.ul
            className="dock-menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.14 }}
          >
            {menuItems.map((it, i) =>
              it.sep ? (
                <li key={i} className="mb-sep" />
              ) : (
                <li key={i}>
                  <button className="mb-option" onClick={() => { setMenu(false); it.run(); }}>
                    <span className="mb-check" />
                    <span>{it.label}</span>
                  </button>
                </li>
              )
            )}
          </motion.ul>
        )}
      </AnimatePresence>
      {running && <span className="dock-dot" />}
    </motion.div>
  );
}

// ícone que preenche o contêiner (o tamanho vem da animação)
function AppIconFill({ id }) {
  return (
    <div className="dock-icon-fill">
      <AppIcon id={id} size="100%" />
    </div>
  );
}

export default function Dock() {
  const mouseX = useMotionValue(Infinity);
  return (
    <motion.nav
      className="dock"
      initial={{ y: 120 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.25 }}
      onMouseMove={(e) => mouseX.set(e.clientX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      aria-label="Dock"
    >
      {DOCK.map((id, i) => (
        <span key={id} style={{ display: 'contents' }}>
          {i === DOCK.length - 1 && <span className="dock-sep" />}
          <DockItem appId={id} mouseX={mouseX} />
        </span>
      ))}
    </motion.nav>
  );
}

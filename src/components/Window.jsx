import { Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, animate, useMotionValue, AnimatePresence } from 'motion/react';
import { APPS } from '../os/apps.js';
import { useOS, MENUBAR_H, DOCK_SPACE } from '../os/store.jsx';
import './Window.css';

const SPRING = { type: 'spring', stiffness: 380, damping: 34, mass: 0.9 };
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function maxRect() {
  return { x: 0, y: MENUBAR_H, w: window.innerWidth, h: window.innerHeight - MENUBAR_H - DOCK_SPACE + 8 };
}

// zonas de encaixe: cursor encostado na borda esquerda/direita = meia tela; no topo = maximizar
const SNAP_EDGE = 6;
function snapZone(cx, cy) {
  if (cy <= MENUBAR_H + 2) return 'max';
  if (cx <= SNAP_EDGE) return 'left';
  if (cx >= window.innerWidth - SNAP_EDGE) return 'right';
  return null;
}
function snapRect(zone) {
  const m = maxRect();
  if (zone === 'left') return { ...m, w: Math.round(m.w / 2) };
  if (zone === 'right') return { ...m, x: Math.round(m.w / 2), w: m.w - Math.round(m.w / 2) };
  return m;
}

export default function Window({ win }) {
  const app = APPS[win.appId];
  const os = useOS();
  const active = os.activeId === win.id;

  // posição/tamanho como motion values: arrastar não re-renderiza o React
  const x = useMotionValue(win.maximized ? 0 : win.x);
  const y = useMotionValue(win.maximized ? MENUBAR_H : win.y);
  const w = useMotionValue(win.maximized ? window.innerWidth : win.w);
  const h = useMotionValue(win.maximized ? maxRect().h : win.h);
  const scale = useMotionValue(0.86);
  const opacity = useMotionValue(0);
  const mounted = useRef(false);
  const skipMaxAnim = useRef(false); // arrastar janela maximizada já posiciona tudo
  const [snap, setSnap] = useState(null); // prévia do encaixe durante o arrasto

  // abertura: cresce a partir do centro
  useEffect(() => {
    animate(scale, 1, SPRING);
    animate(opacity, 1, { duration: 0.18 });
    mounted.current = true;
  }, [scale, opacity]);

  // maximizar / restaurar tamanho
  useEffect(() => {
    if (!mounted.current) return;
    if (skipMaxAnim.current) { skipMaxAnim.current = false; return; }
    const r = win.maximized ? maxRect() : { x: win.x, y: win.y, w: win.w, h: win.h };
    animate(x, r.x, SPRING);
    animate(y, r.y, SPRING);
    animate(w, r.w, SPRING);
    animate(h, r.h, SPRING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.maximized]);

  // minimizar: "suga" a janela para o ícone do dock
  useEffect(() => {
    if (!mounted.current) return;
    const T = { duration: 0.45, ease: [0.4, 0, 0.2, 1] };
    if (win.minimized) {
      const icon = os.dockRefs.current[win.appId]?.getBoundingClientRect();
      const cx = icon ? icon.left + icon.width / 2 : window.innerWidth / 2;
      const cy = icon ? icon.top + icon.height / 2 : window.innerHeight;
      animate(x, cx - w.get() / 2, T);
      animate(y, cy - h.get() / 2, T);
      animate(scale, 0.06, T);
      animate(opacity, 0, { ...T, duration: 0.4 });
    } else {
      const r = win.maximized ? maxRect() : { x: win.x, y: win.y };
      animate(x, r.x, SPRING);
      animate(y, r.y, SPRING);
      animate(scale, 1, SPRING);
      animate(opacity, 1, { duration: 0.2 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.minimized]);

  // mantém janela maximizada ajustada ao redimensionar o navegador
  useEffect(() => {
    if (!win.maximized) return;
    const onResize = () => {
      const r = maxRect();
      x.set(r.x); y.set(r.y); w.set(r.w); h.set(r.h);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [win.maximized, x, y, w, h]);

  /* ---------- arrastar pela barra de título ---------- */
  function onTitlePointerDown(e) {
    if (e.button !== 0 || e.target.closest('.win-lights, button, input')) return;
    os.focus(win.id);
    const startX = e.clientX, startY = e.clientY;
    let ox = x.get(), oy = y.get();
    let unmaxed = false;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);

    const move = (ev) => {
      let dx = ev.clientX - startX, dy = ev.clientY - startY;
      // arrastar uma janela maximizada: ela "solta" e volta ao tamanho normal sob o cursor
      if (win.maximized && !unmaxed && Math.hypot(dx, dy) > 6) {
        unmaxed = true;
        skipMaxAnim.current = true;
        const ratio = (startX - x.get()) / w.get();
        w.set(win.w); h.set(win.h);
        ox = startX - win.w * ratio;
        oy = MENUBAR_H;
        os.setBounds(win.id, { maximized: false, x: ox, y: oy });
      }
      if (win.maximized && !unmaxed) return;
      const nx = Math.min(Math.max(ox + dx, -w.get() + 80), window.innerWidth - 80);
      const ny = Math.min(Math.max(oy + dy, MENUBAR_H), window.innerHeight - 60);
      x.set(nx);
      y.set(ny);
      if (!app.fixed) {
        zone = snapZone(ev.clientX, ev.clientY);
        setSnap((z) => (z === zone ? z : zone));
      }
    };
    let zone = null;
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      setSnap(null);
      if (win.maximized && !unmaxed) return;
      if (zone === 'max') {
        // guarda a posição de antes do arrasto para o "restaurar"
        os.setBounds(win.id, { x: ox, y: oy });
        os.toggleMax(win.id);
      } else if (zone) {
        const r = snapRect(zone);
        animate(x, r.x, SPRING);
        animate(y, r.y, SPRING);
        animate(w, r.w, SPRING);
        animate(h, r.h, SPRING);
        os.setBounds(win.id, { x: r.x, y: r.y, w: r.w, h: r.h, maximized: false });
      } else {
        os.setBounds(win.id, { x: x.get(), y: y.get() });
      }
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  /* ---------- redimensionar pelas bordas ---------- */
  function onResizePointerDown(e, edge) {
    if (e.button !== 0 || win.maximized || app.fixed) return;
    e.stopPropagation();
    os.focus(win.id);
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const s = { mx: e.clientX, my: e.clientY, x: x.get(), y: y.get(), w: w.get(), h: h.get() };
    const [minW, minH] = app.minSize;

    const move = (ev) => {
      const dx = ev.clientX - s.mx, dy = ev.clientY - s.my;
      if (edge.includes('e')) w.set(Math.max(minW, s.w + dx));
      if (edge.includes('s')) h.set(Math.max(minH, s.h + dy));
      if (edge.includes('w')) {
        const nw = Math.max(minW, s.w - dx);
        w.set(nw);
        x.set(s.x + (s.w - nw));
      }
      if (edge.includes('n')) {
        const nh = Math.max(minH, s.h - dy);
        const ny = Math.max(MENUBAR_H, s.y + (s.h - nh));
        h.set(s.h + (s.y - ny));
        y.set(ny);
      }
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      os.setBounds(win.id, { x: x.get(), y: y.get(), w: w.get(), h: h.get() });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  const App = app.component;

  return (
    <motion.section
      className={`win ${active ? 'is-active' : ''} ${win.maximized ? 'is-max' : ''}`}
      style={{ x, y, width: w, height: h, scale, opacity, zIndex: win.z, pointerEvents: win.minimized ? 'none' : 'auto' }}
      exit={{ scale: 0.9, opacity: 0, transition: { duration: 0.16 } }}
      onPointerDownCapture={() => os.focus(win.id)}
      role="dialog"
      aria-label={app.title}
    >
      <header className="win-titlebar" onPointerDown={onTitlePointerDown} onDoubleClick={() => !app.fixed && os.toggleMax(win.id)}>
        <div className="win-lights">
          <button className="light close" aria-label="Fechar" onClick={() => os.closeWindow(win.id)}>
            <svg viewBox="0 0 10 10"><path d="M3 3l4 4M7 3l-4 4" /></svg>
          </button>
          <button className="light min" aria-label="Minimizar" onClick={() => os.minimize(win.id)}>
            <svg viewBox="0 0 10 10"><path d="M2.5 5h5" /></svg>
          </button>
          <button className="light max" aria-label="Maximizar" disabled={app.fixed} onClick={() => os.toggleMax(win.id)}>
            <svg viewBox="0 0 10 10"><path d="M3 6.5V3h3.5M7 3.5V7H3.5" /></svg>
          </button>
        </div>
        <span className="win-title">{app.title}</span>
      </header>

      <div className="win-body">
        <Suspense fallback={<div className="win-loading"><span /></div>}>
          <App key={win.paramsKey} windowId={win.id} params={win.params} />
        </Suspense>
      </div>

      {createPortal(
        <AnimatePresence>
          {snap && (
            <motion.div
              key={snap}
              className="win-snap"
              style={{ left: snapRect(snap).x + 6, top: snapRect(snap).y + 6, width: snapRect(snap).w - 12, height: snapRect(snap).h - 12, zIndex: win.z - 1 }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 36 }}
            />
          )}
        </AnimatePresence>,
        // mesmo contexto de empilhamento das janelas, logo abaixo da janela arrastada
        document.querySelector('.desktop') || document.body
      )}

      {!win.maximized && !app.fixed &&
        EDGES.map((edge) => <div key={edge} className={`win-resize ${edge}`} onPointerDown={(e) => onResizePointerDown(e, edge)} />)}
    </motion.section>
  );
}

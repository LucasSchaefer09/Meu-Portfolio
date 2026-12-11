import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { APPS } from './apps.js';

/* =========================================================
   "Kernel" do LucasOS: janelas, foco, fase do sistema, ajustes e notificações.
   Use em qualquer componente:  const os = useOS();
     os.openApp(appId, params?)   abre (ou foca) um app
     os.closeWindow(id) / os.minimize(id) / os.restore(id) / os.toggleMax(id) / os.focus(id)
     os.notify({ title, body, icon?, timeout?, onClick? })   (também vai para o histórico)
     os.history / os.removeHistory(id) / os.clearHistory() / os.markHistoryRead()
     os.settings / os.setSettings(partial)    { wallpaper, theme: 'dark'|'light', accent }
     os.phase / os.setPhase('boot'|'lock'|'desktop')
   ========================================================= */

export const MENUBAR_H = 28;
export const DOCK_SPACE = 92; // espaço reservado embaixo para o dock (janela maximizada)

const SETTINGS_KEY = 'lucasos:settings';
const DEFAULT_SETTINGS = { wallpaper: 'aurora', theme: 'dark', accent: '#0a84ff', dnd: false };

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let uid = 0;
const nextId = (p) => `${p}-${++uid}-${Math.random().toString(36).slice(2, 6)}`;

function initialBounds(appId, count) {
  const app = APPS[appId];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const small = vw < 768;
  const w = Math.min(app.size[0], vw - 24);
  const h = Math.min(app.size[1], vh - MENUBAR_H - DOCK_SPACE - 16);
  const offset = (count % 6) * 28;
  const x = Math.max(12, Math.round((vw - w) / 2 + offset - 60));
  const y = Math.max(MENUBAR_H + 12, Math.round((vh - DOCK_SPACE - h) / 2 + offset - 30));
  return { x, y, w, h, maximized: small && !app.fixed };
}

function topWindowId(windows) {
  const visible = windows.filter((w) => !w.minimized);
  if (!visible.length) return null;
  return visible.reduce((a, b) => (a.z > b.z ? a : b)).id;
}

function reducer(state, a) {
  switch (a.type) {
    case 'phase':
      // bloquear mantém as janelas; reiniciar (reset) fecha tudo
      return a.reset
        ? { ...state, phase: a.phase, windows: [], activeId: null, notifications: [] }
        : { ...state, phase: a.phase };

    case 'open': {
      const app = APPS[a.appId];
      if (!app) return state;
      const existing = !app.multi && state.windows.find((w) => w.appId === a.appId);
      const z = state.zTop + 1;
      if (existing) {
        return {
          ...state,
          zTop: z,
          activeId: existing.id,
          windows: state.windows.map((w) =>
            w.id === existing.id ? { ...w, z, minimized: false, params: a.params ?? w.params, paramsKey: a.params ? w.paramsKey + 1 : w.paramsKey } : w
          ),
        };
      }
      const win = { id: a.id, appId: a.appId, params: a.params, paramsKey: 0, z, minimized: false, ...initialBounds(a.appId, state.opened) };
      return { ...state, zTop: z, opened: state.opened + 1, activeId: win.id, windows: [...state.windows, win] };
    }

    case 'close': {
      const windows = state.windows.filter((w) => w.id !== a.id);
      return { ...state, windows, activeId: state.activeId === a.id ? topWindowId(windows) : state.activeId };
    }

    case 'focus': {
      const w = state.windows.find((x) => x.id === a.id);
      if (!w || (state.activeId === a.id && !w.minimized)) return state;
      const z = state.zTop + 1;
      return { ...state, zTop: z, activeId: a.id, windows: state.windows.map((x) => (x.id === a.id ? { ...x, z, minimized: false } : x)) };
    }

    case 'minimize': {
      const windows = state.windows.map((w) => (w.id === a.id ? { ...w, minimized: true } : w));
      return { ...state, windows, activeId: topWindowId(windows) };
    }

    case 'toggleMax':
      return { ...state, windows: state.windows.map((w) => (w.id === a.id ? { ...w, maximized: !w.maximized } : w)) };

    case 'bounds':
      return { ...state, windows: state.windows.map((w) => (w.id === a.id ? { ...w, ...a.bounds } : w)) };

    case 'settings':
      return { ...state, settings: { ...state.settings, ...a.settings } };

    case 'notify': {
      const history = [{ ...a.n, at: Date.now(), read: false }, ...state.history].slice(0, 40);
      // "Não perturbe": só guarda no histórico, sem pop-up
      if (state.settings.dnd) return { ...state, history };
      return { ...state, history, notifications: [...state.notifications, a.n].slice(-4) };
    }

    case 'historyRemove':
      return { ...state, history: state.history.filter((n) => n.id !== a.id) };

    case 'historyClear':
      return { ...state, history: [] };

    case 'historyRead':
      return state.history.some((n) => !n.read) ? { ...state, history: state.history.map((n) => ({ ...n, read: true })) } : state;

    case 'dismiss':
      return { ...state, notifications: state.notifications.filter((n) => n.id !== a.id) };

    default:
      return state;
  }
}

const OSContext = createContext(null);

export function OSProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    phase: sessionStorage.getItem('lucasos:booted') ? 'lock' : 'boot',
    windows: [],
    activeId: null,
    zTop: 10,
    opened: 0,
    settings: loadSettings(),
    notifications: [],
    history: [],
  }));

  // posição dos ícones do dock (para animar minimizar/abrir a partir deles)
  const dockRefs = useRef({});

  // aplica tema e cor de destaque
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.settings.theme;
    root.style.setProperty('--accent', state.settings.accent);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  }, [state.settings]);

  const openApp = useCallback((appId, params) => dispatch({ type: 'open', appId, params, id: nextId(appId) }), []);
  const closeWindow = useCallback((id) => dispatch({ type: 'close', id }), []);
  const focus = useCallback((id) => dispatch({ type: 'focus', id }), []);
  const minimize = useCallback((id) => dispatch({ type: 'minimize', id }), []);
  const restore = useCallback((id) => dispatch({ type: 'focus', id }), []);
  const toggleMax = useCallback((id) => dispatch({ type: 'toggleMax', id }), []);
  const setBounds = useCallback((id, bounds) => dispatch({ type: 'bounds', id, bounds }), []);
  const setSettings = useCallback((settings) => dispatch({ type: 'settings', settings }), []);
  const setPhase = useCallback((phase, opts = {}) => dispatch({ type: 'phase', phase, reset: !!opts.reset }), []);
  const dismiss = useCallback((id) => dispatch({ type: 'dismiss', id }), []);
  const removeHistory = useCallback((id) => dispatch({ type: 'historyRemove', id }), []);
  const clearHistory = useCallback(() => dispatch({ type: 'historyClear' }), []);
  const markHistoryRead = useCallback(() => dispatch({ type: 'historyRead' }), []);
  const notify = useCallback((n) => {
    const id = nextId('n');
    dispatch({ type: 'notify', n: { id, timeout: 5000, ...n } });
    return id;
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      dockRefs,
      openApp, closeWindow, focus, minimize, restore, toggleMax, setBounds, setSettings, setPhase, notify, dismiss,
      removeHistory, clearHistory, markHistoryRead,
      unread: state.history.filter((n) => !n.read).length,
      activeApp: state.windows.find((w) => w.id === state.activeId)?.appId ?? null,
    }),
    [state, openApp, closeWindow, focus, minimize, restore, toggleMax, setBounds, setSettings, setPhase, notify, dismiss, removeHistory, clearHistory, markHistoryRead]
  );

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
}

export function useOS() {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS precisa estar dentro de <OSProvider>');
  return ctx;
}

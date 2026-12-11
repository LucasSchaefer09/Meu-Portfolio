import { lazy } from 'react';

/*
  Registro de apps do LucasOS.
  Cada app é um componente React (default export) em src/apps/<Nome>.jsx que recebe:
    { windowId, params }  — params: dados opcionais passados em openApp(appId, params)
  e pode usar o hook useOS() (src/os/store.jsx) para abrir outros apps, notificar etc.

  size/minSize em px. multi: permite várias janelas do mesmo app.
*/
export const APPS = {
  finder:     { title: 'Arquivos',            size: [760, 480], minSize: [520, 320], component: lazy(() => import('../apps/Finder.jsx')) },
  about:      { title: 'Sobre mim',           size: [620, 460], minSize: [440, 360], component: lazy(() => import('../apps/About.jsx')) },
  terminal:   { title: 'Terminal',            size: [660, 420], minSize: [400, 240], component: lazy(() => import('../apps/Terminal.jsx')), multi: true },
  resume:     { title: 'Currículo.pdf',       size: [720, 620], minSize: [420, 360], component: lazy(() => import('../apps/Resume.jsx')) },
  github:     { title: 'GitHub',              size: [780, 540], minSize: [480, 360], component: lazy(() => import('../apps/GitHub.jsx')) },
  messages:   { title: 'Mensagens',           size: [460, 600], minSize: [360, 420], component: lazy(() => import('../apps/Messages.jsx')) },
  mail:       { title: 'Contato',             size: [620, 520], minSize: [440, 380], component: lazy(() => import('../apps/Mail.jsx')) },
  monitor:    { title: 'Monitor do Sistema',  size: [700, 480], minSize: [480, 340], component: lazy(() => import('../apps/Monitor.jsx')) },
  notes:      { title: 'Notas',               size: [640, 440], minSize: [420, 300], component: lazy(() => import('../apps/Notes.jsx')) },
  calculator: { title: 'Calculadora',         size: [260, 400], minSize: [260, 400], component: lazy(() => import('../apps/Calculator.jsx')), fixed: true },
  settings:   { title: 'Ajustes',             size: [680, 480], minSize: [520, 380], component: lazy(() => import('../apps/Settings.jsx')) },
};

// ordem do dock
export const DOCK = ['finder', 'about', 'messages', 'terminal', 'resume', 'github', 'mail', 'monitor', 'notes', 'calculator', 'settings'];

// ícones na área de trabalho: { app, label, params? }
export const DESKTOP_ICONS = [
  { app: 'resume', label: 'Currículo.pdf', icon: 'pdf' },
  { app: 'finder', label: 'Projetos', icon: 'folder', params: { section: 'projects' } },
  { app: 'about', label: 'Sobre mim.txt', icon: 'doc' },
  { app: 'terminal', label: 'Terminal', icon: 'terminal' },
  { app: 'messages', label: 'Fale comigo', icon: 'messages' },
];

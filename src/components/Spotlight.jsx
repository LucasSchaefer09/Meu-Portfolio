import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { APPS } from '../os/apps.js';
import { useOS } from '../os/store.jsx';
import { profile } from '../data/profile.js';
import { AppIcon } from './AppIcon.jsx';
import './System.css';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Busca rápida (Ctrl+K / Ctrl+Espaço): apps + atalhos para o conteúdo do portfólio.
export default function Spotlight({ onClose }) {
  const os = useOS();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => inputRef.current?.focus(), []);

  const entries = useMemo(() => {
    const apps = Object.entries(APPS).map(([id, a]) => ({ key: id, label: a.title, sub: 'Aplicativo', icon: id, run: () => os.openApp(id) }));
    const extra = [
      { key: 'x-exp', label: 'Experiência', sub: 'Arquivos › Experiência', icon: 'finder', run: () => os.openApp('finder', { section: 'experience' }) },
      { key: 'x-edu', label: 'Formação', sub: 'Arquivos › Formação', icon: 'finder', run: () => os.openApp('finder', { section: 'education' }) },
      { key: 'x-skills', label: 'Habilidades', sub: 'Arquivos › Habilidades', icon: 'finder', run: () => os.openApp('finder', { section: 'skills' }) },
      { key: 'x-proj', label: 'Projetos', sub: 'Arquivos › Projetos', icon: 'finder', run: () => os.openApp('finder', { section: 'projects' }) },
      { key: 'x-email', label: profile.email, sub: 'Enviar e-mail', icon: 'mail', run: () => os.openApp('mail') },
      { key: 'x-li', label: 'LinkedIn', sub: 'Abrir perfil', icon: 'about', run: () => window.open(profile.links.linkedin, '_blank', 'noopener') },
      { key: 'x-theme', label: 'Modo claro / escuro', sub: 'Ajustes', icon: 'settings', run: () => os.setSettings({ theme: os.settings.theme === 'dark' ? 'light' : 'dark' }) },
    ];
    const all = [...apps, ...extra];
    if (!q.trim()) return apps;
    const nq = norm(q.trim());
    return all.filter((e) => norm(e.label).includes(nq) || norm(e.sub).includes(nq));
  }, [q, os]);

  function run(e) {
    onClose();
    e?.run();
  }

  function onKey(e) {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(entries.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter') run(entries[sel]);
  }

  return (
    <motion.div className="spot-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={onClose}>
      <motion.div
        className="spot"
        initial={{ opacity: 0, scale: 0.96, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 500, damping: 34 }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="spot-input">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8" /></svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={onKey}
            placeholder="Buscar no LucasOS"
            aria-label="Buscar"
          />
        </div>
        {entries.length > 0 && (
          <ul className="spot-list">
            {entries.map((e, i) => (
              <li key={e.key}>
                <button className={i === sel ? 'is-sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => run(e)}>
                  <AppIcon id={e.icon} size={26} />
                  <span>{e.label}</span>
                  <small>{e.sub}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </motion.div>
  );
}

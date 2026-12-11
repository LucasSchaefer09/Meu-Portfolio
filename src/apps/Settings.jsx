import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { Logo } from '../components/AppIcon.jsx';
import { WallpaperArt } from '../components/Wallpaper.jsx';
import { WALLPAPERS, ACCENTS } from '../os/wallpapers.js';
import { profile } from '../data/profile.js';
import './Settings.css';

/* ============ App Ajustes (prefixo st-) ============ */

const SPRING = { type: 'spring', stiffness: 480, damping: 36 };
const SOFT = { type: 'spring', stiffness: 320, damping: 30 };

const I = { stroke: 'white', strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

const SECTIONS = [
  {
    id: 'general',
    label: 'Geral',
    color: '#8e8e93',
    glyph: (
      <>
        <circle {...I} cx="12" cy="12" r="3" />
        <path {...I} d="M12 3.5v2.5M12 18v2.5M20.5 12H18M6 12H3.5M18 6l-1.8 1.8M7.8 16.2L6 18M18 18l-1.8-1.8M7.8 7.8L6 6" />
      </>
    ),
  },
  {
    id: 'appearance',
    label: 'Aparência',
    color: '#3a3a3c',
    glyph: (
      <>
        <circle {...I} cx="12" cy="12" r="7.5" />
        <path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="white" />
      </>
    ),
  },
  {
    id: 'wallpaper',
    label: 'Papel de Parede',
    color: '#0a84ff',
    glyph: (
      <>
        <rect {...I} x="3.5" y="5" width="17" height="14" rx="2.5" />
        <path {...I} d="M3.8 16l5-5 4 4 2.5-2.5 4.8 4.5" />
        <circle cx="15.5" cy="9" r="1.4" fill="white" />
      </>
    ),
  },
  {
    id: 'notifications',
    label: 'Notificações',
    color: '#ff375f',
    glyph: (
      <>
        <path {...I} d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" />
        <path {...I} d="M10 20.5h4" />
      </>
    ),
  },
];

const TAB_MAP = { about: 'general', general: 'general', appearance: 'appearance', wallpaper: 'wallpaper', notifications: 'notifications' };

const ACCENT_NAMES = {
  '#0a84ff': 'Azul',
  '#bf5af2': 'Roxo',
  '#ff375f': 'Rosa',
  '#ff9f0a': 'Laranja',
  '#30d158': 'Verde',
  '#64d2ff': 'Ciano',
  '#8e8e93': 'Grafite',
};

function SectionIcon({ section, size = 22 }) {
  return (
    <span className="st-sicon" style={{ width: size, height: size, backgroundColor: section.color }} aria-hidden="true">
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 24 24">{section.glyph}</svg>
    </span>
  );
}

const Check = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.02 } },
};
const rise = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: SOFT },
};

/* ---------------- Geral ---------------- */
function GeneralPane() {
  const scr = typeof window !== 'undefined' ? window.screen : null;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const resolution = scr ? `${scr.width} × ${scr.height}` : 'Indisponível';
  const lang = typeof navigator !== 'undefined' ? navigator.language || 'Indisponível' : 'Indisponível';
  let langName = '';
  try {
    langName = new Intl.DisplayNames(['pt-BR'], { type: 'language' }).of(lang) ?? '';
  } catch {
    langName = '';
  }

  const rows = [
    { k: 'Versão', v: '1.0' },
    { k: 'Resolução da tela', v: dpr !== 1 ? `${resolution} (escala ${Math.round(dpr * 100)}%)` : resolution },
    { k: 'Idioma do navegador', v: langName ? `${langName} (${lang})` : lang },
    { k: 'Desenvolvedor', v: `${profile.name} — ${profile.role}` },
  ];

  return (
    <motion.div className="st-pane" variants={stagger} initial="hidden" animate="show">
      <motion.div className="st-about" variants={rise}>
        <motion.div
          className="st-about-logo"
          initial={{ rotate: -12, scale: 0.8 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.05 }}
        >
          <Logo size={46} color="white" />
        </motion.div>
        <h2 className="st-about-name">LucasOS</h2>
        <p className="st-about-ver">Versão 1.0</p>
        <p className="st-about-desc">Feito por {profile.name} com React, Vite e Motion</p>
      </motion.div>

      <motion.div className="st-group" variants={rise}>
        {rows.map((r) => (
          <div className="st-row" key={r.k}>
            <span className="st-row-k">{r.k}</span>
            <span className="st-row-v st-selectable">{r.v}</span>
          </div>
        ))}
      </motion.div>

      <motion.div className="st-actions" variants={rise}>
        <a className="st-btn is-primary" href={profile.links.github} target="_blank" rel="noreferrer">
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Ver código no GitHub
        </a>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Aparência ---------------- */
function ThemePreview({ theme }) {
  return (
    <div className={`st-tp is-${theme}`} aria-hidden="true">
      <div className="st-tp-wall" />
      <div className="st-tp-bar" />
      <div className="st-tp-win is-back">
        <div className="st-tp-title"><i /><i /><i /></div>
      </div>
      <div className="st-tp-win">
        <div className="st-tp-title"><i /><i /><i /></div>
        <div className="st-tp-content">
          <span className="st-tp-side" />
          <span className="st-tp-lines"><b /><b /><b /></span>
        </div>
      </div>
      <div className="st-tp-dock"><i /><i /><i /><i /></div>
    </div>
  );
}

function AppearancePane() {
  const os = useOS();
  const { theme, accent } = os.settings;
  const themes = [
    { id: 'dark', label: 'Escuro' },
    { id: 'light', label: 'Claro' },
  ];

  return (
    <motion.div className="st-pane" variants={stagger} initial="hidden" animate="show">
      <motion.h3 className="st-h" variants={rise} id="st-theme-h">Tema</motion.h3>
      <motion.div className="st-themes" variants={rise} role="radiogroup" aria-labelledby="st-theme-h">
        {themes.map((t) => {
          const on = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={`st-theme ${on ? 'is-on' : ''}`}
              onClick={() => os.setSettings({ theme: t.id })}
            >
              <span className="st-theme-frame">
                <ThemePreview theme={t.id} />
                {on && <motion.span layoutId="st-theme-ring" className="st-ring" transition={SPRING} />}
              </span>
              <span className="st-theme-label">
                <span className={`st-radio ${on ? 'is-on' : ''}`} aria-hidden="true" />
                {t.label}
              </span>
            </button>
          );
        })}
      </motion.div>

      <motion.h3 className="st-h" variants={rise} id="st-accent-h">Cor de destaque</motion.h3>
      <motion.div className="st-group st-accent-group" variants={rise}>
        <div className="st-swatches" role="radiogroup" aria-labelledby="st-accent-h">
          {ACCENTS.map((c) => {
            const on = accent.toLowerCase() === c.toLowerCase();
            const name = ACCENT_NAMES[c] ?? c;
            return (
              <motion.button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={name}
                title={name}
                className={`st-swatch ${on ? 'is-on' : ''}`}
                style={{ '--sw': c }}
                onClick={() => os.setSettings({ accent: c })}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING}
              >
                <AnimatePresence>
                  {on && (
                    <motion.span
                      className="st-swatch-check"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={SPRING}
                    >
                      <Check />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
        <span className="st-accent-name">{ACCENT_NAMES[accent] ?? accent}</span>
      </motion.div>
      <motion.div className="st-accent-demo" variants={rise} aria-hidden="true">
        <span className="st-demo-btn">Botão</span>
        <span className="st-demo-toggle"><i /></span>
        <span className="st-demo-link">Link de exemplo</span>
        <span className="st-demo-sel">Texto selecionado</span>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Papel de parede ---------------- */
function WallpaperPane() {
  const os = useOS();
  const current = os.settings.wallpaper;
  const ids = Object.keys(WALLPAPERS);

  return (
    <motion.div className="st-pane" variants={stagger} initial="hidden" animate="show">
      <motion.div className="st-wp-current" variants={rise}>
        <div className="st-wp-thumb is-large">
          <WallpaperArt id={current} animated={false} />
        </div>
        <div className="st-wp-current-info">
          <span className="st-wp-current-k">Papel de parede atual</span>
          <strong>{WALLPAPERS[current]?.name ?? current}</strong>
          <span className="st-wp-current-hint">Gerado em tempo real, sem imagens. As cores se movem devagar na área de trabalho.</span>
        </div>
      </motion.div>

      <motion.h3 className="st-h" variants={rise} id="st-wp-h">Dinâmicos</motion.h3>
      <motion.div className="st-wp-grid" variants={stagger} role="radiogroup" aria-labelledby="st-wp-h">
        {ids.map((id) => {
          const on = id === current;
          return (
            <motion.button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              className={`st-wp ${on ? 'is-on' : ''}`}
              variants={rise}
              onClick={() => os.setSettings({ wallpaper: id })}
            >
              <span className="st-wp-frame">
                <motion.span className="st-wp-thumb" whileHover={{ scale: 1.04 }} transition={SOFT}>
                  <WallpaperArt id={id} animated={false} />
                </motion.span>
                {on && <motion.span layoutId="st-wp-ring" className="st-ring" transition={SPRING} />}
              </span>
              <span className="st-wp-name">{WALLPAPERS[id].name}</span>
            </motion.button>
          );
        })}
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Notificações ---------------- */
function NotificationsPane() {
  const os = useOS();
  const [sent, setSent] = useState(0);

  function sendTest() {
    const n = sent + 1;
    setSent(n);
    os.notify({
      title: 'Notificação de teste',
      body: n === 1 ? 'Tudo certo! As notificações do LucasOS estão funcionando.' : `Tudo certo! Esta é a notificação de teste nº ${n}.`,
      icon: 'settings',
    });
  }

  return (
    <motion.div className="st-pane" variants={stagger} initial="hidden" animate="show">
      <motion.div className="st-notif-preview" variants={rise} aria-hidden="true">
        <div className="st-notif-card">
          <SectionIcon section={SECTIONS[3]} size={30} />
          <div className="st-notif-text">
            <strong>LucasOS</strong>
            <span>As notificações aparecem no canto superior direito.</span>
          </div>
          <span className="st-notif-time">agora</span>
        </div>
      </motion.div>

      <motion.div className="st-group" variants={rise}>
        <div className="st-row">
          <div className="st-row-text">
            <span className="st-row-k is-strong">Testar notificações</span>
            <span className="st-row-sub">Envia uma notificação de exemplo agora mesmo.</span>
          </div>
          <motion.button type="button" className="st-btn is-primary" onClick={sendTest} whileTap={{ scale: 0.96 }}>
            Enviar teste
          </motion.button>
        </div>
        <div className="st-row">
          <span className="st-row-k">Enviadas nesta sessão</span>
          <span className="st-row-v" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={sent}
                className="st-count"
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -10, opacity: 0 }}
                transition={SPRING}
              >
                {sent}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

const PANES = { general: GeneralPane, appearance: AppearancePane, wallpaper: WallpaperPane, notifications: NotificationsPane };

export default function Settings({ params }) {
  const [tab, setTab] = useState(() => TAB_MAP[params?.tab] ?? 'general');
  const navRef = useRef(null);
  const section = SECTIONS.find((s) => s.id === tab) ?? SECTIONS[0];
  const Pane = PANES[tab];

  function onNavKeyDown(e) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const idx = SECTIONS.findIndex((s) => s.id === tab);
    let next = idx;
    if (e.key === 'ArrowDown') next = (idx + 1) % SECTIONS.length;
    if (e.key === 'ArrowUp') next = (idx - 1 + SECTIONS.length) % SECTIONS.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = SECTIONS.length - 1;
    setTab(SECTIONS[next].id);
    navRef.current?.querySelectorAll('button')[next]?.focus();
  }

  return (
    <div className="st-root">
      <nav className="st-sidebar" aria-label="Seções dos ajustes">
        <div className="st-side-profile">
          <span className="st-avatar" aria-hidden="true">{profile.initials}</span>
          <span className="st-side-profile-text">
            <strong>{profile.name}</strong>
            <span>{profile.role}</span>
          </span>
        </div>
        <div className="st-nav" ref={navRef} role="tablist" aria-orientation="vertical" onKeyDown={onNavKeyDown}>
          {SECTIONS.map((s) => {
            const on = s.id === tab;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                id={`st-tab-${s.id}`}
                aria-selected={on}
                aria-controls="st-panel"
                tabIndex={on ? 0 : -1}
                className={`st-nav-item ${on ? 'is-on' : ''}`}
                onClick={() => setTab(s.id)}
              >
                {on && <motion.span layoutId="st-nav-pill" className="st-nav-pill" transition={SPRING} />}
                <SectionIcon section={s} />
                <span className="st-nav-label">{s.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="st-main" id="st-panel" role="tabpanel" aria-labelledby={`st-tab-${tab}`}>
        <header className="st-header">
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={tab}
              className="st-title"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.14 }}
            >
              {section.label}
            </motion.h1>
          </AnimatePresence>
        </header>
        <div className="st-scroll">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              <Pane />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

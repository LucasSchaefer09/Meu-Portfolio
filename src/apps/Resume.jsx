import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useSpring } from 'motion/react';
import { profile } from '../data/profile.js';
import './Resume.css';

const PAGE_W = 794; // A4 a 96 dpi
const MIN_Z = 0.5;
const MAX_Z = 2;
const STEP = 0.1;
const clamp = (v) => Math.min(MAX_Z, Math.max(MIN_Z, v));

const VIEWS = [
  { id: 'html', label: 'Visualização' },
  { id: 'pdf', label: 'PDF original' },
];

const Icon = ({ d, size = 15 }) => (
  <svg className="rs-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const I = {
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  download: <><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></>,
  external: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  pin: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="M4 7l8 6 8-6" /></>,
  code: <><path d="M8.5 8L4.5 12l4 4" /><path d="M15.5 8l4 4-4 4" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></>,
};

const stripProto = (u) => u.replace(/^https?:\/\/(www\.)?/, '');

/* ---------- página do currículo ---------- */
const sectionV = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 30 } },
};

function Section({ title, children }) {
  return (
    <motion.section className="rs-sec" variants={sectionV}>
      <h2 className="rs-sec-title">{title}</h2>
      {children}
    </motion.section>
  );
}

function Paper() {
  return (
    <motion.article
      className="rs-paper"
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }}
    >
      <motion.header className="rs-head" variants={sectionV}>
        <div className="rs-monogram" aria-hidden="true">{profile.initials}</div>
        <div className="rs-head-text">
          <h1 className="rs-name">{profile.name}</h1>
          <p className="rs-role">
            {profile.role} <span className="rs-role-sep">·</span> <span className="rs-role-sub">{profile.headline}</span>
          </p>
        </div>
      </motion.header>

      <motion.ul className="rs-contact" variants={sectionV}>
        <li><Icon d={I.pin} size={12} />{profile.location}</li>
        <li><Icon d={I.mail} size={12} /><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
        <li><Icon d={I.code} size={12} /><a href={profile.links.github} target="_blank" rel="noreferrer">{stripProto(profile.links.github)}</a></li>
        <li><Icon d={I.link} size={12} /><a href={profile.links.linkedin} target="_blank" rel="noreferrer">{stripProto(profile.links.linkedin)}</a></li>
      </motion.ul>

      <Section title="Objetivo">
        <p className="rs-p">{profile.objective}</p>
      </Section>

      <Section title="Resumo profissional">
        {profile.summary.map((p, i) => <p key={i} className="rs-p">{p}</p>)}
      </Section>

      <Section title="Experiência profissional">
        {profile.experience.map((job) => (
          <div key={job.company + job.role} className="rs-item">
            <div className="rs-item-head">
              <h3 className="rs-item-title">{job.role} <span className="rs-at">—</span> <span className="rs-org">{job.company}</span></h3>
              <span className="rs-period">{job.period}</span>
            </div>
            <ul className="rs-bullets">
              {job.bullets.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
        ))}
      </Section>

      <Section title="Formação acadêmica">
        {profile.education.map((ed) => (
          <div key={ed.title} className="rs-item">
            <div className="rs-item-head">
              <h3 className="rs-item-title">{ed.title}</h3>
              <span className="rs-period">{ed.period}</span>
            </div>
            <p className="rs-org-line">{ed.school}</p>
          </div>
        ))}
      </Section>

      <Section title="Competências">
        <dl className="rs-skills">
          {profile.skills.map((g) => (
            <div key={g.group} className="rs-skill">
              <dt>{g.group}</dt>
              <dd>{g.items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Cursos complementares">
        <ul className="rs-courses">
          {profile.courses.map((c) => (
            <li key={c.title}><strong>{c.title}</strong> <span className="rs-at">—</span> {c.school}</li>
          ))}
        </ul>
      </Section>
    </motion.article>
  );
}

/* ---------- visualizador ---------- */
function HtmlView({ zoom, onWheelZoom }) {
  const ref = useRef(null);
  const z = useSpring(zoom, { stiffness: 420, damping: 40 });
  useEffect(() => { z.set(zoom); }, [zoom, z]);

  // Ctrl/⌘ + roda do mouse = zoom (precisa de listener não-passivo)
  useEffect(() => {
    const el = ref.current;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      onWheelZoom(e.deltaY < 0 ? 1 : -1);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onWheelZoom]);

  return (
    <div className="rs-scroll" ref={ref} tabIndex={0} aria-label="Currículo">
      <motion.div className="rs-zoomer" style={{ zoom: z }}>
        <Paper />
      </motion.div>
    </div>
  );
}

function PdfView() {
  const [state, setState] = useState('loading');
  useEffect(() => {
    // se o navegador não disparar onLoad (alguns bloqueiam o visualizador de PDF), não fica girando para sempre
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="rs-pdf">
      <div className="rs-note" role="note">
        <Icon d={I.info} size={14} />
        <span>Arquivo PDF original. Algumas informações podem estar desatualizadas — a <strong>Visualização</strong> traz a versão mais recente.</span>
      </div>
      <div className="rs-pdf-frame">
        <iframe title="Currículo em PDF" src={profile.links.resume} onLoad={() => setState('ready')} />
        <AnimatePresence>
          {state !== 'ready' && (
            <motion.div className="rs-pdf-loading" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <span className="rs-spinner" />
              <p>{state === 'slow' ? 'O PDF está demorando para carregar…' : 'Carregando PDF…'}</p>
              {state === 'slow' && (
                <a className="rs-btn" href={profile.links.resume} target="_blank" rel="noreferrer">
                  <Icon d={I.external} /> Abrir em nova aba
                </a>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Resume() {
  const [view, setView] = useState('html');
  const [manualZoom, setManualZoom] = useState(null); // null = ajustar à largura
  const [fit, setFit] = useState(1);
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      setFit(Math.min(1, Math.max(MIN_Z, (w - (w < 520 ? 24 : 48)) / PAGE_W)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const zoom = manualZoom ?? fit;
  const step = (dir) =>
    setManualZoom((m) => {
      const cur = m ?? fit;
      const next = dir > 0 ? Math.floor(cur / STEP + 1e-6) * STEP + STEP : Math.ceil(cur / STEP - 1e-6) * STEP - STEP;
      return clamp(Math.round(next * 100) / 100);
    });
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; });
  const [onWheelZoom] = useState(() => (dir) => stepRef.current(dir));

  function onKeyDown(e) {
    if (view !== 'html' || !(e.ctrlKey || e.metaKey)) return;
    if (e.key === '=' || e.key === '+') { e.preventDefault(); step(1); }
    else if (e.key === '-') { e.preventDefault(); step(-1); }
    else if (e.key === '0') { e.preventDefault(); setManualZoom(null); }
  }

  return (
    <div className="rs-root" onKeyDown={onKeyDown}>
      <div className="rs-toolbar">
        <div className="rs-seg" role="tablist" aria-label="Modo de exibição">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              className={`rs-seg-btn ${view === v.id ? 'is-on' : ''}`}
              onClick={() => setView(v.id)}
            >
              {view === v.id && <motion.span layoutId="rs-seg-pill" className="rs-seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <span className="rs-seg-label">{v.label}</span>
            </button>
          ))}
        </div>

        <div className="rs-spacer" />

        <AnimatePresence initial={false}>
          {view === 'html' && (
            <motion.div
              className="rs-zoom"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.16 }}
              role="group"
              aria-label="Zoom"
            >
              <button type="button" className="rs-icon-btn" onClick={() => step(-1)} disabled={zoom <= MIN_Z + 1e-6} aria-label="Diminuir zoom" title="Diminuir zoom (Ctrl −)">
                <Icon d={I.minus} />
              </button>
              <button
                type="button"
                className={`rs-pct ${manualZoom === null ? 'is-fit' : ''}`}
                onClick={() => setManualZoom(null)}
                title="Ajustar à largura (Ctrl 0)"
                aria-label={`Zoom ${Math.round(zoom * 100)}%. Clique para ajustar à largura`}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" className="rs-icon-btn" onClick={() => step(1)} disabled={zoom >= MAX_Z - 1e-6} aria-label="Aumentar zoom" title="Aumentar zoom (Ctrl +)">
                <Icon d={I.plus} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="rs-actions">
          <a className="rs-btn is-primary" href={profile.links.resume} download="Curriculo-Lucas-Schaefer.pdf" title="Baixar PDF">
            <Icon d={I.download} /> <span className="rs-btn-label">Baixar</span>
          </a>
          <a className="rs-btn" href={profile.links.resume} target="_blank" rel="noreferrer" title="Abrir em nova aba">
            <Icon d={I.external} /> <span className="rs-btn-label">Abrir em nova aba</span>
          </a>
        </div>
      </div>

      <div className="rs-stage" ref={stageRef}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            className="rs-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {view === 'html' ? <HtmlView zoom={zoom} onWheelZoom={onWheelZoom} /> : <PdfView />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

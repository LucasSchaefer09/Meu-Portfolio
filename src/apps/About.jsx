import { motion, useReducedMotion } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { AppIcon } from '../components/AppIcon.jsx';
import { profile } from '../data/profile.js';
import './About.css';

const ease = [0.2, 0.8, 0.2, 1];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } },
};
const rise = {
  hidden: { opacity: 0, y: 14, filter: 'blur(4px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.5, ease } },
};
const pop = {
  hidden: { opacity: 0, scale: 0.6, rotate: -8 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 260, damping: 18 } },
};
const grid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};
const cell = {
  hidden: { opacity: 0, y: 10, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 26 } },
};

const I = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const icons = {
  pin: (
    <>
      <path {...I} d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" />
      <circle {...I} cx="12" cy="10" r="2.3" />
    </>
  ),
  briefcase: (
    <>
      <rect {...I} x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path {...I} d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" />
    </>
  ),
  cap: (
    <>
      <path {...I} d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path {...I} d="M6.5 11.5v4c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4v-4M21.5 9.5v5" />
    </>
  ),
  badge: (
    <>
      <circle {...I} cx="12" cy="9.5" r="5.5" />
      <path {...I} d="M8.8 14l-1.3 6.5L12 18l4.5 2.5-1.3-6.5" />
    </>
  ),
  map: (
    <>
      <path {...I} d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" />
      <path {...I} d="M9 4.5v13M15 6.5v13" />
    </>
  ),
};

function Icon({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {icons[name]}
    </svg>
  );
}

export default function About() {
  const os = useOS();
  const reduce = useReducedMotion();
  const job = profile.experience.find((e) => e.current) ?? profile.experience[0];
  const edu = profile.education[0];
  const courseSchools = [...new Set(profile.courses.map((c) => c.school))];
  const city = profile.location.split('—')[0].trim();
  const region = profile.location.split('—')[1]?.trim();

  const facts = [
    job && {
      key: 'cargo',
      icon: 'briefcase',
      tint: 'blue',
      label: 'Cargo atual',
      value: job.role,
      sub: `${job.company} · ${job.period}`,
    },
    edu && {
      key: 'formacao',
      icon: 'cap',
      tint: 'purple',
      label: 'Formação',
      value: edu.title.replace(/\s*\([^)]*\)\s*/, '').trim(),
      sub: `${edu.school} · ${edu.period}`,
    },
    profile.courses.length > 0 && {
      key: 'cursos',
      icon: 'badge',
      tint: 'orange',
      label: 'Cursos',
      value: profile.courses.map((c) => c.title).join(' · '),
      sub: courseSchools.join(', '),
    },
    {
      key: 'local',
      icon: 'map',
      tint: 'green',
      label: 'Local',
      value: city,
      sub: region,
    },
  ].filter(Boolean);

  const actions = [
    { key: 'resume', label: 'Ver currículo', app: 'resume', primary: true },
    { key: 'finder', label: 'Arquivos', app: 'finder' },
    { key: 'github', label: 'GitHub', app: 'github' },
    { key: 'mail', label: 'Contato', app: 'mail' },
  ];

  return (
    <div className="ab-root">
      <div className="ab-glow" aria-hidden="true">
        <span className="ab-blob ab-blob-1" />
        <span className="ab-blob ab-blob-2" />
        <span className="ab-blob ab-blob-3" />
      </div>

      <motion.div className="ab-scroll" variants={container} initial={reduce ? false : 'hidden'} animate="show">
        <header className="ab-hero">
          <motion.div className="ab-avatar-wrap" variants={pop}>
            <span className="ab-avatar-ring" aria-hidden="true" />
            <div className="ab-avatar" role="img" aria-label={`Avatar de ${profile.name}`}>
              <span>{profile.initials}</span>
            </div>
            {job?.current && (
              <span className="ab-status" title={`Atualmente na ${job.company}`}>
                <span className="ab-status-dot" />
              </span>
            )}
          </motion.div>

          <div className="ab-id">
            <motion.h1 className="ab-name" variants={rise}>{profile.name}</motion.h1>
            <motion.p className="ab-role" variants={rise}>
              {profile.role}
              {job && <span className="ab-at"> na {job.company}</span>}
            </motion.p>
            <motion.div className="ab-tags" variants={rise}>
              {profile.headline.split('·').map((t) => (
                <span key={t} className="ab-tag">{t.trim()}</span>
              ))}
            </motion.div>
            <motion.p className="ab-loc" variants={rise}>
              <Icon name="pin" size={14} /> {profile.location}
            </motion.p>
          </div>
        </header>

        <motion.nav className="ab-actions" variants={rise} aria-label="Ações">
          {actions.map((a) => (
            <motion.button
              key={a.key}
              type="button"
              className={`ab-btn ${a.primary ? 'is-primary' : ''}`}
              onClick={() => os.openApp(a.app)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              <span className="ab-btn-icon"><AppIcon id={a.app} size={20} /></span>
              {a.label}
            </motion.button>
          ))}
        </motion.nav>

        <motion.section className="ab-section" variants={rise} aria-labelledby="ab-summary-h">
          <h2 id="ab-summary-h" className="ab-h2">Sobre</h2>
          <div className="ab-summary">
            {profile.summary.map((p) => <p key={p}>{p}</p>)}
          </div>
        </motion.section>

        <motion.section className="ab-section" variants={rise} aria-labelledby="ab-facts-h">
          <h2 id="ab-facts-h" className="ab-h2">Em resumo</h2>
          <motion.dl className="ab-facts" variants={grid}>
            {facts.map((f) => (
              <motion.div key={f.key} className={`ab-fact is-${f.tint}`} variants={cell}>
                <span className="ab-fact-icon"><Icon name={f.icon} size={17} /></span>
                <div className="ab-fact-text">
                  <dt>{f.label}</dt>
                  <dd>
                    <strong>{f.value}</strong>
                    {f.sub && <span>{f.sub}</span>}
                  </dd>
                </div>
              </motion.div>
            ))}
          </motion.dl>
        </motion.section>

        <motion.footer className="ab-foot" variants={rise}>
          <span>{profile.email}</span>
          <span aria-hidden="true">·</span>
          <span>github.com/{profile.links.githubUser}</span>
        </motion.footer>
      </motion.div>
    </div>
  );
}

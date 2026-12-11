import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { profile } from '../data/profile.js';
import './Mail.css';

const DRAFT_KEY = 'lucasos:mail-draft';
const MAX_BODY = 1800; // links mailto muito longos são cortados por alguns apps de e-mail
const SPRING = { type: 'spring', stiffness: 420, damping: 32 };
const SOFT = { type: 'spring', stiffness: 260, damping: 28 };
const EMPTY = { name: '', email: '', subject: '', body: '' };
const FIELDS = ['name', 'email', 'subject', 'body'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Informe seu nome.';
  if (!v.email.trim()) e.email = 'Informe seu e-mail para eu poder responder.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'E-mail inválido. Ex.: voce@empresa.com';
  if (!v.subject.trim()) e.subject = 'Escreva um assunto.';
  if (v.body.trim().length < 10) e.body = v.body.trim() ? 'A mensagem está muito curta (mínimo de 10 caracteres).' : 'Escreva sua mensagem.';
  return e;
}

function buildMailto(v) {
  const body = `${v.body.trim()}\n\n—\n${v.name.trim()}\n${v.email.trim()}`;
  return `mailto:${profile.email}?subject=${encodeURIComponent(v.subject.trim())}&body=${encodeURIComponent(body)}`;
}

function loadDraft(params) {
  let d = EMPTY;
  try {
    d = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') };
  } catch {
    /* rascunho inválido */
  }
  if (params?.subject) d = { ...d, subject: String(params.subject) };
  if (params?.body) d = { ...d, body: String(params.body) };
  return d;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // alternativa para navegadores sem a Clipboard API (ou sem permissão)
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ---------- glifos ---------- */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
function Icon({ name, size = 15 }) {
  const paths = {
    send: <path {...P} d="M20.5 3.5L10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4z" />,
    copy: (
      <>
        <rect {...P} x="8.5" y="8.5" width="11" height="11" rx="2" />
        <path {...P} d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
      </>
    ),
    check: <path {...P} d="M5 12.5l4.5 4.5L19 7.5" />,
    linkedin: (
      <>
        <rect {...P} x="4" y="4" width="16" height="16" rx="3" />
        <path {...P} d="M8.5 10.5v5.5M8.5 7.8v.1M12 16v-5.5M12 13c0-1.7 1-2.6 2.3-2.6 1.3 0 2.2.9 2.2 2.6v3" />
      </>
    ),
    branch: (
      <>
        <circle {...P} cx="7" cy="6" r="2" />
        <circle {...P} cx="7" cy="18" r="2" />
        <circle {...P} cx="17" cy="8" r="2" />
        <path {...P} d="M7 8v8M17 10c0 4-6 3-9.2 6.6" />
      </>
    ),
    pin: (
      <>
        <path {...P} d="M12 20s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
        <circle {...P} cx="12" cy="10" r="2.2" />
      </>
    ),
    trash: <path {...P} d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7" />,
    info: (
      <>
        <circle {...P} cx="12" cy="12" r="8" />
        <path {...P} d="M12 11v5" />
        <circle cx="12" cy="8" r="1" fill="currentColor" />
      </>
    ),
    back: <path {...P} d="M14.5 6l-6 6 6 6" />,
    external: (
      <>
        <path {...P} d="M14 4.5h5.5V10M19.5 4.5L11 13" />
        <path {...P} d="M17.5 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="ml-icon">
      {paths[name]}
    </svg>
  );
}

/* ---------- envelope animado ---------- */
function FlyingEnvelope() {
  const [scope, animate] = useAnimate();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      await animate('.ml-env-letter', { y: [-46, 6] }, { duration: 0.55, ease: [0.4, 0, 0.2, 1], delay: 0.15 });
      if (cancelled) return;
      await animate('.ml-env-flap', { scaleY: [-1, 1] }, { duration: 0.35, ease: [0.4, 0, 0.2, 1] });
      if (cancelled) return;
      await animate(scope.current, { y: [0, 8] }, { duration: 0.18, ease: 'easeOut' });
      if (cancelled) return;
      await animate(
        scope.current,
        { x: [0, 60, 320], y: [8, -40, -260], rotate: [0, -8, -18], scale: [1, 0.85, 0.3], opacity: [1, 1, 0] },
        { duration: 0.9, ease: [0.5, 0, 0.75, 0], times: [0, 0.35, 1] }
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [animate, scope]);

  return (
    <div className="ml-env-stage" aria-hidden="true">
      <motion.div ref={scope} className="ml-env" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING}>
        <svg viewBox="0 0 140 100" width="140" height="100">
          {/* fundo */}
          <rect x="6" y="22" width="128" height="74" rx="8" className="ml-env-back" />
          {/* carta */}
          <motion.g className="ml-env-letter" initial={{ y: -46 }}>
            <rect x="20" y="18" width="100" height="62" rx="4" className="ml-env-paper" />
            <path d="M32 34h60M32 44h76M32 54h52" className="ml-env-lines" />
          </motion.g>
          {/* frente (bolso) */}
          <path d="M6 40 L70 74 L134 40 V88 a8 8 0 0 1 -8 8 H14 a8 8 0 0 1 -8 -8 Z" className="ml-env-front" />
          {/* aba */}
          <motion.path
            d="M8 26 L70 64 L132 26 a6 6 0 0 0 -4 -4 H12 a6 6 0 0 0 -4 4 Z"
            className="ml-env-flap"
            style={{ transformBox: 'fill-box', originX: 0.5, originY: 0 }}
            initial={{ scaleY: -1 }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

function Success({ values, onAgain, onEdit, onNew, onCopy, copied }) {
  return (
    <motion.div
      className="ml-success"
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
    >
      <FlyingEnvelope />
      <motion.div className="ml-success-body" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SOFT, delay: 1.9 }}>
        <span className="ml-success-check"><Icon name="check" size={26} /></span>
        <h2 className="ml-success-title">Agora é só enviar pelo seu app de e-mail</h2>
        <p className="ml-success-text">
          Pedi para o seu navegador abrir o seu app de e-mail com a mensagem “{values.subject.trim()}” já preenchida.
          Confira e <strong>clique em enviar por lá</strong>: este site não envia mensagens sozinho.
        </p>
        <p className="ml-success-hint">
          Não abriu nada? Copie meu endereço e escreva pelo seu e-mail: <span className="ml-mono">{profile.email}</span>
        </p>
        <div className="ml-success-actions">
          <button type="button" className="ml-btn is-primary" onClick={onAgain}>
            <Icon name="external" size={14} /> Abrir novamente
          </button>
          <button type="button" className="ml-btn" onClick={onCopy}>
            <Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? 'Copiado' : 'Copiar e-mail'}
          </button>
        </div>
        <div className="ml-success-actions is-quiet">
          <button type="button" className="ml-link" onClick={onEdit}>
            <Icon name="back" size={13} /> Voltar e editar
          </button>
          <button type="button" className="ml-link" onClick={onNew}>Nova mensagem</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- campo de cabeçalho ---------- */
function HeaderField({ id, label, error, show, children }) {
  return (
    <div className={`ml-row ${show && error ? 'is-invalid' : ''}`}>
      <label className="ml-row-label" htmlFor={id}>{label}</label>
      <div className="ml-row-field">
        {children}
        <AnimatePresence initial={false}>
          {show && error && (
            <motion.p
              id={`${id}-err`}
              className="ml-err"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- app ---------- */
export default function Mail({ params }) {
  const { notify } = useOS();
  const uid = useId();
  const ids = useMemo(() => Object.fromEntries(['form', ...FIELDS].map((f) => [f, `${uid}-${f}`])), [uid]);
  const [values, setValues] = useState(() => loadDraft(params));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shake, setShake] = useState(0);
  const refs = useRef({});
  const copyTimer = useRef(null);

  const errors = useMemo(() => validate(values), [values]);
  const show = (f) => submitted || touched[f];

  // guarda o rascunho enquanto o visitante escreve
  useEffect(() => {
    try {
      if (FIELDS.some((f) => values[f])) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* sem sessionStorage */
    }
  }, [values]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const set = (f) => (e) => setValues((v) => ({ ...v, [f]: e.target.value }));
  const blur = (f) => () => setTouched((t) => (t[f] ? t : { ...t, [f]: true }));

  function openMailto() {
    window.location.href = buildMailto(values);
  }

  function onSubmit(e) {
    e?.preventDefault();
    setSubmitted(true);
    const first = FIELDS.find((f) => errors[f]);
    if (first) {
      setShake((n) => n + 1);
      refs.current[first]?.focus();
      return;
    }
    openMailto();
    setSent(true);
    notify({ title: 'Abrindo seu app de e-mail', body: 'Confira a mensagem e envie por lá.', icon: 'mail' });
  }

  async function onCopy() {
    const ok = await copyText(profile.email);
    if (ok) {
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
      notify({ title: 'E-mail copiado', body: profile.email, icon: 'mail', timeout: 3000 });
    } else {
      notify({ title: 'Não foi possível copiar', body: `Copie manualmente: ${profile.email}`, icon: 'mail' });
    }
  }

  function reset() {
    setValues(EMPTY);
    setTouched({});
    setSubmitted(false);
    setSent(false);
  }

  function onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !sent) {
      e.preventDefault();
      onSubmit();
    }
  }

  const aria = (f) => ({
    id: ids[f],
    'aria-invalid': show(f) && errors[f] ? true : undefined,
    'aria-describedby': show(f) && errors[f] ? `${ids[f]}-err` : undefined,
    ref: (el) => (refs.current[f] = el),
    value: values[f],
    onChange: set(f),
    onBlur: blur(f),
  });

  const hasContent = FIELDS.some((f) => values[f]);
  const left = MAX_BODY - values.body.length;

  return (
    <div className="ml-root" onKeyDown={onKeyDown}>
      <header className="ml-toolbar">
        <motion.button
          key={shake}
          type="submit"
          form={ids.form}
          className="ml-btn is-primary ml-send"
          disabled={sent}
          animate={shake ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
          transition={{ duration: 0.35 }}
          title="Enviar (Ctrl + Enter)"
        >
          <Icon name="send" size={14} /> Enviar
        </motion.button>
        <div className="ml-tb-text">
          <span className="ml-tb-title">Nova mensagem</span>
          <span className="ml-tb-sub">Abre o seu app de e-mail com tudo preenchido</span>
        </div>
        <button type="button" className="ml-tbtn" onClick={reset} disabled={!hasContent || sent} aria-label="Descartar rascunho" title="Descartar rascunho">
          <Icon name="trash" size={15} />
        </button>
      </header>

      <div className="ml-main">
        <form id={ids.form} className="ml-compose" noValidate onSubmit={onSubmit} aria-label="Escrever mensagem para Lucas">
          <div className="ml-row">
            <span className="ml-row-label">Para:</span>
            <div className="ml-row-field">
              <span className="ml-to-chip" title={profile.email}>
                <span className="ml-to-avatar">{profile.initials}</span>
                <span className="ml-to-name">{profile.name}</span>
                <span className="ml-to-mail">&lt;{profile.email}&gt;</span>
              </span>
            </div>
          </div>
          <HeaderField id={ids.name} label="Seu nome:" error={errors.name} show={show('name')}>
            <input className="ml-input" type="text" autoComplete="name" placeholder="Como posso te chamar?" maxLength={80} {...aria('name')} />
          </HeaderField>
          <HeaderField id={ids.email} label="Seu e-mail:" error={errors.email} show={show('email')}>
            <input className="ml-input" type="email" autoComplete="email" inputMode="email" placeholder="voce@empresa.com" maxLength={120} {...aria('email')} />
          </HeaderField>
          <HeaderField id={ids.subject} label="Assunto:" error={errors.subject} show={show('subject')}>
            <input className="ml-input" type="text" placeholder="Ex.: Vaga de Suporte Técnico" maxLength={120} {...aria('subject')} />
          </HeaderField>

          <div className={`ml-bodywrap ${show('body') && errors.body ? 'is-invalid' : ''}`}>
            <label htmlFor={ids.body} className="ml-sr">Mensagem</label>
            <textarea className="ml-body" placeholder="Olá, Lucas! …" maxLength={MAX_BODY} {...aria('body')} />
            <div className="ml-body-foot">
              <AnimatePresence initial={false}>
                {show('body') && errors.body && (
                  <motion.p id={`${ids.body}-err`} className="ml-err" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {errors.body}
                  </motion.p>
                )}
              </AnimatePresence>
              <span className="ml-kbd-hint">Ctrl + Enter envia</span>
              <span className={`ml-count ${left < 100 ? 'is-low' : ''}`} aria-live="polite">
                {values.body.length}/{MAX_BODY}
              </span>
            </div>
          </div>
        </form>

        <aside className="ml-info" aria-label="Outras formas de contato">
          <div className="ml-card">
            <div className="ml-me">
              <span className="ml-me-avatar">{profile.initials}</span>
              <div className="ml-me-text">
                <strong className="ml-me-name">{profile.name}</strong>
                <span className="ml-me-role">{profile.role}</span>
              </div>
            </div>
            <p className="ml-me-loc"><Icon name="pin" size={13} /> <span className="ml-me-loc-text">{profile.location}</span></p>
            <div className="ml-actions">
              <button type="button" className="ml-act" onClick={onCopy} aria-label={copied ? 'E-mail copiado' : `Copiar e-mail ${profile.email}`} title={profile.email}>
                <span className={`ml-act-icon ${copied ? 'is-ok' : ''}`}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={copied ? 'ok' : 'copy'} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.14 }}>
                      <Icon name={copied ? 'check' : 'copy'} size={14} />
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="ml-act-label">{copied ? 'Copiado!' : 'Copiar e-mail'}</span>
              </button>
              <a className="ml-act" href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (abre em nova aba)" title="LinkedIn">
                <span className="ml-act-icon"><Icon name="linkedin" size={14} /></span>
                <span className="ml-act-label">LinkedIn</span>
              </a>
              <a className="ml-act" href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (abre em nova aba)" title="GitHub">
                <span className="ml-act-icon"><Icon name="branch" size={14} /></span>
                <span className="ml-act-label">GitHub</span>
              </a>
            </div>
          </div>
          <p className="ml-note">
            <Icon name="info" size={13} />
            <span>Este site não tem servidor de e-mail: “Enviar” abre o seu app de e-mail com a mensagem pronta.</span>
          </p>
        </aside>

        <AnimatePresence>
          {sent && (
            <Success values={values} copied={copied} onCopy={onCopy} onAgain={openMailto} onEdit={() => setSent(false)} onNew={reset} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { profile } from '../data/profile.js';
import { reply, welcome, transcript, BOT_NAME } from './messages/bot.js';
import './Messages.css';

const KEY = 'lucasos:chat';
const MAX_SAVED = 80;
const first = profile.name.split(' ')[0];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let seq = 0;
const mid = () => `m${Date.now().toString(36)}${(++seq).toString(36)}`;

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const hhmm = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/* ---------- balão ---------- */
function Bubble({ m, onAction, showTime }) {
  const mine = m.from === 'me';
  if (m.from === 'system') {
    return (
      <motion.div className="ms-system" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {m.text}
      </motion.div>
    );
  }
  return (
    <motion.div
      layout="position"
      className={`ms-row ${mine ? 'is-me' : 'is-bot'}`}
      initial={{ opacity: 0, y: 12, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 520, damping: 34 }}
      style={{ transformOrigin: mine ? '100% 100%' : '0% 100%' }}
    >
      {!mine && <div className="ms-avatar small" aria-hidden="true">{profile.initials}</div>}
      <div className="ms-bubble-wrap">
        <div className="ms-bubble">
          {m.text.split('\n').map((p, i) => <p key={i}>{p}</p>)}
          {m.list?.length > 0 && (
            <ul>
              {m.list.map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          )}
          {m.after && <p>{m.after}</p>}
          {m.actions?.length > 0 && (
            <div className="ms-actions">
              {m.actions.map((a) => (
                <button key={a.label} className="ms-action" onClick={() => onAction(a)}>
                  {a.label} <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {showTime && <time className="ms-time">{hhmm(m.at)}</time>}
      </div>
    </motion.div>
  );
}

function Typing() {
  return (
    <motion.div
      className="ms-row is-bot"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      aria-label={`${BOT_NAME} está digitando`}
    >
      <div className="ms-avatar small" aria-hidden="true">{profile.initials}</div>
      <div className="ms-bubble ms-typing">
        <i /><i /><i />
      </div>
    </motion.div>
  );
}

/* ---------- folha "Enviar conversa" ---------- */
function SendSheet({ messages, onClose, onSent }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [extra, setExtra] = useState('');
  const [tried, setTried] = useState(false);
  const nameRef = useRef(null);
  useEffect(() => nameRef.current?.focus(), []);

  const text = transcript(messages.filter((m) => m.from !== 'system'));
  const errors = {
    name: !name.trim() ? 'Diga seu nome para o Lucas saber quem é.' : null,
    email: !EMAIL_RE.test(email.trim()) ? 'Informe um e-mail válido para ele te responder.' : null,
  };
  const ok = !errors.name && !errors.email;

  function submit(e) {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    const subject = `Conversa pelo LucasOS — ${name.trim()}`;
    const body = [
      `Olá, ${first}! Sou ${name.trim()} (${email.trim()}).`,
      extra.trim() && `\n${extra.trim()}`,
      '\n--- Conversa com o assistente do LucasOS ---\n',
      text,
    ]
      .filter(Boolean)
      .join('\n');
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    onSent();
  }

  return (
    <motion.div className="ms-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={onClose}>
      <motion.form
        className="ms-sheet"
        onSubmit={submit}
        onPointerDown={(e) => e.stopPropagation()}
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0, transition: { duration: 0.15 } }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        noValidate
      >
        <h2>Enviar conversa para o {first}</h2>
        <p className="ms-sheet-note">
          Isso abre o <strong>seu</strong> app de e-mail com a conversa pronta para enviar. O site não envia nada sozinho.
        </p>
        <label className="ms-field">
          <span>Seu nome</span>
          <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" aria-invalid={tried && !!errors.name} />
          {tried && errors.name && <em>{errors.name}</em>}
        </label>
        <label className="ms-field">
          <span>Seu e-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" aria-invalid={tried && !!errors.email} />
          {tried && errors.email && <em>{errors.email}</em>}
        </label>
        <label className="ms-field">
          <span>Recado extra <small>(opcional)</small></span>
          <textarea value={extra} onChange={(e) => setExtra(e.target.value)} rows={2} maxLength={500} placeholder="Ex.: tenho uma vaga de suporte e gostaria de conversar." />
        </label>
        <details className="ms-preview">
          <summary>Ver conversa que será enviada</summary>
          <pre>{text || '(conversa vazia)'}</pre>
        </details>
        <div className="ms-sheet-buttons">
          <button type="button" className="ms-btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="ms-btn primary">Abrir e-mail</button>
        </div>
      </motion.form>
    </motion.div>
  );
}

/* ---------- app ---------- */
export default function Messages({ windowId }) {
  const os = useOS();
  const [messages, setMessages] = useState(load);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef([]);
  const activeRef = useRef(os.activeId === windowId);
  activeRef.current = os.activeId === windowId;
  const notifyRef = useRef(os.notify);
  notifyRef.current = os.notify;
  const focusRef = useRef(os.focus);
  focusRef.current = os.focus;

  // salva a conversa
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(messages.slice(-MAX_SAVED)));
  }, [messages]);

  // rola até a última mensagem
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  // limpa timers ao fechar
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function botSays(full, delay) {
    const { followUp, ...answer } = full;
    setTyping(true);
    const t = setTimeout(() => {
      setTyping(false);
      setMessages((ms) => [...ms, { id: mid(), from: 'bot', at: Date.now(), ...answer }]);
      // segunda resposta (quando a mensagem tinha duas perguntas)
      if (followUp) botSays(followUp, 500 + Math.min(1100, followUp.text.length * 7));
      if (!activeRef.current) {
        notifyRef.current({
          title: BOT_NAME,
          body: answer.text.split('\n')[0].slice(0, 90),
          icon: 'messages',
          onClick: () => focusRef.current(windowId),
        });
      }
    }, delay);
    timers.current.push(t);
  }

  // boas-vindas na primeira vez
  useEffect(() => {
    if (messages.length === 0) botSays(welcome(), 700);
    inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function send(text) {
    const clean = text.trim().slice(0, 500);
    if (!clean || typing) return;
    setMessages((ms) => [...ms, { id: mid(), from: 'me', at: Date.now(), text: clean }]);
    setDraft('');
    const answer = reply(clean, { history: messages });
    botSays(answer, 450 + Math.min(1300, answer.text.length * 9));
  }

  function onAction(a) {
    if (a.app) os.openApp(a.app, a.params);
    else if (a.href) window.open(a.href, '_blank', 'noopener');
  }

  function clear() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTyping(false);
    setMessages([]);
    botSays(welcome(), 500);
  }

  function onSent() {
    setSheet(false);
    setMessages((ms) => [...ms, { id: mid(), from: 'system', at: Date.now(), text: `✉️ Conversa aberta no seu app de e-mail. É só enviar para o ${first} te responder.` }]);
    os.notify({ title: 'Abrindo seu app de e-mail', body: `Envie a mensagem para o ${first} receber a conversa.`, icon: 'mail' });
  }

  const lastBot = [...messages].reverse().find((m) => m.from === 'bot');
  const suggestions = !typing && lastBot?.suggestions?.length ? lastBot.suggestions : [];
  const userCount = messages.filter((m) => m.from === 'me').length;

  return (
    <div className="ms-root">
      <header className="ms-header">
        <div className="ms-avatar" aria-hidden="true">{profile.initials}<span className="ms-online" /></div>
        <div className="ms-who">
          <strong>{profile.name}</strong>
          <span>{typing ? 'digitando…' : 'Assistente automático · responde na hora'}</span>
        </div>
        <div className="ms-header-actions">
          <button className="ms-icon-btn" onClick={clear} title="Limpar conversa" aria-label="Limpar conversa">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5" /></svg>
          </button>
          <button className="ms-btn primary small" onClick={() => setSheet(true)} disabled={userCount === 0} title={userCount === 0 ? 'Mande uma mensagem primeiro' : ''}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" /></svg>
            Enviar conversa
          </button>
        </div>
      </header>

      <div className="ms-list" ref={listRef} role="log" aria-live="polite">
        <div className="ms-intro">
          <div className="ms-avatar big" aria-hidden="true">{profile.initials}</div>
          <strong>{profile.name}</strong>
          <span>{profile.role} · {profile.location.split(' —')[0]}</span>
          <small>As respostas são automáticas e vêm do currículo do {first}.</small>
        </div>
        {messages.map((m, i) => {
          const next = messages[i + 1];
          const showTime = !next || next.from !== m.from || next.at - m.at > 5 * 60 * 1000;
          return <Bubble key={m.id} m={m} onAction={onAction} showTime={showTime} />;
        })}
        <AnimatePresence>{typing && <Typing key="typing" />}</AnimatePresence>
      </div>

      <div className="ms-composer">
        <AnimatePresence initial={false}>
          {suggestions.length > 0 && (
            <motion.div
              className="ms-chips"
              key={lastBot.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              {suggestions.map((s) => (
                <button key={s} className="ms-chip" onClick={() => send(s)}>{s}</button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <form
          className="ms-input"
          onSubmit={(e) => { e.preventDefault(); send(draft); }}
        >
          <textarea
            ref={inputRef}
            value={draft}
            rows={1}
            maxLength={500}
            placeholder="Escreva uma mensagem…"
            aria-label="Mensagem"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); }
            }}
          />
          <motion.button
            type="submit"
            className="ms-send"
            disabled={!draft.trim() || typing}
            aria-label="Enviar"
            whileTap={{ scale: 0.88 }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" /></svg>
          </motion.button>
        </form>
      </div>

      <AnimatePresence>
        {sheet && <SendSheet key="sheet" messages={messages} onClose={() => setSheet(false)} onSent={onSent} />}
      </AnimatePresence>
    </div>
  );
}

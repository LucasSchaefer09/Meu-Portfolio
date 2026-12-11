import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import './Notes.css';

/* ============ App Notas (prefixo nt-) ============
   Notas guardadas em localStorage (lucasos:notes), salvas automaticamente.
   Cada nota: { id, title, body, updated }. Lista ordenada pela mais recente. */

const STORAGE_KEY = 'lucasos:notes';
const SAVE_DELAY = 450;
const SPRING = { type: 'spring', stiffness: 520, damping: 40 };

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

function seedNotes() {
  const now = Date.now();
  return [
    {
      id: 'seed-welcome',
      title: 'Bem-vindo ao LucasOS',
      body: [
        'Este portfólio funciona como um sistema operacional. Algumas dicas para explorar:',
        '',
        '• Dock: clique nos ícones na parte de baixo da tela para abrir os apps.',
        '• Área de trabalho: dê um duplo clique nos ícones para abrir arquivos e pastas.',
        '• Ctrl+K: abre a busca para encontrar apps e informações rapidamente.',
        '• Botão direito na área de trabalho: mostra um menu com mais opções.',
        '• Janelas: arraste pela barra de título, redimensione pelas bordas e dê duplo clique na barra para maximizar.',
        '• Os três botões coloridos no canto da janela fecham, minimizam e maximizam.',
        '',
        'Estas notas são salvas automaticamente neste navegador. Fique à vontade para editar, criar e apagar.',
      ].join('\n'),
      updated: now - 2 * MIN,
    },
    {
      id: 'seed-checklist',
      title: 'Checklist de suporte',
      body: [
        'Roteiro rápido antes de escalar um chamado:',
        '',
        '1. Conexão física: o cabo de rede está bem encaixado e o LED da porta acende? No Wi-Fi, a rede certa está conectada e o sinal está bom?',
        '2. Reiniciar: reinicie o equipamento (e, se for o caso, o roteador ou o switch). Muitos problemas somem aqui.',
        '3. IP e DNS: confira com ipconfig /all se o IP veio do DHCP (um 169.254.x.x indica falha). Teste ping no gateway e em 8.8.8.8, depois nslookup em um site. Se o ping por IP funciona e por nome não, o problema é DNS (ipconfig /flushdns ajuda).',
        '4. Impressora: está ligada, com papel e sem erro no painel? Limpe a fila e reinicie o serviço Spooler de Impressão (services.msc). Confira o driver e a porta/IP da impressora.',
        '5. Atualizações: verifique o Windows Update e os drivers. Uma atualização pendente ou com falha pode causar lentidão e erros.',
        '6. Isolar o problema: acontece só com um usuário, uma máquina ou com todos? Isso diz se é local, de rede ou de servidor.',
        '7. Registrar o chamado: anote o sintoma, quem foi afetado, o que foi testado e a solução aplicada. Isso economiza tempo na próxima vez.',
      ].join('\n'),
      updated: now - 1 * DAY - 3 * 60 * MIN,
    },
    {
      id: 'seed-ideas',
      title: 'Ideias de projetos',
      body: [
        '• Script para coletar informações das máquinas (nome, IP, sistema) e gerar um inventário.',
        '• Página interna com tutoriais rápidos para os usuários resolverem problemas simples sozinhos.',
        '• Painel simples para acompanhar o status dos equipamentos da rede.',
        '• Novos apps para o LucasOS.',
      ].join('\n'),
      updated: now - 4 * DAY,
    },
  ];
}

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((n) => n && typeof n.id === 'string')
          .map((n) => ({ id: n.id, title: String(n.title ?? ''), body: String(n.body ?? ''), updated: Number(n.updated) || Date.now() }));
      }
    }
  } catch {
    /* dados corrompidos: recomeça com as notas iniciais */
  }
  return seedNotes();
}

function saveNotes(notes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

const byRecent = (a, b) => b.updated - a.updated;
const noteTitle = (n) => n.title.trim() || 'Nova nota';
const firstLine = (s) => s.split('\n').map((l) => l.trim()).find(Boolean) ?? '';

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function listDate(ts) {
  const d = new Date(ts);
  const now = new Date();
  if (isSameDay(d, now)) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (isSameDay(d, y)) return 'Ontem';
  if (now - d < 6 * DAY) {
    const w = d.toLocaleDateString('pt-BR', { weekday: 'long' });
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fullDate(ts) {
  const d = new Date(ts);
  const date = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${date} às ${time}`;
}

const newId = () => `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/* ---------- ícones ---------- */
const I = {
  stroke: 'currentColor',
  strokeWidth: 1.7,
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};
const IconNew = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path {...I} d="M13 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V11" />
    <path {...I} d="M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z" />
  </svg>
);
const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path {...I} d="M4.5 7h15M9.5 7V4.8a.8.8 0 0 1 .8-.8h3.4a.8.8 0 0 1 .8.8V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12M10 11v6M14 11v6" />
  </svg>
);
const IconSearch = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <circle {...I} cx="11" cy="11" r="6.5" />
    <path {...I} d="M20 20l-4.2-4.2" />
  </svg>
);
const IconClear = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true">
    <path {...I} strokeWidth="3" d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export default function Notes() {
  const [notes, setNotes] = useState(loadNotes);
  const [selectedId, setSelectedId] = useState(() => [...notes].sort(byRecent)[0]?.id ?? null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('saved'); // saved | saving | error
  const [focusId, setFocusId] = useState(null); // nota recém-criada: foca o título ao montar

  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const listRef = useRef(null);
  const latest = useRef(notes);
  const dirty = useRef(false);

  // salva com atraso (debounce) sempre que as notas mudam
  useEffect(() => {
    latest.current = notes;
    if (!dirty.current) return undefined;
    const t = setTimeout(() => {
      dirty.current = false;
      setStatus(saveNotes(notes) ? 'saved' : 'error');
    }, SAVE_DELAY);
    return () => clearTimeout(t);
  }, [notes]);

  // grava o que estiver pendente ao fechar a janela
  useEffect(
    () => () => {
      if (dirty.current) saveNotes(latest.current);
    },
    []
  );

  // primeira execução: grava as notas iniciais
  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) saveNotes(latest.current);
  }, []);

  const sorted = useMemo(() => [...notes].sort(byRecent), [notes]);
  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q ? sorted.filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)) : sorted),
    [sorted, q]
  );
  const selected = notes.find((n) => n.id === selectedId) ?? null;

  function commit(updater) {
    dirty.current = true;
    setStatus('saving');
    setNotes(updater);
  }

  function updateSelected(patch) {
    if (!selected) return;
    commit((list) => list.map((n) => (n.id === selected.id ? { ...n, ...patch, updated: Date.now() } : n)));
  }

  function createNote() {
    const note = { id: newId(), title: '', body: '', updated: Date.now() };
    commit((list) => [note, ...list]);
    setSelectedId(note.id);
    setQuery('');
    setFocusId(note.id);
  }

  function deleteSelected() {
    if (!selected) return;
    const idx = visible.findIndex((n) => n.id === selected.id);
    const rest = visible.filter((n) => n.id !== selected.id);
    const next = rest[Math.min(Math.max(idx, 0), rest.length - 1)] ?? sorted.find((n) => n.id !== selected.id) ?? null;
    commit((list) => list.filter((n) => n.id !== selected.id));
    setSelectedId(next?.id ?? null);
  }

  function onListKeyDown(e) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || !visible.length) return;
    e.preventDefault();
    const idx = visible.findIndex((n) => n.id === selectedId);
    let next = idx;
    if (e.key === 'ArrowDown') next = Math.min(idx + 1, visible.length - 1);
    if (e.key === 'ArrowUp') next = Math.max(idx - 1, 0);
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = visible.length - 1;
    const id = visible[next].id;
    setSelectedId(id);
    listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  function onRootKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.altKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      createNote();
    }
  }

  const statusLabel = status === 'saving' ? 'Salvando…' : status === 'error' ? 'Não foi possível salvar' : 'Salvo';
  const words = selected ? (selected.title + ' ' + selected.body).trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="nt-root" onKeyDown={onRootKeyDown}>
      {/* ---------- lista ---------- */}
      <aside className="nt-sidebar" aria-label="Lista de notas">
        <div className="nt-search">
          <span className="nt-search-icon"><IconSearch /></span>
          <input
            className="nt-search-input"
            type="search"
            placeholder="Buscar"
            aria-label="Buscar notas"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
          />
          {query && (
            <button type="button" className="nt-search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}>
              <IconClear />
            </button>
          )}
        </div>

        <div className="nt-list-head">
          {q ? `${visible.length} ${visible.length === 1 ? 'resultado' : 'resultados'}` : `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}`}
        </div>

        <ul className="nt-list" ref={listRef} role="listbox" aria-label="Notas" onKeyDown={onListKeyDown}>
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((n, i) => {
              const active = n.id === selectedId;
              const preview = firstLine(n.body) || 'Sem texto adicional';
              return (
                <motion.li
                  key={n.id}
                  layout="position"
                  className="nt-item-wrap"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0, transition: { ...SPRING, delay: Math.min(i * 0.02, 0.15) } }}
                  exit={{ opacity: 0, x: -14, transition: { duration: 0.14 } }}
                  transition={SPRING}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    data-id={n.id}
                    tabIndex={active || (!selectedId && i === 0) ? 0 : -1}
                    className={`nt-item ${active ? 'is-active' : ''}`}
                    onClick={() => setSelectedId(n.id)}
                  >
                    {active && <motion.span layoutId="nt-item-pill" className="nt-item-pill" transition={SPRING} />}
                    <span className="nt-item-title">{noteTitle(n)}</span>
                    <span className="nt-item-meta">
                      <span className="nt-item-date">{listDate(n.updated)}</span>
                      <span className="nt-item-preview">{preview}</span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        {!visible.length && (
          <motion.div className="nt-list-empty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            {q ? (
              <>
                <strong>Nenhum resultado</strong>
                <span>Nada encontrado para “{query.trim()}”.</span>
              </>
            ) : (
              <>
                <strong>Nenhuma nota</strong>
                <span>Clique em “Nova nota” para começar.</span>
              </>
            )}
          </motion.div>
        )}
      </aside>

      {/* ---------- editor ---------- */}
      <section className="nt-main">
        <div className="nt-toolbar" role="toolbar" aria-label="Ações das notas">
          <button type="button" className="nt-tool" onClick={createNote} title="Nova nota (Ctrl+Alt+N)">
            <IconNew />
            <span className="nt-tool-label">Nova nota</span>
          </button>
          <button type="button" className="nt-tool is-danger" onClick={deleteSelected} disabled={!selected} title="Apagar nota">
            <IconTrash />
            <span className="nt-tool-label">Apagar</span>
          </button>
          <span className="nt-toolbar-spacer" />
          <span className={`nt-status is-${status}`} role="status" aria-live="polite">
            <span className="nt-status-dot" />
            {statusLabel}
          </span>
        </div>

        {selected ? (
          <motion.div
            key={selected.id}
            className="nt-editor"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <div className="nt-editor-date">{fullDate(selected.updated)}</div>
            <input
              ref={titleRef}
              autoFocus={selected.id === focusId}
              className="nt-title"
              value={selected.title}
              placeholder="Título"
              aria-label="Título da nota"
              onChange={(e) => updateSelected({ title: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || (e.key === 'ArrowDown' && !e.shiftKey)) {
                  e.preventDefault();
                  const el = bodyRef.current;
                  el?.focus();
                  el?.setSelectionRange(0, 0);
                }
              }}
            />
            <textarea
              ref={bodyRef}
              className="nt-body"
              value={selected.body}
              placeholder="Escreva aqui…"
              aria-label="Texto da nota"
              spellCheck
              onChange={(e) => updateSelected({ body: e.target.value })}
            />
            <div className="nt-footer">
              {words} {words === 1 ? 'palavra' : 'palavras'} · {selected.body.length + selected.title.length} caracteres
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            className="nt-empty"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18 }}
          >
            <div className="nt-empty-icon" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24">
                <rect {...I} x="5" y="4" width="14" height="16" rx="2" />
                <path {...I} d="M8 9h8M8 12.5h8M8 16h5" />
              </svg>
            </div>
            <strong>Nenhuma nota selecionada</strong>
            <span>Escolha uma nota na lista ou crie uma nova.</span>
            <button type="button" className="nt-empty-btn" onClick={createNote}>
              Nova nota
            </button>
          </motion.div>
        )}
      </section>
    </div>
  );
}

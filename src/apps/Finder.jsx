import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { FileIcon } from '../components/AppIcon.jsx';
import { profile } from '../data/profile.js';
import { SECTIONS, SECTION_IDS, itemsAt, folderName, sectionLabel, search } from './finder/data.js';
import { Glyph } from './finder/icons.jsx';
import './Finder.css';

const SPRING = { type: 'spring', stiffness: 420, damping: 34 };
const SOFT = { type: 'spring', stiffness: 300, damping: 30 };

const itemVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.96 },
  show: (i) => ({ opacity: 1, y: 0, scale: 1, transition: { ...SOFT, delay: Math.min(i * 0.025, 0.25) } }),
  exit: { opacity: 0, scale: 0.94, transition: { duration: 0.12 } },
};

const countLabel = (n) => `${n} ${n === 1 ? 'item' : 'itens'}`;

export default function Finder({ params }) {
  const os = useOS();
  const [hist, setHist] = useState(() => {
    const section = SECTION_IDS.includes(params?.section) ? params.section : 'about';
    return { stack: [{ section, folder: null }], i: 0 };
  });
  const [view, setView] = useState('grid');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);

  const loc = hist.stack[hist.i];
  const searching = query.trim().length > 0;
  const items = useMemo(() => (searching ? search(query) : itemsAt(loc)), [searching, query, loc]);
  const selectedItem = items.find((i) => i.id === selected) ?? null;
  const previewItem = items.find((i) => i.id === preview) ?? null;

  const gridRef = useRef(null);
  const searchRef = useRef(null);
  const contentRef = useRef(null);
  // após navegar pelo teclado o item focado é desmontado: devolve o foco ao 1º item do novo local
  const refocus = useRef(false);

  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0;
    if (!refocus.current) return;
    refocus.current = false;
    const raf = requestAnimationFrame(() => {
      const first = gridRef.current?.querySelector('.fd-item');
      first?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [loc, view, searching]);

  const keyboardNav = () => {
    const a = document.activeElement;
    refocus.current = !!a && !!gridRef.current?.contains(a);
  };

  const navigate = useCallback((next) => {
    setHist((h) => {
      const cur = h.stack[h.i];
      if (cur.section === next.section && cur.folder === next.folder) return h;
      return { stack: [...h.stack.slice(0, h.i + 1), next], i: h.i + 1 };
    });
    setQuery('');
    setSelected(null);
    setPreview(null);
  }, []);

  const go = useCallback((delta) => {
    setHist((h) => {
      const i = Math.min(Math.max(h.i + delta, 0), h.stack.length - 1);
      return i === h.i ? h : { ...h, i };
    });
    setQuery('');
    setSelected(null);
    setPreview(null);
  }, []);

  const openItem = useCallback(
    (item) => {
      if (!item) return;
      if (item.folder) navigate({ section: item.id.split('/')[0], folder: item.id });
      else if (item.action === 'resume') os.openApp('resume');
      else {
        setSelected(item.id);
        setPreview(item.id);
      }
    },
    [navigate, os]
  );

  const focusItem = (id) => {
    const el = gridRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`);
    el?.focus({ preventScroll: false });
  };

  // atalhos da janela: voltar/avançar, buscar
  function onRootKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;
    // dentro do campo de busca, Ctrl/Cmd/Alt+setas movem o cursor no texto
    const inField = e.target instanceof HTMLInputElement;
    if (inField && e.key.startsWith('Arrow')) return;
    if (mod && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    } else if ((e.altKey || mod) && e.key === 'ArrowLeft' && !preview) {
      e.preventDefault();
      keyboardNav();
      go(-1);
    } else if ((e.altKey || mod) && e.key === 'ArrowRight' && !preview) {
      e.preventDefault();
      keyboardNav();
      go(1);
    } else if (mod && e.key === 'ArrowUp' && loc.folder && !searching) {
      e.preventDefault();
      keyboardNav();
      navigate({ section: loc.section, folder: null });
    }
  }

  // navegação por setas entre os itens
  function onItemsKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const els = [...(gridRef.current?.querySelectorAll('.fd-item') ?? [])];
    if (!els.length) return;
    const idx = Math.max(0, items.findIndex((i) => i.id === selected));
    let next = null;
    let cols = 1;
    if (view === 'grid') {
      const top = els[0].offsetTop;
      cols = Math.max(1, els.filter((el) => el.offsetTop === top).length);
    }
    switch (e.key) {
      case 'ArrowRight': next = view === 'grid' ? idx + 1 : null; break;
      case 'ArrowLeft': next = view === 'grid' ? idx - 1 : null; break;
      case 'ArrowDown': next = selected == null ? 0 : idx + cols; break;
      case 'ArrowUp': next = idx - cols; break;
      case 'Home': next = 0; break;
      case 'End': next = items.length - 1; break;
      case 'Enter':
        if (selectedItem) {
          e.preventDefault();
          if (selectedItem.folder) keyboardNav();
          openItem(selectedItem);
        }
        return;
      case ' ':
        if (selectedItem) { e.preventDefault(); if (!selectedItem.action) setPreview(selectedItem.id); }
        return;
      case 'Escape':
        setSelected(null);
        return;
      default: return;
    }
    if (next == null) return;
    e.preventDefault();
    next = Math.min(Math.max(next, 0), items.length - 1);
    setSelected(items[next].id);
    focusItem(items[next].id);
  }

  const closePreview = useCallback(() => {
    const id = preview;
    setPreview(null);
    if (id) requestAnimationFrame(() => focusItem(id));
  }, [preview]);

  const previewable = items.filter((i) => !i.action);
  function stepPreview(delta) {
    const at = previewable.findIndex((i) => i.id === preview);
    const next = previewable[at + delta];
    if (next) { setPreview(next.id); setSelected(next.id); }
  }

  const title = searching ? 'Buscar' : folderName(loc) ?? sectionLabel(loc.section);

  return (
    <div className="fd-root" onKeyDown={onRootKeyDown}>
      {/* ---------- barra lateral ---------- */}
      <nav className="fd-sidebar" aria-label="Locais">
        <div className="fd-side-head">Favoritos</div>
        {SECTIONS.map((s) => {
          const active = !searching && loc.section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              className={`fd-side-item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              title={s.label}
              onClick={() => navigate({ section: s.id, folder: null })}
            >
              {active && <motion.span layoutId="fd-side-pill" className="fd-side-pill" transition={SPRING} />}
              <span className="fd-side-icon"><Glyph name={s.icon} /></span>
              <span className="fd-side-label">{s.label}</span>
            </button>
          );
        })}
        <div className="fd-side-head">Documentos</div>
        <button type="button" className="fd-side-item" title="Currículo.pdf" onClick={() => os.openApp('resume')}>
          <span className="fd-side-icon is-red"><Glyph name="pdf" /></span>
          <span className="fd-side-label">Currículo.pdf</span>
        </button>
      </nav>

      {/* ---------- conteúdo ---------- */}
      <section className="fd-main">
        <header className="fd-toolbar">
          <div className="fd-nav">
            <button type="button" className="fd-tbtn" aria-label="Voltar" title="Voltar" disabled={hist.i === 0} onClick={() => go(-1)}>
              <Glyph name="back" />
            </button>
            <button
              type="button"
              className="fd-tbtn"
              aria-label="Avançar"
              title="Avançar"
              disabled={hist.i >= hist.stack.length - 1}
              onClick={() => go(1)}
            >
              <Glyph name="forward" />
            </button>
          </div>

          <div className="fd-title" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={title + (loc.folder ?? '')}
                className="fd-title-inner"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {!searching && loc.folder ? (
                  <>
                    <button type="button" className="fd-crumb" onClick={() => navigate({ section: loc.section, folder: null })}>
                      {sectionLabel(loc.section)}
                    </button>
                    <span className="fd-crumb-sep"><Glyph name="chevron" size={12} /></span>
                    <span className="fd-title-text">{title}</span>
                  </>
                ) : (
                  <span className="fd-title-text">{title}</span>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="fd-seg" role="group" aria-label="Modo de exibição">
            {['grid', 'list'].map((v) => (
              <button
                key={v}
                type="button"
                className={`fd-seg-btn ${view === v ? 'is-on' : ''}`}
                aria-pressed={view === v}
                aria-label={v === 'grid' ? 'Ícones' : 'Lista'}
                title={v === 'grid' ? 'Ícones' : 'Lista'}
                onClick={() => setView(v)}
              >
                {view === v && <motion.span layoutId="fd-seg-pill" className="fd-seg-pill" transition={SPRING} />}
                <Glyph name={v} size={15} />
              </button>
            ))}
          </div>

          <label className="fd-search">
            <span className="fd-search-icon"><Glyph name="search" size={14} /></span>
            <input
              ref={searchRef}
              type="search"
              placeholder="Buscar"
              aria-label="Buscar arquivos"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
                setPreview(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) { e.stopPropagation(); setQuery(''); }
                if (e.key === 'ArrowDown' && items.length) {
                  e.preventDefault();
                  setSelected(items[0].id);
                  focusItem(items[0].id);
                }
              }}
            />
            <AnimatePresence>
              {query && (
                <motion.button
                  type="button"
                  className="fd-search-clear"
                  aria-label="Limpar busca"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  onClick={() => { setQuery(''); searchRef.current?.focus(); }}
                >
                  <Glyph name="clear" size={14} />
                </motion.button>
              )}
            </AnimatePresence>
          </label>
        </header>

        <div
          ref={contentRef}
          className="fd-content"
          onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.classList.contains('fd-items')) setSelected(null); }}
        >
          {items.length === 0 ? (
            <motion.div className="fd-empty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} key={'empty' + query}>
              <span className="fd-empty-icon"><Glyph name="search" size={28} /></span>
              <strong>Nenhum resultado</strong>
              <span>Nada encontrado para “{query.trim()}”.</span>
              <button type="button" className="fd-link-btn" onClick={() => setQuery('')}>Limpar busca</button>
            </motion.div>
          ) : (
            <div
              key={`${loc.section}|${loc.folder}|${view}|${searching}`}
              ref={gridRef}
              className={`fd-items is-${view}`}
              role="listbox"
              aria-label={title}
              onKeyDown={onItemsKeyDown}
            >
              {view === 'list' && (
                <div className="fd-list-head" aria-hidden="true">
                  <span>Nome</span>
                  <span className="fd-col-type">Tipo</span>
                  <span className="fd-col-info">{searching ? 'Local' : 'Info'}</span>
                </div>
              )}
              <AnimatePresence mode="popLayout">
                {items.map((item, i) => (
                  <motion.button
                    key={item.id}
                    layout="position"
                    type="button"
                    role="option"
                    aria-selected={selected === item.id}
                    data-id={item.id}
                    tabIndex={selected === item.id || (selected == null && i === 0) ? 0 : -1}
                    className={`fd-item ${selected === item.id ? 'is-selected' : ''}`}
                    title={item.name}
                    custom={i}
                    variants={itemVariants}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    onClick={() => setSelected(item.id)}
                    onFocus={() => setSelected(item.id)}
                    onDoubleClick={() => openItem(item)}
                  >
                    {view === 'grid' ? (
                      <>
                        <span className="fd-item-icon"><FileIcon kind={item.kind} size={52} /></span>
                        <span className="fd-item-name">{item.name}</span>
                      </>
                    ) : (
                      <>
                        <span className="fd-row-name">
                          <span className="fd-row-icon"><FileIcon kind={item.kind} size={20} /></span>
                          <span className="fd-row-text">{item.name}</span>
                        </span>
                        <span className="fd-col-type">{item.type}</span>
                        <span className="fd-col-info">{searching ? item.where : item.info}</span>
                      </>
                    )}
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        <footer className="fd-status">
          <span>{countLabel(items.length)}</span>
          {selectedItem && (
            <span className="fd-status-sel">
              · {selectedItem.name}
              <span className="fd-status-hint">
                {selectedItem.folder ? ' — Enter para abrir' : selectedItem.action ? ' — Enter para abrir' : ' — Espaço para visualizar'}
              </span>
            </span>
          )}
        </footer>

        {/* ---------- Visualização rápida ---------- */}
        <AnimatePresence>
          {previewItem && (
            <QuickLook
              key="ql"
              item={previewItem}
              index={previewable.findIndex((i) => i.id === previewItem.id)}
              total={previewable.length}
              onClose={closePreview}
              onStep={stepPreview}
              onOpenFolder={() => openItem(previewItem)}
            />
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

/* =========================================================
   Visualização rápida (painel animado dentro da janela)
   ========================================================= */
function QuickLook({ item, index, total, onClose, onStep, onOpenFolder }) {
  const panelRef = useRef(null);
  const [dir, setDir] = useState(0);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  function step(d) {
    setDir(d);
    onStep(d);
  }

  function onKeyDown(e) {
    e.stopPropagation();
    if (e.key === 'Tab') {
      // mantém o foco dentro do painel (é modal)
      const f = [...panelRef.current.querySelectorAll('button:not(:disabled), a[href]')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'Escape' || (e.key === ' ' && e.target === panelRef.current)) {
      e.preventDefault();
      onClose();
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && e.target === panelRef.current) {
      e.preventDefault();
      step(1);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && e.target === panelRef.current) {
      e.preventDefault();
      step(-1);
    }
  }

  return (
    <motion.div
      className="fd-ql-scrim"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={panelRef}
        className="fd-ql"
        role="dialog"
        aria-modal="true"
        aria-label={`Visualização rápida: ${item.name}`}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10, transition: { duration: 0.16 } }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      >
        <header className="fd-ql-head">
          <button type="button" className="fd-ql-close" aria-label="Fechar visualização" title="Fechar (Esc)" onClick={onClose}>
            <Glyph name="close" size={13} />
          </button>
          <span className="fd-ql-head-title">{item.name}</span>
          <div className="fd-ql-steps">
            <button type="button" className="fd-tbtn" aria-label="Item anterior" disabled={index <= 0} onClick={() => step(-1)}>
              <Glyph name="back" size={14} />
            </button>
            <span className="fd-ql-count">{index + 1} de {total}</span>
            <button type="button" className="fd-tbtn" aria-label="Próximo item" disabled={index >= total - 1} onClick={() => step(1)}>
              <Glyph name="forward" size={14} />
            </button>
          </div>
        </header>

        <div className="fd-ql-body">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.article
              key={item.id}
              className="fd-ql-doc"
              custom={dir}
              variants={docSlide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <div className="fd-ql-hero">
                <FileIcon kind={item.kind} size={48} />
                <div className="fd-ql-hero-text">
                  <span className="fd-ql-kicker">{item.type}</span>
                  <h2 className="fd-ql-title">{heading(item)}</h2>
                  {subtitle(item) && <span className="fd-ql-sub">{subtitle(item)}</span>}
                </div>
              </div>
              <PreviewBody item={item} onOpenFolder={onOpenFolder} />
            </motion.article>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

// "custom" vem do AnimatePresence, então o item que sai usa a direção atual
const docSlide = {
  enter: (d) => ({ opacity: 0, x: d * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (d) => ({ opacity: 0, x: d * -24 }),
};

function heading(item) {
  const p = item.preview;
  switch (p.type) {
    case 'experience': return p.role;
    case 'education': return p.title;
    case 'project': return p.title;
    case 'skill': return p.skill;
    case 'skillGroup': return p.group;
    case 'text': return p.title;
    case 'summary': return 'Resumo';
    case 'contact': return 'Contato';
    default: return item.name;
  }
}

function subtitle(item) {
  const p = item.preview;
  switch (p.type) {
    case 'experience': return p.company;
    case 'education': return p.school;
    case 'skill': return `Habilidades › ${p.group}`;
    case 'skillGroup': return item.info;
    case 'project': return null;
    default: return profile.name;
  }
}

const listMotion = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } },
};
const liMotion = { hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0 } };

function PreviewBody({ item, onOpenFolder }) {
  const os = useOS();
  const p = item.preview;

  switch (p.type) {
    case 'summary':
      return (
        <div className="fd-ql-prose">
          {p.paragraphs.map((t) => <p key={t}>{t}</p>)}
        </div>
      );
    case 'text':
      return <div className="fd-ql-prose"><p>{p.text}</p></div>;
    case 'contact':
      return (
        <div className="fd-ql-contact">
          <dl className="fd-ql-meta">
            <div><dt>E-mail</dt><dd>{profile.email}</dd></div>
            <div><dt>Local</dt><dd>{profile.location}</dd></div>
            <div><dt>GitHub</dt><dd>@{profile.links.githubUser}</dd></div>
          </dl>
          <div className="fd-ql-actions">
            <button type="button" className="fd-btn is-primary" onClick={() => os.openApp('mail')}>
              <Glyph name="mail" size={14} /> Enviar mensagem
            </button>
            <a className="fd-btn" href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn <Glyph name="external" size={13} />
            </a>
            <button type="button" className="fd-btn" onClick={() => os.openApp('github')}>GitHub</button>
          </div>
        </div>
      );
    case 'experience':
      return (
        <>
          <div className="fd-ql-chips">
            <span className="fd-chip"><Glyph name="calendar" size={13} /> {p.period}</span>
            {p.current && <span className="fd-chip is-green"><span className="fd-dot" /> Atual</span>}
          </div>
          <motion.ul className="fd-ql-bullets" variants={listMotion} initial="hidden" animate="show">
            {p.bullets.map((b) => <motion.li key={b} variants={liMotion}>{b}</motion.li>)}
          </motion.ul>
        </>
      );
    case 'education':
      return (
        <dl className="fd-ql-meta">
          <div><dt>Tipo</dt><dd>{p.label}</dd></div>
          <div><dt>Instituição</dt><dd>{p.school}</dd></div>
          {p.period && <div><dt>Período</dt><dd>{p.period}</dd></div>}
        </dl>
      );
    case 'skill':
      return (
        <>
          {p.related.length > 0 && (
            <>
              <h3 className="fd-ql-h3 is-first">Na mesma área</h3>
              <div className="fd-ql-tags">{p.related.map((t) => <span key={t} className="fd-tag">{t}</span>)}</div>
            </>
          )}
        </>
      );
    case 'skillGroup':
      return (
        <>
          <motion.ul className="fd-ql-bullets" variants={listMotion} initial="hidden" animate="show">
            {p.items.map((b) => <motion.li key={b} variants={liMotion}>{b}</motion.li>)}
          </motion.ul>
          <div className="fd-ql-actions">
            <button type="button" className="fd-btn is-primary" onClick={onOpenFolder}>Abrir pasta</button>
          </div>
        </>
      );
    case 'project':
      return (
        <>
          <div className="fd-ql-prose"><p>{p.description}</p></div>
          <div className="fd-ql-tags">{p.tags.map((t) => <span key={t} className="fd-tag">{t}</span>)}</div>
          {p.link && (
            <div className="fd-ql-actions">
              <a className="fd-btn is-primary" href={p.link} target="_blank" rel="noopener noreferrer">
                Ver no GitHub <Glyph name="external" size={13} />
              </a>
            </div>
          )}
        </>
      );
    default:
      return null;
  }
}

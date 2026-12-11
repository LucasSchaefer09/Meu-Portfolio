import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { profile as me } from '../data/profile.js';
import { loadGitHub, relativeTime, compact, languageBreakdown, langColor } from './github/api.js';
import './GitHub.css';

const SPRING = { type: 'spring', stiffness: 420, damping: 34 };
const SOFT = { type: 'spring', stiffness: 280, damping: 30 };

const SORTS = [
  { id: 'updated', label: 'Atualizados' },
  { id: 'stars', label: 'Estrelas' },
  { id: 'name', label: 'Nome' },
];

/* ---------- glifos (originais, traço simples) ---------- */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
function Icon({ name, size = 14 }) {
  const paths = {
    branch: (
      <>
        <circle {...P} cx="7" cy="6" r="2" />
        <circle {...P} cx="7" cy="18" r="2" />
        <circle {...P} cx="17" cy="8" r="2" />
        <path {...P} d="M7 8v8M17 10c0 4-6 3-9.2 6.6" />
      </>
    ),
    search: (
      <>
        <circle {...P} cx="11" cy="11" r="6" />
        <path {...P} d="M20 20l-4.5-4.5" />
      </>
    ),
    star: <path {...P} d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" />,
    fork: (
      <>
        <circle {...P} cx="7" cy="5.5" r="2" />
        <circle {...P} cx="17" cy="5.5" r="2" />
        <circle {...P} cx="12" cy="18.5" r="2" />
        <path {...P} d="M7 7.5v1.5a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V7.5M12 12v4.5" />
      </>
    ),
    refresh: (
      <>
        <path {...P} d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
        <path {...P} d="M19.5 4.5v4h-4" />
      </>
    ),
    external: (
      <>
        <path {...P} d="M14 4.5h5.5V10M19.5 4.5L11 13" />
        <path {...P} d="M17.5 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4" />
      </>
    ),
    close: <path {...P} d="M8 8l8 8M16 8l-8 8" />,
    clock: (
      <>
        <circle {...P} cx="12" cy="12" r="7.5" />
        <path {...P} d="M12 8v4l2.5 2" />
      </>
    ),
    pin: (
      <>
        <path {...P} d="M12 20s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
        <circle {...P} cx="12" cy="10" r="2.2" />
      </>
    ),
    wifiOff: (
      <>
        <path {...P} d="M4 4l16 16M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.6M14.5 10.5A10 10 0 0 1 19 13M2 9.5a14.5 14.5 0 0 1 4.3-2.6M10.5 5.6A14.5 14.5 0 0 1 22 9.5" />
        <circle cx="12" cy="19.5" r="1" fill="currentColor" />
      </>
    ),
    hourglass: <path {...P} d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8" />,
    alert: (
      <>
        <path {...P} d="M12 4l9 15.5H3z" />
        <path {...P} d="M12 10v4" />
        <circle cx="12" cy="16.8" r="1" fill="currentColor" />
      </>
    ),
    box: (
      <>
        <path {...P} d="M4 8l8-4 8 4v8l-8 4-8-4z" />
        <path {...P} d="M4 8l8 4 8-4M12 12v8" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="gh-icon">
      {paths[name]}
    </svg>
  );
}

/* ---------- estados ---------- */
function Skeleton() {
  return (
    <div className="gh-scroll" aria-busy="true" aria-label="Carregando dados do GitHub">
      <div className="gh-profile">
        <div className="gh-sk gh-sk-avatar" />
        <div className="gh-profile-main">
          <div className="gh-sk gh-sk-line" style={{ width: '38%', height: 18 }} />
          <div className="gh-sk gh-sk-line" style={{ width: '22%' }} />
          <div className="gh-sk gh-sk-line" style={{ width: '70%' }} />
          <div className="gh-sk gh-sk-line" style={{ width: '50%' }} />
        </div>
      </div>
      <div className="gh-section">
        <div className="gh-sk gh-sk-line" style={{ width: 120 }} />
        <div className="gh-sk gh-sk-bar" />
      </div>
      <div className="gh-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="gh-card gh-card-sk">
            <div className="gh-sk gh-sk-line" style={{ width: '55%', height: 14 }} />
            <div className="gh-sk gh-sk-line" style={{ width: '90%' }} />
            <div className="gh-sk gh-sk-line" style={{ width: '70%' }} />
            <div className="gh-sk gh-sk-line" style={{ width: '40%', marginTop: 'auto' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({ error, onRetry }) {
  const kind = error?.kind ?? 'http';
  const resetAt = error?.reset ? new Date(error.reset).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
  const copy = {
    offline: {
      icon: 'wifiOff',
      title: 'Sem conexão',
      text: 'Não consegui falar com o GitHub. Verifique sua internet e tente de novo.',
    },
    rate: {
      icon: 'hourglass',
      title: 'Muitas consultas por agora',
      text: `A API pública do GitHub limita o número de acessos por hora${resetAt ? ` — o limite renova às ${resetAt}` : ''}. Enquanto isso, você pode ver o perfil direto no site.`,
    },
    notfound: { icon: 'alert', title: 'Perfil não encontrado', text: 'O GitHub não encontrou este usuário.' },
    http: { icon: 'alert', title: 'Algo deu errado', text: error?.message || 'O GitHub respondeu com um erro inesperado.' },
  }[kind] ?? { icon: 'alert', title: 'Algo deu errado', text: 'Erro inesperado.' };

  return (
    <motion.div className="gh-state" role="alert" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SOFT}>
      <span className={`gh-state-icon is-${kind}`}><Icon name={copy.icon} size={30} /></span>
      <h2 className="gh-state-title">{copy.title}</h2>
      <p className="gh-state-text">{copy.text}</p>
      <div className="gh-state-actions">
        <button type="button" className="gh-btn is-primary" onClick={onRetry}>
          <Icon name="refresh" /> Tentar novamente
        </button>
        <a className="gh-btn" href={me.links.github} target="_blank" rel="noopener noreferrer">
          <Icon name="external" /> Abrir perfil no GitHub
        </a>
      </div>
    </motion.div>
  );
}

/* ---------- partes ---------- */
function ProfileHeader({ data }) {
  const p = data.profile;
  const stats = [
    { label: 'repositórios', value: p.public_repos },
    { label: 'seguidores', value: p.followers },
    { label: 'seguindo', value: p.following },
  ];
  return (
    <motion.section className="gh-profile" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SOFT}>
      <div className="gh-avatar-wrap">
        {p.avatar_url ? (
          <img className="gh-avatar" src={p.avatar_url} alt={`Foto de ${p.name || p.login}`} width="72" height="72" />
        ) : (
          <span className="gh-avatar is-fallback">{me.initials}</span>
        )}
      </div>
      <div className="gh-profile-main">
        <div className="gh-profile-top">
          <div className="gh-profile-names">
            <h2 className="gh-name">{p.name || p.login}</h2>
            <span className="gh-login">@{p.login}</span>
          </div>
          <a className="gh-btn is-primary gh-open" href={me.links.github} target="_blank" rel="noopener noreferrer">
            <Icon name="external" /> Abrir perfil
          </a>
        </div>
        {p.bio && <p className="gh-bio">{p.bio}</p>}
        <ul className="gh-stats" aria-label="Estatísticas do perfil">
          {stats.map((s) => (
            <li key={s.label} className="gh-stat">
              <strong>{compact(s.value)}</strong> <span>{s.label}</span>
            </li>
          ))}
          {p.location && (
            <li className="gh-stat is-loc">
              <Icon name="pin" size={13} /> <span>{p.location}</span>
            </li>
          )}
        </ul>
      </div>
    </motion.section>
  );
}

function Languages({ langs, active, onPick }) {
  if (!langs.length) return null;
  return (
    <motion.section className="gh-section" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SOFT, delay: 0.05 }}>
      <div className="gh-section-head">
        <h3 className="gh-section-title">Linguagens</h3>
        <span className="gh-section-sub">por número de repositórios</span>
      </div>
      <div className="gh-langbar" role="img" aria-label={langs.map((l) => `${l.lang ?? 'Outras'} ${Math.round(l.pct)}%`).join(', ')}>
        {langs.map((l, i) => (
          <motion.span
            key={l.lang ?? 'outras'}
            className={`gh-langseg ${active && active !== l.lang ? 'is-dim' : ''}`}
            style={{ background: l.color }}
            initial={{ width: 0 }}
            animate={{ width: `${l.pct}%` }}
            transition={{ ...SOFT, delay: 0.1 + i * 0.05 }}
          />
        ))}
      </div>
      <ul className="gh-legend">
        {langs.map((l) => {
          const on = !!l.lang && active === l.lang;
          const pickable = !!l.lang;
          return (
            <li key={l.lang ?? 'outras'}>
              <button
                type="button"
                className={`gh-legend-item ${on ? 'is-on' : ''}`}
                disabled={!pickable}
                aria-pressed={pickable ? on : undefined}
                title={pickable ? (on ? 'Remover filtro' : `Filtrar por ${l.lang}`) : undefined}
                onClick={() => onPick(on ? null : l.lang)}
              >
                <span className="gh-dot" style={{ background: l.color }} />
                <span className="gh-legend-name">{l.lang ?? 'Outras'}</span>
                <span className="gh-legend-pct">{l.pct < 1 ? '<1' : Math.round(l.pct)}%</span>
              </button>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
}

function RepoCard({ repo, index, now }) {
  return (
    <motion.a
      layout="position"
      className="gh-card"
      href={repo.html_url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${repo.name}${repo.fork ? ' (fork)' : ''} — abrir no GitHub em nova aba`}
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { ...SOFT, delay: Math.min(index * 0.03, 0.3) } }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.985 }}
      transition={SPRING}
    >
      <div className="gh-card-top">
        <span className="gh-card-icon"><Icon name={repo.fork ? 'fork' : 'box'} size={15} /></span>
        <span className="gh-card-name">{repo.name}</span>
        {repo.fork && <span className="gh-badge">fork</span>}
        {repo.archived && <span className="gh-badge is-warn">arquivado</span>}
        <span className="gh-card-ext"><Icon name="external" size={13} /></span>
      </div>
      <p className={`gh-card-desc ${repo.description ? '' : 'is-empty'}`}>{repo.description || 'Sem descrição'}</p>
      <div className="gh-card-meta">
        {repo.language && (
          <span className="gh-meta">
            <span className="gh-dot" style={{ background: langColor(repo.language) }} />
            {repo.language}
          </span>
        )}
        <span className="gh-meta" title={`${repo.stargazers_count} estrelas`}>
          <Icon name="star" size={13} /> {compact(repo.stargazers_count)}
        </span>
        <span className="gh-meta" title={`${repo.forks_count} forks`}>
          <Icon name="fork" size={13} /> {compact(repo.forks_count)}
        </span>
        <span className="gh-meta gh-meta-time" title={new Date(repo.updated_at).toLocaleString('pt-BR')}>
          {relativeTime(repo.updated_at, now)}
        </span>
      </div>
    </motion.a>
  );
}

/* ---------- app ---------- */
export default function GitHub() {
  const { notify } = useOS();
  const user = me.links.githubUser;
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('updated');
  const [lang, setLang] = useState(null);
  const ctrl = useRef(null);
  const searchRef = useRef(null);
  const dataRef = useRef(null);
  useEffect(() => {
    dataRef.current = state.data;
  }, [state.data]);

  const load = useCallback(
    async (force = false) => {
      ctrl.current?.abort();
      const ac = new AbortController();
      ctrl.current = ac;
      const hadData = !!dataRef.current;
      setState((s) => (s.data && force ? s : { status: 'loading', data: s.data, error: null }));
      if (force) setRefreshing(true);
      try {
        const data = await loadGitHub(user, { force, signal: ac.signal });
        if (ac.signal.aborted) return;
        setState({ status: 'ok', data, error: null });
        if (force && data.liveError) {
          const reset = data.liveError.reset ? new Date(data.liveError.reset).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null;
          notify({
            title: 'GitHub indisponível agora',
            body: data.liveError.kind === 'rate'
              ? `A API pública atingiu o limite${reset ? ` (libera às ${reset})` : ''}. Mostrando os dados salvos.`
              : `${data.liveError.message} Mostrando os dados salvos.`,
            icon: 'github',
          });
        } else if (force && hadData) notify({ title: 'GitHub atualizado', body: `${data.repos.length} repositórios carregados.`, icon: 'github', timeout: 3000 });
      } catch (e) {
        if (e.name === 'AbortError' || ac.signal.aborted) return;
        setState((s) => (s.data && force ? s : { status: 'error', data: null, error: e }));
        if (force && hadData) notify({ title: 'Não foi possível atualizar', body: e.message, icon: 'github' });
      } finally {
        if (!ac.signal.aborted) setRefreshing(false);
      }
    },
    [user, notify]
  );

  useEffect(() => {
    load(false);
    return () => ctrl.current?.abort();
  }, [load]);

  const data = state.data;
  const repos = useMemo(() => data?.repos ?? [], [data]);
  const langs = useMemo(() => languageBreakdown(repos), [repos]);
  const now = data?.at ? Math.max(Date.now(), data.at) : Date.now();

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    let list = repos.filter(
      (r) =>
        (!lang || r.language === lang) &&
        (!q || r.name.toLocaleLowerCase('pt-BR').includes(q) || (r.description || '').toLocaleLowerCase('pt-BR').includes(q) || (r.language || '').toLocaleLowerCase('pt-BR').includes(q))
    );
    list = [...list].sort((a, b) => {
      if (sort === 'stars') return b.stargazers_count - a.stargazers_count || new Date(b.updated_at) - new Date(a.updated_at);
      if (sort === 'name') return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
    return list;
  }, [repos, query, sort, lang]);

  function onKeyDown(e) {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    } else if (e.key === 'Escape' && document.activeElement === searchRef.current && query) {
      e.preventDefault();
      setQuery('');
    }
  }

  const ready = state.status === 'ok' && data;
  const filtered = query.trim() || lang;

  return (
    <div className="gh-root" onKeyDown={onKeyDown}>
      <header className="gh-toolbar">
        <div className="gh-tb-title">
          <span className="gh-tb-glyph"><Icon name="branch" size={16} /></span>
          <span className="gh-tb-user">{user}</span>
        </div>
        <div className="gh-tb-spacer" />
        <label className="gh-search">
          <span className="gh-search-icon"><Icon name="search" size={14} /></span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Buscar repositórios"
            aria-label="Buscar repositórios"
            value={query}
            disabled={!ready}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="gh-search-clear" aria-label="Limpar busca" onClick={() => { setQuery(''); searchRef.current?.focus(); }}>
              <Icon name="close" size={12} />
            </button>
          )}
        </label>
        <LayoutGroup id="gh-sort">
          <div className="gh-seg" role="radiogroup" aria-label="Ordenar por">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={sort === s.id}
                className={`gh-seg-btn ${sort === s.id ? 'is-on' : ''}`}
                disabled={!ready}
                onClick={() => setSort(s.id)}
              >
                {sort === s.id && <motion.span layoutId="gh-seg-pill" className="gh-seg-pill" transition={SPRING} />}
                {s.label}
              </button>
            ))}
          </div>
        </LayoutGroup>
        <button
          type="button"
          className={`gh-tbtn ${refreshing ? 'is-spin' : ''}`}
          aria-label="Atualizar dados do GitHub"
          title="Atualizar"
          disabled={state.status === 'loading' || refreshing}
          onClick={() => load(true)}
        >
          <Icon name="refresh" size={15} />
        </button>
      </header>

      {state.status === 'loading' && !data && <Skeleton />}
      {state.status === 'error' && (
        <div className="gh-scroll is-center">
          <ErrorState error={state.error} onRetry={() => load(true)} />
        </div>
      )}

      {ready && (
        <div className="gh-scroll">
          <ProfileHeader data={data} />
          <Languages langs={langs} active={lang} onPick={setLang} />

          <section className="gh-section gh-repos" aria-label="Repositórios">
            <div className="gh-section-head">
              <h3 className="gh-section-title">Repositórios</h3>
              <span className="gh-count">{filtered ? `${shown.length} de ${repos.length}` : repos.length}</span>
              <AnimatePresence>
                {lang && (
                  <motion.button
                    type="button"
                    className="gh-chip"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={SPRING}
                    onClick={() => setLang(null)}
                    aria-label={`Remover filtro ${lang}`}
                  >
                    <span className="gh-dot" style={{ background: langColor(lang) }} /> {lang} <Icon name="close" size={11} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {repos.length === 0 ? (
              <div className="gh-empty">
                <span className="gh-state-icon"><Icon name="box" size={28} /></span>
                <p className="gh-state-title">Nenhum repositório público ainda</p>
                <p className="gh-state-text">Quando houver projetos públicos no GitHub, eles aparecem aqui.</p>
              </div>
            ) : shown.length === 0 ? (
              <div className="gh-empty">
                <span className="gh-state-icon"><Icon name="search" size={28} /></span>
                <p className="gh-state-title">Nada encontrado</p>
                <p className="gh-state-text">
                  {query.trim() ? <>Nenhum repositório corresponde a “{query.trim()}”{lang ? ` em ${lang}` : ''}.</> : `Nenhum repositório em ${lang}.`}
                </p>
                <button type="button" className="gh-btn" onClick={() => { setQuery(''); setLang(null); }}>
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="gh-grid">
                <AnimatePresence mode="popLayout" initial={true}>
                  {shown.map((r, i) => (
                    <RepoCard key={r.id} repo={r} index={i} now={now} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>

          <footer className="gh-foot">
            <Icon name="clock" size={12} />
            {data.source === 'live' ? 'Dados carregados' : data.source === 'snapshot' ? 'Cópia salva' : 'Dados em cache'} {relativeTime(data.at)} · API pública do GitHub
          </footer>
        </div>
      )}
    </div>
  );
}

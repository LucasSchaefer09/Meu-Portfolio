/* Acesso à API pública do GitHub (sem autenticação).
 * A API sem login só permite 60 requisições/hora por IP (redes de empresa estouram
 * isso fácil). Por isso: cache em localStorage, pausa até o reset do limite e,
 * se nada disso servir, a cópia gerada no build (public/github.json). */

const CACHE_KEY = 'lucasos:gh';
const RATE_KEY = 'lucasos:gh-rate';
const TTL = 60 * 60 * 1000; // 1 hora
const API = 'https://api.github.com';
const SNAPSHOT_URL = `${(typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'}github.json`;

export class GitHubError extends Error {
  constructor(kind, message, extra = {}) {
    super(message);
    this.kind = kind; // 'offline' | 'rate' | 'notfound' | 'http'
    Object.assign(this, extra);
  }
}

const valid = (c, user) => c && c.user === user && c.profile && Array.isArray(c.repos);

/** Cache salvo, mesmo vencido (serve de reserva quando a API falha). */
function readCache(user) {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (valid(c, user)) return c;
  } catch {
    /* cache corrompido: ignora */
  }
  return null;
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* localStorage cheio ou bloqueado: segue sem cache */
  }
}

/** Momento (ms) em que o limite da API libera de novo, se estiver bloqueado. */
function rateBlockedUntil() {
  try {
    const t = Number(localStorage.getItem(RATE_KEY)) || 0;
    return t > Date.now() ? t : 0;
  } catch {
    return 0;
  }
}

function markRate(reset) {
  try {
    localStorage.setItem(RATE_KEY, String(reset || Date.now() + 15 * 60 * 1000));
  } catch {
    /* sem storage: só não lembra */
  }
}

async function loadSnapshot(user, signal) {
  try {
    const res = await fetch(SNAPSHOT_URL, { signal, cache: 'no-cache' });
    if (!res.ok) return null;
    const c = await res.json();
    return valid(c, user) ? c : null;
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    return null;
  }
}

async function getJSON(url, signal) {
  let res;
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/vnd.github+json' } });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new GitHubError('offline', 'Sem conexão com o GitHub.');
  }
  if (res.ok) return res.json();
  const remaining = res.headers.get('x-ratelimit-remaining');
  if (res.status === 429 || (res.status === 403 && (remaining === '0' || remaining === null))) {
    const reset = Number(res.headers.get('x-ratelimit-reset')) || 0;
    throw new GitHubError('rate', 'Limite de requisições da API atingido.', { reset: reset ? reset * 1000 : null });
  }
  if (res.status === 404) throw new GitHubError('notfound', 'Usuário não encontrado.');
  throw new GitHubError('http', `O GitHub respondeu com erro ${res.status}.`, { status: res.status });
}

/** Reduz as respostas da API ao que o app usa (cache e snapshot menores). */
export function slimGitHub(user, profile, repos, at = Date.now()) {
  return {
    user,
    at,
    profile: {
      login: profile.login,
      name: profile.name,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      followers: profile.followers,
      following: profile.following,
      public_repos: profile.public_repos,
      location: profile.location,
      html_url: profile.html_url,
    },
    repos: (Array.isArray(repos) ? repos : []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      language: r.language,
      stargazers_count: r.stargazers_count,
      forks_count: r.forks_count,
      fork: r.fork,
      archived: r.archived,
      html_url: r.html_url,
      updated_at: r.pushed_at && r.pushed_at > r.updated_at ? r.pushed_at : r.updated_at,
    })),
  };
}

/**
 * Retorna { profile, repos, at, source, fromCache, liveError? }.
 * source: 'live' (API agora) | 'cache' (salvo no navegador) | 'snapshot' (cópia do build).
 * force=true tenta a API mesmo com cache novo. Só lança erro se não houver nenhuma reserva.
 */
export async function loadGitHub(user, { force = false, signal } = {}) {
  const cached = readCache(user);
  if (!force && cached && Date.now() - cached.at < TTL) return { ...cached, source: 'cache', fromCache: true };

  let liveError = null;
  const blocked = rateBlockedUntil();
  if (blocked) {
    liveError = new GitHubError('rate', 'Limite de requisições da API atingido.', { reset: blocked });
  } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    liveError = new GitHubError('offline', 'Você parece estar sem internet.');
  } else {
    try {
      const u = encodeURIComponent(user);
      const [profile, repos] = await Promise.all([
        getJSON(`${API}/users/${u}`, signal),
        getJSON(`${API}/users/${u}/repos?per_page=100&sort=updated`, signal),
      ]);
      const slim = slimGitHub(user, profile, repos);
      writeCache(slim);
      return { ...slim, source: 'live', fromCache: false };
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      if (e.kind === 'rate') markRate(e.reset);
      liveError = e;
    }
  }

  // reserva: o que for mais recente entre cache do navegador e snapshot do build
  const snap = await loadSnapshot(user, signal);
  const best = [cached && { ...cached, source: 'cache' }, snap && { ...snap, source: 'snapshot' }]
    .filter(Boolean)
    .sort((a, b) => b.at - a.at)[0];
  if (best) return { ...best, fromCache: true, liveError };
  throw liveError;
}

/* ---------- formatação ---------- */

const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
const UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

export function relativeTime(date, now = Date.now()) {
  const t = new Date(date).getTime();
  if (!Number.isFinite(t)) return '';
  const diff = (t - now) / 1000;
  for (const [unit, secs] of UNITS) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return 'agora mesmo';
}

const nf = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
export const compact = (n) => nf.format(n ?? 0);

/* Cores das linguagens: só variáveis do tema (funcionam no claro e no escuro). */
const LANG_COLORS = {
  JavaScript: 'var(--yellow)',
  TypeScript: 'var(--teal)',
  HTML: 'var(--orange)',
  CSS: 'var(--purple)',
  SCSS: 'var(--purple)',
  Python: 'var(--green)',
  Shell: 'var(--green)',
  PowerShell: 'var(--teal)',
  Java: 'var(--red)',
  'C#': 'var(--green)',
  PHP: 'var(--purple)',
  Vue: 'var(--green)',
};
const FALLBACK = ['var(--red)', 'var(--teal)', 'var(--purple)', 'var(--orange)', 'var(--green)', 'var(--yellow)'];

export function langColor(lang) {
  if (!lang) return 'var(--text-3)';
  if (LANG_COLORS[lang]) return LANG_COLORS[lang];
  let h = 0;
  for (const ch of lang) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK[h % FALLBACK.length];
}

/** Agrega repo.language → [{ lang, count, pct, color }] (top 5 + "Outras"). */
export function languageBreakdown(repos) {
  const counts = new Map();
  for (const r of repos) if (r.language) counts.set(r.language, (counts.get(r.language) || 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (!total) return [];
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5).reduce((a, [, c]) => a + c, 0);
  const out = top.map(([lang, count]) => ({ lang, count, pct: (count / total) * 100, color: langColor(lang) }));
  if (rest) out.push({ lang: null, count: rest, pct: (rest / total) * 100, color: 'var(--text-3)' });
  return out;
}

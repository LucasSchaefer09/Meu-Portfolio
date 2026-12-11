/* Gera public/github.json com perfil e repositórios do GitHub, no build.
 * O app usa esse arquivo quando a API pública estoura o limite (60/h por IP).
 * Use GITHUB_TOKEN para ter limite maior. Se falhar, mantém o arquivo anterior
 * e não quebra o build. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slimGitHub } from '../src/apps/github/api.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const profileSrc = fs.readFileSync(`${root}src/data/profile.js`, 'utf8');
const user = profileSrc.match(/githubUser:\s*'([^']+)'/)?.[1];
const out = `${root}public/github.json`;

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'lucasos-build' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(url) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`${res.status} em ${url}`);
  return res.json();
}

try {
  if (!user) throw new Error('githubUser não encontrado em profile.js');
  const u = encodeURIComponent(user);
  const [profile, repos] = await Promise.all([
    get(`https://api.github.com/users/${u}`),
    get(`https://api.github.com/users/${u}/repos?per_page=100&sort=updated`),
  ]);
  fs.writeFileSync(out, JSON.stringify(slimGitHub(user, profile, repos)));
  console.log(`github.json: ${repos.length} repositórios salvos.`);
} catch (e) {
  console.warn(`github.json não atualizado (${e.message}). ${fs.existsSync(out) ? 'Mantendo a cópia anterior.' : 'Sem cópia: o app depende da API.'}`);
}

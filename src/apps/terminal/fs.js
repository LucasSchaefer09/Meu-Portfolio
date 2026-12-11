import { profile } from '../../data/profile.js';

/*
  Sistema de arquivos de mentira do Terminal, gerado a partir de profile.js.
  Diretório "home" = /home/lucas (exibido como ~). cwd é um array de segmentos relativo ao home.
*/

export const HOME = '/home/lucas';

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const file = (lines, extra = {}) => ({ type: 'file', lines, ...extra });
const dir = (children) => ({ type: 'dir', children });

function buildTree() {
  const experiencia = {};
  for (const job of profile.experience) {
    experiencia[`${slug(job.company)}.txt`] = file([
      `${job.role} — ${job.company}`,
      `Período: ${job.period}`,
      '',
      ...job.bullets.map((b) => `• ${b}`),
    ]);
  }

  const formacao = {};
  for (const ed of profile.education) {
    const short = ed.title.match(/\(([^)]+)\)/)?.[1] ?? ed.title;
    formacao[`${slug(short)}-${slug(ed.school)}.txt`] = file([ed.title, `${ed.school} · ${ed.period}`]);
  }
  for (const c of profile.courses) {
    formacao[`${slug(c.school.split(' ')[0])}-${slug(c.title)}.txt`] = file([`Curso: ${c.title}`, `Instituição: ${c.school}`]);
  }

  const projetos = {};
  for (const p of profile.projects) {
    projetos[`${slug(p.title)}.md`] = file([
      `# ${p.title}`,
      '',
      p.description,
      '',
      `Tags: ${p.tags.join(', ')}`,
      ...(p.link ? [`Link: ${p.link}`] : []),
    ]);
  }

  return dir({
    'sobre.txt': file([`${profile.name} — ${profile.role}`, profile.headline, profile.location, '', ...profile.summary.flatMap((p, i) => (i ? ['', p] : [p]))]),
    'contato.txt': file([
      `E-mail:   ${profile.email}`,
      `GitHub:   ${profile.links.github}`,
      `LinkedIn: ${profile.links.linkedin}`,
    ]),
    'curriculo.pdf': file(null, { binary: true, open: 'resume' }),
    experiencia: dir(experiencia),
    formacao: dir(formacao),
    projetos: dir(projetos),
  });
}

export const TREE = buildTree();

/** Resolve um caminho (relativo ao cwd) em segmentos a partir do home. null = fora do home/inválido. */
export function resolvePath(cwd, input = '') {
  let p = input.trim();
  let segs;
  if (!p || p === '~') return [];
  if (p.startsWith('~/')) { segs = []; p = p.slice(2); }
  else if (p === HOME || p.startsWith(HOME + '/')) { segs = []; p = p.slice(HOME.length + 1); }
  else if (p.startsWith('/')) return null;
  else segs = [...cwd];
  for (const part of p.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') { if (!segs.length) return null; segs.pop(); }
    else segs.push(part);
  }
  return segs;
}

export function getNode(segs) {
  if (!segs) return null;
  let node = TREE;
  for (const s of segs) {
    if (node.type !== 'dir' || !node.children[s]) return null;
    node = node.children[s];
  }
  return node;
}

export const displayPath = (segs) => (segs.length ? `~/${segs.join('/')}` : '~');
export const absPath = (segs) => (segs.length ? `${HOME}/${segs.join('/')}` : HOME);

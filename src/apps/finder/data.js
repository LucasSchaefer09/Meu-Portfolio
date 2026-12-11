import { profile } from '../../data/profile.js';

/*
  "Sistema de arquivos" virtual do app Arquivos, montado a partir de profile.js.
  Item: { id, name, kind: 'folder'|'doc'|'pdf', type, info, preview, children?, action? }
*/

export const SECTIONS = [
  { id: 'about', label: 'Sobre mim', icon: 'person' },
  { id: 'experience', label: 'Experiência', icon: 'briefcase' },
  { id: 'education', label: 'Formação', icon: 'cap' },
  { id: 'skills', label: 'Habilidades', icon: 'spark' },
  { id: 'projects', label: 'Projetos', icon: 'box' },
];

export const SECTION_IDS = SECTIONS.map((s) => s.id);

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// "Tecnólogo em ... (ADS)" -> "ADS"
const shortTitle = (t) => t.match(/\(([^)]+)\)/)?.[1] ?? t;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function build() {
  const about = [
    {
      id: 'about/resumo',
      name: 'Resumo.txt',
      kind: 'doc',
      type: 'Documento de texto',
      info: plural(profile.summary.length, 'parágrafo', 'parágrafos'),
      preview: { type: 'summary', paragraphs: profile.summary },
    },
    {
      id: 'about/objetivo',
      name: 'Objetivo profissional.txt',
      kind: 'doc',
      type: 'Documento de texto',
      info: profile.role,
      preview: { type: 'text', title: 'Objetivo profissional', text: profile.objective },
    },
    {
      id: 'about/contato',
      name: 'Contato.txt',
      kind: 'doc',
      type: 'Documento de texto',
      info: profile.email,
      preview: { type: 'contact' },
    },
    {
      id: 'about/curriculo',
      name: 'Currículo.pdf',
      kind: 'pdf',
      type: 'Documento PDF',
      info: profile.name,
      action: 'resume',
      preview: { type: 'resume' },
    },
  ];

  const experience = profile.experience.map((e) => ({
    id: `experience/${slug(e.company + '-' + e.role)}`,
    name: `${e.role} — ${e.company}.txt`,
    kind: 'doc',
    type: 'Experiência',
    info: e.period,
    preview: { type: 'experience', ...e },
  }));

  const education = [
    ...profile.education.map((e) => ({
      id: `education/${slug(e.title)}`,
      name: `${shortTitle(e.title)} — ${e.school}.txt`,
      kind: 'doc',
      type: 'Graduação',
      info: e.period,
      preview: { type: 'education', title: e.title, school: e.school, period: e.period, label: 'Graduação' },
    })),
    ...profile.courses.map((c) => ({
      id: `education/${slug(c.title)}`,
      name: `${c.title} — ${c.school.split(' ')[0]}.txt`,
      kind: 'doc',
      type: 'Curso',
      info: c.school,
      preview: { type: 'education', title: c.title, school: c.school, label: 'Curso' },
    })),
  ];

  const skills = profile.skills.map((g) => {
    const gid = `skills/${slug(g.group)}`;
    return {
      id: gid,
      name: g.group,
      kind: 'folder',
      type: 'Pasta',
      info: plural(g.items.length, 'item', 'itens'),
      folder: true,
      preview: { type: 'skillGroup', group: g.group, items: g.items },
      children: g.items.map((s) => ({
        id: `${gid}/${slug(s)}`,
        name: `${s}.txt`,
        kind: 'doc',
        type: 'Habilidade',
        info: g.group,
        preview: { type: 'skill', skill: s, group: g.group, related: g.items.filter((x) => x !== s) },
      })),
    };
  });

  const projects = profile.projects.map((p) => ({
    id: `projects/${slug(p.title)}`,
    name: p.title,
    kind: 'doc',
    type: 'Projeto',
    info: p.tags.slice(0, 2).join(', '),
    preview: { type: 'project', ...p },
  }));

  return { about, experience, education, skills, projects };
}

export const TREE = build();

export function sectionLabel(id) {
  return SECTIONS.find((s) => s.id === id)?.label ?? '';
}

// itens de um local { section, folder }
export function itemsAt(loc) {
  const list = TREE[loc.section] ?? [];
  if (!loc.folder) return list;
  return list.find((i) => i.id === loc.folder)?.children ?? [];
}

export function folderName(loc) {
  if (!loc.folder) return null;
  return (TREE[loc.section] ?? []).find((i) => i.id === loc.folder)?.name ?? null;
}

// todos os itens (inclui conteúdo das pastas), com o caminho onde estão
export const ALL_ITEMS = SECTIONS.flatMap((s) =>
  TREE[s.id].flatMap((item) => [
    { ...item, where: s.label },
    ...(item.children ?? []).map((c) => ({ ...c, where: `${s.label} › ${item.name}` })),
  ])
);

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function search(query) {
  const q = norm(query.trim());
  if (!q) return [];
  return ALL_ITEMS.filter((i) => {
    const p = i.preview ?? {};
    const hay = [i.name, i.type, i.info, p.description, p.tags?.join(' '), p.bullets?.join(' '), p.school, p.title, p.text, p.group]
      .filter(Boolean)
      .join(' ');
    return norm(hay).includes(q);
  });
}

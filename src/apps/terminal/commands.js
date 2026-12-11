// Metadados dos comandos do Terminal (ordem = ordem do "help").
export const COMMANDS = [
  ['help', 'lista os comandos disponíveis'],
  ['whoami', 'quem está do outro lado da tela'],
  ['sobre', 'resumo profissional'],
  ['skills', 'competências técnicas'],
  ['experiencia', 'experiência profissional'],
  ['formacao', 'formação acadêmica'],
  ['cursos', 'cursos complementares'],
  ['projetos', 'projetos'],
  ['contato', 'e-mail, GitHub e LinkedIn'],
  ['chat', 'pergunte ao assistente — chat <pergunta>'],
  ['neofetch', 'informações do sistema'],
  ['open', 'abre um app — open <app>'],
  ['ls', 'lista arquivos — ls [dir]'],
  ['cd', 'muda de diretório — cd <dir>'],
  ['pwd', 'mostra o diretório atual'],
  ['cat', 'mostra um arquivo — cat <arquivo>'],
  ['echo', 'repete o texto — echo <texto>'],
  ['date', 'data e hora atuais'],
  ['uptime', 'há quanto tempo o sistema está ligado'],
  ['history', 'comandos digitados'],
  ['ping', 'testa a conexão — ping <host>'],
  ['theme', 'muda o tema — theme dark|light'],
  ['wallpaper', 'muda o papel de parede — wallpaper <id>'],
  ['clear', 'limpa a tela (Ctrl+L)'],
  ['sudo', 'superpoderes (ou não)'],
  ['exit', 'fecha o terminal'],
];

export const COMMAND_NAMES = COMMANDS.map(([c]) => c);

export const OPENABLE = ['finder', 'about', 'messages', 'terminal', 'resume', 'github', 'mail', 'monitor', 'notes', 'calculator', 'settings'];

// distância de edição simples, para sugerir "você quis dizer…"
export function closest(word, list) {
  let best = null;
  let bestD = 3;
  for (const cand of list) {
    const a = word, b = cand;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    const d = dp[a.length][b.length];
    if (d < bestD) { bestD = d; best = cand; }
  }
  return best;
}

export function commonPrefix(list) {
  if (!list.length) return '';
  let p = list[0];
  for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1);
  return p;
}

export function fakeIp(host) {
  if (host === 'localhost' || host === 'lucasos' || host === 'lucasos.local') return '127.0.0.1';
  let h = 0;
  for (const ch of host) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${(h % 200) + 20}.${(h >>> 8) % 256}.${(h >>> 16) % 256}.${((h >>> 24) % 254) + 1}`;
}

export function formatDuration(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts = [];
  if (h) parts.push(`${h} h`);
  if (m || h) parts.push(`${m} min`);
  parts.push(`${sec} s`);
  return parts.join(' ');
}

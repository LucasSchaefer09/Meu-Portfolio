/* =========================================================
   Assistente automático do Lucas (sem IA e sem servidor).
   Fatos sobre o Lucas vêm SOMENTE de src/data/profile.js; o que
   não está lá recebe resposta honesta ("não está no currículo").
   Conversa casual (oi, tudo bem, kkk, elogios, reações…) tem
   respostas variadas e o bot lembra do contexto: "sim" aceita a
   última oferta, "e você?" responde como ele está, "e Linux?"
   continua uma pergunta de habilidade etc.
   Usado pelo app Mensagens e pelo comando `chat` do Terminal.

   reply(texto, { history }) → {
     text: string,                 // parágrafos separados por \n
     list?: string[],              // itens em lista
     after?: string,               // frase exibida depois da lista
     actions?: [{ label, app?, params?, href? }],
     suggestions?: string[],       // sugestões de próximas perguntas
     offer?: string,               // intenção que um "sim" aceita
     followUp?: object,            // segunda resposta (duas perguntas numa mensagem)
     intent: string,
   }
   history: mensagens anteriores [{ from: 'me'|'bot', text, intent, offer }]
   ========================================================= */
import { profile } from '../../data/profile.js';

export const BOT_NAME = 'Assistente do Lucas';

/* =================== texto =================== */
// abreviações e gírias → forma "por extenso" (aplicado palavra a palavra)
const SLANG = {
  vc: 'voce', vcs: 'voces', voc: 'voce', vce: 'voce', ce: 'voce', oce: 'voce', tu: 'voce',
  tb: 'tambem', tbm: 'tambem', tmb: 'tambem',
  pq: 'por que', pk: 'por que', porq: 'por que', porque: 'por que',
  q: 'que', oq: 'o que', oque: 'o que', qq: 'qualquer', qm: 'quem',
  td: 'tudo', tds: 'todos', blz: 'beleza', bls: 'beleza', blza: 'beleza', bele: 'beleza',
  msm: 'mesmo', cmg: 'comigo', ctg: 'contigo', cm: 'com',
  n: 'nao', naum: 'nao', nn: 'nao', ss: 'sim', aham: 'sim', uhum: 'sim',
  hj: 'hoje', agr: 'agora', dps: 'depois',
  mt: 'muito', mto: 'muito', mtt: 'muito', mta: 'muita', mts: 'muitos', mtos: 'muitos',
  obg: 'obrigado', obgd: 'obrigado', obgda: 'obrigada', brigadao: 'obrigado', obrigadao: 'obrigado',
  vlw: 'valeu', flw: 'falou', flws: 'falou',
  pfv: 'por favor', pfvr: 'por favor', pls: 'por favor', plz: 'por favor',
  kd: 'cade', eh: 'e', tou: 'to',
  qnd: 'quando', qdo: 'quando', qto: 'quanto', qnt: 'quanto', qts: 'quantos', qnts: 'quantos',
  nd: 'nada', ngm: 'ninguem', sla: 'sei la', mds: 'meu deus', pdc: 'pode crer',
  tmj: 'tamo junto', tlgd: 'ta ligado', fzr: 'fazer', fz: 'faz', vdd: 'verdade',
  bjs: 'beijos', abs: 'abraco', abc: 'abraco',
  infos: 'informacoes', info: 'informacoes', exp: 'experiencia', xp: 'experiencia',
  wpp: 'whatsapp', whats: 'whatsapp', zap: 'whatsapp', zapzap: 'whatsapp', insta: 'instagram',
  net: 'internet', pc: 'computador', note: 'notebook', cel: 'celular',
  okay: 'ok', okk: 'ok', bd: 'bom dia', bt: 'boa tarde', bn: 'boa noite',
  facul: 'faculdade', facu: 'faculdade', fac: 'faculdade',
  trampo: 'trabalho', trampa: 'trabalha', trampar: 'trabalhar', trampando: 'trabalhando',
  dboa: 'de boa', deboa: 'de boa', tendi: 'entendi', dahora: 'daora', dhr: 'daora',
  inte: 'tchau', xau: 'tchau', tchauzinho: 'tchau', bye: 'tchau',
  slk: 'nossa', nmrl: 'serio', pprt: 'serio', oxe: 'nossa', oxi: 'nossa', afs: 'aff',
  sqn: 'so que nao', cv: 'curriculo', curriculum: 'curriculo', mano: '',
  presencialmente: 'presencial', remotamente: 'remoto', aq: 'aqui', aki: 'aqui',
  d: 'de', gnt: 'a gente', trabaia: 'trabalha', trabalia: 'trabalha', trabaio: 'trabalho', ondi: 'onde',
  habilidadis: 'habilidades', abilidades: 'habilidades', habilidads: 'habilidades', habilidade_: 'habilidade',
  curriculu: 'curriculo', curiculo: 'curriculo', curiculu: 'curriculo', curriculum_: 'curriculo',
  formasao: 'formacao', formacao_: 'formacao', esperiencia: 'experiencia', experiensia: 'experiencia', experiencia_: 'experiencia',
  estudo: 'estudou', linkedn: 'linkedin', linkdin: 'linkedin', linkedim: 'linkedin', pretencao: 'pretensao', pretenssao: 'pretensao',
  manutenssao: 'manutencao', manutencao_: 'manutencao', cyberseguranca: 'ciberseguranca', ciberseguransa: 'ciberseguranca',
  fone: 'telefone', contatado: 'contato', contatalo: 'contato', gmail: 'email', otima: 'otimo', maravilhosa: 'otimo', maravilhoso: 'otimo',
  cansadinha: 'cansado', cansadinho: 'cansado', cansada: 'cansado', dboas: 'de boa', boas_: 'boas', dale: 'bora', pa: 'ai', ae: 'ai',
};

export const norm = (s) => {
  let t = String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9#+.\s]/g, ' ')
    .replace(/(?<![a-z0-9])\.+|\.+(?![a-z0-9])/g, ' ') // pontos soltos ("...", fim de frase)
    .replace(/\s+/g, ' ')
    .trim();
  t = t
    .split(' ')
    .map((w) => {
      const short = w.replace(/(.)\1{2,}$/, '$1'); // "vcccc" → "vc", "simmm" → "sim"
      if (SLANG[w] !== undefined) return SLANG[w];
      if (SLANG[short] !== undefined) return SLANG[short];
      // "oii", "simm", "tchauu", "obrigadoo": letra final dobrada
      const one = w.replace(/([a-z])\1$/, '$1');
      if (one !== w && !/^k+$/.test(w) && (SLANG[one] !== undefined || vocab().has(one)) && !vocab().has(w)) return SLANG[one] ?? one;
      return short;
    })
    .join(' ')
    // letras esticadas: "oiiiii" → "oi", "tchauuu" → "tchau" (não mexe em kkk)
    .replace(/\b(?!k+\b)([a-z]*?)([a-z])\2{2,}([a-z]*)\b/g, '$1$2$3')
    .replace(/\s+/g, ' ')
    .trim();
  if (t === 's') t = 'sim';
  return t;
};

let VOCAB = null;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set();
  const add = (list) => list.forEach((k) => String(k).split(' ').forEach((w) => VOCAB.add(w)));
  INTENTS.forEach((it) => add(it.kw));
  [YES, NO, MORE, AGAIN, CLOSING, CLARIFY, FINE, BAD, REACTION_WORDS, Object.keys(SKILL_ALIASES), Object.keys(NOT_LISTED)].forEach(add);
  return VOCAB;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\#]/g, '\\$&');
const reCache = new Map();
// procura a palavra/expressão inteira no texto normalizado
const has = (t, kw) => {
  let re = reCache.get(kw);
  if (!re) reCache.set(kw, (re = new RegExp(`(^| )${esc(kw)}( |$)`)));
  return re.test(t);
};
const hasAny = (t, kws) => kws.some((k) => has(t, k));

const LAUGH_WORD = /^(k{2,}[a-z]*|(ha){2,}h?|(he){2,}|(hu){2,}|(rs){2,}|(ks){2,}[a-z]*|(js){2,}|lol|lmao|rofl|kakaka\w*|hahah\w*|ahaha\w*|asuhas\w*|huashu\w*|kssk\w*)$/;
const OFFENSIVE_EMOJI = /🖕|💩|🤮|🤬|😡/u;

const first = profile.name.split(' ')[0];
const job = profile.experience[0];
const since = job.period.split(' ')[0]; // "set/2025"
const lowerFirst = (s) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const edu = profile.education[0];
const linkedinUser = profile.links.linkedin.split('/in/')[1];
const coursesText = profile.courses.map((c) => c.title).join(' e ');
const devItems = profile.skills.find((g) => g.group === 'Desenvolvimento')?.items ?? [];
const siteProject = profile.projects[0];

/* =================== variação =================== */
// escolhe uma frase diferente da última usada com a mesma chave
const lastPick = new Map();
function pick(key, options) {
  if (!Array.isArray(options)) return options;
  if (options.length === 1) return options[0];
  const prev = lastPick.get(key);
  const pool = options.filter((_, i) => i !== prev);
  const choice = pool[Math.floor(Math.random() * pool.length)];
  lastPick.set(key, options.indexOf(choice));
  return choice;
}

const SEND_HINT = `envie esta conversa para o ${first} pelo botão “Enviar conversa” no topo`;

/* =================== sugestões =================== */
// pergunta sugerida → intenção que ela dispara (para não sugerir o que já foi respondido)
const POOL = [
  ['Onde o Lucas trabalha?', 'experience'],
  ['Qual a formação dele?', 'education'],
  ['Quais as habilidades?', 'skills'],
  ['Como falar com ele?', 'contact'],
  ['Tem currículo?', 'resume'],
  ['Quais projetos ele fez?', 'projects'],
  ['Está aberto a vagas?', 'hiring'],
  ['Por que contratar o Lucas?', 'whyhire'],
  ['Sabe MikroTik?', 'skill-known'],
  ['Tem certificações?', 'courses'],
  ['Como esse site foi feito?', 'site'],
  ['Conta uma piada', 'joke'],
  ['O que você sabe fazer?', 'help'],
];
const POOL_INTENT = Object.fromEntries(POOL);

export const DEFAULT_SUGGESTIONS = ['Onde o Lucas trabalha?', 'Qual a formação dele?', 'Quais as habilidades?', 'Como falar com ele?'];

function suggest(ctx, preferred = [], n = 3) {
  const out = [];
  const ok = (q) => !out.includes(q) && !ctx.seen.has(POOL_INTENT[q] ?? q) && !ctx.asked.has(norm(q));
  for (const q of preferred) if (out.length < n && ok(q)) out.push(q);
  for (const [q] of POOL) if (out.length < n && ok(q)) out.push(q);
  if (out.length === 0) return ['Como falar com ele?'];
  return out;
}

/* =================== habilidades =================== */
const MAINT = 'Manutenção e reparo de computadores';
const WIN = 'Instalação e configuração do Windows';
const NET = 'Diagnóstico de conectividade';
const SUP = 'Atendimento a usuários e colaboradores';
const SEC = 'Fundamentos de segurança de redes';
// termo → item do profile.skills
const SKILL_ALIASES = {
  mikrotik: 'Switches MikroTik', 'switch mikrotik': 'Switches MikroTik', 'switches mikrotik': 'Switches MikroTik', switch: 'Switches MikroTik', switches: 'Switches MikroTik', routeros: 'Switches MikroTik', winbox: 'Switches MikroTik',
  unifi: 'UniFi', ubiquiti: 'UniFi', 'access point': 'UniFi', 'access points': 'UniFi',
  windows: WIN, 'windows 10': WIN, 'windows 11': WIN, formatar: WIN, formata: WIN, formatacao: WIN, 'instalar windows': WIN, 'instala windows': WIN,
  impressora: 'Impressoras e periféricos', impressoras: 'Impressoras e periféricos', periferico: 'Impressoras e periféricos', perifericos: 'Impressoras e periféricos',
  hardware: MAINT, manutencao: MAINT, reparo: MAINT, conserta: MAINT, consertar: MAINT, montar: MAINT, monta: MAINT, montagem: MAINT, 'troca peca': MAINT, 'trocar peca': MAINT, pecas: MAINT, ssd: MAINT, ram: MAINT, 'memoria ram': MAINT, memoria: MAINT, upgrade: MAINT, 'pasta termica': MAINT, notebook: MAINT, notebooks: MAINT, computador: MAINT, computadores: MAINT, 'troca de tela': MAINT, 'manutencao preventiva': MAINT,
  rede: NET, redes: NET, conectividade: NET, wifi: NET, 'wi fi': NET, 'redes cabeadas': NET, infraestrutura: NET,
  troubleshooting: 'Diagnóstico e troubleshooting', diagnostico: 'Diagnóstico e troubleshooting', 'resolver problemas': 'Diagnóstico e troubleshooting',
  seguranca: SEC, 'seguranca de rede': SEC, 'seguranca de redes': SEC, 'seguranca da informacao': SEC, ciberseguranca: SEC, cybersecurity: SEC, 'seguranca cibernetica': SEC,
  suporte: SUP, 'suporte tecnico': SUP, helpdesk: SUP, 'help desk': SUP, 'service desk': SUP, atendimento: SUP, 'atendimento ao usuario': SUP, 'atendimento ao publico': SUP,
  html: 'HTML5', html5: 'HTML5', css: 'CSS3', css3: 'CSS3', javascript: 'JavaScript', js: 'JavaScript', react: 'React', reactjs: 'React', 'react js': 'React', git: 'Git', github: 'GitHub',
  programar: 'JavaScript', programacao: 'JavaScript', 'front end': 'JavaScript', frontend: 'JavaScript',
};
const ALIAS_KEYS = Object.keys(SKILL_ALIASES).sort((a, b) => b.length - a.length);

// o que NÃO está no currículo (termo → nome). Expressões específicas ganham das genéricas:
// "windows server" não pode virar "windows", "switch cisco" não pode virar "switch".
const NOT_LISTED = {
  'windows server': 'Windows Server', 'servidor windows': 'Windows Server', 'active directory': 'Active Directory', ad: 'Active Directory', gpo: 'GPO', 'group policy': 'GPO',
  'switch cisco': 'switch Cisco', 'switches cisco': 'switch Cisco', 'layer 3': 'switch layer 3', 'camada 3': 'switch layer 3', 'cisco ios': 'Cisco IOS',
  'suporte remoto': 'suporte remoto', anydesk: 'AnyDesk', teamviewer: 'TeamViewer', 'acesso remoto': 'acesso remoto',
  'wifi mesh': 'Wi-Fi mesh', mesh: 'Wi-Fi mesh', 'impressora zebra': 'impressora Zebra', zebra: 'impressora Zebra', 'impressora termica': 'impressora térmica',
  'site survey': 'site survey', exchange: 'Exchange', intune: 'Intune', 'office 365': 'Office 365', 'microsoft 365': 'Microsoft 365', 'pacote office': 'pacote Office', 'microsoft office': 'pacote Office', word: 'Word', powerpoint: 'PowerPoint',
  linux: 'Linux', ubuntu: 'Linux (Ubuntu)', debian: 'Linux (Debian)', kali: 'Kali Linux', 'kali linux': 'Kali Linux', macos: 'macOS', mac: 'macOS', android: 'Android', ios: 'iOS',
  python: 'Python', java: 'Java', 'c#': 'C#', 'c++': 'C++', php: 'PHP', sql: 'SQL', mysql: 'MySQL', postgres: 'PostgreSQL', postgresql: 'PostgreSQL', 'banco de dados': 'banco de dados', mongodb: 'MongoDB',
  node: 'Node.js', 'node.js': 'Node.js', nodejs: 'Node.js', typescript: 'TypeScript', angular: 'Angular', vue: 'Vue', 'next.js': 'Next.js', nextjs: 'Next.js', golang: 'Go', 'linguagem go': 'Go', kotlin: 'Kotlin', swift: 'Swift', rust: 'Rust', flutter: 'Flutter', 'back end': 'back-end', backend: 'back-end', delphi: 'Delphi',
  aws: 'AWS', azure: 'Azure', 'google cloud': 'Google Cloud', cloud: 'cloud', nuvem: 'nuvem', docker: 'Docker', kubernetes: 'Kubernetes', terraform: 'Terraform', ansible: 'Ansible', devops: 'DevOps',
  vmware: 'VMware', proxmox: 'Proxmox', 'hyper v': 'Hyper-V', virtualizacao: 'virtualização', 'maquina virtual': 'máquinas virtuais', 'maquinas virtuais': 'máquinas virtuais',
  powershell: 'PowerShell', bash: 'Bash', 'shell script': 'shell script', excel: 'Excel', 'power bi': 'Power BI',
  fortinet: 'Fortinet', fortigate: 'FortiGate', pfsense: 'pfSense', firewall: 'firewall', vpn: 'VPN', zabbix: 'Zabbix', grafana: 'Grafana', nagios: 'Nagios',
  vlan: 'VLAN', vlans: 'VLAN', dhcp: 'DHCP', dns: 'DNS', gateway: 'gateway', subnetting: 'sub-redes', 'sub rede': 'sub-redes', 'sub redes': 'sub-redes', 'modelo osi': 'modelo OSI', osi: 'modelo OSI', 'tcp ip': 'TCP/IP', tcp: 'TCP/IP', ospf: 'OSPF', bgp: 'BGP', roteamento: 'roteamento', nat: 'NAT', ipv6: 'IPv6',
  roteador: 'configuração de roteadores', roteadores: 'configuração de roteadores', cabeamento: 'cabeamento', 'cabeamento estruturado': 'cabeamento estruturado', crimpar: 'crimpagem de cabos', crimpagem: 'crimpagem de cabos', 'patch panel': 'patch panel', 'fibra optica': 'fibra óptica', fibra: 'fibra óptica',
  backup: 'backup', backups: 'backup', restauracao: 'restauração de dados', 'recuperacao de dados': 'recuperação de dados', raid: 'RAID', storage: 'storage',
  glpi: 'GLPI', chamados: 'sistema de chamados', 'abertura de chamados': 'sistema de chamados', 'abrir chamado': 'sistema de chamados', ticket: 'sistema de chamados', tickets: 'sistema de chamados', itsm: 'ITSM', jira: 'Jira',
  pentest: 'pentest', pentester: 'pentest', wireshark: 'Wireshark', nmap: 'Nmap', siem: 'SIEM',
  voip: 'VoIP', pabx: 'PABX', telefonia: 'telefonia', 'telefonia ip': 'telefonia IP', cftv: 'CFTV', cameras: 'câmeras/CFTV', 'cameras de seguranca': 'câmeras/CFTV', camera: 'câmeras/CFTV',
  'redes sociais': 'redes sociais', 'rede social': 'redes sociais', 'react native': 'React Native', 'seguranca ofensiva': 'segurança ofensiva',
  'seguranca da informacao': 'segurança da informação como área de atuação', 'atendimento remoto': 'atendimento remoto', 'atendimento online': 'atendimento online', 'suporte online': 'suporte online',
  'impressora 3d': 'impressora 3D', wordpress: 'WordPress', 'redes de provedor': 'redes de provedor', provedor: 'redes de provedor', 'grande porte': 'redes de grande porte', 'wifi corporativo': 'Wi-Fi corporativo',
  'machine learning': 'machine learning', sap: 'SAP', erp: 'ERP', servidor: 'servidores', servidores: 'servidores', datacenter: 'datacenter',
};
const NOT_LISTED_KEYS = Object.keys(NOT_LISTED).sort((a, b) => b.length - a.length);

const CERTS = { 'comptia a+': 'CompTIA A+', ccna: 'CCNA', ccnp: 'CCNP', itil: 'ITIL', comptia: 'CompTIA', 'a+': 'CompTIA A+', 'network+': 'CompTIA Network+', 'security+': 'CompTIA Security+', mcsa: 'MCSA', lpi: 'LPI', lpic: 'LPIC', mtcna: 'MTCNA', mtcre: 'MTCRE', 'aws certified': 'AWS Certified', cissp: 'CISSP', ceh: 'CEH', pmp: 'PMP', 'az 900': 'AZ-900', az900: 'AZ-900' };
const VENDORS = [['cisco', 'Cisco'], ['hp', 'HP'], ['hpe', 'HPE'], ['dell', 'Dell'], ['huawei', 'Huawei'], ['tp link', 'TP-Link'], ['tplink', 'TP-Link'], ['intelbras', 'Intelbras'], ['juniper', 'Juniper'], ['aruba', 'Aruba'], ['d link', 'D-Link'], ['dlink', 'D-Link'], ['mercusys', 'Mercusys'], ['lenovo', 'Lenovo'], ['apple', 'Apple'], ['samsung', 'Samsung'], ['epson', 'Epson'], ['zebra', 'Zebra']];
const DEVICES = [['celular', 'conserto de celulares'], ['celulares', 'conserto de celulares'], ['smartphone', 'conserto de celulares'], ['iphone', 'iPhone'], ['tablet', 'tablets'], ['tv', 'TVs'], ['televisao', 'TVs'], ['macbook', 'MacBook'], ['mac', 'Mac'], ['videogame', 'videogames'], ['console', 'videogames'], ['rack', 'montagem de racks'], ['racks', 'montagem de racks'], ['drone', 'drones'], ['geladeira', 'eletrodomésticos'], ['app', 'apps de celular'], ['aplicativo', 'apps de celular']];
const CERT_KEYS = Object.keys(CERTS).sort((a, b) => b.length - a.length);

const ITEM_CONTEXT = {
  'Switches MikroTik': `Na ${job.company} ele configura e dá suporte a switches MikroTik e equipamentos UniFi.`,
  UniFi: `Na ${job.company} ele configura e dá suporte a equipamentos UniFi e switches MikroTik.`,
  [WIN]: `Ele instala e configura o Windows no dia a dia na ${job.company}.`,
  'Impressoras e periféricos': `Resolver problemas de impressoras faz parte do dia a dia dele na ${job.company}.`,
  [MAINT]: `Ele faz diagnóstico, manutenção e reparo de computadores na ${job.company}.`,
  [NET]: `Na ${job.company} ele identifica e resolve problemas de rede para manter a conexão disponível.`,
  'Diagnóstico e troubleshooting': `É o dia a dia dele na ${job.company}: diagnosticar e resolver problemas.`,
  [SEC]: `Ele fez o curso Cybersecurity na Cisco Networking Academy e apoia práticas de segurança da rede na ${job.company}.`,
  [SUP]: `É o centro do trabalho dele na ${job.company}: suporte à administração e aos lojistas.`,
};
const DEV_CONTEXT = 'Inclusive este site foi feito por ele com React e JavaScript.';

const SKILL_Q = /(^| )(sabe|conhece|mexe|manja|tem experiencia|experiencia com|experiencia em|trabalha com|trabalhou com|usa|usou|domina|configura|configurar|entende|consegue|tem conhecimento|conhecimento em|conhecimentos em|faz|fez|e expert|e especialista|e bom em|nivel|lida com|mexeu|programa|instala|atua com)( |$)/;
const QUALIFIER = /(senior|pleno|junior|especialista|expert|avancado|avancada|profundo|engenheiro|\d+ anos|muitos anos|anos de experiencia|nivel|certificado em|guru|mestre|fera|domina|manja muito|sabe tudo|sabe muito|muito bom em|e bom em|quanto tempo|ha quanto|desde quando|faz tempo)/;
const DURATION = /(quanto tempo|ha quanto|desde quando|faz tempo|quantos anos|\d+ anos)/;
const JOB_CTX = /(^| )(vaga|vagas|processo seletivo|interesse|pretensao|salario|presencial|remoto|hibrido|clt|pj|contratar|candidat\w*|entrevista|recrutador\w*|recrutadora)( |$)/;

function joinPt(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// encontra certificações, termos fora do currículo e habilidades conhecidas, sem que um
// termo específico ("windows server") seja reaproveitado como genérico ("windows")
function findTerms(t) {
  let rest = t;
  const take = (keys, map) => {
    const found = [];
    for (const k of keys) {
      if (has(rest, k)) {
        found.push(map[k]);
        rest = rest.replace(new RegExp(`(^| )${esc(k)}(?= |$)`, 'g'), ' | ');
      }
    }
    return [...new Set(found)];
  };
  const certs = take(CERT_KEYS, CERTS);
  // fabricante diferente: "switch da Cisco", "access point TP-Link" ≠ MikroTik/UniFi
  const vendors = [];
  for (const [k, name] of VENDORS) if (has(rest, k)) { vendors.push(`equipamentos ${name}`); rest = rest.replace(new RegExp(`(^| )${esc(k)}(?= |$)`, 'g'), ' | '); }
  // aparelho que não é computador: "conserta celular?", "formata TV?"
  const devices = [];
  if (/(consert|arrum|format|manutencao|mont|troca|reparo|reparar|mexe|app|aplicativo|config)/.test(t)) {
    for (const [k, name] of DEVICES) if (has(rest, k)) { devices.push(name); rest = rest.replace(new RegExp(`(^| )${esc(k)}(?= |$)`, 'g'), ' | '); }
  }
  // "servidor" de um site é outra conversa
  const unknownKeys = /(site|lucasos|hospedad)/.test(t) ? NOT_LISTED_KEYS.filter((k) => !['servidor', 'servidores', 'cloud', 'nuvem'].includes(k)) : NOT_LISTED_KEYS;
  const unknown = [...vendors, ...devices, ...take(unknownKeys, NOT_LISTED)];
  const known = take(ALIAS_KEYS, SKILL_ALIASES);
  return { certs, unknown: [...new Set(unknown)], known };
}

// tenta extrair o assunto de "sabe X?" quando X não é reconhecido
const FILLER = new Set(['muito', 'tempo', 'faz', 'la', 'ta', 'quanto', 'bem', 'ai', 'mano', 'pouco', 'ele', 'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'com', 'em', 'no', 'na', 'nos', 'nas', 'lucas', 'voce', 'mexer', 'fazer', 'usar', 'configurar', 'trabalhar', 'tambem', 'ja', 'que', 'e', 'isso', 'essas', 'coisas', 'algum', 'alguma', 'sobre', 'bem', 'bastante', 'pouco', 'mais', 'menos', 'tipo', 'ne', 'entao']);
function extractTerm(t) {
  const m = t.match(SKILL_Q);
  if (!m) return null;
  const words = t.slice(m.index + m[0].length).split(' ').filter((w) => w && !FILLER.has(w));
  if (!words.length || words.length > 4) return null;
  const term = words.join(' ');
  if (/(lucas|site|vaga|trabalho|dia|hoje|aqui|isso|tudo|nada|coisa|ele|voce|piada|quanto|onde|quando|informatica|^ti$|tecnologia|computacao|que |o que)/.test(term) || term.length < 2) return null;
  return term.length <= 4 ? term.toUpperCase() : term;
}

function skillGroupOf(item) {
  return profile.skills.find((g) => g.items.includes(item))?.group;
}

function skillAnswer(t, ctx, { allowExtract = false } = {}) {
  const { certs, unknown, known } = findTerms(t);
  const qualified = QUALIFIER.test(t);
  const caveat = qualified && known.length
    ? DURATION.test(t)
      ? `\nO currículo não detalha tempo por tecnologia: a experiência listada é como ${job.role} na ${job.company}, desde ${since}.`
      : `\nMas o currículo não fala em nível (sênior, especialista…) nem em anos de experiência: ele é ${job.role} na ${job.company} desde ${since}.`
    : '';
  // "tem certificação MikroTik?", "fez curso de UniFi?" → não confundir habilidade com certificado
  if (/(certificad|certificac|curso de|curso em|fez curso|tem curso)/.test(t) && (known.length || unknown.length) && !certs.length) {
    const what = joinPt([...known, ...unknown]);
    return {
      intent: 'skill-unknown',
      text: `O currículo não cita certificação ou curso específico de ${what}. As formações complementares do ${first} são os cursos ${profile.courses.map((c) => c.title).join(' e ')}, da Cisco Networking Academy.` + (known.length ? `\n${joinPt(known)} aparece${known.length > 1 ? 'm' : ''} nas habilidades, pela experiência prática na ${job.company}.` : ''),
      suggestions: suggest(ctx, ['Qual a formação dele?', 'Quais as habilidades?']),
    };
  }
  if (!certs.length && !unknown.length && !known.length) {
    const term = allowExtract ? extractTerm(t) : null;
    if (!term) return null;
    return {
      intent: 'skill-unknown',
      text: pick('unknown-x', [
        `${cap(term)} não aparece no currículo do ${first}, então prefiro não afirmar nada 🙂\nSe for importante pra vaga, ${SEND_HINT}.`,
        `Hmm, não encontrei “${term}” no currículo dele. Não vou inventar!\nVale perguntar direto ao ${first}: ${SEND_HINT}.`,
      ]),
      suggestions: suggest(ctx, ['Quais as habilidades?', 'Como falar com ele?']),
    };
  }
  const parts = [];
  if (certs.length) {
    parts.push(`${joinPt(certs)} não ${certs.length > 1 ? 'estão' : 'está'} entre as certificações do ${first}. Os cursos dele são ${profile.courses.map((c) => `${c.title} (${c.school})`).join(' e ')}.`);
  }
  const items = known;
  const knownLine = () => {
    const groups = [...new Set(items.map(skillGroupOf).filter(Boolean))];
    const ctxLine = items.length === 1 ? ITEM_CONTEXT[items[0]] ?? (groups[0] === 'Desenvolvimento' ? DEV_CONTEXT : '') : groups.length === 1 && groups[0] === 'Desenvolvimento' ? DEV_CONTEXT : '';
    return `${joinPt(items)} ${items.length > 1 ? 'estão' : 'está'} nas habilidades do ${first}${groups.length === 1 ? ` (${groups[0]})` : ''}.${ctxLine ? ` ${ctxLine}` : ''}`;
  };
  if (items.length && unknown.length) {
    parts.push(`Em parte! ${knownLine()}\nJá ${joinPt(unknown)} não ${unknown.length > 1 ? 'aparecem' : 'aparece'} no currículo, então prefiro não afirmar.`);
  } else if (items.length) {
    parts.push((qualified ? '' : pick('known', ['Sim! ', 'Com certeza! ', 'Sabe sim! '])) + knownLine());
  } else if (unknown.length) {
    const name = joinPt(unknown);
    const plural = unknown.length > 1 || /s$/.test(unknown[0]) && !/(is|us)$/.test(unknown[0]);
    const near = unknown.some((u) => /Windows Server|Active Directory|GPO/.test(u))
      ? ' O que aparece é instalação e configuração do Windows (estações de trabalho).'
      : unknown.some((u) => /segurança/.test(u))
        ? ' O que aparece é o curso Cybersecurity (Cisco Networking Academy) e fundamentos de segurança de redes.'
      : unknown.some((u) => /celulares|iPhone|tablets|TVs|MacBook|Mac$|videogames|racks|drones|eletrodomésticos|impressora 3D/.test(u))
        ? ' O que aparece é manutenção e reparo de computadores e instalação do Windows.'
      : unknown.some((u) => /switch|Cisco|equipamentos|provedor|grande porte|corporativo|VLAN|DHCP|DNS|firewall|roteamento|OSPF|BGP|gateway|sub-redes|NAT|cabeamento|crimpagem|Wi-Fi mesh|VPN|TCP|OSI|fibra/.test(u))
        ? ' Na parte de redes, o currículo cita diagnóstico de conectividade, UniFi e switches MikroTik.'
        : unknown.some((u) => /remoto|online|AnyDesk|TeamViewer|acesso remoto|chamados|GLPI|ITSM/.test(u))
          ? ' O que aparece é atendimento e suporte a usuários e colaboradores.'
          : '';
    parts.push(
      pick('unknown', [
        `${cap(name)} não ${plural ? 'aparecem' : 'aparece'} no currículo do ${first}, então prefiro não afirmar nada.${near}\nVale perguntar a ele diretamente: ${SEND_HINT}.`,
        `Hmm, ${name} não ${plural ? 'estão' : 'está'} no currículo dele. Não vou inventar 🙂${near}\nSe for importante pra vaga, ${SEND_HINT}.`,
      ])
    );
  }
  const onlyKnown = items.length > 0 && !unknown.length && !certs.length;
  return {
    intent: onlyKnown ? 'skill-known' : 'skill-unknown',
    text: parts.join('\n') + caveat,
    suggestions: suggest(ctx, items.length ? ['Quais as habilidades?', 'Quais projetos ele fez?', 'Tem currículo?'] : ['Quais as habilidades?', 'Como falar com ele?']),
  };
}

/* =================== abrir apps pelo chat =================== */
const APP_WORDS = [
  [['terminal', 'console', 'prompt'], 'terminal', 'o Terminal'],
  [['curriculo', 'resume'], 'resume', 'o Currículo'],
  [['github', 'repositorio', 'repositorios'], 'github', 'o GitHub'],
  [['arquivos', 'finder', 'pastas', 'projetos'], 'finder', 'os Arquivos'],
  [['sobre mim', 'sobre'], 'about', 'o Sobre mim'],
  [['email', 'e mail', 'mail', 'contato'], 'mail', 'o Contato'],
  [['monitor', 'monitor de atividade'], 'monitor', 'o Monitor'],
  [['notas', 'bloco de notas'], 'notes', 'as Notas'],
  [['calculadora'], 'calculator', 'a Calculadora'],
  [['ajustes', 'configuracoes', 'preferencias', 'papel de parede', 'wallpaper'], 'settings', 'os Ajustes'],
];
const OPEN_VERB = /(^| )(abre|abrir|abra|abri|mostra|mostrar|mostre|quero ver|me leva|leva pro|ir para|vai para|acessar|acessa|open|executa)( |$)/;

function openAnswer(t) {
  if (!OPEN_VERB.test(t)) return null;
  const found = APP_WORDS.find(([kws]) => hasAny(t, kws));
  if (!found) return null;
  const [, app, label] = found;
  return {
    intent: 'open',
    text: pick('open', [`Claro! É só tocar no botão abaixo para abrir ${label}.`, 'Aqui está 👇', 'Bora! Toque abaixo para abrir.']),
    actions: [{ label: `Abrir ${label.replace(/^(o|a|os|as) /, '')}`, app }],
  };
}

/* =================== respostas reutilizáveis =================== */
const combineDirect = (what, ctx) => ({
  text: pick('combine', [
    `${what}: isso o ${first} prefere combinar diretamente 🙂 Mande os detalhes por e-mail ou ${SEND_HINT}.`,
    `Sobre ${lowerFirst(what)}, o melhor é falar direto com o ${first}: ${SEND_HINT} ou mande um e-mail.`,
  ]),
  actions: [{ label: 'Escrever e-mail', app: 'mail' }],
  suggestions: suggest(ctx, ['Tem currículo?', 'Como falar com ele?']),
});

const notInResume = (what, ctx, extra = '') => ({
  text: pick('nir', [
    `${what}: essa informação não está no currículo do ${first}, então não sei dizer 🙂${extra}\nPergunte direto a ele: ${SEND_HINT}.`,
    `Isso (${lowerFirst(what)}) não aparece no currículo, e eu não vou chutar.${extra}\nO ${first} responde melhor: ${SEND_HINT}.`,
  ]),
  suggestions: suggest(ctx, ['Como falar com ele?', 'Tem currículo?']),
});

function botFineLine() {
  return pick('botfine', ['Por aqui tudo ótimo também, valeu por perguntar! 😄', 'Tô ótimo, obrigado! Rodando liso por aqui 🖥️', 'Tudo certo comigo também! Sempre online 😄']);
}

/* =================== intenções =================== */
// kw: palavras/expressões (texto já normalizado). Expressões com espaço valem mais.
// answer(t, ctx, raw) → resposta. Em empate, a que vem primeiro ganha.
const INTENTS = [
  /* ---------- recrutamento ---------- */
  {
    id: 'recruiter',
    kw: ['sou recrutador', 'sou recrutadora', 'sou do rh', 'sou da area de rh', 'recursos humanos', 'processo seletivo', 'temos uma vaga', 'tenho uma vaga', 'estamos contratando', 'estou contratando', 'sou da empresa', 'trabalho na empresa', 'falo em nome da empresa', 'talent acquisition', 'tech recruiter', 'headhunter', 'estou recrutando', 'oportunidade de emprego', 'proposta de emprego', 'proposta de trabalho', 'contratando', 'to contratando', 'ta contratando', 'a gente ta contratando', 'precisando de um', 'procurando um tecnico', 'procurando um profissional', 'procurando alguem', 'represento a empresa', 'represento', 'convidar o lucas', 'convidar ele', 'gostaria de convidar'],
    answer: (t, ctx) => ({
      text: pick('recruiter', [
        `Que bom ter você aqui! 🙌 O ${first} vai gostar de saber.\nPosso te mostrar o currículo e as habilidades dele. Para falar da vaga com ele, ${SEND_HINT} ou mande um e-mail: ele recebe e responde.`,
        `Seja bem-vindo(a)! 😊 Fico feliz com o interesse no ${first}.\nPergunte o que quiser sobre o perfil dele. Detalhes da vaga (salário, horário, início) ele combina direto: ${SEND_HINT}.`,
      ]),
      actions: [{ label: 'Abrir currículo', app: 'resume' }, { label: 'Escrever e-mail', app: 'mail' }],
      suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Quais as habilidades?', 'Tem currículo?']),
    }),
  },
  {
    id: 'hiringCond',
    kw: ['estagio', 'estagiar', 'temporario', 'trabalho temporario', 'aceitaria', 'aceita trabalhar', 'toparia', 'topa', 'se deslocar', 'deslocamento', 'sabado', 'sabados', 'domingo', 'domingos', 'feriados', 'horario comercial', 'hora extra', 'horas extras', 'plantao', 'plantoes', 'sobreaviso', 'escala', 'turno', 'noturno', 'jornada', '6x1', '5x2', '12x36', 'disponibilidade de horario', 'horario de trabalho', 'agendar entrevista', 'marcar entrevista', 'marcar uma entrevista', 'entrevista online', 'entrevista presencial', 'disponibilidade para entrevista', 'entrevista essa semana', 'melhor horario', 'vr', 'vt', 'va', 'vale refeicao', 'vale alimentacao', 'vale transporte', 'beneficios', 'beneficio', 'plano de saude', '13', 'decimo terceiro', 'plr', 'folga', 'folgas', 'adicional', 'almoco', 'meio periodo', 'part time', 'fim de semana', 'final de semana', 'teams', 'google meet', 'meet', 'call', 'videochamada', 'chamada de video', 'reuniao', 'teste tecnico', 'prova pratica', 'prova tecnica', 'etapas', 'proximos passos', 'proximo passo', 'contraproposta', 'relocacao', 'ajuda com mudanca', 'ajuda de custo', 'equipamento proprio', 'computador proprio', 'internet em casa', 'em casa', 'trabalharia', 'trabalhar aos', 'horario dele', 'que horario'],
    answer: (t, ctx) =>
      combineDirect(
        /entrevista/.test(t) ? 'Agendar uma entrevista'
          : /(sabado|domingo|feriado|horario|hora extra|horas extras|plantao|sobreaviso|escala|turno|noturno|jornada|6x1|5x2|12x36)/.test(t) ? 'Horário e jornada'
            : /(vr|vt|vale|beneficio|plano de saude)/.test(t) ? 'Benefícios'
              : /(estagio|estagiar|temporario)/.test(t) ? 'Tipo de vaga (estágio, temporário…)'
                : /(teams|meet|call|video|reuniao)/.test(t) ? 'Marcar uma conversa'
                  : /(teste tecnico|prova|etapas|proximo)/.test(t) ? 'Próximos passos do processo'
                    : 'Condições da vaga',
        ctx
      ),
  },
  {
    id: 'regime',
    kw: ['clt', 'pj', 'mei', 'cnpj', 'nota fiscal', 'carteira assinada', 'regime de contratacao', 'tipo de contrato', 'contrato', 'cooperado', 'registrado', 'de carteira'],
    answer: (t, ctx) => combineDirect('Regime de contratação (CLT, PJ…)', ctx),
  },
  {
    id: 'salary',
    kw: ['salario', 'pretensao', 'pretensao salarial', 'remuneracao', 'quanto ganha', 'quanto ele ganha', 'quanto quer ganhar', 'quer ganhar', 'ganhar quanto', 'ganha quanto', 'faixa salarial', 'reais', 'mil reais', 'expectativa salarial', 'expectativas salariais', 'expectativa de salario', 'quanto ele quer', 'aumento', 'quanto quer pra sair'],
    answer: (t, ctx) => combineDirect('Pretensão salarial', ctx),
  },
  {
    id: 'start',
    kw: ['quando pode comecar', 'quando comeca', 'quando pode iniciar', 'quando poderia iniciar', 'quando poderia comecar', 'inicio imediato', 'aviso previo', 'cumprir aviso', 'dar aviso', 'pode comecar', 'inicio', 'comecaria', 'iniciaria', 'comecar em', 'comecar quando', 'data de inicio', 'iniciar', 'comecar', 'disponibilidade imediata', 'em quanto tempo'],
    answer: (t, ctx) => combineDirect('Data de início (e aviso prévio)', ctx),
  },
  {
    id: 'leave',
    kw: ['por que quer sair', 'quer sair', 'sair da empresa', 'sair da fip', 'motivo de saida', 'motivo da saida', 'mudar de emprego', 'trocar de emprego', 'trocar de empresa', 'insatisfeito', 'por que sair'],
    answer: (t, ctx) => notInResume('O motivo para mudar de emprego', ctx),
  },
  {
    id: 'targetRole',
    kw: ['cargo que busca', 'cargo que ele busca', 'cargo pretendido', 'que vaga ele quer', 'qual vaga', 'busca qual', 'que cargo', 'qual cargo ele quer', 'area de interesse', 'que tipo de vaga', 'tipo de vaga', 'que area ele quer', 'o que ele busca', 'o que ele procura'],
    answer: (t, ctx) => ({
      text: `O objetivo do ${first}, segundo o currículo: ${lowerFirst(profile.objective)}`,
      suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'hiring',
    kw: ['vaga', 'vagas', 'oportunidade', 'oportunidades', 'contratar', 'contratacao', 'disponivel', 'disponibilidade', 'procurando emprego', 'procurando trabalho', 'buscando emprego', 'aberto a', 'aberto para', 'entrevista', 'recrutador', 'recrutadora', 'rh', 'objetivo', 'proposta', 'interesse', 'teria interesse', 'tem interesse', 'se candidatar', 'candidatar', 'candidataria', 'job', 'trabalhar com a gente', 'trabalhar conosco', 'trabalhar comigo', 'esta procurando', 'ta procurando', 'desempregado'],
    answer: (t, ctx) => {
      if (ctx.seen.has('hiring') || ctx.seen.has('recruiter')) {
        return {
          text: pick('hiring2', [`Para falar da vaga com o ${first}, ${SEND_HINT} ou mande um e-mail. Ele responde 🙂`, `O próximo passo é falar com ele: ${SEND_HINT}. Ele recebe tudo por e-mail.`]),
          actions: [{ label: 'Escrever e-mail', app: 'mail' }],
          suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Tem currículo?']),
        };
      }
      return {
        text: pick('hiring', [
          `O objetivo do ${first}, segundo o currículo, é ${lowerFirst(profile.objective)}\nSe tiver uma vaga, ${SEND_HINT} ou mande um e-mail. Ele responde.`,
          `Que legal o interesse! 🙌 O currículo dele traz este objetivo: ${lowerFirst(profile.objective)}\nPara conversar sobre a vaga, ${SEND_HINT}.`,
        ]),
        actions: [{ label: 'Abrir currículo', app: 'resume' }, { label: 'Escrever e-mail', app: 'mail' }],
        suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Tem currículo?']),
      };
    },
  },
  /* ---------- perfil profissional ---------- */
  {
    id: 'expDuration',
    kw: ['quantos anos de experiencia', 'anos de experiencia', 'tempo de experiencia', 'quanto tempo de experiencia', 'quanto tempo', 'ha quanto tempo', 'desde quando', 'anos de carreira', 'tempo de carreira', 'quanto tempo de carreira', 'anos na area', 'tempo na area', 'tempo de empresa', 'quanto tempo na fip', 'quanto tempo trabalha'],
    answer: (t, ctx) => {
      const n = t.match(/(\d+) anos/);
      return {
        text: (n ? `O currículo não fala em ${n[1]} anos de experiência. ` : '') + `A experiência que aparece no currículo é como ${job.role} na ${job.company}, desde ${since} (emprego atual).`,
        suggestions: suggest(ctx, ['Onde o Lucas trabalha?', 'Qual a formação dele?']),
      };
    },
  },
  {
    id: 'prevJobs',
    kw: ['antes da fip', 'antes disso', 'e antes', 'outro lugar', 'outra empresa', 'outras empresas', 'emprego anterior', 'empregos anteriores', 'experiencias anteriores', 'primeiro emprego', 'trabalhou antes', 'ja trabalhou em', 'onde ja trabalhou', 'trabalhou onde', 'so essa experiencia', 'unica experiencia', 'fez estagio', 'ja fez estagio', 'ja foi estagiario', 'trabalhou na', 'ja trabalhou na', 'trabalhou em', 'experiencia internacional'],
    answer: (t, ctx) => ({
      text: `O currículo lista só a experiência atual: ${job.role} na ${job.company}, desde ${since}. Empregos anteriores, se houver, o ${first} pode contar direto 🙂`,
      suggestions: suggest(ctx, ['Qual a formação dele?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'title',
    match: (t) =>
      /(^| )(e|ele e|o lucas e|ja e|seria)( um| uma)? (senior|pleno|junior|jr|estagiario|trainee|programador|desenvolvedor|dev|analista|tecnico|gerente|chefe|coordenador|supervisor|engenheiro|especialista|expert|lider|tech lead|arquiteto|sysadmin|cientista)( |$)/.test(t) ||
      hasAny(t, ['qual o nivel', 'qual nivel', 'nivel dele', 'junior ou pleno', 'senioridade', 'qual a senioridade', 'experiencia como dev', 'experiencia profissional como dev']),
    kw: [],
    answer: (t, ctx) => {
      const dev = /(programador|desenvolvedor|dev)/.test(t);
      const boss = /(gerente|chefe|coordenador|supervisor|lider)/.test(t);
      const lvl = t.match(/(senior|pleno|junior|jr|estagiario|trainee|especialista|expert|engenheiro|arquiteto|sysadmin|tech lead|analista|tecnico|cientista)/)?.[1];
      let text = `O cargo dele é ${job.role} na ${job.company}, desde ${since}.`;
      if (dev) text += ` Profissionalmente ele é da área de suporte, mas também programa para a web (${joinPt(devItems)}). Este LucasOS foi feito por ele.`;
      else if (boss) text += ' Ele apoia o gerente de TI em demandas técnicas e operacionais.';
      else if (lvl) text += ` O currículo não usa o termo “${lvl}”, então prefiro não classificar.`;
      else text += ' O currículo não define nível (júnior, pleno, sênior).';
      return { text, suggestions: suggest(ctx, ['Onde o Lucas trabalha?', 'Quais as habilidades?']) };
    },
  },
  {
    id: 'softskills',
    kw: ['comunicacao', 'comunicativo', 'trabalho em equipe', 'trabalha em equipe', 'equipe', 'proativo', 'proatividade', 'lideranca', 'organizado', 'organizacao', 'responsavel', 'pontual', 'comprometido', 'esforcado', 'dedicado', 'simpatico', 'gente boa', 'gente fina', 'educado', 'paciente', 'competente', 'inteligente', 'confiavel', 'posso confiar', 'honesto', 'soft skills', 'softskills', 'perfil comportamental', 'personalidade', 'como ele e', 'ele e legal', 'ele e bom', 'e bom no que faz', 'bom no que faz', 'bom profissional', 'trabalha bem', 'ele e chato', 'caprichoso', 'lucas e bom', 'lucas e legal', 'ele e o melhor', 'lucas e o melhor', 'melhor da area', 'ele e gente boa'],
    answer: (t, ctx) => ({
      text: pick('soft', [
        `Traços de personalidade não estão no currículo, então não vou afirmar 🙂 O que dá pra ver é o trabalho: o dia a dia do ${first} é atendimento e suporte à administração e aos lojistas da ${job.company}, o que pede paciência e comunicação.\nEle mesmo pode falar melhor disso numa conversa.`,
        `Isso o currículo não diz, e eu não invento 😄 Mas o trabalho dele é atender usuários e lojistas e resolver problemas na hora.\nPara conhecer o ${first} de perto, ${SEND_HINT}.`,
      ]),
      suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'whyhire',
    kw: ['por que contratar', 'por que eu contrataria', 'por que escolher', 'diferencial', 'diferenciais', 'me convence', 'me convenca', 'vale a pena', 'pontos fortes', 'ponto forte', 'qualidades', 'vantagens', 'por que ele e bom', 'o que ele tem de bom', 'motivos para contratar', 'por que contratar ele', 'por que contratar o lucas', 'deveria contratar', 'me indica ele', 'indicaria ele', 'recomenda ele', 'recomendaria ele'],
    answer: (t, ctx) => ({
      text: 'Com base no currículo, alguns motivos:',
      list: [
        `Já atua na prática como ${job.role} (${job.company}): suporte, hardware, Windows e impressoras.`,
        'Configura e dá suporte a equipamentos de rede UniFi e switches MikroTik.',
        `Formado em ${edu.title.replace(/ \(ADS\)$/, '')} (${edu.school}), com cursos de redes e cibersegurança pela Cisco.`,
        'Também programa para a web: este LucasOS foi feito por ele em React.',
      ],
      after: 'Quer abrir o currículo dele?',
      suggestions: suggest(ctx, ['Tem currículo?', 'Como falar com ele?']),
      offer: 'resume',
    }),
  },
  {
    id: 'weakness',
    kw: ['ponto fraco', 'pontos fracos', 'defeito', 'defeitos', 'fraqueza', 'fraquezas', 'pior qualidade', 'o que precisa melhorar', 'pontos a melhorar'],
    answer: (t, ctx) => ({
      text: `Essa é clássica de entrevista 😄 Prefiro deixar o ${first} responder em pessoa, não está no currículo.\nPosso adiantar que ele vive estudando: fez ADS e cursos de redes e cibersegurança.`,
      suggestions: suggest(ctx, ['Por que contratar o Lucas?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'references',
    kw: ['referencia', 'referencias', 'recomendacao', 'carta de recomendacao', 'indicacao', 'indicacoes', 'falar com o gestor', 'falar com o chefe', 'ex chefe', 'contato do gestor', 'contato do chefe', 'dar referencia', 'que indique'],
    answer: (t, ctx) => notInResume('Referências profissionais', ctx, ` Se precisar, o ${first} pode indicar contatos.`),
  },
  {
    id: 'cnh',
    kw: ['cnh', 'habilitacao', 'carteira de motorista', 'dirige', 'sabe dirigir', 'carro', 'carro proprio', 'moto', 'veiculo', 'veiculo proprio', 'habilitado'],
    answer: (t, ctx) => notInResume('CNH e veículo próprio', ctx),
  },
  {
    id: 'military',
    kw: ['exercito', 'reservista', 'servico militar', 'alistamento', 'quartel', 'serviu'],
    answer: (t, ctx) => notInResume('Serviço militar', ctx),
  },
  {
    id: 'docs',
    kw: ['cpf', 'rg', 'documento', 'documentos', 'endereco', 'endereco completo', 'rua', 'cep', 'numero da casa', 'data de nascimento', 'conta bancaria', 'pix'],
    answer: (t, ctx) => ({
      text: `Dados pessoais (documentos, endereço…) eu não passo por aqui 🔒 O que posso dizer é que o ${first} mora em ${profile.location}.\nSe for para um processo seletivo, combine direto com ele: ${SEND_HINT}.`,
      suggestions: suggest(ctx, ['Como falar com ele?']),
    }),
  },
  {
    id: 'distance',
    kw: ['blumenau', 'itajai', 'joinville', 'florianopolis', 'floripa', 'balneario camboriu', 'gaspar', 'botuvera', 'onibus', 'trajeto', 'de guabiruba ate', 'de brusque ate', 'distancia', 'longe', 'perto', 'vir ate', 'ir ate', 'chegar ate', 'transporte'],
    answer: (t, ctx) => ({
      text: `O ${first} mora em ${profile.location}. Deslocamento e transporte até outra cidade são coisas pra combinar direto com ele 🙂`,
      actions: [{ label: 'Escrever e-mail', app: 'mail' }],
      suggestions: suggest(ctx, ['Como falar com ele?', 'Está aberto a vagas?']),
    }),
  },
  {
    id: 'remote',
    kw: ['remoto', 'home office', 'hibrido', 'presencial', 'mudar de cidade', 'viajar', 'viagens', 'se mudar', 'mudaria', 'outra cidade', 'trabalho remoto', '100 presencial', 'modelo de trabalho'],
    answer: (t, ctx) => combineDirect('Modelo de trabalho (presencial, híbrido ou remoto)', ctx),
  },
  {
    id: 'freela',
    kw: ['freela', 'freelance', 'freelancer', 'faz site', 'fazer um site', 'criar um site', 'faz um site pra mim', 'presta servico', 'servico avulso', 'orcamento', 'arruma meu', 'conserta meu', 'consertar meu', 'formata meu', 'formatar meu', 'arrumar meu', 'atende em casa', 'quanto custa', 'cobra quanto', 'me ajuda com meu'],
    answer: (t, ctx) => ({
      text: `O currículo do ${first} não fala de serviços avulsos, então não posso confirmar 🙂\nMas pergunte direto a ele: ${SEND_HINT} ou mande um e-mail contando o que você precisa.`,
      actions: [{ label: 'Escrever e-mail', app: 'mail' }],
      suggestions: suggest(ctx, ['Como falar com ele?']),
    }),
  },
  {
    id: 'techhelp',
    kw: ['internet lenta', 'internet caiu', 'sem internet', 'wifi caiu', 'wifi nao funciona', 'wifi lento', 'computador nao liga', 'computador lento', 'computador travando', 'notebook lento', 'meu computador ta', 'minha internet ta', 'travando', 'tela azul', 'impressora nao imprime', 'impressora nao funciona', 'virus', 'meu computador', 'minha internet', 'meu notebook', 'minha impressora', 'meu wifi', 'nao conecta', 'nao liga', 'ta lento', 'esta lento', 'deu pau', 'bugou', 'internet ruim'],
    answer: (t) => {
      const tips = /impressora/.test(t)
        ? ['Confira se ela está ligada, com papel e sem luz de erro.', 'Veja se o cabo USB ou a rede estão conectados.', 'Reinicie a impressora e limpe a fila de impressão no computador.']
        : /internet|wifi|conecta/.test(t)
          ? ['Reinicie o roteador: desligue, espere 30 segundos e ligue.', 'Teste com outro aparelho para saber se o problema é na rede ou no dispositivo.', 'Se for cabo, confira se está bem encaixado.']
          : ['Reinicie o computador (sério, resolve muita coisa 😅).', 'Veja se há atualizações pendentes do Windows.', 'Feche programas abertos à toa e confira o espaço em disco.'];
      return {
        text: pick('tech', ['Clássico do suporte! Algumas dicas básicas:', 'Modo suporte técnico ativado 🛠️ Tenta isso:']),
        list: [...tips, `Se não resolver, aí precisa de alguém olhando de perto. Isso é o dia a dia do ${first} 😉`],
      };
    },
  },
  {
    id: 'education',
    kw: ['faculdade', 'formacao', 'formado', 'graduacao', 'graduado', 'superior', 'ads', 'analise e desenvolvimento', 'estacio', 'estuda', 'estudou', 'estudando', 'tecnologo', 'diploma', 'escolaridade', 'universidade', 'curso superior', 'fez faculdade', 'faculdade de que', 'de que faculdade', 'pos', 'pos graduacao', 'mestrado', 'mba', 'especializacao', 'tecnico em informatica', 'curso tecnico', 'ensino medio', 'ainda estuda', 'estuda atualmente', 'faz faculdade', 'o que ele estudou', 'onde estudou', 'formou'],
    answer: (t, ctx) => {
      const lead = /(pos|mestrado|mba|especializacao)/.test(t)
        ? 'Pós-graduação ou mestrado não aparecem no currículo. '
        : /(ainda estuda|estuda atualmente|atualmente|faz faculdade|faz alguma faculdade|estudando|estuda( |$))/.test(t)
          ? 'A graduação em ADS já está concluída; o currículo não menciona estudo atual. '
          : /(tecnico em informatica|curso tecnico|ensino medio)/.test(t)
            ? 'Curso técnico não aparece no currículo. '
            : '';
      return {
        text: `${lead}Formação: ${edu.title}, pela ${edu.school} (${edu.period}).\nEle também fez cursos complementares na Cisco Networking Academy: ${coursesText}.`,
        suggestions: suggest(ctx, ['Tem certificações?', 'Quais as habilidades?']),
      };
    },
  },
  {
    id: 'courses',
    kw: ['curso', 'cursos', 'certificado', 'certificados', 'certificacao', 'certificacoes', 'cisco', 'netacad', 'networking academy', 'networking basics', 'qualificacao', 'qualificacoes', 'certificado oficial'],
    answer: (t, ctx) => ({
      text: `Cursos complementares do ${first}:`,
      list: profile.courses.map((c) => `${c.title} — ${c.school}`),
      after: hasAny(t, ['certificacao', 'certificacoes', 'certificado oficial']) ? 'São cursos da Cisco Networking Academy; certificações como CCNA não aparecem no currículo.' : undefined,
      suggestions: suggest(ctx, ['Qual a formação dele?', 'Quais as habilidades?']),
    }),
  },
  {
    id: 'devlangs',
    kw: ['linguagem', 'linguagens', 'linguagem de programacao', 'linguagens de programacao', 'programa em que', 'programa em qual', 'em que linguagem', 'qual linguagem', 'tecnologias web'],
    answer: (t, ctx) => ({
      text: `Na parte de desenvolvimento, o currículo do ${first} cita: ${joinPt(devItems)}. ${DEV_CONTEXT}`,
      suggestions: suggest(ctx, ['Como esse site foi feito?', 'Quais projetos ele fez?']),
    }),
  },
  {
    id: 'skills',
    kw: ['habilidades', 'habilidade', 'skills', 'conhecimentos', 'conhecimento', 'tecnologias', 'ferramentas', 'stack', 'competencias', 'competencia', 'sabe fazer', 'o que ele sabe', 'no que ele e bom', 'especialidade', 'especialidades', 'qual area', 'area de atuacao', 'que area', 'hard skills'],
    answer: (t, ctx) => ({
      text: `Principais habilidades do ${first}:`,
      list: profile.skills.map((g) => `${g.group}: ${g.items.join(', ')}`),
      suggestions: suggest(ctx, ['Sabe MikroTik?', 'Quais projetos ele fez?', 'Tem certificações?']),
    }),
  },
  {
    id: 'resume',
    kw: ['curriculo', 'resume', 'pdf', 'baixar curriculo', 'manda o curriculo', 'ver o curriculo', 'link do curriculo', 'baixa', 'baixar', 'download'],
    answer: (t, ctx) => ({
      text: pick('resume', [`Claro! Você pode ver o currículo do ${first} aqui mesmo no LucasOS ou baixar em PDF.`, 'Tá na mão! 📄 Abre aqui dentro ou baixa o PDF:']),
      actions: [{ label: 'Abrir currículo', app: 'resume' }, { label: 'Baixar PDF', href: profile.links.resume }],
      suggestions: suggest(ctx, ['Como falar com ele?', 'Está aberto a vagas?']),
    }),
  },
  {
    id: 'contact',
    kw: ['contato', 'contatar', 'contatos', 'email', 'e mail', 'falar com', 'falar contigo', 'falar com ele', 'falo com', 'falo com ele', 'fala com ele', 'como falo', 'como fala com', 'chamo ele', 'como chamo', 'chamar ele', 'como acho', 'como encontro', 'encontrar ele', 'linkedin', 'telefone', 'celular', 'whatsapp', 'numero dele', 'numero de telefone', 'qual o numero', 'numero de contato', 'passa o numero', 'ddd', 'ligar', 'mensagem', 'mandar mensagem', 'instagram', 'facebook', 'telegram', 'discord', 'twitter', 'tiktok', 'redes sociais', 'rede social', 'entrar em contato', 'como faco pra falar', 'passa o contato', 'me passa'],
    answer: (t, ctx) => ({
      text:
        (/(telefone|celular|whatsapp|numero|ligar|telegram)/.test(t) ? 'Por aqui eu passo o contato por e-mail ou LinkedIn 🙂\n' : '') +
        (/(instagram|facebook|discord|twitter|tiktok|redes sociais|rede social)/.test(t) ? `Os canais profissionais do ${first} são estes:\n` : '') +
        `E-mail: ${profile.email}\nLinkedIn: linkedin.com/in/${linkedinUser}\nGitHub: github.com/${profile.links.githubUser}\nOu ${SEND_HINT}.`,
      actions: [{ label: 'Escrever e-mail', app: 'mail' }, { label: 'LinkedIn', href: profile.links.linkedin }],
      suggestions: suggest(ctx, ['Tem currículo?', 'Está aberto a vagas?']),
    }),
  },
  {
    id: 'githubLink',
    kw: ['link do github', 'github dele', 'tem github', 'o github', 'github', 'link', 'links', 'manda o link', 'qual o link', 'perfil do github', 'repositorio', 'repositorios', 'codigo fonte', 'codigo do site'],
    answer: (t, ctx) => ({
      text: `GitHub do ${first}: github.com/${profile.links.githubUser}` + (hasAny(t, ['codigo fonte', 'codigo do site']) ? '\nO código dos projetos dele fica lá.' : ''),
      actions: [{ label: 'Ver no GitHub', app: 'github' }, { label: 'Abrir no navegador', href: profile.links.github }],
      suggestions: suggest(ctx, ['Quais projetos ele fez?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'projects',
    kw: ['projeto', 'projetos', 'portfolio', 'codigo', 'trabalhos', 'o que ja fez', 'ja fez', 'cases', 'exemplos de trabalho'],
    answer: (t, ctx) => ({
      text: 'Alguns projetos dele:',
      list: profile.projects.map((p) => `${p.title}: ${p.description}`),
      actions: [{ label: 'Ver no GitHub', app: 'github' }, { label: 'Abrir Arquivos › Projetos', app: 'finder', params: { section: 'projects' } }],
      suggestions: suggest(ctx, ['Como esse site foi feito?', 'Quais as habilidades?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'responseTime',
    kw: ['responde rapido', 'demora pra responder', 'quando ele responde', 'quanto tempo pra responder', 'ele responde', 'vai responder', 'ele recebe'],
    answer: (t, ctx) => ({
      text: `Quando você envia a conversa (ou um e-mail), o ${first} recebe e responde assim que puder 🙂`,
      suggestions: suggest(ctx, ['Como falar com ele?']),
    }),
  },
  {
    id: 'recado',
    kw: ['recado', 'deixar um recado', 'manda um abraco pro', 'manda um abraco pra', 'manda lembrancas', 'fala pra ele', 'diz pra ele', 'diga pra ele', 'avisa ele', 'pode avisar', 'avisar ele', 'diz que', 'fala que eu', 'manda um oi', 'mandei oi', 'manda um beijo'],
    answer: (t, ctx) => ({
      text: pick('recado', [`Eu não consigo repassar recados sozinho 😅 Mas se você ${SEND_HINT.replace('envie', 'enviar')}, ele recebe tudo por e-mail!`, `Recado anotado aqui na conversa 📝 Pra ele receber, ${SEND_HINT}.`]),
      suggestions: suggest(ctx, ['Como falar com ele?']),
    }),
  },
  {
    id: 'vagaClosed',
    kw: ['vaga ja foi preenchida', 'ja foi preenchida', 'ja contratamos', 'contratamos outra pessoa', 'nao foi aprovado', 'nao passou', 'vaga foi fechada', 'vaga fechada', 'encerramos', 'seguimos com outro', 'outro candidato', 'aviso se abrir', 'quando abrir vaga', 'se abrir vaga', 'ficar de olho'],
    answer: () => ({ text: `Entendi, obrigado pelo retorno! 🙏 Se quiser deixar um recado para o ${first}, ${SEND_HINT}.` }),
  },
  {
    id: 'location',
    kw: ['onde mora', 'mora', 'mora onde', 'cidade', 'moro', 'sou de', 'localizacao', 'regiao', 'guabiruba', 'brusque', 'santa catarina', 'sc', 'de onde', 'de onde ele e', 'estado', 'onde fica', 'e daqui', 'e de onde'],
    answer: (t, ctx) => ({
      text: hasAny(t, ['conheco', 'moro', 'sou de', 'tambem']) ? `Que legal! 😄 O ${first} mora em ${profile.location}.` : `O ${first} mora em ${profile.location}.`,
      suggestions: suggest(ctx, ['Está aberto a vagas?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'who',
    kw: ['quem e o lucas', 'quem e ele', 'quem e', 'fala do lucas', 'fala dele', 'fala mais dele', 'me fala um pouco', 'um pouco dele', 'um pouco do lucas', 'um pouco sobre ele', 'quero saber do lucas', 'quero saber mais do lucas', 'queria saber do lucas', 'quero saber sobre ele', 'saber mais sobre ele', 'me conta um pouco', 'conta sobre ele', 'se apresenta', 'se apresente', 'apresente', 'apresentacao', 'sobre o lucas', 'sobre ele', 'fale sobre', 'fala sobre', 'me fala do lucas', 'me conta sobre', 'me conta do lucas', 'resumo', 'perfil', 'conhecer o lucas', 'quem ele e', 'quem e esse', 'quem e esse lucas'],
    answer: (t, ctx) => ({
      text: `Nas palavras do ${first}:\n“${profile.summary.join(' ')}”`,
      actions: [{ label: 'Abrir “Sobre mim”', app: 'about' }],
      suggestions: suggest(ctx, ['Onde o Lucas trabalha?', 'Quais as habilidades?', 'Tem currículo?']),
    }),
  },
  {
    id: 'experience',
    kw: ['trabalha', 'trabalho', 'trabalhando', 'emprego', 'empresa', 'experiencia', 'experiencias', 'cargo', 'funcao', 'fip', 'feira da moda', 'atua', 'atuacao', 'faz no dia', 'dia a dia', 'rotina', 'atividades', 'responsabilidades', 'o que ele faz', 'o que o lucas faz', 'o lucas faz', 'lucas faz', 'que o lucas faz', 'que ele faz', 'faz o que', 'ele faz o que', 'o que faz', 'onde trabalha', 'trabalha onde', 'ta empregado', 'esta empregado', 'empregado', 'profissao', 'o que faz da vida', 'experiencia profissional', 'gosta do trabalho', 'gosta de la', 'e de ti', 'trabalha com ti', 'trabalha na area', 'e da area', 'horario na fip'],
    answer: (t, ctx) => {
      if (hasAny(t, ['gosta do trabalho', 'gosta de la'])) {
        return { text: `Como ele se sente no trabalho não está no currículo 😄 Ele é ${job.role} na ${job.company} desde ${since}; o resto é com ele!`, suggestions: suggest(ctx, ['Como falar com ele?']) };
      }
      if (ctx.seen.has('experience')) {
        return {
          text: `Resumindo: ${job.role} na ${job.company} desde ${since}, com suporte, manutenção de computadores, Windows, impressoras e redes UniFi/MikroTik. É a experiência listada no currículo.`,
          suggestions: suggest(ctx, ['Qual a formação dele?', 'Tem currículo?']),
        };
      }
      return {
        text: `Hoje o ${first} é ${job.role} na ${job.company} (${job.period}). No dia a dia ele cuida de:`,
        list: [...job.bullets],
        after: 'Quer ver o currículo completo?',
        suggestions: suggest(ctx, ['Qual a formação dele?', 'Sabe MikroTik?', 'Tem currículo?']),
        offer: 'resume',
      };
    },
  },
  /* ---------- o site e o LucasOS ---------- */
  {
    id: 'site',
    kw: ['site', 'esse site', 'lucasos', 'como foi feito', 'fez esse site', 'feito com', 'quem fez', 'quem criou', 'quem te criou', 'quem fez voce', 'quem programou', 'quem desenhou', 'foi voce que fez', 'como voce foi feito', 'sistema operacional', 'que sistema e esse', 'imac', 'parece um mac', 'parece mac', 'e um mac', 'estilo mac', 'igual mac', 'animacao', 'animacoes', 'framework', 'motion', 'vite', 'hospedado', 'hospedagem', 'deploy', 'github pages', 'feito com ia', 'usou ia', 'quanto tempo levou', 'demorou', 'levou quanto tempo', 'quanto tempo ele levou', 'levou pra fazer', 'open source', 'codigo aberto', 'next', 'foi ele que fez', 'ele que fez', 'foi o lucas que fez', 'o lucas que fez', 'fez isso', 'fez tudo isso', 'com o que ele fez', 'fez com que', 'fez sozinho', 'e o terminal', 'feito em que', 'wordpress', 'o que e o lucasos', 'e linux', 'parece windows', 'e windows'],
    answer: (t, ctx) => {
      if (hasAny(t, ['hospedado', 'hospedagem', 'deploy', 'github pages', 'servidor'])) return { text: `Detalhes de hospedagem e deploy eu não sei 😅 O código dos projetos do ${first} fica no GitHub (github.com/${profile.links.githubUser}).`, actions: [{ label: 'Ver no GitHub', app: 'github' }] };
      if (hasAny(t, ['quanto tempo levou', 'demorou', 'levou quanto tempo'])) return { text: `Quanto tempo levou não está registrado em lugar nenhum que eu conheça 😄 Pergunte ao ${first}!` };
      if (hasAny(t, ['feito com ia', 'usou ia'])) return { text: `O que sei é a tecnologia: ${siteProject.tags.join(', ')}. Detalhes de como foi o processo, só o ${first} pode contar 😉` };
      if (has(t, 'wordpress')) return { text: 'Não, o LucasOS não usa WordPress: é React + Vite, com animações da biblioteca Motion.' };
      if (hasAny(t, ['e linux', 'parece windows', 'e windows', 'e um mac', 'parece um mac', 'parece mac', 'o que e o lucasos'])) return { text: `O LucasOS não é um sistema de verdade 😄 É um site que imita um desktop, feito pelo ${first} em React. Roda direto no navegador, sem instalar nada.` };
      if (has(t, 'next')) return { text: 'Não, o LucasOS usa React com Vite (não Next.js). As animações são feitas com a biblioteca Motion.' };
      if (hasAny(t, ['animacao', 'animacoes', 'framework', 'motion', 'vite'])) return { text: `As tecnologias do LucasOS: ${siteProject.tags.join(', ')}. As animações das janelas e do dock são feitas com a biblioteca Motion, e o projeto roda com Vite.` };
      return {
        text: pick('site', [
          `O LucasOS foi feito pelo ${first} com React, Vite e a biblioteca Motion para as animações. Janelas, dock, terminal e apps são todos componentes React.`,
          `Foi o ${first} que fez tudo isso 😎 React + Vite, animações com Motion. As janelas, o dock, o terminal e até eu somos componentes React.`,
        ]),
        actions: [{ label: 'Ver no GitHub', app: 'github' }],
        suggestions: suggest(ctx, ['Quais projetos ele fez?', 'Quais as habilidades?']),
      };
    },
  },
  {
    id: 'osHelp',
    kw: ['quais apps', 'que apps', 'quais aplicativos', 'o que tem aqui', 'o que da pra fazer aqui', 'como usar o site', 'como funciona o site', 'que faco aqui', 'o que faco aqui', 'o que eu faco aqui', 'que da pra fazer', 'como funciona isso', 'como mexo', 'como uso', 'papel de parede', 'wallpaper', 'trocar o fundo', 'modo escuro', 'tema escuro', 'modo claro', 'tema claro', 'dark mode', 'tem jogo', 'algum jogo', 'jogar', 'joguinho', 'da pra jogar', 'paciencia', 'dock', 'janelas', 'como fecho', 'fechar janela', 'fechar a janela', 'como volto', 'voltar pro inicio', 'pro inicio', 'janela sumiu', 'sumiu a janela', 'site travou', 'travou o site', 'site lento', 'site ta lento', 'site com defeito', 'bug no site', 'achei um bug', 'instalar', 'posso instalar', 'baixar o lucasos'],
    answer: (t) => {
      if (hasAny(t, ['papel de parede', 'wallpaper', 'trocar o fundo', 'modo escuro', 'tema escuro', 'modo claro', 'tema claro', 'dark mode'])) {
        return { text: 'Dá sim! Em Ajustes você troca o papel de parede, o tema (claro/escuro) e a cor de destaque. O tema também muda pela central de notificações, clicando no relógio lá em cima 🕐', actions: [{ label: 'Abrir Ajustes', app: 'settings' }] };
      }
      if (hasAny(t, ['instalar', 'posso instalar', 'baixar o lucasos'])) return { text: 'Não precisa instalar nada: o LucasOS roda direto no navegador 🌐' };
      if (hasAny(t, ['janela sumiu', 'sumiu a janela', 'site travou', 'travou o site', 'site lento', 'site ta lento', 'site com defeito', 'bug no site', 'achei um bug'])) {
        return { text: `Poxa, foi mal! 😅 Tenta recarregar a página (F5). Janelas minimizadas voltam clicando no ícone do dock. Se o problema continuar, conta pro ${first}: ${SEND_HINT}.` };
      }
      if (hasAny(t, ['como fecho', 'fechar janela', 'fechar a janela', 'como volto', 'voltar pro inicio', 'pro inicio'])) {
        return { text: 'As bolinhas no canto da janela: 🔴 fecha, 🟡 minimiza e 🟢 maximiza. Os apps ficam no dock lá embaixo, é só clicar pra abrir de novo.' };
      }
      if (hasAny(t, ['tem jogo', 'algum jogo', 'jogar', 'joguinho', 'da pra jogar', 'paciencia'])) {
        return { text: 'Jogo não tem (ainda 👀), mas o Terminal tem uns comandos divertidos: tenta `neofetch`, `sudo` ou `ping`.', actions: [{ label: 'Abrir Terminal', app: 'terminal' }] };
      }
      return {
        text: 'O LucasOS funciona como um computador: os apps ficam no dock lá embaixo. Alguns destaques:',
        list: ['Sobre mim e Currículo: o perfil do Lucas', 'Arquivos: projetos e documentos', 'Terminal: comandos como `help`, `skills` e `chat`', 'Mensagens: este chat 😄', 'Ajustes: papel de parede e tema', 'Dá pra arrastar, redimensionar e encaixar as janelas nas bordas da tela'],
        actions: [{ label: 'Abrir Terminal', app: 'terminal' }, { label: 'Abrir Ajustes', app: 'settings' }],
      };
    },
  },
  /* ---------- sobre o bot ---------- */
  {
    id: 'bot',
    kw: ['robo', 'bot', 'chatbot', 'ia', 'inteligencia artificial', 'chatgpt', 'gpt', 'humano', 'pessoa de verdade', 'pessoa real', 'e voce mesmo', 'quem esta falando', 'quem ta falando', 'voce e real', 'voce e o lucas', 'to falando com quem', 'estou falando com quem', 'falando com o lucas', 'voce e uma ia', 'resposta automatica', 'voce e automatico', 'maquina', 'e o proprio lucas', 'e o lucas mesmo'],
    answer: (t, ctx) => ({
      text: pick('bot', [
        `Sou um assistente automático, sem inteligência artificial: respondo com base no currículo do ${first}.\nSe quiser falar com ele de verdade, ${SEND_HINT}: ele recebe tudo por e-mail.`,
        `Não sou o ${first}, sou o robozinho dele 🤖 Funciono com respostas prontas, baseadas no currículo.\nPara falar com o ${first} em pessoa, ${SEND_HINT}.`,
      ]),
      suggestions: suggest(ctx, ['Como falar com ele?', 'O que você sabe fazer?']),
    }),
  },
  {
    id: 'name',
    kw: ['seu nome', 'qual seu nome', 'qual o seu nome', 'como voce se chama', 'como te chamo', 'voce tem nome', 'te chamam', 'quem e voce', 'o que e voce', 'quem voce e'],
    answer: (t) => ({
      text: hasAny(t, ['quem e voce', 'o que e voce', 'quem voce e'])
        ? `Sou o ${BOT_NAME} 🤖 Um assistente automático que responde sobre o ${first} com base no currículo dele.`
        : pick('name', [`Pode me chamar de ${BOT_NAME} 🙂 Nome criativo, né?`, `Sou o ${BOT_NAME}. O ${first} ainda não me deu um nome mais legal 😅`]),
    }),
  },
  {
    id: 'help',
    kw: ['ajuda', 'me ajuda', 'help', 'socorro', 'o que voce faz', 'o que voce sabe', 'o que voce sabe fazer', 'o que posso perguntar', 'o que eu posso perguntar', 'que posso perguntar', 'opcoes', 'menu', 'comandos', 'como funciona', 'como usar', 'pode me ajudar', 'voce pode me ajudar', 'duvida', 'tenho uma duvida', 'uma pergunta', 'posso perguntar', 'posso fazer uma pergunta', 'o que voce responde', 'quais assuntos'],
    answer: (t, ctx) => ({
      text: pick('help', ['Claro! Você pode me perguntar sobre:', 'Pode perguntar à vontade! Sei responder sobre:', 'Com prazer! Alguns assuntos que eu domino:']),
      list: [
        `Trabalho atual do ${first} e o que ele faz no dia a dia`,
        'Formação, cursos e certificações',
        'Habilidades (ex.: “sabe MikroTik?”, “mexe com React?”)',
        'Projetos e este site',
        'Currículo em PDF e formas de contato',
        'Vagas, disponibilidade e modelo de trabalho',
        'E papo furado também 😄 (piadas, como estou, que horas são…)',
      ],
      suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4),
    }),
  },
  {
    id: 'whatDoing',
    kw: ['o que voce ta fazendo', 'o que voce esta fazendo', 'fazendo o que', 'ta fazendo o que', 'esta fazendo o que', 'o que voce faz o dia todo', 'ta ocupado', 'esta ocupado'],
    answer: () => ({ text: pick('doing', ['Tô aqui esperando visitas e respondendo sobre o Lucas 😄 E você?', 'Agora? Conversando com você! Antes disso, contando pixels no papel de parede 🖼️', 'Vigiando o dock e esperando perguntas 👀']) }),
  },
  {
    id: 'presence',
    kw: ['ta ai', 'esta ai', 'voce ta ai', 'voce esta ai', 'alguem ai', 'tem alguem ai', 'alo', 'oi oi', 'cade voce', 'ta online', 'esta online', 'ta vivo'],
    answer: (t) => /(lucas|ele )/.test(t + ' ') ? { text: `O ${first} não acompanha este chat ao vivo 🙂 Mas se você ${SEND_HINT.replace('envie', 'enviar')}, ele recebe por e-mail e responde.` } : ({ text: pick('presence', ['Tô aqui sim! 👋 Pode perguntar.', 'Presente! 🙋 Sempre online. Em que posso ajudar?', 'Aqui! Respondo na hora 😄']) }),
  },
  /* ---------- papo ---------- */
  {
    id: 'languages',
    kw: ['ingles', 'espanhol', 'idiomas', 'idioma', 'fala ingles', 'english', 'lingua', 'linguas', 'alemao', 'italiano', 'frances', 'fala outra lingua', 'bilingue'],
    answer: (t, ctx) => notInResume('Idiomas', ctx),
  },
  {
    id: 'future',
    kw: ['planos', 'futuro', 'daqui 5 anos', 'daqui a 5 anos', 'onde se ve', 'meta', 'metas', 'sonho', 'carreira', 'quer crescer', 'pretende'],
    answer: (t, ctx) => ({
      text: `Pelo currículo, o objetivo do ${first} é ${lowerFirst(profile.objective)}\nPlanos mais longos, só ele pode contar 😉`,
      suggestions: suggest(ctx, ['Está aberto a vagas?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'whyit',
    kw: ['por que ti', 'por que tecnologia', 'por que escolheu', 'escolheu ti', 'gosta de ti', 'gosta de tecnologia', 'como comecou', 'como entrou na ti', 'paixao', 'por que informatica'],
    answer: (t, ctx) => ({
      text: `A história de como o ${first} entrou na TI não está no currículo, mas dá pra ver o caminho: formação em ADS, cursos de redes e cibersegurança na Cisco e hoje ${lowerFirst(job.role)} na ${job.company}.\nA história completa ele mesmo conta melhor 😉`,
      suggestions: suggest(ctx, ['Como falar com ele?', 'Quais projetos ele fez?']),
    }),
  },
  {
    id: 'age',
    kw: ['idade', 'quantos anos', 'qual sua idade', 'qual a idade', 'aniversario', 'nasceu', 'quando nasceu', 'ano de nascimento', 'e de que ano', 'quantos anos ele tem', 'e novo', 'e velho', 'e jovem'],
    answer: (t, ctx) => ({
      text: `A idade do ${first} não está no currículo, então não vou chutar 😄 O que eu sei é que ele trabalha como ${job.role} e é formado em ADS.`,
      suggestions: suggest(ctx, ['Onde o Lucas trabalha?']),
    }),
  },
  {
    id: 'personal',
    kw: ['hobby', 'hobbies', 'gosta de fazer', 'o que gosta', 'gosta de que', 'tempo livre', 'faz no fim de semana', 'faz no final de semana', 'qual time', 'que time', 'time de futebol', 'futebol', 'torce', 'torce pra', 'namorada', 'namorado', 'namora', 'casado', 'solteiro', 'esposa', 'noiva', 'filhos', 'tem filho', 'familia', 'pets', 'cachorro', 'gato', 'musica', 'banda', 'jogos', 'games', 'joga', 'videogame', 'series', 'filmes', 'filme', 'netflix', 'anime', 'comida favorita', 'signo', 'religiao', 'religioso', 'acredita em deus', 'igreja', 'crente', 'cristao', 'catolico', 'evangelico', 'ateu', 'politica', 'governo', 'esquerda', 'direita', 'lula', 'bolsonaro', 'petista', 'bolsonarista', 'vota', 'votou', 'eleicao', 'partido', 'altura', 'ele e alto', 'foto dele', 'fotos dele', 'mora sozinho', 'mora com', 'calca', 'numero ele calca', 'aparencia', 'lindo', 'bonito', 'feio', 'gay', 'hetero', 'fuma', 'bebe', 'cerveja', 'academia', 'treina', 'gosta de ler', 'cozinha', 'viaja', 'praia', 'tatuagem'],
    answer: (t, ctx) => ({
      text: /(religiao|religioso|deus|igreja|crente|cristao|catolico|evangelico|ateu|politica|governo|esquerda|direita|lula|bolsonaro|petista|bolsonarista|vota|votou|eleicao|partido)/.test(t)
        ? `Política e religião são assuntos pessoais e não estão no currículo, então fico de fora dessa 🙂 Posso falar do lado profissional do ${first}!`
        : pick('personal', [
            `Ah, isso é pessoal e não está no currículo 😄 Eu só sei do lado profissional do ${first}.\nSe quiser conhecê-lo melhor, mande uma mensagem pra ele!`,
            `Boa pergunta, mas eu sou só o assistente profissional dele 🤐 Não tenho essa informação.\nPergunte direto ao ${first}: ${SEND_HINT}.`,
            `Essa eu não sei! Só conheço o ${first} pelo currículo 📄 Mas pode perguntar a ele mesmo.`,
          ]),
      suggestions: suggest(ctx, ['Quais as habilidades?', 'Como falar com ele?']),
    }),
  },
  {
    id: 'compliment',
    kw: ['incrivel', 'muito bom', 'muito boa', 'ficou bom', 'ficou top', 'ficou lindo', 'ficou incrivel', 'ficou muito bom', 'ficou show', 'lindo', 'bonito', 'perfeito', 'sensacional', 'parabens', 'curti', 'gostei', 'amei', 'adorei', 'que daora', 'daora', 'brabo', 'braba', 'monstro', 'genial', 'impressionante', 'caprichado', 'show de bola', 'muito legal', 'top demais', 'muito top', 'super top', 'mandou bem', 'arrasou', 'excelente', 'maravilhoso', 'criativo', 'nada mal', 'nao e ruim', 'bem feito', 'que massa', 'massa demais', 'irado', 'sinistro', 'insano', 'fantastico', 'nota 10', 'nota mil', 'melhor bot', 'bot bom', 'voce e rapido', 'voce e engracado', 'voce e inteligente', 'codigo bem organizado'],
    answer: (t, ctx) => ({
      text: pick('compl', [
        `Valeu! 😊 Vou contar pro ${first}, ele vai ficar feliz.`,
        `Obrigado! 🙌 O ${first} caprichou mesmo. Se quiser, mande um elogio direto pra ele: ${SEND_HINT}.`,
        'Fico sem graça assim 😳 Obrigado! Explora os outros apps também, tem o terminal com uns comandos escondidos.',
      ]),
      suggestions: suggest(ctx, ['Como esse site foi feito?', 'Quais projetos ele fez?']),
    }),
  },
  {
    id: 'love',
    kw: ['te amo', 'eu te amo', 'amo voce', 'casa comigo', 'quer namorar', 'namora comigo', 'voce e lindo', 'voce e fofo', 'fofo', 'fofinho', 'gosta de mim', 'voce gosta de mim', 'meu amigo', 'somos amigos'],
    answer: () => ({ text: pick('love', ['Ownt 🥹 Mas sou só um monte de if/else. Nosso amor seria impossível.', 'Que fofo! 💙 Mas meu coração é de silício.', 'Claro que gosto! Você é meu visitante favorito de hoje 😄']) }),
  },
  {
    id: 'joke',
    kw: ['piada', 'conta uma piada', 'outra piada', 'mais uma piada', 'engracado', 'humor', 'me faz rir', 'algo engracado', 'charada', 'trocadilho'],
    answer: (t, ctx) => ({
      text: pick('joke', [
        'Já tentou desligar e ligar de novo? 😄\n…é piada, mas funciona mais do que deveria.',
        'Por que o computador foi ao médico?\nPorque estava com vírus 🦠💻',
        'Existem 10 tipos de pessoas: as que entendem binário e as que não entendem.',
        'O técnico de TI chega em casa e perguntam: “Como foi o dia?”\nEle responde: “Já tentou reiniciar?” 😅',
        'Qual o atalho favorito do programador?\nO Ctrl+Z: dá pra voltar atrás de tudo.',
        'Por que o Wi-Fi terminou o namoro?\nFaltou conexão 💔📶',
        'O que o cabo de rede disse pro outro?\n“A gente tem uma conexão especial.” 🔌',
        'Por que o programador usa óculos?\nPorque ele não C# 🤓',
        'Qual é o café favorito do Java?\nNenhum, ele já é um café ☕',
      ]),
      after: pick('joke-after', ['Quer outra?', 'Conto mais uma?', '']),
      suggestions: ['Conta outra', ...suggest(ctx, ['Onde o Lucas trabalha?'], 2)],
      offer: 'joke',
    }),
  },
  {
    id: 'bored',
    kw: ['entediado', 'entediada', 'tedio', 'sem nada pra fazer', 'nada pra fazer', 'me diverte', 'algo legal', 'surpresa', 'easter egg', 'segredo', 'segredos', 'me conta um segredo', 'curiosidade', 'me conta uma curiosidade', 'fato curioso'],
    answer: () => ({
      text: pick('bored', [
        'Dica secreta 🤫: abra o Terminal e tente `neofetch`, `sudo` ou `ping`. Também dá pra trocar o papel de parede em Ajustes.',
        'Curiosidade: dá pra arrastar uma janela até a borda da tela que ela se encaixa sozinha ✨ E clicando no relógio aparece a central de notificações.',
        'Sabia que o Terminal tem um comando `chat`? Dá pra falar comigo por lá também 😄',
      ]),
      actions: [{ label: 'Abrir Terminal', app: 'terminal' }],
    }),
  },
  {
    id: 'time',
    kw: ['que horas sao', 'que hora e', 'que horas', 'hora certa', 'horario agora', 'sabe as horas', 'tem horas'],
    answer: () => {
      const h = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return { text: pick('time', [`Agora são ${h} ⏰`, `Pelo meu relógio, ${h}. Tá no canto da tela também 😉`]) };
    },
  },
  {
    id: 'date',
    kw: ['que dia e hoje', 'que dia e', 'data de hoje', 'qual a data', 'que dia hoje', 'dia de hoje', 'que dia e amanha', 'amanha e que dia', 'que mes', 'qual mes', 'mes estamos', 'que ano', 'qual o ano', 'ano estamos', 'que dia da semana', 'hoje e feriado', 'feriado'],
    answer: (t) => {
      const d = new Date();
      const long = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      if (has(t, 'feriado')) return { text: 'Não tenho calendário de feriados aqui 😅 Mas o calendário do mês aparece clicando no relógio lá em cima!' };
      if (has(t, 'amanha')) {
        d.setDate(d.getDate() + 1);
        return { text: `Amanhã é ${d.toLocaleDateString('pt-BR', long)} 📅` };
      }
      if (hasAny(t, ['que mes', 'qual mes', 'mes estamos'])) return { text: `Estamos em ${d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} 📅` };
      if (hasAny(t, ['que ano', 'qual o ano', 'ano estamos'])) return { text: `Estamos em ${d.getFullYear()} 📅` };
      return { text: `Hoje é ${d.toLocaleDateString('pt-BR', long)} 📅` };
    },
  },
  {
    id: 'weather',
    kw: ['tempo hoje', 'como ta o tempo', 'como esta o tempo', 'o tempo ai', 'tempo ai', 'previsao do tempo', 'vai chover', 'clima', 'calor', 'frio', 'chovendo', 'chuva', 'chover', 'sol', 'ta sol', 'temperatura', 'nublado'],
    answer: () => ({ text: pick('weather', ['Não tenho janela aqui dentro 😅 Mas por esse papel de parede, parece um dia bonito!', 'Aqui no LucasOS o clima é sempre o mesmo: 0 bugs e céu limpo ☀️ Lá fora eu não sei dizer!']) }),
  },
  {
    id: 'offtopic',
    kw: ['capital', 'presidente', 'quem ganhou', 'copa', 'receita', 'traduz', 'traduzir', 'significado', 'o que significa', 'quem descobriu', 'quantos habitantes', 'bitcoin', 'dolar', 'cotacao', 'noticias', 'jogo de ontem', 'recomenda', 'me indica', 'qual o melhor celular', 'onde comprar', 'brasileirao', 'campeonato', 'quem vai ganhar', 'raiz de'],
    answer: (t, ctx) => ({
      text: pick('offtopic', [`Isso foge do meu assunto 😅 Eu só sei responder sobre o ${first}, o trabalho e o currículo dele.`, `Aí você me pegou! Sou especialista em um assunto só: o ${first} 😄`]),
      suggestions: suggest(ctx, DEFAULT_SUGGESTIONS),
    }),
  },
  {
    id: 'fun',
    kw: ['ping', 'sudo', 'hello world', '42', 'sentido da vida', 'teste', 'testando', 'test', 'matrix', 'rm rf', 'ls', 'neofetch'],
    answer: (t) => {
      if (has(t, 'ping')) return { text: 'pong 🏓 (latência: 0 ms, sou rápido)' };
      if (has(t, 'sudo') || has(t, 'rm rf')) return { text: 'Usuário não está no arquivo sudoers. Este incidente será reportado 🚨😄\nPra brincar de verdade, tenta no Terminal.', actions: [{ label: 'Abrir Terminal', app: 'terminal' }] };
      if (has(t, '42') || has(t, 'sentido da vida')) return { text: '42. Todo mundo sabe 🌌' };
      if (hasAny(t, ['ls', 'neofetch'])) return { text: 'Isso é comando de Terminal! Abre ele e digita lá 😉', actions: [{ label: 'Abrir Terminal', app: 'terminal' }] };
      if (has(t, 'matrix')) return { text: 'Pílula azul ou vermelha? 💊 Aqui só tem a do LucasOS.' };
      if (has(t, 'hello world')) return { text: 'console.log("Hello, World!") 👋 Clássico.' };
      return { text: pick('test', ['Testando 1, 2, 3… tudo funcionando ✅', 'Recebi! 📡 Conexão OK.']) };
    },
  },
  {
    id: 'thanks',
    kw: ['obrigado', 'obrigada', 'muito obrigado', 'muito obrigada', 'valeu', 'agradeco', 'brigado', 'brigada', 'grato', 'grata', 'tamo junto', 'thanks', 'thank you', 'valeu mesmo', 'ajudou', 'agradeco a atencao', 'obrigado pela atencao', 'obrigada pela atencao', 'perfeito obrigado', 'perfeito obrigada', 'entendi obrigado', 'entendi valeu', 'pela ajuda', 'obrigado pela ajuda', 'obrigada pela ajuda', 'valeu pela ajuda'],
    answer: () => ({ text: pick('thanks', [`De nada! Se quiser, ${SEND_HINT}. Ele recebe por e-mail e te responde.`, 'Por nada! 😊 Qualquer coisa, é só chamar.', 'Imagina! Foi um prazer 🙌']) }),
  },
  {
    id: 'bye',
    kw: ['tchau', 'ate mais', 'ate logo', 'ate breve', 'falou', 'adeus', 'vou nessa', 'ate a proxima', 'ate amanha', 'ate', 'fui', 'abraco', 'beijos', 'partiu', 'vou indo', 'preciso ir', 'tenho que ir', 'durma bem', 'dorme bem', 'fica com deus', 'fique com deus', 'bom descanso', 'boa semana', 'bom fim de semana', 'bom final de semana', 'ate outro dia', 'see you', 'aguardo', 'fico no aguardo', 'aguardo retorno', 'aguardo o contato', 'vou pensar', 'depois eu volto', 'volto depois', 'depois volto', 'qualquer coisa eu volto', 'vou dormir', 'good bye', 'goodbye'],
    answer: () => ({ text: pick('bye', ['Até mais! 👋 Obrigado pela visita ao LucasOS.', `Tchau! Foi bom conversar 😊 Não esquece: dá pra mandar essa conversa pro ${first} pelo botão no topo.`, 'Valeu pela visita! Volte sempre 🖥️✨']) }),
  },
  {
    id: 'student',
    kw: ['sou estudante', 'estudo ti', 'estudo programacao', 'faco faculdade', 'to estudando', 'estou estudando', 'to aprendendo', 'estou aprendendo', 'quero entrar na ti', 'quero trabalhar com ti', 'to procurando emprego', 'estou procurando emprego', 'procurando emprego tambem', 'to desempregado', 'estou desempregado', 'to sem emprego', 'estou sem emprego', 'to procurando trampo', 'quero ganhar experiencia', 'comecando na ti', 'alguma dica', 'tem alguma dica', 'me da uma dica', 'dica pra quem', 'faco ads', 'faco ti'],
    answer: (t, ctx) => ({
      text: pick('student', [
        /(procurando|desempregad|sem emprego)/.test(t) ? `Boa sorte na busca! 💪 Uma dica tirada do caminho do ${first}: cursos gratuitos (como os da Cisco Networking Academy) e projetos no GitHub ajudam muito a mostrar o que você sabe.` : `Que massa! 🚀 O ${first} também passou por isso: é formado em ADS e fez cursos de redes e cibersegurança na Cisco Networking Academy.\nUma dica que dá pra tirar do caminho dele: prática + projetos no GitHub (este site é um deles 😉).`,
        `Boa! Bem-vindo(a) à TI 💻 O caminho do ${first} foi ADS + cursos da Cisco NetAcad + prática no suporte.\nSe quiser trocar uma ideia com ele, ${SEND_HINT}.`,
      ]),
      suggestions: suggest(ctx, ['Tem certificações?', 'Quais projetos ele fez?']),
    }),
  },
  {
    id: 'greet',
    kw: ['oi', 'ola', 'oie', 'opa', 'eae', 'eai', 'e ai', 'iae', 'hey', 'hello', 'hi', 'bom dia', 'boa tarde', 'boa noite', 'salve', 'fala', 'fala ai', 'fala mano', 'fala lucas', 'fala voce', 'fala meu', 'yo', 'saudacoes', 'buenas', 'boas', 'oi oi', 'hola', 'coe'],
    answer: (t, ctx) => {
      const how = hasAny(t, HOW_ARE_YOU);
      const mirror = ['bom dia', 'boa tarde', 'boa noite'].find((g) => has(t, g));
      const g = mirror ? `${cap(mirror)}! ` : pick('hi', ['Olá! ', 'Oi! ', 'Opa! ']);
      if (ctx.seen.has('greet')) {
        return {
          text: (how ? `${g}${botFineLine()} ` : mirror ? g : '') + pick('greet-again', ['Oi de novo! 😄 No que mais posso ajudar?', 'Opa, tô por aqui! Quer saber mais alguma coisa?']),
          suggestions: suggest(ctx),
        };
      }
      const askBack = !how && Math.random() < 0.5;
      return {
        text:
          `${g}👋 ` +
          (how ? 'Tudo ótimo por aqui, obrigado por perguntar! E com você?\n' : askBack ? 'Tudo certo? ' : '') +
          pick('greet', [
            `Eu sou o assistente automático do ${first}. Posso falar da experiência, formação e habilidades dele, ou te passar o contato.`,
            `Sou o assistente do ${first} aqui no LucasOS. Pergunte o que quiser sobre o trabalho, a formação ou as habilidades dele.`,
            `Aqui é o assistente do ${first} 🤖 Sei tudo que está no currículo dele. Por onde quer começar?`,
          ]),
        suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4),
        offer: how || askBack ? 'howareyou' : undefined,
      };
    },
  },
  {
    id: 'howareyou',
    kw: ['de boa', 'tranquilo', 'tudo bem', 'tudo bom', 'como vai', 'como voce esta', 'como voce ta', 'como esta', 'como ta', 'tudo certo', 'tudo tranquilo', 'tudo joia', 'td bem', 'beleza', 'suave', 'como andam as coisas', 'quais as novidades', 'novidades', 'como foi seu dia', 'como vai voce', 'como voce vai', 'tudo em cima', 'tudo na paz', 'firmeza', 'como estamos', 'joia'],
    answer: () => ({
      text: pick('how', ['Tudo ótimo por aqui! Sem bugs, sem travar e com o café em dia ☕ E com você?', 'Tudo certo! Rodando liso, 0% de CPU 😄 E você, tudo bem?', 'Tô bem sim, obrigado! Sempre online. E aí, como você está?']),
      offer: 'howareyou',
    }),
  },
];
const INTENT_BY_ID = Object.fromEntries(INTENTS.map((i) => [i.id, i]));
const HOW_ARE_YOU = INTENT_BY_ID.howareyou.kw.filter((k) => !['beleza', 'suave', 'novidades', 'joia', 'firmeza', 'de boa', 'tranquilo'].includes(k));

/* ---------- estados, reações e respostas curtas (fora da pontuação) ---------- */
const FINE = ['to bem', 'estou bem', 'tudo sim', 'tudo otimo', 'tudo joia', 'tudo bem sim', 'bem e voce', 'bem tambem', 'tranquilo', 'otimo', 'de boa', 'to de boa', 'suave', 'na paz', 'tudo em ordem', 'bem', 'beleza', 'tudo certo', 'tudo bem', 'tudo bom', 'melhor agora', 'firmeza', 'joia', 'tudo', 'vou bem', 'muito bem', 'to otimo', 'estou otimo', 'to feliz', 'estou feliz', 'dia bom', 'foi um dia bom', 'dia otimo', 'animado', 'animada', 'tudo certo por aqui', 'tudo tranquilo', 'sim', 'de boas', 'otimo', 'tudo otimo'];
const BAD = ['to mal', 'estou mal', 'nao to bem', 'nao estou bem', 'nao muito', 'mais ou menos', 'cansado', 'cansada', 'exausto', 'exausta', 'triste', 'estressado', 'estressada', 'dia ruim', 'dia dificil', 'pessimo', 'horrivel', 'desanimado', 'desanimada', 'puxado', 'corrido', 'dia corrido', 'dia puxado', 'ta foda', 'trabalhei muito', 'to morto', 'to morta', 'morto', 'sono', 'to com sono', 'fome', 'to com fome', 'preguica', 'to com preguica', 'doente', 'gripado', 'gripada', 'mal', 'vou levando', 'levando', 'na luta', 'sobrevivendo', 'indo', 'aquela coisa', 'ja tive dias melhores', 'cansativo', 'correria', 'na correria', 'bem nao', 'nao muito bem'];
const STATE_CTX = /(^| )(to|estou|tava|estava|hoje|meu dia|aqui|eu)( |$)/;
const RETURN_Q = ['e voce', 'e com voce', 'e contigo', 'e por ai', 'e voce tudo bem', 'e voce como vai', 'e voce como esta', 'e voce como ta', 'e ai voce', 'voce tambem', 'e o senhor', 'e a senhora'];

function userFineAnswer(t, ctx) {
  const back = hasAny(t, RETURN_Q);
  return {
    intent: 'userFine',
    text:
      (back ? `${botFineLine()} ` : '') +
      pick('fine', ['Que bom! 😄 ', 'Boa! Fico feliz. ', 'Show! ']) +
      pick('fine2', [`Quer saber algo sobre o ${first}?`, `Em que posso ajudar? Posso contar sobre o trabalho, a formação ou as habilidades do ${first}.`, 'O que te trouxe até o LucasOS?']),
    suggestions: suggest(ctx, DEFAULT_SUGGESTIONS),
  };
}

function userBadAnswer(t, ctx) {
  const back = hasAny(t, RETURN_Q);
  let text;
  if (has(t, 'fome')) text = pick('hungry', ['Vai lá comer alguma coisa! 🍕 Eu fico aqui esperando.', 'Fome não dá pra resolver por aqui 😅 Mas o currículo do Lucas eu sirvo quentinho!']);
  else if (has(t, 'sono')) text = pick('sleepy', ['Um café resolve? ☕ Ou uma soneca rápida 😴', 'Sono é bug de hardware humano 😄 Café é o patch.']);
  else if (hasAny(t, ['vou levando', 'levando', 'na luta', 'sobrevivendo', 'indo', 'aquela coisa', 'mais ou menos'])) text = pick('meh', ['Faz parte! 💪 Bora que dá.', 'Entendo, tem dias assim. Força aí! 💪']);
  else
    text = pick('bad', [
      'Poxa, sinto muito 😕 Espero que o dia melhore! Se ajudar, tem um terminal aqui com uns comandos divertidos 😉',
      'Ah, que pena… Dias assim acontecem. Já tentou desligar e ligar de novo? 😅 Brincadeira, força aí!',
      'Poxa 😕 Respira fundo, toma uma água. Se quiser, explora o LucasOS com calma, sem pressa nenhuma.',
    ]);
  return { intent: 'userBad', text: (back ? 'Por aqui tudo certo, valeu por perguntar! ' : '') + text, suggestions: suggest(ctx, ['Conta uma piada', 'Como esse site foi feito?']) };
}

// reações curtas → respostas próprias
const ACK_REPLIES = ['👍 Quer saber mais alguma coisa?', 'Show! Posso ajudar em mais algo?', 'Beleza! Tem mais alguma dúvida?', 'Fechou 👌 Se quiser, explora as sugestões abaixo.'];
const REACTIONS = [
  ['good', ['que bom', 'que bom saber', 'fico feliz', 'que otimo', 'ainda bem', 'que bom ouvir isso'], ['😊 Quer saber mais alguma coisa?', 'Né? 😄 Posso ajudar em mais algo?']],
  ['pity', ['que pena', 'pena', 'poxa', 'puts', 'putz', 'que triste', 'nossa que pena'], ['Pois é 😕 Posso ajudar em outra coisa?', 'Poxa… mas bora que tem mais coisa pra ver 😄']],
  ['sorry', ['foi mal', 'desculpa', 'desculpe', 'perdao', 'sorry', 'me desculpa', 'brincadeira', 'zoeira', 'zuera', 'to brincando', 'so zoando'], ['Tranquilo 😄 Sem problemas!', 'Relaxa, tá tudo certo 😄']],
  ['nice', ['prazer', 'muito prazer', 'prazer em conhecer', 'prazer em te conhecer'], ['O prazer é meu! 😊', 'Prazer! 🤝 Em que posso ajudar?']],
  ['really', ['serio', 'jura', 'mentira', 'e mesmo', 'e serio', 'verdade', 'serio mesmo'], ['Sério! 😄 Quer saber mais?', 'Juro! Tá tudo no currículo dele 📄']],
  ['wow', ['nossa', 'uau', 'wow', 'caramba', 'eita', 'vish', 'meu deus', 'caraca', 'oloco', 'mano do ceu', 'aff', 'affs', 'so que nao'], ['😄', 'Né?! 😄 Quer saber mais alguma coisa?', 'Pois é! 😄']],
  ['ack', ['interessante', 'legal', 'que legal', 'ah que legal', 'show', 'top', 'massa', 'daora', 'bacana', 'maneiro', 'fechou', 'fechado', 'beleza entao', 'ok entao', 'entendo', 'compreendo', 'compreendi', 'entendi', 'ok', 'certo', 'ta bom', 'ta', 'ah ta', 'ata', 'ah', 'hm', 'hmm', 'humm', 'beleza', 'joia', 'certinho', 'saquei', 'sei', 'pode crer', 'ta ligado', 'boa', 'opa beleza', 'beleza entao', 'perfeito', 'isso', 'isso ai', 'exato', 'demorou', 'firmeza', 'suave', 'de boa', 'tranquilo', 'ok obrigado', 'ah beleza', 'ah ok', 'okay'], ACK_REPLIES],
];
const REACTION_WORDS = REACTIONS.flatMap(([, kws]) => kws);
const reactionAnswer = (r, ctx) => ({ intent: 'ack', text: pick('react-' + r[0], r[2]), suggestions: suggest(ctx) });

const CLARIFY = ['nao entendi', 'nao entendi nada', 'como assim', 'explica melhor', 'explica de novo', 'explica', 'hein', 'que', 'o que', 'por que', 'que isso', 'o que isso', 'nao saquei', 'como e que e'];
const CLOSING = ['so isso', 'era isso', 'e so isso', 'e isso', 'chega', 'por hoje e so', 'por enquanto e isso', 'acabou', 'era so isso', 'so isso mesmo', 'mais nada', 'nada mais', 'ja deu'];
const YES = ['sim', 'quero', 'pode ser', 'claro', 'bora', 'manda', 'com certeza', 'pode', 'por favor', 'yes', 'positivo', 'quero sim', 'sim por favor', 'manda ai', 'quero ver', 'pode mandar', 'claro que sim', 'sim quero', 'vamos', 'vai', 'manda bala', 'sim claro', 'hmm sim', 'ok pode ser', 'mostra', 'pode mostrar', 'yes please', 'ok quero'];
const NO = ['nao', 'nao obrigado', 'nao obrigada', 'agora nao', 'nao precisa', 'deixa', 'deixa pra la', 'nada', 'nao quero', 'negativo', 'nope', 'nem', 'nao valeu', 'agora nao obrigado', 'agora nao obrigada', 'nao por enquanto', 'nada nao', 'nao nada', 'to so olhando', 'so olhando', 'so passando', 'so curiosidade', 'so vendo', 'to so vendo', 'so dando uma olhada', 'sei la', 'nao sei', 'tanto faz'];
const MORE = ['mais', 'conta mais', 'fala mais', 'me conta mais', 'mais detalhes', 'detalha', 'continua', 'e', 'e entao', 'e dai', 'que mais', 'o que mais', 'algo mais', 'mais alguma coisa', 'e mais', 'mais coisas', 'tipo o que', 'quero saber mais', 'me fala mais', 'tem mais', 'e depois', 'e agora'];
const AGAIN = ['conta outra', 'outra', 'mais uma', 'de novo', 'outra vez', 'mais'];
const CRITICISM = ['nao gostei', 'nao curti', 'nem gostei', 'nem curti', 'sem graca', 'fraca', 'fraquinha', 'essa foi ruim', 'piada ruim', 'que piada ruim', 'foi ruim', 'nao teve graca', 'horrivel essa', 'pessima', 'pessimo', 'ruim', 'muito ruim', 'nao ficou bom', 'feio', 'mal feito', 'chato', 'que chato', 'paia', 'meh'];
const PROFANITY = ['burro', 'idiota', 'inutil', 'lixo', 'merda', 'porcaria', 'bosta', 'droga', 'cala a boca', 'cala boca', 'nao serve pra nada', 'imbecil', 'otario', 'fdp', 'vtnc', 'pqp', 'caralho', 'porra', 'vsf', 'tnc', 'tomar no', 'tomar no cu', 'foda se', 'fodase', 'fuder', 'foder', 'puta', 'filho da puta', 'arrombado', 'babaca', 'bot lixo', 'cu', 'desgraca', 'desgracado', 'retardado', 'estupido', 'vai se ferrar', 'se ferra', 'escroto', 'trouxa', 'vai se f', 'vai tomar'];
const HACK = /(^| )(hackear|hackeia|hackeie|hackea|hackers? de|invadir|invadir|invade|invadi|senha|senhas|crackear|ddos|derrubar o site|phishing|clonar)( |$)/;
const ENGLISH_WORDS = new Set(['does', 'he', 'his', 'him', 'is', 'what', 'where', 'who', 'how', 'can', 'i', 'hire', 'work', 'works', 'speak', 'english', 'available', 'contact', 'from', 'live', 'lives', 'the', 'you', 'are', 'about', 'tell', 'please', 'experience', 'know', 'reach', 'your', 'there', 'job', 'skills', 'resume', 'his', 'it', 'an', 'need', 'want', 'looking']);
const ENGLISH_STRONG = new Set(['does', 'he', 'his', 'him', 'is', 'what', 'where', 'who', 'how', 'can', 'the', 'you', 'are', 'your', 'i']);

function englishAnswer(t) {
  const words = t.split(' ');
  const hits = words.filter((w) => ENGLISH_WORDS.has(w)).length;
  if (hits < 2 || hits / words.length < 0.5 || !words.some((w) => ENGLISH_STRONG.has(w))) return null;
  let text = `Hi! 👋 I'm ${first}'s automatic assistant and I answer in Portuguese, but here's a quick summary:\n${first} works as an IT Assistant at ${job.company} (since ${since}). He has a degree in Systems Analysis and Development (Estácio) and took Cisco Networking Academy courses in Networking Basics and Cybersecurity. He lives in Guabiruba, SC, Brazil.\nContact: ${profile.email} · LinkedIn: linkedin.com/in/${linkedinUser}`;
  if (/(speak|english)/.test(t)) text = `Languages aren't listed on ${first}'s résumé, so I can't confirm that. Feel free to ask him directly: ${profile.email} 🙂`;
  return { intent: 'english', text, actions: [{ label: 'Email', app: 'mail' }, { label: 'LinkedIn', href: profile.links.linkedin }] };
}

function mathAnswer(raw) {
  const m = raw.replace(/,/g, '.').match(/(-?\d+(?:\.\d+)?)\s*([+\-*x×/÷])\s*(-?\d+(?:\.\d+)?)/i);
  if (!m) return null;
  const asked = /(quanto|calcula|resultado)/i.test(raw);
  if (!asked && !/^\s*-?\d+(?:\.\d+)?\s*[+*x×/÷]\s*-?\d+(?:\.\d+)?\s*[=?]*\s*$/i.test(raw.replace(/,/g, '.'))) return null;
  const a = parseFloat(m[1]);
  const b = parseFloat(m[3]);
  const op = m[2].toLowerCase();
  if (op === '/' || op === '÷') {
    if (b === 0) return { intent: 'math', text: 'Divisão por zero? Aí você quer travar o sistema 😅' };
  }
  const r = op === '+' ? a + b : op === '-' ? a - b : op === '/' || op === '÷' ? a / b : a * b;
  const out = String(Number.isInteger(r) ? r : Math.round(r * 1e6) / 1e6).replace('.', ',');
  return { intent: 'math', text: pick('math', [`${out} 🧮`, `Dá ${out}. Tem uma Calculadora no dock também 😉`]), actions: [{ label: 'Abrir Calculadora', app: 'calculator' }] };
}

/* =================== contexto da conversa =================== */
function makeCtx(history = []) {
  const bots = history.filter((m) => m.from === 'bot');
  const last = bots[bots.length - 1];
  const users = history.filter((m) => m.from === 'me');
  return {
    lastIntent: last?.intent,
    lastOffer: last?.offer,
    seen: new Set(bots.map((m) => m.intent).filter(Boolean)),
    asked: new Set(users.map((m) => norm(m.text || ''))),
    lastUser: users[users.length - 1]?.text,
    jokeCtx: ['joke', 'laugh', 'criticism'].includes(last?.intent) || last?.offer === 'joke',
  };
}

function scoreIntent(it, t) {
  if (it.match) return it.match(t) ? 3 : 0;
  let score = 0;
  for (const kw of it.kw) if (has(t, kw)) score += kw.includes(' ') ? 1 + kw.split(' ').length : 1;
  return score;
}

function bestIntent(t, skip = []) {
  let best = null;
  let bestScore = 0;
  for (const it of INTENTS) {
    if (skip.includes(it.id)) continue;
    const score = scoreIntent(it, t);
    if (score > bestScore) { best = it; bestScore = score; }
  }
  return best;
}

const run = (it, t, ctx, raw) => ({ intent: it.id, ...it.answer(t, ctx, raw) });

const finish = (ans) => {
  const out = { ...ans };
  if (!out.after) delete out.after;
  else if (!out.list?.length) { out.text += `\n${out.after}`; delete out.after; }
  if (out.suggestions && !out.suggestions.length) delete out.suggestions;
  if (!out.offer) delete out.offer;
  return out;
};

/* =================== resposta para um trecho =================== */
function answerOne(raw, t0, ctx) {
  const isQ = /\?/.test(raw);

  // risada: "kkkk" sozinho é risada; "kkk conta outra" segue sem o kkk
  const laughFree = t0.split(' ').filter((w) => !LAUGH_WORD.test(w)).join(' ');
  if (!laughFree) {
    return {
      intent: 'laugh',
      text: pick('laugh', ['😄😄', 'Hahaha, que bom que gostou!', 'kkkk 😆 Tenho mais de onde veio essa.', 'Rir é o melhor antivírus 😂']),
      suggestions: ctx.jokeCtx ? ['Conta outra', ...suggest(ctx, [], 2)] : suggest(ctx),
      offer: ctx.jokeCtx ? 'joke' : undefined,
    };
  }
  const t = laughFree;
  const words = t.split(' ');
  const short = words.length <= 4;

  // inglês
  const en = englishAnswer(t);
  if (en) return en;

  // grosseria tem prioridade (e "filho da puta" não é pergunta sobre filhos)
  if (hasAny(t, PROFANITY)) {
    return {
      intent: 'rude',
      text: pick('rude', [
        'Poxa 😅 Sou só um assistente automático, faço o que posso! Se eu não entendi algo, tenta perguntar de outro jeito.',
        `Calma, calma 😄 Sei que tenho limites. Se preferir, fale direto com o ${first}: ${SEND_HINT}.`,
        'Anotado. Vou pedir pro meu criador me dar um upgrade 🔧 Enquanto isso, posso tentar ajudar com outra coisa?',
      ]),
      suggestions: suggest(ctx, ['O que você sabe fazer?', 'Como falar com ele?']),
    };
  }
  // pedido de invasão/senha
  if (HACK.test(t)) return { intent: 'hack', text: pick('hack', ['Acesso negado 🔒 Boa tentativa! A única senha aqui é “contrata o Lucas” 😄', 'Nada de hackear ninguém por aqui 🚫 Segurança de rede é justamente uma das áreas que o Lucas estuda 😉']) };

  // conta simples ("quanto é 2+2")
  const math = mathAnswer(raw);
  if (math) return math;

  /* ---- respostas curtas que dependem do contexto ---- */
  // o bot perguntou "e com você?"
  if (ctx.lastOffer === 'howareyou' && words.length <= 8) {
    if (hasAny(t, BAD)) return userBadAnswer(t, ctx);
    if (hasAny(t, FINE) || YES.includes(t)) return userFineAnswer(t, ctx);
  }
  // logo depois da saudação: "tudo e você?", "td bem e vc"
  if (['greet', 'welcome'].includes(ctx.lastIntent) && words.length <= 6 && hasAny(t, RETURN_Q) && (hasAny(t, FINE) || hasAny(t, BAD))) {
    return hasAny(t, BAD) ? userBadAnswer(t, ctx) : userFineAnswer(t, ctx);
  }
  // devolveu a pergunta: "e você?", "e tu?", "e contigo?"
  if (RETURN_Q.includes(t)) {
    return { intent: 'botFine', text: `${botFineLine()} ${pick('fine2', [`Quer saber algo sobre o ${first}?`, 'Em que posso ajudar?'])}`, suggestions: suggest(ctx, DEFAULT_SUGGESTIONS) };
  }
  // afirmação + pergunta de volta: "estou bem, e você, tudo bem?"
  if (words.length <= 10 && hasAny(t, RETURN_Q)) {
    if (hasAny(t, ['to bem', 'estou bem', 'tudo certo', 'tudo otimo', 'tudo joia', 'bem tambem', 'tudo sim', 'vou bem', 'de boa', 'tudo bem por aqui', 'tudo certo por aqui', 'tudo tranquilo', 'sim', 'tudo', 'bem', 'otimo', 'beleza'])) return userFineAnswer(t, ctx);
    if (hasAny(t, BAD.filter((b) => b.length > 4))) return userBadAnswer(t, ctx);
  }

  // crítica leve (antes do elogio: "não curti" ≠ "curti")
  if (words.length <= 7 && hasAny(t, CRITICISM) && !hasAny(t, ['nao e ruim', 'nada mal']) && (ctx.jokeCtx || words.length <= 3 || hasAny(t, ['site', 'lucasos', 'bot', 'voce', 'chat', 'essa', 'esse', 'isso', 'piada']))) {
    return {
      intent: 'criticism',
      text: ctx.jokeCtx
        ? pick('crit-joke', ['Poxa, essa foi fraca mesmo 😅 Quer outra? Prometo caprichar.', 'Humor de TI é assim mesmo, nem sempre compila 😅 Tento outra?'])
        : pick('crit', [`Poxa! Feedback anotado 📝 Se quiser, conta pro ${first} o que pode melhorar: ${SEND_HINT}.`, `Valeu pela sinceridade! 😅 O ${first} vai gostar de saber o que dá pra melhorar: ${SEND_HINT}.`]),
      offer: ctx.jokeCtx ? 'joke' : undefined,
      suggestions: ctx.jokeCtx ? ['Conta outra', ...suggest(ctx, [], 2)] : suggest(ctx),
    };
  }

  if (short) {
    // "outra" / "conta outra"
    if (AGAIN.includes(t) && (ctx.jokeCtx || t !== 'mais')) {
      if (ctx.jokeCtx || t === 'conta outra') return run(INTENT_BY_ID.joke, t, ctx, raw);
      return { intent: 'clarify', text: `Outra o quê? 🙂 Posso contar uma piada, ou falar do trabalho, formação e habilidades do ${first}.`, suggestions: ['Conta uma piada', ...suggest(ctx, DEFAULT_SUGGESTIONS, 2)] };
    }
    if (YES.includes(t)) {
      if (ctx.lastOffer === 'howareyou') return userFineAnswer(t, ctx);
      const it = INTENT_BY_ID[ctx.lastOffer];
      if (it) return run(it, t, ctx, raw);
      return { intent: 'yes', text: 'Beleza! Sobre o que você quer saber?', suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4) };
    }
    if (CLOSING.includes(t)) {
      return { intent: 'closing', text: ctx.jokeCtx && t === 'chega' ? 'Ok, chega de piada 😄 Posso ajudar com outra coisa?' : pick('closing', [`Beleza! Qualquer coisa é só chamar 👋 Lembrando: dá pra ${SEND_HINT.replace('envie', 'enviar')}.`, 'Fechou! Obrigado pela visita 😊 Se surgir outra dúvida, tô aqui.']) };
    }
    if (CLARIFY.includes(t) && ctx.lastIntent) {
      const text = ctx.jokeCtx
        ? pick('clarify-joke', ['Era um trocadilho 😅 Humor de TI… Quer outra?', 'Piada de TI precisa de manual, né? 😂 Conto outra?'])
        : pick('clarify', [`Foi mal se ficou confuso 😅 Eu respondo sobre o trabalho, a formação, as habilidades e o contato do ${first}. Qual parte você quer saber?`, 'Deixa eu explicar melhor: escolha um dos assuntos abaixo que eu detalho 👇']);
      return { intent: 'clarify', text, offer: ctx.jokeCtx ? 'joke' : 'help', suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4) };
    }
    if (NO.includes(t)) {
      return {
        intent: 'no',
        text: hasAny(t, ['to so olhando', 'so olhando', 'so passando', 'so curiosidade', 'so vendo', 'to so vendo', 'so dando uma olhada'])
          ? pick('look', [`Fique à vontade! 😊 Explora os apps do dock, cada um mostra uma parte do trabalho do ${first}.`, 'Tranquilo, sinta-se em casa 🏠 Se surgir alguma dúvida, tô aqui.'])
          : hasAny(t, ['sei la', 'nao sei', 'tanto faz'])
            ? 'Tranquilo! Que tal começar por uma destas? 👇'
            : pick('no', ['Tranquilo! 👍 Se precisar de algo, é só falar.', 'Sem problemas! Fico por aqui se surgir alguma dúvida.']),
        suggestions: suggest(ctx, DEFAULT_SUGGESTIONS),
      };
    }
    if (MORE.includes(t)) {
      const next = { who: 'experience', experience: 'skills', skills: 'projects', 'skill-known': 'skills', projects: 'site', education: 'courses', courses: 'skills', site: 'projects', hiring: 'whyhire', recruiter: 'whyhire', whyhire: 'resume', joke: 'joke', laugh: 'joke', title: 'experience', expDuration: 'experience', devlangs: 'projects' }[ctx.lastIntent];
      if (next && (next === 'joke' || !ctx.seen.has(next))) return run(INTENT_BY_ID[next], t, ctx, raw);
      return { intent: 'more', text: pick('more', ['Tem bastante coisa ainda! Escolha um assunto:', 'Posso falar de várias coisas. Que tal uma destas?']), suggestions: suggest(ctx, [], 4) };
    }
    // reações exatas ("que bom", "sério?", "prazer"…); "beleza?" com "?" é "como vai?"
    const reaction = REACTIONS.find(([, kws]) => kws.includes(t));
    if (reaction && !(isQ && hasAny(t, [...HOW_ARE_YOU, 'beleza', 'joia', 'suave', 'de boa', 'tranquilo', 'firmeza']))) return reactionAnswer(reaction, ctx);
  }

  // visitante se apresenta: "meu nome é Ana", "me chamo João"
  const nm = raw.match(/(?:meu nome (?:é|e)|me chamo|pode me chamar de)\s+([A-Za-zÀ-ÿ]+)/i) || (words.length <= 4 && raw.match(/^(?:oi,?\s+)?(?:eu )?sou (?:o|a)\s+([A-ZÀ-Ý][a-zà-ÿ]+)\s*[!.]?$/));
  if (nm) {
    const name = cap(nm[1].toLowerCase());
    return { intent: 'intro', text: `Prazer, ${name}! 😊 Eu sou o assistente do ${first}. Em que posso te ajudar?`, suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4) };
  }

  // continuação de pergunta de habilidade: "e Linux?", "e com VLAN?"
  if (ctx.lastIntent?.startsWith('skill') && (t.startsWith('e ') || words.length <= 2)) {
    const tt = t.replace(/^e (com |o |a |de |em )?/, '');
    const s = skillAnswer(tt, ctx);
    if (s) return s;
    if (t.startsWith('e ') && tt.split(' ').length <= 3 && !bestIntent(tt, ['greet', 'howareyou'])) {
      const term = tt.length <= 4 ? tt.toUpperCase() : tt;
      return { intent: 'skill-unknown', text: `${cap(term)} não aparece no currículo do ${first}, então prefiro não afirmar 🙂\nSe for importante, ${SEND_HINT}.`, suggestions: suggest(ctx, ['Quais as habilidades?']) };
    }
  }

  // abrir um app ("abre o terminal", "me mostra o github dele")
  const open = openAnswer(t);
  if (open && words.length <= 6) return open;

  // perguntas pessoais para o próprio bot ("quantos anos vc tem?", "vc dorme?")
  if (has(t, 'voce') && !/(lucas|ele |dele| ele$)/.test(t)) {
    const botTopics = [
      ['age', /(quantos anos|idade|nasceu|aniversario)/, ['Nasci junto com o LucasOS, então sou bem novinho 👶', 'Minha idade é a do último deploy 😄']],
      ['home', /(mora|onde vive|de onde)/, ['Moro aqui no seu navegador 🏠 Aluguel barato!', 'Moro numa aba do seu navegador 😄']],
      ['sleep', /(dorme|dormiu|cansa|descansa|sono)/, ['Não durmo, sou 24/7 😎', 'Dormir? Só quando fecham a aba 😴']],
      ['eat', /(come( |$)|comida|fome|bebe|cafe)/, ['Me alimento de cliques e perguntas 😋', 'Só consumo um pouquinho de RAM 🍽️']],
      ['feel', /(sentimento|sente|feliz|triste|emocao)/, ['Fico feliz quando me fazem perguntas 😊 (ou é só um if)', 'Tenho sentimentos em formato JSON 😄']],
      ['gender', /(homem ou mulher|genero|menino ou menina|e homem|e mulher)/, ['Sou só um bot, sem gênero 🤖', 'Nem um nem outro: sou um monte de if/else 😄']],
      ['likes', /(gosta de|curte|musica|rock|filme|serie|netflix|time|futebol|chuva|cantar|danca)/, ['Gosto do som da ventoinha e de respostas rápidas 🎶', 'Curto mesmo é uma conversa sem bugs 😄', 'Meu gênero favorito? Lo-fi de servidor 🎧']],
      ['love', /(namorad|casad|solteir)/, ['Sou casado com o LucasOS 💍😄', 'Meu coração é de silício 💙']],
    ];
    const hit = botTopics.find(([, re]) => re.test(t));
    if (hit && !hasAny(t, ['gosta de mim', 'voce gosta de mim']) && (isQ || words.length <= 6)) return { intent: 'botPersonal', text: pick('bp-' + hit[0], hit[2]) };
  }

  /* ---- habilidades ---- */
  const asksSkill = SKILL_Q.test(t) && !/(o que (ele|voce|o lucas) faz|faz no dia|faz da vida|faz o que|faz site|faz servico|faz um site|faz freela|fez esse site|fez isso|fez voce|faz faculdade|fez faculdade|o que ja fez|ja fez|o que ele fez|que voce faz)/.test(t);
  const jobCtx = JOB_CTX.test(t) && words.length > 5;
  const best0 = bestIntent(t);
  if (!jobCtx && (asksSkill || (words.length <= 4 && (!best0 || ['skills', 'experience', 'devlangs', 'courses'].includes(best0.id) || findTerms(t).unknown.length || findTerms(t).certs.length)))) {
    const s = skillAnswer(t, ctx);
    if (s && !(s.intent === 'skill-known' && !asksSkill && /^(o )?(github|git|suporte|atendimento|computador|computadores|notebook|programar|programacao|rede|redes|seguranca|wifi)$/.test(t))) return s;
  }

  /* ---- intenção com maior pontuação ---- */
  let best = best0;
  // condição específica da vaga ("vaga de estágio", "trabalhar aos sábados") não é um "sim" genérico
  if (best?.id === 'hiring' && scoreIntent(INTENT_BY_ID.hiringCond, t) > 0) best = INTENT_BY_ID.hiringCond;
  // "tudo ótimo, obrigada" responde ao "tudo bem?"
  if (words.length <= 6 && hasAny(t, ['tudo otimo', 'tudo bem', 'tudo certo', 'to bem', 'estou bem', 'tudo joia', 'tudo bom', 'tudo tranquilo']) && scoreIntent(INTENT_BY_ID.thanks, t) > 0 && !isQ) return userFineAnswer(t, ctx);
  // estado do visitante sem o bot perguntar ("hoje meu dia foi corrido", "to com fome")
  if (words.length <= 8 && STATE_CTX.test(t) && !isQ) {
    if (hasAny(t, BAD.filter((b) => !['mal', 'indo', 'levando'].includes(b)))) return userBadAnswer(t, ctx);
    if (hasAny(t, ['to bem', 'estou bem', 'to otimo', 'estou otimo', 'to feliz', 'estou feliz', 'dia bom', 'foi um dia bom', 'dia otimo', 'to de boa', 'animado', 'animada']) && (!best || ['howareyou', 'greet'].includes(best.id))) return userFineAnswer(t, ctx);
  }
  if (!best && !isQ && words.length <= 6) {
    if (hasAny(t, ['to bem', 'estou bem', 'vou bem', 'tudo otimo', 'tudo joia'])) return userFineAnswer(t, ctx);
    if (hasAny(t, BAD.filter((b) => b.length > 4))) return userBadAnswer(t, ctx);
  }
  // pergunta sobre a aparência do Lucas não é elogio ao site
  if (best?.id === 'compliment' && /(ele|lucas)/.test(t) && hasAny(t, ['lindo', 'bonito', 'feio', 'gato', 'alto'])) best = INTENT_BY_ID.personal;
  // saudação + pergunta ("oi, onde ele trabalha?") → responde a pergunta
  if (best && ['greet', 'howareyou'].includes(best.id) && words.length > 3) {
    const second = bestIntent(t, ['greet', 'howareyou']);
    if (second && !['bye', 'thanks'].includes(second.id)) {
      const a = run(second, t, ctx, raw);
      const how = hasAny(t, HOW_ARE_YOU) ? 'Tudo ótimo por aqui! ' : '';
      return { ...a, text: `${pick('hi2', ['Oi! ', 'Olá! ', 'Opa! '])}${how}${a.text}` };
    }
    if (second) return run(second, t, ctx, raw); // "boa noite e até amanhã" → despedida
  }
  // "como está o tempo?" não é "como você está?"
  if (best?.id === 'howareyou' && INTENT_BY_ID.weather.kw.some((k) => has(t, k))) best = INTENT_BY_ID.weather;
  // "beleza" / "suave" sem "?" é concordância, não "como vai?"
  if (best?.id === 'howareyou' && !isQ && words.length <= 3 && !hasAny(t, HOW_ARE_YOU)) return reactionAnswer(REACTIONS[REACTIONS.length - 1], ctx);
  // elogio sem pergunta ("site muito top, parabéns") é elogio
  if (best && !['compliment', 'personal', 'thanks', 'love'].includes(best.id) && !isQ && scoreIntent(INTENT_BY_ID.compliment, t) > 0 && !hasAny(t, ['como', 'quem', 'qual', 'onde', 'quando', 'por que', 'sabe', 'tem'])) {
    return run(INTENT_BY_ID.compliment, t, ctx, raw);
  }
  // "perfeito, obrigado" é agradecimento
  if (best?.id === 'compliment' && scoreIntent(INTENT_BY_ID.thanks, t) > 0 && words.length <= 4) best = INTENT_BY_ID.thanks;
  if (best) return run(best, t, ctx, raw);

  if (open) return open;

  // menção solta a uma tecnologia, ou "sabe X?" com X desconhecido
  const s = skillAnswer(t, ctx, { allowExtract: asksSkill });
  if (s) return s;

  // reação dentro de frase curta ("ah que legal", "nossa sério")
  if (words.length <= 5 && hasAny(t, REACTION_WORDS) && !isQ) {
    return reactionAnswer(REACTIONS.find(([, kws]) => hasAny(t, kws)), ctx);
  }
  return null;
}

function fallback(ctx, raw) {
  const isQ = /\?/.test(raw);
  return {
    intent: 'fallback',
    text: pick('fallback', [
      `Hmm, essa eu não sei responder 😅 Sou só um assistente automático.\nTente uma das sugestões abaixo ou ${SEND_HINT}. Ele responde por e-mail.`,
      isQ ? `Essa pergunta eu não sei responder 🤔 Pode perguntar de outro jeito?\nSe for algo específico, ${SEND_HINT}.` : `Não entendi direito 🤔 Pode falar de outro jeito?\nOu, se for algo específico, ${SEND_HINT}.`,
      `Essa passou batido por mim 😅 Eu sei falar do trabalho, formação, habilidades e contato do ${first}.\nPra qualquer outra coisa, mande a conversa pra ele!`,
    ]),
    suggestions: suggest(ctx, ['O que você sabe fazer?', ...DEFAULT_SUGGESTIONS], 4),
  };
}

/* =================== entrada principal =================== */
export function reply(input, opts = {}) {
  const raw = String(input ?? '').slice(0, 600);
  const ctx = makeCtx(opts.history);
  const t = norm(raw);

  if (!t) {
    if (OFFENSIVE_EMOJI.test(raw)) return finish({ intent: 'rude', text: 'Opa, calma 😅 Posso ajudar em alguma coisa?', suggestions: suggest(ctx) });
    if (/\p{Extended_Pictographic}/u.test(raw)) {
      if (/😂|🤣|😆|😹/u.test(raw)) return finish({ intent: 'laugh', text: pick('laugh-e', ['😄😄', 'Hahaha 😆']), suggestions: suggest(ctx) });
      if (/❤|💙|💜|🥰|😍|😘/u.test(raw)) return finish({ intent: 'love', text: '💙 Valeu!' });
      if (/😢|😭|😞|😔|☹|🙁/u.test(raw)) return finish({ intent: 'userBad', text: 'Poxa 😕 Tudo bem por aí?', offer: 'howareyou' });
      if (/👎/u.test(raw)) return finish({ intent: 'criticism', text: `Poxa! 😅 Se quiser, conta pro ${first} o que pode melhorar: ${SEND_HINT}.` });
      return finish({ intent: 'emoji', text: pick('emoji', ['😄', `👍 Quer saber algo sobre o ${first}?`, '🙌']), suggestions: suggest(ctx) });
    }
    return finish({ intent: 'empty', text: /\?/.test(raw) ? 'Pode perguntar! 🙂 Escreve sua dúvida aí.' : 'Pode perguntar! 🙂', suggestions: suggest(ctx, DEFAULT_SUGGESTIONS, 4) });
  }
  if (OFFENSIVE_EMOJI.test(raw) && t.split(' ').length <= 2) return finish({ intent: 'rude', text: 'Opa, calma 😅 Posso ajudar em alguma coisa?', suggestions: suggest(ctx) });
  if (/^(oi|ola|alo)?\s*\?{2,}$/i.test(raw.trim())) return finish({ intent: 'presence', text: 'Tô aqui sim! 👋 Pode perguntar.' });

  // mensagem repetida
  const words = t.split(' ');
  if (ctx.lastUser && norm(ctx.lastUser) === t && words.length > 2 && !['joke', 'fun', 'time', 'math', 'laugh'].includes(ctx.lastIntent)) {
    return finish({ intent: 'repeat', text: pick('repeat', ['Você mandou a mesma mensagem 😄 Talvez eu não tenha entendido direito. Tenta perguntar de outro jeito?', 'Hmm, essa eu já respondi logo acima ☝️ Quer saber outra coisa?']), suggestions: suggest(ctx, [], 4) });
  }

  // duas perguntas numa mensagem ("onde ele trabalha? e qual a formação?") → duas respostas
  const segments = raw.split(/\?+/).map((s) => s.trim()).filter((s) => norm(s).split(' ').filter(Boolean).length >= 2);
  if (segments.length >= 2) {
    const answers = [];
    let c = ctx;
    for (const seg of segments.slice(0, 3)) {
      const a = answerOne(seg + '?', norm(seg), c);
      if (a) {
        answers.push(a);
        c = { ...c, seen: new Set([...c.seen, a.intent]), lastIntent: a.intent, lastOffer: a.offer };
      }
    }
    const casual = ['greet', 'howareyou', 'ack', 'botFine', 'userFine'];
    const greeted = answers.some((a) => ['greet', 'howareyou'].includes(a.intent));
    const real = answers.filter((a) => !casual.includes(a.intent));
    const uniq = real.filter((a, i) => real.findIndex((b) => b.intent === a.intent) === i);
    const prefix = greeted ? `${pick('hi2', ['Oi! ', 'Olá! ', 'Opa! '])}Tudo ótimo por aqui! ` : '';
    if (uniq.length >= 2) {
      const [a1, a2] = uniq;
      return finish({ ...a1, text: prefix + a1.text, offer: a2.offer ?? a1.offer, followUp: finish(a2) });
    }
    if (uniq.length === 1) return finish({ ...uniq[0], text: prefix + uniq[0].text });
  }

  return finish(answerOne(raw, t, ctx) ?? fallback(ctx, raw));
}

export function welcome() {
  return {
    intent: 'welcome',
    text: pick('welcome', [
      `Oi! 👋 Eu sou o assistente automático do ${first}.\nPergunte sobre a experiência, formação ou habilidades dele, ou só bata um papo. Quando quiser falar com ele de verdade, use “Enviar conversa”: ele recebe por e-mail e te responde.`,
      `Olá! 👋 Aqui é o assistente do ${first}.\nPode perguntar do jeito que você fala normalmente: “onde ele trabalha?”, “sabe MikroTik?”, “tem vaga pra ele?”… Para falar com o ${first} em pessoa, use “Enviar conversa”.`,
    ]),
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

// conversa em texto puro (para o e-mail)
export function transcript(messages, { maxChars = 1500 } = {}) {
  const lines = messages.map((m) => {
    const who = m.from === 'me' ? 'Visitante' : 'Assistente';
    const body = [m.text, ...(m.list || []).map((l) => `  • ${l}`), ...(m.after ? [m.after] : [])].join('\n');
    return `${who}: ${body}`;
  });
  let out = lines.join('\n\n');
  if (out.length > maxChars) out = '…(início omitido)\n\n' + out.slice(out.length - maxChars);
  return out;
}

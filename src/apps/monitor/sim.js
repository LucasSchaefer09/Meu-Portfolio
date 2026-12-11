/* =========================================================
   Simulação do Monitor do Sistema (puro, sem React).
   Processos fictícios e bem-humorados do dia a dia de suporte de TI.
   Os gráficos de CPU e memória derivam da soma dos processos, então
   encerrar um processo pesado derruba as curvas de verdade.
   ========================================================= */

export const HISTORY = 61; // pontos no gráfico (60 s + 1 entrando)
export const TOTAL_MEM_GB = 16;
export const CORES = 8;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/*
  cpu: [base, variação, picos?]   mem: MB base
  kill: mensagem ao encerrar   respawn: segundos até voltar   back: aviso quando volta
  protected: não pode ser encerrado
*/
export const PROCESS_DEFS = [
  { name: 'suporte-lojistas', user: 'lucas', hue: 210, cpu: [6, 4], mem: 420,
    kill: 'Encerrado. O telefone do ramal da TI já começou a tocar…', respawn: 14,
    back: 'suporte-lojistas voltou. Os chamados não esperam.' },
  { name: 'unifi-controller', user: 'sistema', hue: 195, cpu: [4, 2], mem: 780,
    kill: 'Os access points ficaram sem controlador. Ninguém percebeu (ainda).', respawn: 22 },
  { name: 'winbox-mikrotik', user: 'lucas', hue: 0, cpu: [1.6, 1.2], mem: 64,
    kill: 'Winbox fechado. As VLANs continuam lá, prometo.', respawn: 26 },
  { name: 'spooler-impressoras', user: 'sistema', hue: 30, cpu: [2, 2, true], mem: 120,
    kill: 'Fila de impressão limpa. Alguém vai dizer que “mandou imprimir e não saiu”.', respawn: 18 },
  { name: 'windows-update', user: 'sistema', hue: 205, cpu: [8, 7, true], mem: 1100,
    kill: 'Windows Update encerrado. Ele vai voltar. Ele sempre volta.', respawn: 8,
    back: 'windows-update reiniciou sozinho. Claro que reiniciou.' },
  { name: 'backup-diario', user: 'root', hue: 140, cpu: [5, 4], mem: 560,
    kill: 'Backup interrompido. Que tal não fazer isso numa sexta-feira?', respawn: 24 },
  { name: 'cafe.exe', user: 'lucas', hue: 28, cpu: [11, 5], mem: 250,
    kill: 'Produtividade do técnico caiu 87%. Reiniciando a cafeteira…', respawn: 10,
    back: 'cafe.exe está de volta. Tudo sob controle de novo.' },
  { name: 'chamados-helpdesk', user: 'lucas', hue: 265, cpu: [2, 1.5], mem: 310,
    kill: 'Fila de chamados fechada. Os chamados não sumiram, só ficaram escondidos.', respawn: 20 },
  { name: 'ping-gateway', user: 'lucas', hue: 160, cpu: [0.4, 0.3], mem: 8,
    kill: 'Ping parado. O gateway continua respondendo (provavelmente).', respawn: 16 },
  { name: 'antivirus-scan', user: 'sistema', hue: 350, cpu: [6, 6, true], mem: 420,
    kill: 'Antivírus encerrado. Que coragem.', respawn: 15 },
  { name: 'acesso-remoto', user: 'lucas', hue: 185, cpu: [1, 1], mem: 140,
    kill: 'Sessão remota encerrada. Do outro lado, alguém ficou olhando o cursor parado.', respawn: 28 },
  { name: 'vite-dev-server', user: 'lucas', hue: 45, cpu: [1.5, 1.5], mem: 190,
    kill: 'Servidor de desenvolvimento parado. O hot reload sente sua falta.', respawn: 30 },
  { name: 'lucasos-janelas', user: 'sistema', hue: 220, cpu: [3, 1.2], mem: 340, protected: true,
    kill: 'Encerrar o gerenciador de janelas do próprio LucasOS? Melhor não. Acesso negado.' },
];

let pidSeq = 300 + Math.floor(Math.random() * 200);

export function spawn(def) {
  pidSeq += 1 + Math.floor(Math.random() * 40);
  return {
    pid: pidSeq,
    name: def.name,
    def,
    cpu: clamp(def.cpu[0] + rand(-def.cpu[1], def.cpu[1]) / 2, 0.1, 99),
    mem: def.mem * rand(0.9, 1.1),
    threads: Math.round(rand(4, 40)),
  };
}

/** avança um processo em 1 s (passeio aleatório suave com eventuais picos) */
export function stepProcess(p) {
  const [base, vol, spiky] = p.def.cpu;
  let target = base + rand(-vol, vol);
  if (spiky && Math.random() < 0.08) target += rand(10, 28);
  const cpu = clamp(p.cpu + (target - p.cpu) * 0.45, 0.1, 99);
  const mem = clamp(p.mem + (p.def.mem * rand(0.9, 1.12) - p.mem) * 0.2, 4, 8000);
  return { ...p, cpu, mem };
}

/* ---------- séries dos gráficos ---------- */
function walker(min, max, vol, start) {
  let v = start ?? rand(min, max);
  let target = v;
  return () => {
    if (Math.random() < 0.18) target = rand(min, max);
    v = clamp(v + (target - v) * 0.35 + rand(-vol, vol), min, max);
    return v;
  };
}

export function createSim() {
  const procs = PROCESS_DEFS.map(spawn);
  const w = {
    rx: walker(80, 2400, 160),      // KB/s recebidos
    tx: walker(20, 700, 60),        // KB/s enviados
    rd: walker(0.5, 38, 3),         // MB/s leitura
    wr: walker(0.2, 22, 2),         // MB/s gravação
    cache: walker(2.2, 3.4, 0.05),  // GB em cache
    sysExtra: walker(2, 6, 0.6),    // % de CPU do kernel
    apps: walker(0.2, 2.6, 0.12),   // GB de apps em segundo plano
  };
  const blank = () => new Array(HISTORY).fill(0);
  const sim = {
    procs,
    dead: [], // { def, at }
    t: 0,
    totals: { rx: 0, tx: 0, rd: 0, wr: 0, pkIn: 0, pkOut: 0, readOps: 0, writeOps: 0 },
    series: {
      cpu: [blank(), blank()],   // [total, sistema]
      mem: [blank(), blank()],   // [usada %, cache %]
      net: [blank(), blank()],   // [recebido, enviado] KB/s
      disk: [blank(), blank()],  // [leitura, gravação] MB/s
    },
    now: {},
  };

  sim.tick = () => {
    sim.t += 1;
    const respawned = [];
    sim.procs = sim.procs.map(stepProcess);
    // processos encerrados voltam depois de um tempo
    sim.dead = sim.dead.filter((d) => {
      if (sim.t < d.at) return true;
      sim.procs = [...sim.procs, spawn(d.def)];
      respawned.push(d.def);
      return false;
    });

    const sum = (f) => sim.procs.reduce((a, p) => a + (f(p) ? p.cpu : 0), 0);
    const sysCpu = clamp(sum((p) => p.def.user !== 'lucas') * 0.32 + w.sysExtra(), 0, 100);
    const userCpu = clamp(sum((p) => p.def.user === 'lucas') * 0.9, 0, 100 - sysCpu);
    const total = sysCpu + userCpu;
    const usedGB = 2.6 + w.apps() + sim.procs.reduce((a, p) => a + p.mem, 0) / 1024;
    const cacheGB = w.cache();
    const rx = w.rx(), tx = w.tx(), rd = w.rd(), wr = w.wr();

    sim.totals.rx += rx; sim.totals.tx += tx;
    sim.totals.rd += rd; sim.totals.wr += wr;
    sim.totals.pkIn += Math.round(rx * rand(0.7, 0.9));
    sim.totals.pkOut += Math.round(tx * rand(0.8, 1.1));
    sim.totals.readOps += Math.round(rd * rand(18, 30));
    sim.totals.writeOps += Math.round(wr * rand(18, 30));

    const push = (arr, v) => { arr.shift(); arr.push(v); };
    push(sim.series.cpu[0], total); push(sim.series.cpu[1], sysCpu);
    push(sim.series.mem[0], (usedGB / TOTAL_MEM_GB) * 100);
    push(sim.series.mem[1], ((usedGB + cacheGB) / TOTAL_MEM_GB) * 100);
    push(sim.series.net[0], rx); push(sim.series.net[1], tx);
    push(sim.series.disk[0], rd); push(sim.series.disk[1], wr);

    sim.now = { total, sysCpu, userCpu, usedGB, cacheGB, rx, tx, rd, wr };
    return respawned;
  };

  sim.kill = (pid) => {
    const p = sim.procs.find((x) => x.pid === pid);
    if (!p || p.def.protected) return p;
    sim.procs = sim.procs.filter((x) => x.pid !== pid);
    sim.dead.push({ def: p.def, at: sim.t + p.def.respawn + Math.round(rand(0, 6)) });
    return p;
  };

  // pré-aquece o histórico para o gráfico já abrir cheio
  for (let i = 0; i < HISTORY; i++) sim.tick();
  return sim;
}

/* ---------- formatação pt-BR ---------- */
const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
export const fmt1 = (n) => nf1.format(n);
export const fmt0 = (n) => nf0.format(n);
export function fmtMem(mb) {
  return mb >= 1024 ? `${nf1.format(mb / 1024)} GB` : `${nf0.format(mb)} MB`;
}
export function fmtRate(kb) {
  return kb >= 1024 ? `${nf1.format(kb / 1024)} MB/s` : `${nf0.format(kb)} KB/s`;
}
export function fmtBytesKB(kb) {
  if (kb >= 1024 * 1024) return `${nf1.format(kb / 1024 / 1024)} GB`;
  if (kb >= 1024) return `${nf1.format(kb / 1024)} MB`;
  return `${nf0.format(kb)} KB`;
}

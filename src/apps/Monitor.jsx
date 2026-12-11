import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { createSim, TOTAL_MEM_GB, CORES, fmt0, fmt1, fmtMem, fmtRate, fmtBytesKB } from './monitor/sim.js';
import Chart from './monitor/Chart.jsx';
import './Monitor.css';

const TABS = [
  { id: 'cpu', label: 'CPU' },
  { id: 'mem', label: 'Memória' },
  { id: 'net', label: 'Rede' },
  { id: 'disk', label: 'Disco' },
];

const COLUMNS = [
  { key: 'name', label: 'Nome', type: 'text' },
  { key: 'cpu', label: '% CPU', type: 'num' },
  { key: 'mem', label: 'Memória', type: 'num' },
  { key: 'threads', label: 'Threads', type: 'num', optional: true },
  { key: 'pid', label: 'PID', type: 'num', optional: true },
  { key: 'user', label: 'Usuário', type: 'text' },
];

const SPRING = { type: 'spring', stiffness: 520, damping: 40 };
const ROW_H = 24;

function snapshot(sim) {
  const s = sim.series;
  return {
    procs: sim.procs,
    dead: sim.dead.length,
    now: { ...sim.now },
    totals: { ...sim.totals },
    series: {
      cpu: [s.cpu[0].slice(), s.cpu[1].slice()],
      mem: [s.mem[0].slice(), s.mem[1].slice()],
      net: [s.net[0].slice(), s.net[1].slice()],
      disk: [s.disk[0].slice(), s.disk[1].slice()],
    },
  };
}

/* ---------- conteúdo de cada aba ---------- */
function tabView(tab, snap) {
  const { now, totals, series, procs } = snap;
  const threads = procs.reduce((a, p) => a + p.threads, 0);
  switch (tab) {
    case 'cpu':
      return {
        chart: {
          label: `Uso de CPU nos últimos 60 segundos: ${fmt0(now.total)}%`,
          max: 100,
          format: (v) => `${v}%`,
          series: [
            { data: series.cpu[0], color: 'var(--accent)', fill: true },
            { data: series.cpu[1], color: 'var(--red)' },
          ],
        },
        big: { value: `${fmt0(now.total)}%`, label: 'Uso de CPU' },
        legend: [
          { color: 'var(--accent)', label: 'Usuário', value: `${fmt1(now.userCpu)}%` },
          { color: 'var(--red)', label: 'Sistema', value: `${fmt1(now.sysCpu)}%` },
        ],
        stats: [
          ['Ocioso', `${fmt1(100 - now.total)}%`],
          ['Processos', fmt0(procs.length)],
          ['Threads', fmt0(threads)],
          ['Núcleos', CORES],
        ],
      };
    case 'mem': {
      const free = Math.max(0, TOTAL_MEM_GB - now.usedGB - now.cacheGB);
      const pressure = (now.usedGB / TOTAL_MEM_GB) * 100;
      return {
        chart: {
          label: `Uso de memória nos últimos 60 segundos: ${fmt1(now.usedGB)} GB de ${TOTAL_MEM_GB} GB`,
          max: 100,
          format: () => `${TOTAL_MEM_GB} GB`,
          series: [
            { data: series.mem[0], color: 'var(--green)', fill: true },
            { data: series.mem[1], color: 'var(--yellow)', dashed: true },
          ],
        },
        big: { value: `${fmt1(now.usedGB)} GB`, label: `de ${TOTAL_MEM_GB} GB em uso` },
        meter: pressure,
        legend: [
          { color: 'var(--green)', label: 'Usada', value: `${fmt1(now.usedGB)} GB` },
          { color: 'var(--yellow)', label: '+ Cache', value: `${fmt1(now.cacheGB)} GB` },
        ],
        stats: [
          ['Livre', `${fmt1(free)} GB`],
          ['Pressão', pressure < 60 ? 'Normal' : pressure < 80 ? 'Moderada' : 'Alta'],
        ],
      };
    }
    case 'net':
      return {
        chart: {
          label: `Tráfego de rede: recebendo ${fmtRate(now.rx)}, enviando ${fmtRate(now.tx)}`,
          format: (v) => fmtRate(v),
          series: [
            { data: series.net[0], color: 'var(--teal)', fill: true },
            { data: series.net[1], color: 'var(--purple)', fill: true },
          ],
        },
        big: { value: fmtRate(now.rx), label: 'Recebendo agora' },
        legend: [
          { color: 'var(--teal)', label: 'Recebido', value: fmtRate(now.rx) },
          { color: 'var(--purple)', label: 'Enviado', value: fmtRate(now.tx) },
        ],
        stats: [
          ['Total recebido', fmtBytesKB(totals.rx)],
          ['Total enviado', fmtBytesKB(totals.tx)],
          ['Pacotes in', fmt0(totals.pkIn)],
          ['Pacotes out', fmt0(totals.pkOut)],
        ],
      };
    default:
      return {
        chart: {
          label: `Atividade de disco: leitura ${fmt1(now.rd)} MB/s, gravação ${fmt1(now.wr)} MB/s`,
          format: (v) => `${fmt1(v)} MB/s`,
          series: [
            { data: series.disk[0], color: 'var(--orange)', fill: true },
            { data: series.disk[1], color: 'var(--accent)', fill: true },
          ],
        },
        big: { value: `${fmt1(now.rd + now.wr)} MB/s`, label: 'Atividade total' },
        legend: [
          { color: 'var(--orange)', label: 'Leitura', value: `${fmt1(now.rd)} MB/s` },
          { color: 'var(--accent)', label: 'Gravação', value: `${fmt1(now.wr)} MB/s` },
        ],
        stats: [
          ['Lido', fmtBytesKB(totals.rd * 1024)],
          ['Gravado', fmtBytesKB(totals.wr * 1024)],
          ['Leituras', fmt0(totals.readOps)],
          ['Gravações', fmt0(totals.writeOps)],
        ],
      };
  }
}

/* ---------- ícones ---------- */
const KillIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M5.2 1.5h5.6l3.7 3.7v5.6l-3.7 3.7H5.2l-3.7-3.7V5.2z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
    <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M10.4 10.4L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

function ProcBadge({ p }) {
  return (
    <span className="mn-badge" style={{ '--mn-hue': p.def.hue }} aria-hidden="true">
      {p.name.replace(/[^a-z]/gi, '').charAt(0).toUpperCase()}
    </span>
  );
}

export default function Monitor() {
  const os = useOS();
  const { notify } = os;
  const [sim] = useState(createSim);
  const [snap, setSnap] = useState(() => snapshot(sim));
  const [tab, setTab] = useState('cpu');
  const [sort, setSort] = useState({ key: 'cpu', dir: 'desc' });
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [shake, setShake] = useState(null);
  const listRef = useRef(null);

  // relógio de 1 s: avança a simulação e tira um "retrato" para renderizar
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      const back = sim.tick();
      back.forEach((def) => {
        if (def.back) notify({ title: 'Monitor do Sistema', body: def.back, icon: 'monitor', timeout: 3500 });
      });
      setSnap(snapshot(sim));
    }, 1000);
    return () => clearInterval(id);
  }, [sim, notify]);

  useEffect(() => {
    if (shake == null) return;
    const t = setTimeout(() => setShake(null), 520);
    return () => clearTimeout(t);
  }, [shake]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = snap.procs
      .map((p) => ({ ...p, user: p.def.user }))
      .filter((p) => !q || p.name.includes(q) || p.user.includes(q) || String(p.pid).includes(q));
    const { key, dir } = sort;
    const m = dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      const va = a[key], vb = b[key];
      const c = typeof va === 'string' ? va.localeCompare(vb, 'pt-BR') : va - vb;
      return (c || a.pid - b.pid) * m;
    });
  }, [snap.procs, sort, query]);

  const selectedProc = rows.find((p) => p.pid === selected) ?? null;

  const kill = useCallback(() => {
    if (selected == null) return;
    const p = sim.kill(selected);
    if (!p) return;
    if (p.def.protected) {
      setShake(p.pid);
      notify({ title: 'Operação negada', body: p.def.kill, icon: 'monitor' });
      return;
    }
    notify({ title: `${p.name} encerrado`, body: p.def.kill, icon: 'monitor' });
    // seleciona a linha vizinha para encerrar em sequência pelo teclado
    const idx = rows.findIndex((r) => r.pid === p.pid);
    const next = rows[idx + 1] ?? rows[idx - 1];
    setSelected(next ? next.pid : null);
    setSnap(snapshot(sim));
    if (next) requestAnimationFrame(() => listRef.current?.querySelector(`[data-pid="${next.pid}"]`)?.focus());
  }, [selected, sim, notify, rows]);

  function toggleSort(key, type) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: type === 'num' ? 'desc' : 'asc' }));
  }

  function onRowKey(e, idx) {
    let next = null;
    if (e.key === 'ArrowDown') next = rows[Math.min(rows.length - 1, idx + 1)];
    else if (e.key === 'ArrowUp') next = rows[Math.max(0, idx - 1)];
    else if (e.key === 'Home') next = rows[0];
    else if (e.key === 'End') next = rows[rows.length - 1];
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); kill(); return; }
    else if (e.key === 'Escape') { setSelected(null); return; }
    if (!next) return;
    e.preventDefault();
    setSelected(next.pid);
    const el = listRef.current?.querySelector(`[data-pid="${next.pid}"]`);
    el?.focus();
  }

  const view = tabView(tab, snap);
  const focusPid = selectedProc ? selectedProc.pid : rows[0]?.pid;

  return (
    <div className="mn-root">
      {/* ---------- barra de ferramentas ---------- */}
      <div className="mn-toolbar">
        <button
          type="button"
          className="mn-kill"
          disabled={!selectedProc}
          onClick={kill}
          title={selectedProc ? `Encerrar ${selectedProc.name}` : 'Selecione um processo'}
        >
          <KillIcon />
          <span className="mn-kill-label">Encerrar processo</span>
        </button>

        <div className="mn-tabs" role="tablist" aria-label="Recursos">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`mn-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="mn-panel"
              className={`mn-tab ${tab === t.id ? 'is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {tab === t.id && <motion.span layoutId="mn-tab-pill" className="mn-tab-pill" transition={SPRING} />}
              <span className="mn-tab-label">{t.label}</span>
            </button>
          ))}
        </div>

        <label className="mn-search">
          <SearchIcon />
          <span className="mn-sr">Buscar processo</span>
          <input
            type="search"
            placeholder="Buscar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
          />
        </label>
      </div>

      {/* ---------- gráfico + números ---------- */}
      <section className="mn-panel" id="mn-panel" role="tabpanel" aria-labelledby={`mn-tab-${tab}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            className="mn-panel-inner"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <div className="mn-chart-box">
              <Chart {...view.chart} />
            </div>
            <div className="mn-stats">
              <div className="mn-big">
                <strong>{view.big.value}</strong>
                <span>{view.big.label}</span>
              </div>
              {view.meter != null && (
                <div className="mn-meter" aria-hidden="true">
                  <span style={{ transform: `scaleX(${view.meter / 100})` }} />
                </div>
              )}
              <ul className="mn-legend">
                {view.legend.map((l) => (
                  <li key={l.label}>
                    <i style={{ background: l.color }} />
                    <span>{l.label}</span>
                    <b>{l.value}</b>
                  </li>
                ))}
              </ul>
              <dl className="mn-kv">
                {view.stats.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* ---------- tabela de processos ---------- */}
      <div className="mn-table" role="grid" aria-label="Processos" aria-rowcount={rows.length + 1}>
        <div className="mn-row mn-head" role="row">
          {COLUMNS.map((c) => {
            const active = sort.key === c.key;
            return (
              <div
                key={c.key}
                role="columnheader"
                className={`mn-cell mn-c-${c.key} ${c.optional ? 'is-optional' : ''}`}
                aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button type="button" className={`mn-sort ${active ? 'is-active' : ''}`} onClick={() => toggleSort(c.key, c.type)}>
                  <span>{c.label}</span>
                  <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true" className={sort.dir === 'asc' ? 'is-asc' : ''}>
                    <path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>

        <div className="mn-body" ref={listRef}>
          <AnimatePresence initial={true}>
            {rows.map((p, i) => {
              const isSel = p.pid === selected;
              return (
                <motion.div
                  key={p.pid}
                  layout="position"
                  data-pid={p.pid}
                  role="row"
                  aria-selected={isSel}
                  tabIndex={p.pid === focusPid ? 0 : -1}
                  className={`mn-row ${isSel ? 'is-selected' : ''} ${i % 2 ? 'is-odd' : ''}`}
                  initial={{ opacity: 0, height: 0 }}
                  transition={{ layout: { duration: 0.28, ease: [0.25, 0.8, 0.3, 1] } }}
                  animate={{
                    opacity: 1,
                    height: ROW_H,
                    x: shake === p.pid ? [0, -7, 7, -5, 5, -2, 0] : 0,
                    transition: { opacity: { delay: Math.min(i, 14) * 0.025, duration: 0.2 }, height: { duration: 0.2 }, x: { duration: 0.45 } },
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    x: 40,
                    backgroundColor: 'rgba(255, 69, 58, 0.28)',
                    transition: { duration: 0.32, ease: [0.4, 0, 0.2, 1] },
                  }}
                  onMouseDown={() => setSelected(p.pid)}
                  onFocus={() => selected == null && setSelected(p.pid)}
                  onKeyDown={(e) => onRowKey(e, i)}
                  onDoubleClick={() => setSelected(p.pid)}
                >
                  <div role="gridcell" className="mn-cell mn-c-name">
                    <ProcBadge p={p} />
                    <span className="mn-name">{p.name}</span>
                    {p.def.protected && <span className="mn-lock" title="Processo protegido">sistema</span>}
                  </div>
                  <div role="gridcell" className={`mn-cell mn-c-cpu ${p.cpu > 15 ? 'is-hot' : ''}`}>{fmt1(p.cpu)}</div>
                  <div role="gridcell" className="mn-cell mn-c-mem">{fmtMem(p.mem)}</div>
                  <div role="gridcell" className="mn-cell mn-c-threads is-optional">{p.threads}</div>
                  <div role="gridcell" className="mn-cell mn-c-pid is-optional">{p.pid}</div>
                  <div role="gridcell" className="mn-cell mn-c-user">{p.user}</div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {rows.length === 0 && (
            <div className="mn-empty">
              {query ? <>Nenhum processo encontrado para “{query}”.</> : 'Nenhum processo em execução. Impressionante.'}
            </div>
          )}
        </div>
      </div>

      {/* ---------- barra de status ---------- */}
      <footer className="mn-status">
        <span><b className="mn-live" aria-hidden="true" />{snap.procs.length} processos</span>
        {snap.dead > 0 && <span className="mn-status-dead">{snap.dead} encerrado{snap.dead > 1 ? 's' : ''} · volta{snap.dead > 1 ? 'm' : ''} em breve</span>}
        <span className="mn-status-right">CPU {fmt0(snap.now.total)}% · Mem {fmt1(snap.now.usedGB)} GB · atualiza a cada 1 s</span>
      </footer>
    </div>
  );
}

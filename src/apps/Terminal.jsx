/* oxlint-disable react/jsx-key -- as linhas passadas para print() recebem key ao serem renderizadas */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useOS } from '../os/store.jsx';
import { APPS } from '../os/apps.js';
import { WALLPAPERS } from '../os/wallpapers.js';
import { profile } from '../data/profile.js';
import { resolvePath, getNode, displayPath, absPath } from './terminal/fs.js';
import { COMMANDS, COMMAND_NAMES, OPENABLE, closest, commonPrefix, fakeIp, formatDuration } from './terminal/commands.js';
import { reply as botReply } from './messages/bot.js';
import './Terminal.css';

/* ---------- pedacinhos de saída colorida ---------- */
const C = ({ c, b, children }) => <span className={`tm-c-${c}${b ? ' tm-b' : ''}`}>{children}</span>;

const LOGO = [
  '      ________      ',
  '     /        \\     ',
  '    /  ______  \\    ',
  '   /  /      \\  \\   ',
  '  <  <   LS   >  >  ',
  '   \\  \\______/  /   ',
  '    \\          /    ',
  '     \\________/     ',
];
const LOGO_COLORS = ['cyan', 'cyan', 'blue', 'blue', 'purple', 'purple', 'pink', 'pink'];

let entrySeq = 0;
const mk = (kind, data) => ({ id: ++entrySeq, kind, ...data });

function Prompt({ cwd }) {
  return (
    <span className="tm-prompt" aria-hidden="true">
      <C c="green" b>lucas@lucasos</C> <C c="cyan" b>{displayPath(cwd)}</C> <C c="fg">%</C>{' '}
    </span>
  );
}

export default function Terminal({ windowId }) {
  const os = useOS();
  const osRef = useRef(os);
  useEffect(() => { osRef.current = os; });

  const [entries, setEntries] = useState(() => [mk('welcome', { at: new Date() })]);
  const [cwd, setCwd] = useState([]);
  const cwdRef = useRef([]);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const jobRef = useRef(null);
  const history = useRef([]);
  const histIdx = useRef(-1);
  const draft = useRef('');
  const inputRef = useRef(null);
  const scrollRef = useRef(null);

  // sempre rola para o fim quando algo é impresso
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries, busy]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    return () => jobRef.current?.cancel(true);
  }, []);

  const print = (...lines) => setEntries((e) => [...e, mk('out', { lines })]);
  const changeDir = (segs) => { cwdRef.current = segs; setCwd(segs); };

  /* ---------- comandos ---------- */
  function runPing(args) {
    let count = 4;
    const ci = args.indexOf('-c');
    if (ci >= 0) {
      count = Math.max(1, Math.min(20, parseInt(args[ci + 1], 10) || 4));
      args.splice(ci, 2);
    }
    const host = args[0];
    if (!host) return print(<C c="red">uso: ping [-c n] &lt;host&gt;</C>);
    if (!/^[a-z0-9.-]+$/i.test(host) || (!host.includes('.') && !['localhost', 'lucasos'].includes(host)))
      return print(<C c="red">ping: não foi possível resolver {host}: host desconhecido</C>);

    const ip = fakeIp(host);
    const local = ip === '127.0.0.1';
    const times = [];
    let seq = 0;
    let timer;
    print(<>PING {host} (<C c="cyan">{ip}</C>): 56 bytes de dados</>);
    setBusy(true);

    const finish = (interrupted) => {
      clearTimeout(timer);
      jobRef.current = null;
      setBusy(false);
      const n = times.length;
      const avg = n ? times.reduce((a, b) => a + b, 0) / n : 0;
      print(
        ...(interrupted ? [<C c="dim">^C</C>] : []),
        '',
        <C c="dim">--- estatísticas de ping para {host} ---</C>,
        <>{seq} pacotes transmitidos, {n} recebidos, <C c="green">0.0% de perda</C></>,
        ...(n
          ? [`ida e volta mín/méd/máx = ${Math.min(...times).toFixed(3)}/${avg.toFixed(3)}/${Math.max(...times).toFixed(3)} ms`]
          : [])
      );
    };
    const tick = () => {
      const t = local ? 0.04 + Math.random() * 0.08 : 8 + Math.random() * 30;
      times.push(t);
      print(<>64 bytes de <C c="cyan">{ip}</C>: icmp_seq={seq} ttl={local ? 64 : 56} tempo=<C c="yellow">{t.toFixed(3)} ms</C></>);
      seq++;
      if (seq >= count) timer = setTimeout(() => finish(false), 350);
      else timer = setTimeout(tick, 750);
    };
    timer = setTimeout(tick, 450);
    jobRef.current = { cancel: (silent) => { clearTimeout(timer); if (!silent) finish(true); } };
  }

  function runLs(args) {
    const target = args.find((a) => !a.startsWith('-'));
    const segs = resolvePath(cwdRef.current, target ?? '.');
    const node = getNode(segs);
    if (!node) return print(<C c="red">ls: {target}: arquivo ou diretório inexistente</C>);
    if (node.type === 'file') return print(<FileName name={target} />);
    const names = Object.keys(node.children);
    if (!names.length) return print(<C c="dim">(vazio)</C>);
    print(
      <span className="tm-ls">
        {names.map((n) => (
          <span key={n}>{node.children[n].type === 'dir' ? <C c="blue" b>{n}/</C> : <FileName name={n} />}</span>
        ))}
      </span>
    );
  }

  function runCat(args) {
    if (!args.length) return print(<C c="red">uso: cat &lt;arquivo&gt;</C>);
    for (const a of args) {
      const node = getNode(resolvePath(cwdRef.current, a));
      if (!node) { print(<C c="red">cat: {a}: arquivo ou diretório inexistente</C>); continue; }
      if (node.type === 'dir') { print(<C c="red">cat: {a}: é um diretório</C>); continue; }
      if (node.binary) {
        print(<C c="dim">cat: {a}: arquivo binário (PDF). Abrindo no visualizador…</C>);
        osRef.current.openApp(node.open);
        continue;
      }
      const md = a.endsWith('.md');
      print(...node.lines.map((l) => (md && l.startsWith('# ') ? <C c="cyan" b>{l}</C> : l.startsWith('• ') ? <><C c="green">•</C>{l.slice(1)}</> : l)));
    }
  }

  function neofetch() {
    const o = osRef.current;
    const ua = navigator.userAgent;
    const browser = /Firefox\//.test(ua) ? 'Firefox' : /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chromium' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
    const info = [
      <><C c="green" b>lucas</C>@<C c="green" b>lucasos</C></>,
      <C c="dim">-------------</C>,
      ['SO', 'LucasOS 1.0 (web)'],
      ['Host', browser],
      ['Kernel', 'React 19 + Vite'],
      ['Uptime', formatDuration(performance.now())],
      ['Shell', 'lsh 1.0'],
      ['Resolução', `${window.innerWidth}x${window.innerHeight}`],
      ['Tema', o.settings.theme === 'dark' ? 'Escuro' : 'Claro'],
      ['Papel de parede', WALLPAPERS[o.settings.wallpaper]?.name ?? o.settings.wallpaper],
      ['Usuário', profile.name],
      ['Cargo', profile.role],
      ['Local', profile.location],
    ].map((x) => (Array.isArray(x) ? <><C c="cyan" b>{x[0]}</C>: {x[1]}</> : x));
    print(
      <div className="tm-neofetch">
        <pre className="tm-logo" aria-hidden="true">
          {LOGO.map((l, i) => <C key={i} c={LOGO_COLORS[i]} b>{l + '\n'}</C>)}
        </pre>
        <div className="tm-info">
          {info.map((l, i) => <div key={i}>{l}</div>)}
          <div className="tm-swatches" aria-hidden="true">
            {['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'].map((c) => <span key={c} className={`tm-bg-${c}`} />)}
          </div>
        </div>
      </div>
    );
  }

  function execute(line) {
    const trimmed = line.trim();
    setEntries((e) => [...e, mk('cmd', { cwd: cwdRef.current, text: line })]);
    if (!trimmed) return;
    history.current.push(trimmed);
    const [cmd, ...args] = trimmed.split(/\s+/);
    const o = osRef.current;

    switch (cmd.toLowerCase()) {
      case 'help':
        return print(
          <span className="tm-c-dim">Comandos disponíveis (clique para executar, Tab completa, ↑↓ histórico):</span>,
          <div className="tm-help">
            {COMMANDS.map(([c, d]) => (
              <div key={c} className="tm-help-row">
                <CmdLink run={c} onRun={runFromLink} />
                <span className="tm-c-dim">{d}</span>
              </div>
            ))}
          </div>
        );
      case 'whoami':
        return print('lucas', <C c="dim">{profile.name} — {profile.role}. Digite <CmdLink run="sobre" onRun={runFromLink} /> para saber mais.</C>);
      case 'sobre':
        return print(
          <><C c="green" b>{profile.name}</C> <C c="dim">·</C> {profile.role}</>,
          <C c="dim">{profile.headline} · {profile.location}</C>,
          '',
          ...profile.summary.flatMap((p, i) => (i ? ['', p] : [p]))
        );
      case 'skills':
        return print(
          ...profile.skills.flatMap((g) => [
            <C c="yellow" b>{g.group}</C>,
            <span className="tm-indent">{g.items.map((it, i) => <span key={it}>{i ? <C c="dim"> · </C> : null}{it}</span>)}</span>,
          ])
        );
      case 'experiencia':
        return print(
          ...profile.experience.flatMap((j) => [
            <><C c="green" b>{j.role}</C> <C c="dim">@</C> <C c="cyan">{j.company}</C></>,
            <C c="dim">{j.period}</C>,
            ...j.bullets.map((b) => <span className="tm-bullet"><C c="green">•</C> {b}</span>),
            '',
          ])
        );
      case 'formacao':
        return print(
          ...profile.education.flatMap((e) => [
            <><C c="green" b>{e.title}</C></>,
            <><C c="cyan">{e.school}</C> <C c="dim">· {e.period}</C></>,
          ])
        );
      case 'cursos':
        return print(...profile.courses.map((c) => <><C c="green">•</C> <C b c="fg">{c.title}</C> <C c="dim">— {c.school}</C></>));
      case 'projetos':
        return print(
          ...profile.projects.flatMap((p) => [
            <C c="cyan" b>{p.title}</C>,
            <span className="tm-indent">{p.description}</span>,
            <span className="tm-indent"><C c="purple">{p.tags.map((t) => `#${t}`).join(' ')}</C></span>,
            ...(p.link ? [<span className="tm-indent"><a className="tm-a" href={p.link} target="_blank" rel="noreferrer">{p.link}</a></span>] : []),
            '',
          ])
        );
      case 'contato':
        return print(
          <><C c="cyan" b>E-mail  </C> <a className="tm-a" href={`mailto:${profile.email}`}>{profile.email}</a></>,
          <><C c="cyan" b>GitHub  </C> <a className="tm-a" href={profile.links.github} target="_blank" rel="noreferrer">{profile.links.github}</a></>,
          <><C c="cyan" b>LinkedIn</C> <a className="tm-a" href={profile.links.linkedin} target="_blank" rel="noreferrer">{profile.links.linkedin}</a></>,
          <C c="dim">Dica: <CmdLink run="open mail" onRun={runFromLink} /> abre o app de contato.</C>
        );
      case 'chat': {
        const q = trimmed.slice(cmd.length).trim();
        if (!q)
          return print(
            <C c="dim">uso: chat &lt;pergunta&gt;  ex.: <C c="fg">chat onde você trabalha?</C></C>,
            <C c="dim">Prefere uma janela de conversa? <CmdLink run="open messages" onRun={runFromLink} /></C>
          );
        const answers = [];
        for (let a = botReply(q); a; a = a.followUp) answers.push(a);
        return print(...answers.flatMap((a) => [
          <C c="cyan" b>assistente ›</C>,
          ...a.text.split('\n'),
          ...(a.list || []).map((l) => <><C c="green">•</C> {l}</>),
          ...(a.after ? [a.after] : []),
          ...(a.actions || []).filter((x) => x.app).map((x) => <C c="dim">→ <CmdLink run={`open ${x.app}`} onRun={runFromLink} /> {x.label}</C>),
        ]));
      }
      case 'open': {
        const app = args[0]?.toLowerCase();
        if (!app) return print(<C c="red">uso: open &lt;app&gt;</C>, <C c="dim">apps: {OPENABLE.join(', ')}</C>);
        if (!OPENABLE.includes(app)) {
          const s = closest(app, OPENABLE);
          return print(<C c="red">open: app desconhecido: {app}</C>, s ? <C c="dim">você quis dizer <C c="fg">{s}</C>?</C> : <C c="dim">apps: {OPENABLE.join(', ')}</C>);
        }
        o.openApp(app);
        return print(<C c="dim">Abrindo {APPS[app].title}…</C>);
      }
      case 'ls':
        return runLs(args);
      case 'cd': {
        const segs = resolvePath(cwdRef.current, args[0] ?? '~');
        if (segs === null) return print(<C c="red">cd: permissão negada: {args[0]}</C>);
        const node = getNode(segs);
        if (!node) return print(<C c="red">cd: diretório inexistente: {args[0]}</C>);
        if (node.type !== 'dir') return print(<C c="red">cd: não é um diretório: {args[0]}</C>);
        return changeDir(segs);
      }
      case 'pwd':
        return print(absPath(cwdRef.current));
      case 'cat':
        return runCat(args);
      case 'clear':
        return setEntries([]);
      case 'date':
        return print(new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'medium' }));
      case 'uptime':
        return print(`${new Date().toLocaleTimeString('pt-BR')}  ligado há ${formatDuration(performance.now())}, 1 usuário, ${o.windows.length} janela(s) aberta(s)`);
      case 'history':
        return print(...history.current.map((h, i) => <><C c="dim">{String(i + 1).padStart(4, ' ')}</C>  {h}</>));
      case 'echo':
        return print(trimmed.slice(cmd.length).trim());
      case 'neofetch':
        return neofetch();
      case 'theme': {
        const t = args[0]?.toLowerCase();
        if (t !== 'dark' && t !== 'light') return print(<C c="red">uso: theme dark|light</C>, <C c="dim">tema atual: {o.settings.theme}</C>);
        o.setSettings({ theme: t });
        return print(<>Tema alterado para <C c="green" b>{t === 'dark' ? 'escuro' : 'claro'}</C>.</>);
      }
      case 'wallpaper': {
        const id = args[0]?.toLowerCase();
        if (!id || !WALLPAPERS[id])
          return print(
            ...(id ? [<C c="red">wallpaper: papel de parede desconhecido: {id}</C>] : [<C c="dim">uso: wallpaper &lt;id&gt;</C>]),
            ...Object.entries(WALLPAPERS).map(([k, w]) => <><C c={k === o.settings.wallpaper ? 'green' : 'cyan'} b>{k.padEnd(10, ' ')}</C><C c="dim">{w.name}{k === o.settings.wallpaper ? ' (atual)' : ''}</C></>)
          );
        o.setSettings({ wallpaper: id });
        return print(<>Papel de parede: <C c="green" b>{WALLPAPERS[id].name}</C>.</>);
      }
      case 'ping':
        return runPing(args);
      case 'sudo':
        return print(
          <C c="dim">[sudo] senha para lucas: ********</C>,
          <><C c="red" b>lucas não está no arquivo sudoers.</C> Este incidente será reportado ao gerente de TI.</>,
          <C c="dim">(boa tentativa — aqui quem tem acesso root é o suporte)</C>
        );
      case 'exit':
      case 'logout':
        return o.closeWindow(windowId);
      default: {
        const s = closest(cmd.toLowerCase(), COMMAND_NAMES);
        return print(
          <C c="red">lsh: comando não encontrado: {cmd}</C>,
          s ? <C c="dim">você quis dizer <CmdLink run={s} onRun={runFromLink} />?</C> : <C c="dim">digite <CmdLink run="help" onRun={runFromLink} /> para ver os comandos.</C>
        );
      }
    }
  }

  // nós antigos guardam esta função; ela só usa refs e setState, então não fica "velha"
  function runFromLink(cmd) {
    if (jobRef.current) return;
    execute(cmd);
    inputRef.current?.focus({ preventScroll: true });
  }

  /* ---------- Tab ---------- */
  function complete() {
    const parts = value.split(' ');
    const last = parts[parts.length - 1];
    let candidates;
    let base = '';
    if (parts.length === 1) {
      candidates = COMMAND_NAMES.filter((c) => c.startsWith(last)).map((c) => ({ name: c, full: c + ' ' }));
    } else {
      const cmd = parts[0].toLowerCase();
      const fixed = cmd === 'open' ? OPENABLE : cmd === 'theme' ? ['dark', 'light'] : cmd === 'wallpaper' ? Object.keys(WALLPAPERS) : null;
      if (fixed) {
        candidates = fixed.filter((c) => c.startsWith(last)).map((c) => ({ name: c, full: c + ' ' }));
      } else {
        const slash = last.lastIndexOf('/');
        base = slash >= 0 ? last.slice(0, slash + 1) : '';
        const prefix = last.slice(slash + 1);
        const node = getNode(resolvePath(cwdRef.current, base || '.'));
        if (!node || node.type !== 'dir') return;
        candidates = Object.entries(node.children)
          .filter(([n, ch]) => n.startsWith(prefix) && (cmd !== 'cd' || ch.type === 'dir'))
          .map(([n, ch]) => ({ name: ch.type === 'dir' ? n + '/' : n, full: ch.type === 'dir' ? n + '/' : n + ' ' }));
      }
    }
    if (!candidates.length) return;
    const head = parts.slice(0, -1).join(' ') + (parts.length > 1 ? ' ' : '');
    if (candidates.length === 1) return setValue(head + base + candidates[0].full);
    const cp = commonPrefix(candidates.map((c) => c.full));
    const cur = last.slice(base.length);
    if (cp.length > cur.length) return setValue(head + base + cp);
    setEntries((e) => [
      ...e,
      mk('cmd', { cwd: cwdRef.current, text: value }),
      mk('out', { lines: [<span className="tm-ls">{candidates.map((c) => <span key={c.name}>{c.name.endsWith('/') ? <C c="blue" b>{c.name}</C> : c.name}</span>)}</span>] }),
    ]);
  }

  /* ---------- teclado ---------- */
  function onKeyDown(e) {
    const k = e.key;
    if (e.ctrlKey && (k === 'c' || k === 'C')) {
      // com texto selecionado, deixa copiar normalmente
      if (window.getSelection()?.toString()) return;
      e.preventDefault();
      if (jobRef.current) return jobRef.current.cancel();
      setEntries((en) => [...en, mk('cmd', { cwd: cwdRef.current, text: value + '^C', cancelled: true })]);
      setValue('');
      histIdx.current = -1;
      return;
    }
    if (e.ctrlKey && (k === 'l' || k === 'L')) {
      e.preventDefault();
      return setEntries([]);
    }
    if (jobRef.current) {
      if (k === 'Enter' || k === 'Tab') e.preventDefault();
      return;
    }
    if (k === 'Enter') {
      e.preventDefault();
      execute(value);
      setValue('');
      histIdx.current = -1;
    } else if (k === 'Tab') {
      e.preventDefault();
      complete();
    } else if (k === 'ArrowUp') {
      e.preventDefault();
      const h = history.current;
      if (!h.length) return;
      if (histIdx.current === -1) { draft.current = value; histIdx.current = h.length; }
      histIdx.current = Math.max(0, histIdx.current - 1);
      setValue(h[histIdx.current]);
    } else if (k === 'ArrowDown') {
      e.preventDefault();
      if (histIdx.current === -1) return;
      const h = history.current;
      histIdx.current += 1;
      if (histIdx.current >= h.length) { histIdx.current = -1; setValue(draft.current); }
      else setValue(h[histIdx.current]);
    }
  }

  // clicar em qualquer lugar foca o input (sem atrapalhar a seleção de texto)
  function onRootMouseUp(e) {
    if (e.target.closest('a, button')) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="tm-root" onMouseUp={onRootMouseUp}>
      <div className="tm-scroll" ref={scrollRef} role="log" aria-live="polite" aria-label="Saída do terminal">
        {entries.map((en) => (
          <motion.div
            key={en.id}
            className="tm-entry"
            initial={en.kind === 'cmd' ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {en.kind === 'welcome' && (
              <>
                <div className="tm-line tm-c-dim">Último login: {en.at.toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} em ttys000</div>
                <div className="tm-line">
                  Bem-vindo ao <C c="green" b>LucasOS</C> — terminal de {profile.name} ({profile.role}).
                </div>
                <div className="tm-line">
                  Digite <CmdLink run="help" onRun={runFromLink} /> para ver os comandos, ou experimente <CmdLink run="neofetch" onRun={runFromLink} /> e <CmdLink run="sobre" onRun={runFromLink} />.
                </div>
                <div className="tm-line">&nbsp;</div>
              </>
            )}
            {en.kind === 'cmd' && (
              <div className="tm-line">
                <Prompt cwd={en.cwd} />
                <span className="tm-c-fg">{en.text}</span>
              </div>
            )}
            {en.kind === 'out' && en.lines.map((l, i) => <div key={i} className="tm-line">{l === '' ? '\u00a0' : l}</div>)}
          </motion.div>
        ))}

        <div className={`tm-line tm-inputline ${busy ? 'is-busy' : ''}`}>
          <Prompt cwd={cwd} />
          <input
            ref={inputRef}
            className="tm-input"
            value={value}
            onChange={(e) => { setValue(e.target.value); histIdx.current = -1; }}
            onKeyDown={onKeyDown}
            aria-label="Comando do terminal"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
}

function FileName({ name }) {
  const c = name.endsWith('.pdf') ? 'red' : name.endsWith('.md') ? 'yellow' : 'fg';
  return <C c={c}>{name}</C>;
}

function CmdLink({ run, onRun }) {
  return (
    <button type="button" className="tm-cmdlink" onClick={() => onRun(run)} tabIndex={-1}>
      {run}
    </button>
  );
}

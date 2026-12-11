/* Ícones originais do LucasOS (SVG). Squircle com degradê + glifo branco. */

const G = {
  stroke: 'white',
  strokeWidth: 1.8,
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const ICONS = {
  finder: {
    bg: ['#5ac8fa', '#0a6cff'],
    glyph: (
      <>
        <path {...G} d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
        <path {...G} d="M3.5 10.5h17" />
      </>
    ),
  },
  about: {
    bg: ['#a78bfa', '#6d28d9'],
    glyph: (
      <>
        <circle {...G} cx="12" cy="8.5" r="3.5" />
        <path {...G} d="M5 19.5c1.2-3.4 3.9-5 7-5s5.8 1.6 7 5" />
      </>
    ),
  },
  terminal: {
    bg: ['#3a3a3c', '#0d0d0f'],
    glyph: (
      <>
        <path {...G} stroke="#34d399" d="M6 8l4 4-4 4" />
        <path {...G} stroke="#34d399" d="M12 16.5h6" />
      </>
    ),
  },
  resume: {
    bg: ['#ff6b6b', '#d62f3a'],
    glyph: (
      <>
        <path {...G} d="M7 3.5h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" />
        <path {...G} d="M14 3.5v4h4M9 12h6M9 15h6M9 18h4" />
      </>
    ),
  },
  github: {
    bg: ['#4b5563', '#111827'],
    glyph: (
      <>
        <circle {...G} cx="7" cy="6" r="2" />
        <circle {...G} cx="7" cy="18" r="2" />
        <circle {...G} cx="17" cy="8" r="2" />
        <path {...G} d="M7 8v8M17 10c0 4-6 3-9.2 6.6" />
      </>
    ),
  },
  messages: {
    bg: ['#5eead4', '#0d9488'],
    glyph: (
      <>
        <path {...G} d="M4.5 11.5c0-3.9 3.4-7 7.5-7s7.5 3.1 7.5 7-3.4 7-7.5 7c-1 0-2-.2-2.9-.5L5 19.5l1.2-3.4a6.7 6.7 0 0 1-1.7-4.6z" />
        <path {...G} d="M9 11.5h.01M12 11.5h.01M15 11.5h.01" strokeWidth="2.6" />
      </>
    ),
  },
  mail: {
    bg: ['#64d2ff', '#0a84ff'],
    glyph: (
      <>
        <rect {...G} x="3.5" y="6" width="17" height="12" rx="2" />
        <path {...G} d="M4 7l8 6 8-6" />
      </>
    ),
  },
  monitor: {
    bg: ['#30d158', '#0b7a35'],
    glyph: <path {...G} d="M3.5 13h3.5l2-5 3.5 10 2.5-7 1.5 2h4" />,
  },
  notes: {
    bg: ['#ffe066', '#f5b700'],
    glyph: (
      <>
        <rect {...G} stroke="#6b4f00" x="5" y="4" width="14" height="16" rx="2" />
        <path {...G} stroke="#6b4f00" d="M8 9h8M8 12.5h8M8 16h5" />
      </>
    ),
  },
  calculator: {
    bg: ['#ff9f0a', '#c25e00'],
    glyph: (
      <>
        <rect {...G} x="5.5" y="3.5" width="13" height="17" rx="2" />
        <path {...G} d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 15h.01M12 15h.01M15 15h.01M9 18h.01M12 18h.01M15 18h.01" strokeWidth="2.4" />
      </>
    ),
  },
  settings: {
    bg: ['#9ca3af', '#4b5563'],
    glyph: (
      <>
        <circle {...G} cx="12" cy="12" r="3" />
        <path
          {...G}
          d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4L6 18M18 18l-1.6-1.6M7.6 7.6L6 6"
        />
      </>
    ),
  },
};

export function AppIcon({ id, size = 56 }) {
  const icon = ICONS[id] ?? ICONS.finder;
  const gid = `g-${id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.35))' }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={icon.bg[0]} />
          <stop offset="1" stopColor={icon.bg[1]} />
        </linearGradient>
        <linearGradient id={`${gid}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity=".35" />
          <stop offset=".5" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* squircle */}
      <path d="M32 2c22 0 30 8 30 30s-8 30-30 30S2 54 2 32 10 2 32 2z" fill={`url(#${gid})`} />
      <path d="M32 2c22 0 30 8 30 30s-8 30-30 30S2 54 2 32 10 2 32 2z" fill={`url(#${gid}-shine)`} />
      <g transform="translate(12 12) scale(1.6667)">{icon.glyph}</g>
    </svg>
  );
}

/* Ícones de arquivo para a área de trabalho e o app Arquivos */
export function FileIcon({ kind = 'doc', size = 56 }) {
  if (kind === 'folder') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.3))' }}>
        <defs>
          <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc4ff" />
            <stop offset="1" stopColor="#2f8cf0" />
          </linearGradient>
        </defs>
        <path d="M6 14a4 4 0 0 1 4-4h14l5 5h25a4 4 0 0 1 4 4v4H6z" fill="#3f8fe0" />
        <rect x="6" y="20" width="52" height="34" rx="5" fill="url(#fold)" />
      </svg>
    );
  }
  if (kind === 'terminal' || kind === 'messages') return <AppIcon id={kind} size={size} />;
  const isPdf = kind === 'pdf';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.3))' }}>
      <path d="M14 4h26l12 12v42a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#f8fafc" />
      <path d="M40 4v10a2 2 0 0 0 2 2h10z" fill="#cbd5e1" />
      {isPdf ? (
        <>
          <rect x="16" y="34" width="32" height="14" rx="3" fill="#e5383b" />
          <text x="32" y="44.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="white" fontFamily="Inter, system-ui, sans-serif">PDF</text>
        </>
      ) : (
        <path d="M19 26h26M19 32h26M19 38h26M19 44h16" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

/* Logo do LucasOS (hexágono com iniciais) */
export function Logo({ size = 16, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M12 2l8.66 5v10L12 22l-8.66-5V7z" fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <text x="12" y="15.2" textAnchor="middle" fontSize="8" fontWeight="800" fill={color} fontFamily="Inter, system-ui, sans-serif">LS</text>
    </svg>
  );
}

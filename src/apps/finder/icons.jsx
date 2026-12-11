// Glifos pequenos (linha) usados na barra lateral e na barra de ferramentas do app Arquivos.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };

const PATHS = {
  person: (
    <>
      <circle {...P} cx="12" cy="8.5" r="3.5" />
      <path {...P} d="M5 19.5c1.2-3.4 3.9-5 7-5s5.8 1.6 7 5" />
    </>
  ),
  briefcase: (
    <>
      <rect {...P} x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path {...P} d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" />
    </>
  ),
  cap: (
    <>
      <path {...P} d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path {...P} d="M6.5 11.5v4c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4v-4M21.5 9.5v5" />
    </>
  ),
  spark: <path {...P} d="M12 3.5l2.2 5.6 5.8.9-4.3 4 1.1 5.8L12 17l-4.8 2.8 1.1-5.8-4.3-4 5.8-.9z" />,
  box: (
    <>
      <path {...P} d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </>
  ),
  pdf: (
    <>
      <path {...P} d="M7 3.5h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" />
      <path {...P} d="M14 3.5v4h4M9 13h6M9 16.5h4" />
    </>
  ),
  back: <path {...P} strokeWidth="2" d="M14.5 6l-6 6 6 6" />,
  forward: <path {...P} strokeWidth="2" d="M9.5 6l6 6-6 6" />,
  grid: (
    <>
      <rect {...P} x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect {...P} x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect {...P} x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect {...P} x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  list: <path {...P} d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth="2" />,
  search: (
    <>
      <circle {...P} cx="10.5" cy="10.5" r="6" />
      <path {...P} d="M15 15l5 5" />
    </>
  ),
  close: <path {...P} strokeWidth="2" d="M7 7l10 10M17 7L7 17" />,
  clear: (
    <>
      <circle cx="12" cy="12" r="9" fill="currentColor" />
      <path d="M9 9l6 6M15 9l-6 6" stroke="var(--fd-clear-x, #fff)" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  chevron: <path {...P} strokeWidth="2" d="M9.5 6l6 6-6 6" />,
  external: <path {...P} d="M14 4.5h5.5V10M19.5 4.5L11 13M17 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1H10" />,
  mail: (
    <>
      <rect {...P} x="3.5" y="6" width="17" height="12" rx="2" />
      <path {...P} d="M4 7l8 6 8-6" />
    </>
  ),
  pin: (
    <>
      <path {...P} d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" />
      <circle {...P} cx="12" cy="10" r="2.3" />
    </>
  ),
  calendar: (
    <>
      <rect {...P} x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path {...P} d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  eye: (
    <>
      <path {...P} d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle {...P} cx="12" cy="12" r="3" />
    </>
  ),
};

export function Glyph({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      {PATHS[name]}
    </svg>
  );
}

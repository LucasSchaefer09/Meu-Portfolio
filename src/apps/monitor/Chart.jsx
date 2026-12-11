import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

/*
  Gráfico de área/linha em SVG desenhado à mão.
  A cada atualização (1 s) o traçado é redesenhado e deslizado um passo
  para a esquerda via Web Animations (sem re-render a 60 fps).
  series: [{ data: number[], color: string, fill?: boolean }]
*/
const PAD_TOP = 6;

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

function buildPath(data, w, h, max) {
  const n = data.length;
  const dx = w / (n - 2); // o último ponto fica um passo fora da tela e desliza para dentro
  const y = (v) => PAD_TOP + (h - PAD_TOP) * (1 - Math.min(v, max) / max);
  let d = `M0 ${y(data[0]).toFixed(1)}`;
  // curva suave (Catmull-Rom → Bézier)
  for (let i = 0; i < n - 1; i++) {
    const p0 = data[Math.max(0, i - 1)], p1 = data[i], p2 = data[i + 1], p3 = data[Math.min(n - 1, i + 2)];
    const x1 = i * dx, x2 = (i + 1) * dx;
    const c1x = x1 + dx / 3, c2x = x2 - dx / 3;
    const c1y = y(p1) + (y(p2) - y(p0)) / 6;
    const c2y = y(p2) - (y(p3) - y(p1)) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y(p2).toFixed(1)}`;
  }
  return { line: d, area: `${d}L${((n - 1) * dx).toFixed(1)} ${h}L0 ${h}Z`, dx };
}

export default function Chart({ series, max: fixedMax, format, label }) {
  const uid = useId().replace(/:/g, '');
  const wrapRef = useRef(null);
  const groupRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const peak = Math.max(...series.flatMap((s) => s.data));
  const max = fixedMax ?? niceMax(peak * 1.15);
  const paths = w > 0 && h > 0 ? series.map((s) => buildPath(s.data, w, h, max)) : [];
  const dx = paths[0]?.dx ?? 0;

  // desliza o traçado um passo a cada novo ponto
  const first = series[0].data;
  useLayoutEffect(() => {
    const g = groupRef.current;
    if (!g || !dx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const anim = g.animate(
      [{ transform: 'translateX(0px)' }, { transform: `translateX(${-dx}px)` }],
      { duration: 1000, easing: 'linear', fill: 'forwards' }
    );
    return () => anim.cancel();
  }, [first, dx]);

  const grid = [0.25, 0.5, 0.75];

  return (
    <div className="mn-chart" ref={wrapRef} role="img" aria-label={label}>
      {w > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            {series.map((s, i) => (
              <linearGradient key={i} id={`${uid}-g${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: s.color, stopOpacity: s.fill ? 0.42 : 0.12 }} />
                <stop offset="1" style={{ stopColor: s.color, stopOpacity: 0 }} />
              </linearGradient>
            ))}
          </defs>
          {/* linhas de grade */}
          <g className="mn-grid">
            {grid.map((g) => {
              const gy = Math.round(PAD_TOP + (h - PAD_TOP) * (1 - g)) + 0.5;
              return <line key={g} x1="0" x2={w} y1={gy} y2={gy} />;
            })}
            {Array.from({ length: 5 }, (_, i) => {
              const gx = Math.round(((i + 1) * w) / 6) + 0.5;
              return <line key={`v${i}`} x1={gx} x2={gx} y1={PAD_TOP} y2={h} />;
            })}
          </g>
          <g ref={groupRef}>
            {paths.map((p, i) => (
              <g key={i}>
                <path d={p.area} fill={`url(#${uid}-g${i})`} />
                <path
                  d={p.line}
                  fill="none"
                  style={{ stroke: series[i].color }}
                  strokeWidth={series[i].fill ? 1.75 : 1.25}
                  strokeDasharray={series[i].dashed ? '3 3' : undefined}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </g>
        </svg>
      )}
      <span className="mn-chart-max">{format(max)}</span>
      <span className="mn-chart-span">60 s</span>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Select } from '../../components/dashboardParts.jsx';
import { chartData } from '../../data/dashboard.js';
import { useLang } from '../../i18n/LangContext.jsx';

const MAX = 4; // top of the y axis, in thousands

function Chart({ data }) {
  const svg = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [hovered, setHovered] = useState(null);
  const { t } = useLang();

  useEffect(() => {
    const observer = new ResizeObserver(() => setSize({ width: svg.current.clientWidth, height: svg.current.clientHeight }));
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);

  const { labels, values, highlight } = data;
  const last = values.length - 1;
  const font = Math.max(11, Math.min(14, height / 13));
  const left = font * 2.6;
  const plotLeft = left + font * 0.6;
  const plotRight = width - font * 0.8;
  const top = font * 0.7;
  const bottom = height - font * 2;
  const x = (i) => plotLeft + ((plotRight - plotLeft) * i) / last;
  const y = (v) => bottom - ((bottom - top) * v) / MAX;

  const line = values.reduce((path, v, i) => {
    if (i === 0) return `M${x(0)} ${y(v)}`;
    const mid = (x(i) + x(i - 1)) / 2;
    return `${path}C${mid} ${y(values[i - 1])} ${mid} ${y(v)} ${x(i)} ${y(v)}`;
  }, '');

  // tooltip
  const at = hovered ?? highlight;
  const px = x(at);
  const py = y(values[at]);
  const boxW = font * 4.6;
  const boxH = font * 2.9;
  const boxX = Math.min(width - boxW, Math.max(0, px - boxW / 2));
  const above = py - boxH - font * 0.6;
  const boxY = above > -font ? above : py + font;
  const label = at % 2 ? `${t(labels[(at - 1) / 2])} – ${t(labels[(at + 1) / 2])}` : t(labels[at / 2]);

  const onMove = (event) => {
    const mouse = event.clientX - svg.current.getBoundingClientRect().left;
    const i = Math.round(((mouse - x(0)) / (x(last) - x(0))) * last);
    setHovered(Math.min(last, Math.max(0, i)));
  };

  return (
    <svg id="chart" ref={svg} role="img" aria-label={t('Views over time')} onPointerMove={onMove} onPointerLeave={() => setHovered(null)}>
      {width > 0 && (
        <>
          <defs>
            <linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#20c250" stopOpacity=".42" /><stop offset="1" stopColor="#20c250" stopOpacity=".02" /></linearGradient>
          </defs>
          <g fontSize={font} fill="#326a60">
            {[0, 1, 2, 3, 4].map((v) => (
              <g key={v}>
                <line x1={left} x2={width} y1={y(v)} y2={y(v)} stroke="#d8f0df" strokeDasharray="5 4" />
                <text x={left - font * 0.9} y={y(v) + font * 0.35} textAnchor="end">{v ? `${v}k` : 0}</text>
              </g>
            ))}
            {labels.map((text, i) => (
              <text key={text} x={x(i * 2)} y={height - font * 0.3} textAnchor={i * 2 === last ? 'end' : 'middle'}>{t(text)}</text>
            ))}
          </g>
          <path d={`${line}L${x(last)} ${bottom}L${x(0)} ${bottom}z`} fill="url(#ga)" />
          <path d={line} fill="none" stroke="#1aa042" strokeWidth="2" />
          <line x1={px} x2={px} y1={py} y2={bottom} stroke="#4bb26a" strokeDasharray="3 3" />
          <circle cx={px} cy={py} r="4" fill="#fff" stroke="#1aa042" strokeWidth="2.5" />
          <g textAnchor="middle" fill="#fff">
            <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="5" fill="#072610" />
            <text x={boxX + boxW / 2} y={boxY + font * 1.25} fontSize={font * 1.05} fontWeight="600">{values[at].toFixed(1)}K</text>
            <text x={boxX + boxW / 2} y={boxY + font * 2.35} fontSize={font * 0.82}>{label}</text>
          </g>
        </>
      )}
    </svg>
  );
}

export default function AnalyticsChart() {
  const [period, setPeriod] = useState('week');
  const { t } = useLang();
  return (
    <section className="card">
      <header>
        <h2>{t('Analytics Overview')}</h2>
        <Select label={t('Chart period')} value={period} onChange={setPeriod} options={Object.entries(chartData).map(([key, d]) => [key, t(d.name)])} />
      </header>
      <Chart key={period} data={chartData[period]} />
    </section>
  );
}

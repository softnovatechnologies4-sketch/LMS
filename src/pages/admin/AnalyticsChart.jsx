import { useEffect, useRef, useState } from 'react';
import { Select } from '../../components/dashboardParts.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { useLang } from '../../i18n/LangContext.jsx';

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const key = (date) => date.toLocaleDateString('en-CA');
const shift = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

// Video views per day (from dailyStats), grouped for each chart period.
function buildData(views) {
  const on = (date) => views[key(date)] ?? 0;
  const week = [...Array(7)].map((_, i) => shift(6 - i));
  const month = [...Array(4)].map((_, w) => [...Array(7)].reduce((sum, _, d) => sum + on(shift(27 - w * 7 - d)), 0));
  const now = new Date();
  const year = [...Array(12)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1));
  return {
    week: { name: 'Last 7 days', labels: week.map((d) => days[d.getDay()]), values: week.map(on) },
    month: { name: 'Last 4 weeks', labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], values: month },
    year: {
      name: 'Last 12 months',
      labels: year.map((d) => months[d.getMonth()]),
      values: year.map((d) => Object.entries(views).reduce((sum, [day, n]) => sum + (day.startsWith(key(d).slice(0, 7)) ? n : 0), 0)),
    },
  };
}

// A round number just above the biggest value, so the top grid line is never cut.
const ceiling = (n) => {
  if (n <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(n));
  return Math.ceil(n / step) * step;
};
const short = (n) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(+n.toFixed(1)));

function Chart({ data }) {
  const svg = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [hovered, setHovered] = useState(null);
  const { t } = useLang();

  useEffect(() => {
    const observer = new ResizeObserver(() => svg.current && setSize({ width: svg.current.clientWidth, height: svg.current.clientHeight }));
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);

  const { labels, values } = data;
  const last = values.length - 1;
  const MAX = ceiling(Math.max(...values));
  const highlight = values.indexOf(Math.max(...values));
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
  const boxW = font * 6.4;
  const boxH = font * 2.9;
  const boxX = Math.min(width - boxW, Math.max(0, px - boxW / 2));
  const above = py - boxH - font * 0.6;
  const boxY = above > -font ? above : py + font;
  const label = t(labels[at]);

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
            {[0, 1, 2, 3, 4].map((step) => {
              const v = (MAX / 4) * step;
              return (
                <g key={step}>
                  <line x1={left} x2={width} y1={y(v)} y2={y(v)} stroke="#d8f0df" strokeDasharray="5 4" />
                  <text x={left - font * 0.9} y={y(v) + font * 0.35} textAnchor="end">{short(v)}</text>
                </g>
              );
            })}
            {labels.map((text, i) => (
              <text key={`${text}${i}`} x={x(i)} y={height - font * 0.3} textAnchor={i === last ? 'end' : i === 0 ? 'start' : 'middle'}>{t(text)}</text>
            ))}
          </g>
          <path d={`${line}L${x(last)} ${bottom}L${x(0)} ${bottom}z`} fill="url(#ga)" />
          <path d={line} fill="none" stroke="#1aa042" strokeWidth="2" />
          <line x1={px} x2={px} y1={py} y2={bottom} stroke="#4bb26a" strokeDasharray="3 3" />
          <circle cx={px} cy={py} r="4" fill="#fff" stroke="#1aa042" strokeWidth="2.5" />
          <g textAnchor="middle" fill="#fff">
            <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="5" fill="#072610" />
            <text x={boxX + boxW / 2} y={boxY + font * 1.25} fontSize={font * 1.05} fontWeight="600">{t('{n} views', { n: values[at] })}</text>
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
  const { dailyStats } = useApp();
  const chartData = buildData(Object.fromEntries(dailyStats.map((d) => [d.id, d.views ?? 0])));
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

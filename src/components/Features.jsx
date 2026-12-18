const features = [
  {
    title: 'Secure Access',
    text: 'Your data is safe with us',
    art: <><path d="M12 1 2.5 4.5V12c0 5.5 4 9 9.5 11 5.5-2 9.5-5.5 9.5-11V4.500z" fill="url(#gb)" /><path d="m7.5 12 3.2 3.200L16.5 9" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></>,
  },
  {
    title: 'High-Quality Videos',
    text: 'Learn with premium content',
    art: <><rect x="2" y="2" width="20" height="20" rx="8" fill="#a9c4fb" /><path d="M5.5 5c0-1.5 1.2-2 2.5-1.300l12 6.500c1.6 1 1.6 2.6 0 3.600l-12 6.500c-1.3.7-2.5.2-2.5-1.300z" fill="url(#gb)" /></>,
  },
  {
    title: 'Learn Anytime',
    text: 'From anywhere, anytime',
    art: <path d="M14.5 1 4 13.500h6.500L8.5 23 20 9.500h-7z" fill="url(#gy)" />,
  },
  {
    title: 'Track Progress',
    text: 'Monitor your learning',
    art: <g fill="url(#gv)"><rect x="1.5" y="14" width="5.5" height="8" rx="1" /><rect x="9.2" y="9" width="5.5" height="13" rx="1" /><rect x="17" y="2" width="5.5" height="20" rx="1" /></g>,
  },
];

export default function Features({ ref, style }) {
  return (
    <section className="feat" ref={ref} style={style}>
      {features.map((f) => (
        <div key={f.title}>
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{f.art}</svg>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </div>
      ))}
    </section>
  );
}

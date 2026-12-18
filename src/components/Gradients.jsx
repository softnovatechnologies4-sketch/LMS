// Gradients that the icons refer to by id, e.g. fill="url(#gv)".
export default function Gradients() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="gv" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a259f7" /><stop offset="1" stopColor="#4b1df0" /></linearGradient>
        <linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2f6bff" /><stop offset="1" stopColor="#1b2fe0" /></linearGradient>
        <linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffc21f" /><stop offset="1" stopColor="#ff9412" /></linearGradient>
      </defs>
    </svg>
  );
}

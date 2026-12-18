// Dark call-to-action band used near the bottom of the public pages.
export default function CtaBand({ eyebrow, title, children, actions }) {
  return (
    <section className="s-cta s-reveal">
      <div>
        {eyebrow && <span className="s-eyebrow s-eyebrow--dark">{eyebrow}</span>}
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
      <div className="s-actions">{actions}</div>
    </section>
  );
}

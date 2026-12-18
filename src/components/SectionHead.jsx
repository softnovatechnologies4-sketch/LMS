// Eyebrow + heading + intro used at the top of each content section.
export default function SectionHead({ eyebrow, title, children, center, aside }) {
  return (
    <div className={`s-head s-reveal${center ? ' s-head--center' : ''}`}>
      <div>
        {eyebrow && <span className="s-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
      {aside}
    </div>
  );
}

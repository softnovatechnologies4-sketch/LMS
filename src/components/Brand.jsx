import { Link } from 'react-router-dom';

export default function Brand({ tagline }) {
  return (
    <Link className="brand" to="/about">
      <img src="/img/logo.webp" alt="" width="50" height="52" />
      <span>
        Deliciously<b>Interactive</b>
        {tagline && <small>{tagline}</small>}
      </span>
    </Link>
  );
}

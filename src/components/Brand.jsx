import { Link } from 'react-router-dom';

export default function Brand({ tagline }) {
  return (
    <Link className="brand" to="/about">
      <img src="/img/logo.webp" alt="" width="52" height="52" />
      <span>
        Everything<b>Practically</b>
        {tagline && <small>{tagline}</small>}
      </span>
    </Link>
  );
}

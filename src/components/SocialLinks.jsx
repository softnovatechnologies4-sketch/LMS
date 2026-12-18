import Icon from './Icon.jsx';

// Put the links to your own pages here.
const socials = [
  ['youtube', 'YouTube', 'https://www.youtube.com'],
  ['linkedin', 'LinkedIn', 'https://www.linkedin.com'],
  ['facebook', 'Facebook', 'https://www.facebook.com'],
  ['x', 'X', 'https://x.com'],
];

export default function SocialLinks() {
  return (
    <div className="soc">
      {socials.map(([icon, label, url]) => (
        <a key={icon} href={url} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon name={icon} /></a>
      ))}
    </div>
  );
}

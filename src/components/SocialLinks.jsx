import Icon from './Icon.jsx';

// Everything Practically's own pages.
const socials = [
  ['youtube', 'YouTube', 'https://www.youtube.com/@Practicallyeverything2024'],
  ['instagram', 'Instagram', 'https://www.instagram.com/everything_practically'],
  ['tiktok', 'TikTok', 'https://www.tiktok.com/@practicallyeveryt'],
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

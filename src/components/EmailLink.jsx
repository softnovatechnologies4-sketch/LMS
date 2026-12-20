// The site's email address as a link that always opens somewhere to write the email.
// A plain mailto: link does nothing on computers without an email app, so computers get
// Gmail's compose page in a new tab; phones and tablets keep mailto:, which opens their mail app.
export const EMAIL = 'everythingpractically2024@gmail.com';

const onPhone = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export default function EmailLink({ children, className }) {
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}`;
  const phone = onPhone();
  return (
    <a
      className={className}
      href={phone ? `mailto:${EMAIL}` : gmail}
      {...(phone ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {children ?? <>everythingpractically2024<wbr />@gmail.com</>}
    </a>
  );
}

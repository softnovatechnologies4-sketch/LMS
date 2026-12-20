import { useLang } from '../i18n/LangContext.jsx';

// The WhatsApp number visitors chat with: country code first, digits only (no +, spaces or 0 at the start).
// Change this to the real number.
export const WHATSAPP_NUMBER = '94771234567';

// A round WhatsApp button fixed to the bottom-right corner. It opens a chat with a first message
// already typed in the visitor's language.
export default function WhatsAppButton() {
  const { t } = useLang();
  const message = t('Hello! I would like to know more about your courses.');
  const label = t('Chat with us on WhatsApp');
  return (
    <a
      className="wa-fab"
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16.04 3C9.06 3 3.38 8.66 3.38 15.62c0 2.23.59 4.4 1.7 6.32L3.3 28.5l6.73-1.76a12.7 12.7 0 0 0 6.01 1.52h.01c6.98 0 12.66-5.66 12.66-12.62S23.02 3 16.04 3Zm0 23.13h-.01a10.5 10.5 0 0 1-5.35-1.46l-.38-.23-4 1.04 1.07-3.88-.25-.4a10.4 10.4 0 0 1-1.61-5.58c0-5.79 4.73-10.5 10.54-10.5 2.81 0 5.46 1.1 7.45 3.08a10.4 10.4 0 0 1 3.08 7.43c0 5.8-4.73 10.5-10.54 10.5Zm5.78-7.86c-.32-.16-1.87-.92-2.16-1.02-.29-.11-.5-.16-.71.16-.21.32-.82 1.02-1 1.23-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.54-1.57a9.6 9.6 0 0 1-1.76-2.18c-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.98-2.34-.26-.62-.52-.53-.71-.54h-.61c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62s1.13 3.04 1.29 3.25c.16.21 2.22 3.38 5.38 4.74.75.32 1.34.52 1.8.66.75.24 1.44.2 1.98.12.6-.09 1.87-.76 2.13-1.5.26-.74.26-1.37.18-1.5-.08-.13-.29-.21-.61-.37Z"
        />
      </svg>
    </a>
  );
}

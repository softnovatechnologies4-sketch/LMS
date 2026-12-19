import { useEffect, useRef } from 'react';
import { useLang } from '../i18n/LangContext.jsx';

// Shows its children in a dialog. With no children, the dialog is closed.
// side: open as a panel that slides in from the right edge.
export default function Modal({ children, onClose, side }) {
  const { t } = useLang();
  const ref = useRef(null);
  const isOpen = Boolean(children);

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog ref={ref} className={side ? 'drawer' : ''} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dl">
        <button className="x" type="button" onClick={onClose} aria-label={t('Close')}>×</button>
        {children}
      </div>
    </dialog>
  );
}

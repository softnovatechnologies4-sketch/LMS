import { useEffect, useRef } from 'react';
import { useLang } from '../i18n/LangContext.jsx';

// Shows its children in a dialog. With no children, the dialog is closed.
export default function Modal({ children, onClose }) {
  const { t } = useLang();
  const ref = useRef(null);
  const isOpen = Boolean(children);

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dl">
        <button className="x" type="button" onClick={onClose} aria-label={t('Close')}>×</button>
        {children}
      </div>
    </dialog>
  );
}

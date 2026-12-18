import { useEffect, useRef } from 'react';

// Shows its children in a dialog. With no children, the dialog is closed.
export default function Modal({ children, onClose }) {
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
        <button className="x" type="button" onClick={onClose} aria-label="Close">×</button>
        {children}
      </div>
    </dialog>
  );
}

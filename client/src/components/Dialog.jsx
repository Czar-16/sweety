import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Dialog({ title, description, onDismiss, busy, critical = false, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return <dialog
    ref={ref}
    className="dialog"
    role={critical ? 'alertdialog' : undefined}
    aria-labelledby="dialog-title"
    aria-describedby="dialog-description"
    onCancel={(event) => {
      event.preventDefault();
      if (!busy) onDismiss();
    }}
  >
    <div className="dialog-header">
      <div><h2 id="dialog-title">{title}</h2><p id="dialog-description">{description}</p></div>
      <button className="icon-button" type="button" onClick={onDismiss} disabled={busy} aria-label="Close dialog">
        <X size={19} aria-hidden="true" />
      </button>
    </div>
    {children}
  </dialog>;
}

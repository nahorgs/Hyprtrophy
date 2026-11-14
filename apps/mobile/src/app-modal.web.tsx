import { useEffect, useId, useRef, useState, type ReactNode, type ReactPortal } from 'react';
const { createPortal } = require('react-dom') as { createPortal(children: ReactNode, container: Element): ReactPortal };
import type { ModalProps } from 'react-native';

// The browser owns modality, focus containment, Escape and focus return.
// The dialog node lives outside React's managed tree; only its content is portalled.
export function AppModal({ label, children, visible = true, onRequestClose, onShow }: ModalProps & { label: string }) {
  const id = 'modal-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [dialog] = useState(() => typeof document === 'undefined' ? undefined : document.createElement('dialog'));
  const handlers = useRef({ onRequestClose, onShow });
  handlers.current = { onRequestClose, onShow };
  useEffect(() => {
    if (!dialog) return;
    dialog.id = id;
    dialog.setAttribute('data-hi-modal', '');
    Object.assign(dialog.style, { position: 'fixed', inset: '0', margin: '0', border: '0', padding: '0',
      width: '100vw', height: '100dvh', maxWidth: 'none', maxHeight: 'none', background: 'transparent', overflow: 'auto' });
    const style = document.createElement('style');
    style.textContent = 'dialog[data-hi-modal]:modal { display:flex; flex-direction:column; overscroll-behavior:contain } dialog[data-hi-modal]::backdrop { background:transparent; overflow:hidden; overscroll-behavior:contain }';
    const cancel = (event: Event) => { event.preventDefault(); handlers.current.onRequestClose?.(event as never); };
    dialog.addEventListener('cancel', cancel);
    document.head.append(style); document.body.append(dialog);
    return () => { dialog.removeEventListener('cancel', cancel); if (dialog.open) dialog.close(); dialog.remove(); style.remove(); };
  }, [dialog, id]);
  useEffect(() => {
    if (!dialog?.isConnected) return;
    dialog.setAttribute('aria-label', label);
    const heading = dialog.querySelector<HTMLElement>('[role="heading"],h1,h2,h3');
    if (heading) { heading.id ||= id + '-title'; dialog.setAttribute('aria-labelledby', heading.id); }
    else dialog.removeAttribute('aria-labelledby');
    if (visible && !dialog.open) { dialog.showModal(); handlers.current.onShow?.({} as never); }
    else if (!visible && dialog.open) dialog.close();
  }, [dialog, visible, label, id]);
  return dialog ? createPortal(visible ? children : null, dialog) : null;
}

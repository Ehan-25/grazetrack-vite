import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

const dialogStack: HTMLDivElement[] = [];
const backgroundInertState = new Map<HTMLElement, boolean>();

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  size?: 'msm' | 'mlg';
}

export default function Modal({ title, onClose, children, footer, size = 'msm' }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  onCloseRef.current = onClose;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const overlay = overlayRef.current;
    if (!dialog || !overlay) return;

    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialogStack.length === 0 && overlay.parentElement) {
      Array.from(overlay.parentElement.children).forEach((child) => {
        if (!(child instanceof HTMLElement) || child.classList.contains('overlay')) return;
        backgroundInertState.set(child, child.inert);
        child.inert = true;
      });
    }

    dialogStack.push(dialog);
    const focusableElements = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));
    const initialFocus = focusableElements()[0] ?? dialog;
    initialFocus.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (dialogStack[dialogStack.length - 1] !== dialog) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = focusableElements();
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const wasTopmost = dialogStack[dialogStack.length - 1] === dialog;
      const index = dialogStack.indexOf(dialog);
      if (index >= 0) dialogStack.splice(index, 1);
      if (!wasTopmost) return;

      if (dialogStack.length === 0) {
        backgroundInertState.forEach((wasInert, element) => { element.inert = wasInert; });
        backgroundInertState.clear();
      }
      const opener = openerRef.current;
      if (opener?.isConnected && !opener.closest('[inert]')) opener.focus();
      else if (dialogStack.length) dialogStack[dialogStack.length - 1].focus();
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      className="overlay"
      style={{ display: 'flex' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`modal ${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="mh">
          <h2 className="mh-title" id={titleId}>{title}</h2>
          <button className="mh-close" type="button" aria-label="Close dialog" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="mb">{children}</div>
        <div className="mf">{footer}</div>
      </div>
    </div>
  );
}

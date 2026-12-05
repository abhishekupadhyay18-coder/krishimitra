import { useEffect } from 'react';

/**
 * Closes a popover on Escape or on a pointer press outside `ref`.
 * @param {boolean} open
 * @param {(reason: 'escape'|'outside') => void} onClose must be stable (useCallback)
 * @param {{ current: HTMLElement | null }} ref the popover wrapper (trigger + panel)
 */
export function useDismiss(open, onClose, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose('escape');
    };
    const onPointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose('outside');
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open, onClose, ref]);
}

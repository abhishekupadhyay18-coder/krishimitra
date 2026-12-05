import { useCallback, useId, useRef, useState } from 'react';
import { useDismiss } from '../hooks/useDismiss.js';
import OptionList from './OptionList.jsx';
import { iconBtn, panel } from '../ui.js';

/** An icon button that opens a small list of choices (used for language and theme). */
export default function OptionMenu({ label, icon: Icon, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const close = useCallback((reason) => {
    setOpen(false);
    if (reason === 'escape') buttonRef.current?.focus();
  }, []);
  useDismiss(open, close, wrapRef);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={current ? `${label}: ${current.label}` : label}
        className={iconBtn}
      >
        <Icon size={20} aria-hidden="true" />
      </button>
      {open && (
        <div id={panelId} className={`absolute right-0 top-full z-40 mt-2 w-48 max-w-[calc(100vw-1rem)] ${panel}`}>
          <OptionList
            label={label}
            value={value}
            options={options}
            onChange={(next) => {
              onChange(next);
              close('select');
              buttonRef.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}

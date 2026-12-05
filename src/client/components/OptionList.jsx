import { Check } from 'lucide-react';
import { focusRing } from '../ui.js';

/** A radio group rendered as full-width buttons. Used inside the language, theme and account menus. */
export default function OptionList({ label, value, options, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-1">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-3 text-left font-medium ${
              selected ? 'bg-brand-soft text-brand-soft-ink' : 'text-ink hover:bg-surface-alt'
            } ${focusRing}`}
          >
            <span>{o.label}</span>
            {selected && <Check size={18} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

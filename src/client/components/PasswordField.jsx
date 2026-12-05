import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import { fieldErrorCls, focusRing, hintCls, inputCls, labelCls } from '../ui.js';

export default function PasswordField({ label, name, error, hint, ...rest }) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? 'text' : 'password'}
          className={`${inputCls} pr-12`}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}
          aria-pressed={show}
          className={`absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-ink-soft hover:text-ink ${focusRing}`}
        >
          {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      {hint && !error && <p id={`${id}-hint`} className={hintCls}>{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className={fieldErrorCls}>{error}</p>}
    </div>
  );
}

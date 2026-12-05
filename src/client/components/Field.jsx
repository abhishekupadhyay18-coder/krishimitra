import { fieldErrorCls, hintCls, inputCls, labelCls } from '../ui.js';

/** Text input, or a select when `options` is given. options: string[] or {value,label}[] */
export default function Field({ label, name, error, hint, options, placeholder, allowEmpty = true, ...rest }) {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const common = {
    id,
    name,
    className: inputCls,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
  };
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      {options ? (
        <select {...common} {...rest}>
          {allowEmpty && <option value="">{placeholder || label}</option>}
          {options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return <option key={opt.value} value={opt.value}>{opt.label}</option>;
          })}
        </select>
      ) : (
        <input {...common} placeholder={placeholder} {...rest} />
      )}
      {hint && !error && <p id={`${id}-hint`} className={hintCls}>{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className={fieldErrorCls}>{error}</p>}
    </div>
  );
}

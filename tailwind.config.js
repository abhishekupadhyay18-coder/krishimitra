/** Every colour comes from a CSS variable (see src/client/index.css), so light and dark themes share one set of class names. */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/client/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: token('page'),
        surface: token('surface'),
        'surface-alt': token('surface-alt'),
        field: token('field'),
        ink: token('ink'),
        'ink-soft': token('ink-soft'),
        placeholder: token('placeholder'),
        line: token('line'),
        'line-strong': token('line-strong'),
        brand: token('brand'),
        'brand-hover': token('brand-hover'),
        'brand-on': token('brand-on'),
        'brand-soft': token('brand-soft'),
        'brand-soft-ink': token('brand-soft-ink'),
        link: token('link'),
        danger: token('danger'),
        'danger-hover': token('danger-hover'),
        'danger-on': token('danger-on'),
        'danger-soft': token('danger-soft'),
        'danger-ink': token('danger-ink'),
        'danger-line': token('danger-line'),
        'warn-soft': token('warn-soft'),
        'warn-ink': token('warn-ink'),
        'warn-line': token('warn-line'),
        'ok-soft': token('ok-soft'),
        'ok-ink': token('ok-ink'),
        'ok-line': token('ok-line'),
        focus: token('focus'),
      },
    },
  },
  plugins: [],
};

// Shared class names. Colours are semantic tokens (see tailwind.config.js), so every
// element follows the active light/dark theme automatically.

export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-page';

export const inputCls =
  'w-full rounded-lg border border-line-strong bg-field px-3 py-3 text-base text-ink placeholder:text-placeholder focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus disabled:cursor-not-allowed disabled:opacity-70';
export const labelCls = 'mb-1 block text-sm font-medium text-ink';
export const hintCls = 'mt-1 text-sm text-ink-soft';
export const fieldErrorCls = 'mt-1 text-sm font-medium text-danger-ink';

const btnBase = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;
const primary = 'bg-brand text-brand-on hover:bg-brand-hover';
const secondary = 'border border-line-strong bg-surface text-ink hover:bg-surface-alt';
const danger = 'bg-danger text-danger-on hover:bg-danger-hover';

// Full width on phones, natural width from the "sm" breakpoint up.
export const btnPrimary = `${btnBase} ${primary} w-full sm:w-auto`;
export const btnSecondary = `${btnBase} ${secondary} w-full sm:w-auto`;
export const btnDanger = `${btnBase} ${danger} w-full sm:w-auto`;
// Always full width (authentication forms).
export const btnPrimaryBlock = `${btnBase} ${primary} w-full`;
// Natural width at every size (row actions such as Edit / Delete).
export const btnSecondaryInline = `${btnBase} ${secondary}`;

// Links that look like buttons.
export const linkBtn = `${btnBase} ${secondary} w-full sm:w-auto`;
export const linkBtnPrimary = `${btnBase} ${primary} w-full sm:w-auto`;

export const linkText = `font-semibold text-link underline underline-offset-2 hover:no-underline rounded-sm ${focusRing}`;

export const iconBtn = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink hover:bg-surface-alt ${focusRing}`;

export const card = 'rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-6';
export const panel =
  'rounded-xl border border-line bg-surface p-2 text-ink shadow-lg';

export const errorBox = 'rounded-lg border border-danger-line bg-danger-soft p-3 text-sm font-medium text-danger-ink';
export const warnBox = 'rounded-lg border border-warn-line bg-warn-soft p-3 text-warn-ink';
export const okBox = 'rounded-lg border border-ok-line bg-ok-soft p-3 text-sm font-medium text-ok-ink';

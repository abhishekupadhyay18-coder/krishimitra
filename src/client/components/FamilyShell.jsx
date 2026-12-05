import { useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import ThemeSelector from './ThemeSelector.jsx';
import { btnSecondaryInline } from '../ui.js';

/** Frame for the family-member pages (no farmer sidebar: a family member only sees what they were allowed). */
export default function FamilyShell({ title, mobile, onLogout, children }) {
  const { t } = useI18n();

  useEffect(() => {
    document.title = `${title} · KrishiMitra`;
  }, [title]);

  return (
    <div className="min-h-dvh bg-page text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-link">KrishiMitra</p>
            {mobile && <p className="hidden truncate text-sm text-ink-soft sm:block">{t('fam.signedInAs', { mobile })}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageSelector />
            <ThemeSelector />
            {onLogout && (
              <button type="button" onClick={onLogout} className={btnSecondaryInline}>
                <LogOut size={18} aria-hidden="true" />
                <span className="hidden sm:inline">{t('fam.logout')}</span>
                <span className="sr-only sm:hidden">{t('fam.logout')}</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-3 py-6 sm:px-4">
        <h1 className="mb-4 text-2xl font-bold">{title}</h1>
        {children}
      </main>
    </div>
  );
}

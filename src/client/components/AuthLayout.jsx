import { useEffect } from 'react';
import { useI18n } from '../context/I18nContext.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import ThemeSelector from './ThemeSelector.jsx';

export default function AuthLayout({ title, children }) {
  const { t } = useI18n();

  useEffect(() => {
    document.title = `${title} · KrishiMitra`;
  }, [title]);

  return (
    <div className="flex min-h-dvh flex-col bg-page text-ink">
      <div className="flex justify-end gap-2 p-3">
        <LanguageSelector />
        <ThemeSelector />
      </div>
      <main className="flex flex-1 items-start justify-center px-4 pb-8 sm:items-center">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <p className="text-3xl font-bold text-link">KrishiMitra</p>
            <p className="mt-1 text-ink-soft">{t('brand.tagline')}</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h1 className="mb-4 text-xl font-semibold">{title}</h1>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

import { Globe } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import OptionMenu from './OptionMenu.jsx';

export default function LanguageSelector() {
  const { t, language, setLanguage, languages } = useI18n();
  const options = languages.map((l) => ({ value: l.code, label: l.nativeLabel }));
  return <OptionMenu label={t('common.language')} icon={Globe} value={language} options={options} onChange={setLanguage} />;
}

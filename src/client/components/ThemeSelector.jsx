import { Monitor, Moon, Sun } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import { THEMES, useTheme } from '../context/ThemeContext.jsx';
import OptionMenu from './OptionMenu.jsx';

const ICONS = { light: Sun, dark: Moon, system: Monitor };

export default function ThemeSelector() {
  const { t } = useI18n();
  const { preference, setTheme } = useTheme();
  const options = THEMES.map((value) => ({ value, label: t(`theme.${value}`) }));
  return <OptionMenu label={t('common.theme')} icon={ICONS[preference]} value={preference} options={options} onChange={setTheme} />;
}

import { useSearchParams } from 'react-router-dom';
import AppShell from '../components/AppShell.jsx';
import ChatPanel from '../components/ai/ChatPanel.jsx';
import CropScanPanel from '../components/ai/CropScanPanel.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { focusRing } from '../ui.js';

const TABS = [
  { id: 'chat', labelKey: 'ai.tabChat' },
  { id: 'scan', labelKey: 'ai.tabScan' },
];

export default function AiHelpPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'scan' ? 'scan' : 'chat';

  return (
    <AppShell title={t('nav.ai')}>
      <div className="space-y-4">
        <div role="tablist" aria-label={t('ai.tabsLabel')} className="flex gap-2">
          {TABS.map((tabInfo) => (
            <button
              key={tabInfo.id}
              type="button"
              role="tab"
              id={`tab-${tabInfo.id}`}
              aria-selected={tab === tabInfo.id}
              aria-controls={`panel-${tabInfo.id}`}
              onClick={() => setParams({ tab: tabInfo.id }, { replace: true })}
              className={`min-h-[44px] flex-1 rounded-lg px-4 font-semibold sm:flex-none ${focusRing} ${
                tab === tabInfo.id ? 'bg-brand text-brand-on' : 'border border-line-strong bg-surface text-ink hover:bg-surface-alt'
              }`}
            >
              {t(tabInfo.labelKey)}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="panel-chat" aria-labelledby="tab-chat" hidden={tab !== 'chat'}>
          <ChatPanel />
        </div>
        <div role="tabpanel" id="panel-scan" aria-labelledby="tab-scan" hidden={tab !== 'scan'}>
          <CropScanPanel />
        </div>
      </div>
    </AppShell>
  );
}

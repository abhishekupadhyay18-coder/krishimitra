import { useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import * as aiApi from '../../services/aiApi.js';
import { btnPrimary, btnSecondary, card, errorBox, inputCls, labelCls, focusRing } from '../../ui.js';

const MAX_STORED = 50;
const MAX_SENT = 8;
const SUGGESTION_KEYS = ['chat.sug1', 'chat.sug2', 'chat.sug3', 'chat.sug4'];

const storageKey = (userId) => `km_ai_chat_${userId}`;

// Every message is exactly { role: 'user' | 'assistant', content: string }.
function loadChat(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      : [];
  } catch {
    return [];
  }
}

/**
 * @param {{scopeId?: string, sendChat?: (messages: object[], language: string) => Promise<any>}} props
 *   A farmer uses the defaults. A family member passes a scopeId (separate saved history per farm) and
 *   a sendChat that calls the family-access endpoint.
 */
export default function ChatPanel({ scopeId, sendChat = aiApi.chat }) {
  const { user } = useAuth();
  const scope = scopeId ?? user?.id ?? 'guest';
  const { t, tError, language } = useI18n();
  const [messages, setMessages] = useState(() => loadChat(scope));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(scope), JSON.stringify(messages.slice(-MAX_STORED)));
    } catch {
      // storage unavailable: history will not persist
    }
  }, [messages, scope]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, busy]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setBusy(true);
    try {
      const payload = next.slice(-MAX_SENT).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
      const res = await sendChat(payload, language);
      setMessages([...next, { role: 'assistant', content: res.data.message.content }]);
    } catch (err) {
      setMessages(messages); // never show a made-up answer: take the question back so it can be retried
      setInput(content);
      setError(tError(err, 'error.AI_UNAVAILABLE'));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const clearChat = () => {
    if (window.confirm(t('chat.clearConfirm'))) setMessages([]);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">{t('chat.disclaimer')}</p>

      <section className={`${card} space-y-3`} aria-label={t('chat.conversation')}>
        {messages.length === 0 ? (
          <div>
            <p className="mb-2">{t('chat.suggestionsIntro')}</p>
            <div className="flex flex-col gap-2">
              {SUGGESTION_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setInput(t(key))}
                  className={`min-h-[44px] rounded-lg border border-line-strong bg-surface px-3 py-2 text-left hover:bg-surface-alt ${focusRing}`}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div role="log" aria-live="polite" className="max-h-[55vh] space-y-3 overflow-y-auto">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2 ${
                    m.role === 'user' ? 'bg-brand text-brand-on' : 'border border-line bg-surface-alt text-ink'
                  }`}
                >
                  {m.role === 'assistant' && <p className="mb-1 text-xs font-semibold opacity-80">{t('chat.aiLabel')}</p>}
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-ink-soft">{t('chat.thinking')}</p>}
            <div ref={endRef} />
          </div>
        )}
      </section>

      {error && <p role="alert" className={errorBox}>{error}</p>}

      <form onSubmit={onSubmit} className={`${card} space-y-3`}>
        <label htmlFor="chat-input" className={labelCls}>{t('chat.yourQuestion')}</label>
        <textarea
          id="chat-input"
          rows={3}
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={busy}
          placeholder={t('chat.placeholder')}
          className={inputCls}
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" disabled={busy || !input.trim()} className={btnPrimary}>
            <Send size={18} aria-hidden="true" />
            {busy ? t('chat.sending') : t('chat.send')}
          </button>
          {messages.length > 0 && (
            <button type="button" onClick={clearChat} disabled={busy} className={btnSecondary}>
              <Trash2 size={18} aria-hidden="true" />
              {t('chat.clear')}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

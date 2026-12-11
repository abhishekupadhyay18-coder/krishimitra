import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const NotificationContext = createContext(null);
const MAX_ITEMS = 50;
export const CATEGORIES = ['weather', 'task', 'ai', 'system'];

const storageKey = (userId) => `km_notifications_${userId}`;

function readItems(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((n) => n && typeof n.id === 'string' && (typeof n.titleKey === 'string' || typeof n.title === 'string'))
      : [];
  } catch {
    return [];
  }
}

function writeItems(userId, items) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(items));
  } catch {
    // storage unavailable: notifications simply will not persist
  }
}

/**
 * Notifications live in this browser only (no database table).
 * They store translation KEYS, so they are shown in whichever language is selected later.
 */
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState({ userId: null, items: [] });

  useEffect(() => {
    setState({ userId, items: userId ? readItems(userId) : [] });
  }, [userId]);

  useEffect(() => {
    if (state.userId && state.userId === userId) writeItems(state.userId, state.items);
  }, [state, userId]);

  /** @param {{dedupeKey?: string, category?: string, titleKey: string, bodyKey?: string, params?: object}} n */
  const addNotification = useCallback(({ dedupeKey, category = 'system', titleKey, bodyKey = '', params = {} }) => {
    setState((s) => {
      if (!s.userId) return s;
      const id = dedupeKey ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      if (s.items.some((n) => n.id === id)) return s;
      const item = {
        id,
        category: CATEGORIES.includes(category) ? category : 'system',
        titleKey,
        bodyKey,
        params,
        createdAt: new Date().toISOString(),
        read: false,
      };
      return { ...s, items: [item, ...s.items].slice(0, MAX_ITEMS) };
    });
  }, []);

  const markAllRead = useCallback(() => {
    setState((s) => ({ ...s, items: s.items.map((n) => ({ ...n, read: true })) }));
  }, []);

  const clearAll = useCallback(() => {
    setState((s) => ({ ...s, items: [] }));
  }, []);

  const value = useMemo(() => {
    const items = state.userId === userId ? state.items : [];
    return { items, unreadCount: items.filter((n) => !n.read).length, addNotification, markAllRead, clearAll };
  }, [state, userId, addNotification, markAllRead, clearAll]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { subscribeXp } from '../xpSocket';
import { ToastQueue } from '../../../components/Toast/Toast';

const MAX_VISIBLE_TOASTS = 5;
const XP_TOAST_DURATION_MS = 3000;
const LEVEL_UP_TOAST_DURATION_MS = 5000;

const XpContext = createContext({ lastXp: null, lastLevelUp: null });

export const XpProvider = ({ children }) => {
  const { t } = useTranslation('gamification');
  const [lastXp, setLastXp] = useState(null); // { amount, at }
  const [lastLevelUp, setLastLevelUp] = useState(null); // { newLevel, title, unlockedAt, at }
  const [toastQueue, setToastQueue] = useState([]);
  const nextToastIdRef = useRef(1);

  const enqueueToast = useCallback((toast) => {
    const id = nextToastIdRef.current++;
    setToastQueue((prev) => [...prev, { ...toast, id }]);
  }, []);

  const handleDismiss = useCallback((id) => {
    setToastQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeXp((envelope) => {
      const event = envelope?.event;
      const payload = envelope?.data ?? envelope;
      const at = envelope?.timestamp || Date.now();

      if (!event || event === 'xp:gained') {
        const amount = Number(payload?.xpGained);
        if (!Number.isFinite(amount) || amount <= 0) return;

        setLastXp({ amount, at });
        enqueueToast({
          message: t('xpToast', { xp: amount }),
          variant: 'success',
          duration: XP_TOAST_DURATION_MS,
        });
        return;
      }

      if (event === 'level:up') {
        const newLevel = Number(payload?.newLevel);
        if (!Number.isFinite(newLevel) || newLevel <= 0) return;

        const title = payload.title;
        const unlockedAt = payload?.unlockedAt ?? null;

        setLastLevelUp({ newLevel, title, unlockedAt, at });
        enqueueToast({
          message: t('levelUpToast', { level: newLevel, title }),
          variant: 'levelUp',
          duration: LEVEL_UP_TOAST_DURATION_MS,
        });
      }
    });

    return unsubscribe;
  }, [t, enqueueToast]);

  const visibleToasts = toastQueue.slice(0, MAX_VISIBLE_TOASTS);

  return (
    <XpContext.Provider value={{ lastXp, lastLevelUp }}>
      {children}
      <ToastQueue toasts={visibleToasts} onDismiss={handleDismiss} />
    </XpContext.Provider>
  );
};

export const useXp = () => useContext(XpContext);

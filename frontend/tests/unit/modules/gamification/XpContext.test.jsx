import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { XpProvider, useXp } from '@/modules/gamification/context/XpContext';
import { subscribeXp } from '@/modules/gamification/xpSocket';
import { LANGS, tr, useLang } from '../../../utils/i18n';

vi.mock('@/modules/gamification/xpSocket', () => ({
  subscribeXp: vi.fn(),
}));

function XpConsumer() {
  const { lastXp, lastLevelUp } = useXp();
  return (
    <div>
      <span data-testid="last-xp">{lastXp ? lastXp.amount : 'none'}</span>
      <span data-testid="last-level-up">
        {lastLevelUp ? `${lastLevelUp.newLevel}:${lastLevelUp.title}` : 'none'}
      </span>
    </div>
  );
}

describe('XpContext', () => {
  let socketHandler;
  let unsubscribe;

  beforeEach(() => {
    vi.clearAllMocks();
    unsubscribe = vi.fn();
    subscribeXp.mockImplementation((handler) => {
      socketHandler = handler;
      return unsubscribe;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe.each(LANGS)('xp:gained and level:up events (%s)', (lng) => {
    it('queues all 14 rapid xp:gained (+2 XP) events and shows level:up toast', async () => {
      await useLang(lng);
      vi.useFakeTimers();

      render(
        <XpProvider>
          <XpConsumer />
        </XpProvider>
      );

      act(() => {
        for (let i = 0; i < 14; i += 1) {
          socketHandler({ event: 'xp:gained', data: { xpGained: 2 } });
        }
        socketHandler({
          event: 'level:up',
          data: {
            newLevel: 2,
            title: 'Beginner',
            unlockedAt: '2026-11-28T17:26:50.1141165',
          },
        });
      });

      expect(screen.getByTestId('last-xp')).toHaveTextContent('2');
      expect(screen.getByTestId('last-level-up')).toHaveTextContent('2:Beginner');

      // At most 5 toasts visible at once
      let visibleToasts = screen.getAllByRole('status');
      expect(visibleToasts).toHaveLength(5);
      visibleToasts.forEach((toast) => {
        expect(toast).toHaveTextContent(tr('gamification:xpToast', { xp: 2 }));
        expect(toast).toHaveAttribute('aria-live', 'polite');
      });

      // Advance 2 batches of 3s (10 toasts dismissed: 5, 10) -> remaining 4 XP + 1 level:up
      for (let batch = 0; batch < 2; batch += 1) {
        act(() => {
          vi.advanceTimersByTime(3000);
        });
      }

      visibleToasts = screen.getAllByRole('status');
      expect(visibleToasts).toHaveLength(5);
      for (let i = 0; i < 4; i += 1) {
        expect(visibleToasts[i]).toHaveTextContent(tr('gamification:xpToast', { xp: 2 }));
      }
      expect(visibleToasts[4]).toHaveTextContent(
        tr('gamification:levelUpToast', { level: 2, title: 'Beginner' })
      );

      // After 3000ms, the remaining 4 XP toasts auto-dismiss, level:up (5000ms) stays
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      visibleToasts = screen.getAllByRole('status');
      expect(visibleToasts).toHaveLength(1);
      expect(visibleToasts[0]).toHaveTextContent(
        tr('gamification:levelUpToast', { level: 2, title: 'Beginner' })
      );

      // After another 2000ms (total 5000ms), level:up auto-dismisses
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  it('allows dismissing queued toasts with keyboard Escape', async () => {
    const user = userEvent.setup();

    render(
      <XpProvider>
        <XpConsumer />
      </XpProvider>
    );

    act(() => {
      socketHandler({ event: 'xp:gained', data: { xpGained: 2 } });
      socketHandler({ event: 'level:up', data: { newLevel: 2, title: 'Beginner' } });
    });

    expect(screen.getAllByRole('status')).toHaveLength(2);

    await user.keyboard('{Escape}');
    expect(screen.getAllByRole('status')).toHaveLength(1);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('ignores invalid payloads and unsubscribes on unmount', () => {
    const { unmount } = render(
      <XpProvider>
        <XpConsumer />
      </XpProvider>
    );

    act(() => {
      socketHandler({ event: 'xp:gained', data: { xpGained: 0 } });
      socketHandler({ event: 'level:up', data: { newLevel: 0, title: 'Invalid' } });
      socketHandler({ event: 'unknown:event', data: {} });
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});

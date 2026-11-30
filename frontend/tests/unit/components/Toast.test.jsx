import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Toast, { ToastQueue } from '@/components/Toast/Toast';
import { LANGS, tr, useLang } from '../../utils/i18n';

describe('Toast', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders error toast with role="alert" and aria-live="assertive"', () => {
    render(<Toast message="Something failed" variant="error" onDismiss={vi.fn()} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something failed');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
  });

  it('renders success toast with role="status" and aria-live="polite"', () => {
    render(<Toast message="+2 XP" variant="success" onDismiss={vi.fn()} />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('+2 XP');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('aria-atomic', 'true');
  });

  it('renders levelUp toast with role="status" and level-up class', () => {
    render(<Toast message="Level 2!" variant="levelUp" onDismiss={vi.fn()} />);

    const status = screen.getByRole('status');
    expect(status).toHaveClass('toast--level-up');
    expect(status).toHaveAttribute('aria-live', 'polite');
  });

  it('auto-dismisses after duration', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();

    render(<Toast message="Auto hide" onDismiss={onDismiss} duration={3000} />);

    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  describe.each(LANGS)('keyboard and button dismiss (%s)', (lng) => {
    it('dismisses via close button using keyboard', async () => {
      await useLang(lng);
      const user = userEvent.setup();
      const onDismiss = vi.fn();

      render(<Toast message="Closable" onDismiss={onDismiss} />);

      const closeBtn = screen.getByRole('button', { name: tr('common:close') });
      closeBtn.focus();
      expect(closeBtn).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });

  it('dismisses when Escape key is pressed', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(<Toast message="Escape me" onDismiss={onDismiss} />);

    await user.keyboard('{Escape}');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('ToastQueue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders multiple queued toasts and dismisses only the first on Escape', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const toasts = [
      { id: 1, message: '+2 XP', variant: 'success', duration: 3000 },
      { id: 2, message: '+2 XP', variant: 'success', duration: 3000 },
    ];

    render(<ToastQueue toasts={toasts} onDismiss={onDismiss} />);

    expect(screen.getAllByRole('status')).toHaveLength(2);

    await user.keyboard('{Escape}');
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(1);
  });

  it('does not reset existing toast timers when another toast is appended', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const first = { id: 1, message: '+2 XP', variant: 'success', duration: 3000 };

    const { rerender } = render(<ToastQueue toasts={[first]} onDismiss={onDismiss} />);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    const second = { id: 2, message: '+2 XP', variant: 'success', duration: 3000 };
    rerender(<ToastQueue toasts={[first, second]} onDismiss={onDismiss} />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(1);
  });
});

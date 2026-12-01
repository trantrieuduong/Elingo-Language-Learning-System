import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminToast from '@/modules/admin/components/AdminToast/AdminToast';
import { useLang, LANGS } from '../../../../utils/i18n';

describe('AdminToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe.each(LANGS)('rendering and interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders nothing when message is empty', () => {
      const { container } = render(<AdminToast message="" onClose={vi.fn()} />);
      expect(container).toBeEmptyDOMElement();
    });

    it('renders status toast and auto-dismisses after duration', () => {
      const onClose = vi.fn();
      render(<AdminToast message="Saved successfully" onClose={onClose} duration={3000} />);

      expect(screen.getByRole('status')).toHaveTextContent('Saved successfully');

      act(() => {
        vi.advanceTimersByTime(3000);
      });

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('renders alert role for error variant and closes when clicking close button', async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const onClose = vi.fn();

      render(<AdminToast message="Failed to save" variant="error" onClose={onClose} duration={0} />);

      expect(screen.getByRole('alert')).toHaveTextContent('Failed to save');
      await user.click(screen.getByRole('button'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});

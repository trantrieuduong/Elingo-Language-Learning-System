import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BadgeDeleteModal from '@/modules/admin/pages/BadgeManagementPage/components/BadgeDeleteModal';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  deleteBadge: vi.fn(),
}));

describe('BadgeDeleteModal', () => {
  const mockOnClose = vi.fn();
  const mockOnDeleted = vi.fn();
  const sampleBadge = { id: 12, code: 'word-100', name: '100 Words' };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <BadgeDeleteModal
        isOpen={false}
        badge={sampleBadge}
        onClose={mockOnClose}
        onDeleted={mockOnDeleted}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('delete confirmation and error handling [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('confirms deletion and calls callbacks', async () => {
      const user = userEvent.setup();
      gamificationApi.deleteBadge.mockResolvedValueOnce();

      render(
        <BadgeDeleteModal
          isOpen
          badge={sampleBadge}
          onClose={mockOnClose}
          onDeleted={mockOnDeleted}
        />
      );

      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận xóa' : 'Delete Badge',
      });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(gamificationApi.deleteBadge).toHaveBeenCalledWith(12);
      });
      expect(mockOnDeleted).toHaveBeenCalledWith(sampleBadge);
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('displays API error when badge is in use', async () => {
      const user = userEvent.setup();
      gamificationApi.deleteBadge.mockRejectedValueOnce({
        response: { data: { error: { message: 'Badge already earned by users' } } },
      });

      render(
        <BadgeDeleteModal
          isOpen
          badge={sampleBadge}
          onClose={mockOnClose}
          onDeleted={mockOnDeleted}
        />
      );

      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận xóa' : 'Delete Badge',
      });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.getByText('Badge already earned by users')).toBeInTheDocument();
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('calls onClose when clicking cancel', async () => {
      const user = userEvent.setup();
      render(
        <BadgeDeleteModal
          isOpen
          badge={sampleBadge}
          onClose={mockOnClose}
          onDeleted={mockOnDeleted}
        />
      );

      const cancelBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Hủy' : 'Cancel',
      });
      await user.click(cancelBtn);
      expect(mockOnClose).toHaveBeenCalled();
    });
  });
});

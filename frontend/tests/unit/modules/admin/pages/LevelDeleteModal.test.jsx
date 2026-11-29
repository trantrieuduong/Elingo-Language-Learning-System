import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LevelDeleteModal from '@/modules/admin/pages/LevelManagementPage/components/LevelDeleteModal';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  deleteLevel: vi.fn(),
}));

describe('LevelDeleteModal', () => {
  const mockOnClose = vi.fn();
  const mockOnDeleted = vi.fn();
  const sampleLevel = { levelNo: 3, requiredXp: 300, title: 'Master' };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <LevelDeleteModal
        isOpen={false}
        level={sampleLevel}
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

    it('confirms deletion and triggers callbacks', async () => {
      const user = userEvent.setup();
      gamificationApi.deleteLevel.mockResolvedValueOnce();

      render(
        <LevelDeleteModal
          isOpen
          level={sampleLevel}
          onClose={mockOnClose}
          onDeleted={mockOnDeleted}
        />
      );

      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận xóa' : 'Delete Level',
      });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(gamificationApi.deleteLevel).toHaveBeenCalledWith(3);
      });
      expect(mockOnDeleted).toHaveBeenCalledWith(3);
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('shows API error when deleteLevel fails', async () => {
      const user = userEvent.setup();
      gamificationApi.deleteLevel.mockRejectedValueOnce({
        response: { data: { error: { message: 'Cannot delete level' } } },
      });

      render(
        <LevelDeleteModal
          isOpen
          level={sampleLevel}
          onClose={mockOnClose}
          onDeleted={mockOnDeleted}
        />
      );

      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận xóa' : 'Delete Level',
      });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(screen.getByText('Cannot delete level')).toBeInTheDocument();
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('calls onClose when clicking cancel', async () => {
      const user = userEvent.setup();
      render(
        <LevelDeleteModal
          isOpen
          level={sampleLevel}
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

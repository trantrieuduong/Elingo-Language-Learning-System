import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LevelFormModal from '@/modules/admin/pages/LevelManagementPage/components/LevelFormModal';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  createLevel: vi.fn(),
  updateLevel: vi.fn(),
}));

const MOCK_LEVELS = [
  { levelNo: 1, requiredXp: 0, title: 'Beginner' },
  { levelNo: 2, requiredXp: 100, title: 'Explorer' },
  { levelNo: 3, requiredXp: 300, title: 'Master' },
];

describe('LevelFormModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSaved = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <LevelFormModal
        isOpen={false}
        level={null}
        levels={MOCK_LEVELS}
        onClose={mockOnClose}
        onSaved={mockOnSaved}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('create, edit, validation [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('suggests next XP in create mode and validates empty XP', async () => {
      const user = userEvent.setup();
      render(
        <LevelFormModal
          isOpen
          level={null}
          levels={MOCK_LEVELS}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const xpInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'XP yêu cầu' : 'Required XP', 'i')
      );
      expect(xpInput).toHaveValue(400);

      await user.clear(xpInput);
      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Tạo cấp độ' : 'Create Level',
      });
      await user.click(submitBtn);

      const errText =
        lng === 'vi'
          ? 'Vui lòng nhập số XP yêu cầu hợp lệ (>= 0)'
          : 'Please enter a valid required XP (>= 0)';
      expect(screen.getByText(errText)).toBeInTheDocument();
      expect(gamificationApi.createLevel).not.toHaveBeenCalled();
    });

    it('disables requiredXp input when editing default level 1 and submits title update', async () => {
      const user = userEvent.setup();
      const updatedLevel = { levelNo: 1, requiredXp: 0, title: 'Starter' };
      gamificationApi.updateLevel.mockResolvedValueOnce(updatedLevel);

      render(
        <LevelFormModal
          isOpen
          level={MOCK_LEVELS[0]}
          levels={MOCK_LEVELS}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const xpInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'XP yêu cầu' : 'Required XP', 'i')
      );
      expect(xpInput).toBeDisabled();

      const titleInput = screen.getByLabelText(
        lng === 'vi' ? 'Danh hiệu (tùy chọn)' : 'Honorary Title (optional)'
      );
      await user.clear(titleInput);
      await user.type(titleInput, 'Starter');

      const saveBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Lưu thay đổi' : 'Save Changes',
      });
      await user.click(saveBtn);

      await waitFor(() => {
        expect(gamificationApi.updateLevel).toHaveBeenCalledWith(1, {
          requiredXp: 0,
          title: 'Starter',
        });
      });
      expect(mockOnSaved).toHaveBeenCalledWith(updatedLevel, true);
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('displays API error message when update fails', async () => {
      const user = userEvent.setup();
      gamificationApi.updateLevel.mockRejectedValueOnce({
        response: { data: { error: { message: 'XP order violated' } } },
      });

      render(
        <LevelFormModal
          isOpen
          level={MOCK_LEVELS[1]}
          levels={MOCK_LEVELS}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const saveBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Lưu thay đổi' : 'Save Changes',
      });
      await user.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByText('XP order violated')).toBeInTheDocument();
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });
});

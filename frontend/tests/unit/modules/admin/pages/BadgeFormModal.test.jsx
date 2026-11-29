import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BadgeFormModal from '@/modules/admin/pages/BadgeManagementPage/components/BadgeFormModal';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { uploadFileForVerification } from '@/services/uploadFile';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  createBadge: vi.fn(),
  updateBadge: vi.fn(),
}));

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(),
}));

const CONDITION_TYPES = ['STREAK_DAYS', 'TOTAL_XP'];
const SAMPLE_BADGE = {
  id: 5,
  code: 'streak-7',
  name: 'Streak 7',
  description: '7 days in a row',
  iconUrl: 'https://cdn.elingo.com/badges/streak-7.png',
  conditionType: 'STREAK_DAYS',
  conditionValue: 7,
};

describe('BadgeFormModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSaved = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    } else {
      vi.spyOn(globalThis.URL, 'createObjectURL').mockReturnValue('blob:mock-preview');
    }
  });

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <BadgeFormModal
        isOpen={false}
        badge={null}
        conditionTypes={CONDITION_TYPES}
        onClose={mockOnClose}
        onSaved={mockOnSaved}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('validation, upload, edit [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('validates required code before submitting', async () => {
      const user = userEvent.setup();
      render(
        <BadgeFormModal
          isOpen
          badge={null}
          conditionTypes={CONDITION_TYPES}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Tạo huy hiệu' : 'Create Badge',
      });
      await user.click(submitBtn);

      const expectedErr =
        lng === 'vi' ? 'Vui lòng nhập mã huy hiệu' : 'Please enter a badge code';
      expect(screen.getByText(expectedErr)).toBeInTheDocument();
      expect(gamificationApi.createBadge).not.toHaveBeenCalled();
    });

    it('uploads icon image and updates existing badge', async () => {
      const user = userEvent.setup();
      uploadFileForVerification.mockResolvedValueOnce('gamification/badges/new-icon.png');
      const updated = { ...SAMPLE_BADGE, name: 'Streak 7 Pro', iconUrl: 'https://cdn.elingo.com/new.png' };
      gamificationApi.updateBadge.mockResolvedValueOnce(updated);

      render(
        <BadgeFormModal
          isOpen
          badge={SAMPLE_BADGE}
          conditionTypes={CONDITION_TYPES}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const file = new File(['dummy'], 'badge.png', { type: 'image/png' });
      const fileInput = document.querySelector('input[type="file"]');
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(uploadFileForVerification).toHaveBeenCalledWith(file, 'image/png');
      });

      const nameInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Tên huy hiệu' : 'Badge Name', 'i')
      );
      await user.clear(nameInput);
      await user.type(nameInput, 'Streak 7 Pro');

      const saveBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Lưu thay đổi' : 'Save Changes',
      });
      await user.click(saveBtn);

      await waitFor(() => {
        expect(gamificationApi.updateBadge).toHaveBeenCalledWith(5, {
          code: 'streak-7',
          name: 'Streak 7 Pro',
          description: '7 days in a row',
          iconUrl: 'gamification/badges/new-icon.png',
          conditionType: 'STREAK_DAYS',
          conditionValue: 7,
        });
      });
      expect(mockOnSaved).toHaveBeenCalledWith(updated, true);
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('allows removing existing icon and shows upload error on failure', async () => {
      const user = userEvent.setup();
      uploadFileForVerification.mockRejectedValueOnce(new Error('Upload error'));

      render(
        <BadgeFormModal
          isOpen
          badge={SAMPLE_BADGE}
          conditionTypes={CONDITION_TYPES}
          onClose={mockOnClose}
          onSaved={mockOnSaved}
        />
      );

      const removeBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xóa ảnh' : 'Remove Image',
      });
      await user.click(removeBtn);
      expect(
        screen.queryByRole('button', { name: lng === 'vi' ? 'Xóa ảnh' : 'Remove Image' })
      ).not.toBeInTheDocument();

      const file = new File(['bad'], 'bad.png', { type: 'image/png' });
      const fileInput = document.querySelector('input[type="file"]');
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(
          screen.getByText(
            lng === 'vi'
              ? 'Tải ảnh biểu tượng lên thất bại. Vui lòng thử lại.'
              : 'Failed to upload icon image. Please try again.'
          )
        ).toBeInTheDocument();
      });
    });
  });
});

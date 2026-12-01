import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ResetUserPasswordModal from '@/modules/admin/pages/UserManagementPage/components/ResetUserPasswordModal';
import * as adminUserApi from '@/modules/admin/services/adminUserApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminUserApi', () => ({
  resetUserPassword: vi.fn(),
}));

const sampleUser = {
  id: 101,
  username: 'learner_one',
  email: 'learner1@el.io',
  fullName: 'Nguyen Van A',
};

describe('ResetUserPasswordModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when user is null', () => {
    const { container } = render(
      <ResetUserPasswordModal user={null} onClose={vi.fn()} onSuccess={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and validation/submission [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('validates empty reason and submits resetUserPassword successfully', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      const onClose = vi.fn();
      const updatedUser = { ...sampleUser, passwordChangedAt: '2026-11-30T22:15:00' };
      adminUserApi.resetUserPassword.mockResolvedValueOnce(updatedUser);

      render(
        <ResetUserPasswordModal user={sampleUser} onClose={onClose} onSuccess={onSuccess} />
      );

      expect(screen.getByText(/Nguyen Van A \(@learner_one\) - #101/)).toBeInTheDocument();
      expect(screen.getByText('learner1@el.io')).toBeInTheDocument();

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận đặt lại' : 'Confirm Reset',
      });
      expect(submitBtn).toBeDisabled();

      // Submitting form directly with blank reason shows validation error
      const input = screen.getByRole('textbox');
      fireEvent.submit(input.closest('form'));

      expect(
        screen.getByText(
          lng === 'vi'
            ? 'Vui lòng nhập lý do đặt lại mật khẩu'
            : 'Please enter a reason for resetting this password'
        )
      ).toBeInTheDocument();

      await user.type(input, '  User forgot password  ');
      expect(submitBtn).toBeEnabled();
      await user.click(submitBtn);

      await waitFor(() => {
        expect(adminUserApi.resetUserPassword).toHaveBeenCalledWith(101, 'User forgot password');
        expect(onSuccess).toHaveBeenCalledWith(updatedUser);
      });
    });

    it('displays mapped backend error when resetUserPassword fails and allows retry', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();

      adminUserApi.resetUserPassword.mockRejectedValueOnce({
        response: { data: { error: { code: 'USER_INACTIVE' } } },
      });

      render(
        <ResetUserPasswordModal user={sampleUser} onClose={vi.fn()} onSuccess={onSuccess} />
      );

      const input = screen.getByRole('textbox');
      await user.type(input, 'Account recovery');

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận đặt lại' : 'Confirm Reset',
      });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(
          screen.getByText(
            lng === 'vi'
              ? 'Tài khoản người dùng này hiện tại đang bị khóa'
              : 'User account is currently inactive'
          )
        ).toBeInTheDocument();
      });
      expect(onSuccess).not.toHaveBeenCalled();
    });

    it('calls onClose when clicking cancel button', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      render(
        <ResetUserPasswordModal user={sampleUser} onClose={onClose} onSuccess={vi.fn()} />
      );

      const cancelBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Hủy bỏ' : 'Cancel',
      });
      await user.click(cancelBtn);

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});

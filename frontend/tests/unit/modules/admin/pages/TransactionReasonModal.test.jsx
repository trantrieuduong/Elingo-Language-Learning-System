import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionReasonModal from '@/modules/admin/pages/TransactionManagementPage/components/TransactionReasonModal';
import * as adminPremiumApi from '@/modules/admin/services/adminPremiumApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminPremiumApi', () => ({
  confirmTransaction: vi.fn(),
  refundTransaction: vi.fn(),
}));

const sampleTx = {
  id: 27,
  providerRefCode: 'ELGO27',
  username: 'hucbanh',
};

describe('TransactionReasonModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed or missing transaction', () => {
    const { container } = render(
      <TransactionReasonModal
        isOpen={false}
        transaction={sampleTx}
        mode="confirm"
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and validation/submission [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('validates empty reason and submits confirmTransaction successfully', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      const onClose = vi.fn();
      const updated = { id: 27, status: 'SUCCESS' };
      adminPremiumApi.confirmTransaction.mockResolvedValueOnce(updated);

      render(
        <TransactionReasonModal
          isOpen
          transaction={sampleTx}
          mode="confirm"
          onClose={onClose}
          onSuccess={onSuccess}
        />
      );

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận thành công' : 'Confirm Payment',
      });
      await user.click(submitBtn);

      expect(
        screen.getByText(
          lng === 'vi' ? 'Vui lòng nhập lý do thực hiện' : 'Please enter a reason'
        )
      ).toBeInTheDocument();

      const input = screen.getByPlaceholderText(
        lng === 'vi'
          ? 'Nhập lý do đối soát hoặc mã phiếu hỗ trợ (bắt buộc, tối đa 500 ký tự)...'
          : 'Enter reconciliation note or support ticket ID (required, max 500 characters)...'
      );
      await user.type(input, 'Bank statement verified');
      await user.click(submitBtn);

      await waitFor(() => {
        expect(adminPremiumApi.confirmTransaction).toHaveBeenCalledWith(27, 'Bank statement verified');
        expect(onSuccess).toHaveBeenCalledWith(updated, 'confirm');
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('submits refundTransaction and handles backend error codes', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      const onClose = vi.fn();

      const apiMsg =
        lng === 'vi'
          ? 'Chỉ các giao dịch thanh toán thành công mới có thể hoàn tiền.'
          : 'Only successful payment transactions can be refunded.';

      adminPremiumApi.refundTransaction
        .mockRejectedValueOnce({
          response: { data: { code: 'PAYMENT_TRANSACTION_NOT_REFUNDABLE', message: apiMsg } },
        })
        .mockResolvedValueOnce({ id: 27, status: 'REFUNDED' });

      render(
        <TransactionReasonModal
          isOpen
          transaction={sampleTx}
          mode="refund"
          onClose={onClose}
          onSuccess={onSuccess}
        />
      );

      const input = screen.getByRole('textbox');
      await user.type(input, 'User requested refund');

      const refundBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận hoàn tiền' : 'Confirm Refund',
      });
      await user.click(refundBtn);

      await waitFor(() => {
        expect(screen.getByText(apiMsg)).toBeInTheDocument();
      });

      await user.click(refundBtn);

      await waitFor(() => {
        expect(adminPremiumApi.refundTransaction).toHaveBeenCalledWith(27, 'User requested refund');
        expect(onSuccess).toHaveBeenCalledWith({ id: 27, status: 'REFUNDED' }, 'refund');
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('renders action buttons outside the scrollable body container but inside the form', () => {
      render(
        <TransactionReasonModal
          isOpen
          transaction={sampleTx}
          mode="confirm"
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );

      const input = screen.getByRole('textbox');
      const form = input.closest('form');
      const body = input.closest('[class*="modalBody"]');
      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận thành công' : 'Confirm Payment',
      });
      const footer = submitBtn.closest('[class*="modalFooter"]');

      expect(form).not.toBeNull();
      expect(body).not.toBeNull();
      expect(footer).not.toBeNull();
      expect(form).toContainElement(body);
      expect(form).toContainElement(footer);
      expect(body).not.toContainElement(footer);
    });
  });
});

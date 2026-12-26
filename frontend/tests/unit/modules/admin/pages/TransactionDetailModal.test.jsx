import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionDetailModal from '@/modules/admin/pages/TransactionManagementPage/components/TransactionDetailModal';
import * as adminPremiumApi from '@/modules/admin/services/adminPremiumApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminPremiumApi', () => ({
  getTransactionById: vi.fn(),
}));

const pendingTxDetail = {
  id: 27,
  providerRefCode: 'ELGO27',
  status: 'PENDING',
  amount: 299000,
  currency: 'VND',
  providerName: 'SePay',
  userId: 6,
  username: 'hucbanh',
  userFullName: 'Húc Bảnh',
  userEmail: 'hucbanh@gmail.com',
  planName: 'Pro Monthly',
  planDurationDays: 30,
  subscriptionId: 4,
  subscriptionStatus: 'ACTIVE',
  subscriptionStartAt: '2026-11-28T10:00:00',
  subscriptionEndAt: '2026-12-28T10:00:00',
  createdAt: '2026-11-28T09:00:00',
  paidAt: null,
  updatedAt: '2026-11-28T09:05:00',
  metadata: '{"source":"bank_transfer"}',
};

describe('TransactionDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <TransactionDetailModal
        isOpen={false}
        transactionId={27}
        onClose={vi.fn()}
        onOpenAction={vi.fn()}
        onViewWebhooks={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and interactions [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('loads pending transaction detail, formats metadata, and triggers confirm & webhook actions', async () => {
      const user = userEvent.setup();
      const onOpenAction = vi.fn();
      const onViewWebhooks = vi.fn();
      const onClose = vi.fn();
      adminPremiumApi.getTransactionById.mockResolvedValueOnce(pendingTxDetail);

      render(
        <TransactionDetailModal
          isOpen
          transactionId={27}
          onClose={onClose}
          onOpenAction={onOpenAction}
          onViewWebhooks={onViewWebhooks}
        />
      );

      expect(await screen.findByText('hucbanh')).toBeInTheDocument();
      expect(screen.getByText(/ELGO27/)).toBeInTheDocument();
      expect(screen.getByText(/"source": "bank_transfer"/)).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xem Webhook Logs của giao dịch này' : 'View Webhook Logs for this transaction',
        })
      );
      expect(onViewWebhooks).toHaveBeenCalledWith(27);

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xác nhận thủ công' : 'Manual Confirm',
        })
      );
      expect(onOpenAction).toHaveBeenCalledWith(pendingTxDetail, 'confirm');

      await user.click(
        screen.getAllByRole('button', {
          name: lng === 'vi' ? 'Đóng' : 'Close',
        })[0]
      );
      expect(onClose).toHaveBeenCalled();
    });

    it('renders refund button for SUCCESS status and raw metadata fallback when not JSON', async () => {
      const user = userEvent.setup();
      const onOpenAction = vi.fn();
      const successTx = {
        ...pendingTxDetail,
        status: 'SUCCESS',
        metadata: 'raw-text-metadata',
      };
      adminPremiumApi.getTransactionById.mockResolvedValueOnce(successTx);

      render(
        <TransactionDetailModal
          isOpen
          transactionId={27}
          onClose={vi.fn()}
          onOpenAction={onOpenAction}
          onViewWebhooks={vi.fn()}
        />
      );

      expect(await screen.findByText('raw-text-metadata')).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Hoàn tiền' : 'Refund',
        })
      );
      expect(onOpenAction).toHaveBeenCalledWith(successTx, 'refund');
    });

    it('displays specific error message when transaction is not found or generic error', async () => {
      const apiMsg =
        lng === 'vi' ? 'Giao dịch thanh toán không tồn tại.' : 'Payment transaction not found.';
      adminPremiumApi.getTransactionById.mockRejectedValueOnce({
        response: { data: { code: 'PAYMENT_TRANSACTION_NOT_FOUND', message: apiMsg } },
      });

      const { rerender } = render(
        <TransactionDetailModal
          isOpen
          transactionId={999}
          onClose={vi.fn()}
          onOpenAction={vi.fn()}
          onViewWebhooks={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(apiMsg)).toBeInTheDocument();
      });

      adminPremiumApi.getTransactionById.mockRejectedValueOnce(new Error('Network error'));
      rerender(
        <TransactionDetailModal
          isOpen
          transactionId={1000}
          onClose={vi.fn()}
          onOpenAction={vi.fn()}
          onViewWebhooks={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });

      adminPremiumApi.getTransactionById.mockRejectedValueOnce({});
      rerender(
        <TransactionDetailModal
          isOpen
          transactionId={1001}
          onClose={vi.fn()}
          onOpenAction={vi.fn()}
          onViewWebhooks={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(
          screen.getByText(
            lng === 'vi'
              ? 'Không thể thực hiện thao tác. Vui lòng thử lại.'
              : 'Unable to complete the operation. Please try again.'
          )
        ).toBeInTheDocument();
      });
    });

    it('keeps footer action buttons outside the scrollable modalBody container', async () => {
      adminPremiumApi.getTransactionById.mockResolvedValueOnce(pendingTxDetail);

      render(
        <TransactionDetailModal
          isOpen
          transactionId={27}
          onClose={vi.fn()}
          onOpenAction={vi.fn()}
          onViewWebhooks={vi.fn()}
        />
      );

      const usernameNode = await screen.findByText('hucbanh');
      const body = usernameNode.closest('[class*="modalBody"]');
      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận thủ công' : 'Manual Confirm',
      });
      const footer = confirmBtn.closest('[class*="modalFooter"]');

      expect(body).not.toBeNull();
      expect(footer).not.toBeNull();
      expect(body).not.toContainElement(footer);
    });
  });
});

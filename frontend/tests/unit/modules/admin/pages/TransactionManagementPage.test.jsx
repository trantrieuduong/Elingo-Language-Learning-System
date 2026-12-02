import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionManagementPage from '@/modules/admin/pages/TransactionManagementPage/TransactionManagementPage';
import * as adminPremiumApi from '@/modules/admin/services/adminPremiumApi';
import { LANGS, tr, useLang } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminPremiumApi');

const mockTransactionsPage = {
  content: [
    {
      id: 100,
      providerRefCode: 'ELGO8A9B1C2D3E',
      userId: 10,
      username: 'john_doe',
      userEmail: 'john@example.com',
      planId: 1,
      planName: 'Pro Monthly',
      providerCode: 'SEPAY',
      amount: 99000,
      currency: 'VND',
      status: 'PENDING',
      paidAt: null,
      createdAt: '2026-11-25T10:10:00',
    },
  ],
  page: 1,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

describe('TransactionManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminPremiumApi.getAllPlans.mockResolvedValue([{ id: 1, name: 'Pro Monthly' }]);
    adminPremiumApi.searchTransactions.mockResolvedValue(mockTransactionsPage);
  });

  describe.each(LANGS)('TransactionManagementPage [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('renders transactions table and pagination', async () => {
      render(<TransactionManagementPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('ELGO8A9B1C2D3E')).toBeInTheDocument();
      expect(screen.getByText('john_doe')).toBeInTheDocument();
      expect(screen.getByText('Pro Monthly')).toBeInTheDocument();
    });

    it('resets page to 1 when applying filter', async () => {
      const user = userEvent.setup();
      render(<TransactionManagementPage onNavigate={vi.fn()} />);
      await screen.findByText('ELGO8A9B1C2D3E');

      const searchInput = screen.getByPlaceholderText(
        lng === 'vi'
          ? 'Tìm mã tham chiếu, username, email, họ tên...'
          : 'Search ref code, username, email, full name...'
      );
      await user.type(searchInput, 'ELGO');

      await waitFor(
        () => {
          expect(adminPremiumApi.searchTransactions).toHaveBeenLastCalledWith(
            expect.objectContaining({
              keyword: 'ELGO',
              page: 1,
              size: 20,
            })
          );
        },
        { timeout: 1500 }
      );
    });

    it('confirms pending transaction with mandatory reason', async () => {
      const user = userEvent.setup();
      adminPremiumApi.confirmTransaction.mockResolvedValueOnce({
        id: 100,
        status: 'SUCCESS',
        paidAt: '2026-11-25T18:45:00',
      });

      render(<TransactionManagementPage onNavigate={vi.fn()} />);
      await screen.findByText('ELGO8A9B1C2D3E');

      const confirmActionBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận thủ công' : 'Manual Confirm',
      });
      await user.click(confirmActionBtn);

      const reasonInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Lý do thực hiện' : 'Administrative Reason', 'i')
      );
      await user.type(reasonInput, 'Verified bank transfer #FT01');

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận thành công' : 'Confirm Payment',
      });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(adminPremiumApi.confirmTransaction).toHaveBeenCalledWith(
          100,
          'Verified bank transfer #FT01'
        );
      });
    });

    it('restores filters from URL, resets filters, and handles popstate', async () => {
      window.history.replaceState(null, '', '/admin/transactions?status=SUCCESS&page=2');
      adminPremiumApi.searchTransactions.mockResolvedValue({
        ...mockTransactionsPage,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      const user = userEvent.setup();
      render(<TransactionManagementPage onNavigate={vi.fn()} />);

      await waitFor(() => {
        expect(adminPremiumApi.searchTransactions).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'SUCCESS', page: 2 })
        );
      });

      const resetBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xóa bộ lọc' : 'Clear filters',
      });
      await waitFor(() => expect(resetBtn).toBeEnabled());
      await user.click(resetBtn);

      await waitFor(() => {
        expect(window.location.search).toBe('');
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/transactions?planId=1&page=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(adminPremiumApi.searchTransactions).toHaveBeenCalledWith(
          expect.objectContaining({ planId: '1', page: 3 })
        );
      });
    });

    it('opens transaction detail modal and navigates to webhook logs', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      adminPremiumApi.getTransactionById.mockResolvedValueOnce({
        ...mockTransactionsPage.content[0],
        webhookLogsCount: 1,
      });

      render(<TransactionManagementPage onNavigate={onNavigate} />);
      await screen.findByText('ELGO8A9B1C2D3E');

      await user.click(
        screen.getByRole('button', { name: tr('admin:premiumTransactions.actions.viewDetail') })
      );

      await waitFor(() => {
        expect(adminPremiumApi.getTransactionById).toHaveBeenCalledWith(100);
      });

      const webhookBtn = await screen.findByRole('button', {
        name: /webhook/i,
      });
      await user.click(webhookBtn);
      expect(onNavigate).toHaveBeenCalledWith('/admin/webhook-logs?transactionId=100');
    });

    it('renders error state and retries when search fails', async () => {
      adminPremiumApi.searchTransactions.mockRejectedValueOnce(new Error('Tx load failed'));
      const user = userEvent.setup();

      render(<TransactionManagementPage onNavigate={vi.fn()} />);
      const retryBtn = await screen.findByRole('button', { name: tr('admin:feedback.retry') });

      await user.click(retryBtn);
      expect(await screen.findByText('ELGO8A9B1C2D3E')).toBeInTheDocument();
    });
  });
});

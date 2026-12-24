import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WebhookLogPage from '@/modules/admin/pages/WebhookLogPage/WebhookLogPage';
import * as adminPremiumApi from '@/modules/admin/services/adminPremiumApi';
import { LANGS, tr, useLang } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminPremiumApi');

const mockLogsPage = {
  content: [
    {
      id: 12,
      providerId: 1,
      providerCode: 'SEPAY',
      transactionId: 100,
      eventId: 'sepay_evt_123456',
      signatureValid: true,
      status: 'PROCESSED',
      receivedAt: '2026-11-25T10:15:29',
      processedAt: '2026-11-25T10:15:30',
    },
  ],
  page: 1,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

describe('WebhookLogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminPremiumApi.searchWebhookLogs.mockResolvedValue(mockLogsPage);
    adminPremiumApi.getWebhookLogById.mockResolvedValue({
      ...mockLogsPage.content[0],
      payload: '{"id":123456,"transferAmount":99000}',
    });
  });

  describe.each(LANGS)('WebhookLogPage [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('renders webhook logs table and fetches with initialTransactionId', async () => {
      render(<WebhookLogPage initialTransactionId="100" onNavigate={vi.fn()} />);

      expect(await screen.findByText('sepay_evt_123456')).toBeInTheDocument();
      expect(adminPremiumApi.searchWebhookLogs).toHaveBeenCalledWith(
        expect.objectContaining({
          transactionId: '100',
          page: 1,
          size: 20,
        })
      );
    });

    it('opens detail modal and formats JSON payload', async () => {
      const user = userEvent.setup();
      render(<WebhookLogPage onNavigate={vi.fn()} />);
      await screen.findByText('sepay_evt_123456');

      const viewBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xem payload' : 'View Payload',
      });
      await user.click(viewBtn);

      await waitFor(() => {
        expect(adminPremiumApi.getWebhookLogById).toHaveBeenCalledWith(12);
      });

      expect(await screen.findByText(/"transferAmount": 99000/)).toBeInTheDocument();
    });

    it('keeps detail modal close footer outside the scrollable modalBody container', async () => {
      const user = userEvent.setup();
      render(<WebhookLogPage onNavigate={vi.fn()} />);
      await screen.findByText('sepay_evt_123456');

      const viewBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xem payload' : 'View Payload',
      });
      await user.click(viewBtn);

      const payloadNode = await screen.findByText(/"transferAmount": 99000/);
      const body = payloadNode.closest('[class*="modalBody"]');
      const footerCloseBtn = screen
        .getAllByRole('button', { name: lng === 'vi' ? 'Đóng' : 'Close' })
        .find((btn) => btn.closest('[class*="modalFooter"]'));

      expect(body).not.toBeNull();
      expect(footerCloseBtn).toBeTruthy();
      expect(body).not.toContainElement(footerCloseBtn);
    });

    it('restores filters from URL, syncs status/reset and handles popstate', async () => {
      window.history.replaceState(null, '', '/admin/webhook-logs?status=FAILED&page=2');
      adminPremiumApi.searchWebhookLogs.mockResolvedValue({
        ...mockLogsPage,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      const user = userEvent.setup();
      render(<WebhookLogPage onNavigate={vi.fn()} />);

      await waitFor(() => {
        expect(adminPremiumApi.searchWebhookLogs).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'FAILED', page: 2 })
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
        window.history.replaceState(null, '', '/admin/webhook-logs?signatureValid=false&page=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(adminPremiumApi.searchWebhookLogs).toHaveBeenCalledWith(
          expect.objectContaining({ signatureValid: 'false', page: 3 })
        );
      });
    });

    it('renders error state and retries when search fails', async () => {
      adminPremiumApi.searchWebhookLogs.mockRejectedValueOnce(new Error('Network error'));
      const user = userEvent.setup();

      render(<WebhookLogPage onNavigate={vi.fn()} />);

      const retryBtn = await screen.findByRole('button', { name: tr('admin:feedback.retry') });
      await user.click(retryBtn);

      expect(await screen.findByText('sepay_evt_123456')).toBeInTheDocument();
    });
  });
});

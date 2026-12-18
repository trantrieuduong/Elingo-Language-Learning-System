import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportDetailModal from '@/modules/admin/pages/ReportManagementPage/components/ReportDetailModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  getReportById: vi.fn(),
}));

const pendingReport = {
  id: 12,
  targetType: 'POST',
  targetId: 88,
  status: 'PENDING',
  reporterUsername: 'learner01',
  reporterId: 5,
  createdAt: '2026-11-28T08:00:00',
  description: 'Spam promotional link',
  imageUrls: ['https://example.com/evidence1.png'],
};

describe('ReportDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ReportDetailModal
        isOpen={false}
        reportId={12}
        onClose={vi.fn()}
        onOpenDecision={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and interactions [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('loads pending report with evidence images and triggers resolve/reject decisions', async () => {
      const user = userEvent.setup();
      const onOpenDecision = vi.fn();
      const onClose = vi.fn();
      adminCommunityApi.getReportById.mockResolvedValueOnce(pendingReport);

      render(
        <ReportDetailModal
          isOpen
          reportId={12}
          onClose={onClose}
          onOpenDecision={onOpenDecision}
        />
      );

      expect(await screen.findByText('Spam promotional link')).toBeInTheDocument();
      expect(screen.getByRole('img')).toHaveAttribute('src', 'https://example.com/evidence1.png');

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xử lý' : 'Resolve',
        })
      );
      expect(onOpenDecision).toHaveBeenCalledWith('resolve', pendingReport);

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Từ chối' : 'Reject',
        })
      );
      expect(onOpenDecision).toHaveBeenCalledWith('reject', pendingReport);

      await user.click(
        screen.getAllByRole('button', {
          name: lng === 'vi' ? 'Đóng' : 'Close',
        })[0]
      );
      expect(onClose).toHaveBeenCalled();
    });

    it('renders resolution section when report is already RESOLVED', async () => {
      adminCommunityApi.getReportById.mockResolvedValueOnce({
        ...pendingReport,
        status: 'RESOLVED',
        targetType: 'DECK',
        resolvedByUsername: 'admin01',
        resolvedById: 1,
        resolvedAt: '2026-11-28T09:00:00',
        resolutionNote: 'Removed spam post',
        imageUrls: [],
      });

      render(
        <ReportDetailModal
          isOpen
          reportId={12}
          onClose={vi.fn()}
          onOpenDecision={vi.fn()}
        />
      );

      expect(await screen.findByText('Removed spam post')).toBeInTheDocument();
      expect(screen.getByText(/admin01 \(#1\)/)).toBeInTheDocument();
    });

    it('shows error alert when getReportById fails', async () => {
      adminCommunityApi.getReportById.mockRejectedValueOnce(new Error('Load failed'));

      render(
        <ReportDetailModal
          isOpen
          reportId={12}
          onClose={vi.fn()}
          onOpenDecision={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Load failed')).toBeInTheDocument();
      });
    });

    it('renders comment target link pointing to /admin/comments?commentId=...', async () => {
      adminCommunityApi.getReportById.mockResolvedValueOnce({
        ...pendingReport,
        targetType: 'COMMENT',
        targetId: 310,
        imageUrls: [],
      });

      render(
        <ReportDetailModal
          isOpen
          reportId={12}
          onClose={vi.fn()}
          onOpenDecision={vi.fn()}
        />
      );

      const openTargetLink = await screen.findByRole('link', {
        name: lng === 'vi' ? 'Xem đối tượng' : 'Open target',
      });
      expect(openTargetLink).toHaveAttribute('href', '/admin/comments?commentId=310');
    });
  });
});

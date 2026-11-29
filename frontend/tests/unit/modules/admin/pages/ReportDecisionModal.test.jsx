import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportDecisionModal from '@/modules/admin/pages/ReportManagementPage/components/ReportDecisionModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  resolveReport: vi.fn(),
  rejectReport: vi.fn(),
}));

const sampleReport = {
  id: 12,
  targetType: 'POST',
  targetId: 88,
};

describe('ReportDecisionModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed or report is null', () => {
    const { container } = render(
      <ReportDecisionModal
        isOpen={false}
        mode="resolve"
        report={sampleReport}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and resolve/reject submission [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('submits resolveReport and calls onSuccess', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      adminCommunityApi.resolveReport.mockResolvedValueOnce({ id: 12, status: 'RESOLVED' });

      render(
        <ReportDecisionModal
          isOpen
          mode="resolve"
          report={sampleReport}
          onClose={vi.fn()}
          onSuccess={onSuccess}
        />
      );

      await user.type(screen.getByRole('textbox'), 'Violation confirmed');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xử lý' : 'Resolve',
        })
      );

      await waitFor(() => {
        expect(adminCommunityApi.resolveReport).toHaveBeenCalledWith(12, 'Violation confirmed');
        expect(onSuccess).toHaveBeenCalledWith('resolve');
      });
    });

    it('submits rejectReport and calls onSuccess', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      adminCommunityApi.rejectReport.mockResolvedValueOnce({ id: 12, status: 'REJECTED' });

      render(
        <ReportDecisionModal
          isOpen
          mode="reject"
          report={sampleReport}
          onClose={vi.fn()}
          onSuccess={onSuccess}
        />
      );

      await user.type(screen.getByRole('textbox'), 'No violation found');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Từ chối' : 'Reject',
        })
      );

      await waitFor(() => {
        expect(adminCommunityApi.rejectReport).toHaveBeenCalledWith(12, 'No violation found');
        expect(onSuccess).toHaveBeenCalledWith('reject');
      });
    });
  });
});

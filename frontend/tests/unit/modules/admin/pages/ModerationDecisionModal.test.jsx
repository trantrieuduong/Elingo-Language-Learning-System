import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ModerationDecisionModal from '@/modules/admin/pages/PostModerationPage/components/ModerationDecisionModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  approveModerationPost: vi.fn(),
  rejectModerationPost: vi.fn(),
}));

const samplePost = {
  id: 55,
  title: 'IELTS Speaking Tips',
};

describe('ModerationDecisionModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed or post is null', () => {
    const { container } = render(
      <ModerationDecisionModal
        isOpen={false}
        mode="approve"
        post={samplePost}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and approve/reject submission [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('submits approveModerationPost and calls onSuccess', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      adminCommunityApi.approveModerationPost.mockResolvedValueOnce({ id: 55, status: 'PUBLISHED' });

      render(
        <ModerationDecisionModal
          isOpen
          mode="approve"
          post={samplePost}
          onClose={vi.fn()}
          onSuccess={onSuccess}
        />
      );

      await user.type(screen.getByRole('textbox'), 'Valid educational post');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Duyệt bài' : 'Approve',
        })
      );

      await waitFor(() => {
        expect(adminCommunityApi.approveModerationPost).toHaveBeenCalledWith(
          55,
          'Valid educational post'
        );
        expect(onSuccess).toHaveBeenCalledWith('approve');
      });
    });

    it('submits rejectModerationPost and calls onSuccess', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      adminCommunityApi.rejectModerationPost.mockResolvedValueOnce({ id: 55, status: 'REJECTED' });

      render(
        <ModerationDecisionModal
          isOpen
          mode="reject"
          post={samplePost}
          onClose={vi.fn()}
          onSuccess={onSuccess}
        />
      );

      await user.type(screen.getByRole('textbox'), 'Violates community rules');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Từ chối' : 'Reject',
        })
      );

      await waitFor(() => {
        expect(adminCommunityApi.rejectModerationPost).toHaveBeenCalledWith(
          55,
          'Violates community rules'
        );
        expect(onSuccess).toHaveBeenCalledWith('reject');
      });
    });
  });
});

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PostModerationDetailModal from '@/modules/admin/pages/PostModerationPage/components/PostModerationDetailModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  getModerationPostDetail: vi.fn(),
}));

const samplePostDetail = {
  id: 55,
  title: 'IELTS Speaking Tips',
  content: 'Practice shadowing every day.',
  status: 'NEEDS_REVIEW',
  groupName: 'IELTS Learners',
  author: { id: 9, username: 'minh_anh' },
  createdAt: '2026-11-28T07:30:00',
  medias: [
    { mediaType: 'IMAGE', mediaUrl: 'https://example.com/img.png' },
    { mediaType: 'VIDEO', mediaUrl: 'https://example.com/vid.mp4' },
  ],
  moderationLogs: [
    {
      id: 1,
      action: 'FLAG_FOR_REVIEW',
      actorType: 'AI',
      aiLabel: 'SPAM_CHECK',
      aiScore: 0.72,
      createdAt: '2026-11-28T07:30:05',
      note: 'Needs manual check',
    },
  ],
};

describe('PostModerationDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <PostModerationDetailModal
        isOpen={false}
        postId={55}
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

    it('renders post detail, media, moderation logs, and triggers approve/reject', async () => {
      const user = userEvent.setup();
      const onOpenDecision = vi.fn();
      const onClose = vi.fn();
      adminCommunityApi.getModerationPostDetail.mockResolvedValueOnce(samplePostDetail);

      render(
        <PostModerationDetailModal
          isOpen
          postId={55}
          onClose={onClose}
          onOpenDecision={onOpenDecision}
        />
      );

      expect(await screen.findByText('IELTS Speaking Tips')).toBeInTheDocument();
      expect(screen.getByText('Practice shadowing every day.')).toBeInTheDocument();
      expect(screen.getByText(/SPAM_CHECK \(0\.72\)/)).toBeInTheDocument();
      expect(screen.getByText('Needs manual check')).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Duyệt bài' : 'Approve',
        })
      );
      expect(onOpenDecision).toHaveBeenCalledWith('approve', samplePostDetail);

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Từ chối' : 'Reject',
        })
      );
      expect(onOpenDecision).toHaveBeenCalledWith('reject', samplePostDetail);

      await user.click(
        screen.getAllByRole('button', {
          name: lng === 'vi' ? 'Đóng' : 'Close',
        })[0]
      );
      expect(onClose).toHaveBeenCalled();
    });

    it('shows error alert when getModerationPostDetail fails', async () => {
      adminCommunityApi.getModerationPostDetail.mockRejectedValueOnce(new Error('Failed'));

      render(
        <PostModerationDetailModal
          isOpen
          postId={55}
          onClose={vi.fn()}
          onOpenDecision={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(
          screen.getByText(
            lng === 'vi' ? 'Không thể tải chi tiết bài viết.' : 'Unable to load post details.'
          )
        ).toBeInTheDocument();
      });
    });
  });
});

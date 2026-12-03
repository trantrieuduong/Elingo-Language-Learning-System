import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PostModerationPage from '@/modules/admin/pages/PostModerationPage/PostModerationPage';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/services/apiClient', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  searchModerationPosts: vi.fn(),
  getModerationPostDetail: vi.fn(),
  searchModerationLogs: vi.fn(),
  approveModerationPost: vi.fn(),
  rejectModerationPost: vi.fn(),
  getPostGroups: vi.fn(),
}));

describe('PostModerationPage component', () => {
  const samplePosts = {
    content: [
      {
        id: 105,
        groupId: 1,
        groupName: 'English Grammar',
        author: { id: 15, username: 'john_doe', fullName: 'John Doe', avatarUrl: null },
        title: 'Tips for IELTS Speaking',
        content: 'Practice daily with partner',
        status: 'NEEDS_REVIEW',
        likeCount: 0,
        commentCount: 0,
        medias: [],
        latestModeration: {
          id: 201,
          postId: 105,
          actorType: 'AI',
          action: 'FLAG_FOR_REVIEW',
          aiLabel: 'SPAM',
          aiScore: 0.72,
          note: 'Borderline score',
          createdAt: '2026-03-15T09:30:00',
        },
        createdAt: '2026-03-15T09:00:00',
        updatedAt: '2026-03-15T09:30:00',
      },
    ],
    page: 1,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    isLast: true,
  };

  const sampleLogs = {
    content: [
      {
        id: 201,
        postId: 105,
        actorType: 'AI',
        actorId: null,
        actorUsername: null,
        action: 'FLAG_FOR_REVIEW',
        aiLabel: 'SPAM',
        aiScore: 0.72,
        note: 'Borderline score',
        createdAt: '2026-03-15T09:30:00',
      },
    ],
    page: 1,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    isLast: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/admin/posts');
    adminCommunityApi.getPostGroups.mockResolvedValue([{ id: 1, groupName: 'English Grammar' }]);
    adminCommunityApi.searchModerationPosts.mockResolvedValue(samplePosts);
    adminCommunityApi.searchModerationLogs.mockResolvedValue(sampleLogs);
    adminCommunityApi.getModerationPostDetail.mockResolvedValue({
      ...samplePosts.content[0],
      moderationLogs: sampleLogs.content,
    });
    adminCommunityApi.approveModerationPost.mockResolvedValue({
      ...samplePosts.content[0],
      status: 'PUBLISHED',
    });
  });

  describe.each(LANGS)('PostModerationPage rendering and actions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('loads NEEDS_REVIEW posts by default and renders table row', async () => {
      render(<PostModerationPage />);

      await waitFor(() => {
        expect(adminCommunityApi.searchModerationPosts).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'NEEDS_REVIEW', page: 1, size: 20 })
        );
      });

      expect(await screen.findByText('Tips for IELTS Speaking')).toBeInTheDocument();
      expect(screen.getByText('john_doe')).toBeInTheDocument();
    });

    it('switches to moderation logs tab and loads logs', async () => {
      const user = userEvent.setup();
      render(<PostModerationPage />);

      await screen.findByText('Tips for IELTS Speaking');
      const logsTab = screen.getByRole('tab', {
        name: lng === 'vi' ? 'Nhật ký kiểm duyệt' : 'Moderation Logs',
      });
      await user.click(logsTab);

      await waitFor(() => {
        expect(adminCommunityApi.searchModerationLogs).toHaveBeenCalledWith(
          expect.objectContaining({ page: 1, size: 20 })
        );
      });
      expect(await screen.findByText('SPAM')).toBeInTheDocument();
    });

    it('opens approve modal and submits manual approval', async () => {
      const user = userEvent.setup();
      render(<PostModerationPage />);

      await screen.findByText('Tips for IELTS Speaking');
      const approveBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Duyệt bài' : 'Approve',
      });
      await user.click(approveBtn);

      const submitBtn = screen.getAllByRole('button', {
        name: lng === 'vi' ? 'Duyệt bài' : 'Approve',
      }).at(-1);
      await user.click(submitBtn);

      await waitFor(() => {
        expect(adminCommunityApi.approveModerationPost).toHaveBeenCalledWith(105, '');
      });
    });

    it('restores tab and filters from URL, resets filters, and handles popstate', async () => {
      window.history.replaceState(null, '', '/admin/posts?tab=logs&logActorType=AI&logPage=2');
      adminCommunityApi.searchModerationLogs.mockResolvedValue({
        ...sampleLogs,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      const user = userEvent.setup();
      render(<PostModerationPage />);

      await waitFor(() => {
        expect(adminCommunityApi.searchModerationLogs).toHaveBeenCalledWith(
          expect.objectContaining({ actorType: 'AI', page: 2 })
        );
      });

      const resetBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xóa bộ lọc' : 'Clear filters',
      });
      await waitFor(() => expect(resetBtn).toBeEnabled());
      await user.click(resetBtn);

      await waitFor(() => {
        expect(window.location.search).toBe('?tab=logs');
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/posts?status=PUBLISHED&postPage=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(adminCommunityApi.searchModerationPosts).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'PUBLISHED', page: 3 })
        );
      });
    });

    it('opens post detail modal, rejects a post, and handles error retry', async () => {
      const user = userEvent.setup();
      adminCommunityApi.rejectModerationPost.mockResolvedValueOnce({
        ...samplePosts.content[0],
        status: 'REJECTED',
      });
      adminCommunityApi.searchModerationPosts.mockRejectedValueOnce(new Error('Posts load failed'));

      render(<PostModerationPage />);
      const retryBtn = await screen.findByRole('button', { name: tr('admin:feedback.retry') });

      await user.click(retryBtn);
      await screen.findByText('Tips for IELTS Speaking');

      await user.click(screen.getByRole('button', { name: tr('admin:postModeration.actions.view') }));
      await waitFor(() => {
        expect(adminCommunityApi.getModerationPostDetail).toHaveBeenCalledWith(105);
      });

      await user.click(
        screen.getAllByRole('button', { name: tr('admin:common.close') }).at(-1)
      );

      await user.click(screen.getByRole('button', { name: tr('admin:postModeration.actions.reject') }));
      const textarea = screen.getAllByRole('textbox').at(-1);
      await user.type(textarea, 'Violates community guidelines');
      const rejectSubmitBtn = screen.getAllByRole('button', {
        name: tr('admin:postModeration.actions.reject'),
      }).at(-1);
      await user.click(rejectSubmitBtn);

      await waitFor(() => {
        expect(adminCommunityApi.rejectModerationPost).toHaveBeenCalledWith(
          105,
          'Violates community guidelines'
        );
      });
    });

    it('clears Posts tab query params when switching to Moderation Logs tab', async () => {
      window.history.replaceState(null, '', '/admin/posts?status=PUBLISHED&postPage=2');
      const user = userEvent.setup();
      render(<PostModerationPage />);

      await screen.findByText('Tips for IELTS Speaking');
      expect(window.location.search).toBe('?status=PUBLISHED&postPage=2');

      const logsTab = screen.getByRole('tab', {
        name: lng === 'vi' ? 'Nhật ký kiểm duyệt' : 'Moderation Logs',
      });
      await user.click(logsTab);

      await waitFor(() => {
        expect(window.location.search).toBe('?tab=logs');
      });
    });
  });
});

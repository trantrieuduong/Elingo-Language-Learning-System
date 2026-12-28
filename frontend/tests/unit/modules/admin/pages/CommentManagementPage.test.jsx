import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommentManagementPage from '@/modules/admin/pages/CommentManagementPage/CommentManagementPage';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/services/apiClient', () => ({
  default: { get: vi.fn(), delete: vi.fn() },
}));

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  searchComments: vi.fn(),
  getCommentDetail: vi.fn(),
  getCommentReplies: vi.fn(),
  deleteAdminComment: vi.fn(),
}));

describe('CommentManagementPage component', () => {
  const sampleComments = {
    content: [
      {
        id: 310,
        postId: 105,
        postTitle: 'Tips for IELTS Speaking',
        postStatus: 'PUBLISHED',
        parentCommentId: 300,
        content: 'Offensive reply comment',
        imageUrl: 'https://cdn.elingo.com/c1.png',
        likeCount: 4,
        replyCount: 0,
        author: { id: 15, username: 'john_doe', fullName: 'John Doe', avatarUrl: null },
        createdAt: '2026-03-15T09:15:00',
        updatedAt: '2026-03-15T09:20:00',
      },
    ],
    page: 1,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    isLast: true,
  };

  const sampleDetail = {
    id: 310,
    parentCommentId: 300,
    content: 'Offensive reply comment',
    imageUrl: 'https://cdn.elingo.com/c1.png',
    likeCount: 4,
    replyCount: 0,
    author: { id: 15, username: 'john_doe', fullName: 'John Doe', avatarUrl: null },
    parentComment: {
      id: 300,
      content: 'Original comment',
      imageUrl: null,
      author: { id: 10, username: 'author_one', fullName: 'Author One', avatarUrl: null },
      createdAt: '2026-03-15T09:05:00',
    },
    post: {
      id: 105,
      groupId: 1,
      groupName: 'English Grammar',
      title: 'Tips for IELTS Speaking',
      content: 'Post body content',
      status: 'PUBLISHED',
      likeCount: 10,
      commentCount: 2,
      author: { id: 10, username: 'author_one', fullName: 'Author One', avatarUrl: null },
      medias: [],
      createdAt: '2026-03-15T09:00:00',
      updatedAt: '2026-03-15T09:00:00',
    },
    createdAt: '2026-03-15T09:15:00',
    updatedAt: '2026-03-15T09:20:00',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/admin/comments');
    adminCommunityApi.searchComments.mockResolvedValue(sampleComments);
    adminCommunityApi.getCommentDetail.mockResolvedValue(sampleDetail);
    adminCommunityApi.deleteAdminComment.mockResolvedValue({});
  });

  describe.each(LANGS)('CommentManagementPage rendering and actions [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('loads comments with default sort createdAt,desc and renders table row', async () => {
      const onNavigate = vi.fn();
      const user = userEvent.setup();
      render(<CommentManagementPage onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(adminCommunityApi.searchComments).toHaveBeenCalledWith(
          expect.objectContaining({ sort: 'createdAt,desc', page: 1, size: 20 })
        );
      });

      expect(await screen.findByText('Offensive reply comment')).toBeInTheDocument();
      expect(screen.getByText('john_doe')).toBeInTheDocument();
      expect(screen.getByText('Tips for IELTS Speaking')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '#105' }));
      expect(onNavigate).toHaveBeenCalledWith('/admin/posts?postId=105');
    });

    it('opens detail modal automatically when initialCommentId is provided', async () => {
      render(<CommentManagementPage initialCommentId="310" />);

      await waitFor(() => {
        expect(adminCommunityApi.getCommentDetail).toHaveBeenCalledWith('310');
      });
      expect(await screen.findByText('Post body content')).toBeInTheDocument();
    });

    it('deletes a comment with mandatory reason and refreshes list', async () => {
      const user = userEvent.setup();
      render(<CommentManagementPage />);

      await screen.findByText('Offensive reply comment');
      await user.click(screen.getByRole('button', { name: tr('admin:comments.actions.delete') }));

      const textarea = screen.getByPlaceholderText(tr('admin:comments.delete.reasonPlaceholder'));
      await user.type(textarea, 'Harassment');
      await user.click(screen.getByRole('button', { name: tr('admin:comments.delete.confirm') }));

      await waitFor(() => {
        expect(adminCommunityApi.deleteAdminComment).toHaveBeenCalledWith(310, 'Harassment');
      });
      expect(await screen.findByText(tr('admin:comments.toast.deleted'))).toBeInTheDocument();
    });

    it('restores filters from URL, resets filters, handles popstate, and retries on error', async () => {
      window.history.replaceState(null, '', '/admin/comments?postId=105&userId=15&page=2');
      adminCommunityApi.searchComments.mockResolvedValueOnce({
        ...sampleComments,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      const user = userEvent.setup();
      render(<CommentManagementPage />);

      await waitFor(() => {
        expect(adminCommunityApi.searchComments).toHaveBeenCalledWith(
          expect.objectContaining({ postId: '105', userId: '15', page: 2 })
        );
      });

      const resetBtn = screen.getByRole('button', { name: tr('admin:common.clearFilters') });
      await waitFor(() => expect(resetBtn).toBeEnabled());
      await user.click(resetBtn);

      await waitFor(() => {
        expect(window.location.search).toBe('');
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/comments?keyword=spam&page=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(adminCommunityApi.searchComments).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'spam', page: 3 })
        );
      });

      const refreshBtn = screen.getByRole('button', { name: tr('admin:comments.refresh') });
      await waitFor(() => expect(refreshBtn).toBeEnabled());

      adminCommunityApi.searchComments.mockRejectedValueOnce(new Error('Load comments failed'));
      await user.click(refreshBtn);

      const retryBtn = await screen.findByRole(
        'button',
        { name: tr('admin:feedback.retry') },
        { timeout: 3000 }
      );
      await user.click(retryBtn);
      await screen.findByText('Offensive reply comment');
    });
  });
});

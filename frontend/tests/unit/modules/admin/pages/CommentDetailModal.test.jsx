import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommentDetailModal from '@/modules/admin/pages/CommentManagementPage/components/CommentDetailModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  getCommentDetail: vi.fn(),
  getCommentReplies: vi.fn(),
}));

const sampleDetailWithParent = {
  id: 310,
  parentCommentId: 300,
  content: 'Reply violating rules',
  imageUrl: 'https://example.com/reply.png',
  likeCount: 2,
  replyCount: 0,
  author: { id: 15, username: 'bad_user', fullName: 'Bad User', avatarUrl: null },
  parentComment: {
    id: 300,
    content: 'Original parent comment',
    imageUrl: null,
    author: { id: 12, username: 'parent_user', fullName: 'Parent User', avatarUrl: null },
    createdAt: '2026-11-28T07:10:00',
  },
  post: {
    id: 105,
    groupId: 1,
    groupName: 'English Grammar',
    title: 'IELTS Grammar Guide',
    content: 'Full post content for context.',
    status: 'PUBLISHED',
    likeCount: 14,
    commentCount: 6,
    author: { id: 9, username: 'post_owner', fullName: 'Post Owner', avatarUrl: null },
    medias: [
      { order: 0, mediaType: 'IMAGE', mediaUrl: 'https://example.com/post-img.png' },
    ],
    createdAt: '2026-11-28T07:00:00',
    updatedAt: '2026-11-28T07:05:00',
  },
  createdAt: '2026-11-28T07:20:00',
  updatedAt: '2026-11-28T07:20:00',
};

const sampleRootDetailWithReplies = {
  ...sampleDetailWithParent,
  id: 300,
  parentCommentId: null,
  content: 'Root comment with replies',
  imageUrl: null,
  replyCount: 1,
  parentComment: null,
};

const sampleRepliesPage = {
  content: [
    {
      id: 311,
      postId: 105,
      postTitle: 'IELTS Grammar Guide',
      postStatus: 'PUBLISHED',
      parentCommentId: 300,
      content: 'Child reply content',
      imageUrl: null,
      likeCount: 1,
      replyCount: 0,
      author: { id: 20, username: 'replier_user', fullName: 'Replier', avatarUrl: null },
      createdAt: '2026-11-28T07:30:00',
      updatedAt: '2026-11-28T07:30:00',
    },
  ],
  page: 1,
  size: 10,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

describe('CommentDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <CommentDetailModal
        isOpen={false}
        commentId={310}
        onClose={vi.fn()}
        onOpenDelete={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and interactions [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('renders comment detail, parent comment context, parent post context, and triggers actions', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      const onOpenDelete = vi.fn();
      const onNavigate = vi.fn();
      adminCommunityApi.getCommentDetail.mockResolvedValueOnce(sampleDetailWithParent);

      render(
        <CommentDetailModal
          isOpen
          commentId={310}
          onClose={onClose}
          onOpenDelete={onOpenDelete}
          onNavigate={onNavigate}
        />
      );

      expect(await screen.findByText('Reply violating rules')).toBeInTheDocument();
      expect(screen.getByText('Original parent comment')).toBeInTheDocument();
      expect(screen.getByText('IELTS Grammar Guide')).toBeInTheDocument();
      expect(screen.getByText('Full post content for context.')).toBeInTheDocument();
      expect(screen.getByText('English Grammar')).toBeInTheDocument();
      expect(adminCommunityApi.getCommentReplies).not.toHaveBeenCalled();

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Mở ở Kiểm duyệt bài viết' : 'Open in Post Moderation',
        })
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onNavigate).toHaveBeenCalledWith('/admin/posts?postId=105');

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xóa bình luận' : 'Delete comment',
        })
      );
      expect(onOpenDelete).toHaveBeenCalledWith(sampleDetailWithParent);
    });

    it('loads direct replies for root comment and supports deleting a reply', async () => {
      const user = userEvent.setup();
      const onOpenDelete = vi.fn();
      adminCommunityApi.getCommentDetail.mockResolvedValueOnce(sampleRootDetailWithReplies);
      adminCommunityApi.getCommentReplies.mockResolvedValueOnce(sampleRepliesPage);

      render(
        <CommentDetailModal
          isOpen
          commentId={300}
          onClose={vi.fn()}
          onOpenDelete={onOpenDelete}
        />
      );

      expect(await screen.findByText('Root comment with replies')).toBeInTheDocument();
      await waitFor(() => {
        expect(adminCommunityApi.getCommentReplies).toHaveBeenCalledWith(300, {
          page: 1,
          size: 10,
          sort: 'createdAt,asc',
        });
      });
      expect(await screen.findByText('Child reply content')).toBeInTheDocument();

      const deleteButtons = screen.getAllByRole('button', {
        name: lng === 'vi' ? 'Xóa bình luận' : 'Delete comment',
      });
      await user.click(deleteButtons[0]);
      expect(onOpenDelete).toHaveBeenCalledWith(sampleRepliesPage.content[0]);
    });

    it('shows error alert when getCommentDetail fails', async () => {
      adminCommunityApi.getCommentDetail.mockRejectedValueOnce(new Error('Comment not found'));

      render(
        <CommentDetailModal
          isOpen
          commentId={999}
          onClose={vi.fn()}
          onOpenDelete={vi.fn()}
        />
      );

      expect(await screen.findByText('Comment not found')).toBeInTheDocument();
    });
  });
});

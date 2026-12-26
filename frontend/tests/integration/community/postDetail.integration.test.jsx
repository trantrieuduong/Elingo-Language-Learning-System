import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { server } from '../../mocks/server';
import { apiUrl, ok, fail, loginAs, asGuest, renderApp, renderPage } from '../../utils/integrationUtils';
import { tr, trRx } from '../../utils/i18n';
import PostDetailPage from '@/modules/community/pages/PostDetailPage';

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}));

const POST = {
  id: 10,
  groupId: 1,
  title: 'Shadowing Technique Guide',
  content: 'Listen and repeat immediately after the native speaker.',
  status: 'PUBLISHED',
  likeCount: 12,
  commentCount: 1,
  likedByMe: false,
  author: {
    id: 1,
    fullName: 'Test User',
    username: 'testuser',
    avatarUrl: null,
  },
  medias: [],
  createdAt: '2026-12-20T09:00:00',
  updatedAt: '2026-12-20T09:00:00',
};

const COMMENT = {
  id: 901,
  postId: 10,
  parentCommentId: null,
  content: 'Awesome technique!',
  imageUrl: null,
  likeCount: 2,
  replyCount: 0,
  likedByMe: false,
  author: {
    id: 1,
    fullName: 'Test User',
    username: 'testuser',
    avatarUrl: null,
  },
  createdAt: '2026-12-20T10:00:00',
  updatedAt: '2026-12-20T10:00:00',
};

describe('PostDetailPage (integration)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    Element.prototype.scrollTo = vi.fn();
    loginAs({ id: 1, username: 'testuser', fullName: 'Test User' });
  });

  describe('route guard & navigation', () => {
    it('renders post details at /community/posts/10 when authenticated and navigates back to /community', async () => {
      const user = userEvent.setup();
      server.use(http.get(apiUrl('/posts/10'), () => ok(POST)));

      renderApp('/community/posts/10');

      expect(await screen.findByText('Shadowing Technique Guide')).toBeInTheDocument();
      expect(screen.getByText('Listen and repeat immediately after the native speaker.')).toBeInTheDocument();

      // BackButton điều hướng về /community khi không vào từ feed/profile
      server.use(http.get(apiUrl('/posts'), () => ok({ items: [POST], nextCursor: null, hasMore: false })));
      await user.click(screen.getByRole('button', { name: trRx('common:back') }));

      await waitFor(() => {
        expect(window.location.pathname).toBe('/community');
      });
    });
  });

  describe('load states & errors', () => {
    it('shows not found message on 404', async () => {
      server.use(http.get(apiUrl('/posts/10'), () => fail(404, 'POST_NOT_FOUND')));

      renderPage(<PostDetailPage postId="10" canGoBack={false} onNavigate={vi.fn()} />);

      expect(await screen.findByText(tr('community:postDetail.notFound'))).toBeInTheDocument();
    });
  });

  describe('post actions & comments', () => {
    it('likes post and rolls back count on error', async () => {
      const user = userEvent.setup();
      let failLike = false;
      server.use(
        http.get(apiUrl('/posts/10'), () => ok(POST)),
        http.post(apiUrl('/posts/10/like'), () => {
          if (failLike) return fail(500, 'INTERNAL_SERVER_ERROR');
          return ok(null);
        }),
      );

      renderPage(<PostDetailPage postId="10" canGoBack={false} onNavigate={vi.fn()} />);

      expect(await screen.findByText(tr('community:postCard.likeCount', { count: 12 }))).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: trRx('community:postCard.like') }));
      expect(await screen.findByText(tr('community:postCard.likeCount', { count: 13 }))).toBeInTheDocument();

      // Reload với lỗi like
      failLike = true;
      server.use(http.delete(apiUrl('/posts/10/like'), () => fail(500, 'INTERNAL_SERVER_ERROR')));
      await user.click(screen.getByRole('button', { name: trRx('community:postCard.liked') }));

      expect(await screen.findByText(tr('api:common.UNKNOWN_ERROR'))).toBeInTheDocument();
      expect(screen.getByText(tr('community:postCard.likeCount', { count: 13 }))).toBeInTheDocument();
    });

    it('edits own post in place and updates rendered content', async () => {
      const user = userEvent.setup();
      server.use(
        http.get(apiUrl('/posts/10'), () => ok(POST)),
        http.put(apiUrl('/posts/10'), async ({ request }) => {
          const body = await request.json();
          return ok({ ...POST, ...body });
        }),
      );

      renderPage(<PostDetailPage postId="10" canGoBack={false} onNavigate={vi.fn()} />);

      expect(await screen.findByText('Shadowing Technique Guide')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'More options' }));
      await user.click(await screen.findByRole('button', { name: trRx('community:postCard.editPost') }));

      const dialog = await screen.findByRole('dialog');
      const titleInput = within(dialog).getByLabelText(tr('community:postForm.titleLabel'));
      await user.clear(titleInput);
      await user.type(titleInput, 'Updated Shadowing Guide');
      await user.click(within(dialog).getByRole('button', { name: trRx('community:postForm.saveChanges') }));

      expect(await screen.findByText(tr('community:postForm.updateSuccess'))).toBeInTheDocument();
      expect(screen.getByText('Updated Shadowing Guide')).toBeInTheDocument();
    });

    it('deletes own post and navigates back to /community', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      server.use(
        http.get(apiUrl('/posts/10'), () => ok(POST)),
        http.delete(apiUrl('/posts/10'), () => ok(null)),
      );

      renderPage(<PostDetailPage postId="10" canGoBack={false} onNavigate={onNavigate} />);

      expect(await screen.findByText('Shadowing Technique Guide')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'More options' }));
      await user.click(await screen.findByRole('button', { name: trRx('community:postCard.deletePost') }));
      await user.click(screen.getByRole('button', { name: tr('common:delete') }));

      await waitFor(() => {
        expect(onNavigate).toHaveBeenCalledWith('/community');
      });
    });

    it('updates comment count when creating and deleting a comment', async () => {
      const user = userEvent.setup();
      server.use(
        http.get(apiUrl('/posts/10'), () => ok(POST)),
        http.get(apiUrl('/posts/10/comments'), () =>
          ok({ content: [COMMENT], page: 1, size: 20, totalElements: 1, totalPages: 1, isLast: true }),
        ),
        http.post(apiUrl('/comments'), async ({ request }) => {
          const body = await request.json();
          return ok({ ...COMMENT, id: 902, content: body.content });
        }),
        http.delete(apiUrl('/comments/901'), () => ok(null)),
      );

      renderPage(<PostDetailPage postId="10" canGoBack={false} onNavigate={vi.fn()} />);

      expect(await screen.findByText(tr('community:postCard.commentCount', { count: 1 }))).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', {
          name: new RegExp(`chat_bubble${tr('community:postCard.comment')}`, 'i'),
        }),
      );
      expect(await screen.findByText('Awesome technique!')).toBeInTheDocument();

      // Thêm bình luận -> commentCount tăng lên 2
      const commentInput = screen.getByPlaceholderText(tr('community:postCard.writeComment'));
      await user.type(commentInput, 'Second comment');
      await user.click(screen.getByRole('button', { name: tr('community:postCard.comment') }));

      expect(await screen.findByText(tr('community:postCard.commentCount', { count: 2 }))).toBeInTheDocument();

      // Xóa bình luận đầu -> commentCount giảm về 1
      const optionButtons = screen.getAllByRole('button', { name: 'More options' });
      // optionButtons[0] là của bài viết, optionButtons[1] là của bình luận mới (nằm trên), optionButtons[2] là của COMMENT
      await user.click(optionButtons[2]);
      await user.click(await screen.findByRole('button', { name: trRx('community:comments.delete') }));
      await user.click(screen.getByRole('button', { name: tr('common:delete') }));

      expect(await screen.findByText(tr('community:comments.deleteSuccess'))).toBeInTheDocument();
      expect(screen.getByText(tr('community:postCard.commentCount', { count: 1 }))).toBeInTheDocument();
    });
  });
});

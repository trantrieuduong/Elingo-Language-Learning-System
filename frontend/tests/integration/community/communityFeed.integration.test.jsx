import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { server } from '../../mocks/server';
import { apiUrl, ok, fail, loginAs, asGuest, renderPage } from '../../utils/integrationUtils';
import { LANGS, tr, trRx, useLang } from '../../utils/i18n';
import CommunityFeedPage from '@/modules/community/pages/CommunityFeedPage';
import { uploadFileForVerification } from '@/services/uploadFile';

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}));

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(async () => 'posts/verified-image-key.png'),
}));

const GROUPS = [
  { id: 1, groupName: 'Grammar & Vocabulary', description: 'Share tips' },
  { id: 2, groupName: 'Speaking Practice', description: 'Find partners' },
];

const POST_1 = {
  id: 101,
  groupId: 1,
  title: 'Tips for IELTS Writing',
  content: 'Practice paraphrasing every day to improve lexical resource.',
  status: 'PUBLISHED',
  likeCount: 5,
  commentCount: 2,
  likedByMe: false,
  author: {
    id: 1,
    fullName: 'Test User',
    username: 'testuser',
    avatarUrl: null,
  },
  medias: [],
  createdAt: '2026-12-20T10:00:00',
  updatedAt: '2026-12-20T10:00:00',
};

const POST_2 = {
  id: 102,
  groupId: 2,
  title: 'Looking for speaking partner',
  content: 'Anyone free tonight for 30 minutes of English conversation?',
  status: 'PUBLISHED',
  likeCount: 3,
  commentCount: 0,
  likedByMe: true,
  author: {
    id: 2,
    fullName: 'Alice Nguyen',
    username: 'alice',
    avatarUrl: null,
  },
  medias: [],
  createdAt: '2026-12-19T15:00:00',
  updatedAt: '2026-12-19T15:00:00',
};

const COMMENT_1 = {
  id: 501,
  postId: 101,
  parentCommentId: null,
  content: 'Great advice, thanks!',
  imageUrl: null,
  likeCount: 1,
  replyCount: 1,
  likedByMe: false,
  author: {
    id: 1,
    fullName: 'Test User',
    username: 'testuser',
    avatarUrl: null,
  },
  createdAt: '2026-12-20T11:00:00',
  updatedAt: '2026-12-20T11:00:00',
};

const REPLY_1 = {
  id: 601,
  postId: 101,
  parentCommentId: 501,
  content: 'Glad it helped!',
  imageUrl: null,
  likeCount: 0,
  replyCount: 0,
  likedByMe: false,
  author: {
    id: 2,
    fullName: 'Alice Nguyen',
    username: 'alice',
    avatarUrl: null,
  },
  createdAt: '2026-12-20T11:30:00',
  updatedAt: '2026-12-20T11:30:00',
};

function mockCommunityFeedApis({
  groups = GROUPS,
  posts = [POST_1, POST_2],
  nextCursor = null,
  hasMore = false,
  onPostsRequest,
} = {}) {
  server.use(
    http.get(apiUrl('/post-groups'), () => ok(groups)),
    http.get(apiUrl('/posts'), ({ request }) => {
      const url = new URL(request.url);
      onPostsRequest?.(url.searchParams);
      const groupId = url.searchParams.get('groupId');
      const filtered = groupId
        ? posts.filter((post) => String(post.groupId) === String(groupId))
        : posts;
      return ok({
        items: filtered,
        nextCursor,
        hasMore,
      });
    }),
  );
}

describe('CommunityFeedPage (integration)', () => {
  const OriginalIntersectionObserver = global.IntersectionObserver;

  beforeEach(() => {
    window.scrollTo = vi.fn();
    Element.prototype.scrollTo = vi.fn();
    window.history.replaceState({}, '', '/community');
    loginAs({ id: 1, username: 'testuser', fullName: 'Test User' });
  });

  afterEach(() => {
    global.IntersectionObserver = OriginalIntersectionObserver;
  });

  describe('feed list & group filter', () => {
    it('loads groups and published posts on mount', async () => {
      const postsSpy = vi.fn();
      mockCommunityFeedApis({ onPostsRequest: postsSpy });

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('Tips for IELTS Writing')).toBeInTheDocument();
      expect(screen.getByText('Looking for speaking partner')).toBeInTheDocument();
      expect(screen.getByText('Practice paraphrasing every day to improve lexical resource.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Grammar & Vocabulary' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Speaking Practice' })).toBeInTheDocument();

      expect(postsSpy).toHaveBeenCalledTimes(1);
      expect(postsSpy.mock.calls[0][0].get('limit')).toBe('20');
      expect(postsSpy.mock.calls[0][0].get('groupId')).toBeNull();
    });

    it('filters posts by group, syncs URL query and restores group from URL', async () => {
      const user = userEvent.setup();
      const postsSpy = vi.fn();
      mockCommunityFeedApis({ onPostsRequest: postsSpy });

      window.history.replaceState({}, '', '/community?group=2');
      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('Looking for speaking partner')).toBeInTheDocument();
      expect(screen.queryByText('Tips for IELTS Writing')).not.toBeInTheDocument();
      expect(postsSpy.mock.calls[0][0].get('groupId')).toBe('2');

      // Chuyển sang nhóm 1
      await user.click(screen.getByRole('button', { name: 'Grammar & Vocabulary' }));

      expect(await screen.findByText('Tips for IELTS Writing')).toBeInTheDocument();
      expect(screen.queryByText('Looking for speaking partner')).not.toBeInTheDocument();
      expect(window.location.search).toBe('?group=1');
      expect(postsSpy.mock.calls[1][0].get('groupId')).toBe('1');
    });

    it('shows empty state when no posts match and error state with retry on 500', async () => {
      const user = userEvent.setup();
      let shouldFail = true;
      server.use(
        http.get(apiUrl('/post-groups'), () => ok(GROUPS)),
        http.get(apiUrl('/posts'), () => {
          if (shouldFail) return fail(500, 'INTERNAL_SERVER_ERROR');
          return ok({ items: [], nextCursor: null, hasMore: false });
        }),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText(tr('common:loadError'))).toBeInTheDocument();

      shouldFail = false;
      await user.click(screen.getByRole('button', { name: tr('common:retry') }));

      expect(await screen.findByText(tr('community:feed.emptyTitle'))).toBeInTheDocument();
      expect(screen.getByText(tr('community:feed.emptyGroup'))).toBeInTheDocument();
    });

    it('navigates to post detail when clicking a post title', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      mockCommunityFeedApis();

      renderPage(<CommunityFeedPage onNavigate={onNavigate} />);

      const postTitle = await screen.findByText('Tips for IELTS Writing');
      await user.click(postTitle);

      expect(onNavigate).toHaveBeenCalledWith('/community/posts/101');
    });
  });

  describe('create, edit & delete post', () => {
    it('creates a post with uploaded media, sends expected payload and shows toast', async () => {
      const user = userEvent.setup();
      URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
      URL.revokeObjectURL = vi.fn();

      let requestBody;
      mockCommunityFeedApis({ posts: [POST_2] });
      server.use(
        http.post(apiUrl('/posts'), async ({ request }) => {
          requestBody = await request.json();
          return ok({
            ...POST_1,
            id: 201,
            title: requestBody.title,
            content: requestBody.content,
            status: 'PENDING',
          });
        }),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      await user.click(await screen.findByRole('button', { name: trRx('community:createPost') }));
      const dialog = screen.getByRole('dialog');

      await user.selectOptions(within(dialog).getByLabelText(tr('community:postForm.groupLabel')), '1');
      await user.type(within(dialog).getByLabelText(tr('community:postForm.titleLabel')), 'New Study Plan');
      await user.type(
        within(dialog).getByLabelText(tr('community:postForm.contentLabel')),
        'Sharing my 30-day vocabulary routine.',
      );

      const fileInput = dialog.querySelector('#post-media-input');
      const file = new File(['image-bytes'], 'plan.png', { type: 'image/png' });
      await user.upload(fileInput, file);

      await user.click(within(dialog).getByRole('button', { name: trRx('community:postForm.submit') }));

      expect(await screen.findByText(tr('community:postForm.successAlert'))).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(uploadFileForVerification).toHaveBeenCalledTimes(1);
      expect(requestBody).toEqual({
        groupId: 1,
        title: 'New Study Plan',
        content: 'Sharing my 30-day vocabulary routine.',
        mediaUrls: ['posts/verified-image-key.png'],
      });
    });

    it('displays translated server error in FormAlert when POST /posts fails', async () => {
      const user = userEvent.setup();
      mockCommunityFeedApis();
      server.use(
        http.post(apiUrl('/posts'), () => fail(404, 'POST_GROUP_NOT_FOUND')),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      await user.click(await screen.findByRole('button', { name: trRx('community:createPost') }));
      const dialog = screen.getByRole('dialog');

      await user.selectOptions(within(dialog).getByLabelText(tr('community:postForm.groupLabel')), '1');
      await user.type(within(dialog).getByLabelText(tr('community:postForm.titleLabel')), 'Test Title');
      await user.type(within(dialog).getByLabelText(tr('community:postForm.contentLabel')), 'Test Content');
      await user.click(within(dialog).getByRole('button', { name: trRx('community:postForm.submit') }));

      expect(await within(dialog).findByText(tr('api:error.POST_GROUP_NOT_FOUND'))).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('edits own post via options menu and removes it from published feed on success', async () => {
      const user = userEvent.setup();
      let updateBody;
      mockCommunityFeedApis({ posts: [POST_1] });
      server.use(
        http.get(apiUrl('/posts/101'), () => ok(POST_1)),
        http.put(apiUrl('/posts/101'), async ({ request }) => {
          updateBody = await request.json();
          return ok({ ...POST_1, ...updateBody, status: 'PENDING' });
        }),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('Tips for IELTS Writing')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'More options' }));
      await user.click(await screen.findByRole('button', { name: trRx('community:postCard.editPost') }));

      const dialog = await screen.findByRole('dialog');
      const titleInput = within(dialog).getByLabelText(tr('community:postForm.titleLabel'));
      await user.clear(titleInput);
      await user.type(titleInput, 'Updated IELTS Tips');
      await user.click(within(dialog).getByRole('button', { name: trRx('community:postForm.saveChanges') }));

      expect(await screen.findByText(tr('community:postForm.updateSuccess'))).toBeInTheDocument();
      expect(updateBody).toEqual({
        title: 'Updated IELTS Tips',
        content: POST_1.content,
        mediaUrls: [],
      });
      // Sau khi chỉnh sửa, bài viết cần kiểm duyệt lại nên bị gỡ khỏi danh sách feed công khai
      expect(screen.queryByText('Tips for IELTS Writing')).not.toBeInTheDocument();
    });

    it('deletes own post after confirmation and removes it from feed', async () => {
      const user = userEvent.setup();
      const deleteSpy = vi.fn();
      mockCommunityFeedApis({ posts: [POST_1] });
      server.use(
        http.delete(apiUrl('/posts/101'), () => {
          deleteSpy();
          return ok(null);
        }),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('Tips for IELTS Writing')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'More options' }));
      await user.click(await screen.findByRole('button', { name: trRx('community:postCard.deletePost') }));

      expect(await screen.findByText(tr('community:postCard.deleteConfirmTitle'))).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: tr('common:delete') }));

      expect(await screen.findByText(tr('community:postCard.deleteSuccess'))).toBeInTheDocument();
      expect(deleteSpy).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Tips for IELTS Writing')).not.toBeInTheDocument();
    });
  });

  describe('post interactions (like, comment, reply)', () => {
    it('likes and unlikes a post and rolls back on API failure', async () => {
      const user = userEvent.setup();
      let failLike = false;
      mockCommunityFeedApis({ posts: [POST_1] });
      server.use(
        http.post(apiUrl('/posts/101/like'), () => {
          if (failLike) return fail(500, 'INTERNAL_SERVER_ERROR');
          return ok(null);
        }),
        http.delete(apiUrl('/posts/101/like'), () => ok(null)),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText(tr('community:postCard.likeCount', { count: 5 }))).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: trRx('community:postCard.like') }));
      expect(await screen.findByText(tr('community:postCard.likeCount', { count: 6 }))).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: trRx('community:postCard.liked') }));
      expect(await screen.findByText(tr('community:postCard.likeCount', { count: 5 }))).toBeInTheDocument();

      // Rollback khi API lỗi
      failLike = true;
      await user.click(screen.getByRole('button', { name: trRx('community:postCard.like') }));
      expect(await screen.findByText(tr('api:common.UNKNOWN_ERROR'))).toBeInTheDocument();
      expect(screen.getByText(tr('community:postCard.likeCount', { count: 5 }))).toBeInTheDocument();
    });

    it('loads comments, creates a comment, and loads/creates replies', async () => {
      const user = userEvent.setup();
      let commentBody;
      let replyBody;
      mockCommunityFeedApis({ posts: [POST_1] });
      server.use(
        http.get(apiUrl('/posts/101/comments'), () =>
          ok({ content: [COMMENT_1], page: 1, size: 20, totalElements: 1, totalPages: 1, isLast: true }),
        ),
        http.get(apiUrl('/comments/501/replies'), () =>
          ok({ content: [REPLY_1], page: 1, size: 20, totalElements: 1, totalPages: 1, isLast: true }),
        ),
        http.post(apiUrl('/comments'), async ({ request }) => {
          const body = await request.json();
          if (body.parentCommentId) {
            replyBody = body;
            return ok({ ...REPLY_1, id: 602, content: body.content });
          }
          commentBody = body;
          return ok({ ...COMMENT_1, id: 502, content: body.content, replyCount: 0 });
        }),
      );

      renderPage(<CommunityFeedPage onNavigate={vi.fn()} />);

      expect(await screen.findByText('Tips for IELTS Writing')).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', {
          name: new RegExp(`chat_bubble${tr('community:postCard.comment')}`, 'i'),
        }),
      );

      expect(await screen.findByText('Great advice, thanks!')).toBeInTheDocument();

      // Tạo bình luận mới
      const commentInput = screen.getByPlaceholderText(tr('community:postCard.writeComment'));
      await user.type(commentInput, 'Very helpful post');
      await user.click(screen.getByRole('button', { name: tr('community:postCard.comment') }));

      expect(await screen.findByText('Very helpful post')).toBeInTheDocument();
      expect(await screen.findByText(tr('community:commentSuccess'))).toBeInTheDocument();
      expect(commentBody).toEqual({ postId: 101, content: 'Very helpful post' });

      // Xem câu trả lời & trả lời bình luận
      await user.click(screen.getByRole('button', { name: tr('community:comments.viewReplies', { count: 1 }) }));
      expect(await screen.findByText('Glad it helped!')).toBeInTheDocument();

      const comment1Item = screen.getByText('Great advice, thanks!').closest('li');
      await user.click(
        within(comment1Item).getByRole('button', {
          name: new RegExp(`^reply${tr('community:comments.reply')}$`, 'i'),
        }),
      );
      const replyInput = screen.getByPlaceholderText(
        tr('community:comments.replyPlaceholder', { name: 'Test User' }),
      );
      await user.type(replyInput, 'You are welcome!');
      await user.click(screen.getByRole('button', { name: tr('community:comments.reply') }));

      expect(await screen.findByText('You are welcome!')).toBeInTheDocument();
      expect(replyBody).toEqual({
        postId: 101,
        parentCommentId: 501,
        content: 'You are welcome!',
      });
    });
  });
});

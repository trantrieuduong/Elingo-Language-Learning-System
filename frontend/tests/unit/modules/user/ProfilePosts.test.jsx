import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProfilePosts from '../../../../src/modules/user/components/ProfilePosts/ProfilePosts';
import * as communityApi from '../../../../src/modules/community/communityApi';
import { tr } from '../../../utils/i18n';

vi.mock('../../../../src/modules/community/communityApi');
vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    user: { id: 1, fullName: 'Vo Le Khanh Duy', username: 'vlkduy' },
  })),
}));

describe('ProfilePosts', () => {
  const mockPost = {
    id: 42,
    title: 'My Profile Post',
    content: 'Hello from profile',
    status: 'PUBLISHED',
    createdAt: '2026-01-01T00:00:00Z',
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    medias: [],
    author: {
      id: 1,
      fullName: 'Vo Le Khanh Duy',
      username: 'vlkduy',
      avatarUrl: null,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    communityApi.getPostGroupsApi.mockResolvedValue({ success: true, data: [] });
  });

  it('calls deletePostApi, removes post and shows success toast when confirming delete', async () => {
    communityApi.getUserPostsApi.mockResolvedValueOnce({
      success: true,
      data: { items: [mockPost] },
    });
    communityApi.deletePostApi.mockResolvedValueOnce({ success: true });

    render(<ProfilePosts userId={1} onNavigate={vi.fn()} />);

    expect(await screen.findByText('My Profile Post')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    fireEvent.click(await screen.findByText(tr('community:postCard.deletePost')));
    fireEvent.click(await screen.findByRole('button', { name: tr('common:delete') }));

    await waitFor(() => {
      expect(communityApi.deletePostApi).toHaveBeenCalledWith(42);
    });
    await waitFor(() => {
      expect(screen.queryByText('My Profile Post')).not.toBeInTheDocument();
    });
    expect(screen.getByText(tr('community:postCard.deleteSuccess'))).toBeInTheDocument();
  });

  it('keeps post and shows error toast when deletePostApi fails', async () => {
    communityApi.getUserPostsApi.mockResolvedValueOnce({
      success: true,
      data: { items: [mockPost] },
    });
    communityApi.deletePostApi.mockRejectedValueOnce({
      response: { data: { message: 'Delete failed' } },
    });

    render(<ProfilePosts userId={1} onNavigate={vi.fn()} />);

    expect(await screen.findByText('My Profile Post')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    fireEvent.click(await screen.findByText(tr('community:postCard.deletePost')));
    fireEvent.click(await screen.findByRole('button', { name: tr('common:delete') }));

    await waitFor(() => {
      expect(communityApi.deletePostApi).toHaveBeenCalledWith(42);
    });
    expect(screen.getByText('My Profile Post')).toBeInTheDocument();
    expect(screen.getByText('Delete failed')).toBeInTheDocument();
  });

  it('calls getPostByIdApi and updatePostApi, updates post and shows success toast when editing', async () => {
    const updatedPost = {
      ...mockPost,
      title: 'Updated Profile Post',
      content: 'Updated content',
    };
    communityApi.getUserPostsApi.mockResolvedValueOnce({
      success: true,
      data: { items: [mockPost] },
    });
    communityApi.getPostByIdApi.mockResolvedValueOnce({
      success: true,
      data: mockPost,
    });
    communityApi.updatePostApi.mockResolvedValueOnce({
      success: true,
      data: updatedPost,
    });

    render(<ProfilePosts userId={1} onNavigate={vi.fn()} />);

    expect(await screen.findByText('My Profile Post')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    fireEvent.click(await screen.findByText(tr('community:postCard.editPost')));

    await waitFor(() => {
      expect(communityApi.getPostByIdApi).toHaveBeenCalledWith(42);
    });

    const titleInput = await screen.findByLabelText(tr('community:postForm.titleLabel'));
    const contentInput = screen.getByLabelText(tr('community:postForm.contentLabel'));
    fireEvent.change(titleInput, { target: { value: 'Updated Profile Post' } });
    fireEvent.change(contentInput, { target: { value: 'Updated content' } });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(tr('community:postForm.saveChanges')) }));

    await waitFor(() => {
      expect(communityApi.updatePostApi).toHaveBeenCalledWith(42, {
        title: 'Updated Profile Post',
        content: 'Updated content',
        mediaUrls: [],
      });
    });

    expect(await screen.findByText('Updated Profile Post')).toBeInTheDocument();
    expect(screen.getByText(tr('community:postForm.updateSuccess'))).toBeInTheDocument();
  });

  it('shows error toast when loading post for edit fails', async () => {
    communityApi.getUserPostsApi.mockResolvedValueOnce({
      success: true,
      data: { items: [mockPost] },
    });
    communityApi.getPostByIdApi.mockRejectedValueOnce(new Error('Load failed'));

    render(<ProfilePosts userId={1} onNavigate={vi.fn()} />);

    expect(await screen.findByText('My Profile Post')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    fireEvent.click(await screen.findByText(tr('community:postCard.editPost')));

    await waitFor(() => {
      expect(communityApi.getPostByIdApi).toHaveBeenCalledWith(42);
    });
    expect(screen.getByText(tr('community:postForm.errors.loadPostFailed'))).toBeInTheDocument();
  });
});

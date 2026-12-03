import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserXpDirectoryView from '@/modules/admin/pages/UserXpManagementPage/components/UserXpDirectoryView';
import * as userApi from '@/modules/admin/services/adminUserApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminUserApi', () => ({
  searchUsers: vi.fn(),
}));

const MOCK_USER_PAGE = {
  content: [
    {
      id: 42,
      username: 'learner42',
      fullName: 'Nguyen Van A',
      email: 'learner42@elingo.com',
      role: 'USER',
      isActive: true,
    },
    {
      id: 43,
      username: 'locked43',
      fullName: 'Tran Van B',
      email: 'locked43@elingo.com',
      role: 'USER',
      isActive: false,
    },
  ],
  page: 1,
  size: 20,
  totalElements: 2,
  totalPages: 1,
  isLast: true,
};

describe('UserXpDirectoryView', () => {
  const onNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/admin/user-xp');
    userApi.searchUsers.mockResolvedValue(MOCK_USER_PAGE);
  });

  describe.each(LANGS)('i18n and UserXpDirectoryView interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders user directory, navigates on View XP click and refreshes list', async () => {
      const user = userEvent.setup();
      render(<UserXpDirectoryView onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('learner42')).toBeInTheDocument();
        expect(screen.getByText('locked43')).toBeInTheDocument();
      });

      const viewBtns = screen.getAllByRole('button', {
        name: lng === 'vi' ? 'Xem XP' : 'View XP',
      });
      await user.click(viewBtns[0]);
      expect(onNavigate).toHaveBeenCalledWith('/admin/user-xp/42');

      const refreshBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Làm mới' : 'Refresh',
      });
      await user.click(refreshBtn);

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledTimes(2);
      });
    });

    it('searches users with keyword and resets filter back to page 1', async () => {
      const user = userEvent.setup();
      render(<UserXpDirectoryView onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('learner42')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(
        tr('admin:userXp.userSelect.searchPlaceholder'),
      );
      await user.type(searchInput, 'learner');

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'learner', page: 1 }),
        );
      });

      const resetBtn = screen.getByRole('button', {
        name: tr('admin:userXp.userSelect.resetFilter'),
      });
      await user.click(resetBtn);

      expect(searchInput).toHaveValue('');
      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenLastCalledWith(
          expect.objectContaining({ keyword: '', page: 1 }),
        );
      });
    });

    it('renders error state when searchUsers fails and retries on click', async () => {
      const user = userEvent.setup();
      userApi.searchUsers.mockRejectedValueOnce({
        response: { data: { error: { message: 'Directory failed' } } },
      });

      render(<UserXpDirectoryView onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('Directory failed')).toBeInTheDocument();
      });

      const retryBtn = screen.getByRole('button', {
        name: tr('admin:feedback.retry'),
      });
      await user.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText('learner42')).toBeInTheDocument();
      });
    });

    it('restores keyword and page from URL and updates on popstate', async () => {
      window.history.replaceState(null, '', '/admin/user-xp?keyword=alice&page=2');
      userApi.searchUsers.mockResolvedValue({
        ...MOCK_USER_PAGE,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      render(<UserXpDirectoryView onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'alice', page: 2 }),
        );
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/user-xp?keyword=bob&page=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'bob', page: 3 }),
        );
      });
    });
  });
});

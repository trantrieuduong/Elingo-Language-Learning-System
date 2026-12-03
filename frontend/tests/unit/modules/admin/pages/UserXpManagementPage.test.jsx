import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserXpManagementPage from '@/modules/admin/pages/UserXpManagementPage/UserXpManagementPage';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import * as userApi from '@/modules/admin/services/adminUserApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  getUserGamificationProfile: vi.fn(),
  getUserXpEvents: vi.fn(),
  adjustUserXp: vi.fn(),
}));

vi.mock('@/modules/admin/services/adminUserApi', () => ({
  searchUsers: vi.fn(),
  getUserById: vi.fn(),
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
  ],
  page: 1,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

const MOCK_PROFILE = {
  userId: 42,
  totalXp: 250,
  levelNo: 2,
  levelTitle: 'Explorer',
  lastXpAt: '2026-11-30T09:00:00',
  currentStreak: 5,
  longestStreak: 12,
  lastActiveDate: '2026-11-30',
  earnedBadgesCount: 1,
  earnedBadges: [
    {
      id: 1,
      code: 'streak-5-days',
      name: '5-Day Streak',
      description: 'Learn 5 days in a row',
      iconUrl: null,
      conditionType: 'STREAK_DAYS',
      conditionValue: 5,
      earnedAt: '2026-11-29T10:00:00',
    },
  ],
};

const MOCK_EVENTS_PAGE = {
  content: [
    {
      id: 101,
      userId: 42,
      source: 'ADMIN_ADJUST',
      refId: 1,
      amount: -50,
      createdAt: '2026-11-30T09:30:00',
    },
  ],
  page: 1,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

describe('UserXpManagementPage', () => {
  const onNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    userApi.searchUsers.mockResolvedValue(MOCK_USER_PAGE);
    userApi.getUserById.mockResolvedValue(MOCK_USER_PAGE.content[0]);
    gamificationApi.getUserGamificationProfile.mockResolvedValue(MOCK_PROFILE);
    gamificationApi.getUserXpEvents.mockResolvedValue(MOCK_EVENTS_PAGE);
  });

  describe.each(LANGS)('i18n and User XP interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders user directory when userId is not provided and navigates on click', async () => {
      const user = userEvent.setup();
      render(<UserXpManagementPage onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('learner42')).toBeInTheDocument();
      });

      const viewBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xem XP' : 'View XP',
      });
      await user.click(viewBtn);

      expect(onNavigate).toHaveBeenCalledWith('/admin/user-xp/42');
    });

    it('renders user gamification profile, badges and XP event history when userId is provided', async () => {
      render(<UserXpManagementPage userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      expect(screen.getByText('Lv. 2')).toBeInTheDocument();
      expect(screen.getByText('5-Day Streak')).toBeInTheDocument();
      expect(screen.getByText('-50 XP')).toBeInTheDocument();
    });

    it('filters XP events by source', async () => {
      const user = userEvent.setup();
      render(<UserXpManagementPage userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      const sourceSelect = screen.getByLabelText(
        lng === 'vi' ? 'Nguồn XP' : 'XP Source',
      );
      await user.selectOptions(sourceSelect, 'ADMIN_ADJUST');

      await waitFor(() => {
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledWith(
          '42',
          expect.objectContaining({ source: 'ADMIN_ADJUST', page: 1 }),
        );
      });
    });

    it('opens AdjustXpModal, validates insufficient XP and submits valid adjustment', async () => {
      const user = userEvent.setup();
      gamificationApi.adjustUserXp.mockResolvedValueOnce({
        userId: 42,
        previousXp: 250,
        adjustedAmount: -50,
        totalXp: 200,
        previousLevel: 2,
        currentLevel: 2,
      });

      render(<UserXpManagementPage userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      const openModalBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Điều chỉnh XP' : 'Adjust XP',
      });
      await user.click(openModalBtn);

      const amountInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Số XP điều chỉnh' : 'Adjustment Amount'),
      );
      const reasonInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Lý do điều chỉnh' : 'Adjustment Reason'),
      );
      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận điều chỉnh' : 'Confirm Adjustment',
      });

      // Exceeds 250 XP -> validation error
      await user.type(amountInput, '-300');
      await user.type(reasonInput, 'Penalty');
      await user.click(submitBtn);

      expect(gamificationApi.adjustUserXp).not.toHaveBeenCalled();

      // Valid deduction
      await user.clear(amountInput);
      await user.type(amountInput, '-50');
      await user.click(submitBtn);

      await waitFor(() => {
        expect(gamificationApi.adjustUserXp).toHaveBeenCalledWith('42', {
          amount: -50,
          reason: 'Penalty',
        });
      });
    });

    it('restores list and detail filters from URL and handles popstate', async () => {
      window.history.replaceState(null, '', '/admin/user-xp?keyword=learner42&page=2');
      userApi.searchUsers.mockResolvedValue({
        ...MOCK_USER_PAGE,
        page: 2,
        totalPages: 3,
        totalElements: 45,
        isLast: false,
      });

      const { unmount } = render(<UserXpManagementPage onNavigate={vi.fn()} />);

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'learner42', page: 2 })
        );
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/user-xp?keyword=john&page=3');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(userApi.searchUsers).toHaveBeenCalledWith(
          expect.objectContaining({ keyword: 'john', page: 3 })
        );
      });

      unmount();

      window.history.replaceState(null, '', '/admin/user-xp/42?source=FLASHCARD_REVIEW&page=2');
      render(<UserXpManagementPage userId="42" onNavigate={vi.fn()} />);

      await waitFor(() => {
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledWith(
          '42',
          expect.objectContaining({ source: 'FLASHCARD_REVIEW', page: 2 })
        );
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/user-xp/42?source=DAILY_CHECKIN&page=1');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledWith(
          '42',
          expect.objectContaining({ source: 'DAILY_CHECKIN', page: 1 })
        );
      });
    });

    it('navigates back to user directory when clicking back button', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();

      render(<UserXpManagementPage userId="42" onNavigate={onNavigate} />);
      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      const backBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Chọn người dùng khác' : 'Choose another user',
      });
      await user.click(backBtn);
      expect(onNavigate).toHaveBeenCalledWith('/admin/user-xp');
    });

    it('switches cleanly between user directory and user detail without React hook size mismatch errors', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      try {
        window.history.replaceState(null, '', '/admin/user-xp');
        const { rerender } = render(<UserXpManagementPage onNavigate={onNavigate} />);

        await waitFor(() => {
          expect(screen.getByText('learner42')).toBeInTheDocument();
        });

        window.history.replaceState(null, '', '/admin/user-xp/42');
        rerender(<UserXpManagementPage userId="42" onNavigate={onNavigate} />);

        await waitFor(() => {
          expect(screen.getByText('250')).toBeInTheDocument();
        });

        window.history.replaceState(null, '', '/admin/user-xp');
        rerender(<UserXpManagementPage onNavigate={onNavigate} />);

        await waitFor(() => {
          expect(screen.getByText('learner42')).toBeInTheDocument();
        });

        const hookSizeErrors = consoleErrorSpy.mock.calls.filter((args) =>
          args.some((arg) => String(arg).includes('changed size between renders'))
        );
        expect(hookSizeErrors).toHaveLength(0);
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });
  });
});

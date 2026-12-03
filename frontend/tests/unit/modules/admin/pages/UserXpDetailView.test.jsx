import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UserXpDetailView from '@/modules/admin/pages/UserXpManagementPage/components/UserXpDetailView';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import * as userApi from '@/modules/admin/services/adminUserApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  getUserGamificationProfile: vi.fn(),
  getUserXpEvents: vi.fn(),
  adjustUserXp: vi.fn(),
}));

vi.mock('@/modules/admin/services/adminUserApi', () => ({
  getUserById: vi.fn(),
}));

const MOCK_USER = {
  id: 42,
  username: 'learner42',
  fullName: 'Nguyen Van A',
  email: 'learner42@elingo.com',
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
      amount: 50,
      createdAt: '2026-11-30T09:30:00',
    },
  ],
  page: 1,
  size: 20,
  totalElements: 1,
  totalPages: 1,
  isLast: true,
};

describe('UserXpDetailView', () => {
  const onNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '/admin/user-xp/42');
    userApi.getUserById.mockResolvedValue(MOCK_USER);
    gamificationApi.getUserGamificationProfile.mockResolvedValue(MOCK_PROFILE);
    gamificationApi.getUserXpEvents.mockResolvedValue(MOCK_EVENTS_PAGE);
  });

  describe.each(LANGS)('i18n and UserXpDetailView interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders profile metrics, badges, events and navigates back', async () => {
      const user = userEvent.setup();
      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      expect(screen.getByText('learner42 (#42)')).toBeInTheDocument();
      expect(screen.getByText('Lv. 2')).toBeInTheDocument();
      expect(screen.getByText('5-Day Streak')).toBeInTheDocument();
      expect(screen.getByText('+50 XP')).toBeInTheDocument();

      const backBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Chọn người dùng khác' : 'Choose another user',
      });
      await user.click(backBtn);
      expect(onNavigate).toHaveBeenCalledWith('/admin/user-xp');
    });

    it('renders empty badges state when earnedBadges is empty', async () => {
      gamificationApi.getUserGamificationProfile.mockResolvedValueOnce({
        ...MOCK_PROFILE,
        earnedBadgesCount: 0,
        earnedBadges: [],
      });

      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText(tr('admin:userXp.earnedBadges.emptyTitle'))).toBeInTheDocument();
      });
    });

    it('handles profile load error and retries on click', async () => {
      const user = userEvent.setup();
      gamificationApi.getUserGamificationProfile.mockRejectedValueOnce({
        response: { data: { error: { message: 'Profile load failed' } } },
      });

      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('Profile load failed')).toBeInTheDocument();
      });

      const retryBtn = screen.getByRole('button', {
        name: tr('admin:feedback.retry'),
      });
      await user.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });
    });

    it('handles events load error and retries on click', async () => {
      const user = userEvent.setup();
      gamificationApi.getUserXpEvents.mockRejectedValueOnce({
        response: { data: { error: { message: 'Events load failed' } } },
      });

      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('Events load failed')).toBeInTheDocument();
      });

      const retryBtn = screen.getByRole('button', {
        name: tr('admin:feedback.retry'),
      });
      await user.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText('+50 XP')).toBeInTheDocument();
      });
    });

    it('validates invalid date range and resets filters cleanly', async () => {
      const user = userEvent.setup();
      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      const fromInput = screen.getByLabelText(tr('admin:userXp.history.fromLabel'));
      const toInput = screen.getByLabelText(tr('admin:userXp.history.toLabel'));

      fireEvent.change(fromInput, { target: { value: '2026-12-10' } });
      fireEvent.change(toInput, { target: { value: '2026-12-01' } });

      await waitFor(() => {
        expect(
          screen.getByText(tr('admin:userXp.history.invalidDateRange')),
        ).toBeInTheDocument();
      });

      const resetBtn = screen.getByRole('button', {
        name: tr('admin:userXp.history.resetFilter'),
      });
      await user.click(resetBtn);

      expect(fromInput).toHaveValue('');
      expect(toInput).toHaveValue('');
    });

    it('adjusts XP via modal, shows toast and reloads profile and events', async () => {
      const user = userEvent.setup();
      gamificationApi.adjustUserXp.mockResolvedValueOnce({
        userId: 42,
        previousXp: 250,
        adjustedAmount: 100,
        totalXp: 350,
        previousLevel: 2,
        currentLevel: 3,
      });

      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('250')).toBeInTheDocument();
      });

      const adjustBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Điều chỉnh XP' : 'Adjust XP',
      });
      await user.click(adjustBtn);

      const amountInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Số XP điều chỉnh' : 'Adjustment Amount'),
      );
      const reasonInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'Lý do điều chỉnh' : 'Adjustment Reason'),
      );
      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận điều chỉnh' : 'Confirm Adjustment',
      });

      await user.type(amountInput, '100');
      await user.type(reasonInput, 'Bonus');
      await user.click(submitBtn);

      await waitFor(() => {
        expect(gamificationApi.adjustUserXp).toHaveBeenCalledWith('42', {
          amount: 100,
          reason: 'Bonus',
        });
      });

      await waitFor(() => {
        expect(gamificationApi.getUserGamificationProfile).toHaveBeenCalledTimes(2);
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledTimes(2);
      });
    });

    it('handles popstate for detail query filters', async () => {
      window.history.replaceState(null, '', '/admin/user-xp/42?source=FLASHCARD_REVIEW&page=2');
      render(<UserXpDetailView userId="42" onNavigate={onNavigate} />);

      await waitFor(() => {
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledWith(
          '42',
          expect.objectContaining({ source: 'FLASHCARD_REVIEW', page: 2 }),
        );
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/user-xp/42?source=BATTLE_WIN&page=1');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(gamificationApi.getUserXpEvents).toHaveBeenCalledWith(
          '42',
          expect.objectContaining({ source: 'BATTLE_WIN', page: 1 }),
        );
      });
    });
  });
});

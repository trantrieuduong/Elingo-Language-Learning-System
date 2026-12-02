import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BadgeManagementPage from '@/modules/admin/pages/BadgeManagementPage/BadgeManagementPage';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { useLang, LANGS, tr } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  getAllBadges: vi.fn(),
  getBadgeConditionTypes: vi.fn(),
  createBadge: vi.fn(),
  updateBadge: vi.fn(),
  deleteBadge: vi.fn(),
}));

vi.mock('@/services/uploadFile', () => ({
  uploadFileForVerification: vi.fn(),
}));

const MOCK_TYPES = ['STREAK_DAYS', 'TOTAL_XP'];
const MOCK_BADGES = [
  {
    id: 1,
    code: 'streak-7-days',
    name: '7-Day Streak Master',
    description: 'Maintain a learning streak for 7 days',
    iconUrl: 'https://cdn.elingo.com/badges/streak-7.png',
    conditionType: 'STREAK_DAYS',
    conditionValue: 7,
    createdAt: '2026-11-21T10:00:00',
  },
];

describe('BadgeManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    gamificationApi.getBadgeConditionTypes.mockResolvedValue(MOCK_TYPES);
    gamificationApi.getAllBadges.mockResolvedValue(MOCK_BADGES);
  });

  describe.each(LANGS)('i18n and CRUD interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders badge list and filters by conditionType', async () => {
      const user = userEvent.setup();
      render(<BadgeManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('7-Day Streak Master')).toBeInTheDocument();
      });
      expect(screen.getByText('streak-7-days')).toBeInTheDocument();

      const select = screen.getByLabelText(
        lng === 'vi' ? 'Loại điều kiện' : 'Condition Type'
      );
      await user.selectOptions(select, 'TOTAL_XP');

      await waitFor(() => {
        expect(gamificationApi.getAllBadges).toHaveBeenCalledWith('TOTAL_XP');
      });
    });

    it('creates a new badge via modal', async () => {
      const user = userEvent.setup();
      const createdBadge = {
        id: 2,
        code: 'xp-500',
        name: 'XP Starter',
        description: 'Reach 500 XP',
        iconUrl: null,
        conditionType: 'TOTAL_XP',
        conditionValue: 500,
        createdAt: '2026-11-22T10:00:00',
      };
      gamificationApi.createBadge.mockResolvedValueOnce(createdBadge);

      render(<BadgeManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('7-Day Streak Master')).toBeInTheDocument();
      });

      const addBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Thêm huy hiệu' : 'Add Badge',
      });
      await user.click(addBtn);

      await user.type(
        screen.getByLabelText(new RegExp(lng === 'vi' ? 'Mã huy hiệu' : 'Badge Code', 'i')),
        'XP-500'
      );
      await user.type(
        screen.getByLabelText(new RegExp(lng === 'vi' ? 'Tên huy hiệu' : 'Badge Name', 'i')),
        'XP Starter'
      );
      await user.selectOptions(
        screen.getByLabelText(new RegExp(lng === 'vi' ? 'Loại điều kiện' : 'Condition Type', 'i'), {
          selector: 'select#badge-condition-type',
        }),
        'TOTAL_XP'
      );
      await user.type(
        screen.getByLabelText(new RegExp(lng === 'vi' ? 'Ngưỡng giá trị' : 'Threshold Value', 'i')),
        '500'
      );

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Tạo huy hiệu' : 'Create Badge',
      });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(gamificationApi.createBadge).toHaveBeenCalledWith({
          code: 'xp-500',
          name: 'XP Starter',
          description: null,
          iconUrl: null,
          conditionType: 'TOTAL_XP',
          conditionValue: 500,
        });
      });
      expect(screen.getByText('XP Starter')).toBeInTheDocument();
    });

    it('deletes a badge via confirmation modal', async () => {
      const user = userEvent.setup();
      gamificationApi.deleteBadge.mockResolvedValueOnce();

      render(<BadgeManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('7-Day Streak Master')).toBeInTheDocument();
      });

      const deleteBtn = screen.getByRole('button', {
        name: `${lng === 'vi' ? 'Xóa' : 'Delete'} 7-Day Streak Master`,
      });
      await user.click(deleteBtn);

      const confirmBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Xác nhận xóa' : 'Delete Badge',
      });
      await user.click(confirmBtn);

      await waitFor(() => {
        expect(gamificationApi.deleteBadge).toHaveBeenCalledWith(1);
      });
      expect(screen.queryByText('7-Day Streak Master')).not.toBeInTheDocument();
    });

    it('restores condition and search filters from URL and handles popstate', async () => {
      window.history.replaceState(null, '', '/admin/badges?condition=STREAK_DAYS&q=Streak');

      render(<BadgeManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('7-Day Streak Master')).toBeInTheDocument();
      });

      act(() => {
        window.history.replaceState(null, '', '/admin/badges?q=NonExistent');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      await waitFor(() => {
        expect(screen.queryByText('7-Day Streak Master')).not.toBeInTheDocument();
      });
    });

    it('renders error state and retries when loading badges fails', async () => {
      gamificationApi.getAllBadges.mockRejectedValueOnce(new Error('Load badges failed'));
      const user = userEvent.setup();

      render(<BadgeManagementPage />);
      const retryBtn = await screen.findByRole('button', { name: tr('admin:feedback.retry') });
      await user.click(retryBtn);

      expect(await screen.findByText('7-Day Streak Master')).toBeInTheDocument();
    });
  });
});

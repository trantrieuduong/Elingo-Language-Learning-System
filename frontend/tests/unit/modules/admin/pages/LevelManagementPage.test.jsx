import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LevelManagementPage from '@/modules/admin/pages/LevelManagementPage/LevelManagementPage';
import * as gamificationApi from '@/modules/admin/services/adminGamificationApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminGamificationApi', () => ({
  getAllLevels: vi.fn(),
  createLevel: vi.fn(),
  updateLevel: vi.fn(),
  deleteLevel: vi.fn(),
}));

const MOCK_LEVELS = [
  {
    levelNo: 1,
    requiredXp: 0,
    title: 'Beginner',
    createdAt: '2026-11-21T10:00:00',
    updatedAt: '2026-11-21T10:00:00',
  },
  {
    levelNo: 2,
    requiredXp: 100,
    title: 'Novice Explorer',
    createdAt: '2026-11-21T10:00:00',
    updatedAt: '2026-11-21T10:00:00',
  },
  {
    levelNo: 3,
    requiredXp: 250,
    title: 'Achiever',
    createdAt: '2026-11-21T10:00:00',
    updatedAt: '2026-11-21T10:00:00',
  },
];

describe('LevelManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    gamificationApi.getAllLevels.mockResolvedValue(MOCK_LEVELS);
  });

  describe.each(LANGS)('i18n and CRUD interactions [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders level list and only enables delete on highest level', async () => {
      render(<LevelManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('Beginner')).toBeInTheDocument();
      });

      expect(screen.getByText('Novice Explorer')).toBeInTheDocument();
      expect(screen.getByText('Achiever')).toBeInTheDocument();
      const editPrefix = lng === 'vi' ? 'Chỉnh sửa' : 'Edit';
      expect(screen.getByRole('button', { name: `${editPrefix} 1` })).toBeDisabled();
      expect(screen.getByRole('button', { name: `${editPrefix} 2` })).not.toBeDisabled();
      expect(screen.getByRole('button', { name: `${editPrefix} 3` })).not.toBeDisabled();

      const deletePrefix = lng === 'vi' ? 'Xóa' : 'Delete';
      expect(screen.getByRole('button', { name: `${deletePrefix} 1` })).toBeDisabled();
      expect(screen.getByRole('button', { name: `${deletePrefix} 2` })).toBeDisabled();
      expect(screen.getByRole('button', { name: `${deletePrefix} 3` })).not.toBeDisabled();
    });

    it('creates a new level via modal', async () => {
      const user = userEvent.setup();
      const newLevel = {
        levelNo: 4,
        requiredXp: 400,
        title: 'Intermediate',
        createdAt: '2026-11-22T10:00:00',
        updatedAt: '2026-11-22T10:00:00',
      };
      gamificationApi.createLevel.mockResolvedValueOnce(newLevel);

      render(<LevelManagementPage />);
      await waitFor(() => {
        expect(screen.getByText('Beginner')).toBeInTheDocument();
      });

      const addBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Thêm cấp độ' : 'Add Level',
      });
      await user.click(addBtn);

      const xpInput = screen.getByLabelText(
        new RegExp(lng === 'vi' ? 'XP yêu cầu' : 'Required XP', 'i')
      );
      await user.clear(xpInput);
      await user.type(xpInput, '400');

      const titleInput = screen.getByLabelText(
        lng === 'vi' ? 'Danh hiệu (tùy chọn)' : 'Honorary Title (optional)'
      );
      await user.type(titleInput, 'Intermediate');

      const submitBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Tạo cấp độ' : 'Create Level',
      });
      await user.click(submitBtn);

      await waitFor(() => {
        expect(gamificationApi.createLevel).toHaveBeenCalledWith({
          requiredXp: 400,
          title: 'Intermediate',
        });
      });
      expect(screen.getByText('Intermediate')).toBeInTheDocument();
    });

    it('filters levels by search input and renders error state on failure', async () => {
      const user = userEvent.setup();
      render(<LevelManagementPage />);

      await waitFor(() => {
        expect(screen.getByText('Beginner')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(
        lng === 'vi' ? 'Tìm theo cấp độ hoặc danh hiệu...' : 'Search by level number or title...'
      );
      await user.type(searchInput, 'Novice');

      expect(screen.queryByText('Beginner')).not.toBeInTheDocument();
      expect(screen.getByText('Novice Explorer')).toBeInTheDocument();

      gamificationApi.getAllLevels.mockRejectedValueOnce(new Error('Network error'));
      const refreshBtn = screen.getByRole('button', {
        name: lng === 'vi' ? 'Làm mới' : 'Refresh',
      });
      await user.click(refreshBtn);

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });
  });
});

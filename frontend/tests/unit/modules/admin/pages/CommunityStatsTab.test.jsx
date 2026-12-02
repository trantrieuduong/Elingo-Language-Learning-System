import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommunityStatsTab from '@/modules/admin/pages/DashboardPage/tabs/CommunityStatsTab';
import {
  fetchSocialStats,
  fetchModerationStats,
  fetchReportStats,
} from '@/modules/admin/services/adminStatsApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminStatsApi', () => ({
  fetchSocialStats: vi.fn(),
  fetchModerationStats: vi.fn(),
  fetchReportStats: vi.fn(),
}));

const mockSocialData = {
  totalPosts: 1250,
  totalLikes: 8400,
  totalComments: 3100,
  engagementSeries: [
    {
      date: '2026-10-01',
      likeCount: 120,
      commentCount: 45,
      totalInteractions: 165,
    },
    {
      date: '2026-10-02',
      likeCount: 200,
      commentCount: 80,
      totalInteractions: 280,
    },
  ],
};

const mockModerationData = {
  actions: {
    totalActions: 450,
    autoApproveCount: 380,
    manualApproveCount: 70,
    automationRate: 84.4,
  },
  avgManualReviewSeconds: 42,
  backlog: {
    totalBacklog: 8,
    needsReviewCount: 5,
    pendingCount: 3,
  },
  aiLabelDistribution: [
    { category: 'CLEAN', count: 380, percentage: 84.4 },
    { category: 'SPAM', count: 50, percentage: 11.1 },
    { category: 'TOXIC', count: 20, percentage: 4.5 },
  ],
};

const mockReportData = {
  totalReports: 25,
  pendingReports: 3,
  byTargetType: [
    { category: 'POST', count: 18, percentage: 72 },
    { category: 'COMMENT', count: 7, percentage: 28 },
  ],
};

const sampleFilter = {
  from: '2026-10-01',
  to: '2026-10-31',
  granularity: 'DAY',
};

describe('CommunityStatsTab component', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe.each(LANGS)('i18n and data rendering [%s]', (lng) => {
    beforeEach(() => {
      useLang(lng);
    });

    it('renders loading skeletons initially before API settles', async () => {
      fetchSocialStats.mockImplementation(() => new Promise(() => {}));
      fetchModerationStats.mockImplementation(() => new Promise(() => {}));
      fetchReportStats.mockImplementation(() => new Promise(() => {}));

      const { container } = render(
        <CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />
      );

      // Skeletons are rendered
      expect(container.querySelectorAll('._skeletonCard_097561, [class*="skeletonCard"]').length).toBeGreaterThan(0);
    });

    it('renders error state when any API call rejects and retries on click', async () => {
      const user = userEvent.setup();
      fetchSocialStats
        .mockRejectedValueOnce(new Error('Connection failure'))
        .mockResolvedValueOnce(mockSocialData);
      fetchModerationStats.mockResolvedValue(mockModerationData);
      fetchReportStats.mockResolvedValue(mockReportData);

      render(<CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('Connection failure')).toBeInTheDocument();
      });

      const retryLabel = lng === 'vi' ? 'Thử lại' : 'Retry';
      await user.click(screen.getByRole('button', { name: retryLabel }));

      await waitFor(() => {
        expect(
          screen.getByText(lng === 'vi' ? 'Tổng bài viết thảo luận' : 'Total Discussion Posts')
        ).toBeInTheDocument();
      });
      expect(fetchSocialStats).toHaveBeenCalledTimes(2);
    });

    it('renders 5 KPI cards with correct data and badges', async () => {
      fetchSocialStats.mockResolvedValueOnce(mockSocialData);
      fetchModerationStats.mockResolvedValueOnce(mockModerationData);
      fetchReportStats.mockResolvedValueOnce(mockReportData);

      render(<CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />);

      await waitFor(() => {
        expect(
          screen.getByText(lng === 'vi' ? 'Tổng bài viết thảo luận' : 'Total Discussion Posts')
        ).toBeInTheDocument();
      });

      // Automation rate card
      expect(screen.getByText('84.4%')).toBeInTheDocument();

      // Avg review time card
      expect(screen.getByText('42s')).toBeInTheDocument();

      // Moderation backlog KPI
      expect(
        screen.getByText(lng === 'vi' ? 'Bài viết chờ kiểm duyệt' : 'Pending Moderation Posts')
      ).toBeInTheDocument();
      expect(screen.getByText('8')).toBeInTheDocument();

      // Reports KPI
      expect(
        screen.getByText(lng === 'vi' ? 'Báo cáo chờ xử lý' : 'Pending Violation Reports')
      ).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('navigates to /admin/posts when clicking moderation backlog card', async () => {
      const user = userEvent.setup();
      fetchSocialStats.mockResolvedValueOnce(mockSocialData);
      fetchModerationStats.mockResolvedValueOnce(mockModerationData);
      fetchReportStats.mockResolvedValueOnce(mockReportData);

      render(<CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('8')).toBeInTheDocument();
      });

      const moderationTitle = lng === 'vi' ? 'Bài viết chờ kiểm duyệt' : 'Pending Moderation Posts';
      const moderationCard = screen.getByText(moderationTitle).closest('div');
      await user.click(moderationCard);

      expect(mockNavigate).toHaveBeenCalledWith('/admin/posts');
    });

    it('navigates to /admin/reports when clicking pending reports card', async () => {
      const user = userEvent.setup();
      fetchSocialStats.mockResolvedValueOnce(mockSocialData);
      fetchModerationStats.mockResolvedValueOnce(mockModerationData);
      fetchReportStats.mockResolvedValueOnce(mockReportData);

      render(<CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />);

      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument();
      });

      const reportTitle =
        lng === 'vi' ? 'Báo cáo chờ xử lý' : 'Pending Violation Reports';
      const reportCard = screen.getByText(reportTitle).closest('div');
      await user.click(reportCard);

      expect(mockNavigate).toHaveBeenCalledWith('/admin/reports');
    });

    it('re-fetches data when reloadKey changes', async () => {
      fetchSocialStats.mockResolvedValue(mockSocialData);
      fetchModerationStats.mockResolvedValue(mockModerationData);
      fetchReportStats.mockResolvedValue(mockReportData);

      const { rerender } = render(
        <CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />
      );

      await waitFor(() => {
        expect(fetchSocialStats).toHaveBeenCalledTimes(1);
      });

      rerender(<CommunityStatsTab filter={sampleFilter} reloadKey={1} onNavigate={mockNavigate} />);

      await waitFor(() => {
        expect(fetchSocialStats).toHaveBeenCalledTimes(2);
      });
    });

    it('assigns distinct semantic and chart token colors for AI labels and report targets', async () => {
      fetchSocialStats.mockResolvedValueOnce(mockSocialData);
      fetchModerationStats.mockResolvedValueOnce({
        ...mockModerationData,
        aiLabelDistribution: [
          { category: 'clean', count: 100, percentage: 50 },
          { category: 'OFFENSIVE', count: 20, percentage: 10 },
          { category: 'HATE', count: 20, percentage: 10 },
          { category: 'violence/graphic', count: 20, percentage: 10 },
          { category: 'harassment/threatening', count: 15, percentage: 7.5 },
          { category: 'sexual/minors', count: 15, percentage: 7.5 },
          { category: 'self-harm/intent', count: 10, percentage: 5 },
        ],
      });
      fetchReportStats.mockResolvedValueOnce({
        ...mockReportData,
        byTargetType: [
          { category: 'POST', count: 20, percentage: 40 },
          { category: 'DECK', count: 15, percentage: 30 },
          { category: 'COMMENT', count: 8, percentage: 16 },
          { category: 'USER', count: 5, percentage: 10 },
          { category: 'LESSON', count: 2, percentage: 4 },
        ],
      });

      const { container } = render(
        <CommunityStatsTab filter={sampleFilter} reloadKey={0} onNavigate={mockNavigate} />
      );

      await waitFor(() => {
        expect(screen.getByText('clean')).toBeInTheDocument();
      });

      const getDotColor = (labelText) => {
        const labelEl = screen.getByText(labelText);
        const dotEl = labelEl.previousElementSibling;
        return dotEl.style.background;
      };

      expect(getDotColor('clean')).toBe('var(--adm-success)');
      expect(getDotColor('OFFENSIVE')).toBe('var(--adm-warning)');
      expect(getDotColor('HATE')).toBe('var(--adm-danger)');
      expect(getDotColor('violence/graphic')).toBe('var(--adm-chart-quinary)');
      expect(getDotColor('harassment/threatening')).toBe('var(--adm-chart-quaternary)');
      expect(getDotColor('sexual/minors')).toBe('var(--adm-chart-primary)');
      expect(getDotColor('self-harm/intent')).toBe('var(--adm-text-subtle)');

      expect(getDotColor('POST')).toBe('var(--adm-chart-primary)');
      expect(getDotColor('DECK')).toBe('var(--adm-chart-secondary)');
      expect(getDotColor('COMMENT')).toBe('var(--adm-chart-tertiary)');
      expect(getDotColor('USER')).toBe('var(--adm-chart-quaternary)');
      expect(getDotColor('LESSON')).toBe('var(--adm-chart-quinary)');
      expect(container.querySelectorAll('[class*="segmentItem"]').length).toBe(12);
    });
  });
});

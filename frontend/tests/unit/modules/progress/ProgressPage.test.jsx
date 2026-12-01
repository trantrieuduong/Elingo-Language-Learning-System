import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LANGS, tr, trRx, useLang } from '../../../utils/i18n';
import ProgressPage from '../../../../src/modules/progress/pages/ProgressPage';
import * as progressApi from '../../../../src/modules/progress/progressApi';

vi.mock('../../../../src/modules/progress/progressApi');

const mockOverview = {
  totalLearnedCards: 145,
  totalCompletedSegments: 32,
  totalStudyMinutes: 210,
};

const mockSkills = {
  flashcard: {
    masteredCards: 80,
    dueCards: 12,
    starredCards: 15,
  },
  dictation: {
    completedLessons: 4,
    inProgressLessons: 2,
    completedSegments: 18,
    averageScore: 88.5,
    totalAttempts: 45,
    totalStudyMinutes: 120,
  },
  shadowing: {
    completedLessons: 3,
    inProgressLessons: 1,
    completedSegments: 14,
    averageScore: 91.2,
    totalAttempts: 28,
    totalStudyMinutes: 90,
  },
};

const mockDaily = [
  {
    date: '2026-11-28',
    flashcardCount: 10,
    dictationCount: 3,
    shadowingCount: 2,
    battleCount: 1,
    totalActivities: 16,
    xpEarned: 120,
  },
  {
    date: '2026-11-29',
    flashcardCount: 5,
    dictationCount: 1,
    shadowingCount: 0,
    battleCount: 0,
    totalActivities: 6,
    xpEarned: 45,
  },
];

describe('ProgressPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    progressApi.getProgressOverviewApi.mockResolvedValue({ success: true, data: mockOverview });
    progressApi.getSkillProgressApi.mockResolvedValue({ success: true, data: mockSkills });
    progressApi.getDailyStudyProgressApi.mockResolvedValue({ success: true, data: mockDaily });
  });

  describe.each(LANGS)('renders full content in "%s" locale', (lng) => {
    it('loads and displays overview KPIs, skill cards and daily chart', async () => {
      await useLang(lng);
      render(<ProgressPage onNavigate={vi.fn()} />);

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: tr('progress:header.title') })
        ).toBeInTheDocument();
      });

      expect(screen.getByText('145')).toBeInTheDocument();
      expect(screen.getByText('32')).toBeInTheDocument();
      expect(screen.getByText('210')).toBeInTheDocument();

      expect(screen.getByText(tr('progress:skills.flashcard.title'))).toBeInTheDocument();
      expect(screen.getByText(tr('progress:skills.dictation.title'))).toBeInTheDocument();
      expect(screen.getByText(tr('progress:skills.shadowing.title'))).toBeInTheDocument();
      expect(screen.getByText(tr('progress:daily.sectionTitle'))).toBeInTheDocument();
    });
  });

  it('displays error state and allows retry when API fails', async () => {
    await useLang('vi');
    progressApi.getProgressOverviewApi.mockRejectedValueOnce(new Error('Network error'));

    render(<ProgressPage onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(tr('common:loadError'))).toBeInTheDocument();
    });

    progressApi.getProgressOverviewApi.mockResolvedValueOnce({ success: true, data: mockOverview });
    fireEvent.click(screen.getByRole('button', { name: trRx('common:retry') }));

    await waitFor(() => {
      expect(screen.getByText('145')).toBeInTheDocument();
    });
  });

  it('refetches daily API on range change and updates tooltip by metric tab', async () => {
    await useLang('vi');
    render(<ProgressPage onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('165')).toBeInTheDocument(); // 120 + 45 XP
    });

    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.ranges.30') }));

    await waitFor(() => {
      expect(progressApi.getDailyStudyProgressApi).toHaveBeenCalledWith(30);
    });

    fireEvent.focus(screen.getByLabelText('29/11: 6'));
    let tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent(tr('progress:daily.breakdown.flashcard'));
    expect(tooltip).not.toHaveTextContent('+45');

    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.metrics.xp') }));
    const xpBar = screen.getByLabelText('29/11: 45');
    expect(xpBar).toBeInTheDocument();

    fireEvent.focus(xpBar);
    tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('+45');
    expect(tooltip).not.toHaveTextContent(tr('progress:daily.breakdown.flashcard'));
  });

  it('navigates to expected routes when skill CTA buttons are clicked', async () => {
    await useLang('vi');
    const onNavigate = vi.fn();
    render(<ProgressPage onNavigate={onNavigate} />);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: trRx('progress:skills.flashcard.reviewCta') })
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole('button', { name: trRx('progress:skills.flashcard.reviewCta') })
    );
    expect(onNavigate).toHaveBeenCalledWith('/review');

    fireEvent.click(
      screen.getByRole('button', { name: trRx('progress:skills.flashcard.decksCta') })
    );
    expect(onNavigate).toHaveBeenCalledWith('/decks');

    fireEvent.click(screen.getByRole('button', { name: trRx('progress:skills.dictation.cta') }));
    expect(onNavigate).toHaveBeenCalledWith('/lessons');
  });

  it('displays compact empty state when there is no activity in the period', async () => {
    await useLang('vi');
    progressApi.getDailyStudyProgressApi.mockResolvedValueOnce({
      success: true,
      data: [
        {
          date: '2026-11-29',
          flashcardCount: 0,
          dictationCount: 0,
          shadowingCount: 0,
          battleCount: 0,
          totalActivities: 0,
          xpEarned: 0,
        },
      ],
    });

    render(<ProgressPage onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(tr('progress:daily.empty'))).toBeInTheDocument();
    });
  });

  it('keeps selectedDays data without refetching 7 days when language changes', async () => {
    await useLang('vi');
    render(<ProgressPage onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(progressApi.getDailyStudyProgressApi).toHaveBeenCalledWith(7);
    });

    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.ranges.30') }));

    await waitFor(() => {
      expect(progressApi.getDailyStudyProgressApi).toHaveBeenCalledWith(30);
    });

    await useLang('en');

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: tr('progress:header.title') })
      ).toBeInTheDocument();
    });

    expect(progressApi.getDailyStudyProgressApi).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: tr('progress:daily.ranges.30') })).toHaveClass(
      'progress-daily-pill--active'
    );
  });

  it('keeps previous selectedDays and data when daily refetch fails', async () => {
    await useLang('vi');
    render(<ProgressPage onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: tr('progress:daily.ranges.7') })).toHaveClass(
        'progress-daily-pill--active'
      );
    });

    progressApi.getDailyStudyProgressApi.mockResolvedValueOnce({
      success: false,
      message: 'Failed to load',
    });

    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.ranges.30') }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load');
    });

    expect(screen.getByRole('button', { name: tr('progress:daily.ranges.7') })).toHaveClass(
      'progress-daily-pill--active'
    );
    expect(screen.getByRole('button', { name: tr('progress:daily.ranges.30') })).not.toHaveClass(
      'progress-daily-pill--active'
    );
    expect(screen.getByLabelText('29/11: 6')).toBeInTheDocument();
  });

  it('ignores stale daily response when a newer request supersedes it', async () => {
    await useLang('vi');

    const mock30Data = [
      {
        date: '2026-11-01',
        flashcardCount: 20,
        dictationCount: 5,
        shadowingCount: 3,
        battleCount: 2,
        totalActivities: 30,
        xpEarned: 200,
      },
    ];

    const mock14Data = [
      {
        date: '2026-11-20',
        flashcardCount: 8,
        dictationCount: 2,
        shadowingCount: 1,
        battleCount: 0,
        totalActivities: 11,
        xpEarned: 80,
      },
    ];

    render(<ProgressPage onNavigate={vi.fn()} />);

    // Chờ initial load xong (7d, dùng mock mặc định từ beforeEach)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: tr('progress:daily.ranges.7') })).toHaveClass(
        'progress-daily-pill--active'
      );
    });

    // Setup mock cho race condition sau khi initial load xong:
    // - request 1 (30d): trả về Promise treo — stale
    // - request 2 (14d): resolve ngay với mock14Data — winner
    let resolve30;
    let callCount = 0;
    progressApi.getDailyStudyProgressApi.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return new Promise((res) => {
          resolve30 = res;
        });
      }
      return Promise.resolve({ success: true, data: mock14Data });
    });

    // Click 30d → request 1 bị treo
    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.ranges.30') }));

    // Ngay lập tức click 14d → request 2 supersedes request 1
    fireEvent.click(screen.getByRole('button', { name: tr('progress:daily.ranges.14') }));

    // Chờ request 14d hoàn thành — selectedDays = 14
    await waitFor(() => {
      expect(screen.getByRole('button', { name: tr('progress:daily.ranges.14') })).toHaveClass(
        'progress-daily-pill--active'
      );
    });

    // Resolve request stale 30d sau cùng — không được ghi đè
    resolve30({ success: true, data: mock30Data });

    // Đợi một tick để đảm bảo stale response không có side-effect
    await waitFor(() => {
      expect(screen.getByRole('button', { name: tr('progress:daily.ranges.14') })).toHaveClass(
        'progress-daily-pill--active'
      );
    });

    // 30d không active
    expect(screen.queryByRole('button', { name: tr('progress:daily.ranges.30') })).not.toHaveClass(
      'progress-daily-pill--active'
    );

    // Bar của 01/11 (data 30d stale) không được render
    expect(screen.queryByLabelText(/01\/11/)).not.toBeInTheDocument();

    // Bar của 20/11 (data 14d winner) được render
    expect(screen.getByLabelText('20/11: 11')).toBeInTheDocument();
  });
});

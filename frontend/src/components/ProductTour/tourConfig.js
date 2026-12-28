export const INITIAL_ONBOARDING_VERSION = 'v1';

const ROUTE_TOURS = [
  {
    match: (path) => path === '/',
    tourKey: INITIAL_ONBOARDING_VERSION,
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.welcomeTitle'),
          description: t('tour.steps.welcomeDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="nav-features"]',
        popover: {
          title: t('tour.steps.featuresTitle'),
          description: t('tour.steps.featuresDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="nav-learning"]',
        popover: {
          title: t('tour.steps.learningTitle'),
          description: t('tour.steps.learningDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="nav-community"]',
        popover: {
          title: t('tour.steps.communityTitle'),
          description: t('tour.steps.communityDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="nav-pricing"]',
        popover: {
          title: t('tour.steps.pricingTitle'),
          description: t('tour.steps.pricingDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="nav-leaderboard"]',
        popover: {
          title: t('tour.steps.leaderboardTitle'),
          description: t('tour.steps.leaderboardDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="header-lang-btn"]',
        popover: {
          title: t('tour.steps.langBtnTitle'),
          description: t('tour.steps.langBtnDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="header-theme-btn"]',
        popover: {
          title: t('tour.steps.themeBtnTitle'),
          description: t('tour.steps.themeBtnDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="header-guide-btn"]',
        popover: {
          title: t('tour.steps.guideBtnTitle'),
          description: t('tour.steps.guideBtnDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="header-notifications-btn"]',
        popover: {
          title: t('tour.steps.notificationsBtnTitle'),
          description: t('tour.steps.notificationsBtnDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="header-user-menu-btn"]',
        popover: {
          title: t('tour.steps.userMenuBtnTitle'),
          description: t('tour.steps.userMenuBtnDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },
  {
    match: (path) => path === '/lessons',
    tourKey: 'lessons_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.lessonsTitle'),
          description: t('tour.steps.pages.lessonsDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.filter-section',
        popover: {
          title: t('tour.steps.pages.lessonsFilterTitle'),
          description: t('tour.steps.pages.lessonsFilterDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.lessons-grid > *:first-child',
        popover: {
          title: t('tour.steps.pages.lessonsGridTitle'),
          description: t('tour.steps.pages.lessonsGridDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },
  {
    match: (path) => path.startsWith('/lessons/dictation/'),
    tourKey: 'dictation_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.dictationTitle'),
          description: t('tour.steps.pages.dictationDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path.startsWith('/lessons/shadowing/'),
    tourKey: 'shadowing_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.shadowingTitle'),
          description: t('tour.steps.pages.shadowingDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/decks' || path.startsWith('/decks/'),
    tourKey: 'decks_v1',
    getSteps: (t) => {
      const tab = new URLSearchParams(window.location.search).get('tab');
      const filterTitleKey =
        tab === 'community-decks'
          ? 'tour.steps.pages.decksFilterCommunityTitle'
          : tab === 'my-decks'
            ? 'tour.steps.pages.decksFilterMyDecksTitle'
            : 'tour.steps.pages.decksFilterTitle';
      const filterDescKey =
        tab === 'community-decks'
          ? 'tour.steps.pages.decksFilterCommunityDesc'
          : tab === 'my-decks'
            ? 'tour.steps.pages.decksFilterMyDecksDesc'
            : 'tour.steps.pages.decksFilterDesc';

      return [
        {
          popover: {
            title: t('tour.steps.pages.decksTitle'),
            description: t('tour.steps.pages.decksDesc'),
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '.deck-tabs-section .tabs-container',
          popover: {
            title: t('tour.steps.pages.decksTabsTitle'),
            description: t('tour.steps.pages.decksTabsDesc'),
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '.filter-section',
          popover: {
            title: t(filterTitleKey),
            description: t(filterDescKey),
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '.vocabulary-grid > *:first-child',
          popover: {
            title: t('tour.steps.pages.decksGridTitle'),
            description: t('tour.steps.pages.decksGridDesc'),
            side: 'bottom',
            align: 'start',
          },
        },
      ];
    },
  },
  {
    match: (path) => path === '/review',
    tourKey: 'review_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.reviewTitle'),
          description: t('tour.steps.pages.reviewDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.flashcard-global-progress',
        popover: {
          title: t('tour.steps.pages.reviewProgressTitle'),
          description: t('tour.steps.pages.reviewProgressDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/flashcards',
    tourKey: 'flashcards_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.flashcardsTitle'),
          description: t('tour.steps.pages.flashcardsDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.flashcard-list-toolbar',
        popover: {
          title: t('tour.steps.pages.flashcardsToolbarTitle'),
          description: t('tour.steps.pages.flashcardsToolbarDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/speaking' || path.startsWith('/speaking/'),
    tourKey: 'speaking_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.speakingTitle'),
          description: t('tour.steps.pages.speakingDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.speaking-lobby-room-grid',
        popover: {
          title: t('tour.steps.pages.speakingRoomActionsTitle'),
          description: t('tour.steps.pages.speakingRoomActionsDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.speaking-lobby-filters',
        popover: {
          title: t('tour.steps.pages.speakingFiltersTitle'),
          description: t('tour.steps.pages.speakingFiltersDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.speaking-rooms-grid > *:first-child',
        popover: {
          title: t('tour.steps.pages.speakingPublicRoomsTitle'),
          description: t('tour.steps.pages.speakingPublicRoomsDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
    ],
  },
  {
    match: (path) => path === '/battle' || path.startsWith('/battle/'),
    tourKey: 'battle_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.battleTitle'),
          description: t('tour.steps.pages.battleDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="battle-random-section"]',
        popover: {
          title: t('tour.steps.pages.battleRandomTitle'),
          description: t('tour.steps.pages.battleRandomDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.battle-lobby-room-grid',
        popover: {
          title: t('tour.steps.pages.battlePrivateTitle'),
          description: t('tour.steps.pages.battlePrivateDesc'),
          side: 'top',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/community' || path.startsWith('/community/'),
    tourKey: 'community_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.communityTitle'),
          description: t('tour.steps.pages.communityDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.community-feed-page__create-post-btn',
        popover: {
          title: t('tour.steps.pages.communityCreateTitle'),
          description: t('tour.steps.pages.communityCreateDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '.filter-sidebar',
        popover: {
          title: t('tour.steps.pages.communityGroupsTitle'),
          description: t('tour.steps.pages.communityGroupsDesc'),
          side: 'right',
          align: 'start',
        },
      },
    ],
  },
  {
    match: (path) => path === '/premium' || path.startsWith('/premium/'),
    tourKey: 'premium_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.premiumTitle'),
          description: t('tour.steps.pages.premiumDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.premium-page__duration-selector',
        popover: {
          title: t('tour.steps.pages.premiumDurationTitle'),
          description: t('tour.steps.pages.premiumDurationDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/leaderboard',
    tourKey: 'leaderboard_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.leaderboardTitle'),
          description: t('tour.steps.pages.leaderboardDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.gamification-leaderboard__controls',
        popover: {
          title: t('tour.steps.pages.leaderboardHeaderTitle'),
          description: t('tour.steps.pages.leaderboardHeaderDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/progress',
    tourKey: 'progress_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.progressTitle'),
          description: t('tour.steps.pages.progressDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.progress-daily-card__controls',
        popover: {
          title: t('tour.steps.pages.progressDailyControlsTitle'),
          description: t('tour.steps.pages.progressDailyControlsDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
    ],
  },
  {
    match: (path) => path === '/gamification',
    tourKey: 'gamification_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.gamificationTitle'),
          description: t('tour.steps.pages.gamificationDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.gamification-page__tabs',
        popover: {
          title: t('tour.steps.pages.gamificationTabsTitle'),
          description: t('tour.steps.pages.gamificationTabsDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.gamification-overview__period-tabs',
        popover: {
          title: t('tour.steps.pages.gamificationRankPeriodTitle'),
          description: t('tour.steps.pages.gamificationRankPeriodDesc'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '.overview-calendar__header',
        popover: {
          title: t('tour.steps.pages.gamificationStreakCalendarTitle'),
          description: t('tour.steps.pages.gamificationStreakCalendarDesc'),
          side: 'top',
          align: 'center',
        },
      },
    ],
  },
  {
    match: (path) => path === '/profile',
    tourKey: 'profile_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.profileTitle'),
          description: t('tour.steps.pages.profileDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.my-profile-page .options-menu',
        popover: {
          title: t('tour.steps.pages.profileOptionsTitle'),
          description: t('tour.steps.pages.profileOptionsDesc'),
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '.my-profile-page .overview-calendar__header',
        popover: {
          title: t('tour.steps.pages.gamificationStreakCalendarTitle'),
          description: t('tour.steps.pages.gamificationStreakCalendarDesc'),
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '.profile-posts__create-post-btn',
        popover: {
          title: t('tour.steps.pages.profileCreatePostTitle'),
          description: t('tour.steps.pages.profileCreatePostDesc'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '.profile-posts .filter-sidebar',
        popover: {
          title: t('tour.steps.pages.profilePostFilterTitle'),
          description: t('tour.steps.pages.profilePostFilterDesc'),
          side: 'right',
          align: 'start',
        },
      },
    ],
  },
  {
    match: (path) => path.startsWith('/profile/'),
    tourKey: 'user_profile_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.userProfileTitle'),
          description: t('tour.steps.pages.userProfileDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '.user-profile-page .options-menu',
        popover: {
          title: t('tour.steps.pages.userProfileOptionsTitle'),
          description: t('tour.steps.pages.userProfileOptionsDesc'),
          side: 'left',
          align: 'start',
        },
      },
      {
        element: '.user-profile-page .overview-calendar__header',
        popover: {
          title: t('tour.steps.pages.gamificationStreakCalendarTitle'),
          description: t('tour.steps.pages.gamificationStreakCalendarDesc'),
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '.user-profile-page .profile-posts .filter-sidebar',
        popover: {
          title: t('tour.steps.pages.userProfilePostFilterTitle'),
          description: t('tour.steps.pages.userProfilePostFilterDesc'),
          side: 'right',
          align: 'start',
        },
      },
    ],
  },
  {
    match: (path) => path === '/reports',
    tourKey: 'reports_v1',
    getSteps: (t) => [
      {
        popover: {
          title: t('tour.steps.pages.reportsTitle'),
          description: t('tour.steps.pages.reportsDesc'),
          side: 'bottom',
          align: 'center',
        },
      },
    ],
  },
];

export function resolveRouteTour(currentPath) {
  return ROUTE_TOURS.find((route) => route.match(currentPath)) ?? null;
}

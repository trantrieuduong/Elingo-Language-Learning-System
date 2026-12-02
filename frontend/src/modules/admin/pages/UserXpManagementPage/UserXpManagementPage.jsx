import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable/DataTable';
import MetricCard from '../../components/MetricCard/MetricCard';
import AdminPagination from '../../components/AdminPagination/AdminPagination';
import AdminToast from '../../components/AdminToast/AdminToast';
import AdminFilterBar, {
  AdminFilterSearch,
  AdminFilterSelect,
} from '../../components/AdminFilterBar/AdminFilterBar';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminSkeletonCard,
} from '../../components/Feedback/AdminFeedback';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import {
  ActivityIcon,
  ArrowLeftIcon,
  AwardIcon,
  EditIcon,
  EyeIcon,
  LayersIcon,
  RefreshIcon,
  TrendingUpIcon,
  UsersIcon,
} from '../../components/icons/AdminIcons';
import { getUserById, searchUsers } from '../../services/adminUserApi';
import {
  adjustUserXp,
  getUserGamificationProfile,
  getUserXpEvents,
} from '../../services/adminGamificationApi';
import { EMPTY_PAGE_RESPONSE } from '../../utils/adminApiUtils';
import AdjustXpModal from './components/AdjustXpModal';
import styles from './UserXpManagementPage.module.css';

const XP_SOURCES = [
  'FLASHCARD_REVIEW',
  'SEGMENT_DICTATION',
  'SEGMENT_SHADOWING',
  'BATTLE_WIN',
  'BATTLE_LOSE',
  'DAILY_CHECKIN',
  'ADMIN_ADJUST',
];

const formatDateTime = (isoString, locale) => {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString);
  return parsed.toLocaleString(locale.startsWith('vi') ? 'vi-VN' : 'en-US');
};

const getDayDiff = (fromStr, toStr) => {
  const fromDate = new Date(fromStr);
  const toDate = new Date(toStr);
  return Math.round((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));
};

const USER_XP_LIST_SCHEMA = {
  userKeyword: { param: 'keyword', defaultValue: '' },
  userPage: { param: 'page', type: 'page', defaultValue: 1 },
};

const USER_XP_DETAIL_SCHEMA = {
  source: { defaultValue: '', allowedValues: ['', ...XP_SOURCES] },
  fromDate: { type: 'date', defaultValue: '' },
  toDate: { type: 'date', defaultValue: '', dateRangeFrom: 'fromDate' },
  sort: { defaultValue: 'createdAt,desc', allowedValues: ['createdAt,desc', 'createdAt,asc'] },
  eventPage: { param: 'page', type: 'page', defaultValue: 1 },
};

export default function UserXpManagementPage({ userId, onNavigate }) {
  const { t, i18n } = useTranslation('admin');
  const currentLang = i18n.language || 'vi';
  const hasSelectedUser = Boolean(userId);
  const [initialListQuery] = useState(() =>
    hasSelectedUser ? { userKeyword: '', userPage: 1 } : readAdminQueryParams(USER_XP_LIST_SCHEMA)
  );
  const [initialDetailQuery] = useState(() =>
    hasSelectedUser
      ? readAdminQueryParams(USER_XP_DETAIL_SCHEMA)
      : { source: '', fromDate: '', toDate: '', sort: 'createdAt,desc', eventPage: 1 }
  );

  // ---- User Selection State (when no userId is selected) ----
  const [userKeyword, setUserKeyword] = useState(initialListQuery.userKeyword);
  const debouncedUserKeyword = useDebouncedValue(userKeyword, 400);
  const [userPage, setUserPage] = useState(initialListQuery.userPage);
  const [userListData, setUserListData] = useState(EMPTY_PAGE_RESPONSE);
  const [userListLoading, setUserListLoading] = useState(false);
  const [userListError, setUserListError] = useState(null);

  // ---- Selected User Profile & XP Events State ----
  const [selectedUserInfo, setSelectedUserInfo] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  const [sourceFilter, setSourceFilter] = useState(initialDetailQuery.source);
  const [fromDate, setFromDate] = useState(initialDetailQuery.fromDate);
  const [toDate, setToDate] = useState(initialDetailQuery.toDate);
  const [sortOrder, setSortOrder] = useState(initialDetailQuery.sort);
  const [eventPage, setEventPage] = useState(initialDetailQuery.eventPage);
  const [eventsData, setEventsData] = useState(EMPTY_PAGE_RESPONSE);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState(null);

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  // ---- Load User Directory when no userId ----
  const loadUsers = useCallback(async () => {
    if (hasSelectedUser) return;
    try {
      setUserListLoading(true);
      setUserListError(null);
      const res = await searchUsers({
        keyword: debouncedUserKeyword,
        page: userPage,
        size: 20,
      });
      setUserListData(res);
    } catch (err) {
      setUserListError(err?.response?.data?.error?.message || t('feedback.errorDesc'));
    } finally {
      setUserListLoading(false);
    }
  }, [hasSelectedUser, debouncedUserKeyword, userPage, t]);

  useAdminQuerySync({
    schema: hasSelectedUser ? USER_XP_DETAIL_SCHEMA : USER_XP_LIST_SCHEMA,
    values: hasSelectedUser
      ? {
          source: sourceFilter,
          fromDate,
          toDate,
          sort: sortOrder,
          eventPage,
        }
      : {
          userKeyword: debouncedUserKeyword,
          userPage,
        },
    resetPage: hasSelectedUser ? setEventPage : setUserPage,
    resetDeps: hasSelectedUser
      ? [sourceFilter, fromDate, toDate, sortOrder]
      : [debouncedUserKeyword],
    onPopState: (next) => {
      if (hasSelectedUser) {
        setSourceFilter(next.source);
        setFromDate(next.fromDate);
        setToDate(next.toDate);
        setSortOrder(next.sort);
        setEventPage(next.eventPage);
      } else {
        setUserKeyword(next.userKeyword);
        setUserPage(next.userPage);
      }
    },
  });

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  // ---- Load User Gamification Profile ----
  const loadProfile = useCallback(async () => {
    if (!hasSelectedUser) return;
    try {
      setProfileLoading(true);
      setProfileError(null);
      const [gamificationProfile, userSummary] = await Promise.all([
        getUserGamificationProfile(userId),
        getUserById(userId).catch(() => null),
      ]);
      setProfile(gamificationProfile);
      setSelectedUserInfo(userSummary);
    } catch (err) {
      setProfileError(err?.response?.data?.error?.message || t('feedback.errorDesc'));
    } finally {
      setProfileLoading(false);
    }
  }, [hasSelectedUser, userId, t]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // ---- Validate XP Event Date Filter ----
  const dateFilterError = useMemo(() => {
    if (!fromDate || !toDate) return '';
    if (fromDate > toDate) {
      return t('userXp.history.invalidDateRange');
    }
    if (getDayDiff(fromDate, toDate) > 366) {
      return t('userXp.history.dateRangeTooLong');
    }
    return '';
  }, [fromDate, toDate, t]);

  // ---- Load XP Events ----
  const loadEvents = useCallback(async () => {
    if (!hasSelectedUser || dateFilterError) return;
    try {
      setEventsLoading(true);
      setEventsError(null);
      const res = await getUserXpEvents(userId, {
        source: sourceFilter,
        from: fromDate ? `${fromDate}T00:00:00` : '',
        to: toDate ? `${toDate}T23:59:59` : '',
        page: eventPage,
        size: 20,
        sort: sortOrder,
      });
      setEventsData(res);
    } catch (err) {
      setEventsError(err?.response?.data?.error?.message || t('feedback.errorDesc'));
    } finally {
      setEventsLoading(false);
    }
  }, [hasSelectedUser, userId, sourceFilter, fromDate, toDate, dateFilterError, eventPage, sortOrder, t]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleResetEventFilters = () => {
    setSourceFilter('');
    setFromDate('');
    setToDate('');
    setSortOrder('createdAt,desc');
    setEventPage(1);
  };

  const handleResetUserSearch = () => {
    setUserKeyword('');
    setUserPage(1);
  };

  const handleConfirmAdjustXp = async (payload) => {
    const result = await adjustUserXp(userId, payload);
    setIsAdjustModalOpen(false);
    const formattedAmount = result.adjustedAmount > 0 ? `+${result.adjustedAmount}` : `${result.adjustedAmount}`;
    showToast(
      t('userXp.toast.adjusted', {
        amount: formattedAmount,
        totalXp: result.totalXp,
        level: result.currentLevel,
      }),
    );
    await Promise.all([loadProfile(), loadEvents()]);
  };

  // ---- Columns: User Selection Table ----
  const userColumns = useMemo(
    () => [
      {
        key: 'id',
        dataIndex: 'id',
        title: t('userXp.userSelect.columns.id'),
        width: '80px',
        render: (val) => <span className={styles.monoId}>#{val}</span>,
      },
      {
        key: 'username',
        dataIndex: 'username',
        title: t('userXp.userSelect.columns.username'),
        render: (val, record) => (
          <div className={styles.userCell}>
            <span className={styles.userName}>{val}</span>
            {record.fullName && <span className={styles.userSub}>{record.fullName}</span>}
          </div>
        ),
      },
      {
        key: 'email',
        dataIndex: 'email',
        title: t('userXp.userSelect.columns.email'),
      },
      {
        key: 'role',
        dataIndex: 'role',
        title: t('userXp.userSelect.columns.role'),
        width: '110px',
        render: (val) => <span className={styles.rolePill}>{val}</span>,
      },
      {
        key: 'isActive',
        dataIndex: 'isActive',
        title: t('userXp.userSelect.columns.status'),
        width: '120px',
        render: (val) => (
          <span className={`${styles.statusBadge} ${val ? styles.badgeGreen : styles.badgeRed}`}>
            {val ? t('userXp.userSelect.statusActive') : t('userXp.userSelect.statusLocked')}
          </span>
        ),
      },
      {
        key: 'actions',
        title: t('userXp.userSelect.columns.actions'),
        align: 'right',
        width: '130px',
        render: (_, record) => (
          <button
            type="button"
            className={styles.viewXpBtn}
            onClick={() => onNavigate(`/admin/user-xp/${record.id}`)}
          >
            <EyeIcon size={14} />
            <span>{t('userXp.userSelect.viewXpBtn')}</span>
          </button>
        ),
      },
    ],
    [t, onNavigate],
  );

  // ---- Columns: XP Event History Table ----
  const xpEventColumns = useMemo(
    () => [
      {
        key: 'id',
        dataIndex: 'id',
        title: t('userXp.history.columns.id'),
        width: '90px',
        render: (val) => <span className={styles.monoId}>#{val}</span>,
      },
      {
        key: 'source',
        dataIndex: 'source',
        title: t('userXp.history.columns.source'),
        render: (val) => (
          <span
            className={`${styles.sourceBadge} ${
              val === 'ADMIN_ADJUST' ? styles.badgeAmber : styles.badgeBlue
            }`}
          >
            {t(`userXp.sources.${val}`, { defaultValue: val })}
          </span>
        ),
      },
      {
        key: 'amount',
        dataIndex: 'amount',
        title: t('userXp.history.columns.amount'),
        width: '140px',
        render: (val) => {
          const isPositive = val > 0;
          return (
            <span
              className={`${styles.amountBadge} ${
                isPositive ? styles.badgeGreen : styles.badgeRed
              }`}
            >
              {isPositive ? `+${val}` : val} XP
            </span>
          );
        },
      },
      {
        key: 'refId',
        dataIndex: 'refId',
        title: t('userXp.history.columns.refId'),
        width: '140px',
        render: (val) => (val ? <span className={styles.monoId}>#{val}</span> : '—'),
      },
      {
        key: 'createdAt',
        dataIndex: 'createdAt',
        title: t('userXp.history.columns.createdAt'),
        width: '200px',
        render: (val) => <span className={styles.timeText}>{formatDateTime(val, currentLang)}</span>,
      },
    ],
    [t, currentLang],
  );

  const sourceOptions = useMemo(
    () => [
      { value: '', label: t('userXp.history.allSources') },
      ...XP_SOURCES.map((src) => ({
        value: src,
        label: t(`userXp.sources.${src}`),
      })),
    ],
    [t],
  );

  const sortOptions = useMemo(
    () => [
      { value: 'createdAt,desc', label: t('userXp.history.sortNewest') },
      { value: 'createdAt,asc', label: t('userXp.history.sortOldest') },
    ],
    [t],
  );

  return (
    <div className={styles.page}>
      <AdminToast
        message={toastMessage}
        onClose={() => setToastMessage(null)}
        closeLabel={t('userXp.adjustModal.close')}
      />

      <div className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          {hasSelectedUser && (
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => onNavigate('/admin/user-xp')}
            >
              <ArrowLeftIcon size={15} />
              <span>{t('userXp.backToUserList')}</span>
            </button>
          )}
          <h1 className={styles.pageTitle}>
            <TrendingUpIcon size={24} className={styles.titleIcon} />
            <span>{t('userXp.title')}</span>
            {hasSelectedUser && (
              <span className={styles.targetUserTag}>
                {selectedUserInfo?.username
                  ? `${selectedUserInfo.username} (#${userId})`
                  : `#${userId}`}
              </span>
            )}
          </h1>
          <p className={styles.pageSubtitle}>
            {hasSelectedUser && selectedUserInfo?.email
              ? `${selectedUserInfo.email} — ${t('userXp.subtitle')}`
              : t('userXp.subtitle')}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => {
              if (hasSelectedUser) {
                void loadProfile();
                void loadEvents();
              } else {
                void loadUsers();
              }
            }}
            disabled={profileLoading || eventsLoading || userListLoading}
          >
            <RefreshIcon size={15} />
            <span>{t('userXp.refresh')}</span>
          </button>

          {hasSelectedUser && profile && (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setIsAdjustModalOpen(true)}
            >
              <EditIcon size={15} />
              <span>{t('userXp.adjustXpBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {!hasSelectedUser ? (
        <section className={styles.sectionBlock}>
          <div className={styles.sectionHeader}>
            <UsersIcon size={18} />
            <h2 className={styles.sectionTitle}>{t('userXp.userSelect.title')}</h2>
          </div>

          <AdminFilterBar
            showDateRange={false}
            showSort={false}
            resetLabel={t('userXp.userSelect.resetFilter')}
            onReset={handleResetUserSearch}
            loading={userListLoading}
          >
            <AdminFilterSearch
              value={userKeyword}
              onChange={setUserKeyword}
              placeholder={t('userXp.userSelect.searchPlaceholder')}
              label={t('userXp.userSelect.searchLabel')}
            />
          </AdminFilterBar>

          {userListError ? (
            <AdminErrorState message={userListError} onRetry={loadUsers} />
          ) : (
            <>
              <DataTable
                columns={userColumns}
                data={userListData.content}
                isLoading={userListLoading}
                emptyMessage={t('userXp.userSelect.emptyTitle')}
              />
              <AdminPagination
                page={userPage}
                totalPages={userListData.totalPages}
                totalElements={userListData.totalElements}
                isLast={Boolean(userListData.isLast ?? userListData.last)}
                onPageChange={setUserPage}
                unitLabel={t('userXp.userSelect.usersCountSuffix')}
                isLoading={userListLoading}
              />
            </>
          )}
        </section>
      ) : (
        <>
          {profileLoading ? (
            <div className={styles.metricsGrid}>
              <AdminSkeletonCard />
              <AdminSkeletonCard />
              <AdminSkeletonCard />
              <AdminSkeletonCard />
            </div>
          ) : profileError ? (
            <AdminErrorState message={profileError} onRetry={loadProfile} />
          ) : profile ? (
            <>
              <div className={styles.metricsGrid}>
                <MetricCard
                  title={t('userXp.metrics.totalXp')}
                  value={profile.totalXp.toLocaleString()}
                  subvalue={
                    profile.lastXpAt
                      ? t('userXp.metrics.lastXpAt', {
                          time: formatDateTime(profile.lastXpAt, currentLang),
                        })
                      : t('userXp.metrics.noXpYet')
                  }
                  icon={TrendingUpIcon}
                  variant="primary"
                />
                <MetricCard
                  title={t('userXp.metrics.level')}
                  value={`Lv. ${profile.levelNo}`}
                  subvalue={profile.levelTitle}
                  icon={LayersIcon}
                  variant="success"
                />
                <MetricCard
                  title={t('userXp.metrics.streak')}
                  value={t('userXp.metrics.daysUnit', { count: profile.currentStreak })}
                  subvalue={t('userXp.metrics.longestStreak', { days: profile.longestStreak })}
                  icon={ActivityIcon}
                  variant="warning"
                />
                <MetricCard
                  title={t('userXp.metrics.badges')}
                  value={profile.earnedBadgesCount}
                  icon={AwardIcon}
                  variant="default"
                />
              </div>

              <section className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <AwardIcon size={18} />
                  <h2 className={styles.sectionTitle}>
                    {t('userXp.earnedBadges.title', { count: profile.earnedBadgesCount })}
                  </h2>
                </div>
                {profile.earnedBadges && profile.earnedBadges.length > 0 ? (
                  <div className={styles.badgesGrid}>
                    {profile.earnedBadges.map((badge) => (
                      <div key={badge.id} className={styles.badgeItem}>
                        <div className={styles.badgeMeta}>
                          <span className={styles.badgeName}>{badge.name}</span>
                          <span className={styles.badgeCode}>{badge.code}</span>
                        </div>
                        <span className={styles.badgeEarnedAt}>
                          {formatDateTime(badge.earnedAt, currentLang)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <AdminEmptyState
                    title={t('userXp.earnedBadges.emptyTitle')}
                    description={t('userXp.earnedBadges.emptyDesc')}
                    icon={AwardIcon}
                  />
                )}
              </section>

              <section className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <ActivityIcon size={18} />
                  <h2 className={styles.sectionTitle}>{t('userXp.history.title')}</h2>
                </div>

                <AdminFilterBar
                  showDateRange
                  fromLabel={t('userXp.history.fromLabel')}
                  fromValue={fromDate}
                  onFromChange={(val) => {
                    setFromDate(val);
                    setEventPage(1);
                  }}
                  toLabel={t('userXp.history.toLabel')}
                  toValue={toDate}
                  onToChange={(val) => {
                    setToDate(val);
                    setEventPage(1);
                  }}
                  showSort
                  sortLabel={t('userXp.history.sortLabel')}
                  sortValue={sortOrder}
                  onSortChange={(val) => {
                    setSortOrder(val);
                    setEventPage(1);
                  }}
                  sortOptions={sortOptions}
                  resetLabel={t('userXp.history.resetFilter')}
                  filterError={dateFilterError}
                  errorVariant="banner"
                  onReset={handleResetEventFilters}
                  loading={eventsLoading}
                >
                  <AdminFilterSelect
                    value={sourceFilter}
                    onChange={(val) => {
                      setSourceFilter(val);
                      setEventPage(1);
                    }}
                    ariaLabel={t('userXp.history.sourceLabel')}
                    label={t('userXp.history.sourceLabel')}
                    options={sourceOptions}
                  />
                </AdminFilterBar>

                {eventsError ? (
                  <AdminErrorState message={eventsError} onRetry={loadEvents} />
                ) : (
                  <>
                    <DataTable
                      columns={xpEventColumns}
                      data={eventsData.content}
                      isLoading={eventsLoading}
                      emptyMessage={t('userXp.history.emptyMessage')}
                    />
                    <AdminPagination
                      page={eventPage}
                      totalPages={eventsData.totalPages}
                      totalElements={eventsData.totalElements}
                      isLast={Boolean(eventsData.isLast ?? eventsData.last)}
                      onPageChange={setEventPage}
                      unitLabel={t('userXp.history.eventsCountSuffix')}
                      isLoading={eventsLoading}
                    />
                  </>
                )}
              </section>

              <AdjustXpModal
                isOpen={isAdjustModalOpen}
                userId={userId}
                username={selectedUserInfo?.username}
                currentXp={profile.totalXp}
                onClose={() => setIsAdjustModalOpen(false)}
                onConfirm={handleConfirmAdjustXp}
              />
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

UserXpManagementPage.propTypes = {
  userId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onNavigate: PropTypes.func.isRequired,
};

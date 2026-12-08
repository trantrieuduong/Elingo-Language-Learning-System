import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable/DataTable';
import AdminPagination from '../../../components/AdminPagination/AdminPagination';
import AdminFilterBar, { AdminFilterSearch } from '../../../components/AdminFilterBar/AdminFilterBar';
import { AdminErrorState } from '../../../components/Feedback/AdminFeedback';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../../hooks/useAdminQuerySync';
import {
  EyeIcon,
  RefreshIcon,
  TrendingUpIcon,
  UsersIcon,
} from '../../../components/icons/AdminIcons';
import { searchUsers } from '../../../services/adminUserApi';
import { EMPTY_PAGE_RESPONSE } from '../../../utils/adminApiUtils';
import { getAdminErrorMessage } from '../../../utils/adminError';
import styles from '../UserXpManagementPage.module.css';

const USER_XP_LIST_SCHEMA = {
  userKeyword: { param: 'keyword', defaultValue: '' },
  userPage: { param: 'page', type: 'page', defaultValue: 1 },
};

export default function UserXpDirectoryView({ onNavigate }) {
  const { t } = useTranslation('admin');
  const [initialListQuery] = useState(() => readAdminQueryParams(USER_XP_LIST_SCHEMA));

  const [userKeyword, setUserKeyword] = useState(initialListQuery.userKeyword);
  const debouncedUserKeyword = useDebouncedValue(userKeyword, 400);
  const [userPage, setUserPage] = useState(initialListQuery.userPage);
  const [userListData, setUserListData] = useState(EMPTY_PAGE_RESPONSE);
  const [userListLoading, setUserListLoading] = useState(false);
  const [userListError, setUserListError] = useState(null);

  const loadUsers = useCallback(async () => {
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
      setUserListError(getAdminErrorMessage(err, t('feedback.errorDesc')));
    } finally {
      setUserListLoading(false);
    }
  }, [debouncedUserKeyword, userPage, t]);

  useAdminQuerySync({
    schema: USER_XP_LIST_SCHEMA,
    values: {
      userKeyword: debouncedUserKeyword,
      userPage,
    },
    resetPage: setUserPage,
    resetDeps: [debouncedUserKeyword],
    onPopState: (next) => {
      setUserKeyword(next.userKeyword);
      setUserPage(next.userPage);
    },
  });

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleResetUserSearch = () => {
    setUserKeyword('');
    setUserPage(1);
  };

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

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          <h1 className={styles.pageTitle}>
            <TrendingUpIcon size={24} className={styles.titleIcon} />
            <span>{t('userXp.title')}</span>
          </h1>
          <p className={styles.pageSubtitle}>{t('userXp.subtitle')}</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => {
              void loadUsers();
            }}
            disabled={userListLoading}
          >
            <RefreshIcon size={15} />
            <span>{t('userXp.refresh')}</span>
          </button>
        </div>
      </div>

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
    </div>
  );
}

UserXpDirectoryView.propTypes = {
  onNavigate: PropTypes.func.isRequired,
};

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../../context/AuthContext';
import DataTable from '../../components/DataTable/DataTable';
import { AdminErrorState } from '../../components/Feedback/AdminFeedback';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import {
  UsersIcon,
  RefreshIcon,
  EyeIcon,
  LockIcon,
  UnlockIcon,
  CheckCircleIcon,
  XCircleIcon,
  KeyIcon,
} from '../../components/icons/AdminIcons';
import { searchUsers } from '../../services/adminUserApi';
import AdminPagination from '../../components/AdminPagination/AdminPagination';
import AdminToast from '../../components/AdminToast/AdminToast';
import UserFilterBar from './components/UserFilterBar';
import UserDetailModal from './components/UserDetailModal';
import LockUserModal from './components/LockUserModal';
import UnlockUserModal from './components/UnlockUserModal';
import ResetUserPasswordModal from './components/ResetUserPasswordModal';
import { getAdminErrorMessage } from '../../utils/adminError';
import styles from './UserManagementPage.module.css';

const USER_QUERY_SCHEMA = {
  keyword: { defaultValue: '' },
  role: { defaultValue: '', allowedValues: ['', 'USER', 'ADMIN'] },
  isVerified: { defaultValue: '', allowedValues: ['', 'true', 'false'] },
  isActive: { defaultValue: '', allowedValues: ['', 'true', 'false'] },
  createdFrom: { type: 'date', defaultValue: '' },
  createdTo: { type: 'date', defaultValue: '', dateRangeFrom: 'createdFrom' },
  page: { type: 'page', defaultValue: 1 },
};

export default function UserManagementPage({ onNavigate: _onNavigate }) {
  const { t } = useTranslation('admin');
  const { user: currentAdmin } = useAuth();
  const [initialQuery] = useState(() => readAdminQueryParams(USER_QUERY_SCHEMA));

  // Filter state
  const [keyword, setKeyword] = useState(initialQuery.keyword);
  const debouncedKeyword = useDebouncedValue(keyword, 400);
  const [role, setRole] = useState(initialQuery.role);
  const [isVerified, setIsVerified] = useState(initialQuery.isVerified);
  const [isActive, setIsActive] = useState(initialQuery.isActive);
  const [createdFrom, setCreatedFrom] = useState(initialQuery.createdFrom);
  const [createdTo, setCreatedTo] = useState(initialQuery.createdTo);

  // Pagination state (1-indexed)
  const [page, setPage] = useState(initialQuery.page);
  const pageSize = 20;

  // Data & loading state
  const [userData, setUserData] = useState({
    content: [],
    page: 1,
    size: 20,
    totalElements: 0,
    totalPages: 1,
    isLast: true,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Success Feedback Toast
  const [toastMessage, setToastMessage] = useState(null);

  // Modals state
  const [detailModal, setDetailModal] = useState({ isOpen: false, user: null });
  const [lockModal, setLockModal] = useState({ isOpen: false, user: null });
  const [unlockModal, setUnlockModal] = useState({ isOpen: false, user: null });
  const [resetPasswordModal, setResetPasswordModal] = useState({ isOpen: false, user: null });

  // Load users callback
  const loadUsers = useCallback(
    async (isManualRefresh = false) => {
      if (createdFrom && createdTo && createdFrom > createdTo) {
        return;
      }

      try {
        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const params = {
          page,
          size: pageSize,
          sort: 'createdAt,desc',
        };

        if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
        if (role) params.role = role;
        if (isVerified !== '') params.isVerified = isVerified === 'true';
        if (isActive !== '') params.isActive = isActive === 'true';
        if (createdFrom) params.createdFrom = createdFrom;
        if (createdTo) params.createdTo = createdTo;

        const res = await searchUsers(params);
        setUserData(
          res || {
            content: [],
            page: 1,
            size: pageSize,
            totalElements: 0,
            totalPages: 1,
            isLast: true,
          }
        );
      } catch (err) {
        setError(getAdminErrorMessage(err, t('feedback.errorDesc')));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, pageSize, debouncedKeyword, role, isVerified, isActive, createdFrom, createdTo, t]
  );

  useAdminQuerySync({
    schema: USER_QUERY_SCHEMA,
    values: {
      keyword: debouncedKeyword,
      role,
      isVerified,
      isActive,
      createdFrom,
      createdTo,
      page,
    },
    resetPage: setPage,
    resetDeps: [debouncedKeyword, role, isVerified, isActive, createdFrom, createdTo],
    onPopState: (next) => {
      setKeyword(next.keyword);
      setRole(next.role);
      setIsVerified(next.isVerified);
      setIsActive(next.isActive);
      setCreatedFrom(next.createdFrom);
      setCreatedTo(next.createdTo);
      setPage(next.page);
    },
  });

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  // Handle Filter Reset
  const handleResetFilter = () => {
    setKeyword('');
    setRole('');
    setIsVerified('');
    setIsActive('');
    setCreatedFrom('');
    setCreatedTo('');
    setPage(1);
  };

  // Helper check if target user can be modified by current administrator
  const canModifyUser = useCallback(
    (target) => {
      if (!target) return false;
      if (currentAdmin?.id && target.id === currentAdmin.id) return false;
      if (target.role === 'ADMIN') return false;
      return true;
    },
    [currentAdmin]
  );

  // Success handler for Lock
  const handleLockSuccess = (updatedUser) => {
    setUserData((prev) => ({
      ...prev,
      content: prev.content.map((item) =>
        item.id === updatedUser.id ? { ...item, ...updatedUser } : item
      ),
    }));
    setLockModal({ isOpen: false, user: null });
    setToastMessage(t('users.lockModal.success'));
  };

  // Success handler for Unlock
  const handleUnlockSuccess = (updatedUser) => {
    setUserData((prev) => ({
      ...prev,
      content: prev.content.map((item) =>
        item.id === updatedUser.id ? { ...item, ...updatedUser } : item
      ),
    }));
    setUnlockModal({ isOpen: false, user: null });
    setToastMessage(t('users.unlockModal.success'));
  };

  // Success handler for Reset Password
  const handleResetPasswordSuccess = (updatedUser) => {
    setUserData((prev) => ({
      ...prev,
      content: prev.content.map((item) =>
        item.id === updatedUser.id ? { ...item, ...updatedUser } : item
      ),
    }));
    setResetPasswordModal({ isOpen: false, user: null });
    setToastMessage(t('users.resetPasswordModal.success'));
  };

  // Define Table Columns
  const columns = useMemo(
    () => [
      {
        key: 'user',
        title: t('users.columns.user'),
        width: '22%',
        render: (_val, record) => {
          const initials = (record.fullName || record.username || 'U')
            .charAt(0)
            .toUpperCase();
          return (
            <div className={styles.userCell}>
              <div className={styles.avatarBox}>
                {record.avatarUrl ? (
                  <img
                    src={record.avatarUrl}
                    alt={record.fullName || record.username}
                    className={styles.avatarImg}
                  />
                ) : (
                  <span className={styles.avatarText}>{initials}</span>
                )}
              </div>
              <div className={styles.userInfo}>
                <div className={styles.nameLine}>
                  <span className={styles.fullName}>{record.fullName || '—'}</span>
                  <span className={styles.userIdBadge}>#{record.id}</span>
                </div>
                <span className={styles.username}>@{record.username}</span>
              </div>
            </div>
          );
        },
      },
      {
        key: 'email',
        title: t('users.columns.email'),
        dataIndex: 'email',
        width: '18%',
        render: (val) => <span className={styles.emailText}>{val || '—'}</span>,
      },
      {
        key: 'role',
        title: t('users.columns.role'),
        dataIndex: 'role',
        width: '9%',
        render: (val) => (
          <span
            className={`${styles.badge} ${
              val === 'ADMIN' ? styles.badgeAdmin : styles.badgeUser
            }`}
          >
            {val}
          </span>
        ),
      },
      {
        key: 'isVerified',
        title: t('users.columns.verified'),
        dataIndex: 'isVerified',
        width: '10%',
        render: (val) => (
          <span
            className={`${styles.badge} ${
              val ? styles.badgeVerified : styles.badgeUnverified
            }`}
          >
            {val ? t('users.badges.verified') : t('users.badges.unverified')}
          </span>
        ),
      },
      {
        key: 'isActive',
        title: t('users.columns.status'),
        dataIndex: 'isActive',
        width: '11%',
        render: (val) => (
          <span
            className={`${styles.badge} ${
              val ? styles.badgeActive : styles.badgeLocked
            }`}
          >
            {val ? (
              <>
                <CheckCircleIcon size={12} />
                {t('users.badges.active')}
              </>
            ) : (
              <>
                <XCircleIcon size={12} />
                {t('users.badges.locked')}
              </>
            )}
          </span>
        ),
      },
      {
        key: 'createdAt',
        title: t('users.columns.createdAt'),
        dataIndex: 'createdAt',
        width: '12%',
        render: (val) => {
          if (!val) return '—';
          return (
            <span className={styles.dateCell} title={val.replace('T', ' ')}>
              {val.substring(0, 10)}
            </span>
          );
        },
      },
      {
        key: 'authMethod',
        title: t('users.columns.authMethod'),
        width: '9%',
        render: (_val, record) => (
          <div className={styles.authTags}>
            {record.hasPassword && (
              <span className={styles.authPill} title={t('users.badges.hasPassword')}>
                <KeyIcon size={12} />
              </span>
            )}
            {record.linkedGoogle && (
              <span className={styles.authPill} title={t('users.badges.googleLinked')}>
                G
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'actions',
        title: t('users.columns.actions'),
        width: '8%',
        align: 'right',
        render: (_val, record) => {
          const canModify = canModifyUser(record);
          const tooltipText = !canModify
            ? currentAdmin?.id === record.id
              ? t('users.actions.cannotModifySelfTooltip')
              : t('users.actions.cannotModifyAdminTooltip')
            : '';

          return (
            <div className={styles.actionsCell}>
              {/* Detail button */}
              <button
                type="button"
                className={styles.actionBtn}
                title={t('users.actions.viewDetail')}
                onClick={() => setDetailModal({ isOpen: true, user: record })}
                aria-label={t('users.actions.viewDetail')}
              >
                <EyeIcon size={16} />
              </button>

              {/* Reset password button */}
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.resetPasswordBtn} ${
                  !canModify || !record.isActive ? styles.disabledBtn : ''
                }`}
                title={
                  tooltipText ||
                  (!record.isActive
                    ? t('users.actions.cannotResetInactiveTooltip')
                    : t('users.actions.resetPassword'))
                }
                disabled={!canModify || !record.isActive}
                onClick={() => {
                  if (canModify && record.isActive) {
                    setResetPasswordModal({ isOpen: true, user: record });
                  }
                }}
                aria-label={t('users.actions.resetPassword')}
              >
                <KeyIcon size={16} />
              </button>

              {/* Lock / Unlock button */}
              {record.isActive ? (
                <button
                  type="button"
                  className={`${styles.actionBtn} ${styles.lockBtn} ${
                    !canModify ? styles.disabledBtn : ''
                  }`}
                  title={tooltipText || t('users.actions.lock')}
                  disabled={!canModify}
                  onClick={() => {
                    if (canModify) setLockModal({ isOpen: true, user: record });
                  }}
                  aria-label={t('users.actions.lock')}
                >
                  <LockIcon size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className={`${styles.actionBtn} ${styles.unlockBtn} ${
                    !canModify ? styles.disabledBtn : ''
                  }`}
                  title={tooltipText || t('users.actions.unlock')}
                  disabled={!canModify}
                  onClick={() => {
                    if (canModify) setUnlockModal({ isOpen: true, user: record });
                  }}
                  aria-label={t('users.actions.unlock')}
                >
                  <UnlockIcon size={16} />
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [t, canModifyUser, currentAdmin]
  );

  return (
    <div className={styles.pageContainer}>
      <AdminToast message={toastMessage} onClose={() => setToastMessage(null)} />

      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <UsersIcon size={24} className={styles.headerIcon} />
            <h1 className={styles.title}>{t('users.title')}</h1>
          </div>
          <p className={styles.subtitle}>{t('users.subtitle')}</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => loadUsers(true)}
            disabled={loading || refreshing}
            title={t('common.refresh')}
          >
            <RefreshIcon
              size={16}
              className={`${styles.refreshIcon} ${refreshing ? styles.spinning : ''}`}
            />
            <span>{t('common.refresh')}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <UserFilterBar
        keyword={keyword}
        onKeywordChange={setKeyword}
        role={role}
        onRoleChange={setRole}
        isVerified={isVerified}
        onVerifiedChange={setIsVerified}
        isActive={isActive}
        onActiveChange={setIsActive}
        createdFrom={createdFrom}
        onCreatedFromChange={setCreatedFrom}
        createdTo={createdTo}
        onCreatedToChange={setCreatedTo}
        onReset={handleResetFilter}
        loading={loading || refreshing}
      />

      {/* Error state */}
      {error && (
        <AdminErrorState
          title={t('feedback.errorTitle')}
          description={error}
          onRetry={() => loadUsers(false)}
        />
      )}

      {/* Table & Pagination */}
      {!error && (
        <div className={styles.tableCard}>
          <DataTable
            borderless
            columns={columns}
            data={userData.content}
            isLoading={loading}
            emptyMessage={t('feedback.emptyList')}
            keyField="id"
          />

          {/* Admin Pagination component with total user count */}
          <AdminPagination
            page={page}
            totalPages={userData.totalPages}
            totalElements={userData.totalElements}
            isLast={Boolean(userData.isLast ?? userData.last)}
            onPageChange={setPage}
            unitLabel={t('users.usersCountSuffix')}
            isLoading={loading}
          />
        </div>
      )}

      {/* Detail Modal */}
      {detailModal.isOpen && (
        <UserDetailModal
          user={detailModal.user}
          onClose={() => setDetailModal({ isOpen: false, user: null })}
          onOpenLock={(u) => setLockModal({ isOpen: true, user: u })}
          onOpenUnlock={(u) => setUnlockModal({ isOpen: true, user: u })}
          onOpenResetPassword={(u) => setResetPasswordModal({ isOpen: true, user: u })}
          canModify={canModifyUser(detailModal.user)}
        />
      )}

      {/* Lock User Modal */}
      {lockModal.isOpen && (
        <LockUserModal
          user={lockModal.user}
          onClose={() => setLockModal({ isOpen: false, user: null })}
          onSuccess={handleLockSuccess}
        />
      )}

      {/* Unlock User Modal */}
      {unlockModal.isOpen && (
        <UnlockUserModal
          user={unlockModal.user}
          onClose={() => setUnlockModal({ isOpen: false, user: null })}
          onSuccess={handleUnlockSuccess}
        />
      )}

      {/* Reset User Password Modal */}
      {resetPasswordModal.isOpen && (
        <ResetUserPasswordModal
          user={resetPasswordModal.user}
          onClose={() => setResetPasswordModal({ isOpen: false, user: null })}
          onSuccess={handleResetPasswordSuccess}
        />
      )}
    </div>
  );
}

UserManagementPage.propTypes = {
  onNavigate: PropTypes.func,
};

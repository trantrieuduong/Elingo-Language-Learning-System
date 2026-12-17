import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable/DataTable';
import AdminPagination from '../../components/AdminPagination/AdminPagination';
import { AdminErrorState } from '../../components/Feedback/AdminFeedback';
import AdminToast from '../../components/AdminToast/AdminToast';
import AdminFilterBar, {
  AdminFilterSearch,
  AdminFilterSelect,
} from '../../components/AdminFilterBar/AdminFilterBar';
import {
  EditIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
} from '../../components/icons/AdminIcons';
import { searchPostGroups } from '../../services/adminCommunityApi';
import { getAdminErrorMessage } from '../../utils/adminError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import PostGroupFormModal from './components/PostGroupFormModal';
import PostGroupDeleteModal from './components/PostGroupDeleteModal';
import styles from './PostGroupManagementPage.module.css';

const formatDateTime = (isoString, locale) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const POST_GROUP_QUERY_SCHEMA = {
  keyword: { defaultValue: '' },
  sort: {
    defaultValue: 'createdAt,desc',
    allowedValues: ['createdAt,desc', 'createdAt,asc', 'groupName,asc', 'id,desc'],
  },
  page: { type: 'page', defaultValue: 1 },
};

export default function PostGroupManagementPage() {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
  const [initialQuery] = useState(() => readAdminQueryParams(POST_GROUP_QUERY_SCHEMA));

  const [keyword, setKeyword] = useState(initialQuery.keyword);
  const debouncedKeyword = useDebouncedValue(keyword, 400);
  const [sort, setSort] = useState(initialQuery.sort);

  const [page, setPage] = useState(initialQuery.page);
  const pageSize = 20;

  const [groupData, setGroupData] = useState({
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
  const [toastMessage, setToastMessage] = useState(null);

  const [formModal, setFormModal] = useState({ isOpen: false, mode: 'create', group: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, group: null });

  const fetchGroups = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await searchPostGroups({
        keyword: debouncedKeyword,
        sort,
        page,
        size: pageSize,
      });
      setGroupData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedKeyword, sort, page]);

  useAdminQuerySync({
    schema: POST_GROUP_QUERY_SCHEMA,
    values: {
      keyword: debouncedKeyword,
      sort,
      page,
    },
    resetPage: setPage,
    resetDeps: [debouncedKeyword, sort],
    onPopState: (next) => {
      setKeyword(next.keyword);
      setSort(next.sort);
      setPage(next.page);
    },
  });

  useEffect(() => {
    void fetchGroups();
  }, [fetchGroups]);

  const handleResetFilters = () => {
    setKeyword('');
    setSort('createdAt,desc');
    setPage(1);
  };

  const handleFormSuccess = (mode) => {
    setFormModal({ isOpen: false, mode: 'create', group: null });
    setToastMessage(
      mode === 'edit' ? t('postGroups.toast.updated') : t('postGroups.toast.created')
    );
    void fetchGroups(true);
  };

  const handleDeleteSuccess = () => {
    setDeleteModal({ isOpen: false, group: null });
    setToastMessage(t('postGroups.toast.deleted'));
    void fetchGroups(true);
  };

  const columns = useMemo(() => [
    {
      key: 'id',
      dataIndex: 'id',
      title: 'ID',
      width: '70px',
      render: (val) => `#${val}`,
    },
    {
      key: 'groupName',
      dataIndex: 'groupName',
      title: t('postGroups.columns.name'),
      render: (val) => <span className={styles.groupNameText}>{val}</span>,
    },
    {
      key: 'description',
      dataIndex: 'description',
      title: t('postGroups.columns.description'),
      render: (val) => (
        <div className={styles.descCell} title={val || ''}>
          {val || '—'}
        </div>
      ),
    },
    {
      key: 'postCount',
      dataIndex: 'postCount',
      title: t('postGroups.columns.postCount'),
      render: (val) => (
        <span className={`${styles.badge} ${(val || 0) > 0 ? styles.badgeBlue : styles.badgeMuted}`}>
          {val ?? 0}
        </span>
      ),
    },
    {
      key: 'createdAt',
      dataIndex: 'createdAt',
      title: t('postGroups.columns.createdAt'),
      render: (val) => formatDateTime(val, locale),
    },
    {
      key: 'updatedAt',
      dataIndex: 'updatedAt',
      title: t('postGroups.columns.updatedAt'),
      render: (val) => formatDateTime(val, locale),
    },
    {
      key: 'actions',
      title: t('postGroups.columns.actions'),
      align: 'right',
      render: (_, record) => (
        <div className={styles.actionGroup}>
          <button
            type="button"
            className={styles.iconBtn}
            title={t('postGroups.actions.edit')}
            aria-label={t('postGroups.actions.edit')}
            onClick={() => setFormModal({ isOpen: true, mode: 'edit', group: record })}
          >
            <EditIcon size={15} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
            title={t('postGroups.actions.delete')}
            aria-label={t('postGroups.actions.delete')}
            onClick={() => setDeleteModal({ isOpen: true, group: record })}
          >
            <TrashIcon size={15} />
          </button>
        </div>
      ),
    },
  ], [t, locale]);

  return (
    <div className={styles.pageContainer}>
      <AdminToast
        message={toastMessage}
        duration={3500}
        onClose={() => setToastMessage(null)}
        closeLabel={t('postGroups.form.cancel')}
      />

      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <LayersIcon size={22} className={styles.headerIcon} />
            <h1 className={styles.title}>{t('postGroups.title')}</h1>
          </div>
          <p className={styles.subtitle}>{t('postGroups.subtitle')}</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setFormModal({ isOpen: true, mode: 'create', group: null })}
          >
            <PlusIcon size={15} />
            <span>{t('postGroups.createBtn')}</span>
          </button>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => fetchGroups(true)}
            disabled={refreshing || loading}
          >
            <RefreshIcon size={15} className={refreshing ? styles.spinning : ''} />
            <span>{t('postGroups.refresh')}</span>
          </button>
        </div>
      </div>

      <AdminFilterBar
        showDateRange={false}
        showSort={false}
        resetLabel={t('common.clearFilters')}
        onReset={handleResetFilters}
        loading={loading || refreshing}
      >
        <AdminFilterSearch
          label={t('postGroups.filter.keywordPlaceholder')}
          value={keyword}
          onChange={setKeyword}
          placeholder={t('postGroups.filter.keywordPlaceholder')}
        />
        <AdminFilterSelect
          label={t('postGroups.filter.sortLabel')}
          value={sort}
          onChange={setSort}
          ariaLabel={t('postGroups.filter.sortLabel')}
          options={[
            { value: 'createdAt,desc', label: t('postGroups.filter.sortCreatedDesc') },
            { value: 'createdAt,asc', label: t('postGroups.filter.sortCreatedAsc') },
            { value: 'groupName,asc', label: t('postGroups.filter.sortNameAsc') },
            { value: 'id,desc', label: t('postGroups.filter.sortIdDesc') },
          ]}
        />
      </AdminFilterBar>

      {error ? (
        <AdminErrorState
          message={getAdminErrorMessage(error, t('feedback.errorDesc'))}
          onRetry={() => fetchGroups()}
        />
      ) : (
        <div className={styles.tableSection}>
          <DataTable
            columns={columns}
            data={groupData.content}
            isLoading={loading}
            emptyMessage={t('postGroups.emptyList')}
          />
          <AdminPagination
            page={page}
            totalPages={groupData.totalPages}
            totalElements={groupData.totalElements}
            isLast={Boolean(groupData.isLast ?? groupData.last)}
            onPageChange={setPage}
            unitLabel={t('postGroups.groupsCountSuffix')}
            isLoading={loading}
          />
        </div>
      )}

      <PostGroupFormModal
        isOpen={formModal.isOpen}
        mode={formModal.mode}
        group={formModal.group}
        onClose={() => setFormModal({ isOpen: false, mode: 'create', group: null })}
        onSuccess={handleFormSuccess}
      />

      <PostGroupDeleteModal
        isOpen={deleteModal.isOpen}
        group={deleteModal.group}
        onClose={() => setDeleteModal({ isOpen: false, group: null })}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}

PostGroupManagementPage.propTypes = {
  onNavigate: PropTypes.func,
};

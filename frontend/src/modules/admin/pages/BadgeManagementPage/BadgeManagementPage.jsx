import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable/DataTable';
import AdminFilterBar, {
  AdminFilterSearch,
  AdminFilterSelect,
} from '../../components/AdminFilterBar/AdminFilterBar';
import { AdminErrorState } from '../../components/Feedback/AdminFeedback';
import AdminToast from '../../components/AdminToast/AdminToast';
import {
  AwardIcon,
  RefreshIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
} from '../../components/icons/AdminIcons';
import {
  getAllBadges,
  getBadgeConditionTypes,
} from '../../services/adminGamificationApi';
import { getAdminErrorMessage } from '../../utils/adminError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import BadgeFormModal from './components/BadgeFormModal';
import BadgeDeleteModal from './components/BadgeDeleteModal';
import styles from './BadgeManagementPage.module.css';

const formatDateTime = (isoString, locale = 'vi-VN') => {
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

const BADGE_QUERY_SCHEMA = {
  condition: { defaultValue: '' },
  q: { defaultValue: '' },
};

export default function BadgeManagementPage({ onNavigate: _onNavigate }) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
  const [initialQuery] = useState(() => readAdminQueryParams(BADGE_QUERY_SCHEMA));

  const [badges, setBadges] = useState([]);
  const [conditionTypes, setConditionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [conditionFilter, setConditionFilter] = useState(initialQuery.condition);
  const [searchTerm, setSearchTerm] = useState(initialQuery.q);
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 400);

  useAdminQuerySync({
    schema: BADGE_QUERY_SCHEMA,
    values: {
      condition: conditionFilter,
      q: debouncedSearchTerm,
    },
    onPopState: (next) => {
      setConditionFilter(next.condition);
      setSearchTerm(next.q);
    },
  });

  const [toastMessage, setToastMessage] = useState(null);
  const [formModal, setFormModal] = useState({ isOpen: false, badge: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, badge: null });

  useEffect(() => {
    let active = true;
    const loadTypes = async () => {
      try {
        const types = await getBadgeConditionTypes();
        if (active && Array.isArray(types)) {
          setConditionTypes(types);
        }
      } catch {
        // Fallback giữ mảng rỗng nếu không tải được danh sách condition types
      }
    };
    void loadTypes();
    return () => {
      active = false;
    };
  }, []);

  const loadBadges = useCallback(
    async (isManualRefresh = false) => {
      try {
        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
        const data = await getAllBadges(conditionFilter || undefined);
        setBadges(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [conditionFilter]
  );

  useEffect(() => {
    void loadBadges(false);
  }, [loadBadges]);

  const filteredBadges = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return badges;
    return badges.filter((item) => {
      const codeMatch = (item.code || '').toLowerCase().includes(kw);
      const nameMatch = (item.name || '').toLowerCase().includes(kw);
      return codeMatch || nameMatch;
    });
  }, [badges, searchTerm]);

  const conditionOptions = useMemo(
    () => [
      { value: '', label: t('badges.allConditions') },
      ...conditionTypes.map((type) => ({
        value: type,
        label: t(`badges.conditionTypes.${type}`, { defaultValue: type }),
      })),
    ],
    [conditionTypes, t]
  );

  const handleSaved = useCallback(
    (savedBadge, isEdit) => {
      setBadges((prev) => {
        if (conditionFilter && savedBadge?.conditionType !== conditionFilter) {
          return prev.filter((item) => item.id !== savedBadge.id);
        }
        if (isEdit) {
          return prev.map((item) => (item.id === savedBadge.id ? savedBadge : item));
        }
        return [savedBadge, ...prev];
      });
      setToastMessage(
        t(isEdit ? 'badges.toast.updated' : 'badges.toast.created', {
          name: savedBadge?.name || '',
        })
      );
    },
    [conditionFilter, t]
  );

  const handleDeleted = useCallback(
    (deletedBadge) => {
      setBadges((prev) => prev.filter((item) => item.id !== deletedBadge.id));
      setToastMessage(
        t('badges.toast.deleted', {
          name: deletedBadge?.name || '',
        })
      );
    },
    [t]
  );

  const handleResetFilters = () => {
    setSearchTerm('');
    setConditionFilter('');
  };

  const columns = useMemo(
    () => [
      {
        key: 'badge',
        title: t('badges.columns.badge'),
        width: '28%',
        render: (_, record) => (
          <div className={styles.badgeIdentity}>
            <div className={styles.badgeThumb}>
              {record.iconUrl ? (
                <img src={record.iconUrl} alt={record.name} className={styles.badgeThumbImg} />
              ) : (
                <AwardIcon size={18} />
              )}
            </div>
            <div className={styles.badgeMeta}>
              <span className={styles.badgeName}>{record.name}</span>
              <span className={styles.badgeCode}>{record.code}</span>
            </div>
          </div>
        ),
      },
      {
        key: 'description',
        dataIndex: 'description',
        title: t('badges.columns.description'),
        width: '28%',
        render: (val) =>
          val ? (
            <span className={styles.descriptionCell} title={val}>
              {val}
            </span>
          ) : (
            <span className={styles.mutedText}>{t('badges.noDescription')}</span>
          ),
      },
      {
        key: 'condition',
        title: t('badges.columns.condition'),
        width: '20%',
        render: (_, record) => (
          <div className={styles.conditionCell}>
            <span className={styles.conditionBadge}>
              {t(`badges.conditionTypes.${record.conditionType}`, {
                defaultValue: record.conditionType,
              })}
            </span>
            <span className={styles.conditionValue}>
              {Number(record.conditionValue || 0).toLocaleString(locale)}
            </span>
          </div>
        ),
      },
      {
        key: 'createdAt',
        dataIndex: 'createdAt',
        title: t('badges.columns.createdAt'),
        width: '14%',
        render: (val) => formatDateTime(val, locale),
      },
      {
        key: 'actions',
        title: t('badges.columns.actions'),
        align: 'right',
        width: '10%',
        render: (_, record) => (
          <div className={styles.actionGroup}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setFormModal({ isOpen: true, badge: record })}
              title={t('badges.actions.edit')}
              aria-label={`${t('badges.actions.edit')} ${record.name}`}
            >
              <EditIcon size={15} />
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.dangerBtn}`}
              onClick={() => setDeleteModal({ isOpen: true, badge: record })}
              title={t('badges.actions.delete')}
              aria-label={`${t('badges.actions.delete')} ${record.name}`}
            >
              <TrashIcon size={15} />
            </button>
          </div>
        ),
      },
    ],
    [t, locale]
  );

  return (
    <div className={styles.pageContainer}>
      <AdminToast
        message={toastMessage}
        duration={3500}
        onClose={() => setToastMessage(null)}
        closeLabel={t('badges.form.close')}
      />

      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <AwardIcon size={24} className={styles.headerIcon} />
            <h1 className={styles.title}>{t('badges.title')}</h1>
          </div>
          <p className={styles.subtitle}>{t('badges.subtitle')}</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => loadBadges(true)}
            disabled={loading || refreshing}
          >
            <RefreshIcon size={15} />
            <span>{t('badges.refresh')}</span>
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setFormModal({ isOpen: true, badge: null })}
          >
            <PlusIcon size={15} />
            <span>{t('badges.createBtn')}</span>
          </button>
        </div>
      </div>

      <AdminFilterBar
        showDateRange={false}
        showSort={false}
        resetLabel={t('badges.resetFilter')}
        onReset={handleResetFilters}
        loading={loading}
      >
        <AdminFilterSearch
          label={t('badges.searchLabel')}
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder={t('badges.searchPlaceholder')}
        />
        <AdminFilterSelect
          label={t('badges.conditionFilterLabel')}
          ariaLabel={t('badges.conditionFilterLabel')}
          value={conditionFilter}
          onChange={setConditionFilter}
          options={conditionOptions}
        />
      </AdminFilterBar>

      {error ? (
        <AdminErrorState
          message={getAdminErrorMessage(error, t('feedback.errorDesc'))}
          onRetry={() => loadBadges(false)}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredBadges}
          keyField="id"
          isLoading={loading}
          emptyMessage={
            searchTerm.trim() || conditionFilter
              ? t('badges.emptyFiltered')
              : t('badges.emptyTitle')
          }
        />
      )}

      <BadgeFormModal
        isOpen={formModal.isOpen}
        badge={formModal.badge}
        conditionTypes={conditionTypes}
        onClose={() => setFormModal({ isOpen: false, badge: null })}
        onSaved={handleSaved}
      />

      <BadgeDeleteModal
        isOpen={deleteModal.isOpen}
        badge={deleteModal.badge}
        onClose={() => setDeleteModal({ isOpen: false, badge: null })}
        onDeleted={handleDeleted}
      />
    </div>
  );
}

BadgeManagementPage.propTypes = {
  onNavigate: PropTypes.func,
};

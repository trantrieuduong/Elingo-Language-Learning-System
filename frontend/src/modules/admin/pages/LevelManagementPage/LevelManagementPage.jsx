import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable/DataTable';
import AdminFilterBar, { AdminFilterSearch } from '../../components/AdminFilterBar/AdminFilterBar';
import MetricCard from '../../components/MetricCard/MetricCard';
import { AdminErrorState } from '../../components/Feedback/AdminFeedback';
import AdminToast from '../../components/AdminToast/AdminToast';
import {
  TrendingUpIcon,
  RefreshIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  LayersIcon,
  AwardIcon,
} from '../../components/icons/AdminIcons';
import { getAllLevels } from '../../services/adminGamificationApi';
import { getAdminErrorMessage } from '../../utils/adminError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { readAdminQueryParams, useAdminQuerySync } from '../../hooks/useAdminQuerySync';
import LevelFormModal from './components/LevelFormModal';
import LevelDeleteModal from './components/LevelDeleteModal';
import styles from './LevelManagementPage.module.css';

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

const LEVEL_QUERY_SCHEMA = {
  q: { defaultValue: '' },
};

export default function LevelManagementPage({ onNavigate: _onNavigate }) {
  const { t, i18n } = useTranslation('admin');
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
  const [initialQuery] = useState(() => readAdminQueryParams(LEVEL_QUERY_SCHEMA));

  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(initialQuery.q);
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 400);

  useAdminQuerySync({
    schema: LEVEL_QUERY_SCHEMA,
    values: { q: debouncedSearchTerm },
    onPopState: (next) => {
      setSearchTerm(next.q);
    },
  });

  const [toastMessage, setToastMessage] = useState(null);
  const [formModal, setFormModal] = useState({ isOpen: false, level: null });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, level: null });

  const loadLevels = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const data = await getAllLevels();
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => Number(a.levelNo) - Number(b.levelNo))
        : [];
      setLevels(sorted);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadLevels(false);
  }, [loadLevels]);

  const summary = useMemo(() => {
    if (levels.length === 0) {
      return { total: 0, maxXp: 0, highestLevel: 0 };
    }
    const last = levels[levels.length - 1];
    return {
      total: levels.length,
      maxXp: Number(last?.requiredXp || 0),
      highestLevel: Number(last?.levelNo || 0),
    };
  }, [levels]);

  const filteredLevels = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return levels;
    return levels.filter((lvl) => {
      const levelStr = String(lvl.levelNo || '').toLowerCase();
      const titleStr = (lvl.title || '').toLowerCase();
      return levelStr.includes(kw) || titleStr.includes(kw);
    });
  }, [levels, searchTerm]);

  const handleSaved = useCallback(
    (savedLevel, isEdit) => {
      setLevels((prev) => {
        const next = isEdit
          ? prev.map((item) =>
              Number(item.levelNo) === Number(savedLevel.levelNo) ? savedLevel : item
            )
          : [...prev, savedLevel];
        return next.sort((a, b) => Number(a.levelNo) - Number(b.levelNo));
      });
      setToastMessage(
        t(isEdit ? 'levels.toast.updated' : 'levels.toast.created', {
          levelNo: savedLevel?.levelNo,
        })
      );
    },
    [t]
  );

  const handleDeleted = useCallback(
    (deletedLevelNo) => {
      setLevels((prev) =>
        prev.filter((item) => Number(item.levelNo) !== Number(deletedLevelNo))
      );
      setToastMessage(t('levels.toast.deleted', { levelNo: deletedLevelNo }));
    },
    [t]
  );

  const columns = useMemo(
    () => [
      {
        key: 'levelNo',
        dataIndex: 'levelNo',
        title: t('levels.columns.levelNo'),
        width: '18%',
        render: (val) => (
          <div className={styles.levelCell}>
            <span className={styles.levelBadge}>{t('levels.levelLabel', { levelNo: val })}</span>
            {Number(val) === 1 && (
              <span className={styles.defaultTag}>{t('levels.defaultBadge')}</span>
            )}
          </div>
        ),
      },
      {
        key: 'requiredXp',
        dataIndex: 'requiredXp',
        title: t('levels.columns.requiredXp'),
        width: '20%',
        render: (val) => (
          <span className={styles.xpValue}>
            {Number(val || 0).toLocaleString(locale)} {t('levels.xpUnit')}
          </span>
        ),
      },
      {
        key: 'title',
        dataIndex: 'title',
        title: t('levels.columns.title'),
        width: '28%',
        render: (val) =>
          val ? val : <span className={styles.mutedText}>{t('levels.noTitle')}</span>,
      },
      {
        key: 'updatedAt',
        dataIndex: 'updatedAt',
        title: t('levels.columns.updatedAt'),
        width: '20%',
        render: (val, record) => formatDateTime(val || record.createdAt, locale),
      },
      {
        key: 'actions',
        title: t('levels.columns.actions'),
        align: 'right',
        width: '14%',
        render: (_, record) => {
          const isDefault = Number(record.levelNo) === 1;
          const isHighest = Number(record.levelNo) === summary.highestLevel;
          const cannotDelete = isDefault || !isHighest;
          const editTooltip = isDefault
            ? t('levels.actions.cannotEditDefault')
            : t('levels.actions.edit');
          let deleteTooltip = t('levels.actions.delete');
          if (isDefault) {
            deleteTooltip = t('levels.actions.cannotDeleteDefault');
          } else if (!isHighest) {
            deleteTooltip = t('levels.actions.cannotDeleteNotHighest');
          }
          return (
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setFormModal({ isOpen: true, level: record })}
                disabled={isDefault}
                title={editTooltip}
                aria-label={`${t('levels.actions.edit')} ${record.levelNo}`}
              >
                <EditIcon size={15} />
              </button>
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.dangerBtn}`}
                onClick={() => setDeleteModal({ isOpen: true, level: record })}
                disabled={cannotDelete}
                title={deleteTooltip}
                aria-label={`${t('levels.actions.delete')} ${record.levelNo}`}
              >
                <TrashIcon size={15} />
              </button>
            </div>
          );
        },
      },
    ],
    [t, locale, summary.highestLevel]
  );

  return (
    <div className={styles.pageContainer}>
      <AdminToast
        message={toastMessage}
        duration={3500}
        onClose={() => setToastMessage(null)}
        closeLabel={t('levels.form.close')}
      />

      <div className={styles.pageHeader}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <TrendingUpIcon size={24} className={styles.headerIcon} />
            <h1 className={styles.title}>{t('levels.title')}</h1>
          </div>
          <p className={styles.subtitle}>{t('levels.subtitle')}</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => loadLevels(true)}
            disabled={loading || refreshing}
          >
            <RefreshIcon size={15} />
            <span>{t('levels.refresh')}</span>
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setFormModal({ isOpen: true, level: null })}
          >
            <PlusIcon size={15} />
            <span>{t('levels.createBtn')}</span>
          </button>
        </div>
      </div>

      <div className={styles.summaryGrid}>
        <MetricCard
          title={t('levels.summary.total')}
          value={summary.total.toLocaleString(locale)}
          icon={LayersIcon}
        />
        <MetricCard
          title={t('levels.summary.highestLevel')}
          value={
            summary.highestLevel > 0
              ? t('levels.levelLabel', { levelNo: summary.highestLevel })
              : '—'
          }
          icon={AwardIcon}
        />
        <MetricCard
          title={t('levels.summary.maxXp')}
          value={`${summary.maxXp.toLocaleString(locale)} ${t('levels.xpUnit')}`}
          icon={TrendingUpIcon}
        />
      </div>

      <AdminFilterBar
        showDateRange={false}
        showSort={false}
        resetLabel={t('levels.resetFilter')}
        onReset={() => setSearchTerm('')}
        loading={loading}
      >
        <AdminFilterSearch
          label={t('levels.searchLabel')}
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder={t('levels.searchPlaceholder')}
        />
      </AdminFilterBar>

      {error ? (
        <AdminErrorState
          message={getAdminErrorMessage(error, t('feedback.errorDesc'))}
          onRetry={() => loadLevels(false)}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredLevels}
          keyField="levelNo"
          isLoading={loading}
          emptyMessage={searchTerm.trim() ? t('levels.emptyFiltered') : t('levels.emptyTitle')}
        />
      )}

      <LevelFormModal
        isOpen={formModal.isOpen}
        level={formModal.level}
        levels={levels}
        onClose={() => setFormModal({ isOpen: false, level: null })}
        onSaved={handleSaved}
      />

      <LevelDeleteModal
        isOpen={deleteModal.isOpen}
        level={deleteModal.level}
        onClose={() => setDeleteModal({ isOpen: false, level: null })}
        onDeleted={handleDeleted}
      />
    </div>
  );
}

LevelManagementPage.propTypes = {
  onNavigate: PropTypes.func,
};

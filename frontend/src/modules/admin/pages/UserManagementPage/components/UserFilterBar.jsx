import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { SearchIcon, RefreshIcon } from '../../../components/icons/AdminIcons';
import styles from './UserFilterBar.module.css';

const KEYWORD_MAX_LENGTH = 100;

export default function UserFilterBar({
  keyword,
  onKeywordChange,
  role,
  onRoleChange,
  isVerified,
  onVerifiedChange,
  isActive,
  onActiveChange,
  createdFrom,
  onCreatedFromChange,
  createdTo,
  onCreatedToChange,
  onReset,
  loading = false,
}) {
  const { t } = useTranslation('admin');

  const isInvalidDateRange = Boolean(createdFrom && createdTo && createdFrom > createdTo);

  return (
    <div className={styles.filterCard}>
      {/* Hàng 1: Tìm kiếm từ khóa (debounce) và các dropdown chọn lọc */}
      <div className={styles.topRow}>
        {/* Keyword Search */}
        <div className={`${styles.filterItem} ${styles.searchItem}`}>
          <label className={styles.filterLabel} htmlFor="user-filter-keyword">
            {t('users.filters.searchPlaceholder')}
          </label>
          <div className={styles.searchBox}>
            <SearchIcon size={15} className={styles.searchIcon} />
            <input
              id="user-filter-keyword"
              type="text"
              maxLength={KEYWORD_MAX_LENGTH}
              className={styles.searchInput}
              placeholder={t('users.filters.searchPlaceholder')}
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
            />
          </div>
        </div>

        {/* Role Select */}
        <div className={`${styles.filterItem} ${styles.selectWrapper}`}>
          <label className={styles.filterLabel} htmlFor="user-filter-role">
            {t('users.filters.role')}
          </label>
          <select
            id="user-filter-role"
            className={styles.select}
            value={role}
            onChange={(e) => onRoleChange(e.target.value)}
            disabled={loading}
          >
            <option value="">{t('users.filters.allRoles')}</option>
            <option value="USER">{t('users.filters.roleUser')}</option>
            <option value="ADMIN">{t('users.filters.roleAdmin')}</option>
          </select>
        </div>

        {/* Verification Status */}
        <div className={`${styles.filterItem} ${styles.selectWrapper}`}>
          <label className={styles.filterLabel} htmlFor="user-filter-verified">
            {t('users.filters.verified')}
          </label>
          <select
            id="user-filter-verified"
            className={styles.select}
            value={isVerified}
            onChange={(e) => onVerifiedChange(e.target.value)}
            disabled={loading}
          >
            <option value="">{t('users.filters.allVerified')}</option>
            <option value="true">{t('users.filters.verifiedYes')}</option>
            <option value="false">{t('users.filters.verifiedNo')}</option>
          </select>
        </div>

        {/* Account Status */}
        <div className={`${styles.filterItem} ${styles.selectWrapper}`}>
          <label className={styles.filterLabel} htmlFor="user-filter-status">
            {t('users.filters.status')}
          </label>
          <select
            id="user-filter-status"
            className={styles.select}
            value={isActive}
            onChange={(e) => onActiveChange(e.target.value)}
            disabled={loading}
          >
            <option value="">{t('users.filters.allStatus')}</option>
            <option value="true">{t('users.filters.statusActive')}</option>
            <option value="false">{t('users.filters.statusLocked')}</option>
          </select>
        </div>
      </div>

      {/* Hàng 2: Bộ chọn khoảng ngày và nút Xóa bộ lọc */}
      <div className={styles.bottomRow}>
        <div className={styles.dateGroup}>
          <label className={styles.filterItem}>
            <span className={styles.filterLabel}>{t('users.filters.createdFrom')}</span>
            <input
              type="date"
              className={styles.dateInput}
              value={createdFrom}
              onChange={(e) => onCreatedFromChange(e.target.value)}
              disabled={loading}
            />
          </label>
          <label className={styles.filterItem}>
            <span className={styles.filterLabel}>{t('users.filters.createdTo')}</span>
            <input
              type="date"
              className={styles.dateInput}
              value={createdTo}
              onChange={(e) => onCreatedToChange(e.target.value)}
              disabled={loading}
            />
          </label>
        </div>

        {/* Clear Filters Button */}
        <div className={styles.actionsGroup}>
          <button
            type="button"
            className={styles.resetBtn}
            onClick={onReset}
            disabled={loading}
          >
            <RefreshIcon size={15} />
            <span>{t('common.clearFilters')}</span>
          </button>
        </div>
      </div>

      {isInvalidDateRange && (
        <div className={styles.dateRangeError}>
          {t('users.filters.invalidDateRange')}
        </div>
      )}
    </div>
  );
}

UserFilterBar.propTypes = {
  keyword: PropTypes.string.isRequired,
  onKeywordChange: PropTypes.func.isRequired,
  role: PropTypes.string.isRequired,
  onRoleChange: PropTypes.func.isRequired,
  isVerified: PropTypes.string.isRequired,
  onVerifiedChange: PropTypes.func.isRequired,
  isActive: PropTypes.string.isRequired,
  onActiveChange: PropTypes.func.isRequired,
  createdFrom: PropTypes.string.isRequired,
  onCreatedFromChange: PropTypes.func.isRequired,
  createdTo: PropTypes.string.isRequired,
  onCreatedToChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};

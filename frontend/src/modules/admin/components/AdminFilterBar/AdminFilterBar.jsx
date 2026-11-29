import React from 'react';
import PropTypes from 'prop-types';
import { SearchIcon, RefreshIcon } from '../icons/AdminIcons';
import styles from './AdminFilterBar.module.css';

/**
 * Ô tìm kiếm từ khóa chuẩn cho thanh bộ lọc Admin (dùng với debounce ở trang cha).
 */
export function AdminFilterSearch({
  value,
  onChange,
  placeholder,
  ariaLabel,
  label,
  maxLength = 100,
}) {
  const control = (
    <div className={styles.searchBox}>
      <SearchIcon size={15} className={styles.searchIcon} />
      <input
        type="text"
        maxLength={maxLength}
        className={styles.searchInput}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || label || placeholder}
      />
    </div>
  );

  if (!label) {
    return control;
  }

  return (
    <div className={`${styles.filterItem} ${styles.searchItem}`}>
      <span className={styles.filterLabel}>{label}</span>
      {control}
    </div>
  );
}

AdminFilterSearch.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string.isRequired,
  ariaLabel: PropTypes.string,
  label: PropTypes.string,
  maxLength: PropTypes.number,
};

/**
 * Ô chọn (select) chuẩn cho thanh bộ lọc Admin.
 */
export function AdminFilterSelect({ value, onChange, ariaLabel, label, options }) {
  const control = (
    <select
      className={styles.selectInput}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel || label}
    >
      {options.map((opt) => (
        <option key={String(opt.value)} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  if (!label) {
    return control;
  }

  return (
    <div className={styles.filterItem}>
      <span className={styles.filterLabel}>{label}</span>
      {control}
    </div>
  );
}

AdminFilterSelect.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  ariaLabel: PropTypes.string.isRequired,
  label: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
};

/**
 * Ô nhập số ID dương chuẩn cho thanh bộ lọc Admin.
 */
export function AdminFilterNumber({ value, onChange, placeholder, ariaLabel, label }) {
  const control = (
    <input
      type="number"
      min="1"
      step="1"
      className={styles.smallInput}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel || label || placeholder}
    />
  );

  if (!label) {
    return control;
  }

  return (
    <div className={styles.filterItem}>
      <span className={styles.filterLabel}>{label}</span>
      {control}
    </div>
  );
}

AdminFilterNumber.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string.isRequired,
  ariaLabel: PropTypes.string,
  label: PropTypes.string,
};

/**
 * Thanh bộ lọc dùng chung cho các trang quản trị Admin.
 * Tìm kiếm từ khóa/ID dùng debounce ở trang cha; không có nút Tìm kiếm/Áp dụng, chỉ có nút Xóa bộ lọc.
 */
export default function AdminFilterBar({
  children,
  showDateRange = true,
  fromLabel = '',
  fromValue = '',
  onFromChange,
  toLabel = '',
  toValue = '',
  onToChange,
  showSort = true,
  sortValue = '',
  onSortChange,
  sortLabel = '',
  sortOptions = [],
  resetLabel,
  filterError,
  errorVariant = 'text',
  onReset,
  loading = false,
}) {
  const hasSecondRow = showDateRange || showSort;

  const resetButton = (
    <button
      type="button"
      className={styles.resetBtn}
      onClick={onReset}
      disabled={loading}
    >
      <RefreshIcon size={15} />
      <span>{resetLabel}</span>
    </button>
  );

  return (
    <div className={styles.filterCard}>
      <div className={styles.filterRow}>
        {children}
        {!hasSecondRow && <div className={styles.buttonGroup}>{resetButton}</div>}
      </div>

      {hasSecondRow && (
        <div className={styles.filterRow}>
          {showDateRange && (
            <div className={styles.dateGroup}>
              <label className={styles.filterItem}>
                <span className={styles.filterLabel}>{fromLabel}</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={fromValue}
                  onChange={(e) => onFromChange?.(e.target.value)}
                />
              </label>
              <label className={styles.filterItem}>
                <span className={styles.filterLabel}>{toLabel}</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={toValue}
                  onChange={(e) => onToChange?.(e.target.value)}
                />
              </label>
            </div>
          )}

          {showSort && (
            <AdminFilterSelect
              value={sortValue}
              onChange={(val) => onSortChange?.(val)}
              ariaLabel={sortLabel}
              label={sortLabel}
              options={sortOptions}
            />
          )}

          <div className={styles.buttonGroup}>{resetButton}</div>
        </div>
      )}

      {filterError &&
        (errorVariant === 'banner' ? (
          <div className={styles.errorBanner}>{filterError}</div>
        ) : (
          <p className={styles.filterError}>{filterError}</p>
        ))}
    </div>
  );
}

AdminFilterBar.propTypes = {
  children: PropTypes.node.isRequired,
  showDateRange: PropTypes.bool,
  fromLabel: PropTypes.string,
  fromValue: PropTypes.string,
  onFromChange: PropTypes.func,
  toLabel: PropTypes.string,
  toValue: PropTypes.string,
  onToChange: PropTypes.func,
  showSort: PropTypes.bool,
  sortValue: PropTypes.string,
  onSortChange: PropTypes.func,
  sortLabel: PropTypes.string,
  sortOptions: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ),
  resetLabel: PropTypes.string.isRequired,
  filterError: PropTypes.string,
  errorVariant: PropTypes.oneOf(['text', 'banner']),
  onReset: PropTypes.func.isRequired,
  loading: PropTypes.bool,
};

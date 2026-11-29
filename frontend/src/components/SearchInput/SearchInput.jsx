import './SearchInput.css';

/**
 * SearchInput — Ô tìm kiếm dùng chung với nút xóa nội dung.
 *
 * @param {string} id - ID duy nhất của input
 * @param {string} placeholder - Gợi ý nội dung tìm kiếm
 * @param {string} value - Giá trị tìm kiếm hiện tại
 * @param {Function} onChange - Callback khi giá trị thay đổi
 * @param {Function} onClear - Callback xóa nội dung tìm kiếm
 * @param {string} clearLabel - Nhãn truy cập cho nút xóa
 * @param {string} className - Class bổ sung cho wrapper
 * @param {number} [maxLength] - Giới hạn số ký tự tối đa
 */
function SearchInput({
  id,
  placeholder,
  value,
  onChange,
  onClear,
  clearLabel,
  className = '',
  maxLength,
}) {
  return (
    <div className={`search-input ${className}`.trim()}>
      <input
        type="search"
        id={id}
        className="search-input__field"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
      />
      {value && onClear && (
        <button
          type="button"
          className="btn-icon search-input__clear"
          onClick={onClear}
          title={clearLabel}
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      )}
    </div>
  );
}

export default SearchInput;

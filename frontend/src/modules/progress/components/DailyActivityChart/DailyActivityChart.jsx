import { useRef, useState } from 'react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../../components/EmptyState/EmptyState';
import PageLoading from '../../../../components/PageLoading/PageLoading';
import './DailyActivityChart.css';

const DAY_RANGES = [7, 14, 30, 90];

/**
 * DailyActivityChart — Biểu đồ cột hoạt động học tập và XP kiếm được theo từng ngày.
 *
 * @param {Array} [data=[]] - Danh sách DailyStudyProgressResponse từ /progress/daily
 * @param {number} [selectedDays=7] - Khoảng ngày đang chọn (7 | 14 | 30 | 90)
 * @param {Function} [onDaysChange] - Callback khi đổi khoảng ngày
 * @param {boolean} [isLoading=false] - Trạng thái đang tải lại biểu đồ
 */
function DailyActivityChart({ data = [], selectedDays = 7, onDaysChange, isLoading = false }) {
  const { t } = useTranslation('progress');
  const [metric, setMetric] = useState('activities'); // 'activities' | 'xp'
  const [hoveredTooltip, setHoveredTooltip] = useState(null);
  const stageRef = useRef(null);

  const handleShowTooltip = (event, item, formattedDate) => {
    const stageEl = stageRef.current;
    if (!stageEl) {
      setHoveredTooltip({ item, formattedDate, left: 0, placement: 'right' });
      return;
    }
    const stageRect = stageEl.getBoundingClientRect();
    const targetEl =
      event.currentTarget.querySelector('.progress-daily-bar-track') || event.currentTarget;
    const targetRect = targetEl.getBoundingClientRect();
    const barLeft = targetRect.left - stageRect.left;
    const barRight = targetRect.right - stageRect.left;
    const spaceRight = stageRect.width - barRight;
    const tooltipWidth = 170;
    const gap = 8;

    if (spaceRight >= tooltipWidth + gap || spaceRight >= barLeft) {
      const clampedLeft = Math.min(barRight + gap, Math.max(0, stageRect.width - tooltipWidth));
      setHoveredTooltip({ item, formattedDate, left: clampedLeft, placement: 'right' });
    } else {
      const clampedLeft = Math.max(barLeft - gap, tooltipWidth);
      setHoveredTooltip({ item, formattedDate, left: clampedLeft, placement: 'left' });
    }
  };

  const safeData = Array.isArray(data) ? data : [];

  const totalActivities = safeData.reduce(
    (sum, item) => sum + Number(item.totalActivities ?? 0),
    0
  );
  const totalXp = safeData.reduce((sum, item) => sum + Number(item.xpEarned ?? 0), 0);
  const activeDays = safeData.filter((item) => Number(item.totalActivities ?? 0) > 0).length;

  const hasAnyData = totalActivities > 0 || totalXp > 0;
  const maxVal = Math.max(
    1,
    ...safeData.map((item) =>
      Number(metric === 'xp' ? (item.xpEarned ?? 0) : (item.totalActivities ?? 0))
    )
  );

  return (
    <section className="progress-daily-card glass-card">
      <div className="progress-daily-card__header">
        <div className="progress-daily-card__title-group">
          <h2 className="progress-daily-card__title text-headline-md">{t('daily.sectionTitle')}</h2>
        </div>

        <div className="progress-daily-card__controls">
          <div
            className="progress-daily-card__pills"
          >
            {DAY_RANGES.map((days) => (
              <button
                key={days}
                type="button"
                className={`progress-daily-pill ${
                  selectedDays === days ? 'progress-daily-pill--active' : 'glass-pill'
                }`}
                aria-pressed={selectedDays === days}
                onClick={() => {
                  if (onDaysChange) onDaysChange(days);
                }}
              >
                {t(`daily.ranges.${days}`)}
              </button>
            ))}
          </div>

          <div
            className="progress-daily-card__pills"
          >
            <button
              type="button"
              className={`progress-daily-pill ${
                metric === 'activities' ? 'progress-daily-pill--active' : 'glass-pill'
              }`}
              onClick={() => setMetric('activities')}
            >
              {t('daily.metrics.activities')}
            </button>
            <button
              type="button"
              className={`progress-daily-pill ${
                metric === 'xp' ? 'progress-daily-pill--active' : 'glass-pill'
              }`}
              onClick={() => setMetric('xp')}
            >
              {t('daily.metrics.xp')}
            </button>
          </div>
        </div>
      </div>

      {/* Tóm tắt nhanh */}
      <div className="progress-daily-summary">
        <div className="progress-daily-summary__item glass-well">
          <span className="progress-daily-summary__label text-body-sm">
            {t('daily.summary.totalActivities')}
          </span>
          <span className="progress-daily-summary__value">{totalActivities.toLocaleString()}</span>
        </div>
        <div className="progress-daily-summary__item glass-well">
          <span className="progress-daily-summary__label text-body-sm">
            {t('daily.summary.totalXp')}
          </span>
          <span className="progress-daily-summary__value">{totalXp.toLocaleString()}</span>
        </div>
        <div className="progress-daily-summary__item glass-well">
          <span className="progress-daily-summary__label text-body-sm">
            {t('daily.summary.activeDays')}
          </span>
          <span className="progress-daily-summary__value">
            {activeDays} / {safeData.length || selectedDays}
          </span>
        </div>
      </div>

      {/* Vùng biểu đồ */}
      {isLoading ? (
        <div className="progress-daily-loading">
          <PageLoading />
        </div>
      ) : !hasAnyData ? (
        <EmptyState variant="compact" icon="bar_chart" description={t('daily.empty')} />
      ) : (
        <div className="progress-daily-chart-stage" ref={stageRef}>
          {hoveredTooltip && (
            <div
              className={`progress-daily-tooltip glass-card progress-daily-tooltip--${hoveredTooltip.placement}`}
              role="tooltip"
              style={{ left: `${hoveredTooltip.left}px` }}
            >
              <div className="progress-daily-tooltip__date">{hoveredTooltip.formattedDate}</div>
              {metric === 'activities' ? (
                <>
                  <div className="progress-daily-tooltip__row">
                    <span>{t('daily.breakdown.flashcard')}</span>
                    <strong>{hoveredTooltip.item.flashcardCount ?? 0}</strong>
                  </div>
                  <div className="progress-daily-tooltip__row">
                    <span>{t('daily.breakdown.dictation')}</span>
                    <strong>{hoveredTooltip.item.dictationCount ?? 0}</strong>
                  </div>
                  <div className="progress-daily-tooltip__row">
                    <span>{t('daily.breakdown.shadowing')}</span>
                    <strong>{hoveredTooltip.item.shadowingCount ?? 0}</strong>
                  </div>
                  <div className="progress-daily-tooltip__row">
                    <span>{t('daily.breakdown.battle')}</span>
                    <strong>{hoveredTooltip.item.battleCount ?? 0}</strong>
                  </div>
                </>
              ) : (
                <div className="progress-daily-tooltip__row progress-daily-tooltip__row--xp">
                  <span>{t('daily.breakdown.xp')}</span>
                  <strong>+{hoveredTooltip.item.xpEarned ?? 0}</strong>
                </div>
              )}
            </div>
          )}

          <div className="progress-daily-chart-scroll" onScroll={() => setHoveredTooltip(null)}>
            <div
              className={`progress-daily-chart ${
                safeData.length > 14 ? 'progress-daily-chart--dense' : ''
              }`}
            >
              {safeData.map((item, idx) => {
                const value = Number(
                  metric === 'xp' ? (item.xpEarned ?? 0) : (item.totalActivities ?? 0)
                );
                const heightPercent =
                  value > 0 ? Math.max(8, Math.round((value / maxVal) * 100)) : 4;
                const formattedDate = dayjs(item.date).isValid()
                  ? dayjs(item.date).format('DD/MM')
                  : item.date;

                return (
                  <button
                    type="button"
                    key={item.date || idx}
                    className="progress-daily-bar-col"
                    style={{ background: 'transparent', border: 'none', padding: 0 }}
                    aria-label={`${formattedDate}: ${value}`}
                    onMouseEnter={(e) => handleShowTooltip(e, item, formattedDate)}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    onFocus={(e) => handleShowTooltip(e, item, formattedDate)}
                    onBlur={() => setHoveredTooltip(null)}
                  >
                    <div className="progress-daily-bar-track">
                      <div
                        className={`progress-daily-bar ${
                          value > 0 ? 'progress-daily-bar--active' : 'progress-daily-bar--empty'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="progress-daily-bar-label">{formattedDate}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DailyActivityChart;

import { useTranslation } from 'react-i18next';
import './ProgressOverviewCards.css';

const OVERVIEW_ITEMS = [
  {
    key: 'learnedCards',
    field: 'totalLearnedCards',
    icon: 'style',
    accentClass: 'progress-overview-card__icon--blue',
    unitKey: 'cards',
  },
  {
    key: 'completedSegments',
    field: 'totalCompletedSegments',
    icon: 'task_alt',
    accentClass: 'progress-overview-card__icon--mint',
    unitKey: 'segments',
  },
  {
    key: 'studyMinutes',
    field: 'totalStudyMinutes',
    icon: 'schedule',
    accentClass: 'progress-overview-card__icon--lavender',
    unitKey: 'minutes',
  },
];

/**
 * ProgressOverviewCards — Hiển thị 3 thẻ KPI tổng quan tiến độ học tập.
 *
 * @param {Object} [overview={}] - Dữ liệu từ /progress/overview
 */
function ProgressOverviewCards({ overview = {} }) {
  const { t } = useTranslation('progress');

  return (
    <section className="progress-overview-grid" aria-label={t('header.title')}>
      {OVERVIEW_ITEMS.map((item) => {
        const value = Number(overview?.[item.field] ?? 0);
        return (
          <article key={item.key} className="progress-overview-card glass-card">
            <div className={`progress-overview-card__icon glass-thumb ${item.accentClass}`}>
              <span className="material-symbols-outlined">{item.icon}</span>
            </div>
            <div className="progress-overview-card__body">
              <p className="progress-overview-card__label text-label-lg">
                {t(`overview.${item.key}`)}
              </p>
              <div className="progress-overview-card__value-row">
                <span className="progress-overview-card__value">{value.toLocaleString()}</span>
                <span className="progress-overview-card__unit text-body-md">
                  {t(`overview.units.${item.unitKey}`, { count: value })}
                </span>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default ProgressOverviewCards;

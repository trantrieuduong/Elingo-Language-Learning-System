import { useTranslation } from 'react-i18next';
import ProgressBar from '../../../../components/ProgressBar/ProgressBar';
import './SkillProgressSection.css';

const LESSON_SKILLS = [
  {
    key: 'dictation',
    icon: 'hearing',
    accentClass: 'progress-skill-card__icon--mint',
    badgeClass: 'badge--mint',
  },
  {
    key: 'shadowing',
    icon: 'record_voice_over',
    accentClass: 'progress-skill-card__icon--lavender',
    badgeClass: 'badge--lavender',
  },
];

/**
 * SkillProgressSection — Hiển thị chi tiết tiến độ 3 kỹ năng (Flashcard, Dictation, Shadowing).
 *
 * @param {Object} [skills={}] - Dữ liệu từ /progress/skills
 */
function SkillProgressSection({ skills = {}, onNavigate }) {
  const { t } = useTranslation('progress');

  const flashcard = skills?.flashcard ?? {};
  const masteredCards = Number(flashcard.masteredCards ?? 0);
  const dueCards = Number(flashcard.dueCards ?? 0);
  const starredCards = Number(flashcard.starredCards ?? 0);

  const handleNavigate = (path) => {
    if (onNavigate) onNavigate(path);
  };

  return (
    <section className="progress-skills-section">
      <h2 className="progress-skills-section__title text-headline-md">
        {t('skills.sectionTitle')}
      </h2>

      <div className="progress-skills-grid">
        {/* Flashcard */}
        <article className="progress-skill-card glass-card">
          <div className="progress-skill-card__header">
            <div className="progress-skill-card__title-group">
              <div className="progress-skill-card__icon glass-thumb progress-skill-card__icon--blue">
                <span className="material-symbols-outlined">style</span>
              </div>
              <h3 className="progress-skill-card__title text-title-md">
                {t('skills.flashcard.title')}
              </h3>
            </div>
            {dueCards > 0 && (
              <span className="badge badge--pink">
                {t('skills.flashcard.dueAlert', { count: dueCards })}
              </span>
            )}
          </div>

          <div className="progress-skill-card__stats progress-skill-card__stats--three">
            <div className="progress-skill-stat glass-well">
              <span className="progress-skill-stat__value">{masteredCards.toLocaleString()}</span>
              <span className="progress-skill-stat__label">{t('skills.flashcard.mastered')}</span>
            </div>
            <div className="progress-skill-stat glass-well">
              <span className="progress-skill-stat__value">{dueCards.toLocaleString()}</span>
              <span className="progress-skill-stat__label">{t('skills.flashcard.due')}</span>
            </div>
            <div className="progress-skill-stat glass-well">
              <span className="progress-skill-stat__value">{starredCards.toLocaleString()}</span>
              <span className="progress-skill-stat__label">{t('skills.flashcard.starred')}</span>
            </div>
          </div>

          <div className="progress-skill-card__actions">
            <button
              type="button"
              className={dueCards > 0 ? 'btn-primary' : 'btn-secondary'}
              onClick={() => handleNavigate('/review')}
            >
              <span className="material-symbols-outlined">replay</span>
              {t('skills.flashcard.reviewCta')}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => handleNavigate('/decks')}
            >
              <span className="material-symbols-outlined">library_books</span>
              {t('skills.flashcard.decksCta')}
            </button>
          </div>
        </article>

        {/* Dictation & Shadowing Cards */}
        {LESSON_SKILLS.map((skillMeta) => {
          const skillData = skills?.[skillMeta.key] ?? {};
          const completedLessons = Number(skillData.completedLessons ?? 0);
          const inProgressLessons = Number(skillData.inProgressLessons ?? 0);
          const completedSegments = Number(skillData.completedSegments ?? 0);
          const averageScore = Number(skillData.averageScore ?? 0);
          const totalAttempts = Number(skillData.totalAttempts ?? 0);
          const totalStudyMinutes = Number(skillData.totalStudyMinutes ?? 0);
          const totalTrackedLessons = completedLessons + inProgressLessons;

          return (
            <article key={skillMeta.key} className="progress-skill-card glass-card">
              <div className="progress-skill-card__header">
                <div className="progress-skill-card__title-group">
                  <div className={`progress-skill-card__icon glass-thumb ${skillMeta.accentClass}`}>
                    <span className="material-symbols-outlined">{skillMeta.icon}</span>
                  </div>
                  <h3 className="progress-skill-card__title text-title-md">
                    {t(`skills.${skillMeta.key}.title`)}
                  </h3>
                </div>
                <span className={`badge ${skillMeta.badgeClass}`}>
                  {t(`skills.${skillMeta.key}.averageScore`)}: {averageScore.toFixed(1)}%
                </span>
              </div>

              <ProgressBar
                title={t(`skills.${skillMeta.key}.completionLabel`)}
                current={completedLessons}
                total={totalTrackedLessons}
              />

              <div className="progress-skill-card__stats">
                <div className="progress-skill-stat glass-well">
                  <span className="progress-skill-stat__value">
                    {completedLessons.toLocaleString()}
                  </span>
                  <span className="progress-skill-stat__label">
                    {t(`skills.${skillMeta.key}.completedLessons`)}
                  </span>
                </div>
                <div className="progress-skill-stat glass-well">
                  <span className="progress-skill-stat__value">
                    {inProgressLessons.toLocaleString()}
                  </span>
                  <span className="progress-skill-stat__label">
                    {t(`skills.${skillMeta.key}.inProgressLessons`)}
                  </span>
                </div>
                <div className="progress-skill-stat glass-well">
                  <span className="progress-skill-stat__value">
                    {completedSegments.toLocaleString()}
                  </span>
                  <span className="progress-skill-stat__label">
                    {t(`skills.${skillMeta.key}.completedSegments`)}
                  </span>
                </div>
                <div className="progress-skill-stat glass-well">
                  <span className="progress-skill-stat__value">
                    {totalAttempts.toLocaleString()}
                  </span>
                  <span className="progress-skill-stat__label">
                    {t(`skills.${skillMeta.key}.totalAttempts`)}
                  </span>
                </div>
              </div>

              <div className="progress-skill-card__footer">
                <span className="progress-skill-card__study-time text-body-sm">
                  <span className="material-symbols-outlined">schedule</span>
                  {t(`skills.${skillMeta.key}.studyMinutes`)}: {totalStudyMinutes.toLocaleString()}{' '}
                  {t('overview.units.minutes', { count: totalStudyMinutes })}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleNavigate('/lessons')}
                >
                  <span className="material-symbols-outlined">play_arrow</span>
                  {t(`skills.${skillMeta.key}.cta`)}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default SkillProgressSection;

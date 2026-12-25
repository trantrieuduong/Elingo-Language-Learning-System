import { useTranslation } from 'react-i18next';
import logoElingo from '../../assets/logo-elingo.png';
import './Footer.css';

/**
 * Footer component — simple glassmorphism footer.
 * @param {Function} onNavigate
 */
function Footer({ onNavigate }) {
  const { t } = useTranslation('nav');
  const docsUrl = import.meta.env.VITE_DOCS_URL;

  const handleNav = (path) => {
    if (onNavigate) onNavigate(path);
  };

  return (
    <footer className="footer glass-capsule">
      <div className="footer__inner container">
        <div className="footer__brand">
          <div className="footer__brand-header">
            <img src={logoElingo} alt="" aria-hidden="true" className="footer__brand-logo" />
            <span className="footer__brand-name">Elingo</span>
          </div>
          <p className="footer__tagline text-body-sm">{t('footer.tagline')}</p>
          <a
            href="mailto:support@elingo.pro"
            className="footer__nav-link footer__brand-link"
          >
            <span className="material-symbols-outlined footer__brand-link-icon" aria-hidden="true">
              mail
            </span>
            support@elingo.pro
          </a>
          <a
            href={docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="footer__nav-link footer__brand-link"
          >
            <span className="material-symbols-outlined footer__brand-link-icon" aria-hidden="true">
              menu_book
            </span>
            {t('footer.userGuide')}
          </a>
        </div>

        <nav className="footer__nav">
          <div className="footer__nav-group">
            <span className="footer__nav-heading text-label-md">{t('footer.learningGroup')}</span>
            <a
              href="/lessons"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/lessons');
              }}
            >
              {t('footer.lessons')}
            </a>
            <a
              href="/decks"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/decks');
              }}
            >
              {t('footer.vocabulary')}
            </a>
          </div>

          <div className="footer__nav-group">
            <span className="footer__nav-heading text-label-md">{t('footer.featuresGroup')}</span>
            <a
              href="/battle"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/battle');
              }}
            >
              {t('battle')}
            </a>
            <a
              href="/speaking"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/speaking');
              }}
            >
              {t('footer.speaking')}
            </a>
            <a
              href="/community"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/community');
              }}
            >
              {t('community')}
            </a>
          </div>

          <div className="footer__nav-group">
            <span className="footer__nav-heading text-label-md">{t('footer.accountGroup')}</span>
            <a
              href="/profile"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/profile');
              }}
            >
              {t('footer.profileLink')}
            </a>
            <a
              href="/gamification"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/gamification');
              }}
            >
              {t('footer.gamificationLink')}
            </a>
            <a
              href="/premium"
              className="footer__nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/premium');
              }}
            >
              {t('footer.premiumLink')}
            </a>
          </div>
        </nav>
      </div>

      <div className="footer__bottom container">
        <p className="text-body-sm" style={{ color: 'var(--color-text-disabled)' }}>
          {t('footer.copyright', { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}

export default Footer;

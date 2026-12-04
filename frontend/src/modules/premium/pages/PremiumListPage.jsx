import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import EmptyState from '../../../components/EmptyState/EmptyState';
import PageLoading from '../../../components/PageLoading/PageLoading';
import { formatPremiumPrice, getDurationParts } from '../../../utils/utils';
import { getPremiumPlansApi } from '../premiumApi';
import { getBestValuePlan, getPlanPriceMetrics } from '../utils/format';
import PremiumPlanCard from '../../../components/PremiumPlanCard/PremiumPlanCard';
import PremiumCheckoutModal from '../components/PremiumCheckoutModal/PremiumCheckoutModal';
import './PremiumListPage.css';

function PremiumListPage({ onNavigate }) {
  const { t, i18n } = useTranslation(['premium', 'home', 'common']);
  const { user } = useAuth();

  // Trạng thái danh sách gói Premium
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedPlanId, setSelectedPlanId] = useState(null);

  // Modal checkout
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchPlans = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getPremiumPlansApi();
        if (!isMounted) return;

        const list = response?.data || response;
        setPlans(Array.isArray(list) ? list : []);
      } catch {
        if (!isMounted) return;
        setError(t('common:loadError'));
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void fetchPlans();

    return () => {
      isMounted = false;
    };
  }, [retryCount, t]);

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  const handleSelectPlan = (plan) => {
    if (!user) {
      if (onNavigate) onNavigate('/login');
      return;
    }
    setSelectedPlanForCheckout(plan);
  };

  const freePlan = {
    id: 'free',
    name: t('home:pricing.basic.name'),
    price: 0,
    currency: 'VND',
    durationDays: 0,
    description: t('home:pricing.basic.description'),
  };

  const paidPlans = plans
    .filter((plan) => Number(plan.price) > 0)
    .sort((a, b) => Number(a.durationDays) - Number(b.durationDays));

  const bestValuePlan = getBestValuePlan(paidPlans);
  const priceMetrics = getPlanPriceMetrics(paidPlans);
  const selectedPaidPlan =
  paidPlans.find((plan) => plan.id === selectedPlanId) ?? bestValuePlan;

  const selectedMetric = selectedPaidPlan ? priceMetrics[selectedPaidPlan.id] : null;
  const selectedMonthlyPriceLabel =
    selectedPaidPlan && selectedMetric && selectedMetric.months > 1
      ? t('plan.perMonth', {
          price: formatPremiumPrice(
            Math.round(selectedMetric.pricePerMonth),
            selectedPaidPlan.currency,
            i18n.resolvedLanguage
          ),
        })
      : undefined;
  const selectedSavingsLabel = selectedMetric?.savingsPercent
    ? t('plan.savePercent', { percent: selectedMetric.savingsPercent })
    : undefined;

  const durationSelector =
    paidPlans.length > 1 ? (
      <div
        className="premium-page__duration-selector glass-well"
        role="radiogroup"
        
      >
        {paidPlans.map((plan) => {
          const { unit, count } = getDurationParts(plan.durationDays);
          const isSelected = plan.id === selectedPaidPlan?.id;
          const isBest = plan.id === bestValuePlan?.id;
          const optionMetric = priceMetrics[plan.id];

          return (
            <div key={plan.id} className="premium-page__duration-item">
              <button
                type="button"
                className={`premium-page__duration-option ${
                  isSelected ? 'premium-page__duration-option--active glass-thumb' : 'glass-pill'
                }`}
                onClick={() => setSelectedPlanId(plan.id)}
              >
                {isBest && (
                  <span className="material-symbols-outlined premium-page__duration-star">
                    workspace_premium
                  </span>
                )}
                {t(`plan.duration.${unit}`, { count })}
              </button>
              {Boolean(optionMetric?.savingsPercent) && (
                <span className="premium-page__duration-save badge--mint">
                  -{optionMetric.savingsPercent}%
                </span>
              )}
            </div>
          );
        })}
      </div>
    ) : null;

  const renderContent = () => {
    if (loading) {
      return <PageLoading />;
    }

    if (error) {
      return (
        <EmptyState
          icon="error"
          isError
          description={error}
          actionLabel={t('common:retry')}
          onAction={handleRetry}
        />
      );
    }

    if (plans.length === 0) {
      return (
        <EmptyState
          icon="workspace_premium"
          title={t('plans.emptyTitle')}
          description={t('plans.emptyDescription')}
        />
      );
    }

    return (
      <>
        <div className="premium-page__notice glass-card" role="note">
          <span className="material-symbols-outlined premium-page__notice-icon">
            info
          </span>
          <span className="premium-page__notice-text text-body-md">
            {t('plans.accumulationNote')}
          </span>
        </div>

        <div
          className={`premium-page__grid ${
            !selectedPaidPlan ? 'premium-page__grid--single' : ''
          }`}
        >
          <PremiumPlanCard
            plan={freePlan}
            features={t('home:pricing.basic.features', { returnObjects: true })}
            popularLabel={t('home:pricing.popularFree')}
            buttonLabel={!user ? t('home:pricing.basic.btn') : undefined}
            onSelect={!user ? () => onNavigate?.('/signup') : undefined}
          />

          {selectedPaidPlan && (
            <PremiumPlanCard
              plan={{
                ...selectedPaidPlan,
                description: t('home:pricing.pro.description'),
              }}
              isFeatured
              features={t('home:pricing.pro.features', { returnObjects: true })}
              popularLabel={
                selectedPaidPlan.id === bestValuePlan?.id ? t('plans.bestValue') : undefined
              }
              monthlyPriceLabel={selectedMonthlyPriceLabel}
              savingsLabel={selectedSavingsLabel}
              planSelector={durationSelector}
              buttonLabel={user ? t('plan.upgrade') : t('home:pricing.pro.btn')}
              onSelect={() => handleSelectPlan(selectedPaidPlan)}
            />
          )}
        </div>
      </>
    );
  };

  return (
    <main className="premium-page">
      {renderContent()}

      {selectedPlanForCheckout && (
        <PremiumCheckoutModal
          plan={selectedPlanForCheckout}
          onClose={() => setSelectedPlanForCheckout(null)}
          onNavigate={onNavigate}
        />
      )}
    </main>
  );
}

export default PremiumListPage;

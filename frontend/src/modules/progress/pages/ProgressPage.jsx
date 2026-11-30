import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState/EmptyState';
import PageLoading from '../../../components/PageLoading/PageLoading';
import Toast from '../../../components/Toast/Toast';
import DailyActivityChart from '../components/DailyActivityChart/DailyActivityChart';
import ProgressOverviewCards from '../components/ProgressOverviewCards/ProgressOverviewCards';
import SkillProgressSection from '../components/SkillProgressSection/SkillProgressSection';
import {
  getDailyStudyProgressApi,
  getProgressOverviewApi,
  getSkillProgressApi,
} from '../progressApi';
import './ProgressPage.css';

const DEFAULT_DAYS = 7;

function ProgressPage({ onNavigate }) {
  const { t } = useTranslation('progress');
  const { t: tCommon } = useTranslation('common');

  // States dữ liệu
  const [overview, setOverview] = useState(null);
  const [skills, setSkills] = useState(null);
  const [dailyProgress, setDailyProgress] = useState([]);

  // States filter & tải dữ liệu
  const [selectedDays, setSelectedDays] = useState(DEFAULT_DAYS);
  const [loading, setLoading] = useState(true);
  const [isDailyLoading, setIsDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState('');
  const [error, setError] = useState(null);
  const [fetchRequest, setFetchRequest] = useState({ count: 0, days: DEFAULT_DAYS });

  // Ref chống race condition khi đổi khoảng ngày liên tục
  const dailyRequestRef = useRef(0);
  const pendingDaysRef = useRef(DEFAULT_DAYS);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getProgressOverviewApi(),
      getSkillProgressApi(),
      getDailyStudyProgressApi(fetchRequest.days),
    ])
      .then(([overviewRes, skillsRes, dailyRes]) => {
        if (cancelled) return;
        if (!overviewRes?.success || !skillsRes?.success || !dailyRes?.success) {
          const apiMessage = overviewRes?.message || skillsRes?.message || dailyRes?.message;
          setError(apiMessage ? { message: apiMessage } : { useDefault: true });
          return;
        }
        setOverview(overviewRes.data ?? {});
        setSkills(skillsRes.data ?? {});
        setDailyProgress(Array.isArray(dailyRes.data) ? dailyRes.data : []);
      })
      .catch(() => {
        if (!cancelled) setError({ useDefault: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchRequest]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setFetchRequest((prev) => ({ count: prev.count + 1, days: selectedDays }));
  };

  const handleDaysChange = async (days) => {
    if (days === pendingDaysRef.current) return;

    // Nếu người dùng bấm quay lại đúng khoảng ngày đang hiển thị (7-90-7) khi request khác đang chờ,
    // hủy hiệu lực request cũ và giữ nguyên dữ liệu hiện tại
    if (days === selectedDays) {
      dailyRequestRef.current += 1;
      pendingDaysRef.current = selectedDays;
      setIsDailyLoading(false);
      setDailyError('');
      return;
    }

    // Tăng request id - mọi response từ request cũ hơn sẽ bị bỏ qua
    const requestId = ++dailyRequestRef.current;
    pendingDaysRef.current = days;

    setIsDailyLoading(true);
    setDailyError('');
    try {
      const dailyRes = await getDailyStudyProgressApi(days);

      // Chỉ commit nếu đây vẫn là request mới nhất
      if (requestId !== dailyRequestRef.current) return;

      if (dailyRes?.success) {
        setSelectedDays(days);
        setDailyProgress(Array.isArray(dailyRes.data) ? dailyRes.data : []);
      } else {
        pendingDaysRef.current = selectedDays;// khôi phục giá trị đang chờ về giá trị đã được chọn thành công trước đó (để cho reload) 
        setDailyError(dailyRes?.message || tCommon('loadError'));
      }
    } catch {
      if (requestId !== dailyRequestRef.current) return;
      pendingDaysRef.current = selectedDays;
      setDailyError(tCommon('loadError'));
    } finally {
      // Chỉ tắt loading nếu đây vẫn là request mới nhất
      if (requestId === dailyRequestRef.current) {
        setIsDailyLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <main className="progress-page container">
        <PageLoading />
      </main>
    );
  }

  if (error) {
    return (
      <main className="progress-page container">
        <EmptyState
          icon="error"
          isError={true}
          description={error.useDefault ? tCommon('loadError') : error.message}
          actionLabel={tCommon('retry')}
          onAction={handleRetry}
        />
      </main>
    );
  }

  return (
    <main className="progress-page container">
      <header className="progress-page__header glass-capsule">
        <div className="progress-page__header-icon glass-thumb">
          <span className="material-symbols-outlined">trending_up</span>
        </div>
        <div className="progress-page__header-text">
          <h1 className="progress-page__title text-headline-lg">{t('header.title')}</h1>
          <p className="progress-page__subtitle text-body-md">{t('header.subtitle')}</p>
        </div>
      </header>

      <ProgressOverviewCards overview={overview} />

      <SkillProgressSection skills={skills} onNavigate={onNavigate} />

      <DailyActivityChart
        data={dailyProgress}
        selectedDays={selectedDays}
        onDaysChange={handleDaysChange}
        isLoading={isDailyLoading}
      />

      <Toast message={dailyError} variant="error" onDismiss={() => setDailyError('')} />
    </main>
  );
}

export default ProgressPage;

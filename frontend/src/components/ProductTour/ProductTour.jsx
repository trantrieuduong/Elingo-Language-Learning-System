import { useCallback, useEffect, useRef } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getProductTourStatusApi, markProductTourSeenApi } from '../../modules/user/profileApi';
import { INITIAL_ONBOARDING_VERSION, resolveRouteTour } from './tourConfig';
import './ProductTour.css';

export const TOUR_VERSION = INITIAL_ONBOARDING_VERSION;
export const NEW_USER_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const TOUR_STORAGE_KEY = 'elingo_product_tour_version';
const TOUR_EVENT_NAME = 'elingo:start-product-tour';

/**
 * Trigger the interactive product tour from anywhere in the app.
 */
export function triggerProductTour() {
  window.dispatchEvent(new CustomEvent(TOUR_EVENT_NAME));
}

export function getTourStorageKey(tourKey = TOUR_VERSION) {
  return tourKey === TOUR_VERSION ? TOUR_STORAGE_KEY : `elingo_product_tour_${tourKey}`;
}

function hasCompletedTourLocally(tourKey = TOUR_VERSION) {
  return localStorage.getItem(getTourStorageKey(tourKey)) === tourKey;
}

function markTourCompletedLocally(tourKey = TOUR_VERSION) {
  localStorage.setItem(getTourStorageKey(tourKey), tourKey);
}

export function isWithinNewUserThreshold(createdAt, nowMs = Date.now()) {
  if (!createdAt) return false;
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return false;
  const ageMs = nowMs - createdMs;
  // nowMs: giờ trên trình duyệt của người dùng
  // createdMs: thời điểm tạo tài khoản từ server
  return ageMs >= -60000 && ageMs <= NEW_USER_THRESHOLD_MS;
  // nếu đồng hồ trên máy tính/điện thoại người dùng chạy chậm hơn giờ server vài giây
  // nowMs - createdMs ra số âm
  // Nếu chặn cứng ageMs >= 0 -> loại oan và không thấy tour
}

function isElementVisible(selector) {
  if (!selector) return true;
  const el = document.querySelector(selector);
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  // trả về kích thước (width, height) và vị trí (top, left, right, bottom)
  //  của phần tử HTML trên màn hình
  return rect.width > 0 && rect.height > 0;// phần tử có đang thực sự hiển thị hay không
}

/**
 * Interactive Product Tour using driver.js + per-route versioned localStorage + Redis cache.
 *
 * @param {string} currentPath
 */
function ProductTour({ currentPath }) {
  const { t } = useTranslation('common');
  const { user, loading: authLoading } = useAuth();
  const driverRef = useRef(null);
  const userRef = useRef(user);
  const currentPathRef = useRef(currentPath);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    currentPathRef.current = currentPath;
  }, [currentPath]);

  const persistTourCompletion = useCallback((tourKey) => {
    markTourCompletedLocally(tourKey);
    if (userRef.current) {
      void markProductTourSeenApi(tourKey).catch(() => {
        // Non-blocking: localStorage already records completion on this device
      });
    }
  }, []);

  const startTour = useCallback(
    (tourOverride = null) => {
      if (driverRef.current) {
        driverRef.current.destroy();
        driverRef.current = null;
      }

      const activeTour =
        tourOverride ?? resolveRouteTour(currentPathRef.current) ?? resolveRouteTour('/');
      if (!activeTour) return;

      const visibleSteps = activeTour
        .getSteps(t)
        .filter((step) => isElementVisible(step.element));

      const driverObj = driver({
        showProgress: true,
        animate: true,
        smoothScroll: true,
        allowClose: true,
        overlayOpacity: 0.45,
        stagePadding: 8,
        stageRadius: 16,
        popoverClass: 'elingo-tour-popover',
        nextBtnText: t('tour.next'),
        prevBtnText: t('tour.prev'),
        doneBtnText: t('tour.done'),
        progressText: t('tour.progress', { current: '{{current}}', total: '{{total}}' }),
        onDestroyed: () => {
          persistTourCompletion(activeTour.tourKey);
          driverRef.current = null;
        },
        steps: visibleSteps,
      });

      driverRef.current = driverObj;
      driverObj.drive();
    },
    [t, persistTourCompletion]
  );

  useEffect(() => {
    const handleStartTour = () => {
      startTour();
    };
    window.addEventListener(TOUR_EVENT_NAME, handleStartTour);
    return () => {
      window.removeEventListener(TOUR_EVENT_NAME, handleStartTour);
    };
  }, [startTour]);

  useEffect(() => {
    const destroyActiveTour = () => {
      if (driverRef.current) {
        driverRef.current.destroy();// Tắt giao diện của thư viện driver.js
        driverRef.current = null;// Xóa tham chiếu trong React ref
      }
    };

    window.addEventListener('popstate', destroyActiveTour);

    return () => {
      window.removeEventListener('popstate', destroyActiveTour);
      destroyActiveTour();
    };
  }, [currentPath]);

  useEffect(() => {
    const routeTour = resolveRouteTour(currentPath);
    if (authLoading || !user || !routeTour || hasCompletedTourLocally(routeTour.tourKey)) {
      return undefined;
    }

    let isCancelled = false;
    let timerId = null;

    const scheduleTour = () => {
      timerId = window.setTimeout(() => {
        if (!isCancelled && !hasCompletedTourLocally(routeTour.tourKey)) {
          startTour(routeTour);
        }
      }, 450);
    };

    void getProductTourStatusApi(routeTour.tourKey)
      .then((res) => {
        if (isCancelled) return;
        const status = res?.data;
        if (!status) return;

        if (status.seen) {
          markTourCompletedLocally(routeTour.tourKey);
          return;
        }

        if (!isWithinNewUserThreshold(status.userCreatedAt)) {
          markTourCompletedLocally(routeTour.tourKey);
          return;
        }

        scheduleTour();
      })
      .catch(() => {
        // Do not auto-pop tour if status check fails
      });

    return () => {
      isCancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      if (driverRef.current) {
        driverRef.current.destroy();
        driverRef.current = null;
      }
    };
  }, [authLoading, currentPath, user, startTour]);

  return null;
}

export default ProductTour;

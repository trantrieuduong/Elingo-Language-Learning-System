import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PremiumCheckoutModal from '../../../../src/modules/premium/components/PremiumCheckoutModal/PremiumCheckoutModal';
import * as premiumApi from '../../../../src/modules/premium/premiumApi';
import { tr } from '../../../utils/i18n';

vi.mock('../../../../src/modules/premium/premiumApi');

describe('PremiumCheckoutModal component', () => {
  const defaultPlan = {
    id: 1,
    name: 'Pro Monthly',
    price: 99000,
    currency: 'VND',
  };

  const defaultProps = {
    plan: defaultPlan,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    onNavigate: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders checkout details when initialization succeeds', async () => {
    premiumApi.createPremiumCheckoutApi.mockResolvedValueOnce({
      success: true,
      data: {
        transactionId: 123,
        qrCodeUrl: 'https://example.com/qr.png',
        amount: 99000,
        currency: 'VND',
        providerRefCode: 'ELINGO123',
        bankAccount: '0123456789',
        bankAccountName: 'ELINGO',
        bankName: 'VCB',
      },
    });

    render(<PremiumCheckoutModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText('ELINGO123')).toBeInTheDocument();
    });
    expect(screen.getByText('Pro Monthly')).toBeInTheDocument();
    expect(screen.getByAltText('VietQR Payment Code')).toBeInTheDocument();
  });

  it('displays API RATE_LIMIT_EXCEEDED message when checkout is rate-limited', async () => {
    const rateLimitMessage = tr('api:error.RATE_LIMIT_EXCEEDED');
    premiumApi.createPremiumCheckoutApi.mockRejectedValueOnce({
      response: {
        status: 429,
        data: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: rateLimitMessage,
        },
      },
      message: rateLimitMessage,
    });

    render(<PremiumCheckoutModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(rateLimitMessage)).toBeInTheDocument();
    });
    expect(screen.queryByText(tr('premium:checkout.createError'))).not.toBeInTheDocument();
  });

  it('falls back to the shared API unknown error on generic or network errors', async () => {
    premiumApi.createPremiumCheckoutApi.mockRejectedValueOnce(new Error('Network Error'));

    render(<PremiumCheckoutModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(tr('api:common.UNKNOWN_ERROR'))).toBeInTheDocument();
    });
  });

  it('displays translated API error message for other API error codes like INTERNAL_SERVER_ERROR', async () => {
    const serverErrorMessage = tr('api:error.INTERNAL_SERVER_ERROR');
    premiumApi.createPremiumCheckoutApi.mockRejectedValueOnce({
      response: {
        status: 500,
        data: {
          code: 'INTERNAL_SERVER_ERROR',
          message: serverErrorMessage,
        },
      },
    });

    render(<PremiumCheckoutModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(serverErrorMessage)).toBeInTheDocument();
    });
  });

  it('retries checkout initialization when Retry button is clicked', async () => {
    const rateLimitMessage = tr('api:error.RATE_LIMIT_EXCEEDED');
    premiumApi.createPremiumCheckoutApi
      .mockRejectedValueOnce({
        response: {
          status: 429,
          data: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: rateLimitMessage,
          },
        },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          transactionId: 456,
          providerRefCode: 'ELINGO456',
          amount: 99000,
          currency: 'VND',
        },
      });

    render(<PremiumCheckoutModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(rateLimitMessage)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: tr('common:retry') }));

    await waitFor(() => {
      expect(screen.getByText('ELINGO456')).toBeInTheDocument();
    });
    expect(premiumApi.createPremiumCheckoutApi).toHaveBeenCalledTimes(2);
  });
});

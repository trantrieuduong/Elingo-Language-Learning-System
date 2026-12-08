import { describe, it, expect } from 'vitest';
import { getAdminErrorMessage } from '@/modules/admin/utils/adminError';

describe('getAdminErrorMessage', () => {
  it('prefers normalized response.data.message from apiClient', () => {
    const err = {
      message: 'Raw axios message',
      response: {
        data: {
          message: 'Normalized i18n message',
          error: { message: 'Legacy raw message' },
        },
      },
    };
    expect(getAdminErrorMessage(err, 'Fallback')).toBe('Normalized i18n message');
  });

  it('falls back to err.message when response.data.message is absent', () => {
    const err = new Error('Network error');
    expect(getAdminErrorMessage(err, 'Fallback')).toBe('Network error');
  });

  it('falls back to response.data.error.message when root message and err.message are absent', () => {
    const err = {
      response: { data: { error: { message: 'Nested error message' } } },
    };
    expect(getAdminErrorMessage(err, 'Fallback')).toBe('Nested error message');
  });

  it('returns fallback when error has no message or is nullish', () => {
    expect(getAdminErrorMessage({}, 'Fallback')).toBe('Fallback');
    expect(getAdminErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(getAdminErrorMessage(undefined, 'Fallback')).toBe('Fallback');
  });

  it('returns string error directly or fallback if empty', () => {
    expect(getAdminErrorMessage('Direct error', 'Fallback')).toBe('Direct error');
    expect(getAdminErrorMessage('', 'Fallback')).toBe('Fallback');
  });
});

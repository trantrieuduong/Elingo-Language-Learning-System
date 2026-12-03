import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  isValidIsoDate,
  readAdminQueryParams,
  buildAdminQueryString,
  useAdminQuerySync,
} from '@/modules/admin/hooks/useAdminQuerySync';

const TEST_SCHEMA = {
  keyword: { defaultValue: '' },
  status: { defaultValue: '', allowedValues: ['', 'PUBLISHED', 'DRAFT'] },
  tab: { defaultValue: 'all', allowedValues: ['all', 'archived'] },
  createdFrom: { type: 'date', defaultValue: '' },
  createdTo: { type: 'date', defaultValue: '', dateRangeFrom: 'createdFrom' },
  page: { type: 'page', defaultValue: 1 },
};

describe('useAdminQuerySync', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/admin/lessons');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('readAdminQueryParams parses valid values and falls back for invalid ones', () => {
    const parsed = readAdminQueryParams(
      TEST_SCHEMA,
      '?keyword=hello&status=INVALID&tab=archived&page=3',
    );

    expect(parsed).toEqual({
      keyword: 'hello',
      status: '',
      tab: 'archived',
      createdFrom: '',
      createdTo: '',
      page: 3,
    });

    const invalidPage = readAdminQueryParams(TEST_SCHEMA, '?page=0');
    expect(invalidPage.page).toBe(1);

    const nonNumericPage = readAdminQueryParams(TEST_SCHEMA, '?page=abc');
    expect(nonNumericPage.page).toBe(1);
  });

  it('buildAdminQueryString omits default and empty values', () => {
    expect(
      buildAdminQueryString(TEST_SCHEMA, {
        keyword: '',
        status: '',
        tab: 'all',
        page: 1,
      }),
    ).toBe('');

    expect(
      buildAdminQueryString(TEST_SCHEMA, {
        keyword: 'ielts',
        status: 'PUBLISHED',
        tab: 'all',
        page: 2,
      }),
    ).toBe('keyword=ielts&status=PUBLISHED&page=2');
  });

  it('syncs values to URL via replaceState while preserving history.state', () => {
    window.history.replaceState({ previousPath: '/admin' }, '', '/admin/lessons');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    const { rerender } = renderHook(
      ({ values }) =>
        useAdminQuerySync({
          schema: TEST_SCHEMA,
          values,
        }),
      {
        initialProps: {
          values: { keyword: '', status: '', tab: 'all', page: 1 },
        },
      },
    );

    expect(replaceSpy).not.toHaveBeenCalled();

    rerender({
      values: { keyword: 'grammar', status: 'PUBLISHED', tab: 'all', page: 2 },
    });

    expect(replaceSpy).toHaveBeenCalledWith(
      { previousPath: '/admin' },
      '',
      '/admin/lessons?keyword=grammar&status=PUBLISHED&page=2',
    );
    expect(window.location.search).toBe('?keyword=grammar&status=PUBLISHED&page=2');

    rerender({
      values: { keyword: '', status: '', tab: 'all', page: 1 },
    });
    expect(window.location.search).toBe('');
  });

  it('skips resetPage on initial mount and calls resetPage(1) on subsequent filter changes', () => {
    const resetPage = vi.fn();

    const { rerender } = renderHook(
      ({ keyword, page }) =>
        useAdminQuerySync({
          schema: TEST_SCHEMA,
          values: { keyword, status: '', tab: 'all', page },
          resetPage,
          resetDeps: [keyword],
        }),
      {
        initialProps: { keyword: 'init', page: 3 },
      },
    );

    expect(resetPage).not.toHaveBeenCalled();

    rerender({ keyword: 'next', page: 3 });
    expect(resetPage).toHaveBeenCalledTimes(1);
    expect(resetPage).toHaveBeenCalledWith(1);
  });

  it('invokes onPopState with parsed params on browser popstate event', () => {
    const onPopState = vi.fn();
    const resetPage = vi.fn();

    renderHook(() =>
      useAdminQuerySync({
        schema: TEST_SCHEMA,
        values: { keyword: '', status: '', tab: 'all', page: 1 },
        onPopState,
        resetPage,
        resetDeps: [''],
      }),
    );

    act(() => {
      window.history.replaceState(null, '', '/admin/lessons?status=DRAFT&page=4');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(onPopState).toHaveBeenCalledWith({
      keyword: '',
      status: 'DRAFT',
      tab: 'all',
      createdFrom: '',
      createdTo: '',
      page: 4,
    });
    expect(resetPage).not.toHaveBeenCalled();
  });

  it('validates ISO dates and rejects non-existent calendar dates', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-31')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026/02/01')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);

    const parsedInvalidDate = readAdminQueryParams(
      TEST_SCHEMA,
      '?createdFrom=2026-02-31&createdTo=2026-03-10',
    );
    expect(parsedInvalidDate.createdFrom).toBe('');
    expect(parsedInvalidDate.createdTo).toBe('2026-03-10');
  });

  it('resets date range pair when from date is after to date', () => {
    const parsedInvertedRange = readAdminQueryParams(
      TEST_SCHEMA,
      '?createdFrom=2026-12-10&createdTo=2026-12-01',
    );
    expect(parsedInvertedRange.createdFrom).toBe('');
    expect(parsedInvertedRange.createdTo).toBe('');

    const parsedValidRange = readAdminQueryParams(
      TEST_SCHEMA,
      '?createdFrom=2026-12-01&createdTo=2026-12-10',
    );
    expect(parsedValidRange.createdFrom).toBe('2026-12-01');
    expect(parsedValidRange.createdTo).toBe('2026-12-10');
  });

  it('handles resetDeps length changes across rerenders without React hook errors', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const resetPage = vi.fn();

    const { rerender } = renderHook(
      ({ resetDeps }) =>
        useAdminQuerySync({
          schema: TEST_SCHEMA,
          values: { keyword: '', status: '', tab: 'all', page: 2 },
          resetPage,
          resetDeps,
        }),
      {
        initialProps: { resetDeps: ['alpha'] },
      },
    );

    rerender({ resetDeps: ['alpha', 'PUBLISHED', 'all', '2026-01-01'] });
    rerender({ resetDeps: ['beta'] });

    const hookSizeErrors = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((arg) => String(arg).includes('changed size between renders'))
    );
    expect(hookSizeErrors).toHaveLength(0);
    expect(resetPage).toHaveBeenCalledTimes(2);
    expect(resetPage).toHaveBeenNthCalledWith(1, 1);
    expect(resetPage).toHaveBeenNthCalledWith(2, 1);
  });
});

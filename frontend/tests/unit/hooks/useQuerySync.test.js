import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  readQueryParams,
  buildQueryString,
  reconcileSelectedIds,
  useQuerySync,
} from '@/hooks/useQuerySync';

const TEST_SCHEMA = {
  tab: {
    defaultValue: 'system-decks',
    allowedValues: ['system-decks', 'community-decks', 'my-decks'],
  },
  q: { defaultValue: '' },
  cefrIds: {
    param: 'cefr',
    type: 'ids',
    defaultValue: [],
    when: (values) => values.tab === 'system-decks',
  },
  page: { type: 'page', defaultValue: 1 },
};

describe('hooks/useQuerySync', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/lessons');
  });

  describe('readQueryParams', () => {
    it('parses strings, positive pages, allowedValues, and comma/multi ids', () => {
      const parsed = readQueryParams(
        TEST_SCHEMA,
        '?tab=community-decks&q=travel&cefr=1,2&cefr=A1&page=3'
      );

      expect(parsed).toEqual({
        tab: 'community-decks',
        q: 'travel',
        cefrIds: [1, 2, 'A1'],
        page: 3,
      });
    });

    it('falls back to defaults for invalid page or disallowed values', () => {
      const parsed = readQueryParams(TEST_SCHEMA, '?tab=invalid&page=-5');

      expect(parsed).toEqual({
        tab: 'system-decks',
        q: '',
        cefrIds: [],
        page: 1,
      });
    });
  });

  describe('buildQueryString', () => {
    it('omits defaults, empty values, and conditional params when predicate fails', () => {
      const qs = buildQueryString(TEST_SCHEMA, {
        tab: 'community-decks',
        q: '  hello  ',
        cefrIds: [1, 2],
        page: 2,
      });

      expect(qs).toBe('tab=community-decks&q=hello&page=2');
    });

    it('includes specified default keys when includeDefaults is provided', () => {
      const qs = buildQueryString(
        TEST_SCHEMA,
        { tab: 'system-decks', q: '', cefrIds: [], page: 1 },
        { includeDefaults: ['tab'] }
      );

      expect(qs).toBe('tab=system-decks');
    });
  });

  describe('reconcileSelectedIds', () => {
    it('maps names and numeric strings to option _id without duplicates', () => {
      const options = [
        { _id: 1, name: 'A1' },
        { _id: 2, name: 'B1' },
      ];

      expect(reconcileSelectedIds(['a1', '1', 'B1'], options)).toEqual([1, 2]);
    });
  });

  describe('useQuerySync hook', () => {
    it('syncs values to URL via replaceState when pathname matches', () => {
      const replaceSpy = vi.spyOn(window.history, 'replaceState');

      const { result } = renderHook(
        ({ values }) =>
          useQuerySync({
            pathname: '/lessons',
            schema: TEST_SCHEMA,
            values,
            resetPage: vi.fn(),
            resetDeps: [values.q],
          }),
        {
          initialProps: {
            values: { tab: 'system-decks', q: 'grammar', cefrIds: [1], page: 2 },
          },
        }
      );

      expect(window.location.search).toBe('?q=grammar&cefr=1&page=2');
      expect(result.current.buildReturnUrl()).toBe('/lessons?q=grammar&cefr=1&page=2');
      expect(replaceSpy).toHaveBeenCalled();

      replaceSpy.mockRestore();
    });

    it('does not reset page on initial mount, but resets page when resetDeps change', () => {
      const resetPage = vi.fn();

      const { rerender } = renderHook(
        ({ q, page }) =>
          useQuerySync({
            pathname: '/lessons',
            schema: TEST_SCHEMA,
            values: { tab: 'system-decks', q, cefrIds: [], page },
            resetPage,
            resetDeps: [q],
          }),
        { initialProps: { q: 'init', page: 3 } }
      );

      expect(resetPage).not.toHaveBeenCalled();

      rerender({ q: 'updated', page: 3 });
      expect(resetPage).toHaveBeenCalledWith(1);
    });

    it('handles popstate without triggering resetPage or extra replaceState', () => {
      const onPopState = vi.fn();
      const resetPage = vi.fn();

      const { rerender } = renderHook(
        ({ q, page }) =>
          useQuerySync({
            pathname: '/lessons',
            schema: TEST_SCHEMA,
            values: { tab: 'system-decks', q, cefrIds: [], page },
            resetPage,
            resetDeps: [q],
            onPopState,
          }),
        { initialProps: { q: 'one', page: 2 } }
      );

      act(() => {
        window.history.pushState({}, '', '/lessons?q=two&page=4');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      expect(onPopState).toHaveBeenCalledWith({
        tab: 'system-decks',
        q: 'two',
        cefrIds: [],
        page: 4,
      });

      rerender({ q: 'two', page: 4 });
      expect(resetPage).not.toHaveBeenCalled();
    });
  });
});

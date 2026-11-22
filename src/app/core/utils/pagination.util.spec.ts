import { DEFAULT_PAGE_REQUEST, type PageRequest } from '@core/models/pagination.model';
import {
  fromApiResponse,
  matchesQuery,
  mockApiList,
  paginate,
  toApiListParams,
} from './pagination.util';

const request = (patch: Partial<PageRequest> = {}): PageRequest => ({
  ...DEFAULT_PAGE_REQUEST,
  ...patch,
});

const NUMBERS = Array.from({ length: 23 }, (_, i) => i + 1);

describe('toApiListParams', () => {
  it('converts the page index into the record offset', () => {
    expect(toApiListParams(request({ pageIndex: 2, pageSize: 10 }))).toEqual({
      desde: 20,
      registropp: 10,
    });
  });

  it('sends the trimmed search only when there is one', () => {
    expect(toApiListParams(request({ query: '  grupo ' })).busqueda).toBe('grupo');
    expect(toApiListParams(request({ query: '   ' }))).not.toHaveProperty('busqueda');
  });
});

describe('fromApiResponse', () => {
  it('converts the record offset into the page index', () => {
    const page = fromApiResponse({ items: [1], page: { desde: 50, registropp: 25, total: 60 } });
    expect(page).toEqual({ items: [1], total: 60, pageIndex: 2, pageSize: 25 });
  });

  it('falls back to the default page size for unsupported values', () => {
    const page = fromApiResponse({ items: [], page: { desde: 0, registropp: 7, total: 0 } });
    expect(page.pageSize).toBe(DEFAULT_PAGE_REQUEST.pageSize);
  });
});

describe('matchesQuery', () => {
  const fields = (text: string) => [text, null];

  it('ignores case and accents', () => {
    expect(matchesQuery('Anatomía Ocular', 'anatomia', fields)).toBe(true);
    expect(matchesQuery('Anatomia', 'ANATOMÍA', fields)).toBe(true);
  });

  it('matches everything with an empty query and nothing unrelated', () => {
    expect(matchesQuery('x', '  ', fields)).toBe(true);
    expect(matchesQuery('Radiología', 'neuro', fields)).toBe(false);
  });
});

describe('mockApiList', () => {
  it('returns the requested slice with the total', () => {
    const response = mockApiList(NUMBERS, { desde: 10, registropp: 10 });
    expect(response.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(response.page).toEqual({ desde: 10, registropp: 10, total: 23 });
  });

  it('filters before paginating and counts only the matches', () => {
    const items = ['Grupo A', 'Grupo B', 'Otro'];
    const response = mockApiList(items, { desde: 0, registropp: 5, busqueda: 'grupo' }, (i) => [i]);
    expect(response.items).toEqual(['Grupo A', 'Grupo B']);
    expect(response.page.total).toBe(2);
  });

  it('moves back to the last page when the offset is out of range', () => {
    const response = mockApiList(NUMBERS, { desde: 30, registropp: 10 });
    expect(response.page.desde).toBe(20);
    expect(response.items).toEqual([21, 22, 23]);
  });

  it('returns an empty first page when there are no items', () => {
    expect(mockApiList([], { desde: 20, registropp: 10 }).page).toEqual({
      desde: 0,
      registropp: 10,
      total: 0,
    });
  });
});

describe('paginate', () => {
  it('goes through the API contract and returns a UI page', () => {
    expect(paginate(NUMBERS, request({ pageIndex: 4, pageSize: 5 }))).toEqual({
      items: [21, 22, 23],
      total: 23,
      pageIndex: 4,
      pageSize: 5,
    });
  });
});

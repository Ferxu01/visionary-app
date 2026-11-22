import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { PageRequest } from '@core/models/pagination.model';
import { type PagedList, pagedList } from './paged-list';
import { paginate } from './pagination.util';

const NAMES = ['Ana', 'Bea', 'Carlos', 'Dani', 'Eva', 'Félix', 'Gema'];

function create<T>(factory: () => PagedList<T>): PagedList<T> {
  return TestBed.runInInjectionContext(factory);
}

const settle = () => TestBed.inject(ApplicationRef).whenStable();

describe('pagedList', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('loads the first page with the default request', async () => {
    const list = create(() => pagedList({ load: (request) => paginate(NAMES, request) }));
    await settle();

    expect(list.page()).toEqual({ items: NAMES, total: 7, pageIndex: 0, pageSize: 10 });
  });

  it('changes page and size', async () => {
    const list = create(() => pagedList({ load: (request) => paginate(NAMES, request) }));
    list.setPage({ pageIndex: 1, pageSize: 5, length: 7 });
    await settle();

    expect(list.page().items).toEqual(['Félix', 'Gema']);
    expect(list.page().pageIndex).toBe(1);
  });

  it('goes back to the first page when the search changes', async () => {
    const requests: PageRequest[] = [];
    const list = create(() =>
      pagedList({
        load: (request) => {
          requests.push(request);
          return paginate(NAMES, request, (name) => [name]);
        },
      }),
    );
    list.setPage({ pageIndex: 1, pageSize: 5, length: 7 });
    await settle();
    list.setQuery('a');
    await settle();

    expect(requests.at(-1)).toEqual({ pageIndex: 0, pageSize: 5, query: 'a' });
    expect(list.page().items).toEqual(['Ana', 'Bea', 'Carlos', 'Dani', 'Eva']);
  });

  it('does not reload when the request does not change', async () => {
    let calls = 0;
    const list = create(() =>
      pagedList({
        load: (request) => {
          calls++;
          return paginate(NAMES, request);
        },
      }),
    );
    await settle();
    list.setQuery('');
    await settle();

    expect(calls).toBe(1);
  });

  it('reloads when the key changes and waits while it is null', async () => {
    const key = signal<string[] | null>(null);
    const list = create(() =>
      pagedList({ key: () => key(), load: (request, items) => paginate(items, request) }),
    );
    await settle();
    expect(list.page().total).toBe(0);

    key.set(['x', 'y']);
    await settle();
    expect(list.page().items).toEqual(['x', 'y']);
  });

  it('reload() asks for the current page again', async () => {
    const data = [...NAMES];
    const list = create(() => pagedList({ load: (request) => paginate(data, request) }));
    await settle();

    data.pop();
    list.reload();
    await settle();
    expect(list.page().total).toBe(6);
  });

  it('accepts asynchronous loaders', async () => {
    const list = create(() =>
      pagedList({ load: async (request) => paginate(NAMES.slice(0, 2), request) }),
    );
    await settle();

    expect(list.page().items).toEqual(['Ana', 'Bea']);
  });
});

import { linkedSignal, resource, type Signal, signal } from '@angular/core';
import type { PageEvent } from '@core/components/paginator/paginator.model';
import {
  DEFAULT_PAGE_REQUEST,
  emptyPage,
  type Page,
  type PageRequest,
} from '@core/models/pagination.model';

type PageResult<T> = Page<T> | PromiseLike<Page<T>>;

/** Estado de un listado paginado: página actual, carga y acciones de la UI. */
export interface PagedList<T> {
  /** Última página cargada; se mantiene mientras carga la siguiente para evitar parpadeos. */
  readonly page: Signal<Page<T>>;
  readonly isLoading: Signal<boolean>;
  setPage(event: PageEvent): void;
  /** Cambia la búsqueda y vuelve a la primera página. */
  setQuery(query: string): void;
  /** Vuelve a pedir la página actual (p. ej. tras crear o borrar un registro). */
  reload(): void;
}

interface PagedListOptions<T> {
  load: (request: PageRequest) => PageResult<T>;
}

interface KeyedPagedListOptions<T, K> {
  /** Dependencia del listado (id de ruta, datos de origen…): recarga al cambiar; `null` no carga. */
  key: () => K | null | undefined;
  load: (request: PageRequest, key: K) => PageResult<T>;
}

/**
 * Crea el estado de un listado paginado sobre `resource`, de modo que `load` puede ser
 * síncrono (datos en memoria) o devolver una promesa (API) sin cambiar los componentes.
 * Debe llamarse en un contexto de inyección (inicializador de campo o constructor).
 *
 * ```ts
 * protected readonly groups = pagedList({ load: (req) => this.groupsService.listGroups(req) });
 * ```
 */
export function pagedList<T, K>(options: KeyedPagedListOptions<T, K>): PagedList<T>;
export function pagedList<T>(options: PagedListOptions<T>): PagedList<T>;
export function pagedList<T, K>(options: {
  key?: () => K | null | undefined;
  load: (request: PageRequest, key: K) => PageResult<T>;
}): PagedList<T> {
  const request = signal<PageRequest>(DEFAULT_PAGE_REQUEST);

  const source = resource({
    params: () => {
      const key = options.key?.();
      if (options.key && key == null) return undefined;
      return { request: request(), key: key as K };
    },
    loader: async ({ params }) => options.load(params.request, params.key),
  });

  const page = linkedSignal<Page<T> | undefined, Page<T>>({
    source: () => (source.hasValue() ? source.value() : undefined),
    computation: (loaded, previous) => loaded ?? previous?.value ?? emptyPage<T>(),
  });

  /** Solo emite un cambio si algo cambia: un objeto nuevo igual recargaría la página. */
  const patchRequest = (patch: Partial<PageRequest>): void =>
    request.update((current) => {
      const next = { ...current, ...patch };
      const changed = (Object.keys(next) as (keyof PageRequest)[]).some(
        (field) => next[field] !== current[field],
      );
      return changed ? next : current;
    });

  return {
    page: page.asReadonly(),
    isLoading: source.isLoading,
    setPage: ({ pageIndex, pageSize }) => patchRequest({ pageIndex, pageSize }),
    setQuery: (query) => patchRequest({ query, pageIndex: 0 }),
    reload: () => source.reload(),
  };
}

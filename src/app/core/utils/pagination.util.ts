import type { ApiListParams, ApiResponse } from '@core/models/http.model';
import {
  DEFAULT_PAGE_REQUEST,
  PAGE_SIZES,
  type Page,
  type PageRequest,
  type PageSize,
} from '@core/models/pagination.model';

/** Campos de texto de un elemento en los que se busca. */
export type SearchFields<T> = (item: T) => readonly (string | null | undefined)[];

/* ─── Adaptador UI ⇄ API ───────────────────────────────── */

/** Traduce la página pedida por la UI a los parámetros de la API. */
export function toApiListParams({ pageIndex, pageSize, query }: PageRequest): ApiListParams {
  const params: ApiListParams = { desde: pageIndex * pageSize, registropp: pageSize };
  const busqueda = query.trim();
  return busqueda ? { ...params, busqueda } : params;
}

/** Traduce la respuesta de la API a la página que consume la UI. */
export function fromApiResponse<T>({ items, page }: ApiResponse<T>): Page<T> {
  const pageSize = toPageSize(page.registropp);
  return {
    items,
    total: page.total,
    pageIndex: Math.floor(page.desde / pageSize),
    pageSize,
  };
}

function toPageSize(registropp: number): PageSize {
  return PAGE_SIZES.find((size) => size === registropp) ?? DEFAULT_PAGE_REQUEST.pageSize;
}

/* ─── Simulación de la API (datos en memoria) ──────────── */

/** Minúsculas y sin tildes, para buscar «anatomia» y encontrar «Anatomía». */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function matchesQuery<T>(item: T, query: string, fields: SearchFields<T>): boolean {
  const normalizedQuery = normalize(query.trim());
  if (!normalizedQuery) return true;
  return fields(item).some((field) => !!field && normalize(field).includes(normalizedQuery));
}

/**
 * Responde como lo haría la API a un listado paginado: filtra por `busqueda`, recorta
 * `desde`/`registropp` y, si `desde` se sale del total (p. ej. tras borrar el último
 * registro de la última página), devuelve la última página disponible.
 */
export function mockApiList<T>(
  items: readonly T[],
  { desde, registropp, busqueda }: ApiListParams,
  fields?: SearchFields<T>,
): ApiResponse<T> {
  const filtered =
    busqueda && fields ? items.filter((item) => matchesQuery(item, busqueda, fields)) : items;
  const lastPageStart = Math.max(0, Math.ceil(filtered.length / registropp) - 1) * registropp;
  const start = Math.min(desde, lastPageStart);

  return {
    items: filtered.slice(start, start + registropp),
    page: { desde: start, registropp, total: filtered.length },
  };
}

/**
 * Pagina datos en memoria pasando por el mismo contrato que la API. Los servicios lo usan
 * mientras no hay backend; con backend, el mismo método del servicio pasa a ser:
 *
 * ```ts
 * firstValueFrom(this.http.get<ApiResponse<T>>(url, { params: { ...toApiListParams(request) } }))
 *   .then(fromApiResponse);
 * ```
 */
export function paginate<T>(
  items: readonly T[],
  request: PageRequest,
  fields?: SearchFields<T>,
): Page<T> {
  return fromApiResponse(mockApiList(items, toApiListParams(request), fields));
}

/** Tamaños de página que ofrece el paginador. */
export const PAGE_SIZES = [5, 10, 25, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

/** Qué página de un listado se pide (estado de la UI). */
export interface PageRequest {
  /** Índice de página, empezando en 0. */
  pageIndex: number;
  pageSize: PageSize;
  /** Texto de búsqueda; cadena vacía = sin filtrar. */
  query: string;
}

/** Una página de resultados lista para mostrar. */
export interface Page<T> {
  items: T[];
  /** Total de registros que cumplen la búsqueda (no solo los de esta página). */
  total: number;
  pageIndex: number;
  pageSize: PageSize;
}

export const DEFAULT_PAGE_REQUEST: PageRequest = { pageIndex: 0, pageSize: 10, query: '' };

export const emptyPage = <T>(pageSize: PageSize = DEFAULT_PAGE_REQUEST.pageSize): Page<T> => ({
  items: [],
  total: 0,
  pageIndex: 0,
  pageSize,
});

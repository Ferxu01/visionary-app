/*
 * Contrato de la API para listados paginados. Estos nombres solo se usan en la capa de
 * datos: los componentes trabajan con `Page<T>` / `PageRequest` (`pagination.model.ts`) y
 * la traducción entre ambos vive en `core/utils/pagination.util.ts`.
 */

/** Metadatos de paginación que devuelve la API. */
export interface Pagination {
  desde: number; // Offset del primer registro devuelto
  registropp: number; // Registros por página
  total: number; // Total de registros que cumplen la búsqueda
}

/** Respuesta de la API para un listado paginado. */
export interface ApiResponse<T> {
  items: T[];
  page: Pagination;
}

/** Parámetros de consulta que acepta la API en un listado paginado. */
export interface ApiListParams {
  desde: number;
  registropp: number;
  /** Texto de búsqueda; se omite si está vacío. */
  busqueda?: string;
}

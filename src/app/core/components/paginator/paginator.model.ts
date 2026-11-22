import type { PageSize } from '@core/models/pagination.model';

export interface PageEvent {
  pageIndex: number; // Página actual (basada en índice 0)
  pageSize: PageSize; // Cantidad de elementos por página
  length: number; // Total de elementos que cumplen la búsqueda
}

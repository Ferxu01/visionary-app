import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  contentChildren,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import type { Page } from '@core/models/pagination.model';
import { TranslocoPipe } from '@jsverse/transloco';
import { PaginatorComponent } from '../paginator/paginator.component';
import { PageEvent } from '../paginator/paginator.model';

/**
 * Tabla paginada sin estado: muestra la página recibida y emite los cambios de página.
 * El estado del listado vive en la página que la usa (ver `pagedList`).
 */
@Component({
  selector: 'app-table',
  templateUrl: './table.component.html',
  imports: [NgTemplateOutlet, TranslocoPipe, PaginatorComponent],
  host: { class: 'table-host' },
})
export class TableComponent<T = unknown> {
  readonly page = input.required<Page<T>>();
  readonly isLoading = input(false);

  readonly pageChanged = output<PageEvent>();

  protected readonly headerTemplate = contentChild.required<TemplateRef<unknown>>('headerTemplate');
  protected readonly rowCellTemplates = contentChildren<TemplateRef<unknown>>('rowCellTemplate');

  protected readonly items = computed(() => this.page().items);
  protected readonly showPaginator = computed(() => this.page().total > 0);

  protected trackById(index: number, item: T): unknown {
    return (item as Record<string, unknown>)?.['id'] ?? index;
  }
}

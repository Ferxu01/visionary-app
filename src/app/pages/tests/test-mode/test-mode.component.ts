import { SlicePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { PaginatorComponent } from '@core/components/paginator/paginator.component';
import type { PageEvent, PageSize } from '@core/components/paginator/paginator.model';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { buildAssignmentCard, comparePendingCards } from './assignment-card.util';
import { AssignmentCardComponent } from './components/assignment-card/assignment-card.component';

const DEFAULT_PAGE_SIZE: PageSize = 10;

/** Estado de paginación local de una lista de tarjetas. */
interface ListPage {
  index: number;
  size: PageSize;
}

/** Página de inicio de "Hacer test": tests pendientes, realizados y acceso a la práctica. */
@Component({
  selector: 'app-test-mode',
  templateUrl: './test-mode.component.html',
  imports: [
    RouterLink,
    SlicePipe,
    TranslocoPipe,
    IconComponent,
    PaginatorComponent,
    AssignmentCardComponent,
  ],
})
export class TestModeComponent {
  private readonly testsService = inject(TestsService);

  private readonly cards = computed(() =>
    this.testsService
      .getMyAssignments()
      .map((assignment) =>
        buildAssignmentCard(
          assignment,
          assignment.test ? this.testsService.getTestQuestions(assignment.test.id).length : 0,
        ),
      ),
  );

  protected readonly pendingCards = computed(() =>
    this.cards()
      .filter((card) => card.attempts === 0 && !card.isExpired)
      .sort(comparePendingCards),
  );
  /** Sin intentos y fuera de plazo: ya no se pueden realizar. */
  protected readonly closedCards = computed(() =>
    this.cards().filter((card) => card.attempts === 0 && card.isExpired),
  );
  protected readonly completedCards = computed(() =>
    this.cards().filter((card) => card.attempts > 0),
  );

  protected readonly pendingPage = signal<ListPage>({ index: 0, size: DEFAULT_PAGE_SIZE });
  protected readonly completedPage = signal<ListPage>({ index: 0, size: DEFAULT_PAGE_SIZE });

  /** El paginador solo aparece si hay más tarjetas que el menor tamaño de página. */
  protected readonly minPageSize: PageSize = 5;

  protected onPendingPageChanged({ pageIndex, pageSize }: PageEvent): void {
    this.pendingPage.set({ index: pageIndex, size: pageSize });
  }

  protected onCompletedPageChanged({ pageIndex, pageSize }: PageEvent): void {
    this.completedPage.set({ index: pageIndex, size: pageSize });
  }
}

import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { PaginatorComponent } from '@core/components/paginator/paginator.component';
import { PAGE_SIZES } from '@core/models/pagination.model';
import { TestsService } from '@core/services/tests.service';
import { pagedList } from '@core/utils/paged-list';
import { paginate } from '@core/utils/pagination.util';
import { TranslocoPipe } from '@jsverse/transloco';
import { buildAssignmentCard, comparePendingCards } from './assignment-card.util';
import { AssignmentCardComponent } from './components/assignment-card/assignment-card.component';

/** Página de inicio de "Hacer test": tests pendientes, realizados y acceso a la práctica. */
@Component({
  selector: 'app-test-mode',
  templateUrl: './test-mode.component.html',
  imports: [RouterLink, TranslocoPipe, IconComponent, PaginatorComponent, AssignmentCardComponent],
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

  /** Las tarjetas ya están en memoria: la clave es la propia lista y se repagina al cambiar. */
  protected readonly pending = pagedList({
    key: () => this.pendingCards(),
    load: (request, cards) => paginate(cards, request),
  });
  protected readonly completed = pagedList({
    key: () => this.completedCards(),
    load: (request, cards) => paginate(cards, request),
  });

  /** El paginador solo aparece si hay más tarjetas que el menor tamaño de página. */
  protected readonly minPageSize = PAGE_SIZES[0];
}

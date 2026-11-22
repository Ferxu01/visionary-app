import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { TranslocoPipe } from '@jsverse/transloco';
import type { AssignmentCardView } from '../../test-mode.model';

/** Días restantes a partir de los cuales se resalta la fecha límite. */
const URGENT_DAYS = 3;

/** Tarjeta de un test asignado: datos, plazo, estado y acceso para realizarlo. */
@Component({
  selector: 'app-assignment-card',
  templateUrl: './assignment-card.component.html',
  imports: [RouterLink, DatePipe, TranslocoPipe, IconComponent],
})
export class AssignmentCardComponent {
  readonly card = input.required<AssignmentCardView>();

  protected readonly isUrgent = computed(() => {
    const daysLeft = this.card().daysLeft;
    return daysLeft !== null && daysLeft <= URGENT_DAYS;
  });

  protected readonly statusLabelKey = computed(() => `STATUS_${this.card().status.toUpperCase()}`);

  protected readonly actionLabelKey = computed(() => {
    const { isExpired, attempts } = this.card();
    if (isExpired) return 'VIEW_DETAILS';
    return attempts ? 'RETRY_TEST' : 'START_TEST';
  });
}

import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import type { TestAssignment } from '@core/models/test.model';
import type { StudentResultStatus } from '@core/models/testAssignment.model';
import { TestsService } from '@core/services/tests.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

const STATUS_LABELS: Readonly<Record<StudentResultStatus, string>> = {
  pending: 'STATUS_PENDING',
  passed: 'STATUS_PASSED',
  failed: 'STATUS_FAILED',
};

/** Detalle de un test asignado: datos del test y resultados de cada alumno del grupo. */
@Component({
  selector: 'app-test-marks',
  templateUrl: './test-marks.component.html',
  imports: [
    DatePipe,
    DecimalPipe,
    TranslocoPipe,
    RouterLink,
    IconComponent,
    LinkComponent,
    SearchbarComponent,
    TableComponent,
  ],
})
export class TestMarksComponent {
  private readonly testsService = inject(TestsService);

  /** Id de la asignación, enlazado desde el parámetro de ruta `:id`. */
  readonly id = input.required<TestAssignment['id']>();

  private readonly studentResults = computed(() =>
    this.testsService.getAssignmentStudentResults(this.id()),
  );

  protected readonly results = pagedList({
    key: () => this.id(),
    load: (request, id) => this.testsService.listAssignmentStudentResults(id, request),
  });

  protected readonly assignment = computed(() => this.testsService.getAssignedTest(this.id()));

  protected readonly summary = computed(() => {
    const results = this.studentResults();
    const completedMarks = results.flatMap((r) => (r.bestMark === null ? [] : [r.bestMark]));
    const passedCount = results.filter((r) => r.status === 'passed').length;
    const completedCount = completedMarks.length;

    return {
      assignedStudents: results.length,
      completedStudents: completedCount,
      passedPercentage: completedCount ? Math.round((passedCount / completedCount) * 100) : null,
      averageMark: completedCount
        ? completedMarks.reduce((sum, mark) => sum + mark, 0) / completedCount
        : null,
    };
  });

  protected getStatusLabel(status: StudentResultStatus): string {
    return STATUS_LABELS[status];
  }
}

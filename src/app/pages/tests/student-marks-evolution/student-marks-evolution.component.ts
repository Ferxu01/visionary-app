import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { LinkComponent } from '@core/components/link/link.component';
import { MarksEvolutionChartComponent } from '@core/components/marks-evolution-chart/marks-evolution-chart.component';
import type { TestAssignment } from '@core/models/test.model';
import type {
  AssignmentMarksEvolution,
  MarksEvolutionSeries,
  StudentResultStatus,
} from '@core/models/testAssignment.model';
import type { Student } from '@core/models/user.model';
import { PASSING_MARK } from '@core/services/facade/tests.facade.service';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Valor del desplegable que muestra todos los tests a la vez. */
const ALL_TESTS = 'all';
type TestFilter = AssignmentMarksEvolution['id'] | typeof ALL_TESTS;

const STATUS_LABELS: Readonly<Record<StudentResultStatus, string>> = {
  pending: 'STATUS_PENDING',
  passed: 'STATUS_PASSED',
  failed: 'STATUS_FAILED',
};

/** Evolución individual de un alumno en los distintos tests que tiene asignados. */
@Component({
  selector: 'app-student-marks-evolution',
  templateUrl: './student-marks-evolution.component.html',
  imports: [DatePipe, DecimalPipe, TranslocoPipe, LinkComponent, MarksEvolutionChartComponent],
})
export class StudentMarksEvolutionComponent {
  private readonly testsService = inject(TestsService);
  private readonly userService = inject(UserService);

  /** Id del alumno, enlazado desde el parámetro de ruta `:studentId`. */
  readonly studentId = input.required<Student['id']>();
  /** Asignación desde la que se llega (query param opcional): fija el destino de «Volver». */
  readonly assignmentId = input<TestAssignment['id']>();

  protected readonly allTests = ALL_TESTS;
  protected readonly passingMark = PASSING_MARK;

  protected readonly selectedAssignmentId = signal<TestFilter>(ALL_TESTS);

  protected readonly backLink = computed(() => {
    const assignmentId = this.assignmentId();
    return assignmentId ? ['/tests', 'marks', assignmentId] : ['/tests'];
  });

  protected readonly student = computed(() => this.userService.getUser(this.studentId()));

  protected readonly testsEvolution = computed(
    () => this.testsService.getStudentMarksEvolution(this.studentId()).items,
  );

  protected readonly colorOrder = computed(() => this.testsEvolution().map(({ id }) => id));

  /** Tests con al menos un intento que corresponden al filtro seleccionado. */
  protected readonly visibleEvolutions = computed(() => {
    const selectedId = this.selectedAssignmentId();
    return this.testsEvolution().filter(
      ({ id, attempts }) => attempts.length > 0 && (selectedId === ALL_TESTS || id === selectedId),
    );
  });

  protected readonly chartSeries = computed<MarksEvolutionSeries[]>(() =>
    this.visibleEvolutions().map(({ id, test, attempts }) => ({
      id,
      name: test?.title ?? id,
      attempts,
    })),
  );

  protected readonly hasAttempts = computed(() =>
    this.testsEvolution().some(({ attempts }) => attempts.length > 0),
  );

  protected readonly summary = computed(() => {
    const evolutions = this.testsEvolution();
    const bestMarks = evolutions.flatMap(({ bestMark }) => (bestMark === null ? [] : [bestMark]));
    const passedCount = evolutions.filter(({ status }) => status === 'passed').length;
    const completedCount = bestMarks.length;

    return {
      assignedTests: evolutions.length,
      completedTests: completedCount,
      passedPercentage: completedCount ? Math.round((passedCount / completedCount) * 100) : null,
      averageMark: completedCount
        ? bestMarks.reduce((sum, mark) => sum + mark, 0) / completedCount
        : null,
    };
  });

  protected getStatusLabel(status: StudentResultStatus): string {
    return STATUS_LABELS[status];
  }

  protected onTestSelected(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    this.selectedAssignmentId.set(event.target.value);
  }
}

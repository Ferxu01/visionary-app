import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { LinkComponent } from '@core/components/link/link.component';
import type { TestAssignment } from '@core/models/test.model';
import { MarksEvolutionChartComponent } from '@core/components/marks-evolution-chart/marks-evolution-chart.component';
import type {
  MarksEvolutionSeries,
  StudentMarksEvolution,
} from '@core/models/testAssignment.model';
import { PASSING_MARK } from '@core/services/facade/tests.facade.service';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Valor del desplegable que muestra a todos los alumnos a la vez. */
const ALL_STUDENTS = 'all';
type StudentFilter = StudentMarksEvolution['id'] | typeof ALL_STUDENTS;

/** Evolución en el tiempo de las notas de los alumnos de un test asignado. */
@Component({
  selector: 'app-test-marks-evolution',
  templateUrl: './test-marks-evolution.component.html',
  imports: [DatePipe, DecimalPipe, TranslocoPipe, LinkComponent, MarksEvolutionChartComponent],
})
export class TestMarksEvolutionComponent {
  private readonly testsService = inject(TestsService);

  /** Id de la asignación, enlazado desde el parámetro de ruta `:id`. */
  readonly id = input.required<TestAssignment['id']>();

  protected readonly allStudents = ALL_STUDENTS;
  protected readonly passingMark = PASSING_MARK;

  protected readonly selectedStudentId = signal<StudentFilter>(ALL_STUDENTS);

  protected readonly assignment = computed(() => this.testsService.getAssignedTest(this.id()));

  protected readonly studentsEvolution = computed(
    () => this.testsService.getAssignmentMarksEvolution(this.id()).items,
  );

  protected readonly colorOrder = computed(() => this.studentsEvolution().map(({ id }) => id));

  /** Alumnos con al menos un intento que corresponden al filtro seleccionado. */
  protected readonly visibleEvolutions = computed(() => {
    const selectedId = this.selectedStudentId();
    return this.studentsEvolution().filter(
      ({ id, attempts }) =>
        attempts.length > 0 && (selectedId === ALL_STUDENTS || id === selectedId),
    );
  });

  protected readonly chartSeries = computed<MarksEvolutionSeries[]>(() =>
    this.visibleEvolutions().map(({ id, student, attempts }) => ({
      id,
      name: `${student.nombre} ${student.apellidos}`,
      attempts,
    })),
  );

  protected readonly hasAttempts = computed(() =>
    this.studentsEvolution().some(({ attempts }) => attempts.length > 0),
  );

  protected onStudentSelected(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    this.selectedStudentId.set(event.target.value);
  }
}

import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import { getTestDeadline, isTestExpired, type TestAssignment } from '@core/models/test.model';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { TestResultsComponent } from '../components/test-results/test-results.component';
import {
  type TestRunnerProgress,
  TestRunnerComponent,
} from '../components/test-runner/test-runner.component';
import { formatearPreguntas } from '../test-formatter.util';
import type { TestScore, TestSubmission, TestWorkflowState } from '../test-mode.model';
import {
  clearTestProgress,
  loadTestProgress,
  saveTestProgress,
  type TestProgress,
} from '../test-progress.storage';
import { buildResponsePayload, calculateTestScore } from '../test-scoring.util';

interface CompletedAttempt {
  progress: TestProgress;
  submission: TestSubmission;
  score: TestScore;
  previousBestMark: number | null;
  isSaved: boolean;
}

/** Examen de un test asignado: información previa, realización con cronómetro y resultados. */
@Component({
  selector: 'app-test-exam',
  templateUrl: './test-exam.component.html',
  imports: [
    RouterLink,
    DatePipe,
    TranslocoPipe,
    IconComponent,
    ModalComponent,
    TestRunnerComponent,
    TestResultsComponent,
  ],
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class TestExamComponent implements ConfirmsLeave {
  private readonly testsService = inject(TestsService);
  private readonly userService = inject(UserService);

  /** Id de la asignación (parámetro de ruta). */
  readonly id = input.required<TestAssignment['id']>();

  private readonly leaveModal = viewChild.required<ModalComponent>('leaveModal');

  protected readonly assignment = computed(() => this.testsService.getAssignedTest(this.id()));
  protected readonly test = computed(() => this.assignment()?.test ?? null);
  protected readonly myAssignment = computed(
    () => this.testsService.getMyAssignments().find(({ id }) => id === this.id()) ?? null,
  );
  private readonly rawQuestions = computed(() => {
    const test = this.test();
    return test ? this.testsService.getTestQuestions(test.id) : [];
  });

  protected readonly questionsCount = computed(() => this.rawQuestions().length);
  protected readonly deadline = computed(() => {
    const test = this.test();
    return test ? getTestDeadline(test) : null;
  });
  protected readonly isExpired = computed(() => {
    const test = this.test();
    return test ? isTestExpired(test) : false;
  });
  protected readonly canStart = computed(() => !this.isExpired() && this.questionsCount() > 0);
  /** Un intento empezado en plazo se puede recuperar para entregarlo aunque ya haya vencido. */
  protected readonly canResume = computed(() => {
    const progress = this.savedProgress();
    const deadline = this.deadline();
    return !!progress && (!deadline || progress.startedAt <= deadline.getTime());
  });

  /** Clave del intento guardado: asignación + usuario. */
  private readonly attemptKey = computed(() => `${this.id()}:${this.userService.currentUser().id}`);

  protected readonly status = signal<TestWorkflowState>('WAITING');
  protected readonly attempt = signal<TestProgress | null>(null);
  protected readonly completed = signal<CompletedAttempt | null>(null);
  /** Intento sin terminar de una sesión anterior (p. ej. tras recargar la página). */
  protected readonly savedProgress = linkedSignal(() => loadTestProgress(this.attemptKey()));

  // --- Flujo ---

  protected startAttempt(): void {
    if (!this.canStart()) return;

    const progress: TestProgress = {
      questions: formatearPreguntas(this.rawQuestions()),
      answers: {},
      flagged: [],
      currentIndex: 0,
      startedAt: Date.now(),
    };
    saveTestProgress(this.attemptKey(), progress);
    this.savedProgress.set(null);
    this.attempt.set(progress);
    this.completed.set(null);
    this.status.set('IN_PROGRESS');
  }

  protected resumeAttempt(): void {
    const progress = this.savedProgress();
    if (!progress) return;
    this.attempt.set(progress);
    this.savedProgress.set(null);
    this.status.set('IN_PROGRESS');
  }

  protected handleProgressChanged(progress: TestRunnerProgress): void {
    const attempt = this.attempt();
    if (!attempt) return;
    saveTestProgress(this.attemptKey(), { ...attempt, ...progress });
  }

  protected handleSubmitted(submission: TestSubmission): void {
    const attempt = this.attempt();
    if (!attempt) return;

    const score = calculateTestScore(attempt.questions, submission.answers);
    const previousBestMark = this.myAssignment()?.bestMark ?? null;

    const result = this.testsService.sendTestResponses(this.id(), {
      startedAt: attempt.startedAt,
      mark: score.mark,
      wrongAnsweredQuestions: score.wrongAnsweredQuestions,
      notAnsweredQuestions: score.notAnsweredQuestions,
      respuestas: buildResponsePayload(attempt.questions, submission.answers),
    });

    // Si no se ha podido registrar, se conservan las respuestas guardadas.
    if (result) clearTestProgress(this.attemptKey());
    this.completed.set({
      progress: attempt,
      submission,
      score,
      previousBestMark,
      isSaved: !!result,
    });
    this.attempt.set(null);
    this.status.set('COMPLETED');
  }

  // --- Salida ---

  async canLeave(): Promise<boolean> {
    if (this.status() !== 'IN_PROGRESS') return true;

    const leave = await this.leaveModal().ask();
    if (leave) {
      clearTestProgress(this.attemptKey());
      this.attempt.set(null);
      this.status.set('WAITING');
    }
    return leave;
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    // El progreso queda guardado, pero se avisa por si el alumno cierra la pestaña.
    if (this.status() === 'IN_PROGRESS') event.preventDefault();
  }
}

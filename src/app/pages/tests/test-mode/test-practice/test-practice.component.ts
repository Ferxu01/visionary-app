import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { TestResultsComponent } from '../components/test-results/test-results.component';
import { TestRunnerComponent } from '../components/test-runner/test-runner.component';
import { formatearPreguntas } from '../test-formatter.util';
import type {
  ProcessedQuestion,
  TestScore,
  TestSubmission,
  TestWorkflowState,
} from '../test-mode.model';
import { calculateTestScore } from '../test-scoring.util';

const QUESTION_COUNT_OPTIONS = [5, 10, 20, 30] as const;
const DEFAULT_QUESTION_COUNT = 10;

interface PracticeAttempt {
  questions: readonly ProcessedQuestion[];
  startedAt: number;
}

interface CompletedPractice {
  questions: readonly ProcessedQuestion[];
  submission: TestSubmission;
  score: TestScore;
}

/** Modo práctica: preguntas aleatorias (por sección) con corrección inmediata. No se registra. */
@Component({
  selector: 'app-test-practice',
  templateUrl: './test-practice.component.html',
  imports: [
    RouterLink,
    TranslocoPipe,
    IconComponent,
    ModalComponent,
    TestRunnerComponent,
    TestResultsComponent,
  ],
})
export class TestPracticeComponent implements ConfirmsLeave {
  private readonly testsService = inject(TestsService);

  private readonly leaveModal = viewChild<ModalComponent>('leaveModal');
  private resolveLeave: ((canLeave: boolean) => void) | null = null;

  protected readonly sections = computed(() => this.testsService.getPracticeSections());
  /** Sección elegida; cadena vacía = todas. */
  protected readonly selectedSection = signal('');

  protected readonly availableCount = computed(
    () => this.testsService.getPracticeQuestions(this.selectedSection() || null).length,
  );
  /** Tamaños posibles según las preguntas disponibles; el último es "todas". */
  protected readonly countOptions = computed(() => {
    const available = this.availableCount();
    const options: number[] = QUESTION_COUNT_OPTIONS.filter((count) => count < available);
    if (available > 0) options.push(available);
    return options;
  });
  protected readonly selectedCount = linkedSignal(() => {
    const options = this.countOptions();
    return options.includes(DEFAULT_QUESTION_COUNT)
      ? DEFAULT_QUESTION_COUNT
      : (options.at(-1) ?? 0);
  });

  protected readonly status = signal<TestWorkflowState>('WAITING');
  protected readonly attempt = signal<PracticeAttempt | null>(null);
  protected readonly completed = signal<CompletedPractice | null>(null);

  protected onSectionChange(event: Event): void {
    this.selectedSection.set((event.target as HTMLSelectElement).value);
  }

  protected setQuestionCount(count: number): void {
    this.selectedCount.set(count);
  }

  protected startPractice(): void {
    const rawQuestions = this.testsService.getRandomQuestions(
      this.selectedCount(),
      this.selectedSection() || null,
    );
    if (!rawQuestions.length) return;

    this.startWith(formatearPreguntas(rawQuestions));
  }

  /** Repite las mismas preguntas (con las opciones barajadas de nuevo). */
  protected repeatPractice(): void {
    const previous = this.completed();
    if (!previous) return;
    const ids = new Set(previous.questions.map(({ id }) => id));
    const rawQuestions = this.testsService.getPracticeQuestions().filter(({ id }) => ids.has(id));
    this.startWith(formatearPreguntas(rawQuestions));
  }

  protected newPractice(): void {
    this.completed.set(null);
    this.status.set('WAITING');
  }

  protected handleSubmitted(submission: TestSubmission): void {
    const attempt = this.attempt();
    if (!attempt) return;

    this.completed.set({
      questions: attempt.questions,
      submission,
      score: calculateTestScore(attempt.questions, submission.answers),
    });
    this.attempt.set(null);
    this.status.set('COMPLETED');
  }

  canLeave(): boolean | Promise<boolean> {
    const modal = this.leaveModal();
    if (this.status() !== 'IN_PROGRESS' || !modal) return true;

    modal.open();
    return new Promise((resolve) => (this.resolveLeave = resolve));
  }

  protected onLeaveConfirmed(): void {
    this.attempt.set(null);
    this.status.set('WAITING');
    this.settleLeave(true);
  }

  protected onLeaveCancelled(): void {
    this.settleLeave(false);
  }

  private startWith(questions: readonly ProcessedQuestion[]): void {
    this.attempt.set({ questions, startedAt: Date.now() });
    this.completed.set(null);
    this.status.set('IN_PROGRESS');
  }

  private settleLeave(canLeave: boolean): void {
    this.resolveLeave?.(canLeave);
    this.resolveLeave = null;
  }
}

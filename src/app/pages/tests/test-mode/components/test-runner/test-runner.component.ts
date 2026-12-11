import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { TranslocoPipe } from '@jsverse/transloco';
import type {
  ProcessedQuestion,
  TestAnswers,
  TestRunMode,
  TestSubmission,
} from '../../test-mode.model';
import { countAnswered, getQuestionOutcome } from '../../test-scoring.util';
import { QuestionViewComponent } from '../question-view/question-view.component';

/** Estado de un intento en curso que el padre puede guardar para restaurarlo. */
export interface TestRunnerProgress {
  answers: TestAnswers;
  flagged: readonly string[];
  currentIndex: number;
}

type ChipState = 'answered' | 'unanswered' | 'right' | 'wrong';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const LOW_TIME_SECONDS = 60;
const WARNING_TIME_SECONDS = 5 * SECONDS_PER_MINUTE;
const KEY_TO_OPTION_INDEX: Readonly<Record<string, number>> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
};

/**
 * Realización de un test (examen o práctica): navegación entre preguntas,
 * marcado para revisar, cronómetro, revisión previa a la entrega y atajos de teclado.
 */
@Component({
  selector: 'app-test-runner',
  templateUrl: './test-runner.component.html',
  imports: [RouterLink, TranslocoPipe, IconComponent, QuestionViewComponent],
  host: {
    class: 'test-runner',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class TestRunnerComponent {
  readonly title = input.required<string>();
  readonly mode = input.required<TestRunMode>();
  readonly questions = input.required<readonly ProcessedQuestion[]>();
  readonly initialAnswers = input<TestAnswers>({});
  readonly initialFlagged = input<readonly string[]>([]);
  readonly initialIndex = input(0);
  /** Instante de inicio (ms desde epoch). */
  readonly startedAt = input.required<number>();
  readonly timeLimitMinutes = input<number | null>(null);
  /** Fecha límite del examen: al llegar se entrega, aunque quede tiempo. */
  readonly deadline = input<Date | null>(null);

  readonly submitted = output<TestSubmission>();
  readonly progressChanged = output<TestRunnerProgress>();

  protected readonly answers = linkedSignal<TestAnswers>(() => this.initialAnswers());
  protected readonly flagged = linkedSignal<ReadonlySet<string>>(
    () => new Set(this.initialFlagged()),
  );
  protected readonly currentIndex = linkedSignal(() => this.initialIndex());
  protected readonly view = signal<'question' | 'review'>('question');
  protected readonly isNavigatorOpen = signal(false);

  private readonly now = signal(Date.now());
  private hasSubmitted = false;

  protected readonly isPractice = computed(() => this.mode() === 'practice');
  protected readonly total = computed(() => this.questions().length);
  protected readonly currentQuestion = computed(
    () => this.questions()[this.currentIndex()] ?? null,
  );
  protected readonly isFirst = computed(() => this.currentIndex() === 0);
  protected readonly isLast = computed(() => this.currentIndex() >= this.total() - 1);

  protected readonly answeredCount = computed(() =>
    countAnswered(this.questions(), this.answers()),
  );
  protected readonly unansweredCount = computed(() => this.total() - this.answeredCount());
  protected readonly flaggedCount = computed(() => this.flagged().size);
  protected readonly progressPercent = computed(() =>
    this.total() ? Math.round((this.answeredCount() / this.total()) * 100) : 0,
  );

  protected readonly remainingSeconds = computed(() => {
    const limit = this.timeLimitMinutes();
    const limitEnd = limit ? this.startedAt() + limit * SECONDS_PER_MINUTE * 1000 : Infinity;
    const end = Math.min(limitEnd, this.deadline()?.getTime() ?? Infinity);
    if (end === Infinity) return null;
    const remaining = Math.max(0, Math.ceil((end - this.now()) / 1000));
    // Sin tiempo máximo, la cuenta atrás solo aparece en la última hora del plazo.
    return !limit && remaining > SECONDS_PER_HOUR ? null : remaining;
  });
  protected readonly isTimeLow = computed(() => {
    const remaining = this.remainingSeconds();
    return remaining !== null && remaining <= LOW_TIME_SECONDS;
  });
  protected readonly formattedRemaining = computed(() => {
    const remaining = this.remainingSeconds();
    if (remaining === null) return '';
    const minutes = Math.floor(remaining / SECONDS_PER_MINUTE);
    const seconds = remaining % SECONDS_PER_MINUTE;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });
  /** Aviso para lectores de pantalla: solo cambia al cruzar cada umbral, así se anuncia una vez. */
  protected readonly timeAnnouncementKey = computed(() => {
    const remaining = this.remainingSeconds();
    if (remaining === null || remaining > WARNING_TIME_SECONDS) return null;
    return remaining > LOW_TIME_SECONDS ? 'TIME_FIVE_MINUTES_LEFT' : 'TIME_ONE_MINUTE_LEFT';
  });

  protected readonly chips = computed(() => {
    const answers = this.answers();
    const flagged = this.flagged();
    const isPractice = this.isPractice();

    return this.questions().map((question, index) => {
      const outcome = getQuestionOutcome(question, answers);
      let state: ChipState = outcome === 'unanswered' ? 'unanswered' : 'answered';
      if (isPractice && outcome !== 'unanswered') state = outcome;

      return {
        id: question.id,
        index,
        stem: question.stem,
        state,
        isFlagged: flagged.has(question.id),
      };
    });
  });

  constructor() {
    const intervalId = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(intervalId));
  }

  // --- Navegación ---

  protected goToQuestion(index: number): void {
    if (index < 0 || index >= this.total()) return;
    this.currentIndex.set(index);
    this.view.set('question');
    this.isNavigatorOpen.set(false);
    this.emitProgress();
  }

  protected goToNext(): void {
    if (this.isLast()) {
      this.openReview();
      return;
    }
    this.goToQuestion(this.currentIndex() + 1);
  }

  protected goToPrevious(): void {
    this.goToQuestion(this.currentIndex() - 1);
  }

  protected goToFirstUnanswered(): void {
    const answers = this.answers();
    const index = this.questions().findIndex((question) => answers[question.id] === undefined);
    if (index >= 0) this.goToQuestion(index);
  }

  protected openReview(): void {
    this.view.set('review');
    this.isNavigatorOpen.set(false);
  }

  protected toggleNavigator(): void {
    this.isNavigatorOpen.update((isOpen) => !isOpen);
  }

  // --- Respuestas ---

  protected handleAnswerSelected(questionId: string, key: string): void {
    this.answers.update((answers) => ({ ...answers, [questionId]: key }));
    this.emitProgress();
  }

  protected handleAnswerCleared(questionId: string): void {
    this.answers.update((answers) =>
      Object.fromEntries(Object.entries(answers).filter(([id]) => id !== questionId)),
    );
    this.emitProgress();
  }

  protected handleFlagToggled(questionId: string): void {
    this.flagged.update((flagged) => {
      const next = new Set(flagged);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
    this.emitProgress();
  }

  protected submit(timedOut = false): void {
    if (this.hasSubmitted) return;
    this.hasSubmitted = true;

    this.submitted.emit({
      answers: this.answers(),
      durationSeconds: Math.round((Date.now() - this.startedAt()) / 1000),
      timedOut,
    });
  }

  // --- Teclado ---

  protected onKeydown(event: KeyboardEvent): void {
    if (this.view() !== 'question' || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;

    const target = event.target instanceof HTMLElement ? event.target : null;
    const isRadio = target instanceof HTMLInputElement && target.type === 'radio';
    const isTextField =
      !isRadio &&
      (target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable === true);
    if (isTextField) return;

    const key = event.key.toLowerCase();

    // Las flechas sobre un radio cambian de opción (comportamiento nativo).
    if (!isRadio && key === 'arrowright') {
      event.preventDefault();
      this.goToNext();
      return;
    }
    if (!isRadio && key === 'arrowleft') {
      event.preventDefault();
      this.goToPrevious();
      return;
    }

    const optionIndex = KEY_TO_OPTION_INDEX[key];
    const question = this.currentQuestion();
    if (optionIndex === undefined || question?.kind !== 'choice') return;

    const option = question.options[optionIndex];
    const isLocked = this.isPractice() && this.answers()[question.id] !== undefined;
    if (!option || isLocked) return;

    event.preventDefault();
    this.handleAnswerSelected(question.id, option.key);
  }

  // --- Privados ---

  private tick(): void {
    this.now.set(Date.now());
    if (this.remainingSeconds() === 0) this.submit(true);
  }

  private emitProgress(): void {
    this.progressChanged.emit({
      answers: this.answers(),
      flagged: [...this.flagged()],
      currentIndex: this.currentIndex(),
    });
  }
}

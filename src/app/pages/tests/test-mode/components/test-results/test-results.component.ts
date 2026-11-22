import { Component, computed, input } from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { PASSING_MARK } from '@core/services/facade/tests.facade.service';
import { eyePartLabelKey } from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import type { ProcessedQuestion, TestAnswers, TestScore } from '../../test-mode.model';
import { getQuestionOutcome } from '../../test-scoring.util';

/** Texto de una respuesta: literal o clave de traducción. */
interface AnswerLabel {
  text: string;
  labelKey: string | null;
}

/** Resultado de un intento: nota, recuento, comparación con la mejor nota y revisión. */
@Component({
  selector: 'app-test-results',
  templateUrl: './test-results.component.html',
  imports: [TranslocoPipe, IconComponent],
})
export class TestResultsComponent {
  readonly questions = input.required<readonly ProcessedQuestion[]>();
  readonly answers = input.required<TestAnswers>();
  readonly score = input.required<TestScore>();
  readonly durationSeconds = input<number | null>(null);
  readonly timedOut = input(false);
  /** Mejor nota en intentos anteriores (`null` si es el primero o es práctica). */
  readonly previousBestMark = input<number | null>(null);
  /** Si se muestran las respuestas correctas. */
  readonly allowReview = input(true);

  protected readonly isPassed = computed(() => this.score().mark >= PASSING_MARK);
  protected readonly isNewBest = computed(() => {
    const best = this.previousBestMark();
    return best !== null && this.score().mark > best;
  });

  protected readonly formattedDuration = computed(() => {
    const seconds = this.durationSeconds();
    if (seconds === null) return null;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  });

  protected readonly reviewItems = computed(() => {
    const answers = this.answers();
    return this.questions().map((question, index) => {
      const selectedKey = answers[question.id];
      return {
        id: question.id,
        position: index + 1,
        stem: question.stem,
        outcome: getQuestionOutcome(question, answers),
        selected: selectedKey === undefined ? null : this.answerLabel(question, selectedKey),
        correct: this.answerLabel(question, question.correctKey),
      };
    });
  });

  private answerLabel(question: ProcessedQuestion, key: string): AnswerLabel {
    if (question.kind === 'model') return { text: key, labelKey: eyePartLabelKey(key) };
    const option = question.options.find((candidate) => candidate.key === key);
    return { text: option?.text ?? '', labelKey: option?.labelKey ?? null };
  }
}

import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { ModelPartPickerComponent } from '@core/components/model-part-picker/model-part-picker.component';
import { type EyePart, eyePartLabelKey } from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import type { AnswerOption, ProcessedQuestion } from '../../test-mode.model';

/** Muestra una pregunta y sus opciones (o el modelo 3D) y emite la respuesta elegida. */
@Component({
  selector: 'app-question-view',
  templateUrl: './question-view.component.html',
  imports: [TranslocoPipe, IconComponent, ModelPartPickerComponent],
})
export class QuestionViewComponent {
  readonly question = input.required<ProcessedQuestion>();
  readonly selectedKey = input<string | null>(null);
  /** Muestra si la respuesta es correcta y bloquea cambiarla (modo práctica). */
  readonly showFeedback = input(false);
  readonly flagged = input(false);

  readonly answerSelected = output<string>();
  readonly answerCleared = output<void>();
  readonly flagToggled = output<void>();

  protected readonly stemId = computed(() => `question-stem-${this.question().id}`);
  protected readonly isLocked = computed(() => this.showFeedback() && this.selectedKey() !== null);
  protected readonly isCorrect = computed(() => this.selectedKey() === this.question().correctKey);

  /**
   * En práctica, la respuesta se corrige y bloquea al elegirla. En el modelo 3D un
   * toque impreciso es fácil, así que la pieza elegida queda pendiente hasta comprobarla.
   */
  protected readonly needsConfirmation = computed(
    () => this.showFeedback() && this.question().kind === 'model',
  );
  protected readonly pendingPart = linkedSignal<ProcessedQuestion, EyePart | null>({
    source: this.question,
    computation: () => null,
  });

  protected readonly typeLabelKey = computed(() => {
    const question = this.question();
    if (question.kind === 'model') return '3D_SELECTION';
    return question.options.length === 2 && question.options[0].labelKey
      ? 'TRUE_FALSE'
      : 'MULTIPLE_OPTION';
  });

  /** Texto (o clave de traducción) de la respuesta correcta para el mensaje de corrección. */
  protected readonly correctAnswer = computed<{ text: string; labelKey: string | null }>(() => {
    const question = this.question();
    if (question.kind === 'model') {
      return { text: '', labelKey: eyePartLabelKey(question.correctKey) };
    }
    const option = question.options.find(({ key }) => key === question.correctKey);
    return { text: option?.text ?? '', labelKey: option?.labelKey ?? null };
  });

  protected onSelect(key: string): void {
    if (this.isLocked()) return;
    this.answerSelected.emit(key);
  }

  protected onPartSelected(part: EyePart): void {
    if (this.needsConfirmation()) this.pendingPart.set(part);
    else this.onSelect(part);
  }

  protected confirmPart(): void {
    const part = this.pendingPart();
    if (part) this.onSelect(part);
  }

  protected optionState(option: AnswerOption): 'correct' | 'wrong' | null {
    if (!this.isLocked()) return null;
    if (option.key === this.question().correctKey) return 'correct';
    return option.key === this.selectedKey() ? 'wrong' : null;
  }
}

import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChildren,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';

export interface StepItem {
  label: string;
  description?: string;
}

@Component({
  selector: 'app-stepper',
  templateUrl: './stepper.component.html',
  imports: [NgTemplateOutlet],
})
export class StepperComponent {
  stepsConfig = input<StepItem[]>([]);
  stepChanged = output<number>();

  steps = contentChildren<TemplateRef<unknown>>('stepItem');

  // Basado en índice 0
  currentStep = model(0);

  protected activeStepTemplate = computed(() => {
    const stepList = this.steps();
    const index = this.currentStep();
    return stepList[index] || null;
  });

  next(): void {
    if (this.currentStep() < this.steps().length - 1) {
      this.goToStep(this.currentStep() + 1);
    }
  }

  previous(): void {
    if (this.currentStep() > 0) {
      this.goToStep(this.currentStep() - 1);
    }
  }

  private goToStep(index: number): void {
    if (index >= 0 && index < this.steps().length) {
      this.currentStep.set(index);
      this.stepChanged.emit(index);
    }
  }
}

import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChildren, input, model, TemplateRef } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from '../icon/icon.component';

export interface StepItem {
  label: string;
  description?: string;
}

@Component({
  selector: 'app-stepper',
  templateUrl: './stepper.component.html',
  imports: [NgTemplateOutlet, TranslocoPipe, IconComponent],
})
export class StepperComponent {
  readonly stepsConfig = input<StepItem[]>([]);

  private readonly steps = contentChildren<TemplateRef<unknown>>('stepItem');

  // Basado en índice 0
  protected readonly currentStep = model(0);

  protected readonly activeStepTemplate = computed(() => {
    const stepList = this.steps();
    const index = this.currentStep();
    return stepList[index] ?? null;
  });

  next(): void {
    const isLastStep = this.currentStep() >= this.steps().length - 1;
    if (isLastStep) return;
    this.goToStep(this.currentStep() + 1);
  }

  previous(): void {
    const isFirstStep = this.currentStep() <= 0;
    if (isFirstStep) return;
    this.goToStep(this.currentStep() - 1);
  }

  /** Solo se puede volver a pasos ya completados desde la cabecera. */
  protected onStepClick(index: number): void {
    if (index >= this.currentStep()) return;
    this.goToStep(index);
  }

  private goToStep(index: number): void {
    const isOutOfBounds = index < 0 || index >= this.steps().length;
    if (isOutOfBounds) return;
    this.currentStep.set(index);
  }
}

import { Component, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from '../icon/icon.component';

interface InstructionItem {
  icon: string;
  labelKey: string;
  descriptionKey?: string; // Descripción detallada para la vista expandida
}

@Component({
  selector: 'app-instruction-detail-modal',
  templateUrl: './instruction-detail-modal.component.html',
  imports: [TranslocoPipe, IconComponent],
})
export class InstructionDetailModalComponent {
  protected readonly isOpen = signal(false);

  protected readonly instructions: InstructionItem[] = [
    {
      icon: 'assets/images/instructions/move.png',
      labelKey: 'MOVE',
      descriptionKey: 'MOVE_INSTRUCTION_DESCRIPTION',
    },
    {
      icon: 'assets/images/instructions/rotate.png',
      labelKey: 'ROTATE',
      descriptionKey: 'ROTATE_INSTRUCTION_DESCRIPTION',
    },
    {
      icon: 'assets/images/instructions/zoom.png',
      labelKey: 'ZOOM',
      descriptionKey: 'ZOOM_INSTRUCTION_DESCRIPTION',
    },
    {
      icon: 'assets/images/instructions/select.png',
      labelKey: 'SELECT',
      descriptionKey: 'SELECT_INSTRUCTION_DESCRIPTION',
    },
    {
      icon: 'assets/images/instructions/focus.png',
      labelKey: 'FOCUS',
      descriptionKey: 'FOCUS_INSTRUCTION_DESCRIPTION',
    },
    {
      icon: 'assets/images/instructions/blur.png',
      labelKey: 'BLUR',
      descriptionKey: 'BLUR_INSTRUCTION_DESCRIPTION',
    },
  ];

  open(): void {
    this.isOpen.set(true);
  }

  protected close(): void {
    this.isOpen.set(false);
  }
}

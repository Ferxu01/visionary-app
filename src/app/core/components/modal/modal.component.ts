import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  imports: [TranslocoPipe, IconComponent],
})
export class ModalComponent {
  headerTitle = input.required<string>();
  message = input('');
  /** Clave de traducción del botón de confirmar. */
  confirmLabel = input('CONFIRM');
  /** Clave de traducción del botón de cancelar. */
  cancelLabel = input('CANCEL');

  confirmed = output<void>();
  cancelled = output<void>();

  dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('confirmModal');

  open(): void {
    this.dialogRef().nativeElement.showModal();
  }

  close(): void {
    this.cancelled.emit();
    this.dialogRef().nativeElement.close();
  }

  protected dismiss(): void {
    this.cancelled.emit();
    this.dialogRef().nativeElement.close();
  }

  protected confirm(): void {
    this.confirmed.emit();
    this.dialogRef().nativeElement.close();
  }

  /** El navegador cierra el `<dialog>` con Escape: se trata como cancelar. */
  protected onNativeCancel(): void {
    this.cancelled.emit();
  }

  protected onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogRef().nativeElement;
    if (dialog && event.target === dialog) {
      this.close();
    }
  }
}

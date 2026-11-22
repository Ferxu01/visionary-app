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

  /** Respuesta pendiente de `ask()`. */
  private resolveAnswer: ((confirmed: boolean) => void) | null = null;

  open(): void {
    this.dialogRef().nativeElement.showModal();
  }

  /** Abre el modal y resuelve con la decisión del usuario: `true` si confirma. */
  ask(): Promise<boolean> {
    this.settle(false);
    this.open();
    return new Promise((resolve) => (this.resolveAnswer = resolve));
  }

  close(): void {
    this.cancelled.emit();
    this.settle(false);
    this.dialogRef().nativeElement.close();
  }

  protected dismiss(): void {
    this.cancelled.emit();
    this.settle(false);
    this.dialogRef().nativeElement.close();
  }

  protected confirm(): void {
    this.confirmed.emit();
    this.settle(true);
    this.dialogRef().nativeElement.close();
  }

  /** El navegador cierra el `<dialog>` con Escape: se trata como cancelar. */
  protected onNativeCancel(): void {
    this.cancelled.emit();
    this.settle(false);
  }

  private settle(confirmed: boolean): void {
    this.resolveAnswer?.(confirmed);
    this.resolveAnswer = null;
  }

  protected onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogRef().nativeElement;
    if (dialog && event.target === dialog) {
      this.close();
    }
  }
}

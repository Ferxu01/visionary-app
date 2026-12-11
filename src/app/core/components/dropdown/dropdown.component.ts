import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  contentChild,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-dropdown',
  templateUrl: './dropdown.component.html',
  imports: [NgTemplateOutlet],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'onEscape($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class DropdownComponent {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  /** Nombre accesible del botón, ya traducido. */
  readonly label = input('');

  protected readonly triggerTemplate =
    contentChild.required<TemplateRef<unknown>>('dropdownTrigger');
  protected readonly contentTemplate =
    contentChild.required<TemplateRef<unknown>>('dropdownContent');

  protected readonly isOpen = signal(false);

  protected toggle(): void {
    this.isOpen.update((prev) => !prev);
  }

  isOpened(): boolean {
    return this.isOpen();
  }

  /** Cierra el menú; si el foco estaba dentro, vuelve al botón. */
  close(): void {
    if (!this.isOpen()) return;
    const host = this._elementRef.nativeElement;
    const hadFocus = host.contains(host.ownerDocument.activeElement);
    this.isOpen.set(false);
    if (hadFocus) this.trigger().nativeElement.focus();
  }

  protected onEscape(event: Event): void {
    if (!this.isOpen()) return;
    event.stopPropagation();
    this.close();
  }

  /** Se cierra al sacar el foco del componente (p. ej. tabulando). */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && !this._elementRef.nativeElement.contains(next)) {
      this.isOpen.set(false);
    }
  }

  protected onDocumentClick(event: Event): void {
    if (!this._elementRef.nativeElement.contains(event.target as Node)) this.isOpen.set(false);
  }
}

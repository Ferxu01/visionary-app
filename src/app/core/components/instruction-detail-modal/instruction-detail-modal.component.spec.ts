import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { InstructionDetailModalComponent } from './instruction-detail-modal.component';

describe('InstructionDetailModalComponent', () => {
  it('opens as a modal dialog and closes from the button or an outside click', () => {
    // jsdom no implementa los métodos de `<dialog>`.
    const showModal = vi.fn();
    const close = vi.fn();
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;

    TestBed.configureTestingModule({
      imports: [
        InstructionDetailModalComponent,
        TranslocoTestingModule.forRoot({ langs: { es: {} } }),
      ],
      // Los iconos se piden por HTTP.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(InstructionDetailModalComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    fixture.componentInstance.open();
    expect(showModal).toHaveBeenCalled();

    element.querySelector<HTMLElement>('.instruction-modal__content')!.click();
    expect(close).not.toHaveBeenCalled();

    element.querySelector<HTMLButtonElement>('.instruction-modal__close-btn')!.click();
    element.querySelector('dialog')!.click();
    expect(close).toHaveBeenCalledTimes(2);
  });
});

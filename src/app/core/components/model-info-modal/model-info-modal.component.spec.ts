import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ModelInfoModalComponent } from './model-info-modal.component';

describe('ModelInfoModalComponent', () => {
  it('opens a gallery image full screen with its original file', () => {
    // jsdom no implementa los métodos de `<dialog>`.
    const showModal = vi.fn();
    HTMLDialogElement.prototype.showModal = showModal;

    TestBed.configureTestingModule({
      imports: [ModelInfoModalComponent, TranslocoTestingModule.forRoot({ langs: { es: {} } })],
      // Los iconos se piden por HTTP.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(ModelInfoModalComponent);
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('eyePartId', 'ojo');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    element.querySelectorAll<HTMLButtonElement>('.info-modal__tab-btn')[2].click();
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.info-modal__gallery-btn')!.click();
    fixture.detectChanges();

    expect(showModal).toHaveBeenCalled();
    const source = element.querySelector('.info-modal__lightbox-img')!.getAttribute('src');
    expect(source).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/0/08/Human_eye%2C_anterior_view.jpg',
    );
  });
});

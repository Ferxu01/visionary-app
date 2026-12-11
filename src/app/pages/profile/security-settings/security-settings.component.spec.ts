import { TestBed } from '@angular/core/testing';
import { IconService } from '@core/services/icon.service';
import { provideTransloco, type Translation, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { SecuritySettingsComponent } from './security-settings.component';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of<Translation>({});
  }
}

describe('SecuritySettingsComponent', () => {
  it('explains that the password cannot be changed yet, without a form', async () => {
    TestBed.configureTestingModule({
      imports: [SecuritySettingsComponent],
      providers: [
        { provide: IconService, useValue: { get: () => of('') } },
        provideTransloco({
          config: { availableLangs: ['es'], defaultLang: 'es' },
          loader: EmptyLoader,
        }),
      ],
    });
    const fixture = TestBed.createComponent(SecuritySettingsComponent);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('PASSWORD_UNAVAILABLE');
    expect(fixture.nativeElement.querySelector('input')).toBeNull();
  });
});

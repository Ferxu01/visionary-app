import { type ComponentFixture, TestBed } from '@angular/core/testing';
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
  let fixture: ComponentFixture<SecuritySettingsComponent>;

  const element = (): HTMLElement => fixture.nativeElement;
  const input = (id: string): HTMLInputElement => {
    const field = element().querySelector<HTMLInputElement>(`#${id}`);
    if (!field) throw new Error(`Missing #${id}`);
    return field;
  };
  const button = (type: 'button' | 'submit'): HTMLButtonElement => {
    const found = element().querySelector<HTMLButtonElement>(`footer button[type="${type}"]`);
    if (!found) throw new Error(`Missing ${type} button`);
    return found;
  };

  async function type(id: string, value: string): Promise<void> {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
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
    fixture = TestBed.createComponent(SecuritySettingsComponent);
    await fixture.whenStable();
  });

  it('shows the required errors when submitting an empty form', async () => {
    button('submit').click();
    await fixture.whenStable();

    expect(element().querySelector('#currentPasswordError')).not.toBeNull();
    expect(element().querySelector('#newPasswordError')).not.toBeNull();
    expect(element().querySelector('.notice')).toBeNull();
  });

  it('shows an error notice when the current password is not correct', async () => {
    await type('currentPassword', 'oldpassword');
    await type('newPassword', 'newpassword');
    button('submit').click();
    await fixture.whenStable();

    expect(element().querySelector('.notice--error')).not.toBeNull();
  });

  it('clears the fields', async () => {
    expect(button('button').disabled).toBe(true);
    await type('currentPassword', 'oldpassword');
    expect(button('button').disabled).toBe(false);

    button('button').click();
    await fixture.whenStable();

    expect(input('currentPassword').value).toBe('');
    expect(button('button').disabled).toBe(true);
  });
});

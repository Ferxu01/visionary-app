import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { IconService } from '@core/services/icon.service';
import { UserService } from '@core/services/users.service';
import { provideTransloco, type Translation, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { AccountSettingsComponent } from './account-settings.component';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of<Translation>({});
  }
}

describe('AccountSettingsComponent', () => {
  let fixture: ComponentFixture<AccountSettingsComponent>;

  const element = (): HTMLElement => fixture.nativeElement;
  const input = (id: string): HTMLInputElement => {
    const field = element().querySelector<HTMLInputElement>(`#${id}`);
    if (!field) throw new Error(`Missing #${id}`);
    return field;
  };
  const saveButton = (): HTMLButtonElement => {
    const button = element().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!button) throw new Error('Missing submit button');
    return button;
  };

  async function type(id: string, value: string): Promise<void> {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AccountSettingsComponent],
      providers: [
        { provide: IconService, useValue: { get: () => of('') } },
        provideTransloco({
          config: { availableLangs: ['es'], defaultLang: 'es' },
          loader: EmptyLoader,
        }),
      ],
    });
    fixture = TestBed.createComponent(AccountSettingsComponent);
    await fixture.whenStable();
  });

  it('shows the current user data and disables saving without changes', () => {
    const user = TestBed.inject(UserService).currentUser();
    expect(input('profileName').value).toBe(user.nombre);
    expect(input('profileSurname').value).toBe(user.apellidos);
    expect(input('profileEmail').value).toBe(user.correo);
    expect(saveButton().disabled).toBe(true);
  });

  it('enables saving after a valid change and disables it when a required field is empty', async () => {
    await type('profileName', 'Ana');
    expect(saveButton().disabled).toBe(false);

    await type('profileSurname', '   ');
    expect(saveButton().disabled).toBe(true);
    expect(element().querySelector('#profileSurnameError')).not.toBeNull();
  });

  it('saves the changes and shows a success notice', async () => {
    await type('profileName', 'Ana');
    saveButton().click();
    await fixture.whenStable();

    expect(TestBed.inject(UserService).currentUser().nombre).toBe('Ana');
    expect(element().querySelector('.notice--success')).not.toBeNull();
    expect(saveButton().disabled).toBe(true);
  });

  it('shows an error notice when the email is already in use', async () => {
    const users = TestBed.inject(UserService);
    const other = users.getUsers().find((user) => user.id !== users.currentUser().id);
    await type('profileEmail', other?.correo ?? '');
    saveButton().click();
    await fixture.whenStable();

    expect(element().querySelector('.notice--error')).not.toBeNull();
    expect(users.currentUser().correo).not.toBe(other?.correo);
  });
});

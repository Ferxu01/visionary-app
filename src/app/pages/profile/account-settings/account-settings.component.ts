import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { email, FormField, FormRoot, form, required, validate } from '@angular/forms/signals';
import { IconComponent } from '@core/components/icon/icon.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { NoticeComponent, type NoticeTone } from '@core/components/notice/notice.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import type { User } from '@core/models/user.model';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { readFileAsDataUrl, validateProfilePhoto } from './profile-photo.util';

/** Modelo del formulario de datos personales. `foto` vacía = sin foto. */
interface AccountFormModel {
  nombre: string;
  apellidos: string;
  correo: string;
  foto: string;
}

interface AccountNotice {
  readonly tone: NoticeTone;
  readonly messageKey: string;
}

function toAccountModel(user: User): AccountFormModel {
  return {
    nombre: user.nombre,
    apellidos: user.apellidos,
    correo: user.correo,
    foto: user.foto ?? '',
  };
}

function normalize(model: AccountFormModel): AccountFormModel {
  return {
    nombre: model.nombre.trim(),
    apellidos: model.apellidos.trim(),
    correo: model.correo.trim(),
    foto: model.foto,
  };
}

function isSameAccount(a: AccountFormModel, b: AccountFormModel): boolean {
  return (
    a.nombre === b.nombre &&
    a.apellidos === b.apellidos &&
    a.correo === b.correo &&
    a.foto === b.foto
  );
}

const notBlank = ({ value }: { value: () => string }) =>
  value().trim() ? null : { kind: 'blank' };

@Component({
  selector: 'app-account-settings',
  templateUrl: './account-settings.component.html',
  imports: [FormField, FormRoot, IconComponent, ModalComponent, NoticeComponent, TranslocoPipe],
})
export class AccountSettingsComponent implements ConfirmsLeave {
  private readonly userService = inject(UserService);

  private readonly unsavedChangesModal = viewChild.required<ModalComponent>('unsavedChangesModal');

  private readonly savedAccount = computed(() => toAccountModel(this.userService.currentUser()));

  /** Estado editable que vuelve a los datos guardados cada vez que cambia el usuario. */
  protected readonly accountModel = linkedSignal(() => this.savedAccount());

  protected readonly accountForm = form(
    this.accountModel,
    (path) => {
      required(path.nombre);
      validate(path.nombre, notBlank);
      required(path.apellidos);
      validate(path.apellidos, notBlank);
      required(path.correo);
      email(path.correo);
    },
    {
      submission: {
        action: async () => {
          this.saveAccount();
          return undefined;
        },
      },
    },
  );

  protected readonly hasChanges = computed(
    () => !isSameAccount(normalize(this.accountModel()), this.savedAccount()),
  );
  protected readonly canSave = computed(() => this.hasChanges() && this.accountForm().valid());

  protected readonly notice = signal<AccountNotice | null>(null);

  canLeave(): boolean | Promise<boolean> {
    return !this.hasChanges() || this.unsavedChangesModal().ask();
  }

  protected async onPhotoSelected(event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    // Se vacía para poder volver a elegir el mismo archivo.
    input.value = '';
    if (!file) return;

    const error = validateProfilePhoto(file);
    if (error) {
      this.notice.set({
        tone: 'error',
        messageKey: error === 'too-large' ? 'PROFILE_PHOTO_TOO_LARGE' : 'PROFILE_PHOTO_INVALID',
      });
      return;
    }

    try {
      const foto = await readFileAsDataUrl(file);
      this.accountModel.update((model) => ({ ...model, foto }));
      this.notice.set(null);
    } catch {
      this.notice.set({ tone: 'error', messageKey: 'PROFILE_PHOTO_READ_ERROR' });
    }
  }

  protected onDismissNotice(): void {
    this.notice.set(null);
  }

  private saveAccount(): void {
    const { nombre, apellidos, correo, foto } = normalize(this.accountModel());
    const result = this.userService.updateCurrentUser({
      nombre,
      apellidos,
      correo,
      foto: foto || undefined,
    });

    if (result.status === 'error') {
      this.notice.set({ tone: 'error', messageKey: 'PROFILE_EMAIL_IN_USE' });
      return;
    }
    // El modelo ya se ha reiniciado con los datos guardados (linkedSignal): se limpia su estado.
    this.accountForm().reset();
    this.notice.set({ tone: 'success', messageKey: 'PROFILE_SAVED' });
  }
}

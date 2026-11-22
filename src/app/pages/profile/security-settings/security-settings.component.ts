import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormField, FormRoot, form, minLength, required, validate } from '@angular/forms/signals';
import { IconComponent } from '@core/components/icon/icon.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { NoticeComponent, type NoticeTone } from '@core/components/notice/notice.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Longitud mínima de la nueva contraseña. */
export const MIN_PASSWORD_LENGTH = 8;

interface PasswordFormModel {
  currentPassword: string;
  newPassword: string;
}

interface SecurityNotice {
  readonly tone: NoticeTone;
  readonly messageKey: string;
}

const EMPTY_PASSWORD_FORM: PasswordFormModel = { currentPassword: '', newPassword: '' };

@Component({
  selector: 'app-security-settings',
  templateUrl: './security-settings.component.html',
  imports: [FormField, FormRoot, IconComponent, ModalComponent, NoticeComponent, TranslocoPipe],
})
export class SecuritySettingsComponent implements ConfirmsLeave {
  private readonly userService = inject(UserService);

  private readonly unsavedChangesModal = viewChild.required<ModalComponent>('unsavedChangesModal');

  protected readonly minPasswordLength = MIN_PASSWORD_LENGTH;

  protected readonly passwordModel = signal<PasswordFormModel>({ ...EMPTY_PASSWORD_FORM });

  protected readonly passwordForm = form(
    this.passwordModel,
    (path) => {
      required(path.currentPassword);
      required(path.newPassword);
      minLength(path.newPassword, MIN_PASSWORD_LENGTH);
      validate(path.newPassword, ({ value, valueOf }) =>
        value() && value() === valueOf(path.currentPassword) ? { kind: 'same-as-current' } : null,
      );
    },
    {
      submission: {
        action: async () => {
          this.changePassword();
          return undefined;
        },
      },
    },
  );

  protected readonly hasValues = computed(() => {
    const { currentPassword, newPassword } = this.passwordModel();
    return currentPassword !== '' || newPassword !== '';
  });

  protected readonly notice = signal<SecurityNotice | null>(null);

  canLeave(): boolean | Promise<boolean> {
    return !this.hasValues() || this.unsavedChangesModal().ask();
  }

  protected onClear(): void {
    this.clearForm();
    this.notice.set(null);
  }

  protected onDismissNotice(): void {
    this.notice.set(null);
  }

  private changePassword(): void {
    const result = this.userService.changePassword(this.passwordModel());
    if (result.status === 'error') {
      this.notice.set({ tone: 'error', messageKey: 'INVALID_CURRENT_PASSWORD' });
      return;
    }
    this.clearForm();
    this.notice.set({ tone: 'success', messageKey: 'PASSWORD_CHANGED' });
  }

  private clearForm(): void {
    this.passwordModel.set({ ...EMPTY_PASSWORD_FORM });
    this.passwordForm().reset();
  }
}

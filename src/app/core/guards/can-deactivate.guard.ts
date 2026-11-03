import { Signal } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ModalComponent } from '@core/components/modal/modal.component';

export interface HasUnsavedChanges {
  unsavedChangesModal: Signal<ModalComponent | undefined>;
  hasUnsavedChanges(): boolean;
  allowNavigation: boolean;
}

export const canDeactivateFormGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component.hasUnsavedChanges() || component.allowNavigation) {
    return true;
  }

  const modal = component.unsavedChangesModal();
  if (modal) {
    modal?.open();
  }

  return false;
};

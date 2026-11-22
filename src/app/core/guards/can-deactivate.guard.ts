import { Signal } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ModalComponent } from '@core/components/modal/modal.component';

export interface HasUnsavedChanges {
  unsavedChangesModal: Signal<ModalComponent | undefined>;
  hasUnsavedChanges(): boolean;
  allowNavigation: boolean;
  /** Destino de la navegación bloqueada, para retomarla si el usuario confirma la salida. */
  blockedNavigationUrl?: string;
}

export const canDeactivateFormGuard: CanDeactivateFn<HasUnsavedChanges> = (
  component,
  _currentRoute,
  _currentState,
  nextState,
) => {
  if (!component.hasUnsavedChanges() || component.allowNavigation) {
    return true;
  }

  component.blockedNavigationUrl = nextState.url;
  const modal = component.unsavedChangesModal();
  if (modal) {
    modal?.open();
  }

  return false;
};

/** Componentes que pueden pedir confirmación (p. ej. con un modal) antes de abandonar la ruta. */
export interface ConfirmsLeave {
  canLeave(): boolean | Promise<boolean>;
}

/** Delega en el componente la decisión de abandonar la ruta (admite confirmación asíncrona). */
export const confirmLeaveGuard: CanDeactivateFn<ConfirmsLeave> = (component) =>
  component.canLeave();

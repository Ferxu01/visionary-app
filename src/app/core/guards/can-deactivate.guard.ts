import { CanDeactivateFn } from '@angular/router';

/** Componentes que pueden pedir confirmación (p. ej. con un modal) antes de abandonar la ruta. */
export interface ConfirmsLeave {
  canLeave(): boolean | Promise<boolean>;
}

/**
 * Delega en el componente la decisión de abandonar la ruta. Si devuelve una promesa,
 * el router espera a la respuesta y completa (o cancela) la navegación original.
 */
export const confirmLeaveGuard: CanDeactivateFn<ConfirmsLeave> = (component) =>
  component.canLeave();

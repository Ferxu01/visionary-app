import { InjectionToken } from '@angular/core';

/** Modo DEMO (sin backend ni autenticación). Pasar a `false` al conectar el backend. */
export const DEMO_MODE = new InjectionToken<boolean>('DEMO_MODE', {
  providedIn: 'root',
  factory: () => true,
});

/** Usuarios entre los que se puede alternar en la demo: uno por rol y un segundo profesor. */
export const DEMO_USER_IDS: readonly string[] = ['u46', 'u1', 'u47', 'u2', 'u48'];

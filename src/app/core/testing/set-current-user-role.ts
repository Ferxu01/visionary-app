import { TestBed } from '@angular/core/testing';
import type { Role } from '@core/models/role.model';
import { CoreStateService } from '@core/services/core-state.service';
import { UserService } from '@core/services/users.service';

/** Cambia en el store el rol del usuario actual (solo para tests). */
export function setCurrentUserRole(rol: Role): void {
  const { id } = TestBed.inject(UserService).currentUser();
  TestBed.inject(CoreStateService).updateStore('USER', (users) =>
    users.map((user) => (user.id === id ? { ...user, rol } : user)),
  );
}

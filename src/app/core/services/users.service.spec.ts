import { TestBed } from '@angular/core/testing';
import { CoreStateService } from './core-state.service';
import { UserService } from './users.service';

describe('UserService', () => {
  let service: UserService;
  let state: CoreStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserService);
    state = TestBed.inject(CoreStateService);
  });

  it('updates the current user and reflects the changes in currentUser', () => {
    const id = service.currentUser().id;

    const result = service.updateCurrentUser({
      nombre: 'Ana',
      apellidos: 'Pérez Gil',
      correo: 'ana.perez@example.com',
      foto: undefined,
    });

    expect(result).toEqual({ status: 'success' });
    expect(service.currentUser()).toMatchObject({
      id,
      nombre: 'Ana',
      apellidos: 'Pérez Gil',
      correo: 'ana.perez@example.com',
      foto: undefined,
    });
    expect(state.users().find((user) => user.id === id)?.nombre).toBe('Ana');
  });

  it('rejects an email already used by another user', () => {
    const current = service.currentUser();
    const other = state.users().find((user) => user.id !== current.id);

    const result = service.updateCurrentUser({
      nombre: current.nombre,
      apellidos: current.apellidos,
      correo: ` ${other?.correo.toUpperCase()} `,
    });

    expect(result).toEqual({ status: 'error', reason: 'email-in-use' });
    expect(service.currentUser().correo).toBe(current.correo);
  });

  it('cannot verify the current password while there is no authentication', () => {
    expect(
      service.changePassword({ currentPassword: 'secret123', newPassword: 'other1234' }),
    ).toEqual({ status: 'error', reason: 'invalid-current-password' });
  });
});

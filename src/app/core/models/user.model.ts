import { Role } from './role.model';

export interface User {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  foto?: string;
  rol: Role;
}

export type Teacher = User;
export type Student = User;

/** Datos de un compañero de grupo; el correo solo lo recibe quien gestiona el grupo. */
export type GroupMember = Pick<User, 'id' | 'nombre' | 'apellidos' | 'foto'> & {
  correo?: User['correo'];
};

/** Datos del perfil que el propio usuario puede editar. */
export type UserProfileChanges = Pick<User, 'nombre' | 'apellidos' | 'correo' | 'foto'>;

export type UserProfileUpdateResult =
  { readonly status: 'success' } | { readonly status: 'error'; readonly reason: 'email-in-use' };

export interface PasswordChangeRequest {
  readonly currentPassword: string;
  readonly newPassword: string;
}

export type PasswordChangeResult =
  | { readonly status: 'success' }
  | { readonly status: 'error'; readonly reason: 'invalid-current-password' };

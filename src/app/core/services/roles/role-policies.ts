import type { Role } from '@core/models/role.model';

export type Permission =
  | 'groups:view'
  | 'groups:manage'
  | 'groups:assignTeacher'
  | 'tests:take'
  | 'tests:manage'
  | 'tests:assign'
  | 'tests:viewResults';

const STAFF_PERMISSIONS: readonly Permission[] = [
  'groups:view',
  'groups:manage',
  'tests:take',
  'tests:manage',
  'tests:assign',
  'tests:viewResults',
];

/** Única fuente de verdad de los permisos: lo que no figura aquí está denegado. */
export const ROLE_POLICIES: Readonly<Record<Role, readonly Permission[]>> = {
  Admin: [...STAFF_PERMISSIONS, 'groups:assignTeacher'],
  Teacher: STAFF_PERMISSIONS,
  Student: ['groups:view', 'tests:take'],
  IndividualUser: ['tests:take'],
};

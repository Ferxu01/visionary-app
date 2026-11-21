import { Role } from '@core/models/role.model';

export type Action = 'view' | 'create' | 'update' | 'delete';
export type Module = 'users' | 'groups' | 'tests' | 'questions';
export type Permission = `${Module}:${Action}` | '*';

// export const ROLE_POLICIES: Record<Role, Permission[]> = {
//   [Roles.ADMIN]: ['*'], // Acceso total
//   [Roles.TEACHER]: [
//     'groups:create',
//     'groups:update',
//     'groups:delete',
//     'tests:create',
//     'tests:update',
//     'tests:delete',
//     'questions:update',
//   ],
//   [Roles.STUDENT]: [],
//   [Roles.USER_INDIV]: [],
// };

type ModulePermissions = Record<Module, Action[]>;
type RolePermissions = Record<Role, ModulePermissions>;

export const ROLE_POLICIES: RolePermissions = {
  Admin: {
    groups: [],
    users: [],
    tests: [],
    questions: [],
  },
  Teacher: {
    groups: [],
    users: [],
    tests: ['create'],
    questions: [],
  },
  Student: {
    groups: [],
    users: [],
    tests: [],
    questions: [],
  },
  IndividualUser: {
    groups: [],
    users: [],
    tests: [],
    questions: [],
  },
};

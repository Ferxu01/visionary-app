import { TestBed } from '@angular/core/testing';
import { roles, type Role } from '@core/models/role.model';
import { setCurrentUserRole } from '@core/testing/set-current-user-role';
import { PermissionService } from './permission.service';
import type { Permission } from './role-policies';

const ALL_PERMISSIONS: readonly Permission[] = [
  'groups:view',
  'groups:manage',
  'groups:assignTeacher',
  'tests:take',
  'tests:manage',
  'tests:assign',
  'tests:viewResults',
];

const EXPECTED: Record<Role, readonly Permission[]> = {
  Admin: ALL_PERMISSIONS,
  Teacher: ALL_PERMISSIONS.filter((permission) => permission !== 'groups:assignTeacher'),
  Student: ['groups:view', 'tests:take'],
  IndividualUser: ['tests:take'],
};

describe('PermissionService', () => {
  it.each(roles)('grants %s exactly its permissions', (role) => {
    setCurrentUserRole(role);
    const service = TestBed.inject(PermissionService);

    const granted = ALL_PERMISSIONS.filter((permission) => service.can(permission));

    expect(granted).toEqual(EXPECTED[role]);
  });
});

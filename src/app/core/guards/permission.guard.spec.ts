import { TestBed } from '@angular/core/testing';
import { type ActivatedRouteSnapshot, type RouterStateSnapshot, UrlTree } from '@angular/router';
import { setCurrentUserRole } from '@core/testing/set-current-user-role';
import { permissionGuard } from './permission.guard';

function runGuard() {
  return TestBed.runInInjectionContext(() =>
    permissionGuard('tests:manage')({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
}

describe('permissionGuard', () => {
  it('allows the route with the permission', () => {
    setCurrentUserRole('Teacher');

    expect(runGuard()).toBe(true);
  });

  it('redirects to /model3d without the permission', () => {
    setCurrentUserRole('Student');

    const result = runGuard();

    expect(result).toBeInstanceOf(UrlTree);
    expect(String(result)).toBe('/model3d');
  });
});

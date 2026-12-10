import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  type RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { CoreStateService } from '@core/services/core-state.service';
import { enrolledAssignmentGuard, ownGroupGuard } from './ownership.guard';

function runGuard(guard: CanActivateFn, id: string) {
  return TestBed.runInInjectionContext(() =>
    guard({ params: { id } } as unknown as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
}

describe('ownership guards', () => {
  it("rejects another teacher's group", () => {
    expect(runGuard(ownGroupGuard, 'g1')).toBe(true);

    TestBed.inject(CoreStateService).updateStore('GROUP', (all) =>
      all.map((group) => ({ ...group, teacherId: 'other' })),
    );

    expect(runGuard(ownGroupGuard, 'g1')).toBeInstanceOf(UrlTree);
  });

  it('rejects an exam of a group the user is not enrolled in', () => {
    expect(runGuard(enrolledAssignmentGuard, 'a1')).toBeInstanceOf(UrlTree);
  });
});

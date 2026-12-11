import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Role } from '@core/models/role.model';
import { CoreStateService } from '@core/services/core-state.service';
import { setCurrentUserRole } from '@core/testing/set-current-user-role';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { GroupsComponent } from './groups.component';

async function renderFirstRowActions(role: Role): Promise<string[]> {
  setCurrentUserRole(role);
  // El usuario demo imparte los grupos; para verlos como alumno tiene que estar en uno.
  TestBed.inject(CoreStateService).updateStore('GROUP', (groups) =>
    groups.map((group) => ({ ...group, students: ['u1'] })),
  );
  const fixture = TestBed.createComponent(GroupsComponent);
  // `whenStable` no sirve: los iconos dejan peticiones HTTP pendientes en el doble.
  const row = await vi.waitFor(() => {
    fixture.detectChanges();
    const first = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr .table__btn-action',
    );
    expect(first).not.toBeNull();
    return first!.closest('tr')!;
  });
  return Array.from(row.querySelectorAll('.table__btn-action'), (button) =>
    button.getAttribute('title')!,
  );
}

describe('GroupsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: {} },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('lets a student only view the group', async () => {
    expect(await renderFirstRowActions('Student')).toEqual(['VIEW_GROUP_DETAILS']);
  });

  it('lets its teacher view, edit and delete it', async () => {
    expect(await renderFirstRowActions('Teacher')).toEqual([
      'VIEW_GROUP_DETAILS',
      'EDIT_GROUP',
      'DELETE_GROUP',
    ]);
  });
});

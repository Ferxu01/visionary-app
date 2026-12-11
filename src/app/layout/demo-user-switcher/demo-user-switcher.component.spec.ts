import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserService } from '@core/services/users.service';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { DemoUserSwitcherComponent } from './demo-user-switcher.component';

describe('DemoUserSwitcherComponent', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: {} },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        }),
      ],
      providers: [provideRouter([{ path: 'model3d', children: [] }])],
    });
  });

  afterEach(() => sessionStorage.clear());

  it('switches the current user', async () => {
    const fixture = TestBed.createComponent(DemoUserSwitcherComponent);
    await fixture.whenStable();
    const select = (fixture.nativeElement as HTMLElement).querySelector('select')!;

    select.value = 'u2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(TestBed.inject(UserService).currentUser().rol).toBe('Student');

    // Ya en `/model3d`: el router ignora navegar a la misma ruta.
    select.value = 'u46';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(TestBed.inject(UserService).currentUser().rol).toBe('Admin');
  });
});

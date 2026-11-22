import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ICONS_PATH, IconService } from './icon.service';

describe('IconService', () => {
  let service: IconService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IconService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the svg as text', async () => {
    const icon = firstValueFrom(service.get('close'));

    const req = http.expectOne(`${ICONS_PATH}/close.svg`);
    expect(req.request.responseType).toBe('text');
    req.flush('<svg></svg>');

    expect(await icon).toBeTruthy();
  });

  it('requests each icon only once', async () => {
    const first = firstValueFrom(service.get('close'));
    http.expectOne(`${ICONS_PATH}/close.svg`).flush('<svg></svg>');
    await first;

    await firstValueFrom(service.get('close'));
    http.expectNone(`${ICONS_PATH}/close.svg`);
  });
});

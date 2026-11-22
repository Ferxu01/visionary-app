import { TestBed } from '@angular/core/testing';
import { availableLangs, defaultLang } from '@core/components/language/language.model';
import { provideTransloco, type Translation, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { LANG_STORAGE_KEY, LanguageService } from './language.service';

class InMemoryLoader implements TranslocoLoader {
  getTranslation() {
    return of<Translation>({});
  }
}

describe('LanguageService', () => {
  function createService(): LanguageService {
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({
          config: { availableLangs: [...availableLangs], defaultLang },
          loader: InMemoryLoader,
        }),
      ],
    });
    const service = TestBed.inject(LanguageService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('changes the active language, <html lang> and storage', () => {
    const service = createService();

    service.setLang('en');
    TestBed.tick();

    expect(service.activeLang()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en');
  });

  it('init() restores the stored language', async () => {
    localStorage.setItem(LANG_STORAGE_KEY, 'en');
    const service = createService();

    await service.init();
    TestBed.tick();

    expect(service.activeLang()).toBe('en');
  });

  it('init() ignores an unsupported stored language', async () => {
    localStorage.setItem(LANG_STORAGE_KEY, 'fr');
    const service = createService();

    await service.init();

    expect(availableLangs).toContain(service.activeLang());
  });
});

import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  function createService(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    localStorage.clear();
    root.removeAttribute('data-theme');
    TestBed.resetTestingModule();
  });

  it('uses "auto" by default', () => {
    expect(createService().scheme()).toBe('auto');
  });

  it('applies the selected theme to <html> and persists it', () => {
    const service = createService();

    service.setScheme('dark');
    TestBed.tick();
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    service.setScheme('light');
    TestBed.tick();
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(service.resolvedTheme()).toBe('light');
  });

  it('restores a stored preference', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    const service = createService();

    expect(service.scheme()).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
  });

  it('ignores invalid stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    expect(createService().scheme()).toBe('auto');
  });
});

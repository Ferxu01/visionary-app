import { TestBed } from '@angular/core/testing';
import { InputManagerService } from './input-manager.service';

describe('InputManagerService', () => {
  const execute = vi.fn();

  beforeEach(() => {
    execute.mockClear();
    TestBed.inject(InputManagerService).registerKeyBinding('h', { execute });
  });

  afterEach(() => {
    TestBed.inject(InputManagerService).unregisterKeyBinding('h');
    document.body.innerHTML = '';
  });

  const press = (target: EventTarget, init: KeyboardEventInit = {}) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true, ...init }));

  it('runs the command bound to the key', () => {
    press(document.body);

    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('ignores browser shortcuts', () => {
    press(document.body, { ctrlKey: true });
    press(document.body, { metaKey: true });
    press(document.body, { altKey: true });

    expect(execute).not.toHaveBeenCalled();
  });

  it('ignores typing in a field', () => {
    document.body.innerHTML = '<input /><textarea></textarea><div contenteditable></div>';
    document.body.querySelectorAll('input, textarea, div').forEach((field) => press(field));

    expect(execute).not.toHaveBeenCalled();
  });

  it('ignores keys while a dialog is open', () => {
    document.body.innerHTML = '<dialog open></dialog>';
    press(document.body);

    expect(execute).not.toHaveBeenCalled();
  });
});

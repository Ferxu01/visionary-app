import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DropdownComponent } from './dropdown.component';

@Component({
  imports: [DropdownComponent],
  template: `
    <app-dropdown label="Tema">
      <ng-template #dropdownTrigger>Abrir</ng-template>
      <ng-template #dropdownContent><button type="button" id="option">Oscuro</button></ng-template>
    </app-dropdown>
    <button type="button" id="outside">Fuera</button>
  `,
})
class HostComponent {}

describe('DropdownComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  const find = (selector: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(selector);
  const trigger = (): HTMLElement => find('.dropdown__button')!;

  async function open(): Promise<void> {
    trigger().focus();
    trigger().click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('stays open while tabbing to an option', async () => {
    await open();
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    find('#option')!.focus();
    await fixture.whenStable();

    expect(find('#option')).not.toBeNull();
    expect(trigger().getAttribute('aria-label')).toBe('Tema');
  });

  it('closes with Escape and returns the focus to its button', async () => {
    await open();
    find('#option')!.focus();
    find('#option')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(find('#option')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('closes when the focus leaves it', async () => {
    await open();
    find('#outside')!.focus();
    await fixture.whenStable();

    expect(find('#option')).toBeNull();
  });
});

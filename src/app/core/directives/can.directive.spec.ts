import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { setCurrentUserRole } from '@core/testing/set-current-user-role';
import { CanDirective } from './can.directive';

@Component({
  imports: [CanDirective],
  template: `<button *appCan="'tests:assign'">Asignar</button>`,
})
class HostComponent {}

describe('CanDirective', () => {
  it('creates and removes the element when the role changes', async () => {
    setCurrentUserRole('Teacher');
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('button')).not.toBeNull();

    setCurrentUserRole('Student');
    await fixture.whenStable();

    expect(element.querySelector('button')).toBeNull();
  });
});

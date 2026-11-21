import { Directive, effect, ElementRef, inject, input } from '@angular/core';
import { PermissionService } from '@core/services/roles/permission.service';
import { Action, Module } from '@core/services/roles/role-policies';

@Directive({
  selector: '[appFeatureFlag]',
  standalone: true,
})
export class HasFeatureFlagDirective {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  // private readonly templateRef = inject(TemplateRef<unknown>);
  // private readonly viewContainer = inject(ViewContainerRef);
  private readonly permissionService = inject(PermissionService);

  // eslint-disable-next-line @angular-eslint/no-input-rename
  readonly mod = input.required<Module>({ alias: 'appFeatureFlagModule' });
  readonly action = input.required<Action>({ alias: 'appFeatureFlagAction' });

  constructor() {
    effect(() => {
      const targetModule = this.mod();
      const targetAction = this.action();
      if (!targetModule || !targetAction) return;

      const isAllowed = this.permissionService.hasAccess({
        mod: targetModule,
        action: targetAction,
      });

      this.updateViewVisibility(isAllowed);
    });
  }

  /**
   * Controla la inserción o destrucción del elemento en el DOM de manera segura.
   */
  private updateViewVisibility(isAllowed: boolean): void {
    // this.viewContainer.clear();
    // if (!isAllowed) return;
    // this.viewContainer.createEmbeddedView(this.templateRef);

    const nativeElement = this.elementRef.nativeElement;

    // Oculta o muestra el elemento del DOM de manera limpia
    nativeElement.style.display = isAllowed ? '' : 'none';
  }
}

import {
  Directive,
  effect,
  inject,
  input,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { PermissionService } from '@core/services/roles/permission.service';
import type { Permission } from '@core/services/roles/role-policies';

/** Crea el elemento solo si el usuario actual tiene el permiso: `*appCan="'tests:manage'"`. */
@Directive({ selector: '[appCan]' })
export class CanDirective {
  readonly appCan = input.required<Permission>();

  private readonly permissionService = inject(PermissionService);
  private readonly template = inject(TemplateRef);
  private readonly viewContainer = inject(ViewContainerRef);

  constructor() {
    effect(() => {
      const allowed = this.permissionService.can(this.appCan());
      untracked(() => {
        this.viewContainer.clear();
        if (allowed) this.viewContainer.createEmbeddedView(this.template);
      });
    });
  }
}
